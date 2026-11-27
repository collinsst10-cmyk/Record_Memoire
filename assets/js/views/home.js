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

    return `
      <section class="hero2" aria-label="${esc(config.peopleEn[0])} and ${esc(config.peopleEn[1])}">
        <div class="container hero2__inner">
          <div class="hero2__text">
            <p class="hero2__kicker">Our Private Archive · Since ${date.year(since)}</p>
            <h1 class="hero2__title" aria-label="${esc(config.peopleEn[0])} and ${esc(config.peopleEn[1])}">
              <span class="hero2__line">${esc(config.peopleEn[0])}</span>
              <span class="hero2__and">and</span>
              <span class="hero2__line">${esc(config.peopleEn[1])}</span>
            </h1>
            <span class="hero2__rule" aria-hidden="true"></span>
            <p class="hero2__tagline">우리의 시간을 천천히 기록하는 곳</p>
            <p class="hero2__dday" aria-label="${esc(main ? main.name : "함께한 날")} ${days}일째">
              D+<span data-elapsed="${since}">${days}</span>
            </p>
            <p class="hero2__since">${esc(main ? main.name : "우리가 함께한 날")} · ${date.long(since)}부터</p>
            <div class="hero2__actions">
              <a class="btn btn--primary" href="#/new">${icon("plus")} 새로운 추억 기록하기</a>
              <a class="link-arrow" href="#/memories">추억 둘러보기 ${icon("arrow")}</a>
            </div>
          </div>

          <figure class="hero2__visual">
            <a class="hero2__arch" href="${feat ? `#/memories/${esc(feat.id)}` : "#/new"}" aria-label="${feat ? esc(feat.title) + " 기록 보기" : "첫 추억 기록하기"}">
              ${feat ? ui.photo(feat, { ratio: "tall", size: "full" }) : ui.photo("sea", { ratio: "tall", alt: "대표 사진 자리" })}
            </a>
            <a class="hero2__badge" href="#/admin/dday" aria-label="기념일 관리">
              <span>하루하루가</span><span>우리의</span><span>이야기</span>
            </a>
            ${feat ? `<figcaption class="hero2__caption">${esc(feat.title)} · ${date.dot(feat.date)}</figcaption>` : ""}
          </figure>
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
  mount() {
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const wasHidden = footer.hidden;
    footer.hidden = true;
    return () => { footer.hidden = wasHidden; };
  },
};
