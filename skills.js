// 연속 스킬(Q·W·E·R) + 콤보 + 피버 + 치명타. 모든 스테이지 공통 모듈.
// 게임 본체 함수(updatePlayer·hitEnemy·hitBoss·hurtPlayer·dropCoins·drawPlayer·drawHUD)를 감싸서 붙인다.
// 연계(캔슬): 평타·차지·일섬·스킬 도중(판정이 나간 뒤) 다른 스킬 키를 누르면 바로 끊고 이어 쓴다. 이어 쓸수록 CHAIN 보너스.
(function () {
  if (typeof S === 'undefined' || typeof updatePlayer !== 'function') return;

  const SK = {
    KeyQ: { key: 'Q', name: '올려베기', col: '#9fd4ff', cd: 150, dur: 28, cancelAt: 12 },
    KeyW: { key: 'W', name: '돌진찌르기', col: '#7dffa1', cd: 300, dur: 24, cancelAt: 17 },
    KeyE: { key: 'E', name: '회오리', col: '#ffd45a', cd: 420, dur: 54, cancelAt: 28 },
    KeyR: { key: 'R', name: '지진', col: '#ff8ac4', cd: 720, dur: 48, cancelAt: 34 },
  };
  const CODES = Object.keys(SK);
  const FEVER_AT = 30, FEVER_DUR = 480, COMBO_KEEP = 120;
  window.SKILLS = SK;
  const IS_TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;   // 폰은 화면 버튼이 쿨타임을 보여 줌

  function st() {
    if (!S.sk) S.sk = { cd: { KeyQ: 0, KeyW: 0, KeyE: 0, KeyR: 0 }, combo: 0, comboT: 0, best: 0, pop: 0, fever: 0, chain: 0, chainT: 0, told: false };
    return S.sk;
  }
  const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const chainMul = () => 1 + 0.1 * Math.min(5, st().chain);

  // ── 스킬 판정: 넘어진 적도 맞춘다(공중 콤보 느낌), 보스는 본체 hitArea로 ──
  function skHit(x, y, rx, ry, dmg, kind) {
    const p = S.p; let any = false; dmg *= chainMul();
    for (const e of S.enemies) if (!e.dead && Math.abs(e.x - x) < rx && Math.abs(e.y - y) < ry) {
      const wasDown = e.down > 0, hp0 = e.hp;
      hitEnemy(e, dmg, kind, Math.sign(e.x - p.x) || p.face, true);
      if (e.hp < hp0) any = true;
      if (wasDown && !e.dead && kind !== 'launch') e.down = Math.max(e.down, 45);
    }
    const en = S.enemies; S.enemies = [];
    try { if (hitArea(x, y, rx, ry, dmg, kind, true)) any = true; } finally { S.enemies = en; }
    return any;
  }

  function canCast(A) {
    const p = S.p;
    if (p.down > 0 || p.z < 0 && !(A && A.k === 'sk')) return false;
    if (!A) return true;
    if (A.k === 'atk') return A.t >= A.a.start;
    if (A.k === 'charge') return A.t >= CFG.charge.start;
    if (A.k === 'special') return A.t >= 18;
    if (A.k === 'sk') return A.t >= SK[A.code].cancelAt;
    return A.k === 'rec' || A.k === 'guard';
  }

  function cast(code) {
    const p = S.p, s = st(), A = p.act, d = SK[code];
    const cancel = A && ['atk', 'charge', 'special', 'sk'].includes(A.k);
    s.chain = cancel || s.chainT > 0 ? s.chain + 1 : 0; s.chainT = 0;
    s.cd[code] = d.cd;
    p.act = { k: 'sk', code, t: 0, hit: false }; p.combo = -1; p.buf = false; p.hold = 0; p.running = false;
    if (s.chain >= 1) { floatText(p.x, p.y - 360, `CHAIN ×${s.chain + 1}`, '#ff8ac4', 30); sfx('charge'); }
    floatText(p.x, p.y - 320, d.name + '!', d.col, 26);
  }

  function runSkill() {
    const p = S.p, A = p.act, d = SK[A.code], t = ++A.t;
    let dx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), dy = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0);
    if (A.code === 'KeyQ') {                      // 올려베기: 짧게 파고들며 띄움
      if (t === 1) sfx('swing', 2);
      if (t <= 8) p.x += p.face * 5;
      if (t === 8) { S.fx.push({ k: 'slash', x: p.x + p.face * 60, y: p.y - 190, face: p.face, big: true, life: 12, col: d.col }); if (skHit(p.x + p.face * 80, p.y, 120, 50, 14, 'launch')) shake(6); sfx('heavy'); }
    } else if (A.code === 'KeyW') {               // 돌진찌르기: 앞으로 쭉 미끄러지며 여러 번 찌름, 무적
      p.inv = Math.max(p.inv, 3);
      if (t === 1) sfx('rush');
      if (t <= 15) { p.x += p.face * 21; if (t % 2 === 0) S.fx.push({ k: 'dust', x: p.x - p.face * 30, y: p.y, life: 14 }); }
      if (t === 4 || t === 8 || t === 12) { skHit(p.x + p.face * 40, p.y, 110, 50, 8, 'hit'); S.fx.push({ k: 'slash', x: p.x + p.face * 70, y: p.y - 150, face: p.face, big: false, life: 8, col: d.col }); sfx('hit'); }
      if (t === 16) { skHit(p.x + p.face * 60, p.y, 130, 55, 12, 'launch'); S.fx.push({ k: 'slash', x: p.x + p.face * 80, y: p.y - 160, face: p.face, big: true, life: 12, col: d.col }); shake(5); sfx('heavy'); }
    } else if (A.code === 'KeyE') {               // 회오리: 돌면서 움직일 수 있음, 주변 다단히트
      if (dx) p.face = dx; p.x += dx * 2.6; p.y += dy * 1.8;
      if (t % 9 === 6) { const last = t > 45; skHit(p.x, p.y, 160, 60, last ? 11 : 6, last ? 'launch' : 'hit'); S.fx.push({ k: 'ring', x: p.x, y: p.y - 120, life: 12 }); S.fx.push({ k: 'slash', x: p.x + ((t / 9 | 0) % 2 ? -1 : 1) * 60, y: p.y - 150, face: (t / 9 | 0) % 2 ? -1 : 1, big: true, life: 9, col: d.col }); sfx('spin'); shake(3); }
    } else if (A.code === 'KeyR') {               // 지진: 뛰어올라 내려찍기, 넓은 충격파
      p.inv = Math.max(p.inv, 3);
      if (t === 1) sfx('jump');
      if (t <= 22) p.z = -Math.sin(t / 22 * Math.PI / 2) * 170; else if (t <= 26) p.z = -170 * (1 - (t - 22) / 4); else p.z = 0;
      if (t <= 22) p.x += p.face * 3;
      if (t === 26) {
        p.z = 0; skHit(p.x, p.y, 320, 95, 32, 'launch'); sfx('slam'); sfx('heavy'); shake(16); S.stop = Math.max(S.stop, 6); vib(60);
        for (let i = 0; i < 3; i++) S.fx.push({ k: 'ring', x: p.x, y: p.y - 120 + i * 10, life: 12 + i * 5 });
        S.fx.push({ k: 'wave', x: p.x, y: p.y - 120, face: 1, life: 16 }); S.fx.push({ k: 'wave', x: p.x, y: p.y - 120, face: -1, life: 16 });
        for (let i = 0; i < 8; i++) S.fx.push({ k: 'dust', x: p.x + (i - 3.5) * 70, y: p.y, life: 20 });
      }
    }
    if (t >= d.dur) { p.act = null; p.z = 0; st().chainT = 40; }
  }

  // ── updatePlayer 감싸기 ──
  const oUP = updatePlayer;
  updatePlayer = function () {
    const p = S.p, s = st();
    const sp = s.fever > 0 ? 2 : 1;
    for (const c of CODES) if (s.cd[c] > 0) s.cd[c] = Math.max(0, s.cd[c] - sp);
    if (s.comboT > 0 && --s.comboT === 0) s.combo = 0;
    if (s.pop > 0) s.pop--;
    if (s.chainT > 0 && --s.chainT === 0) s.chain = 0;
    if (s.fever > 0 && --s.fever === 0) say('피버 끝', '#ccc', 60);
    if (!s.told) { s.told = true; say('스킬 Q·W·E·R — 공격·스킬 도중에 누르면 끊고 바로 이어짐 (연계할수록 CHAIN 보너스)', '#ff8ac4', 260); }
    for (const c of CODES) if (P[c]) {
      P[c] = false;
      if (s.cd[c] > 0) { sfx('nope'); continue; }
      if (canCast(p.act)) { cast(c); break; }
    }
    if (p.act && p.act.k === 'sk') {
      if (p.hurt > 0) p.hurt--; if (p.inv > 0) p.inv--; if (p.dodgeCd > 0) p.dodgeCd--; if (p.spCd > 0) p.spCd--; if (p.parryCd > 0) p.parryCd--;
      if (p.down > 0) { p.act = null; p.z = 0; return oUP(); }
      runSkill(); return;
    }
    return oUP();
  };

  // ── 콤보·치명타·피버 ──
  function addCombo(x, y) {
    const s = st(); s.combo++; s.comboT = COMBO_KEEP; s.pop = 10; if (s.combo > s.best) s.best = s.combo;
    if (s.combo === 10) say('10 HIT! 좋아!', '#9fd4ff', 70);
    if (s.combo === 20) say('20 HIT!! 미쳤다!', '#ffd45a', 80);
    if (s.combo === FEVER_AT && !s.fever) { s.fever = FEVER_DUR; say('🔥 FEVER TIME!! 공격력↑ · 돈 2배 · 스킬 쿨 2배속 🔥', '#ffb02e', 220); sfx('fanfare'); shake(10); vib(80); }
    if (s.combo === 50) say('50 HIT!!! 전라도의 전설', '#ff8ac4', 100);
  }
  function rollCrit(dmg) {
    const s = st(), crit = Math.random() < (s.fever > 0 ? 0.25 : 0.12);
    return { crit, dmg: dmg * (crit ? 1.8 : 1) * (s.fever > 0 ? 1.3 : 1) };
  }
  function critFx(x, y) { floatText(x, y - 330, '치명타!!', '#ffd45a', 34); S.stop = Math.max(S.stop, 7); shake(7); vib(25); S.fx.push({ k: 'spark', x, y: y - 160, life: 14 }); }

  const oHE = hitEnemy;
  hitEnemy = function (e, dmg, kind, dir, fromAir) {
    const r = rollCrit(dmg), hp0 = e.hp, res = oHE(e, r.dmg, kind, dir, fromAir);
    if (e.hp < hp0) { addCombo(e.x, e.y); if (r.crit) critFx(e.x, e.y); }
    return res;
  };
  if (typeof hitBoss === 'function') {
    const oHB = hitBoss;
    hitBoss = function (...a) {
      const i = a.findIndex(v => typeof v === 'number'); const b = (typeof a[0] === 'object' && a[0]) ? a[0] : S.boss;
      let r = { crit: false }; if (i >= 0) { r = rollCrit(a[i]); a[i] = r.dmg; }
      const hp0 = b ? b.hp : 0, res = oHB.apply(this, a);
      if (b && b.hp < hp0) { addCombo(b.x, b.y); if (r.crit) critFx(b.x, b.y - 40); }
      return res;
    };
  }
  const oHP = hurtPlayer;
  hurtPlayer = function (...a) {
    const p = S.p, hp0 = p.hp, guard = p.act && p.act.k === 'guard', res = oHP.apply(this, a);
    if (p.hp < hp0 && !guard) { const s = st(); if (s.combo >= 5) floatText(p.x, p.y - 360, `콤보 끊김 (${s.combo})`, '#aaa', 22); s.combo = 0; s.comboT = 0; }
    return res;
  };
  const oDC = dropCoins;
  dropCoins = function (x, y, total) { return oDC(x, y, st().fever > 0 ? total * 2 : total); };

  // ── 그리기 ──
  const SKPOSE = {
    KeyQ: A => ({ k: 'atk', t: Math.min(A.t, 14), a: { start: 6, active: 6, rec: 16, kind: 'launch' } }),
    KeyW: () => ({ k: 'charge', t: 0 }),
    KeyE: A => ({ k: 'special', t: A.t }),
    KeyR: A => (A.t < 26 ? { k: 'charge', t: 0 } : { k: 'rec', t: 0 }),
  };
  const oDP = drawPlayer;
  drawPlayer = function () {
    const p = S.p, A = p.act, s = st();
    if (s.fever > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const r = 70 + Math.sin(S.t / 4) * 8; const gr = g.createRadialGradient(p.x - S.cam, p.y - 150 + p.z, 10, p.x - S.cam, p.y - 150 + p.z, r * 2.2); gr.addColorStop(0, 'rgba(255,190,60,.55)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(p.x - S.cam - r * 2.2, p.y - 150 + p.z - r * 2.2, r * 4.4, r * 4.4); g.restore(); }
    if (A && A.k === 'sk') { p.act = SKPOSE[A.code](A); try { oDP(); } finally { p.act = A; } }
    else oDP();
  };
  const oHUD = drawHUD;
  drawHUD = function () {
    oHUD(); const s = st();
    // 스킬 아이콘 (오른쪽 아래)
    if (!IS_TOUCH) CODES.forEach((c, i) => { const d = SK[c]; cdIcon(W - 340 + i * 82, H - 52, d.key, d.name, s.cd[c], d.cd, d.col); });
    // 콤보 카운터
    if (s.combo >= 2) {
      const sc = 1 + s.pop * 0.05, col = s.fever > 0 ? '#ffb02e' : s.combo >= 20 ? '#ff8ac4' : s.combo >= 10 ? '#ffd45a' : '#fff';
      g.save(); g.translate(W - 40, 235); g.scale(sc, sc); g.globalAlpha = Math.min(1, s.comboT / 30 + 0.2);
      g.shadowColor = '#000'; g.shadowBlur = 8; text(String(s.combo), 0, 0, 54, col, 'right'); text('HIT', 0, 26, 20, col, 'right'); g.restore();
      g.fillStyle = '#0008'; g.fillRect(W - 140, 270, 100, 5); g.fillStyle = col; g.fillRect(W - 140, 270, 100 * s.comboT / COMBO_KEEP, 5);
    }
    // 피버
    if (s.fever > 0) {
      g.save(); g.globalAlpha = 0.18 + Math.sin(S.t / 6) * 0.08; g.strokeStyle = '#ffb02e'; g.lineWidth = 24; g.strokeRect(0, 0, W, H); g.restore();
      text('🔥 FEVER', W / 2, 92, 22, '#ffb02e', 'center'); g.fillStyle = '#0008'; g.fillRect(W / 2 - 80, 98, 160, 6); g.fillStyle = '#ffb02e'; g.fillRect(W / 2 - 80, 98, 160 * s.fever / FEVER_DUR, 6);
    }
  };

  // ── 시험: ?sktest → 졸개 깔고 Q→W→E→R 연계 반복 ──
  const q = new URLSearchParams(location.search);
  if (q.has('sktest')) addEventListener('load', () => setTimeout(() => {
    let err = null, log = [];
    try {
      S.mode = 'play'; S.lock = { a: S.p.x - 400, b: S.p.x + 900 };
      for (let i = 0; i < 8; i++) spawnMinion(S.p.x + 120 + i * 50, 'grunt', S.p.y + (i % 3 - 1) * 20);
      const seq = ['KeyZ', 'KeyQ', 'KeyW', 'KeyE', 'KeyR'];
      for (let f = 0, k = 0; f < 1500; f++) {
        S.p.hp = S.p.maxHp; for (const c in P) P[c] = false;
        if (f % 14 === 0) { const c = seq[k++ % seq.length]; P[c] = true; K[c] = true; if (c === 'KeyZ') setTimeout(() => K.KeyZ = false, 0); }
        if (f % 14 === 3) K.KeyZ = false;
        if (f % 300 === 0) for (const c of CODES) st().cd[c] = 0;
        update(); draw();
        if (S.p.act && S.p.act.k === 'sk' && S.p.act.t === 1) log.push(S.p.act.code.slice(3) + (st().chain ? 'c' + st().chain : ''));
        if (f % 400 === 0) for (let i = 0; i < 6; i++) spawnMinion(S.p.x + 100 + i * 60, 'grunt', S.p.y);
      }
    } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
    const s = st(); document.title = `sk err=${err} best=${s.best} fever=${s.fever} casts=${log.length} seq=${log.slice(0, 16).join(',')} killed=${S.enemies.filter(e => e.dead).length}`;
  }, 600));
})();
