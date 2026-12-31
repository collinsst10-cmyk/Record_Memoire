/**
 * 심야 승강기 — 난이도(기획팀 10). 노말 30층 · 나이트메어 40층 · 헬 50층(콜린스 2026-12-31 「30,40,50」, 「헬도 만들어」). 모드(일반 · 하드코어, js/type.js)와는 따로 고름
 * 값은 모두 data.js 의 EASY.levels. 여기서는 고른 것을 EASY.L 에 끼워 둠. 고른 것은 이 기기에 남고(ev.level), 함께 하기에서는 방장의 것(EV.store)을 씀
 *   EV.level.now "normal" · "night" · "hell"     EV.level.use(이름) 끼움(이름이 없으면 고른 것)     EV.level.on() 첫 화면에서 바꿨을 때 game.js 가 받음
 */
window.EV = window.EV || {};
EV.level = (function () {
  const E = EV.EASY, saved = () => { const k = (EV.store || localStorage).getItem("ev.level"); return E.levels[k] ? k : "normal"; };
  let now = "normal";
  function use(k = saved()) { now = k; const L = E.L = E.levels[k]; E.from = L.from; E.life = L.life; E.quick = 1; E.tense.grabs = L.grabs; if (E.ride && "on" in E.ride) E.ride.on = L.ride; }
  use();
  const api = { use, saved, on() {}, get now() { return now; } };
  const box = document.querySelector("#level"); if (!box) return api;
  const B = [...box.querySelectorAll("[data-level]")], mark = () => B.forEach((b) => { const on = b.dataset.level === saved(); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
  function pick(b) { if (b.dataset.level === saved()) return; localStorage.setItem("ev.level", b.dataset.level); use(); mark(); EV.sound && EV.sound.play("step1", { vol: .35, rate: { night: .55, hell: .4 }[b.dataset.level] || .8 }); api.on(); }
  B.forEach((b, i) => { b.onclick = () => pick(b); b.onkeydown = (e) => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const o = B[(i + (/Left|Up/.test(e.key) ? B.length - 1 : 1)) % B.length]; pick(o); o.focus(); } }; });
  mark(); return api;
})();
