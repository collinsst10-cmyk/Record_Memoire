/**
 * 스캘럽(물결 레이스) 테두리 그리기
 * ---------------------------------------------------------
 * <div data-scallop="9"> 처럼 표시한 요소 뒤에, 실제 크기에 맞춘 SVG 를 그립니다.
 *   - 둥근 사각형 둘레를 따라 동그란 점(stroke-dasharray 0 1 + 둥근 끝)을 고르게 찍어 물결 가장자리를 만들고
 *   - 한 겹 더 큰 네이비 점을 아래에 깔아 가는 테두리선이 보이게 합니다.
 * 크기가 바뀌면(화면 회전 · 글꼴 로딩 · 창 크기) 다시 그립니다.
 * 색: CSS 변수 --scallop-fill(안쪽) / --scallop-line(테두리)
 */
window.JJ = window.JJ || {};

JJ.decor = (function () {
  const NS = "http://www.w3.org/2000/svg";
  const ro = "ResizeObserver" in window ? new ResizeObserver((entries) => entries.forEach((e) => draw(e.target))) : null;

  function draw(el) {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    const r = Number(el.dataset.scallop) || 9;           // 물결 하나의 반지름(px)
    const inset = r + 1.5;
    const rw = Math.max(1, w - inset * 2);
    const rh = Math.max(1, h - inset * 2);
    const rx = Math.min(r * 2, rw / 2, rh / 2);
    const perimeter = 2 * (rw + rh) - (8 - 2 * Math.PI) * rx;
    const n = Math.max(8, Math.round(perimeter / (r * 1.85))); // 물결 개수: 서로 살짝 겹치게

    let svg = el.querySelector(":scope > .scallop-bg");
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "scallop-bg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      el.prepend(svg);
    }
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    const rect = (cls, sw) =>
      `<rect class="${cls}" x="${inset}" y="${inset}" width="${rw}" height="${rh}" rx="${rx}" pathLength="${n}" stroke-width="${sw}"/>`;
    svg.innerHTML =
      rect("scallop-bg__edge", r * 2 + 2.4) +  // 네이비 테두리 점
      rect("scallop-bg__bump", r * 2) +        // 크림 물결 점
      rect("scallop-bg__fill", 0);             // 안쪽 채움 (점의 안쪽 절반을 덮음)
  }

  function apply(root) {
    (root || document).querySelectorAll("[data-scallop]").forEach((el) => {
      draw(el);
      if (ro && !el.__scallopObserved) { ro.observe(el); el.__scallopObserved = true; }
    });
  }

  // 헤더 로고와 같은 두 하트 선 그림 (로그인 화면 등에서 재사용)
  function heartsMark() {
    return `<svg class="logo__mark" viewBox="0 0 40 30" aria-hidden="true">
      <path d="M14 26S3.5 19.6 2.2 12.8C1.3 8.3 4.2 4.5 8.4 4.5c2.6 0 4.4 1.4 5.6 3.4 1.2-2 3-3.4 5.6-3.4 4.2 0 7.1 3.8 6.2 8.3C24.5 19.6 14 26 14 26Z"/>
      <path d="M26 28s-10.5-6.4-11.8-13.2c-.9-4.5 2-8.3 6.2-8.3 2.6 0 4.4 1.4 5.6 3.4 1.2-2 3-3.4 5.6-3.4 4.2 0 7.1 3.8 6.2 8.3C36.5 21.6 26 28 26 28Z"/>
    </svg>`;
  }

  return { apply, draw, heartsMark };
})();
