/**
 * 게임이 지금 화면에 보이는지(window.onScreen). 게임 소리(크루마블 · 캐피탈 딜 · 농장 · 심야 승강기)와 음성대화가 같이 씀
 * (사용자 2027-01-02 「배경음 가끔 앱 꺼도 남는 이유가 뭐야」)
 * 아이폰은 앱을 나갈 때 「화면이 가려졌다」는 알림(visibilitychange)을 가끔 보내지 않음(WebKit 206213 · 199854). 그래서 알림만 믿지 않고,
 * 화면을 그리는 일(requestAnimationFrame)이 멈췄는지도 봄: 안 보이는 화면은 그려지지 않음. 부탁한 그리기가 두 번 연달아 오지 않으면 나간 것으로 봄(약 1.5초)
 *   onScreen.on  보이면 true · onScreen.watch(fn)  바뀔 때마다 fn(true | false)
 */
(function (root) {
  if (root.onScreen) return;
  const D = root.document, TICK = 600, MISS = 2, list = [];
  let on = !D.hidden, asked = 0, miss = 0, left = false; // left: 다른 쪽으로 넘어감(pagehide). 돌아왔다는 알림이나 누르기가 있어야 풀림
  function set(v) { v = v && !D.hidden && !left; if (v === on) return; on = v; drop(); list.forEach((f) => { try { f(on); } catch (e) { console.error(e); } }); }
  function drop() { root.cancelAnimationFrame(asked); asked = miss = 0; }
  function ask() { if (!asked) asked = root.requestAnimationFrame(() => { asked = miss = 0; set(true); }) || -1; }
  setInterval(() => { if (D.hidden) return set(false); if (asked && ++miss >= MISS) { set(false); drop(); } /* 잃어버린 부탁은 버리고 새로 */ ask(); }, TICK);
  D.addEventListener("visibilitychange", () => { left = false; set(!D.hidden); }); D.addEventListener("freeze", () => set(false));
  root.addEventListener("pagehide", () => { left = true; set(false); }); ["pageshow", "pointerdown"].forEach((k) => root.addEventListener(k, () => { left = false; set(true); }, true));
  root.onScreen = { get on() { return on; }, watch(f) { list.push(f); } };
})(window);
