// 전체화면 버튼: 안드로이드·PC는 진짜 전체화면(+가로 고정), 아이폰은 '홈 화면에 추가' 안내.
// 한 번 켜면 기억했다가 다음 페이지(스테이지 넘어갈 때)에서 첫 터치에 다시 전체화면.
(function () {
  const ua = navigator.userAgent, inApp = /; wv\)/.test(ua) || /\bwv\b/.test(ua);
  const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
  if (inApp || standalone) return;                       // 앱·홈 화면 실행은 이미 전체화면
  const de = document.documentElement, canFs = !!(de.requestFullscreen || de.webkitRequestFullscreen);
  const isIOS = /iP(hone|od|ad)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const store = v => { try { v === undefined ? 0 : localStorage.setItem('jeolla_fs', v); return localStorage.getItem('jeolla_fs') === '1'; } catch (e) { return false; } };
  function enter() {
    const r = de.requestFullscreen ? de.requestFullscreen({ navigationUI: 'hide' }) : de.webkitRequestFullscreen();
    Promise.resolve(r).then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
  }
  function exit() { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
  const st = document.createElement('style');
  st.textContent = `#fsb{position:fixed;left:1vw;top:18vh;z-index:15;padding:4px 9px;font-size:20px!important;border-radius:10px;background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.45);color:#fff;font:700 12px "Apple SD Gothic Neo",sans-serif;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:none}
  #fsb.menu{position:static;font-size:16px!important;display:block;width:min(420px,100%);box-sizing:border-box;margin:6px auto 0;padding:12px;font-size:16px;text-align:center;background:#2a2a35;border:0;border-radius:14px}
  #fstip{position:fixed;inset:0;z-index:30;background:rgba(0,0,0,.85);color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font:700 17px/1.7 "Apple SD Gothic Neo",sans-serif;padding:24px}`;
  document.head.appendChild(st);
  const isMenu = !document.querySelector('canvas');
  const b = document.createElement('div'); b.id = 'fsb'; b.title = '전체화면';
  const label = () => b.textContent = isMenu ? (isFs() ? '⤡ 전체화면 끄기' : '⛶ 전체화면으로 보기') : (isFs() ? '⤡' : '⛶');
  label(); document.addEventListener('fullscreenchange', label); document.addEventListener('webkitfullscreenchange', label);
  if (isMenu) { b.className = 'menu'; const go = document.querySelector('.go'); go ? go.after(b) : document.body.prepend(b); } else document.body.appendChild(b);
  function tap(e) {
    e.preventDefault(); e.stopPropagation();
    if (!canFs || isIOS) {
      const t = document.createElement('div'); t.id = 'fstip';
      t.innerHTML = '아이폰은 이렇게 하면 전체화면이에요<br><br>① 사파리 아래쪽 <b>공유 버튼(□↑)</b><br>② <b>홈 화면에 추가</b><br>③ 홈 화면의 아이콘으로 실행<br><br><small>(아무 데나 누르면 닫힘)</small>';
      t.onclick = t.ontouchend = ev => { ev.preventDefault(); t.remove(); }; document.body.appendChild(t); return;
    }
    if (isFs()) { exit(); store('0'); } else { enter(); store('1'); }
  }
  b.addEventListener('touchend', tap, { passive: false }); b.addEventListener('click', tap);
  // 전에 전체화면을 켰으면, 이 페이지 첫 터치(사용자 동작)에 자동으로 다시 켬
  if (canFs && !isIOS && store()) {
    const again = () => { if (!isFs()) enter(); };
    document.addEventListener('touchend', again, { once: true, capture: true });
    document.addEventListener('click', again, { once: true, capture: true });
  }
})();
