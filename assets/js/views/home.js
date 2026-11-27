/**
 * 홈 — Riviera 분위기의 첫 화면
 * 1. 히어로: 양옆 스트라이프 + 대표 사진 + 가운데 스캘럽 카드(이름 · 대표 D+) + 네이비 우표
 * 2. 우리의 이야기: 스캘럽 액자 사진 + 첫 기록 글 + 작은 선 일러스트
 * 3. 함께한 시간: 스트라이프 띠 위 3단 (함께한 날 · 남긴 기록 · 함께한 여행)
 * 4. 최근 추억 · 5. 앨범 · 6. 타임라인 미리보기
 */
JJ.views.home = {
  title: "",
  nav: "home",
  render() {
    const { esc, icon, ui, store, date, config } = JJ;
    const A = JJ.anniv;
    const feat = store.featured();
    const first = store.memories({ order: "asc" })[0];
    const recent = feat ? store.memories({ limit: 5 }).filter((m) => m.id !== feat.id).slice(0, 4) : [];
    const albums = store.albums();
    const stats = store.stats();
    const trips = store.memories({ album: "travel" });
    const main = A.primary();
    const since = main ? main.date : config.togetherSince;
    const days = A.format(A.elapsed(since));
    const peek = store.byYear("asc").slice(-4).map((g) => ({ year: g.year, m: g.items[0], count: g.items.length }));
    const sinceDot = date.dot(since).replace(/\s/g, "");

    const storyText = first
      ? (first.story && first.story.length ? first.story.slice(0, 2).join(" ") : first.excerpt)
      : "처음 함께한 날의 이야기를 기록하면, 이곳에 가장 먼저 펼쳐집니다.";

    return `
      <!-- 1. 히어로 -->
      <section class="rv-hero" aria-label="Record JJ">
        <div class="rv-hero__stage">
          <div class="rv-hero__photo">
            ${feat ? ui.photo(feat, { ratio: "wide", size: "full" }) : ui.photo("sea", { ratio: "wide", alt: "대표 사진 자리" })}
          </div>

          <div class="rv-hero__cardwrap">
          <div class="rv-hero__card" data-scallop="9">
            <span class="deco rv-hero__sun" aria-hidden="true">${icon("sun")}</span>
            <h1 class="rv-hero__title">Record <span class="rv-amp">&amp;</span> JJ</h1>
            <p class="rv-hero__kicker">우리의 시간을 천천히 기록하는 곳</p>
            <span class="rv-rule" aria-hidden="true"></span>
            <p class="rv-hero__dday" aria-label="${esc(main ? main.name : "함께한 날")} ${days}일째">
              <span class="rv-hero__dplus">D+</span><span data-elapsed="${since}">${days}</span>
            </p>
            <p class="rv-hero__since">${esc(main ? main.name : "우리가 함께한 날")} · ${date.long(since)}</p>
            <a class="rv-hero__cta" href="#/new">${icon("plus")} 새로운 추억 기록하기</a>
          </div>

          <a class="stamp rv-stamp" href="#/admin/dday" aria-label="기념일 관리">
            <span class="rv-stamp__label">SINCE</span>
            <span class="rv-stamp__art" aria-hidden="true">${icon("sun")}</span>
            <span class="rv-stamp__date">${sinceDot}</span>
          </a>
          </div>
        </div>
      </section>

      <!-- 2. 우리의 이야기 -->
      <section class="rv-story container" aria-labelledby="rv-story-title">
        <a class="rv-story__media" href="${first ? `#/memories/${esc(first.id)}` : "#/new"}" data-scallop="8" aria-label="${first ? esc(first.title) + " 기록 보기" : "첫 추억 기록하기"}">
          ${first ? ui.photo(first, { ratio: "land", size: "full" }) : ui.photo("sand", { ratio: "land", alt: "첫 사진 자리" })}
        </a>
        <div class="rv-story__text">
          <span class="overline">Our Story</span>
          <h2 class="rv-story__title" id="rv-story-title">${first ? esc(first.title) : "우리의 첫 페이지"}</h2>
          ${first ? `<p class="rv-story__meta">${date.long(first.date)}${first.place ? " · " + esc(first.place) : ""}</p>` : ""}
          <p class="rv-story__body">${esc(storyText)}</p>
          <div class="rv-icons" aria-hidden="true">${icon("flower")}${icon("boat")}${icon("sun")}</div>
          <a class="link-arrow" href="#/story">우리의 이야기 ${icon("arrow")}</a>
        </div>
      </section>

      <!-- 3. 함께한 시간 -->
      <section class="rv-details" aria-labelledby="rv-details-title">
        <div class="container">
          <h2 class="rv-details__title" id="rv-details-title">Our Days</h2>
          <ul class="rv-details__cols" role="list">
            <li class="rv-details__col">
              <span class="rv-details__icon" aria-hidden="true">${icon("sun")}</span>
              <h3 class="rv-details__head">함께한 날</h3>
              <p class="rv-details__value">D+<span data-elapsed="${since}">${days}</span></p>
              <p class="rv-details__sub">${date.dot(since)}부터</p>
              <a class="rv-details__link" href="#/admin/dday">기념일 관리</a>
            </li>
            <li class="rv-details__col">
              <span class="rv-details__icon" aria-hidden="true">${icon("image")}</span>
              <h3 class="rv-details__head">남긴 기록</h3>
              <p class="rv-details__value">${stats.memories}<small>개의 추억</small></p>
              <p class="rv-details__sub">사진 ${JJ.num(stats.photos)}장</p>
              <a class="rv-details__link" href="#/memories">추억 보기</a>
            </li>
            <li class="rv-details__col">
              <span class="rv-details__icon" aria-hidden="true">${icon("boat")}</span>
              <h3 class="rv-details__head">함께한 여행</h3>
              <p class="rv-details__value">${trips.length}<small>번</small></p>
              <p class="rv-details__sub">${trips[0] ? `최근 · ${esc(trips[0].place || trips[0].title)}` : "첫 여행을 기다리는 중"}</p>
              <a class="rv-details__link" href="#/albums/travel">여행 앨범</a>
            </li>
          </ul>
        </div>
      </section>

      <!-- 4. 최근 추억 -->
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

      <!-- 5. 앨범 -->
      <section class="section container" aria-labelledby="albums-title">
        ${ui.sectionHead("앨범", "Albums", { href: "#/albums", label: "모든 앨범" }, "albums-title")}
        <div class="album-shelf">${albums.map((a) => ui.albumCard(a, { compact: true })).join("")}</div>
      </section>

      <!-- 6. 타임라인 미리보기 -->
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
