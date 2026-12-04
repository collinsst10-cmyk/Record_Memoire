/** 홈 — 영역별로 넘겨 보는 화면 (사용자 요청 2026-12-05)
 *  긴 스크롤 대신 한 화면 = 한 영역. 표지 → 우리의 날들 · 이번 주 → 최근 추억 → 둘러보기.
 *  - 넘기기: 마우스 휠 · 트랙패드 한 번 = 한 영역, 키보드(↑↓ · PageUp/Down · Space · Home/End),
 *    휴대폰은 손가락으로 밀면 브라우저의 스크롤 스냅이 한 영역씩 맞춰 줌
 *  - 오른쪽 점 메뉴 · 표지 아래 화살표로 바로 이동
 *  - 영역 안의 내용이 화면보다 길면 그 영역 끝까지는 평소처럼 스크롤한 뒤 다음 영역으로 넘어감
 *  CSS 는 assets/css/home-deck.css */
JJ.views.home = {
  title: "HOME",
  nav: "home",

  // 영역 이름 — 점 메뉴 · 접근성 이름에 같이 씀 (순서 = 화면 순서)
  SECTIONS: [
    { id: "cover", label: "표지" },
    { id: "days", label: "우리의 날들" },
    { id: "memories", label: "최근 추억" },
    { id: "menus", label: "둘러보기" },
  ],

  render() {
    const { esc, icon, ui, store, config } = JJ;
    const A = JJ.anniv;
    const feat = store.featured();
    const main = A.primary();
    const since = main ? main.date : config.togetherSince;
    const days = A.format(A.elapsed(since));
    const [sy, sm, sd] = since.split("-").map(Number);
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const sinceEn = `${MONTHS[sm - 1]} ${sd}, ${sy}`; // 예) April 8, 2023 (대문자는 CSS)
    const names = `${esc(config.peopleEn[0])} and ${esc(config.peopleEn[1])}`;
    const n0 = esc(config.peopleEn[0]), n1 = esc(config.peopleEn[1]);
    const next = (i) => `
      <button class="home-next" type="button" data-home-go="${i}" aria-label="${esc(this.SECTIONS[i].label)}(으)로 이동">
        <span>${esc(this.SECTIONS[i].label)}</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      </button>`;

    return `
      <div class="home-deck" data-home-deck>
        <!-- ① 표지 -->
        <section class="home-sec hero3 home-cover" data-home-sec="cover" aria-label="${names}">
          <div class="container home-cover__inner">
            <!-- 대표 사진 영역: 배경 아치 · 사진 · 꽃다발 그림 · 색 점 (JJ.ui.heroPhoto, components.js) -->
            <div class="hero3__visual" data-reveal>
              ${ui.heroPhoto({
                memory: feat,
                href: feat ? `#/memories/${feat.id}` : "#/new",
                label: feat ? `${feat.title} 기록 보기` : "첫 추억 기록하기",
              })}
            </div>

            <!-- 청첩장처럼: 작은 머리글 → 큰 이름(JUNHO / and / JOAN) → 짧은 선 → 날짜 · D+ → 한 줄 글 -->
            <div class="home-cover__text">
              <p class="home-cover__eyebrow" data-reveal>Our little archive</p>
              <h1 class="hero3__title home-cover__names" data-reveal>
                <span class="hero3__line">${n0}</span>
                <span class="hero3__and">and</span>
                <span class="hero3__line">${n1}</span>
              </h1>
              <span class="hero3__rule" data-reveal aria-hidden="true"></span>
              <p class="hero3__date" data-reveal><span>${sinceEn}</span><span class="hero3__sep" aria-hidden="true"></span><span>D+<span data-elapsed="${since}">${days}</span></span></p>
              <p class="home-cover__lead" data-reveal>함께 걸어온 날들을,<br>천천히 한 장씩 모아 두는 곳.</p>
              <div class="home-cover__actions" data-reveal>
                <a class="home-cover__link" href="#/story">우리의 이야기 ${icon("arrow")}</a>
                <a class="hero3__round" href="#/new" aria-label="새로운 추억 기록하기">${icon("plus")}</a>
              </div>
            </div>
          </div>
          ${next(1)}
        </section>

        <!-- ② 우리의 날들 · 이번 주 일정 -->
        <section class="home-sec home-days" data-home-sec="days" aria-labelledby="home-days-title">
          <div class="container home-sec__inner">
            ${this.head("home-days-title", "Our Days", "우리의 날들", "함께한 날과 이번 주의 약속")}
            <div class="home-days__grid" data-reveal>
              ${this.dayCard(since)}
              ${this.weekCard()}
            </div>
          </div>
          ${next(2)}
        </section>

        <!-- ③ 최근 추억 -->
        <section class="home-sec home-recent" data-home-sec="memories" aria-labelledby="home-recent-title">
          <div class="container home-sec__inner">
            ${this.head("home-recent-title", "Memories", "최근 추억", "가장 최근에 남긴 기록",
              `<a class="link-arrow" href="#/memories">추억 모두 보기 ${icon("arrow")}</a>`)}
            ${this.recent()}
          </div>
          ${next(3)}
        </section>

        <!-- ④ 둘러보기 — 상단 메뉴를 그대로 읽어 만듦 (메뉴가 늘어나면 저절로 늘어남) -->
        <section class="home-sec home-menus" data-home-sec="menus" aria-labelledby="home-menus-title">
          <div class="container home-sec__inner">
            ${this.head("home-menus-title", "Explore", "둘러보기", "우리 공간의 모든 메뉴")}
            ${this.menus()}
          </div>
        </section>
      </div>

      <nav class="home-dots" aria-label="HOME 영역">
        ${this.SECTIONS.map((s, i) => `
          <button class="home-dots__item" type="button" data-home-go="${i}" data-home-dot="${i}" aria-label="${esc(s.label)}"${i === 0 ? ' aria-current="true"' : ""}>
            <span class="home-dots__label">${esc(s.label)}</span>
          </button>`).join("")}
      </nav>
    `;
  },

  // 영역 머리 — 작은 영문 · 제목 · 설명 (+ 오른쪽 링크)
  head(id, en, title, desc, aside) {
    const { esc } = JJ;
    return `
      <header class="home-head" data-reveal>
        <div>
          <p class="home-head__en">${esc(en)}</p>
          <h2 class="home-head__title" id="${esc(id)}">${esc(title)}</h2>
          <p class="home-head__desc">${esc(desc)}</p>
        </div>
        ${aside || ""}
      </header>`;
  },

  // 우리의 날들 — 함께한 날 수 · 다음 100일 · 다음 주년 (날짜만, D- 로 세지 않음 — anniversaries.js milestones 와 같은 원칙)
  dayCard(since) {
    const { esc } = JJ;
    const A = JJ.anniv;
    const ms = A.milestones(since);
    const main = A.primary();
    const others = A.all().filter((a) => !a.primary).slice(0, 2);
    return `
      <article class="home-card home-dday">
        <p class="home-card__label">${esc(main ? main.name : "함께한 날")}</p>
        <p class="home-dday__num">D+<span data-elapsed="${esc(since)}">${A.format(A.elapsed(since))}</span></p>
        <p class="home-dday__since">${esc(JJ.date.long(since))}부터</p>
        <dl class="home-dday__list">
          <div><dt>다음 ${A.format(ms.hundred.days)}일</dt><dd>${esc(JJ.date.long(ms.hundred.date))}</dd></div>
          <div><dt>${ms.year.years}주년</dt><dd>${esc(JJ.date.long(ms.year.date))}</dd></div>
          ${others.map((a) => `<div><dt>${esc(a.name)}</dt><dd>D+${A.format(A.elapsed(a.date))}</dd></div>`).join("")}
        </dl>
        <a class="link-arrow home-card__link" href="#/admin/dday">기념일 관리 ${JJ.icon("arrow")}</a>
      </article>`;
  },

  /* 이번 주 일정 — "12월 1주 일정" (월요일 시작, 목요일이 속한 달 기준)
     예전에는 표지 안의 닫을 수 있는 알림이었지만, 이제 자기 영역이 있어 늘 보임 */
  weekCard() {
    const { esc, icon } = JJ;
    const E = JJ.events;
    const today = JJ.anniv.todayISO();
    const w = E.thisWeek(today);
    const left = w.events.filter((e) => (e.end || e.date) >= today);
    const names = ["월", "화", "수", "목", "금", "토", "일"];
    const when = (e) => {
      const [, m, d] = e.date.split("-").map(Number);
      return `${m}/${d}(${names[E.weekday(e.date)]})`;
    };
    const sub = left.length ? `남은 일정 ${left.length}개`
      : w.events.length ? "이번 주 일정을 모두 마쳤어요" : "아직 등록된 일정이 없어요";
    const MAX = 5;
    const maji = JJ.views.maji && JJ.views.maji.homeLink ? JJ.views.maji.homeLink() : "";
    return `
      <article class="home-card home-week" aria-label="${esc(w.label)} 일정">
        <div class="home-week__top">
          <span class="home-week__icon" aria-hidden="true">${icon("calendar")}</span>
          <div>
            <p class="home-week__title">${esc(w.label)} 일정 <span class="week-note__count">${w.events.length}</span></p>
            <p class="home-week__sub">${JJ.date.monthDay(w.start)} – ${JJ.date.monthDay(w.end)} · ${sub}</p>
          </div>
        </div>
        ${w.events.length ? `
        <ul class="home-week__list" role="list">
          ${w.events.slice(0, MAX).map((e) => {
            const done = (e.end || e.date) < today;
            return `
            <li class="${done ? "is-done" : ""}" data-event="${esc(e.id)}">
              <span class="home-week__when">${esc(when(e))}<small>${esc(done ? "지난 일정" : e.date < today ? "진행 중" : E.timeLabel(e))}</small></span>
              <span class="home-week__what">${esc(e.title)}</span>
              <span class="who who--${esc(e.who || "both")}">${esc(E.whoLabel(e.who))}</span>
            </li>`;
          }).join("")}
        </ul>
        ${w.events.length > MAX ? `<p class="home-week__more">외 ${w.events.length - MAX}개</p>` : ""}`
        : `<p class="home-week__empty">이번 주는 아직 비어 있어요.</p>`}
        <div class="home-week__foot">
          <a class="link-arrow" href="#/schedule">${w.events.length ? "일정 보기" : "일정 추가하기"} ${icon("arrow")}</a>
          ${maji ? `<span class="home-week__maji">${maji}</span>` : ""}
        </div>
      </article>`;
  },

  // 최근 추억 3개 — 기존 추억 카드(JJ.ui.memoryCard) 그대로
  recent() {
    const { ui, icon } = JJ;
    const list = JJ.store.memories({ limit: 3 });
    if (!list.length) {
      return `<div class="home-card home-recent__empty">
        <p>아직 남긴 추억이 없어요.</p>
        <a class="btn editorial-button" href="#/new">첫 추억 기록하기</a>
      </div>`;
    }
    return `
      <div class="home-recent__grid" data-reveal>
        ${list.map((m) => `<div class="home-recent__item" data-memory="${JJ.esc(m.id)}">${ui.memoryCard(m, { ratio: "land", excerpt: false })}</div>`).join("")}
      </div>
      <p class="home-recent__more">
        <a class="link-arrow" href="#/timeline">타임라인 ${icon("arrow")}</a>
        <a class="link-arrow" href="#/albums">앨범 ${icon("arrow")}</a>
      </p>`;
  },

  // 메뉴별 한 줄 소개 — 상단 메뉴의 data-nav 앞부분으로 찾음. 없는 메뉴는 소개 없이 이름만
  MENU_DESC: {
    schedule: "함께하는 일정과 약속",
    story: "우리가 걸어온 이야기",
    family: "가족과 함께한 날들",
    maji: "마지의 일상 기록",
    cafes: "함께 다닌 카페 탐험",
    trips: "신혼 · 해외 · 국내 여행 준비",
    wedding: "결혼 준비 기록",
    knit: "조안의 뜨개 작품과 도안",
    diary: "둘이 함께 쓰는 일기",
    eats: "가고 싶은 맛집 · 다녀온 맛집",
  },
  // 하단 탭바에 없는 메뉴의 그림 (가는 선)
  MENU_ART: {
    eats: '<path d="M4 11h16a8 8 0 0 1-16 0ZM9 4v4M12 3v5M15 4v4M7 21h10"/>',
  },
  // 상단 메뉴(index.html 의 .site-nav)를 읽어 바로가기 칸을 만듦 — 새 메뉴를 넣어도 이 파일은 고칠 필요 없음
  // 그림은 하단 탭바(.tabbar)에 같은 주소가 있으면 그 아이콘을 빌려 씀
  menus() {
    const { esc, icon } = JJ;
    const items = [];
    document.querySelectorAll(".site-nav__list > li").forEach((li) => {
      const link = li.querySelector(".site-nav__link");
      if (!link) return;
      const first = li.querySelector(".nav-drop__menu a[href]");
      const href = (first || link).getAttribute("href") || "";
      const navKey = ((li.querySelector("[data-nav]") || {}).dataset || {}).nav || "";
      const key = navKey.split("-")[0];
      if (!href.startsWith("#/") || key === "home" || key === "admin") return;
      const tab = document.querySelector(`.tabbar a[href="${CSS.escape(href)}"] svg`);
      const art = tab ? tab.outerHTML : this.MENU_ART[key] ? `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${this.MENU_ART[key]}</svg>` : icon("arrow");
      items.push({ href, key, label: link.textContent.trim(), art });
    });
    if (!items.length) return "";
    return `
      <ul class="home-menus__grid" role="list" data-reveal>
        ${items.map((it) => `
          <li data-menu="${esc(it.key)}">
            <a class="home-menu" href="${esc(it.href)}">
              <span class="home-menu__art" aria-hidden="true">${it.art}</span>
              <span class="home-menu__name">${esc(it.label)}</span>
              ${this.MENU_DESC[it.key] ? `<span class="home-menu__desc">${esc(this.MENU_DESC[it.key])}</span>` : ""}
            </a>
          </li>`).join("")}
      </ul>`;
  },

  mount(root) {
    const stopCover = JJ.cover.play(root);
    const stopDeck = this.deck(root);
    // 다른 사람이 일정을 바꾸면 이번 주 일정도 새로
    const onEvents = () => JJ.router.render();
    document.addEventListener("jj:events", onEvents);

    const footer = document.querySelector(".site-footer");
    const wasHidden = footer ? footer.hidden : false;
    if (footer) footer.hidden = true;
    return () => {
      stopCover();
      stopDeck();
      document.removeEventListener("jj:events", onEvents);
      if (footer) footer.hidden = wasHidden;
    };
  },

  /* 영역 넘기기 엔진 — 페이지 스크롤은 그대로 쓰고(주소창 · 당겨서 새로고침 유지)
     html 에 is-home-deck 를 붙여 스크롤 스냅을 켬. 휠 · 키보드는 한 번에 한 영역만 움직이게 가로챔 */
  deck(root) {
    const html = document.documentElement;
    const secs = Array.from(root.querySelectorAll("[data-home-sec]"));
    const dots = Array.from(root.querySelectorAll("[data-home-dot]"));
    if (!secs.length) return () => {};
    html.classList.add("is-home-deck");
    // 영역 안에서 나타나는 순서 (home-deck.css 의 --ri → 조금씩 늦게)
    secs.forEach((s) => s.querySelectorAll("[data-reveal]").forEach((el, k) => el.style.setProperty("--ri", k)));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let idx = 0, locked = false, armed = true, lastWheel = 0, unlockTimer = 0, raf = 0;

    // 헤더 아래 · 탭바 위의 실제 보이는 범위
    const band = () => {
      const top = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
      return { top, bottom: top + secs[0].getBoundingClientRect().height };
    };
    const nearest = () => {
      const { top } = band();
      let best = 0, dist = Infinity;
      secs.forEach((s, i) => {
        const d = Math.abs(s.getBoundingClientRect().top - top);
        if (d < dist) { dist = d; best = i; }
      });
      return best;
    };
    const mark = (i) => {
      idx = i;
      dots.forEach((d, k) => {
        if (k === i) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
      secs.forEach((s, k) => { s.classList.toggle("is-current", k === i); if (k === i) s.classList.add("is-seen"); });
    };
    const unlock = () => {
      clearTimeout(unlockTimer);
      locked = false;
      armed = false; // 트랙패드 관성으로 이어지는 휠은 무시 — 잠깐 멈춘 뒤의 휠부터 다시 받음
    };
    const go = (i) => {
      const to = Math.max(0, Math.min(secs.length - 1, i));
      mark(to);
      locked = true;
      clearTimeout(unlockTimer);
      secs[to].scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
      unlockTimer = setTimeout(unlock, reduce.matches ? 60 : 900); // scrollend 가 없거나 이미 그 자리일 때
    };
    // 지금 영역이 화면보다 길면, 그 방향 끝을 아직 못 봤는지
    const roomInside = (dir) => {
      const r = secs[idx].getBoundingClientRect();
      const b = band();
      return dir > 0 ? r.bottom > b.bottom + 2 : r.top < b.top - 2;
    };
    // 영역 안의 스크롤 상자(목록 등)가 그 방향으로 더 움직일 수 있으면 그쪽에 맡김
    const innerScroll = (el, dir) => {
      for (let n = el; n && n !== root && n !== document.body; n = n.parentElement) {
        if (n.scrollHeight <= n.clientHeight + 1) continue;
        const oy = getComputedStyle(n).overflowY;
        if (oy !== "auto" && oy !== "scroll") continue;
        if (dir > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true;
      }
      return false;
    };
    const busyElsewhere = () => document.querySelector("dialog[open]") || document.body.classList.contains("is-menu-open");

    const onWheel = (e) => {
      if (e.ctrlKey || busyElsewhere()) return; // 확대 · 팝업은 그대로
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (!locked && (innerScroll(e.target, dir) || roomInside(dir))) { armed = true; return; }
      e.preventDefault();
      if (locked) return;
      if (!armed) { if (gap < 160) return; armed = true; }
      if (Math.abs(e.deltaY) < 2) return;
      const to = idx + dir;
      if (to < 0 || to >= secs.length) return;
      armed = false;
      go(to);
    };
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || busyElsewhere()) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      let to = null;
      if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) to = idx + 1;
      else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) to = idx - 1;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = secs.length - 1;
      if (to === null) return;
      if (e.key === " " && t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName)) return; // 버튼 누르기 우선
      const dir = to > idx ? 1 : -1;
      if ((e.key.startsWith("Arrow") || e.key.startsWith("Page") || e.key === " ") && roomInside(dir)) return; // 긴 영역은 평소처럼
      e.preventDefault();
      if (to >= 0 && to < secs.length && to !== idx) go(to);
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; if (!locked) mark(nearest()); });
    };
    const onScrollEnd = () => { if (locked) unlock(); mark(nearest()); };
    const onClick = (e) => {
      const b = e.target.closest("[data-home-go]");
      if (!b || !root.contains(b)) return;
      go(Number(b.dataset.homeGo));
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onScrollEnd);
    root.addEventListener("click", onClick);
    // 처음 그린 다음 장면에서 표시 → 첫 영역도 살며시 나타남
    let first = requestAnimationFrame(() => { first = requestAnimationFrame(() => { first = 0; mark(nearest()); }); });

    return () => {
      html.classList.remove("is-home-deck");
      clearTimeout(unlockTimer);
      if (raf) cancelAnimationFrame(raf);
      if (first) cancelAnimationFrame(first);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onScrollEnd);
      root.removeEventListener("click", onClick);
    };
  },
};
