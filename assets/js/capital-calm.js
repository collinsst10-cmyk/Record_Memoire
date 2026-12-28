/* Record JJ — MÉMOIRE CAPITAL 발열 줄이기 (사용자 2026-12-28 「캐피탈딜도 뜨거워져」 「발열 줄이기 진행」)
 * 반짝임(완성 도시 · 건물 핀 · 턴종료 · 내 차례 테)은 늘 돌리지 않고, 차례가 바뀔 때와 16초마다 7초 동안만 켬(capital-calm.css 의 [data-shine]).
 * 그래픽 「낮음」(이 기기에만 저장)은 반짝임 · 가장자리 빛 · 방어막 움직임까지 모두 멈춤. 카드 · 액션 연출은 그대로. */
(function (JJ) {
  "use strict";
  const KEY = "jj.cap.gfx", ON = 7000, EVERY = 16000;
  let low = false, layer = null, turn = null, timer = 0;
  try { low = localStorage.getItem(KEY) === "low"; } catch (e) { /* 저장 불가 */ }
  function off() { clearTimeout(timer); timer = 0; if (layer) delete layer.dataset.shine; }
  function shine() {
    off();
    if (!layer || !layer.isConnected) { layer = null; return; }
    if (low || document.hidden) return;
    layer.dataset.shine = "";
    timer = setTimeout(() => { off(); timer = setTimeout(shine, EVERY - ON); }, ON);
  }
  // 판을 다시 그릴 때마다: 새 판이거나 차례(key)가 바뀌었으면 바로 한 번 반짝임
  function run(el, key) {
    el.dataset.gfx = low ? "low" : "std";
    if (el === layer && key === turn) return;
    if (layer && layer !== el) off();
    layer = el; turn = key; shine();
  }
  function set(v) {
    low = !!v;
    try { localStorage.setItem(KEY, low ? "low" : "std"); } catch (e) { /* 저장 불가 */ }
    if (layer) { layer.dataset.gfx = low ? "low" : "std"; shine(); }
  }
  document.addEventListener("visibilitychange", () => { if (layer) shine(); });
  JJ.capitalCalm = { run, set, low: () => low };
})(window.JJ = window.JJ || {});
