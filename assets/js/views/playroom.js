/**
 * PLAY › 놀이 공간 (#playroom) — 가족 · 친구와 할 게임을 고르는 화면 (사용자 요청 2026-12-20 「이 앱 안에 노는 공간」)
 * 게임 목록은 아래 GAMES 한 줄씩 — 새 게임을 만들면 여기에 한 줄 추가(화면 · 주소는 그 게임 파일이 가짐)
 * 게임마다 사람 수 · 하는 방법은 실제로 되는 것만 적음(아직 안 되는 기능을 된 것처럼 쓰지 않기)
 * 카드 = 게임 대표 그림 + 제목 로고(2026-12-24 「개편해」 · 상업용 게임처럼)
 * 휴대폰은 카드가 화면 높이를 똑같이 나눠 스크롤 없이 한 화면(playroom.css). 게임이 6개가 되면 영역(pg-sec)을 하나 더 만들 것
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {};

JJ.views.playroom = (function () {
  const esc = (v) => JJ.esc(String(v == null ? "" : v));
  // 그림은 assets/img/play/ — id-wide(휴대폰 세로: 가로로 긴 칸) · id-tall(PC · 아이패드 · 휴대폰 가로: 세로 포스터) · id-logo(제목 글자)
  const GAMES = [
    { id: "farm", href: "#/farm", name: "조안이네 농장",
      line: "작물 친구들을 깨우고 이웃을 도우며 둘이 함께 가꾸는 농장", tags: ["2명", "각자 휴대폰"] },
    { id: "capital", href: "#/play", name: "캐피탈 딜",
      line: "도시 카드를 모아 세 도시를 먼저 완성하는 실시간 카드 대전", tags: ["1~2명", "실시간 대전"] },
    { id: "jewel", href: "#/jewel", name: "주얼 컬렉터",
      line: "보석을 모아 카드를 사고, 모은 카드로 더 큰 보물을 사는 카드 게임", tags: ["1~4명", "한 기기도 가능"] },
    { id: "marble", href: "assets/marble/index.html", name: "CREW MARBLE",
      line: "세계 40칸을 돌며 도시를 사고 랜드마크를 세우는 보드게임", tags: ["2~4명", "각자 휴대폰"] },
    { id: "elevator", href: "assets/elevator/index.html", name: "심야 승강기",
      line: "사람만 태우고 1층까지 내려가는 공포 게임. 놀라는 장면이 있어요", tags: ["1~2명", "19세 이상"] },
  ];
  const V = "?v=20261231a";
  const play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6v12.8a.8.8 0 0 0 1.2.7l10.4-6.4a.8.8 0 0 0 0-1.4L9.2 4.9a.8.8 0 0 0-1.2.7z"/></svg>';

  function card(g) {
    const img = (k) => `assets/img/play/${g.id}-${k}.webp${V}`;
    return `<a class="pr-card pr-card--${esc(g.id)}" href="${esc(g.href)}" data-game="${esc(g.id)}">
      <picture class="pr-card__pic"><source media="(max-width: 640px) and (orientation: portrait)" srcset="${img("wide")}"><img src="${img("tall")}" alt="" decoding="async"></picture>
      <span class="pr-card__body">
        <img class="pr-card__logo" src="${img("logo")}" alt="${esc(g.name)}" decoding="async">
        <span class="pr-card__line">${esc(g.line)}</span>
        <span class="pr-card__tags">${g.tags.map(esc).join(" · ")}</span>
      </span>
      <span class="pr-card__go">${play}<span>플레이</span></span></a>`;
  }

  return {
    title: "놀이 공간",
    nav: "playroom",
    render() {
      return `<section class="pr container pg-sec" data-pg-sec="playroom">
        <header class="pr-head"><p class="pr-head__k">PLAY</p><h1 class="pr-head__t">놀이 공간</h1></header>
        <div class="pr-list">${GAMES.map(card).join("")}</div></section>`;
    },
  };
})();
