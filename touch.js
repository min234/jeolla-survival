// 휴대폰 전용 조작 (모바일 액션게임식 배치)
// - 왼쪽 절반 어디든 손가락을 대면 그 자리에 조이스틱이 생김(끝까지 밀면 달리기). 톡 치기만 하면 '확인'.
// - 오른쪽 아래 큰 공격 버튼, 그 둘레로 스킬 4개(엄지 닿는 곳), 그 왼쪽에 점프·구르기·막기, 위에 일섬.
// - 궁극기·약점템·수곤은 쓸 수 있을 때만 나타남. 확인·나가기·다시는 필요한 화면에서만 나타남.
// 버튼은 키보드 키(e.code)를 대신 눌러 주므로 게임 코드는 그대로.
(function () {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return;
  const css = `
  #tc{position:fixed;inset:0;pointer-events:none;z-index:10;font-family:"Apple SD Gothic Neo",sans-serif;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  #tc .b{position:absolute;pointer-events:auto;border-radius:50%;background:rgba(20,20,28,.42);border:2px solid rgba(255,255,255,.55);color:#fff;
    display:flex;align-items:center;justify-content:center;flex-direction:column;font-weight:800;line-height:1.1;text-align:center;touch-action:none;text-shadow:0 1px 3px #000;box-sizing:border-box}
  #tc .b span{position:relative;z-index:1}
  #tc .b.on{background:rgba(255,212,90,.6)!important;transform:scale(.93)}
  #tc .b.hide{display:none}
  #tc .b.z{background:rgba(255,90,90,.35);border-color:rgba(255,200,200,.8)}
  #tc .b.sk{border-width:3px}
  #tc .b.sp{background:rgba(120,190,255,.35)}
  #tc .cdt{position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(0,0,0,.68) var(--cd,0%),transparent 0);pointer-events:none}
  #tc .ctx{position:absolute;pointer-events:auto;padding:12px 22px;border-radius:14px;background:rgba(0,0,0,.6);border:2px solid rgba(255,255,255,.6);color:#fff;font-weight:800;font-size:17px;touch-action:none}
  #tc .ctx.hide{display:none}
  #tc .ctx.ok{background:rgba(255,212,90,.88);color:#111;border-color:#ffd45a}
  #joyB{position:absolute;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;background:rgba(255,255,255,.10);border:2px solid rgba(255,255,255,.35);pointer-events:none;display:none}
  #joyK{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:rgba(255,255,255,.5)}
  #joyZ{position:absolute;left:0;top:18vh;width:46vw;bottom:0;pointer-events:auto;touch-action:none}
  #joyHint{position:absolute;left:5vw;bottom:10vh;padding:8px 12px;border-radius:10px;background:rgba(0,0,0,.35);color:rgba(255,255,255,.7);font-size:13px;font-weight:700;pointer-events:none}
  #rot{position:fixed;inset:0;z-index:20;background:#0b0b0e;color:#fff;display:none;align-items:center;justify-content:center;text-align:center;font:700 20px "Apple SD Gothic Neo",sans-serif;padding:20px}
  @media (orientation:portrait){#rot{display:flex}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const rot = document.createElement('div'); rot.id = 'rot'; rot.innerHTML = '📱↻<br><br>휴대폰을 가로로 돌려 주세요'; document.body.appendChild(rot);
  const tc = document.createElement('div'); tc.id = 'tc'; document.body.appendChild(tc);
  const G = () => { try { return S; } catch (e) { return null; } };

  const down = new Set();
  function key(code, on) {
    if (on === down.has(code)) return; on ? down.add(code) : down.delete(code);
    window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  }
  function tapKey(code) { key(code, true); setTimeout(() => key(code, false), 60); }
  function unlock() { try { if (typeof ac === 'function') { const a = ac(); if (a.state !== 'running') a.resume(); } } catch (e) {}
    try { if (typeof bgmNow !== 'undefined' && bgmNow && BGM[bgmNow] && BGM[bgmNow].paused) BGM[bgmNow].play().catch(() => {}); } catch (e) {} }

  // ── 버튼: [id, 키, 글자, 종류] ──
  const DEF = [
    ['z', 'KeyZ', '공격', 'z'],
    ['q', 'KeyQ', '올려<br>베기', 'sk'], ['w', 'KeyW', '돌진', 'sk'], ['e', 'KeyE', '회오리', 'sk'], ['r', 'KeyR', '지진', 'sk'],
    ['x', 'KeyX', '점프', ''], ['a', 'KeyA', '구르기', ''], ['s', 'KeyS', '막기', ''], ['c', 'KeyC', '일섬', 'sk'],
    ['u', 'Space', '궁극기', 'sp'], ['d', 'KeyD', '약점템', 'sp'], ['f', 'KeyF', '수곤', 'sp'],
  ];
  const BT = {};
  for (const [id, code, label, kind] of DEF) {
    const el = document.createElement('div'); el.className = 'b ' + kind; el.innerHTML = `<span>${label}</span>`;
    if (kind === 'sk' || id === 'a') { const c = document.createElement('div'); c.className = 'cdt'; el.appendChild(c); }
    tc.appendChild(el); BT[id] = el;
    const on = e => { e.preventDefault(); e.stopPropagation(); unlock(); el.classList.add('on'); key(code, true); };
    const off = e => { e.preventDefault(); e.stopPropagation(); el.classList.remove('on'); key(code, false); };
    el.addEventListener('touchstart', on, { passive: false }); el.addEventListener('touchend', off, { passive: false }); el.addEventListener('touchcancel', off, { passive: false });
  }
  const SKC = { q: 'KeyQ', w: 'KeyW', e: 'KeyE', r: 'KeyR' };
  BT.q.style.borderColor = '#9fd4ff'; BT.w.style.borderColor = '#7dffa1'; BT.e.style.borderColor = '#ffd45a'; BT.r.style.borderColor = '#ff8ac4'; BT.c.style.borderColor = '#ffd45a';

  function place(el, cx, cy, d, fs) { Object.assign(el.style, { left: (cx - d / 2) + 'px', top: (cy - d / 2) + 'px', width: d + 'px', height: d + 'px', fontSize: fs + 'px' }); }
  function layout() {
    const Wd = innerWidth, Hd = innerHeight, u = Math.min(Hd, Wd * 0.5);
    const zd = u * 0.28, zcx = Wd - zd / 2 - Math.max(12, Wd * 0.025), zcy = Hd - zd / 2 - u * 0.05;
    place(BT.z, zcx, zcy, zd, u * 0.065);
    // 공격 버튼 둘레 고리: 왼쪽(Q) → 위(R)
    const sd = u * 0.155, R = zd / 2 + sd / 2 + u * 0.065;
    ['q', 'w', 'e', 'r'].forEach((id, i) => { const a = Math.PI * (1 - i * 0.19); place(BT[id], zcx + Math.cos(a) * R, zcy - Math.sin(a) * R, sd, u * 0.037); });
    // 고리 왼쪽: 아래 줄 점프·구르기, 윗줄 막기·일섬
    const md = u * 0.145, lx = zcx - R - sd / 2 - md / 2 - u * 0.03, uy = zcy - md - u * 0.045;
    place(BT.x, lx, zcy + u * 0.02, md, u * 0.037); place(BT.a, lx - md - u * 0.03, zcy + u * 0.03, md, u * 0.035);
    place(BT.s, lx - md * 0.15, uy, md, u * 0.037); place(BT.c, lx - md * 1.25, uy, md, u * 0.037);
    // 오른쪽 위: 궁극기·약점템·수곤 (쓸 수 있을 때만)
    const pd = u * 0.15, py = u * 0.30;
    place(BT.u, Wd - pd / 2 - 12, py, pd, u * 0.034); place(BT.d, Wd - pd * 1.6 - 14, py, pd, u * 0.033); place(BT.f, Wd - pd * 2.7 - 16, py, pd, u * 0.034);
  }
  layout(); addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 200));

  // ── 확인·나가기·다시 (필요한 화면에서만) ──
  const CTX = {};
  for (const [id, code, label, pos] of [['ok', 'Enter', '확인 ▶', 'left:50%;bottom:5vh;transform:translateX(-50%)'], ['esc', 'Escape', '나가기', 'left:2vw;top:24vh'], ['re', 'KeyR', '다시 하기', 'left:2vw;top:38vh']]) {
    const el = document.createElement('div'); el.className = 'ctx hide' + (id === 'ok' ? ' ok' : ''); el.style.cssText += pos; el.textContent = label; tc.appendChild(el); CTX[id] = el;
    el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); unlock(); key(code, true); }, { passive: false });
    el.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); key(code, false); }, { passive: false });
  }

  // ── 떠다니는 조이스틱 ──
  const zone = document.createElement('div'); zone.id = 'joyZ'; tc.insertBefore(zone, tc.firstChild);
  const base = document.createElement('div'); base.id = 'joyB'; base.innerHTML = '<div id="joyK"></div>'; tc.appendChild(base);
  const hint = document.createElement('div'); hint.id = 'joyHint'; hint.textContent = '왼쪽 아무 데나 대고 밀어서 이동 · 끝까지 밀면 달리기'; tc.appendChild(hint);
  const knob = base.firstChild; let jid = null, ox = 0, oy = 0, t0 = 0, moved = false, runSent = 0;
  function joyMove(t) {
    const R = 75; let dx = (t.clientX - ox) / R, dy = (t.clientY - oy) / R; const d = Math.hypot(dx, dy);
    if (d > 0.25) moved = true; if (d > 1) { dx /= d; dy /= d; }
    knob.style.transform = `translate(${dx * R * 0.6}px,${dy * R * 0.6}px)`;
    const th = 0.35; key('ArrowLeft', dx < -th); key('ArrowRight', dx > th); key('ArrowUp', dy < -th * 1.2); key('ArrowDown', dy > th * 1.2);
    const far = Math.abs(dx) > 0.92 ? Math.sign(dx) : 0;      // 끝까지 밀면 달리기 = 같은 방향 두 번 누름
    if (far && runSent !== far) { runSent = far; const c = far > 0 ? 'ArrowRight' : 'ArrowLeft';
      const seq = [[0, false], [40, true], [80, false], [120, true]];   // 짧게 두 번 = 달리기
      for (const [ms, v] of seq) setTimeout(() => { if (jid !== null) key(c, v); }, ms); }
    if (!far && Math.abs(dx) < 0.6) runSent = 0;
  }
  function joyEnd() { jid = null; base.style.display = 'none'; knob.style.transform = ''; runSent = 0; ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].forEach(c => key(c, false)); }
  zone.addEventListener('touchstart', e => { e.preventDefault(); unlock(); if (jid !== null) return; const t = e.changedTouches[0]; jid = t.identifier; ox = t.clientX; oy = t.clientY; t0 = Date.now(); moved = false;
    base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.style.display = 'block'; }, { passive: false });
  zone.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) joyMove(t); }, { passive: false });
  const zEnd = e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) { const tap = !moved && Date.now() - t0 < 250; joyEnd(); if (tap) tapKey('Enter'); } };
  zone.addEventListener('touchend', zEnd, { passive: false }); zone.addEventListener('touchcancel', zEnd, { passive: false });

  // 화면(캔버스) 탭 = 확인 (타이틀·대화·엔딩 넘기기)
  const cv = document.querySelector('canvas');
  if (cv) cv.addEventListener('touchstart', e => { e.preventDefault(); unlock(); tapKey('Enter'); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());

  // ── 상황 따라 버튼 보이기/숨기기 + 쿨타임 ──
  const show = (el, v) => el.classList.toggle('hide', !v);
  const cdSet = (id, v, max) => { const c = BT[id].querySelector('.cdt'); if (c) c.style.setProperty('--cd', (max > 0 ? Math.max(0, Math.min(1, v / max)) * 100 : 0) + '%'); };
  function tick() {
    const s = G(); if (!s || !s.p) return;
    const fight = s.mode === 'play' && !s.clear && !s.dead;
    for (const id of ['q', 'w', 'e', 'r', 'x', 'a', 's', 'c']) show(BT[id], fight);
    show(BT.u, fight && !!(s.ult && s.ult.on));
    show(BT.d, fight && !!s.items && Object.values(s.items).some(v => v > 0));
    show(BT.f, fight && !!s.sugon);
    show(CTX.ok, !fight && s.mode !== 'gamble');
    show(CTX.esc, s.mode === 'shop');
    show(CTX.re, !!(s.dead || s.clear));
    hint.style.display = fight && jid === null && !moved && s.t < 900 ? 'block' : 'none';
    try { if (s.sk && window.SKILLS) for (const id in SKC) cdSet(id, s.sk.cd[SKC[id]] || 0, SKILLS[SKC[id]].cd); } catch (e) {}
    try { cdSet('c', s.p.spCd || 0, CFG.special.cd); cdSet('a', s.p.dodgeCd || 0, Math.round(CFG.dodge.cd * (s.p.dodgeMul || 1))); } catch (e) {}
    try { if (s.ult && s.ult.on) BT.u.style.background = s.ult.g >= 100 ? 'rgba(255,212,90,.7)' : `conic-gradient(rgba(120,190,255,.6) ${s.ult.g}%, rgba(20,20,28,.42) 0)`; } catch (e) {}
    try { const n = s.items ? Object.values(s.items).reduce((a, b) => a + b, 0) : 0; BT.d.firstChild.innerHTML = `약점템<br>×${n}`; } catch (e) {}
  }
  setInterval(tick, 100); tick();
})();
