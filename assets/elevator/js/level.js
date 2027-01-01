/**
 * 심야 승강기 — 난이도(기획팀 10). 노말 30층 · 나이트메어 40층 · 헬 50층(콜린스 2026-12-31 「30,40,50」, 「헬도 만들어」). 모드(일반 · 하드코어, js/type.js)와는 따로 고름
 * 값은 모두 data.js 의 EASY.levels. 여기서는 고른 것을 EASY.L 에 끼워 둠. 고른 것은 이 기기에 남고(ev.level), 함께 하기에서는 방장의 것(EV.store)을 씀
 *   EV.level.now "normal" · "night" · "hell" · "abyss"     EV.level.use(이름) 끼움(이름이 없으면 고른 것)     EV.level.on() · go(단추) 난이도 화면에서 골랐을 때 game.js 가 받음
 */
window.EV = window.EV || {};
EV.level = (function () {
  const E = EV.EASY, saved = () => { const k = (EV.store || localStorage).getItem("ev.level"); return E.levels[k] ? k : "normal"; };
  let now = "normal";
  function use(k = saved()) { now = k; const L = E.L = E.levels[k]; E.from = L.from; E.life = L.life; E.quick = 1; E.tense.grabs = L.grabs; if (E.ride && "on" in E.ride) E.ride.on = L.ride; }
  use();
  /** 심연은 헬을 한 번 깨야 열림(game.js 의 easyEnd 가 ev.hell 을 적음). 테스트판과 localhost 에서는 늘 열려 있음(localhost 에서 잠긴 모습은 ?lock) */
  const free = /^(localhost|127\.)/.test(location.hostname) ? !/[?&]lock/.test(location.search) : !!(window.claude || EV.lite), open = (k) => { if (k !== "abyss" || free) return true; try { return localStorage.getItem("ev.hell") === "1"; } catch (e) { return false; } };
  const api = { use, saved, open, on() {}, go() {}, get now() { return now; } };
  const box = document.querySelector("#level"); if (!box) return api;
  /* 난이도 화면(index.html #pick)의 단추: 누르면 그 난이도로 바로 시작. game.js 가 api.go 를 받음 */
  box.querySelectorAll("[data-level]").forEach((b) => { b.onclick = () => { if (!open(b.dataset.level)) { EV.sound && EV.sound.play("tap2", { vol: .5, rate: .6 }); return; } localStorage.setItem("ev.level", b.dataset.level); use(); EV.sound && EV.sound.play("step1", { vol: .35, rate: { night: .55, hell: .4, abyss: .3 }[b.dataset.level] || .8 }); api.on(); api.go(b); }; });
  return api;
})();
