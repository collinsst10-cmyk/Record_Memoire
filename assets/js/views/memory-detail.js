/**
 * 추억 상세 — 대표 사진, 제목·날짜·장소, 이야기, 사진 모음, 이전/다음 기록
 * 클라우드 모드에서는 드라이브 사진을 원본 크기로 보여주고, 기록을 삭제할 수 있습니다.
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
    const albumName = store.albumName(m.album);
    const drivePhotos = (m.photos || []).length > 0 && typeof m.photos[0] === "object";

    // 사진 모음: 드라이브 사진은 대표 사진을 뺀 나머지 전부(원래 비율), 예시 데이터는 톤 6장까지
    let gallery = "";
    let galleryNote = "";
    if (drivePhotos) {
      gallery = m.photos.slice(1).map((_, i) =>
        ui.photo(m, { index: i + 1, size: "full", ratio: "natural", alt: `${m.title} ${i + 2}번째 사진` })
      ).join("");
      galleryNote = `사진 ${m.photos.length}장`;
    } else {
      const n = Math.min(m.photoCount || 0, 6);
      const ratios = ["land", "tall", "square", "tall", "land", "square"];
      gallery = Array.from({ length: n }, (_, i) =>
        ui.photo(m, { index: i + 1, ratio: ratios[i % ratios.length], alt: `${m.title} ${i + 1}번째` })
      ).join("");
      galleryNote = n ? `총 ${m.photoCount}장 중 ${n}장` : "";
    }

    const hasCover = drivePhotos || !JJ.cloud.enabled;

    return `
      <article class="detail">
        <header class="detail__head container container--narrow">
          <div class="detail__bar">
            <a class="btn btn--ghost btn--sm detail__back" href="#/memories">${icon("back")} 우리의 추억</a>
            ${JJ.cloud.enabled ? `<button class="btn btn--ghost btn--sm detail__delete" type="button" data-delete>삭제</button>` : ""}
          </div>
          <a class="tag" href="#/albums/${esc(m.album)}">${esc(albumName)}</a>
          <h1 class="detail__title">${esc(m.title)}</h1>
          <div class="detail__meta">
            <span>${icon("calendar")}<time datetime="${m.date}">${date.long(m.date)} ${date.weekday(m.date)}</time></span>
            ${m.place ? `<span>${icon("pin")}${esc(m.place)}</span>` : ""}
          </div>
        </header>

        ${hasCover ? `<div class="detail__cover container">${ui.photo(m, { ratio: "wide", size: "full" })}</div>` : ""}

        <div class="detail__story container container--narrow">
          ${(m.story && m.story.length ? m.story : [m.excerpt || ""]).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")}
        </div>

        ${gallery ? `
        <section class="section--tight container" aria-labelledby="gallery-title">
          <div class="section-head">
            <h2 class="section-head__title" id="gallery-title"><span class="overline">Photos</span>이날의 사진</h2>
            <span class="muted" style="font-size:var(--fs-sm)">${galleryNote}</span>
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

  // 삭제: 실수 방지를 위해 두 번 눌러야 지워짐 (사진은 드라이브 휴지통으로 이동)
  mount(root, params) {
    const btn = root.querySelector("[data-delete]");
    if (!btn) return;
    let armedUntil = 0;
    btn.addEventListener("click", async () => {
      if (Date.now() > armedUntil) {
        armedUntil = Date.now() + 4000;
        btn.textContent = "한 번 더 누르면 삭제";
        btn.classList.add("is-armed");
        setTimeout(() => { if (Date.now() > armedUntil) { btn.textContent = "삭제"; btn.classList.remove("is-armed"); } }, 4100);
        return;
      }
      btn.disabled = true;
      btn.textContent = "삭제하는 중…";
      try {
        await JJ.cloud.deleteMemory(params.id);
        JJ.toast("기록을 삭제했어요. 사진은 드라이브 휴지통에서 30일 동안 복구할 수 있어요.");
        JJ.router.go("/memories");
      } catch (e) {
        btn.disabled = false;
        btn.textContent = "삭제";
        btn.classList.remove("is-armed");
        JJ.toast(e.message);
      }
    });
  },
};
