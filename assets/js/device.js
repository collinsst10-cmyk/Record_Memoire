/* 실제 아이패드와 관리자 미리보기에 같은 기기 레이아웃 적용 */
window.JJ = window.JJ || {};
JJ.device = (() => {
  const ipad = /iPad/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const ipadPreview = window.self !== window.top &&
    new URLSearchParams(location.search).get("device-preview") === "ipad";
  document.documentElement.toggleAttribute("data-ipad", ipad || ipadPreview);
  return { ipad, ipadPreview };
})();
