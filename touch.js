// 휴대폰 터치 조작: 화면 버튼을 누르면 키보드 키(e.code)를 대신 눌러 준다. 게임 코드는 그대로.
(function () {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return;
  const css = `
  #tc{position:fixed;inset:0;pointer-events:none;z-index:10;font-family:"Apple SD Gothic Neo",sans-serif;user-select:none;-webkit-user-select:none}
  #tc .b{position:absolute;pointer-events:auto;border-radius:50%;background:rgba(255,255,255,.16);border:2px solid rgba(255,255,255,.45);color:#fff;
    display:flex;align-items:center;justify-content:center;flex-direction:column;font-weight:700;line-height:1.05;touch-action:none}
  #tc .b small{font-size:9px;font-weight:600;opacity:.85}
  #tc .b.on{background:rgba(255,212,90,.55)}
  #tc #joy{position:absolute;left:3vw;bottom:5vh;width:min(34vh,180px);height:min(34vh,180px);border-radius:50%;background:rgba(255,255,255,.10);border:2px solid rgba(255,255,255,.35);pointer-events:auto;touch-action:none}
  #tc #knob{position:absolute;left:50%;top:50%;width:42%;height:42%;margin:-21% 0 0 -21%;border-radius:50%;background:rgba(255,255,255,.45)}
  #tc .top{position:absolute;pointer-events:auto;padding:6px 12px;border-radius:10px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.4);color:#fff;font-size:12px;font-weight:700;touch-action:none;opacity:.8}
  #rot{position:fixed;inset:0;z-index:20;background:#0b0b0e;color:#fff;display:none;align-items:center;justify-content:center;text-align:center;font:700 20px "Apple SD Gothic Neo",sans-serif;padding:20px}
  @media (orientation:portrait){#rot{display:flex}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const rot = document.createElement('div'); rot.id = 'rot'; rot.innerHTML = '📱↻<br><br>휴대폰을 가로로 돌려 주세요'; document.body.appendChild(rot);
  const tc = document.createElement('div'); tc.id = 'tc'; document.body.appendChild(tc);
  const down = new Set();
  function key(code, on) {
    if (on === down.has(code)) return; on ? down.add(code) : down.delete(code);
    window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  }
  function unlock() { try { if (typeof ac === 'function') { const a = ac(); if (a.state !== 'running') a.resume(); } } catch (e) {}
    try { if (typeof bgmNow !== 'undefined' && bgmNow && BGM[bgmNow] && BGM[bgmNow].paused) BGM[bgmNow].play().catch(() => {}); } catch (e) {} }
  // 오른쪽 버튼: [코드, 글자, 설명, 오른쪽(vw), 아래(vh), 크기(vh)]
  const B = [
    ['KeyZ', 'Z', '공격', 13, 6, 17], ['KeyX', 'X', '점프', 2.5, 15, 14], ['KeyA', 'A', '구르기', 22, 21, 13],
    ['KeyS', 'S', '막기', 12, 27, 13], ['KeyC', 'C', '일섬', 2.5, 34, 12], ['Space', '궁', '캡틴홍어', 23, 40, 12],
    ['KeyD', 'D', '약점템', 13, 47, 11], ['KeyF', 'F', '수곤', 3, 52, 11],
    // 아래 줄: 연속 스킬 (공격 중에 눌러 이어 쓰기)
    ['KeyQ', 'Q', '올려베기', 60, 3, 12], ['KeyW', 'W', '돌진', 51, 3, 12], ['KeyE', 'E', '회오리', 42, 3, 12], ['KeyR', 'R', '지진', 33, 3, 12],
  ];
  for (const [code, t, sub, r, b, s] of B) {
    const el = document.createElement('div'); el.className = 'b';
    el.style.cssText = `right:${r}vw;bottom:${b}vh;width:${s}vh;height:${s}vh;font-size:${s * 0.3}vh`;
    el.innerHTML = `${t}<small>${sub}</small>`; tc.appendChild(el);
    el.dataset.code = code;
    const on = e => { e.preventDefault(); unlock(); el.classList.add('on'); key(code, true); };
    const off = e => { e.preventDefault(); el.classList.remove('on'); key(code, false); };
    el.addEventListener('touchstart', on, { passive: false }); el.addEventListener('touchend', off, { passive: false }); el.addEventListener('touchcancel', off, { passive: false });
  }
  // 위쪽: 확인(Enter)·나가기(Esc)
  for (const [code, t, side] of [['Enter', '확인', 'left:2vw;top:30vh'], ['Escape', '나가기', 'left:2vw;top:40vh'], ['KeyR', '다시', 'left:2vw;top:50vh']]) {
    const el = document.createElement('div'); el.className = 'top'; el.style.cssText = side; el.textContent = t; tc.appendChild(el);
    el.addEventListener('touchstart', e => { e.preventDefault(); unlock(); key(code, true); }, { passive: false });
    el.addEventListener('touchend', e => { e.preventDefault(); key(code, false); }, { passive: false });
  }
  // 왼쪽 조이스틱 → 방향키 (대각선 가능, 빠르게 두 번 밀면 달리기)
  const joy = document.createElement('div'); joy.id = 'joy'; joy.innerHTML = '<div id="knob"></div>'; tc.appendChild(joy);
  const knob = joy.firstChild; let jid = null;
  function joyMove(t) {
    const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (t.clientX - cx) / R, dy = (t.clientY - cy) / R; const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
    knob.style.transform = `translate(${dx * R * 0.6}px,${dy * R * 0.6}px)`;
    const th = 0.35; key('ArrowLeft', dx < -th); key('ArrowRight', dx > th); key('ArrowUp', dy < -th); key('ArrowDown', dy > th);
  }
  function joyEnd() { jid = null; knob.style.transform = ''; ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].forEach(c => key(c, false)); }
  joy.addEventListener('touchstart', e => { e.preventDefault(); unlock(); const t = e.changedTouches[0]; jid = t.identifier; joyMove(t); }, { passive: false });
  joy.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) joyMove(t); }, { passive: false });
  joy.addEventListener('touchend', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) joyEnd(); }, { passive: false });
  joy.addEventListener('touchcancel', joyEnd);
  // 화면(캔버스) 탭 = 확인: 타이틀·대화·엔딩 넘기기용
  const cv = document.querySelector('canvas');
  if (cv) cv.addEventListener('touchstart', e => { e.preventDefault(); unlock(); key('Enter', true); setTimeout(() => key('Enter', false), 60); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
  // 스킬 쿨타임이면 버튼을 어둡게 + 남은 칸 표시
  const skBtns = [...tc.querySelectorAll('.b')].filter(el => /^Key[QWER]$/.test(el.dataset.code));
  setInterval(() => { try { const sk = S.sk; if (!sk) return; for (const el of skBtns) { const c = sk.cd[el.dataset.code] || 0, max = (window.SKILLS && SKILLS[el.dataset.code].cd) || 1;
    el.style.opacity = c > 0 ? 0.45 : 1; el.style.background = c > 0 ? `linear-gradient(to top, rgba(255,255,255,.16) ${100 - c / max * 100}%, rgba(0,0,0,.5) 0)` : ''; } } catch (e) {} }, 120);
})();
