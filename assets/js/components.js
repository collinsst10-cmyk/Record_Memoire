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
           ratio("tall" 기본 3:4 | "square" | "land"), decor(false 면 꽃 · 점 없이),
           print({ no, name, date } — 있으면 「필름 프린트」 모양: 둥근 사진 카드(4:5) + 안쪽 흰 테두리 +
             위 작은 번호 글씨 · 아래 이름 · 오른쪽 아래 사진 찍은 날(date, "YYYY-MM-DD" · 없으면 비움),
             뒤에 버터색 판. 꽃 그림 · 색 점은 쓰지 않음. 홈 표지에서 씀 — 사용자 요청 2026-12-05, 시안 B.
             찍은 날은 대문 사진이 바뀔 때 cover.js 가 .hero-photo__date 를 고쳐 씀) */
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
    if (o.print) {
      const p = o.print;
      const cap = `
          <span class="hero-photo__no" aria-hidden="true">${esc(p.no || "")}</span>
          <span class="hero-photo__tag" aria-hidden="true"><span>${esc(p.name || "")}</span><time class="hero-photo__date"${p.date ? ` datetime="${esc(p.date)}"` : " hidden"}>${p.date ? esc(JJ.date.dot(p.date)) : ""}</time></span>`;
      const card = o.href
        ? `<a class="hero-photo__photo" href="${esc(o.href)}" aria-label="${esc(o.label || "대표 사진")}">${pic}${cap}</a>`
        : `<div class="hero-photo__photo">${pic}${cap}</div>`;
      return `
      <div class="hero-photo hero-photo--print" style="--focus:${focus}">
        <span class="hero-photo__frame" aria-hidden="true"></span>
        ${card}
      </div>`;
    }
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
    if (!embedded) return aside ? `<div class="container internal-page-actions">${aside}</div>` : "";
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

  /* 배지(Badge) — 사용자 정체성 표시 (관리자 권한과 무관)
     가로로 긴 클래식 장식 프레임(SVG) + 실제 텍스트. 종류는 BADGES 에 한 줄 추가하면 늘릴 수 있음.
     색은 CSS 변수(--bd-*)로만 다르고 모양 · 크기 · 장식은 모두 같음 (components.css 「배지」) */
  const BADGES = { groom: "신랑", bride: "신부" };
  let badgeSeq = 0;
  function badge(kind, opts) {
    const label = BADGES[kind];
    if (!label) return "";
    const o = opts || {};
    const id = `bd${++badgeSeq}`; // 같은 화면에 여러 개여도 그라데이션 id 가 겹치지 않게
    // 양옆이 오목-볼록하게 굽은 카르투슈 테두리 (viewBox 120×60 = 2:1)
    const frame = "M22 7H98C103 7 105 11 109 12C116 13 119 19 116 24C114 27 114 33 116 36C119 41 116 47 109 48C105 49 103 53 98 53H22C17 53 15 49 11 48C4 47 1 41 4 36C6 33 6 27 4 24C1 19 4 13 11 12C15 11 17 7 22 7Z";
    // 위 · 아래 가운데 금빛 장식(작은 꽃봉오리 + 좌우 넝쿨)
    const orn = (y, s) => `<g transform="translate(60 ${y}) scale(1 ${s})">
        <path d="M-17 0C-13 -3 -9 -3 -6 -1M17 0C13 -3 9 -3 6 -1" fill="none" stroke="url(#${id}g)" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M-6 -1C-7 1 -9 1 -10 0M6 -1C7 1 9 1 10 0" fill="none" stroke="url(#${id}g)" stroke-width=".9" stroke-linecap="round"/>
        <path d="M0 -6C1.8 -4 2.4 -2 0 0C-2.4 -2 -1.8 -4 0 -6Z" fill="url(#${id}g)"/>
        <path d="M0 0C2 -1 4 -1 4.6 .4C3 1 1.4 .8 0 0ZM0 0C-2 -1 -4 -1 -4.6 .4C-3 1 -1.4 .8 0 0Z" fill="url(#${id}g)"/>
        <circle cy="1.6" r="1.1" fill="url(#${id}g)"/>
      </g>`;
    return `<span class="role-badge role-badge--${kind}${o.className ? " " + o.className : ""}">
      <svg class="role-badge__frame" viewBox="0 0 120 60" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#F6E3A1"/><stop offset=".45" stop-color="#D4A64A"/><stop offset=".55" stop-color="#C08B2E"/><stop offset="1" stop-color="#E9C978"/>
          </linearGradient>
          <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--bd-top)"/><stop offset="1" stop-color="var(--bd-bottom)"/>
          </linearGradient>
        </defs>
        <path d="${frame}" fill="url(#${id}f)" stroke="url(#${id}g)" stroke-width="2.6"/>
        <path d="${frame}" fill="none" stroke="url(#${id}g)" stroke-width=".7" opacity=".85" transform="translate(60 30) scale(.86 .78) translate(-60 -30)"/>
        ${orn(8.5, 1)}${orn(51.5, -1)}
      </svg>
      <span class="role-badge__text">${label}</span>
    </span>`;
  }

  return { photo, heroPhoto, badge, meta, memoryCard, albumCard, sectionHead, pageHead, empty };
})();
