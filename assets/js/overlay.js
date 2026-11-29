/**
 * 모달 · 팝업 · 드롭다운 공통 (2026-11-29)
 * ---------------------------------------------------------
 * 닫기 규칙 (사이트 전체, 화면마다 따로 만들지 않음)
 *   - 모든 모달 <dialog>: 바깥(딤)에서 누르고 바깥에서 떼면 닫힘 · Esc(브라우저 기본) · 안쪽 클릭은 닫히지 않음
 *     바깥 클릭도 Esc 처럼 「cancel」 이벤트를 먼저 보내므로, 닫기를 막거나 되묻는 창은 cancel 에서 preventDefault
 *     직접 처리하는 창(일정 · 이동경로 모달 .sm — 작성 중이면 되묻기)은 제외
 *   - 겹쳐 뜨는 작은 메뉴(details.pk-menu) · 검색 추천(.geo-search): 다른 곳 클릭 · Esc 로 닫힘
 * JJ.overlay.dialog(클래스, 제목 id, HTML)  body 에 여는 모달. [data-close] 버튼이 닫음, 다른 화면으로 가면 닫힘
 * JJ.overlay.menu(버튼, { items, onPick })  버튼 바로 아래 선택 메뉴. items = [{ value, html, cls, on }]
 * JJ.overlay.isOpen()                       선택 메뉴가 열려 있는지
 */
window.JJ = window.JJ || {};

JJ.overlay = (function () {
  /* ---------- 모달 바깥 클릭 ---------- */
  let pressed = null;
  const outside = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  document.addEventListener("pointerdown", (e) => {
    const d = e.target instanceof HTMLDialogElement ? e.target : null;
    pressed = d && e.button === 0 && d.matches(":modal:not(.sm)") && outside(d, e) ? d : null;
  });
  document.addEventListener("pointercancel", () => { pressed = null; });
  document.addEventListener("click", (e) => {
    const d = pressed;
    pressed = null;
    if (!d || e.target !== d || !d.open || !outside(d, e)) return;
    if (d.dispatchEvent(new Event("cancel", { cancelable: true }))) d.close();
  });

  /* ---------- 겹쳐 뜨는 작은 메뉴 · 추천 목록 ---------- */
  const shutLoose = (except) => {
    document.querySelectorAll("details.pk-menu[open]").forEach((d) => { if (!d.contains(except)) d.open = false; });
    document.querySelectorAll(".geo-search > ul:not([hidden])").forEach((u) => { if (!u.parentElement.contains(except)) u.hidden = true; });
  };
  document.addEventListener("click", (e) => shutLoose(e.target));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") shutLoose(null); });

  /* ---------- 모달 ---------- */
  let modal = null;
  function dialog(cls, labelId, html) {
    if (modal) modal.close();
    const dlg = (modal = document.createElement("dialog"));
    const back = document.activeElement;
    dlg.className = cls;
    dlg.setAttribute("aria-labelledby", labelId);
    dlg.innerHTML = html;
    document.body.append(dlg); // 화면(root) 밖이라 동기화로 다시 그려도 닫히지 않음
    const leave = () => dlg.close();
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      window.removeEventListener("hashchange", leave);
      setTimeout(() => dlg.remove(), JJ.motion.ms("popup")); // 흐려지는 동안만 남겨 둠
      if (modal === dlg) modal = null;
      if (back && back.isConnected) back.focus({ preventScroll: true });
    };
    window.addEventListener("hashchange", leave);
    dlg.addEventListener("close", end);
    dlg.close = () => { if (dlg.open) HTMLDialogElement.prototype.close.call(dlg); end(); }; // close 이벤트는 늦게 오므로 바로 정리
    dlg.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) dlg.close(); });
    dlg.showModal();
    return dlg;
  }

  /* ---------- 선택 메뉴 (사용자 지정 드롭다운) ---------- */
  let open = null;
  function closeMenu(focus) {
    if (!open) return;
    const { box, btn, off } = open;
    open = null;
    off();
    btn.setAttribute("aria-expanded", "false");
    if (focus && btn.isConnected) btn.focus({ preventScroll: true });
    const ms = JJ.motion.ms("exit");
    if (!ms) { box.remove(); return; }
    box.style.pointerEvents = "none";
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: "forwards" });
    setTimeout(() => box.remove(), ms);
  }
  function menu(btn, o) {
    const again = open && open.btn === btn;
    closeMenu();
    if (again) { btn.focus({ preventScroll: true }); return; } // 같은 버튼을 다시 누르면 닫기
    const box = document.createElement("div");
    box.className = "dd";
    box.setAttribute("role", "listbox");
    box.setAttribute("aria-label", btn.getAttribute("aria-label") || "");
    box.innerHTML = o.items.map((x, i) => `<button type="button" class="dd__item ${x.cls || ""}" role="option" tabindex="-1" data-i="${i}" aria-selected="${!!x.on}">${x.html}</button>`).join("");
    (btn.closest("dialog") || document.body).append(box);
    const items = [...box.children];
    const place = () => {
      if (!btn.isConnected) return closeMenu();
      const r = btn.getBoundingClientRect();
      box.style.minWidth = `${r.width}px`;
      const w = box.offsetWidth, h = box.offsetHeight;
      box.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8))}px`;
      box.style.top = `${r.bottom + 4 + h > window.innerHeight - 8 && r.top - 4 - h > 8 ? r.top - 4 - h : r.bottom + 4}px`;
    };
    const down = (e) => { if (!box.contains(e.target) && !btn.contains(e.target)) closeMenu(); };
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(true); return; }
      if (e.key === "Tab") { closeMenu(true); return; }
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      e.stopPropagation();
      const i = items.indexOf(document.activeElement);
      items[e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + step + items.length) % items.length].focus();
    };
    const leave = () => closeMenu();
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]");
      if (!b) return;
      closeMenu(true);
      o.onPick(o.items[b.dataset.i].value);
    });
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    window.addEventListener("hashchange", leave);
    document.addEventListener("jj:route", place); // 화면을 다시 그려 버튼이 없어지면 닫힘
    open = { box, btn, off: () => {
      document.removeEventListener("pointerdown", down, true); document.removeEventListener("keydown", key, true);
      window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); window.removeEventListener("hashchange", leave);
      document.removeEventListener("jj:route", place);
    } };
    btn.setAttribute("aria-expanded", "true");
    place();
    const ms = JJ.motion.ms("exit");
    if (ms) box.animate([{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: ms, easing: "ease-out" });
    (items.find((x) => x.getAttribute("aria-selected") === "true") || items[0]).focus({ preventScroll: true });
  }

  return { dialog, menu, closeMenu, isOpen: () => !!open };
})();
