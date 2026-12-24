/**
 * 휴대폰 하단 메뉴 · 전체 메뉴 시트. 모양은 nav-menu.css
 *  1) 탭바: 일정 · 기록 | 메인 버튼 | PLAY · 여행 (사용자 지정 2026-12-24). 네이비 알약(.tabbar__glider) 하나가 누른 칸으로 미끄러짐 —
 *     누르는 순간 움직이고, 화면이 바뀐 뒤 실제 메뉴에 맞춤. 기록 · 여행(data-pop)은 이동 대신 위로 작은 고르기를 엶
 *  2) 전체 메뉴 시트(사용자 요청 2026-12-05, 새 모양 2026-12-24): 메뉴를 고르거나 · 닫기 · 바깥(어두운 부분) · Esc · 화면 이동 ·
 *     머리를 잡고 아래로 끌면 닫음. 「바로 쓰기」는 그 메뉴로 가서 등록 창까지 엶(QUICK)
 *     아이패드(html[data-ipad])는 탭바가 없으므로 머리 줄의 「전체」 단추로도 엶 (2026-12-14) — 여는 단추가 여럿
 */
(function () {
  /* ---------- 탭바 ---------- */
  const bar = document.querySelector("nav.tabbar");
  const tabs = bar ? Array.from(bar.querySelectorAll(".tabbar__item")) : [];
  let at = -2;
  bar && bar.querySelectorAll(".icon :is(path, rect, circle)").forEach((p) => p.setAttribute("pathLength", "1")); // 선 그리기 효과용
  function glide(i, draw) {
    if (!bar || i === at) return;
    const first = at < 0;
    at = i;
    if (i < 0) bar.removeAttribute("data-on");
    else {
      const g = bar.querySelector(".tabbar__glider");
      if (first) g.style.transition = "none";   // 처음 켤 때 · 표시가 없던 화면에서는 그 자리에서 바로
      bar.style.setProperty("--tab", i > 1 ? i + 1 : i);   // 가운데 메인 버튼 자리는 건너뜀
      bar.setAttribute("data-on", "");
      if (first) { g.getBoundingClientRect(); g.style.transition = ""; }
    }
    tabs.forEach((t, k) => { t.classList.toggle("is-tab", k === i); t.classList.toggle("is-draw", k === i && !!draw); });
  }
  const real = () => tabs.findIndex((t) => t.classList.contains("is-active"));
  tabs.forEach((t, i) => t.addEventListener("click", (e) => { if (t.dataset.pop) return pop(t.dataset.pop === popped ? "" : t.dataset.pop);
    pop("");
    if (e.defaultPrevented) return;
    const h = JJ.router && JJ.router.hold;   // 작성 중이면 옮길지 물어보므로 아직 움직이지 않음
    if (!h || !(h.saving() || h.dirty())) glide(i, true);
  }));

  // 기록 · 여행 고르기: 고르거나 · 바깥 · Esc · 같은 칸을 다시 누르면 닫힘
  let popped = "";
  function pop(k) {
    if (!bar || k === popped) return;
    popped = k;
    bar.classList.toggle("is-pop", !!k);
    bar.querySelectorAll("[data-pop-of]").forEach((el) => { el.hidden = el.dataset.popOf !== k; });
    glide(k ? tabs.findIndex((t) => t.dataset.pop === k) : real(), !!k);   // 연 칸에 알약, 닫으면 지금 메뉴로
    tabs.forEach((t) => { if (t.dataset.pop) t.setAttribute("aria-expanded", String(t.dataset.pop === k)); });
  }
  bar && bar.addEventListener("click", (e) => { if (e.target.closest(".tabbar__scrim, .tabbar__pop a, .tabbar__main")) pop(""); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !popped) return;
    const t = tabs.find((x) => x.dataset.pop === popped);
    pop(""); t.focus();
  });
  document.addEventListener("jj:route", () => { pop(""); glide(real(), true); });
  glide(real());   // 첫 화면은 이 파일보다 먼저 그려져 있을 수 있음 (알림이 이미 지나감)

  /* ---------- 전체 메뉴 시트 ---------- */
  const sheet = document.getElementById("menu-sheet");
  const openers = Array.from(document.querySelectorAll("[data-menu-open]"));
  if (!sheet || !openers.length || typeof sheet.showModal !== "function") return;
  sheet.querySelectorAll(".menu-sheet__quick > *, .menu-sheet__card, .menu-sheet__item").forEach((el, n) => el.style.setProperty("--n", n));

  const close = () => { if (sheet.open) sheet.close(); };
  openers.forEach((opener) => opener.addEventListener("click", () => {
    if (sheet.open) return close();
    sheet.style.removeProperty("--drag");
    sheet.showModal();
    sheet.scrollTop = 0;
    sheet.focus(); // 첫 단추(닫기)에 초점 테두리가 생기지 않게 시트 자체에 초점
    opener.setAttribute("aria-expanded", "true");
  }));
  sheet.addEventListener("close", () => { openers.forEach((o) => o.setAttribute("aria-expanded", "false")); });
  sheet.addEventListener("click", (e) => {
    const q = e.target.closest("[data-quick]");
    if (q) { close(); quick(q.dataset.quick); return; }
    if (e.target === sheet || e.target.closest("[data-menu-close]") || e.target.closest("a[href]")) close();
  });
  document.addEventListener("jj:route", close);
  // PC 크기로 넓어지면 닫음 (시트는 모바일 전용)
  window.matchMedia("(min-width: 881px)").addEventListener("change", (m) => { if (m.matches && !document.documentElement.hasAttribute("data-ipad")) close(); });

  // 바로 쓰기: 화면으로 간 다음 그 화면의 등록 단추를 누름 (단추가 없으면 화면만 보여 줌)
  const QUICK = {
    schedule: ["/schedule", ".sd-add"],
    diary: ["/diary", "[data-write]"],
    photo: ["/story", ""],
    memory: ["/new", ""],
  };
  function quick(k) {
    const [path, btn] = QUICK[k] || [];
    if (!path) return;
    if (btn) document.addEventListener("jj:route", (e) => {
      if (e.detail.path !== path) return;   // 작성 중이라 이동을 멈췄다가 다른 곳으로 간 경우
      setTimeout(() => { const b = document.querySelector(`#main ${btn}`); if (b && !document.querySelector("dialog[open]")) b.click(); }, 60);
    }, { once: true });
    JJ.router.go(path);
  }

  // 머리(손잡이)를 잡고 아래로 끌어 닫기
  const head = sheet.querySelector(".menu-sheet__head");
  let from = null;
  const end = (e) => {
    if (!from) return;
    const dy = e.clientY - from.y, fast = dy / Math.max(1, e.timeStamp - from.t);
    from = null;
    sheet.classList.remove("is-drag");
    if (e.type === "pointerup" && (dy > 90 || (dy > 24 && fast > 0.5))) close(); else sheet.style.removeProperty("--drag");
  };
  head.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest("button")) return;
    from = { y: e.clientY, t: e.timeStamp };
    head.setPointerCapture(e.pointerId);
    sheet.classList.add("is-drag");
  });
  head.addEventListener("pointermove", (e) => { if (from) sheet.style.setProperty("--drag", `${Math.max(0, e.clientY - from.y)}px`); });
  head.addEventListener("pointerup", end);
  head.addEventListener("pointercancel", end);
})();
