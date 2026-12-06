/* 관리자에서 확인하는 조안코안 도안 상세 시안 */
(() => {
  const tabs = ["정리본", "메모", "완성 작품"];
  const pages = ["리본 중심", "리본 고리", "리본 본체", "리본 꼬리", "형태 잡기", "가운데 감기", "고리 연결", "마무리"];
  const rows = ["││││││││││││", "─││││││││││─", "││○╲││││╱○││", "││││╲││╱││││"];

  function render() {
    const chart = Array.from({ length: 14 }, (_, i) =>
      `<tr data-row="${14 - i}"><th scope="row">${14 - i}</th>${Array.from(rows[i % rows.length], (symbol) => `<td>${symbol}</td>`).join("")}</tr>`
    ).join("");
    return `<div class="calm-card akp" data-knit-preview>
      <div class="akp-heading">
        <div><h2 id="admin-section-title">조안코안 미리보기</h2><p>예시 도안으로 보는 아이패드 레이아웃 시안이에요.</p></div>
        <div class="seg akp-directions" role="group" aria-label="화면 방향">
          <button type="button" data-direction="portrait" aria-pressed="true">세로</button>
          <button type="button" data-direction="landscape" aria-pressed="false">가로</button>
        </div>
      </div>
      <div class="akp-device" data-device data-orientation="portrait">
        <header class="akp-device-head">
          <button type="button" data-panel="pages" aria-expanded="false" aria-controls="akp-pages">‹ 쪽 목록</button>
          <h3>리본 키링</h3>
          <button type="button" data-panel="notes" aria-expanded="false" aria-controls="akp-notes">정리본</button>
        </header>
        <div class="akp-reader">
          <div class="akp-paper" data-paper>
            <img src="assets/img/knit/bloom/bow.webp" alt="" width="120" height="120">
            <h4 data-page-title>리본 본체</h4>
            <table class="akp-chart" aria-label="예시 뜨개 도안">${chart}</table>
          </div>
          <section id="akp-notes" class="akp-panel" aria-label="도안 정리본" hidden>
            <div class="akp-notes-tabs" role="group" aria-label="도안 부가 정보">${tabs.map((tab, i) =>
              `<button type="button" data-note="${i}" aria-pressed="${i === 0}">${tab}</button>`).join("")}</div>
            <div class="akp-notes-body" data-note-body></div>
          </section>
          <section id="akp-pages" class="akp-panel akp-page-list" aria-label="쪽 목록" hidden>
            ${pages.map((name, i) => `<button type="button" data-go="${i + 1}"><span>${i + 1}쪽</span> ${name}</button>`).join("")}
          </section>
        </div>
        <footer class="akp-controls">
          <div role="group" aria-label="쪽 이동">
            <button type="button" data-turn="-1" aria-label="이전 쪽">←</button>
            <button type="button" data-panel="pages" aria-expanded="false" aria-controls="akp-pages" data-page>3 / 8</button>
            <button type="button" data-turn="1" aria-label="다음 쪽">→</button>
          </div>
          <div role="group" aria-label="단수 카운터">
            <button type="button" data-step="-1" aria-label="한 단 빼기">−</button>
            <output data-row-number aria-live="polite">12단</output>
            <button class="akp-add" type="button" data-step="1">+1단</button>
          </div>
        </footer>
      </div>
    </div>`;
  }

  function mount(root) {
    const preview = root.querySelector("[data-knit-preview]");
    const find = (selector) => preview.querySelector(selector);
    const device = find("[data-device]");
    const paper = find("[data-paper]");
    let page = 3, row = 12, panel = "", note = 0;

    function update() {
      find("[data-page-title]").textContent = pages[page - 1];
      find("[data-page]").textContent = `${page} / ${pages.length}`;
      find('[data-turn="-1"]').disabled = page === 1;
      find('[data-turn="1"]').disabled = page === pages.length;
      find("[data-row-number]").textContent = `${row}단`;
      find('[data-step="-1"]').disabled = row === 0;
      find('[data-step="1"]').disabled = row === 14;
      preview.querySelectorAll("[data-row]").forEach((line) => line.classList.toggle("is-following", Number(line.dataset.row) === row));
      preview.querySelectorAll("[data-panel]").forEach((button) => button.setAttribute("aria-expanded", String(button.dataset.panel === panel)));
      preview.querySelectorAll("[data-go]").forEach((button) => button.setAttribute("aria-current", Number(button.dataset.go) === page ? "page" : "false"));
      find("#akp-pages").hidden = panel !== "pages";
      find("#akp-notes").hidden = panel !== "notes";
      device.dataset.panel = panel;
      preview.querySelectorAll("[data-note]").forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.note) === note)));
      const nextRows = [row, row + 1, row + 2].filter((n) => n > 0 && n <= 14);
      find("[data-note-body]").innerHTML = [
        `<h4>${pages[page - 1]}</h4><ul>${nextRows.map((n) => `<li${n === row ? ' class="is-following"' : ""}>${n}단</li>`).join("")}</ul>`,
        "<p>아직 작성한 메모가 없어요.</p>",
        "<p>연결된 완성 작품이 없어요.</p>"
      ][note];
    }

    function onClick(event) {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      const action = button.dataset;
      if (action.direction) {
        device.dataset.orientation = action.direction;
        preview.querySelectorAll("[data-direction]").forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
      } else if (action.panel) {
        panel = panel === action.panel ? "" : action.panel;
      } else if (action.note !== undefined) {
        note = Number(action.note);
      } else if (action.step) {
        row += Number(action.step);
      } else if (action.turn || action.go) {
        page = action.go ? Number(action.go) : page + Number(action.turn);
        paper.scrollTop = 0;
        if (action.go) {
          panel = "";
          find("[data-page]").focus();
        }
      }
      update();
    }

    preview.addEventListener("click", onClick);
    update();
    return () => preview.removeEventListener("click", onClick);
  }

  JJ.adminKnitPreview = { render, mount };
})();
