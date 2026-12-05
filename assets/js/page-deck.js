/** 메뉴 화면을 영역별로 넘겨 보기 — 공통 (사용자 요청 2026-12-05 「스크롤해서 화면 맞추는 거 싫어. 다 영역별로 나눠 줘」)
 *  HOME · 일정관리와 같은 엔진 JJ.deck(assets/js/deck.js) 을 메뉴 화면 전체에 씀. CSS 는 page-deck.css
 *  화면(view)은 표시만 하면 됨 — 라우터가 그린 뒤 저절로 켜고, 다른 화면으로 가면 끔
 *    data-pg-tabs        화면 위 탭 줄(전체개요 · 달력 …): 헤더 아래에 붙어 있음. 영역은 그 아래부터
 *                        여러 개면 보이는 것을 차례로 쌓음(여행계획 — 여행 메뉴 + 하위 탭)
 *    data-pg-sec="이름"   영역 하나 (class="pg-sec" 도 함께). 이름은 PC 오른쪽 점 메뉴의 글자
 *  휴대폰 · 태블릿(≤880px): 영역 하나 = 탭 줄 아래 ~ 탭바 위 딱 한 화면, 넘치는 목록은 영역 안에서만 스크롤
 *  PC: 영역은 적어도 한 화면, 휠 한 번 = 한 영역(긴 영역은 끝까지 본 뒤 넘어감) · 오른쪽 점 메뉴
 *  화면이 영역 안을 다시 그려도(JJ.motion.swap) 엔진이 영역을 다시 찾으므로 따로 할 일 없음 */
window.JJ = window.JJ || {};
JJ.pageDeck = function (root) {
  if (!root.querySelector("[data-pg-sec]")) return null;
  const html = document.documentElement;
  const view = root.querySelector(".view") || root;

  // 엔진을 먼저 켜서(html.is-page-deck) 탭 줄 높이를 실제 모양으로 잼
  const stop = JJ.deck(root, { sec: "[data-pg-sec]", dot: ".pg-dots__item", go: "data-pg-go", cls: "is-page-deck" });

  // 오른쪽 점 메뉴 (PC) — 영역이 바뀌면 다시 그림
  const dots = document.createElement("nav");
  dots.className = "pg-dots";
  dots.setAttribute("aria-label", "이 화면의 영역");
  view.append(dots);
  const build = () => {
    const secs = Array.from(root.querySelectorAll("[data-pg-sec]"));
    const sig = secs.map((s) => s.dataset.pgSec).join("|");
    if (sig === dots.dataset.sig) return;
    dots.dataset.sig = sig;
    dots.hidden = secs.length < 2;
    dots.innerHTML = secs.map((s, i) => `<button type="button" class="pg-dots__item" data-pg-go="${i}" aria-label="${JJ.esc(s.dataset.pgSec || `${i + 1}번째 영역`)}"><span class="pg-dots__label" aria-hidden="true">${JJ.esc(s.dataset.pgSec || "")}</span></button>`).join("");
  };
  build();

  // 탭 줄 높이 → 영역 높이 · 스냅 위치 (--pg-tabs)
  // 탭 줄이 여러 개면(여행계획: 여행 메뉴 + 하위 탭) 보이는 것을 차례로 쌓음 — 두 번째부터는 앞 줄 아래에 붙도록 top 을 씀
  let tabsEls = [];
  const setTabs = () => {
    const ts = Array.from(root.querySelectorAll("[data-pg-tabs]"));
    let sum = 0;
    ts.forEach((t) => {
      const h = t.getClientRects().length ? Math.round(t.getBoundingClientRect().height) : 0;
      const top = sum ? `calc(var(--pg-head) + ${sum}px)` : "";
      if (t.style.top !== top) t.style.top = top;
      sum += h;
    });
    const v = `${sum}px`;
    // 값이 같으면 다시 쓰지 않음 — html 의 변수를 바꾸면 문서 전체 스타일을 다시 계산함(메뉴 전환 버벅임, v3.18)
    if (html.style.getPropertyValue("--pg-tabs") !== v) html.style.setProperty("--pg-tabs", v);
    if (ts.length !== tabsEls.length || ts.some((t, i) => t !== tabsEls[i])) { tabsEls.forEach((t) => ro.unobserve(t)); tabsEls = ts; ts.forEach((t) => ro.observe(t)); }
  };
  const ro = new ResizeObserver(setTabs);
  setTabs();

  // 휴대폰: 영역 안 스크롤 위치 지키기 (v3.20) — 같은 주소에서 화면을 다시 그려도(체크 · 분담 바꾸기 등) 보던 자리에 남음.
  // 영역 이름 + 순서로 기억하고, 주소가 바뀌면 잊음(다른 메뉴 · 탭은 처음부터)
  const keep = JJ.pageDeck.keep;
  if (keep.key !== location.hash) { keep.key = location.hash; keep.pos = {}; }
  const scrollers = (sec) => [sec, ...sec.querySelectorAll(".pg-fill")];
  const onScroll = (e) => {
    const t = e.target, sec = t && t.closest && t.closest("[data-pg-sec]");
    if (!sec) return;
    const i = scrollers(sec).indexOf(t);
    if (i >= 0 && keep.key === location.hash) keep.pos[`${sec.dataset.pgSec}#${i}`] = t.scrollTop;
  };
  root.addEventListener("scroll", onScroll, true);
  const seen = new WeakSet();
  const restore = () => root.querySelectorAll("[data-pg-sec]").forEach((sec) => {
    if (seen.has(sec)) return;
    seen.add(sec);
    scrollers(sec).forEach((el, i) => { const v = keep.pos[`${sec.dataset.pgSec}#${i}`]; if (v) el.scrollTop = v; });
  });
  restore();

  // 화면이 일부를 다시 그리면 점 메뉴 · 탭 높이만 맞춤 (스크롤 자리는 그리기 전에 바로)
  let pend = 0;
  const mo = new MutationObserver(() => { restore(); if (pend) return; pend = requestAnimationFrame(() => { pend = 0; build(); setTabs(); }); });
  mo.observe(view, { childList: true, subtree: true });

  // 영역 화면에서는 푸터를 숨김 (HOME · 일정과 같음)
  const footer = document.querySelector(".site-footer");
  const footerWas = footer ? footer.hidden : false;
  if (footer) footer.hidden = true;

  return () => {
    stop();
    mo.disconnect();
    root.removeEventListener("scroll", onScroll, true);
    ro.disconnect();
    if (pend) cancelAnimationFrame(pend);
    // --pg-tabs 는 남겨 둠(html.is-page-deck 에서만 쓰임) — 다음 메뉴의 탭 줄 높이가 같으면 다시 계산하지 않게
    if (footer) footer.hidden = footerWas;
    dots.remove();
  };
};
JJ.pageDeck.keep = { key: "", pos: {} };
