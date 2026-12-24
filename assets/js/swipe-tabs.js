/** 휴대폰: 옆으로 밀어 탭 바꾸기 (2026-12-24) — 미는 동안 화면이 손가락을 따라오고, 놓으면 옆 탭이 그쪽에서 들어옴(phone-fx.js)
 *  화면 위 탭 줄([data-pg-tabs])이 있는 메뉴에서 왼쪽 · 오른쪽으로 밀면 옆 탭을 누른 것과 같음. 탭 줄이 둘이면(여행계획) 아래 줄
 *  달력에서는 이전 · 다음 달. 옆으로 스크롤되는 줄 · 지도 · 그림판 · 끌어서 옮기는 곳 · 입력 칸 · 팝업, 화면 가장자리(아이폰 뒤로 가기)에서는 하지 않음
 *  밀어도 되지 않게 하려면 data-no-swipe. 탭 줄이 화면보다 길면 지금 탭이 보이게 밀어 둠 */
(function () {
  const phone = window.matchMedia("(max-width: 880px)");
  const EDGE = 26, FAR = 64, LONG = 700, PULL = 110;   // PULL: 천천히 밀어도 이만큼이면 넘김
  const OFF = "input, textarea, select, dialog, canvas, svg.kr-map, .jj-map, [draggable='true'], [data-no-swipe], [data-pg-tabs], .tabbar, .is-drag, [class*='map']";
  let at = null;

  // 옆으로 움직일 수 있는 줄 안이면 그 줄에 맡김
  const sideways = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
    }
    return false;
  };
  const strips = () => Array.from(document.querySelectorAll("#main [data-pg-tabs]")).filter((s) => s.getClientRects().length);
  const ON = "[aria-current='page'], [aria-selected='true'], .is-active, .is-on";

  // 그쪽으로 넘길 때 누를 것 (달력은 이전 · 다음 달, 아니면 옆 탭). 없으면 null
  function next(dir, from) {
    if (from.closest(".dy-cal")) return document.querySelectorAll("#main .dy-cal__nav .dy-arrow")[dir > 0 ? 1 : 0] || null;
    const strip = strips().pop(), on = strip && strip.querySelector(`nav :is(a, button):is(${ON}), [role="tablist"] :is(a, button):is(${ON})`);
    if (!on) return null;
    const tabs = Array.from(on.parentElement.children).filter((x) => x.matches("a, button"));
    return tabs[tabs.indexOf(on) + dir] || null;
  }
  // 손가락을 따라 움직이는 영역 — 갈 곳이 없는 쪽은 조금만 따라옴
  const follow = (dx) => at.secs.forEach((s) => {
    const free = next(dx < 0 ? 1 : -1, at.el);
    s.style.translate = `${dx * (free ? .55 : .14)}px 0`;
    s.style.opacity = free ? Math.max(.35, 1 - Math.abs(dx) / 420) : "";
  });
  function release(secs, back) {
    secs.forEach((s) => {
      const from = { translate: s.style.translate, opacity: s.style.opacity || 1 };
      s.style.translate = s.style.opacity = "";
      if (back && from.translate && JJ.phoneFx.on()) s.animate([from, { translate: "0px 0", opacity: 1 }], { duration: 240, easing: "cubic-bezier(0.25, 1, 0.5, 1)" });
    });
  }
  const drop = () => { if (at && at.secs) release(at.secs, true); at = null; };

  document.addEventListener("touchstart", (e) => {
    at = null;
    if (!phone.matches || e.touches.length !== 1 || document.querySelector("dialog[open]")) return;
    const t = e.touches[0], el = e.target;
    if (!(el instanceof Element) || !el.closest("#main") || t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) return;
    if (!strips().length || el.closest(OFF) || sideways(el)) return;
    at = { x: t.clientX, y: t.clientY, time: e.timeStamp, el };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!at) return;
    if (e.touches.length !== 1) return drop();
    const dx = e.touches[0].clientX - at.x, dy = e.touches[0].clientY - at.y;
    if (!at.secs) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { at = null; return; }   // 위아래로 넘기는 중
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 2 || !JJ.phoneFx.on()) return;
      at.secs = Array.from(document.querySelectorAll("#main [data-pg-sec]")).filter((s) => { const r = s.getBoundingClientRect(); return r.bottom > 80 && r.top < window.innerHeight - 80; });
    }
    follow(dx);
  }, { passive: true });
  document.addEventListener("touchcancel", drop, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!at) return;
    const s = at, t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    const far = Math.abs(dx), dir = dx < 0 ? 1 : -1;
    const ok = far >= FAR && far >= Math.abs(dy) * 2 && (e.timeStamp - s.time <= LONG || (s.secs && far > PULL))
      && !(window.getSelection && String(window.getSelection()));   // 글을 고르는 중이면 넘기지 않음
    const to = ok ? next(dir, s.el) : null;
    if (!to) return drop();
    at = null;
    if (s.secs) requestAnimationFrame(() => setTimeout(() => release(s.secs, false), 60));   // 다시 그려도 남는 영역이면 제자리로
    to.click();
    JJ.phoneFx.hint(dir);
  }, { passive: true });

  // 지금 탭이 줄 밖에 있으면 가운데로
  document.addEventListener("jj:route", () => requestAnimationFrame(() => {
    if (!phone.matches) return;
    strips().forEach((s) => {
      const on = s.querySelector(ON), row = on && on.parentElement;
      if (!row || row.scrollWidth <= row.clientWidth + 1) return;
      const r = on.getBoundingClientRect(), b = row.getBoundingClientRect();
      row.scrollLeft += r.left + r.width / 2 - (b.left + b.width / 2);
    });
  }));
})();
