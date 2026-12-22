/**
 * PLAY › 놀이 공간 (#playroom) — 가족 · 친구와 할 게임을 고르는 화면 (사용자 요청 2026-12-20 「이 앱 안에 노는 공간」)
 * 게임 목록은 아래 GAMES 한 줄씩 — 새 게임을 만들면 여기에 한 줄 추가(화면 · 주소는 그 게임 파일이 가짐)
 * 게임마다 사람 수 · 하는 방법은 실제로 되는 것만 적음(아직 안 되는 기능을 된 것처럼 쓰지 않기)
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {};

JJ.views.playroom = (function () {
  const esc = (v) => JJ.esc(String(v == null ? "" : v));
  const GAMES = [
    { id: "farm", href: "#/farm", name: "조안이네 농장", en: "JOAN'S FARM", art: "assets/farm/cover.webp",
      line: "작물 친구들을 깨우고 이웃을 도우며 둘이 함께 가꾸는 농장", tags: ["2명", "각자 휴대폰", "아무 때나 천천히"] },
    { id: "capital", href: "#/play", name: "캐피탈 딜", en: "CAPITAL DEAL", art: "assets/img/capital/art/paris-01.webp",
      line: "도시 카드를 모아 세 도시를 먼저 완성하는 실시간 카드 대전", tags: ["2명", "각자 휴대폰", "실시간 · 음성대화"] },
    { id: "jewel", href: "assets/jewel/index.html", name: "주얼 컬렉터", en: "JEWEL COLLECTER", art: "assets/jewel/cover.svg",
      line: "보석을 모아 공방을 키우고 왕실 주문을 완성하세요", tags: ["2~4명", "한 기기 교대", "12라운드"] },
  ];
  const cards = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6" width="10" height="14" rx="2" transform="rotate(-8 8.5 13)"/><rect x="10.5" y="4" width="10" height="14" rx="2" transform="rotate(8 15.5 11)"/></svg>';

  function card(g) {
    const pic = g.art
      ? `<img src="${esc(g.art)}" alt="" loading="lazy" decoding="async">`
      : `<span class="pr-card__icon">${cards}</span>`;
    return `<a class="pr-card" href="${esc(g.href)}" data-game="${esc(g.id)}">
      <span class="pr-card__pic${g.art ? "" : " is-icon"}">${pic}</span>
      <span class="pr-card__body">
        <span class="pr-card__en">${esc(g.en)}</span>
        <span class="pr-card__name">${esc(g.name)}</span>
        <span class="pr-card__line">${esc(g.line)}</span>
        <span class="pr-card__tags">${g.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</span>
        <span class="pr-card__go">게임하러 가기 <b aria-hidden="true">→</b></span>
      </span></a>`;
  }

  return {
    title: "놀이 공간",
    nav: "playroom",
    render() {
      return `<section class="pr container pg-sec" data-pg-sec="playroom">
        <header class="pr-head"><p class="pr-head__k">PLAY</p><h1 class="pr-head__t">놀이 공간</h1>
          <p class="pr-head__d">함께 할 게임을 골라요</p></header>
        <div class="pr-list">${GAMES.map(card).join("")}

        </div></section>`;
    },
  };
})();
