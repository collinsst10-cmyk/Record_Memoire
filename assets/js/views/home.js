/** 홈 표지 */
JJ.views.home = {
  fullTitle: true, // 탭 제목에 사이트 이름(Record JJ)을 붙이지 않음
  title() { return `${JJ.config.peopleEn[0]} & ${JJ.config.peopleEn[1]} — 우리의 기록`; },
  nav: "home",
  render() {
    const { esc, icon, ui, store, date, config } = JJ;
    const A = JJ.anniv;
    const feat = store.featured();
    const main = A.primary();
    const since = main ? main.date : config.togetherSince;
    const days = A.format(A.elapsed(since));
    const [sy, sm, sd] = since.split("-").map(Number);
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const sinceEn = `${MONTHS[sm - 1]} ${sd}, ${sy}`; // 예) April 8, 2023 (대문자는 CSS)
    const names = `${esc(config.peopleEn[0])} and ${esc(config.peopleEn[1])}`;

    /* 마크업 순서 = 모바일 첫 화면 순서 (레퍼런스 청첩장 구성)
       사진 → 리본 띠 → 이름(JUNHO / and / JOAN) → 다이아몬드 구분선 → 날짜 → D+ → 버튼 → 이번 주 일정 알림
       데스크톱에서는 CSS 로 글자(왼쪽) · 아치 사진(오른쪽) 2단 배치 */
    return `
      <section class="hero2" aria-label="${names}">
        <div class="container hero2__inner">
          <figure class="hero2__visual">
            <a class="hero2__arch" href="${feat ? `#/memories/${esc(feat.id)}` : "#/new"}" aria-label="${feat ? esc(feat.title) + " 기록 보기" : "첫 추억 기록하기"}">
              ${feat ? ui.photo(feat, { ratio: "tall", size: "full" }) : ui.photo("sea", { ratio: "tall", alt: "대표 사진 자리" })}
            </a>
            <p class="hero2__ribbon">Our Private Archive · Since ${sy}</p>
            <a class="hero2__badge" href="#/admin/dday" aria-label="기념일 관리">
              <span>하루하루가</span><span>우리의</span><span>이야기</span>
            </a>
            ${feat ? `<figcaption class="hero2__caption">${esc(feat.title)} · ${date.dot(feat.date)}</figcaption>` : ""}
          </figure>

          <div class="hero2__text">
            ${this.weekNote()}
            <p class="hero2__kicker">Our Private Archive · Since ${sy}</p>
            <h1 class="hero2__title" aria-label="${names}">
              <span class="hero2__line">${esc(config.peopleEn[0])}</span>
              <span class="hero2__and">and</span>
              <span class="hero2__line">${esc(config.peopleEn[1])}</span>
            </h1>
            <div class="hero2__divider" aria-hidden="true"><span></span><i></i><span></span></div>
            <p class="hero2__date"><time datetime="${since}">${sinceEn}</time></p>
            <p class="hero2__dday" aria-label="${esc(main ? main.name : "함께한 날")} ${days}일째">
              D+<span data-elapsed="${since}">${days}</span>
            </p>
            <p class="hero2__since">${esc(main ? main.name : "우리가 함께한 날")} · ${date.long(since)}부터</p>
            <p class="hero2__tagline">우리의 시간을 천천히 기록하는 곳</p>
            <div class="hero2__actions">
              <a class="btn btn--primary" href="#/new">${icon("plus")} 새로운 추억 기록하기</a>
              <a class="link-arrow" href="#/memories">추억 둘러보기 ${icon("arrow")}</a>
            </div>
            <!-- 모바일: 이름 · 날짜 양옆 아래 식물 선 그림 -->
            <svg class="flora flora--left" viewBox="0 0 90 120" aria-hidden="true">
              <path d="M8 118C16 92 28 70 46 48"/>
              <path d="M20 96c-12-2-18-10-18-20 10 1 17 9 18 20ZM27 82c2-12 10-19 21-20-1 11-9 18-21 20ZM34 70c-11-4-15-12-14-22 9 3 14 11 14 22ZM40 58c4-11 13-16 23-15-3 10-11 15-23 15Z"/>
              <path d="M46 48c0-9 4-16 11-20M46 48c6-6 14-8 22-6"/>
              <circle cx="58" cy="26" r="4.5"/><circle cx="70" cy="40" r="4"/>
            </svg>
            <svg class="flora flora--right" viewBox="0 0 90 120" aria-hidden="true">
              <path d="M70 118C66 88 60 60 50 30"/>
              <path d="M50 30c-6-3-8-9-6-15 6 2 8 9 6 15ZM53 42c-7-2-10-8-9-14 6 2 10 8 9 14ZM56 54c-7-1-11-7-11-13 7 1 11 7 11 13ZM58 66c-7 0-12-6-13-12 7 0 12 6 13 12ZM51 34c5-4 11-4 15 0-5 4-11 4-15 0ZM55 46c5-4 12-4 16 1-6 3-12 3-16-1ZM58 58c6-3 12-2 16 2-6 3-12 2-16-2Z"/>
            </svg>
          </div>
        </div>

        <!-- 장식: 반짝이 · 꽃가지 (스크린리더에서 숨김) -->
        <svg class="sparkle sparkle--1" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.6 6.2 4.3 9.9 10.5 10.5-6.2.6-9.9 4.3-10.5 10.5-.6-6.2-4.3-9.9-10.5-10.5C7.7 11.4 11.4 7.7 12 1.5Z"/></svg>
        <svg class="sparkle sparkle--2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.6 6.2 4.3 9.9 10.5 10.5-6.2.6-9.9 4.3-10.5 10.5-.6-6.2-4.3-9.9-10.5-10.5C7.7 11.4 11.4 7.7 12 1.5Z"/></svg>
        <svg class="sparkle sparkle--3" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.6 6.2 4.3 9.9 10.5 10.5-6.2.6-9.9 4.3-10.5 10.5-.6-6.2-4.3-9.9-10.5-10.5C7.7 11.4 11.4 7.7 12 1.5Z"/></svg>
        <svg class="sparkle sparkle--4" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.6 6.2 4.3 9.9 10.5 10.5-6.2.6-9.9 4.3-10.5 10.5-.6-6.2-4.3-9.9-10.5-10.5C7.7 11.4 11.4 7.7 12 1.5Z"/></svg>
        <svg class="sparkle sparkle--5" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.6 6.2 4.3 9.9 10.5 10.5-6.2.6-9.9 4.3-10.5 10.5-.6-6.2-4.3-9.9-10.5-10.5C7.7 11.4 11.4 7.7 12 1.5Z"/></svg>
        <svg class="sprig" viewBox="0 0 120 200" aria-hidden="true">
          <path d="M18 198C26 150 38 108 62 64"/>
          <path d="M40 120c-14-4-22-14-24-26 13 2 22 12 24 26ZM48 98c4-14 14-22 26-24-2 13-12 22-26 24ZM31 150c-13-3-21-12-23-23 12 2 20 11 23 23ZM36 136c5-12 14-18 25-19-2 11-11 18-25 19Z"/>
          <path d="M62 64c-2-10 2-20 10-26M62 64c6-8 16-12 26-10M62 64c-8-6-12-16-10-26"/>
          <circle cx="72" cy="36" r="7"/><circle cx="90" cy="52" r="6"/><circle cx="50" cy="36" r="5.5"/>
          <circle cx="72" cy="36" r="2"/><circle cx="90" cy="52" r="1.8"/><circle cx="50" cy="36" r="1.6"/>
        </svg>
      </section>
    `;
  },
  /* 이번 주 일정 알림 — "12월 1주 일정" (월요일 시작, 목요일이 속한 달 기준)
     닫으면 그 주 동안만 숨고, 다음 주가 되면 새 주차로 다시 나타남 */
  NOTE_KEY: "jj.weekNote.hidden",
  weekNote() {
    const { esc, icon } = JJ;
    const E = JJ.events;
    const today = JJ.anniv.todayISO();
    const w = E.thisWeek(today);
    try { if (localStorage.getItem(this.NOTE_KEY) === w.key) return ""; } catch (e) {}
    const left = w.events.filter((e) => (e.end || e.date) >= today);
    const names = ["월", "화", "수", "목", "금", "토", "일"];
    const when = (e) => {
      if (e.date < today) return "진행 중";
      const [, m, d] = e.date.split("-").map(Number);
      return `${m}/${d}(${names[E.weekday(e.date)]}) ${E.timeLabel(e)}`;
    };
    const sub = left.length ? `남은 일정 ${left.length}개`
      : w.events.length ? "이번 주 일정을 모두 마쳤어요" : "아직 등록된 일정이 없어요";
    return `
      <aside class="week-note" aria-label="${esc(w.label)} 일정 알림">
        <span class="week-note__icon" aria-hidden="true">${icon(left.length ? "calendar" : "check")}</span>
        <div class="week-note__body">
          <p class="week-note__title">${esc(w.label)} 일정 <span class="week-note__count">${w.events.length}</span></p>
          <p class="week-note__sub">${JJ.date.monthDay(w.start)} – ${JJ.date.monthDay(w.end)} · ${sub}</p>
          ${left.length ? `
          <ul class="week-note__list" role="list">
            ${left.slice(0, 3).map((e) => `
              <li>
                <span class="week-note__when">${esc(when(e))}</span>
                <span class="week-note__what">${esc(e.title)}</span>
                <span class="who who--${esc(e.who || "both")}">${esc(E.whoLabel(e.who))}</span>
              </li>`).join("")}
          </ul>
          ${left.length > 3 ? `<p class="week-note__more">외 ${left.length - 3}개</p>` : ""}` : ""}
          <a class="week-note__link" href="#/schedule">${left.length || w.events.length ? "일정 보기" : "일정 추가하기"} ${icon("arrow")}</a>
        </div>
        <button class="icon-btn week-note__close" type="button" data-week-note-close="${esc(w.key)}" aria-label="이번 주 일정 알림 닫기">${icon("close")}</button>
      </aside>`;
  },

  mount(root) {
    const self = this;
    const close = root.querySelector("[data-week-note-close]");
    if (close) close.addEventListener("click", () => {
      try { localStorage.setItem(self.NOTE_KEY, close.dataset.weekNoteClose); } catch (e) {}
      const note = close.closest(".week-note");
      note.classList.add("is-leaving");
      setTimeout(() => note.remove(), 250);
    });
    // 다른 사람이 일정을 바꾸면 알림도 새로
    const onEvents = () => JJ.router.render();
    document.addEventListener("jj:events", onEvents);

    const footer = document.querySelector(".site-footer");
    const wasHidden = footer ? footer.hidden : false;
    if (footer) footer.hidden = true;
    return () => {
      document.removeEventListener("jj:events", onEvents);
      if (footer) footer.hidden = wasHidden;
    };
  },
};
