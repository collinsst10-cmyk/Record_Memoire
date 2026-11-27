/**
 * 홈 — 사이트의 첫인상
 * 소개(함께한 시간) → 대표 추억 → 최근 추억 → 앨범·타임라인 바로가기
 */
JJ.views.home = {
  title: "",
  nav: "home",
  render() {
    const { esc, icon, ui, store, date, config } = { esc: JJ.esc, icon: JJ.icon, ui: JJ.ui, store: JJ.store, date: JJ.date, config: JJ.config };
    const days = date.daysTogether(config.togetherSince);
    const stats = store.stats();
    const feat = store.featured();
    const recent = feat ? store.memories({ limit: 5 }).filter((m) => m.id !== feat.id).slice(0, 4) : [];
    const albums = store.albums();
    const years = store.byYear("asc");

    return `
      <!-- 소개 -->
      <section class="hero container">
        <div class="hero__text">
          <span class="overline">Private Archive · Since ${date.year(config.togetherSince)}</span>
          <h1 class="hero__title">우리의 시간을 <br>천천히 기록하는 곳</h1>
          <p class="hero__lead">
            ${esc(config.people[0])}와 ${esc(config.people[1])}이 함께 걸어온 날들을 사진과 글로 모아 두었습니다.
            시간이 지나 다시 펼쳤을 때, 그날의 공기까지 떠오를 수 있도록.
          </p>
          <div class="hero__actions">
            <a class="btn btn--primary btn--lg" href="#/memories">추억 둘러보기</a>
            <a class="btn btn--secondary btn--lg" href="#/new">${icon("plus")} 새로운 추억 기록하기</a>
          </div>
        </div>

        <aside class="together" aria-label="함께한 시간">
          <p class="together__label">함께한 지</p>
          <p class="together__days"><span>${JJ.num(days)}</span>일째</p>
          <p class="together__since">${date.long(config.togetherSince)}부터</p>
          <dl class="together__stats">
            <div><dt>기록</dt><dd>${stats.memories}</dd></div>
            <div><dt>사진</dt><dd>${JJ.num(stats.photos)}</dd></div>
            <div><dt>여행</dt><dd>${stats.trips}</dd></div>
          </dl>
        </aside>
      </section>

      ${!feat ? `
      <!-- 아직 기록이 없을 때 -->
      <section class="section featured-section container" aria-label="첫 기록">
        <div class="first-memory">
          <div class="first-memory__body">
            <span class="overline">The first page</span>
            <h2 class="featured__title">첫 번째 추억을 기록해 볼까요?</h2>
            <p class="featured__desc">사진 몇 장과 짧은 문장이면 충분해요. 기록한 날들은 이곳과 타임라인, 앨범에 차곡차곡 쌓입니다.</p>
            <a class="btn btn--primary btn--lg" href="#/new">${icon("plus")} 첫 추억 기록하기</a>
          </div>
        </div>
      </section>` : `
      <!-- 대표 추억 -->
      <section class="section featured-section container" aria-labelledby="featured-title">
        <a class="featured hover-zoom" href="#/memories/${esc(feat.id)}">
          <div class="featured__media">${ui.photo(feat, { ratio: "wide", size: "full" })}</div>
          <div class="featured__body">
            <span class="overline">대표 추억</span>
            <h2 class="featured__title" id="featured-title">${esc(feat.title)}</h2>
            ${ui.meta(feat)}
            <p class="featured__desc">${esc(feat.excerpt)}</p>
            <span class="link-arrow">이 날의 기록 읽기 ${icon("arrow")}</span>
          </div>
        </a>
      </section>`}

      ${recent.length ? `
      <!-- 최근 추억 -->
      <section class="section container" aria-labelledby="recent-title">
        <div class="section-head">
          <h2 class="section-head__title" id="recent-title"><span class="overline">Recent</span>최근의 우리</h2>
          <a class="link-arrow" href="#/memories">모든 추억 보기 ${icon("arrow")}</a>
        </div>
        <div class="card-grid card-grid--4">
          ${recent.map((m) => ui.memoryCard(m, { ratio: "tall" })).join("")}
        </div>
      </section>` : ""}

      <!-- 앨범 · 타임라인 바로가기 -->
      <section class="section container" aria-label="더 둘러보기">
        <div class="explore">
          <a class="explore__panel" href="#/albums">
            <div class="explore__mosaic">
              ${albums.map((a) => ui.photo(a.cover || a.tone, { ratio: "square", alt: a.name })).join("")}
            </div>
            <div class="explore__body">
              <span class="overline">Albums</span>
              <h2 class="explore__title">앨범</h2>
              <p class="explore__desc">${albums.map((a) => esc(a.name)).join(" · ")} — 주제별로 모아 둔 장면들</p>
              <span class="link-arrow">앨범 열기 ${icon("arrow")}</span>
            </div>
          </a>
          <a class="explore__panel" href="#/timeline">
            <ol class="explore__years" role="list">
              ${years.length
                ? years.map((g) => `<li><span class="serif">${g.year}</span><span class="muted">${g.items.length}개의 기록</span></li>`).join("")
                : `<li><span class="serif">${date.year(date.toISO(date.today()))}</span><span class="muted">첫 기록을 기다리는 중</span></li>`}
            </ol>
            <div class="explore__body">
              <span class="overline">Timeline</span>
              <h2 class="explore__title">타임라인</h2>
              <p class="explore__desc">처음 만난 날부터 오늘까지, 시간의 순서대로 다시 걸어보기</p>
              <span class="link-arrow">타임라인 보기 ${icon("arrow")}</span>
            </div>
          </a>
        </div>
      </section>
    `;
  },
};
