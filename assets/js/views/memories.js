/**
 * 우리의 추억 — 사진 중심 카드 목록 (기본: 최신순)
 * 필터·정렬 상태는 URL(?album=travel&order=asc)에 담겨 새로고침·공유에도 유지됩니다.
 */
JJ.views.memories = {
  title: "우리의 추억",
  nav: "memories",
  render(params) {
    const { esc, ui, store } = JJ;
    const q = params.query || {};
    const albumId = store.album(q.album) ? q.album : "";
    const order = q.order === "asc" ? "asc" : "desc";
    const list = store.memories({ album: albumId, order });
    const all = store.memories();

    const qs = (a, o) => {
      const p = new URLSearchParams();
      if (a) p.set("album", a);
      if (o === "asc") p.set("order", "asc");
      const s = p.toString();
      return "#/memories" + (s ? "?" + s : "");
    };

    const chips = [{ id: "", name: "전체", count: all.length }]
      .concat(store.albums().map((a) => ({ id: a.id, name: a.name, count: a.memoryCount })))
      .map((c) => `<a class="chip${c.id === albumId ? " is-active" : ""}" href="${qs(c.id, order)}" ${c.id === albumId ? 'aria-current="true"' : ""}>${esc(c.name)} <span class="chip__count">${c.count}</span></a>`)
      .join("");

    return `
      ${ui.pageHead({
        overline: "Memories",
        title: "함께한 순간",
        desc: "잊고 싶지 않은 순간들을 기록해요.",
        ornament: "flower",
        // 헤더의 기록하기 버튼 대신, 추억 추가는 이 화면에서
        aside: `<a class="btn btn--primary" href="#/new">${JJ.icon("plus")} 추억 기록하기</a>`,
      })}

      <div class="container">
        <div class="toolbar">
          <nav class="chip-group" aria-label="앨범으로 거르기">${chips}</nav>
          <div class="toolbar__right">
            <span class="toolbar__count">${list.length}개의 기록</span>
            <div class="segmented" role="group" aria-label="정렬">
              <a class="segmented__item${order === "desc" ? " is-active" : ""}" href="${qs(albumId, "desc")}">최신순</a>
              <a class="segmented__item${order === "asc" ? " is-active" : ""}" href="${qs(albumId, "asc")}">오래된순</a>
            </div>
          </div>
        </div>

        ${list.length
          ? `<div class="card-grid">${list.map((m) => ui.memoryCard(m, { ratio: "land" })).join("")}</div>`
          : ui.empty("아직 기록이 없어요", "이 앨범의 첫 번째 추억을 남겨 보세요.", { href: "#/new", label: "기록하기" })}
      </div>
    `;
  },
};
