/**
 * 앨범 — 주제별 모음 (표지, 이름, 사진 개수)
 */
JJ.views.albums = {
  title: "앨범",
  nav: "albums",
  render() {
    const { ui, store } = JJ;
    const albums = store.albums();
    return `
      ${ui.pageHead({
        overline: "Albums",
        title: "앨범",
        desc: "여행, 데이트, 일상, 기념일. 비슷한 결의 기억들을 한 권씩 묶어 두었습니다.",
      })}
      <div class="container">
        <div class="album-grid">${albums.map((a) => ui.albumCard(a)).join("")}</div>
        <div class="notice" style="margin-top:var(--sp-8)">
          ${JJ.icon("info")}
          <p>새 앨범 만들기와 사진 개별 관리는 다음 단계에서 추가될 예정입니다. 지금은 기록할 때 고른 분류대로 자동으로 묶입니다.</p>
        </div>
      </div>
    `;
  },
};
