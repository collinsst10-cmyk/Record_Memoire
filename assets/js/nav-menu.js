/**
 * 모바일 전체 메뉴 시트 (사용자 요청 2026-12-05) — 탭바의 「전체」로 열고,
 * 메뉴를 고르거나 · 닫기 · 바깥(어두운 부분) · Esc · 화면 이동 때 닫음. 모양은 nav-menu.css
 * 아이패드(html[data-ipad])는 탭바가 없으므로 머리 줄의 「전체」 단추로도 엶 (2026-12-14) — 여는 단추가 여럿
 */
(function () {
  const sheet = document.getElementById("menu-sheet");
  const openers = Array.from(document.querySelectorAll("[data-menu-open]"));
  if (!sheet || !openers.length || typeof sheet.showModal !== "function") return;

  const close = () => { if (sheet.open) sheet.close(); };
  openers.forEach((opener) => opener.addEventListener("click", () => {
    if (sheet.open) return close();
    sheet.showModal();
    sheet.focus(); // 첫 단추(닫기)에 초점 테두리가 생기지 않게 시트 자체에 초점
    opener.setAttribute("aria-expanded", "true");
  }));
  sheet.addEventListener("close", () => { openers.forEach((o) => o.setAttribute("aria-expanded", "false")); });
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet || e.target.closest("[data-menu-close]") || e.target.closest("a[href]")) close();
  });
  document.addEventListener("jj:route", close);
  // PC 크기로 넓어지면 닫음 (시트는 모바일 전용)
  window.matchMedia("(min-width: 881px)").addEventListener("change", (m) => { if (m.matches && !document.documentElement.hasAttribute("data-ipad")) close(); });
})();
