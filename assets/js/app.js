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

  let marks = [];
  const spot = (a) => (a.matches(".tabbar__item") && a.querySelector(".icon")) || a; // 탭바는 아이콘 배경이 선택 표시
  // 라우트 변경 시: 활성 메뉴 표시, 기록 화면에서는 탭바·기록 버튼 숨김(입력에 집중)
  document.addEventListener("jj:route", (e) => {
    const navKey = e.detail.nav;
    // 헤더 · 탭바의 선택 표시가 옛 메뉴에서 새 메뉴로 미끄러지도록 바뀌기 전 자리를 기억
    const bars = [".site-nav__link", ".tabbar__item"].map((s) => [s, [...document.querySelectorAll(s + ".is-active")].find((a) => a.getClientRects().length)]);
    marks = bars.map(([s, a]) => [s, a, a && JJ.motion.box(spot(a))]);
    document.querySelectorAll("[data-nav]").forEach((a) => {
      const on = a.dataset.nav === navKey || (a.dataset.navGroup || "").split(" ").includes(navKey); // 탭바: 하위 화면에서도 선택 표시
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

  // 위의 메뉴 표시가 모두 바뀐 뒤(드롭다운 「추억」 포함) 선택 표시를 옛 자리에서 새 자리로
  document.addEventListener("jj:route", () => {
    marks.forEach(([s, a, from]) => {
      const now = [...document.querySelectorAll(s + ".is-active")].find((x) => x.getClientRects().length);
      if (a && now && a !== now) JJ.motion.slide(spot(a), spot(now), from);
    });
  });

  // 본문 건너뛰기: 해시를 바꾸지 않고 본문에 포커스
  document.querySelector(".skip-link").addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("main").focus();
  });

  // 로그인 상태: 작은 프로필 → 누르면 계정 정보 · 로그아웃 (클라우드 모드에서 로그인 후에만 보임)
  const profile = document.getElementById("profile");
  const pBtn = profile.querySelector(".profile__btn");
  const setProfileOpen = (open) => { profile.classList.toggle("is-open", open); pBtn.setAttribute("aria-expanded", String(open)); };
  document.addEventListener("jj:auth", (e) => {
    const u = e.detail.user || {};
    const name = (u.name || (u.email || "").split("@")[0] || "").trim();   // 구글 계정의 실제 이름
    const initial = (name || "?").charAt(0).toUpperCase();
    profile.hidden = false;
    profile.querySelectorAll(".profile__avatar").forEach((a) => { a.textContent = initial; });
    // 배지: 계정 이름에 config.people 의 이름이 들어 있으면 신랑(첫째) / 신부(둘째). 없으면 동그라미 그대로
    const [p1, p2] = JJ.config.people;
    const role = name.includes(p1) ? "groom" : name.includes(p2) ? "bride" : "";
    const badgeEl = profile.querySelector(".profile__badge");
    badgeEl.innerHTML = role ? JJ.ui.badge(role) : "";
    badgeEl.hidden = !role;
    profile.querySelector(".profile__avatar--btn").hidden = !!role;
    profile.querySelector(".profile__name").textContent = name;
    profile.querySelector(".profile__menu-name").textContent = name;
    profile.querySelector(".profile__email").textContent = u.email || "";
    pBtn.setAttribute("aria-label", `${name} 계정 메뉴`);
  });
  pBtn.addEventListener("click", (e) => { e.stopPropagation(); setProfileOpen(!profile.classList.contains("is-open")); });
  document.addEventListener("click", (e) => { if (!profile.contains(e.target)) setProfileOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && profile.classList.contains("is-open")) { setProfileOpen(false); pBtn.focus(); } });
  document.addEventListener("jj:route", () => setProfileOpen(false));
  profile.querySelector(".profile__logout").addEventListener("click", () => JJ.cloud.signOut());

  // 경과 일수: 자정이 지나거나 다른 탭에서 돌아오면 화면의 숫자를 다시 계산
  JJ.anniv.startAutoRefresh();

  // 클라우드 모드면 로그인 → 드라이브 데이터 불러오기 후 시작, 아니면 예시 데이터로 바로 시작
  JJ.cloud.boot().then(() => JJ.router.start());
})();
