/* 실제 아이패드와 관리자 미리보기에 같은 기기 레이아웃 적용 */
window.JJ = window.JJ || {};
JJ.device = (() => {
  const ipad = /iPad/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const ipadPreview = window.self !== window.top &&
    new URLSearchParams(location.search).get("device-preview") === "ipad";
  document.documentElement.toggleAttribute("data-ipad", ipad || ipadPreview);
  // 실제 아이패드는 가로로만 씀(사용자 요청 2026-12-08 「세로형은 만들지마」) — 세로로 들면 안내만 띄움(page-deck.css 「가로로 돌려 주세요」). 관리자 미리보기는 제외
  document.documentElement.toggleAttribute("data-ipad-device", ipad && !ipadPreview);
  if (ipad && !ipadPreview) document.addEventListener("DOMContentLoaded", () => {
    const n = document.createElement("div");
    n.className = "rotate-note"; n.setAttribute("role", "alert");
    n.innerHTML = '<p class="rotate-note__t">가로로 돌려 주세요</p><p class="rotate-note__s">아이패드는 가로 화면에 맞춰져 있어요.</p>';
    document.body.appendChild(n);
  });
  return { ipad, ipadPreview };
})();
