/* 심야 승강기 — 버벅임 재기(캐릭터팀 3). 화면 왼쪽 위 구석을 2초 안에 다섯 번 누르면 켜지고 꺼짐. 최근 5초의 초당 장수 · 가장 느린 장(ms) · 서 있는 사람 수. 꺼져 있으면 아무 일도 안 함 */
EV.meter = (function () {
  let on = false, el, last = 0, T = [], taps = [];
  const tick = (t) => { if (!on) return; if (last) T.push([t, t - last]); last = t; T = T.filter((x) => t - x[0] < 5000); if (T.length > 5 && T.length % 15 === 0) { const d = T.map((x) => x[1]), s = d.reduce((a, b) => a + b, 0); el.textContent = `초당 ${Math.round(1000 * d.length / s)}장 · 가장 느린 장 ${Math.round(Math.max(...d))}ms · ${EV.stage.st.figs.filter((f) => f.on !== false).length}명`; } requestAnimationFrame(tick); };
  const toggle = () => { on = !on; if (!el) { el = document.createElement("div"); el.style.cssText = "position:fixed;left:6px;top:calc(env(safe-area-inset-top) + 6px);z-index:99;font:12px/1.4 sans-serif;color:#cfe;background:rgb(0 0 0/.7);padding:3px 7px;pointer-events:none"; document.body.append(el); } el.hidden = !on; el.textContent = "재는 중"; last = 0; T = []; if (on) requestAnimationFrame(tick); };
  addEventListener("pointerdown", (e) => { if (e.clientX > 90 || e.clientY > 110) return; const t = performance.now(); taps = taps.filter((x) => t - x < 2000).concat(t); if (taps.length >= 5) { taps = []; toggle(); } }, true);
  return { toggle };
})();
