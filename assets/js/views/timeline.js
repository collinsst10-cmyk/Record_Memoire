/**
 * 타임라인 — 연도별로 묶어 날짜순으로 보여주는 기록
 * 기본은 처음부터(오래된순) 읽어 내려가도록 하고, 최근부터 보기로 전환할 수 있습니다.
 */
JJ.views.timeline = {
  title: "타임라인",
  nav: "timeline",
  render(params) {
    const { esc, ui, store, date } = JJ;
    const order = (params.query || {}).order === "desc" ? "desc" : "asc";
    const groups = store.byYear(order);

    const yearNav = groups.map((g) => `<a class="year-nav__item" href="#year-${g.year}" data-year-link="${g.year}">${g.year}</a>`).join("");

    const body = groups.map((g) => `
      <section class="tl-year" id="year-${g.year}" aria-labelledby="tl-y-${g.year}">
        <header class="tl-year__head">
          <h2 class="tl-year__label" id="tl-y-${g.year}">${g.year}</h2>
          <span class="tl-year__count">${g.items.length}개의 기록</span>
        </header>
        <ol class="tl-list" role="list">
          ${g.items.map((m, i) => `
            <li class="tl-item${i % 2 ? " tl-item--alt" : ""}">
              <div class="tl-item__date">
                <time datetime="${m.date}">${date.monthDay(m.date)}</time>
                <span class="muted">${date.weekday(m.date)}</span>
              </div>
              <a class="tl-item__card hover-zoom" href="#/memories/${esc(m.id)}">
                ${ui.photo(m, { ratio: "land" })}
                <div class="tl-item__body">
                  <span class="tag">${esc(store.albumName(m.album))}</span>
                  <h3 class="tl-item__title">${esc(m.title)}</h3>
                  <p class="tl-item__place muted">${esc(m.place)}</p>
                  <p class="tl-item__excerpt">${esc(m.excerpt)}</p>
                </div>
              </a>
            </li>`).join("")}
        </ol>
      </section>`).join("");

    return `
      ${ui.pageHead({
        overline: "Timeline",
        title: "타임라인",
        desc: "처음 만난 날부터 가장 최근의 하루까지. 시간의 순서대로 우리의 기록을 따라가 보세요.",
        aside: `<div class="segmented" role="group" aria-label="정렬">
            <a class="segmented__item${order === "asc" ? " is-active" : ""}" href="#/timeline">처음부터</a>
            <a class="segmented__item${order === "desc" ? " is-active" : ""}" href="#/timeline?order=desc">최근부터</a>
          </div>`,
      })}
      ${groups.length ? `
      <div class="container timeline-layout">
        <nav class="year-nav" aria-label="연도 바로가기">${yearNav}</nav>
        <div class="timeline">${body}</div>
      </div>` : `
      <div class="container">${ui.empty("타임라인이 아직 비어 있어요", "첫 추억을 기록하면 이곳에 날짜순으로 쌓입니다.", { href: "#/new", label: "기록하기" })}</div>`}
    `;
  },
  // 연도 바로가기: 해시 라우터와 충돌하지 않도록 직접 스크롤 + 현재 연도 표시
  mount(root) {
    const links = root.querySelectorAll("[data-year-link]");
    links.forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const target = root.querySelector("#year-" + a.dataset.yearLink);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      })
    );
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const y = en.target.id.replace("year-", "");
          links.forEach((l) => l.classList.toggle("is-active", l.dataset.yearLink === y));
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    root.querySelectorAll(".tl-year").forEach((s) => io.observe(s));
    return () => io.disconnect();
  },
};
