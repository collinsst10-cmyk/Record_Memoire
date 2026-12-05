/**
 * 여행 계획 › 한 줄 메뉴 (PC 전용, 2026-11-30)
 * (v3.20 영역별 화면: o.deck 이면 세 줄 메뉴 대신 이 한 줄이 헤더 아래에 늘 붙어 있음 — 세 줄 메뉴는 고정하지 않는다는 규칙 그대로.
 *  PC 맛집탐방(영역 없음)만 예전처럼 스크롤을 올리면 나타남)
 * 위쪽 세 줄 메뉴(여행 종류 · 여행 선택 · 하위 메뉴)는 고정하지 않고 함께 올라간다. 지나간 뒤에는
 *   내리면 숨고 → 조금 올리면 「여행 이름 ▾ + 하위 메뉴」 한 줄만 헤더 아래에 나타난다.
 *   JJ.tripNav.html(o)            한 줄 메뉴 마크업 (honeymoon.js 의 render 가 넣음)
 *   JJ.tripNav.attach(root, o)    그린 뒤 연결. o.key 가 바뀌면(다른 메뉴 · 여행) 본문의 처음으로 맞춤. o.ext: 나타남을 화면이 직접 정함(맛집탐방)
 *   JJ.tripNav.set(on) / on() / H / edge()   보임 정하기 · 보이는지 · 높이(px) · 고정된 메뉴의 아래끝(px)
 * 본문 높이를 바꾸지 않는다(fixed). 다른 고정 요소는 CSS 변수 --trip-slim(0px | 48px)을 쓴다.
 */
window.JJ = window.JJ || {};

