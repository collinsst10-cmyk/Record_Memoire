/**
 * 앨범 상세 — 앨범 소개 + 해당 앨범의 추억 목록
 */
JJ.views.albumDetail = {
  nav: "albums",
  title(params) {
    const a = JJ.store.album(params.id);
    return a ? `${a.name} 앨범` : "앨범을 찾을 수 없음";
  },
  render(params) {
    const { esc, icon, ui, store, date } = JJ;
    const a = store.album(params.id);
    if (!a) return null;
    const list = store.memories({ album: a.id });
    const range = list.length
      ? `${date.year(list[list.length - 1].date)} — ${date.year(list[0].date)}`
      : "";
    const others = store.albums().filter((x) => x.id !== a.id);

    return `
      <header class="album-hero container">
        <a class="btn btn--ghost btn--sm" href="#/albums">${icon("back")} 전체 앨범</a>
        <div class="album-hero__grid">
          <div class="album-hero__text">
            <span class="overline">${esc(a.en)}</span>
            <h1 class="page-head__title">${esc(a.name)}</h1>
            <p class="page-head__desc">${esc(a.description)}</p>
            <dl class="album-hero__stats">
              <div><dt>기록</dt><dd>${a.memoryCount}</dd></div>
              <div><dt>사진</dt><dd>${JJ.num(a.photoCount)}</dd></div>
              ${range ? `<div><dt>기간</dt><dd>${range}</dd></div>` : ""}
            </dl>
          </div>
          <div class="album-hero__cover">${a.cover ? ui.photo(a.cover, { ratio: "land" }) : ui.photo(a.tone, { ratio: "land" })}</div>
        </div>
      </header>

      <section class="section container" aria-label="${esc(a.name)} 앨범의 기록">
        ${list.length
          ? `<div class="card-grid">${list.map((m) => ui.memoryCard(m, { ratio: "land", tag: false })).join("")}</div>`
          : ui.empty("아직 기록이 없어요", "이 앨범의 첫 번째 추억을 남겨 보세요.", { href: "#/new?album=" + a.id, label: "이 앨범에 기록하기" })}
      </section>

      <section class="container" aria-label="다른 앨범">
        <div class="section-head"><h2 class="section-head__title"><span class="overline">More</span>다른 앨범</h2></div>
        <div class="chip-group">
          ${others.map((o) => `<a class="chip" href="#/albums/${esc(o.id)}">${esc(o.name)} <span class="chip__count">${o.memoryCount}</span></a>`).join("")}
        </div>
      </section>
    `;
  },
};
