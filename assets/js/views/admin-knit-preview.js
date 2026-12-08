/* 현재 배포된 사이트를 아이패드용 기기 레이아웃으로 열기 */
(() => {
  const width = 820;
  const height = 1180;

  function render() {
    if (window.self !== window.top) {
      return `<div class="calm-card akp"><h2 id="admin-section-title">조안코안 미리보기</h2>
        <a href="#/knit">조안코안으로 돌아가기</a></div>`;
    }
    const url = new URL(location.href);
    url.searchParams.set("device-preview", "ipad");
    url.searchParams.set("preview-version", JJ.config.version);
    url.hash = "knit--patterns";
    return `<div class="calm-card akp" data-knit-preview>
      <div class="akp-heading">
        <div><h2 id="admin-section-title">조안코안 미리보기</h2>
          <p>실제 사이트를 아이패드용 레이아웃으로 열어요.</p></div>
        <div class="seg akp-directions" role="group" aria-label="아이패드 화면 방향">
          <button type="button" value="portrait" aria-pressed="true">세로</button>
          <button type="button" value="landscape" aria-pressed="false">가로</button>
        </div>
      </div>
      <output class="akp-size" aria-live="polite">${width} × ${height}</output>
      <div class="akp-stage">
        <div class="akp-viewport">
          <iframe title="아이패드용 조안코안 홈페이지" width="${width}" height="${height}" src="${JJ.esc(url.href)}" allowfullscreen></iframe>
        </div>
      </div>
    </div>`;
  }

  function mount(root) {
    const preview = root.querySelector("[data-knit-preview]");
    if (!preview) return;
    const stage = preview.querySelector(".akp-stage");
    const viewport = preview.querySelector(".akp-viewport");
    const frame = preview.querySelector("iframe");
    const controls = preview.querySelector(".akp-directions");
    const size = preview.querySelector("output");
    let landscape = false;

    function fit() {
      const w = landscape ? height : width;
      const h = landscape ? width : height;
      const scale = Math.min(1, stage.clientWidth / w, window.innerHeight * .82 / h);
      viewport.style.width = `${w * scale}px`;
      viewport.style.height = `${h * scale}px`;
      frame.width = w;
      frame.height = h;
      frame.style.transform = `scale(${scale})`;
    }

    function rotate(event) {
      const selected = event.target.closest("button");
      if (!selected) return;
      landscape = selected.value === "landscape";
      for (const button of controls.querySelectorAll("button")) {
        button.setAttribute("aria-pressed", String(button === selected));
      }
      size.value = landscape ? `${height} × ${width}` : `${width} × ${height}`;
      fit();
    }

    controls.addEventListener("click", rotate);
    window.addEventListener("resize", fit);
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    fit();
    return () => {
      observer.disconnect();
      controls.removeEventListener("click", rotate);
      window.removeEventListener("resize", fit);
    };
  }

  JJ.adminKnitPreview = { render, mount };
})();
