/**
 * 앱 초기화 — 헤더 상태, 활성 메뉴(가로 메뉴 + 모바일 탭바), 경과 일수 자동 갱신
 */
(function () {
  const header = document.getElementById("site-header");
  const fab = document.querySelector("[data-fab]");

  // 스크롤 시 헤더 구분선
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 라우트 변경 시: 활성 메뉴 표시, 기록 화면에서는 탭바·기록 버튼 숨김(입력에 집중)
  document.addEventListener("jj:route", (e) => {
    const navKey = e.detail.nav;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      const on = a.dataset.nav === navKey;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    const recording = e.detail.view === "record";
    // 기록 화면, 그리고 큰 기록 버튼이 이미 있는 홈에서는 떠 있는 버튼을 숨김
    fab.classList.toggle("is-hidden", recording || e.detail.view === "home");
    document.body.classList.toggle("is-recording", recording);
    JJ.cloud.hydrate(document.getElementById("main"));
    JJ.decor.apply(document.getElementById("main"));
  });

  // 메뉴 「추억 ▾」 드롭다운: 클릭(터치)으로 열고, 바깥 클릭 · Esc · 화면 이동 시 닫힘
  document.querySelectorAll(".nav-drop").forEach((drop) => {
    const btn = drop.querySelector(".nav-drop__btn");
    const setOpen = (open) => { drop.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!drop.classList.contains("is-open")); });
    // 마우스가 있는 기기에서는 올리기만 해도 열림
    if (window.matchMedia("(hover: hover)").matches) {
      drop.addEventListener("mouseenter", () => setOpen(true));
      drop.addEventListener("mouseleave", () => setOpen(false));
    }
    document.addEventListener("click", (e) => { if (!drop.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drop.classList.contains("is-open")) { setOpen(false); btn.focus(); } });
    document.addEventListener("jj:route", (e) => {
      setOpen(false);
      const inGroup = (drop.dataset.navGroup || "").split(" ").includes(e.detail.nav);
      btn.classList.toggle("is-active", inGroup);
    });
  });

  // 본문 건너뛰기: 해시를 바꾸지 않고 본문에 포커스
  document.querySelector(".skip-link").addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("main").focus();
  });

  // 로그인 상태 표시 (클라우드 모드)
  const chip = document.getElementById("user-chip");
  const note = document.getElementById("footer-note");
  document.addEventListener("jj:auth", (e) => {
    const u = e.detail.user || {};
    chip.hidden = false;
    chip.title = `${u.email} — 로그아웃`;
    chip.setAttribute("aria-label", `${u.name || u.email} 로그아웃`);
    chip.querySelector(".user-chip__avatar").textContent = (u.name || u.email || "?").trim().charAt(0).toUpperCase();
    note.textContent = "기록과 사진은 구글 드라이브의 「Record JJ」 폴더에 저장됩니다.";
  });
  chip.addEventListener("click", () => JJ.cloud.signOut());

  // 경과 일수: 자정이 지나거나 다른 탭에서 돌아오면 화면의 숫자를 다시 계산
  JJ.anniv.startAutoRefresh();

  // 클라우드 모드면 로그인 → 드라이브 데이터 불러오기 후 시작, 아니면 예시 데이터로 바로 시작
  JJ.cloud.boot().then(() => JJ.router.start());
})();
