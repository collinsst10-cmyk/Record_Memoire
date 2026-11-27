/**
 * 추억 상세 — 대표 사진, 제목·날짜·장소, 이야기, 사진 모음, 이전/다음 기록
 */
JJ.views.memoryDetail = {
  nav: "memories",
  title(params) {
    const m = JJ.store.memory(params.id);
    return m ? m.title : "기록을 찾을 수 없음";
  },
  render(params) {
    const { esc, icon, ui, store, date } = JJ;
    const m = store.memory(params.id);
    if (!m) return null;

    const { prev, next } = store.neighbors(m.id);
    const gallerySize = Math.min(m.photoCount || 0, 6);
    const ratios = ["land", "tall", "square", "tall", "land", "square"];
    const gallery = Array.from({ length: gallerySize }, (_, i) =>
      ui.photo(m, { index: i + 1, ratio: ratios[i % ratios.length], alt: `${m.title} ${i + 1}번째` })
    ).join("");
    const albumName = store.albumName(m.album);

    return `
      <article class="detail">
        <header class="detail__head container container--narrow">
          <a class="btn btn--ghost btn--sm detail__back" href="#/memories">${icon("back")} 우리의 추억</a>
          <a class="tag" href="#/albums/${esc(m.album)}">${esc(albumName)}</a>
          <h1 class="detail__title">${esc(m.title)}</h1>
          <div class="detail__meta">
            <span>${icon("calendar")}<time datetime="${m.date}">${date.long(m.date)} ${date.weekday(m.date)}</time></span>
            <span>${icon("pin")}${esc(m.place)}</span>
          </div>
        </header>

        <div class="detail__cover container">${ui.photo(m, { ratio: "wide" })}</div>

        <div class="detail__story container container--narrow">
          ${(m.story || [m.excerpt]).map((p) => `<p>${esc(p)}</p>`).join("")}
        </div>

        ${gallerySize ? `
        <section class="section--tight container" aria-labelledby="gallery-title">
          <div class="section-head">
            <h2 class="section-head__title" id="gallery-title"><span class="overline">Photos</span>이날의 사진</h2>
            <span class="muted" style="font-size:var(--fs-sm)">총 ${m.photoCount}장 중 ${gallerySize}장</span>
          </div>
          <div class="gallery">${gallery}</div>
        </section>` : ""}

        <nav class="pager container" aria-label="다른 기록">
          ${prev ? `<a class="pager__item" href="#/memories/${esc(prev.id)}"><span class="overline">이전 기록</span><span class="pager__title">${esc(prev.title)}</span><span class="muted">${date.dot(prev.date)}</span></a>` : "<span></span>"}
          ${next ? `<a class="pager__item pager__item--next" href="#/memories/${esc(next.id)}"><span class="overline">다음 기록</span><span class="pager__title">${esc(next.title)}</span><span class="muted">${date.dot(next.date)}</span></a>` : "<span></span>"}
        </nav>
      </article>
    `;
  },
};
