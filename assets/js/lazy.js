/**
 * 놀이 공간의 게임 파일은 게임을 열 때만 불러오기 — 첫 화면을 가볍게 (2026-12-23)
 * index.html 에서 <script type="text/plain" data-lazy src="…"> · <link rel="lazy" data-lazy href="…"> 로 적은 줄은
 * 브라우저가 처음에 받지 않습니다. 놀이 공간을 열거나 게임 주소로 바로 들어가면 여기서 적힌 순서대로 한 번 불러옵니다.
 * 새 게임 파일도 index.html 에 같은 모양으로 한 줄씩 적으면 됩니다(다른 메뉴가 쓰는 파일에는 쓰지 말 것).
 */
window.JJ = window.JJ || {};

JJ.lazy = (function () {
  const VIEWS = ["capital", "farm", "jewel", "game"]; // 게임 파일이 만드는 화면 이름(router.js 의 view)
  let job = null;

  const done = (el, start) => new Promise((ok, no) => {
    el.addEventListener("load", ok, { once: true });
    el.addEventListener("error", () => no(new Error("게임을 불러오지 못했어요. 연결을 확인하고 다시 눌러 주세요.")), { once: true });
    start();
  });
  // CSS 는 적힌 자리에서 바로 켜므로 다른 CSS 와의 순서가 그대로
  const css = (el) => el.sheet ? Promise.resolve() : done(el, () => { el.rel = "stylesheet"; }).catch((e) => { el.rel = "lazy"; throw e; });
  function js(el) {
    const s = document.createElement("script");
    s.async = false; // 받는 것은 함께, 실행은 적힌 순서대로
    return done(s, () => { s.src = el.getAttribute("src"); document.body.append(s); }).finally(() => s.remove());
  }
  // 하나라도 못 받으면 뒤 파일이 앞 파일 없이 실행됐을 수 있으므로, 다시 누를 때 처음부터 다시 실행(받은 파일은 브라우저 캐시에서)
  function load() {
    if (!job) {
      const all = [...document.querySelectorAll("[data-lazy]")];
      job = Promise.all(all.map((el) => (el.tagName === "LINK" ? css(el) : js(el)))).then(() => all.forEach((el) => el.removeAttribute("data-lazy")));
      job.catch(() => { job = null; });
    }
    return job;
  }
  const needs = (view) => VIEWS.includes(view) && !!document.querySelector("[data-lazy]");

  // 놀이 공간에 들어오면 게임을 고르는 동안 미리 받아 둠
  document.addEventListener("jj:route", (e) => { if (e.detail.view === "playroom") load().catch(() => {}); });

  return { needs, load };
})();
