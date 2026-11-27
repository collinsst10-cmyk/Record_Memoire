/**
 * 앱 초기화 — 헤더 상태, 모바일 메뉴, 활성 메뉴 표시
 */
(function () {
  const header = document.getElementById("site-header");
  const nav = document.getElementById("site-nav");
  const toggle = document.getElementById("menu-toggle");
  const fab = document.querySelector("[data-fab]");

  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    document.body.classList.toggle("is-menu-open", open);
  }

  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 880) setMenu(false); });

  // 스크롤 시 헤더 구분선
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 라우트 변경 시: 메뉴 닫기, 활성 메뉴, FAB 표시
  document.addEventListener("jj:route", (e) => {
    setMenu(false);
    const navKey = e.detail.nav;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      const on = a.dataset.nav === navKey;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    // 기록 화면에서는 FAB 를 숨김
    fab.classList.toggle("is-hidden", e.detail.view === "record");
  });

  // 본문 건너뛰기: 해시를 바꾸지 않고 본문에 포커스
  document.querySelector(".skip-link").addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("main").focus();
  });

  JJ.router.start();
})();
