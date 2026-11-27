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

  // 헤더와 같은 스캘럽 모노그램 (로그인 화면 등에서 재사용)
  function monogram() {
    return `<svg class="monogram" viewBox="0 0 80 80" aria-hidden="true">
      <circle class="monogram__edge" cx="40" cy="40" r="32" pathLength="20"/>
      <circle class="monogram__bump" cx="40" cy="40" r="32" pathLength="20"/>
      <circle class="monogram__fill" cx="40" cy="40" r="32"/>
      <circle class="monogram__ring" cx="40" cy="40" r="25.5"/>
      <text class="monogram__text" x="40" y="40" dy="0.36em" text-anchor="middle">J<tspan class="monogram__bar" dx="3">|</tspan><tspan dx="3">J</tspan></text>
    </svg>`;
  }

  return { apply, draw, monogram };
})();
