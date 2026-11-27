/**
 * 홈 — 두 사람의 공간이라는 정체성이 가장 잘 드러나는 첫 화면
 * 히어로(대표 사진 + 소개) → D-day(경과 일수) → 최근 추억 → 앨범 → 타임라인 미리보기
 */
JJ.views.home = {
  title: "",
  nav: "home",
  render() {
    const { esc, icon, ui, store, date, config } = JJ;
    const A = JJ.anniv;
    const feat = store.featured();
    const recent = feat ? store.memories({ limit: 5 }).filter((m) => m.id !== feat.id).slice(0, 4) : [];
    const albums = store.albums();
    const stats = store.stats();
    const main = A.primary();
    const others = A.all().filter((a) => !a.primary).slice(0, 3);
    const since = main ? main.date : config.togetherSince;

    // 타임라인 미리보기: 최근 4개 연도의 첫 기록 (오래된 → 최근)
    const peek = store.byYear("asc").slice(-4).map((g) => ({ year: g.year, m: g.items[0], count: g.items.length }));

    const ms = main ? A.milestones(main.date) : null;

    return `
      <!-- 1. 히어로 -->
      <section class="hero container">
        <div class="hero__text">
          <span class="overline hero__overline">${icon("sun")} Private Archive · Since ${date.year(since)}</span>
          <h1 class="hero__title">우리의 시간을 <br>천천히 기록하는 곳</h1>
          <p class="hero__lead">
            ${esc(config.people[0])}와 ${esc(config.people[1])}이 함께 걸어온 날들을 사진과 글로 모아 두었습니다.
            시간이 지나 다시 펼쳤을 때, 그날의 햇살까지 떠오를 수 있도록.
          </p>
          ${main ? `
          <a class="hero__dday" href="#/anniversaries" aria-label="${esc(main.name)} ${A.format(A.elapsed(main.date))}일째, 기념일 관리">
            ${icon("sun")}<span class="hero__dday-name">${esc(main.name)}</span>
            <strong>D+<span data-elapsed="${main.date}">${A.format(A.elapsed(main.date))}</span></strong>
          </a>` : ""}
          <div class="hero__actions">
            <a class="btn btn--primary btn--lg" href="#/new">${icon("plus")} 새로운 추억 기록하기</a>
            <a class="btn btn--secondary btn--lg" href="#/memories">추억 둘러보기</a>
          </div>
        </div>

        <figure class="hero__visual">
          <div class="awning hero__awning" aria-hidden="true"></div>
          <a class="hero__photo hover-zoom" href="${feat ? `#/memories/${esc(feat.id)}` : "#/new"}" aria-label="${feat ? esc(feat.title) + " 기록 보기" : "첫 추억 기록하기"}">
            ${feat ? ui.photo(feat, { ratio: "tall", size: "full" }) : ui.photo("sand", { ratio: "tall", alt: "첫 사진 자리" })}
          </a>
          <figcaption class="hero__caption">
            ${feat
              ? `<span class="hero__caption-title">${esc(feat.title)}</span><span class="hero__caption-date">${date.dot(feat.date)}${feat.place ? " · " + esc(feat.place) : ""}</span>`
              : `<span class="hero__caption-title">첫 사진을 기다리는 중</span>`}
          </figcaption>
          <span class="deco hero__sun" aria-hidden="true">${icon("sun")}</span>
        </figure>
      </section>

      <!-- 2. D-day (경과 일수) -->
      ${main ? `
      <section class="container dday-section" aria-labelledby="dday-title">
        <div class="dday stamp">
          <div class="dday__main">
            <span class="overline">Days Together</span>
            <h2 class="dday__name" id="dday-title">${esc(main.name)}</h2>
            <p class="dday__count" aria-label="${A.format(A.elapsed(main.date))}일째">
              <span class="dplus">D+</span><span class="dday__num" data-elapsed="${main.date}">${A.format(A.elapsed(main.date))}</span><span class="unit">일째</span>
            </p>
            <p class="dday__since">${date.long(main.date)}부터 함께 걸어온 날들</p>
          </div>
          <div class="dday__side">
            ${others.length ? `
            <ul class="dday__others" role="list">
              ${others.map((a) => `<li><span class="dday__other-name">${esc(a.name)}</span><span class="dday__other-num">D+<span data-elapsed="${a.date}">${A.format(A.elapsed(a.date))}</span></span></li>`).join("")}
            </ul>` : `
            <p class="dday__next">다음 기념일<br><strong>${A.format(ms.hundred.days)}일</strong> · ${date.dot(ms.hundred.date)}<br><strong>${ms.year.years}주년</strong> · ${date.dot(ms.year.date)}</p>`}
            <dl class="dday__stats">
              <div><dt>기록</dt><dd>${stats.memories}</dd></div>
              <div><dt>사진</dt><dd>${JJ.num(stats.photos)}</dd></div>
              <div><dt>여행</dt><dd>${stats.trips}</dd></div>
            </dl>
            <a class="link-arrow" href="#/anniversaries">기념일 관리 ${icon("arrow")}</a>
          </div>
        </div>
      </section>` : ""}

      <!-- 3. 최근 추억 -->
      ${recent.length ? `
      <section class="section container" aria-labelledby="recent-title">
        ${ui.sectionHead("최근의 우리", "Recent", { href: "#/memories", label: "모든 추억 보기" }, "recent-title")}
        <div class="card-grid card-grid--4">
          ${recent.map((m) => ui.memoryCard(m, { ratio: "tall" })).join("")}
        </div>
      </section>` : !feat ? `
      <section class="section container" aria-label="첫 기록">
        <div class="first-memory postcard">
          <div class="first-memory__body">
            <span class="overline">The first page</span>
            <h2 class="featured__title">첫 번째 추억을 기록해 볼까요?</h2>
            <p class="featured__desc">사진 몇 장과 짧은 문장이면 충분해요. 기록한 날들은 이곳과 타임라인, 앨범에 차곡차곡 쌓입니다.</p>
            <a class="btn btn--primary btn--lg" href="#/new">${icon("plus")} 첫 추억 기록하기</a>
          </div>
          <span class="deco first-memory__flower" aria-hidden="true">${icon("flower")}</span>
        </div>
      </section>` : ""}

      <!-- 4. 앨범 -->
      <section class="section container" aria-labelledby="albums-title">
        ${ui.sectionHead("앨범", "Albums", { href: "#/albums", label: "모든 앨범" }, "albums-title")}
        <div class="album-shelf">${albums.map((a) => ui.albumCard(a, { compact: true })).join("")}</div>
      </section>

      <!-- 5. 타임라인 미리보기 -->
      <section class="section container" aria-labelledby="peek-title">
        ${ui.sectionHead("시간을 따라", "Timeline", { href: "#/timeline", label: "타임라인 전체" }, "peek-title")}
        ${peek.length ? `
        <ol class="tl-peek" role="list">
          ${peek.map((p) => `
            <li class="tl-peek__item">
              <a class="tl-peek__link" href="#/memories/${esc(p.m.id)}">
                <span class="tl-peek__year">${p.year}</span>
                <span class="tl-peek__dot" aria-hidden="true"></span>
                <span class="tl-peek__body">
                  <span class="tl-peek__date">${date.monthDay(p.m.date)}</span>
                  <span class="tl-peek__title">${esc(p.m.title)}</span>
                  <span class="tl-peek__count">${p.year}년 기록 ${p.count}개</span>
                </span>
              </a>
            </li>`).join("")}
        </ol>` : ui.empty("타임라인이 아직 비어 있어요", "첫 추억을 기록하면 이곳에 연도별로 쌓입니다.", { href: "#/new", label: "기록하기" })}
      </section>
    `;
  },
};
