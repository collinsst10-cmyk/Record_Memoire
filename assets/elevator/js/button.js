/**
 * 심야 승강기 — CLOSE 단추 「딸깍」(콜린스가 고름, 2026-12-30)
 * 손을 댄 순간 네 점 들어가고, 누르고 있는 동안 그대로, 떼면 튀어나옴. 불빛은 쓰지 않음.
 * 아이폰은 웹에서 진동을 부를 수 없어, 단추 위에 투명한 스위치를 덮어 손이 직접 스위치를 누르게 함(콜린스 아이폰에서 확인).
 * 스위치가 울리지 않는 기기에서도 단추는 pointerdown 으로 똑같이 움직임.
 */
window.EV = window.EV || {};
EV.button = (function () {
  const K = { down: .035, up: .07, deep: 4, dim: .2, min: .07 };           // 들어가는 · 나오는 시간(초) · 깊이(점) · 어두워짐 · 아주 짧게 눌러도 들어가 있는 시간
  let held = false, at = -9, out = -9, p = 0, clock = 0, ghost = -9;
  /** 단추 그림 한 장 → 깊이 0~4 의 다섯 장(구멍과 위쪽 그늘까지 그려 둠). D 는 점 하나의 크기 */
  function frames(btn, D) {
    const w = btn.width, h = btn.height;
    return Array.from({ length: K.deep + 1 }, (_, q) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); if (!q) { g.drawImage(btn, 0, 0); return c; }
      const i = Math.ceil(q / 2) * D, y = q * D, W = w - i * 2, H = Math.min(h - i, h - y), n = q + 3, m = i / D + 1; g.fillStyle = "#050707"; g.fillRect(0, 0, w, h); g.drawImage(btn, 0, 0, w, h, i, y, W, H);
      g.fillStyle = `rgb(0 0 0 / ${K.dim * q / K.deep})`; g.fillRect(i, y, W, H);
      for (let k = 0; k < n; k++) { g.fillStyle = `rgb(0 0 0 / ${.6 * (1 - k / n)})`; g.fillRect(i, y + k * D, W, D); }
      for (let k = 0; k < m; k++) { g.fillStyle = `rgb(0 0 0 / ${.4 * (1 - k / m)})`; g.fillRect(i + k * D, y, D, H); }
      g.fillStyle = "rgb(214 222 205 / .35)"; g.fillRect(D, h - D, w - D * 2, D); return c;
    });
  }
  /** 매 장면: 지금 깊이 q(0~4), 튀어나온 순간 한 점 위로 lift */
  function step(dt) {
    clock += dt; if (held || clock - at < K.min || clock < ghost) p = Math.min(1, p + dt / K.down); else p = Math.max(0, p - dt / K.up);
    if (p > 0) out = clock; return { q: Math.round(p * K.deep), lift: p === 0 && clock - out < .05 ? 1 : 0 };
  }
  /** el 단추, on.down() 이 false 면 눌리지 않음(멈춤 · 끝 화면), on.up() 은 뗄 때 */
  function bind(el, on) {
    const box = el.parentNode, press = () => { if (held || on.down() === false) return; held = true; at = clock; }, release = () => { if (!held) return; held = false; on.up(); };
    const tap = () => { press(); setTimeout(release, 120); };
    if (!navigator.vibrate && navigator.maxTouchPoints > 0) {               // 아이폰 · 아이패드
      const s = document.createElement("input"); s.type = "checkbox"; s.id = "tap"; s.setAttribute("switch", ""); s.tabIndex = -1; s.setAttribute("aria-hidden", "true"); box.appendChild(s);
    }
    box.addEventListener("pointerdown", press);                             // preventDefault 를 부르지 말 것: 스위치가 안 눌림
    box.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("click", (e) => { if (!e.detail) tap(); });       // 키보드 · 화면 읽기
    for (const n of ["pointerup", "pointercancel", "blur"]) addEventListener(n, release);
    return tap;
  }
  /** 저절로 sec 초 들어갔다 나옴(글 대신 알려 줄 때) */
  const cue = (sec) => { if (!held) ghost = clock + sec; };
  return { K, frames, step, bind, cue };
})();
