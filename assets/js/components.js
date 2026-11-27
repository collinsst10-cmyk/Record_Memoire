/**
 * 재사용 UI 컴포넌트 (HTML 문자열을 반환하는 순수 함수)
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {}; // 화면(view) 등록소 — views/*.js 가 여기에 추가됩니다

JJ.ui = (function () {
  const esc = JJ.esc;
  const icon = JJ.icon;

  // 사진: 실제 사진이 있으면 <img>, 없으면 톤 플레이스홀더
  // seed 로 해·지평선 위치를 조금씩 달리해 화면이 단조롭지 않게 함
  function photo(memoryOrTone, opts) {
    const o = opts || {};
    const m = typeof memoryOrTone === "object" && memoryOrTone ? memoryOrTone : null;
    const tone = m ? m.tone : memoryOrTone || "sand";
    const entry = o.src || (m && m.photos && m.photos[o.index || 0]);
    const ratio = o.ratio ? ` photo--${o.ratio}` : "";
    const cls = `photo${ratio}${o.className ? " " + o.className : ""}`;
    const alt = o.alt || (m ? m.title : "");
    const seed = hash((m ? m.id : tone) + (o.index || 0));
    const style = `--sun-x:${30 + (seed % 50)}%;--sun-y:${18 + (seed % 30)}%;--horizon:${30 + (seed % 25)}%`;

    // 구글 드라이브 사진 { id, thumb } — 톤을 먼저 보여주고 JJ.cloud.hydrate 가 이미지를 채움
    if (entry && typeof entry === "object") {
      const id = o.size === "full" ? entry.id : entry.thumb || entry.id;
      return `<figure class="${cls}" data-tone="${esc(tone)}" style="${style}"><img class="photo__drive" data-drive-id="${esc(id)}" alt="${esc(alt)}"></figure>`;
    }
    if (entry) {
      return `<figure class="${cls}"><img src="${esc(entry)}" alt="${esc(alt)}" loading="lazy"></figure>`;
    }
    return `<figure class="${cls}" data-tone="${esc(tone)}" style="${style}" role="img" aria-label="${esc(alt ? alt + " 사진 자리" : "사진 자리")}">${
      o.label ? `<figcaption class="photo__label">${esc(o.label)}</figcaption>` : ""
    }</figure>`;
  }

  /* 대표 사진 영역 (홈 표지) — 독립 컴포넌트
     레이어(아래→위): ① 유기적 아치 배경 ② 대표 사진 ③ 꽃다발 + 마스킹테이프 그림 ④ 작은 색 점
     사진과 꽃 그림은 합성하지 않고 각각 따로 둠 → 사진을 바꿔도 배경 · 꽃 배치는 그대로.
     opts: memory(추억 객체) | src(사진 주소), href, label(접근성 이름),
           focus("50% 30%" — 사진에서 보일 위치, 얼굴이 잘리지 않게 조정. 없으면 memory.coverFocus),
           ratio("tall" 기본 3:4 | "square" | "land"), decor(false 면 꽃 · 점 없이) */
  const FOCUS_RE = /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/;
  function heroPhoto(opts) {
    const o = opts || {};
    const m = o.memory || null;
    const focusRaw = o.focus || (m && m.coverFocus) || "50% 30%";
    const focus = FOCUS_RE.test(focusRaw) ? focusRaw : "50% 30%";
    const ratio = ["tall", "square", "land"].includes(o.ratio) ? o.ratio : "tall";
    const pic = o.src
      ? photo(null, { src: o.src, ratio, alt: o.label || "" })
      : m ? photo(m, { ratio, size: "full" }) : photo("sea", { ratio, alt: "대표 사진 자리" });
    const inner = o.href
      ? `<a class="hero-photo__photo" href="${esc(o.href)}" aria-label="${esc(o.label || "대표 사진")}">${pic}</a>`
      : `<div class="hero-photo__photo">${pic}</div>`;
    const decor = o.decor === false ? "" : `
        <img class="hero-photo__flora" src="assets/img/decor/flora-bouquet.webp" alt="" width="1024" height="1536" decoding="async">
        <span class="hero-photo__dots" aria-hidden="true"><i></i><i></i><i></i></span>`;
    return `
      <div class="hero-photo hero-photo--${ratio}" style="--focus:${focus}">
        <span class="hero-photo__frame" aria-hidden="true"></span>
        ${inner}${decor}
      </div>`;
  }

  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }

  function meta(m, opts) {
    const o = opts || {};
    const items = [`<span class="meta__item"><time datetime="${m.date}">${JJ.date.dot(m.date)}</time></span>`];
    if (m.place && o.place !== false) items.push(`<span class="meta__item">${esc(m.place)}</span>`);
    return `<div class="meta">${items.join("")}</div>`;
  }

  // 추억 카드
  function memoryCard(m, opts) {
    const o = opts || {};
    return `
      <article class="memory-card hover-zoom">
        <a class="memory-card__link" href="#/memories/${esc(m.id)}" aria-label="${esc(m.title)} 자세히 보기">
          ${photo(m, { ratio: o.ratio || "tall" })}
          <div class="memory-card__body">
            <div class="memory-card__top">
              ${meta(m, { place: o.place !== false })}
              ${o.tag !== false ? `<span class="tag">${esc(JJ.store.albumName(m.album))}</span>` : ""}
            </div>
            <h3 class="memory-card__title">${esc(m.title)}</h3>
            ${o.excerpt === false ? "" : `<p class="memory-card__excerpt">${esc(m.excerpt)}</p>`}
          </div>
        </a>
      </article>`;
  }

  // 앨범 카드 — 빈티지 앨범 표지 (스트라이프 책등 + 사진 창 + 제목 라벨)
  function albumCard(a, opts) {
    const o = opts || {};
    const cover = a.cover
      ? photo(a.cover, { ratio: "square", alt: a.name + " 앨범 표지" })
      : photo(a.tone, { ratio: "square", alt: a.name + " 앨범 표지" });
    return `
      <a class="album-card hover-zoom${o.compact ? " album-card--compact" : ""}" href="#/albums/${esc(a.id)}">
        <div class="album-cover" data-album="${esc(a.id)}">
          <span class="album-cover__spine" aria-hidden="true"></span>
          <div class="album-cover__window">${cover}</div>
          <span class="album-cover__label">
            <span class="album-cover__en">${esc(a.en || "")}</span>
            <span class="album-cover__name">${esc(a.name)}</span>
          </span>
        </div>
        <div class="album-card__meta">
          <span class="album-card__count">사진 ${JJ.num(a.photoCount)}장 · 기록 ${a.memoryCount}개</span>
          ${o.compact ? "" : `<p class="album-card__desc">${esc(a.description)}</p>`}
        </div>
      </a>`;
  }

  function sectionHead(title, overline, link, id) {
    return `
      <div class="section-head">
        <h2 class="section-head__title"${id ? ` id="${esc(id)}"` : ""}>${overline ? `<span class="overline">${esc(overline)}</span>` : ""}${esc(title)}</h2>
        ${link ? `<a class="link-arrow" href="${link.href}">${esc(link.label)} ${icon("arrow")}</a>` : ""}
      </div>`;
  }

  function pageHead({ overline, title, desc, aside, ornament = "star", embedded = false }) {
    const mark = ornament === "botanical"
      ? '<img src="assets/img/decor/flora-bouquet.webp" alt="" width="17" height="23">'
      : ornament === "star" ? "✦" : icon(ornament);
    return `
      <header class="page-head editorial-head${embedded ? " editorial-head--embedded" : " container"}">
        <div class="editorial-head__copy">
          ${overline ? `<span class="editorial-head__eyebrow">${esc(overline)}</span>` : ""}
          <h1 class="page-head__title">${esc(title)}</h1>
          ${desc ? `<p class="page-head__desc">${esc(desc)}</p>` : ""}
        </div>
        ${aside ? `<div class="editorial-head__actions">${aside}</div>` : ""}
        <div class="editorial-head__rule" aria-hidden="true"><span></span><i>${mark}</i><span></span></div>
      </header>`;
  }

  function empty(title, desc, action) {
    return `
      <div class="empty">
        <p class="empty__title">${esc(title)}</p>
        <p>${esc(desc)}</p>
        ${action ? `<p style="margin-top:var(--sp-5)"><a class="btn btn--secondary" href="${action.href}">${esc(action.label)}</a></p>` : ""}
      </div>`;
  }

  return { photo, heroPhoto, meta, memoryCard, albumCard, sectionHead, pageHead, empty };
})();