JJ.tripNav = (function () {
  const H = 48, UP = 28, DOWN = 20; // 이만큼 이어서 움직여야 바뀜 (작은 흔들림 무시)
  const wide = window.matchMedia("(min-width: 881px)"), doc = document.documentElement;
  let shown = false, bar = null, nav = null, ext = false, key = null, lastY = 0, acc = 0, hold = 0;

  const headH = () => { const h = document.querySelector(".site-header"); return h ? h.offsetHeight : 0; };
  const past = () => nav.getBoundingClientRect().bottom <= headH() + H + 1; // 세 줄 메뉴가 다 지나갔는지
  const live = () => !!(bar && bar.isConnected && wide.matches);
  // 영역별 화면(page-deck.js, v3.20): PC 는 세 줄 메뉴가 위에 붙어 있어 한 줄 메뉴가 필요 없고, 휴대폰은 한 줄 메뉴가 늘 붙어 있음(CSS)
  let deckMode = false; // attach 의 o.deck — 영역별 화면이면 한 줄 메뉴가 늘 위에 붙어 있음(스크롤 반응 없음)
  const deck = () => deckMode;
  const btn = () => bar && bar.querySelector("[data-trip-menu]");
  const isOpen = () => { const b = btn(); return !!b && b.getAttribute("aria-expanded") === "true"; };
  function toggle(open, focus) {
    const b = btn();
    if (!b || open === isOpen()) return;
    b.setAttribute("aria-expanded", String(open));
    bar.querySelector(".hm-slim__pop").hidden = !open;
    if (!open && focus) b.focus({ preventScroll: true });
  }

  function set(on) {
    on = !!on && live() && !deck() && past();
    shown = on;
    if (!bar) return;
    bar.classList.toggle("is-on", on);
    bar.inert = !on && wide.matches && !deckMode; // 영역별 화면 · 휴대폰에서는 위 메뉴로 늘 보임
    doc.style.setProperty("--trip-slim", on ? `${H}px` : "0px");
    if (!on) toggle(false);
  }
  const busy = () => isOpen() || !!bar.querySelector(":focus-visible");

  function onScroll() {
    if (!live()) return;
    const y = Math.max(0, window.scrollY), dy = y - lastY;
    lastY = y;
    if (ext || deck()) return;
    if (!past()) { acc = 0; if (shown) set(false); return; } // 맨 위: 원래 메뉴가 보임
    if (performance.now() < hold || document.querySelector(".is-sorting")) { acc = 0; return; } // 코드가 옮긴 스크롤 · 끌어 옮기는 중
    if (dy * acc < 0) acc = 0;
    acc += dy;
    if (!shown && acc <= -UP) { set(true); acc = 0; }
    else if (shown && acc >= DOWN && !busy()) { set(false); acc = 0; }
  }

  /* o: { kind, name, period, info, menu: [[href, 이름, 현재?]], groups: [{ label, href, on, trips: [{ href, name, period, on }] }] } — 글자는 이스케이프된 값 */
  function html(o) {
    const cur = (on, v) => (on ? ` aria-current="${v}"` : "");
    const trip = (t) => `<a class="hm-slim__item${t.on ? " is-active" : ""}" href="${t.href}"${cur(t.on, "true")}><strong>${t.name}</strong><span>${t.period}</span></a>`;
    return `<div class="hm-slim${shown ? " is-on" : ""}${o.deck ? " hm-slim--deck" : ""}"${shown || !wide.matches || o.deck ? "" : " inert"} data-fixed data-pg-tabs>
      <div class="hm-slim__in">
        <div class="hm-slim__trip">
          <button class="hm-slim__btn" type="button" data-trip-menu aria-expanded="false" aria-controls="hm-slim-pop" aria-label="여행 바꾸기, 지금 ${o.name}"><strong>${o.name}</strong><span>${o.period}</span><i aria-hidden="true"></i></button>
          <div class="hm-slim__pop" id="hm-slim-pop" hidden>
            ${o.groups.map((g) => `<div class="hm-slim__grp"><a class="hm-slim__kind" href="${g.href}"${cur(g.on, "true")}>${g.label}</a>${g.trips.map(trip).join("")}</div>`).join("")}
            <div class="hm-slim__foot"><button type="button" data-trip-add>+ ${o.kind} 추가</button>${o.info ? '<button type="button" data-edit-info>여행 정보</button>' : ""}</div>
          </div>
        </div>
        <nav class="hm-slim__secs" aria-label="${o.kind} 메뉴 (한 줄)">${o.menu.map(([href, label, on]) => `<a class="hm-sec${on ? " is-active" : ""}" href="${href}"${cur(on, "page")}><span>${label}</span></a>`).join("")}</nav>
      </div>
    </div>`;
  }

  function attach(root, o) {
    bar = root.querySelector(".hm-slim");
    nav = root.querySelector(".hm-nav");
    ext = !!o.ext;
    deckMode = !!o.deck;
    doc.dataset.tripNav = "";
    if (!bar || !nav) { shown = false; return; }
    const moved = key !== null && key !== o.key;
    key = o.key;
    acc = 0;
    if (moved) shown = false; // 다른 메뉴 · 여행: 맨 위(첫 영역)에서 시작 — honeymoon.js 의 mount 가 올림 (v3.20)
    lastY = window.scrollY;
    set(shown);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  wide.addEventListener("change", () => { if (bar) set(false); });
  document.addEventListener("click", (e) => {
    if (!bar || !bar.isConnected) return;
    if (e.target.closest("[data-trip-menu]")) return toggle(!isOpen());
    if (isOpen() && (!e.target.closest(".hm-slim__pop") || e.target.closest(".hm-slim__pop :is(a, button)"))) toggle(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bar && bar.isConnected && isOpen()) toggle(false, true); });
  document.addEventListener("focusin", (e) => { if (bar && isOpen() && !bar.querySelector(".hm-slim__trip").contains(e.target)) toggle(false); });
  document.addEventListener("jj:route", () => { // 여행 계획에서 나가면 처음 상태로
    if (bar && bar.isConnected) return;
    bar = nav = key = null;
    shown = false;
    delete doc.dataset.tripNav;
    doc.style.removeProperty("--trip-slim");
  });

  return { html, attach, set, on: () => shown, H, edge: () => headH() + (shown ? H : 0) };
})();
