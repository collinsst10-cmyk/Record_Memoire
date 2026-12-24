/** 휴대폰: 옆으로 밀어 탭 바꾸기 (2026-12-24)
 *  화면 위 탭 줄([data-pg-tabs])이 있는 메뉴에서 왼쪽 · 오른쪽으로 밀면 옆 탭을 누른 것과 같음. 탭 줄이 둘이면(여행계획) 아래 줄
 *  달력에서는 이전 · 다음 달. 옆으로 스크롤되는 줄 · 지도 · 그림판 · 끌어서 옮기는 곳 · 입력 칸 · 팝업, 화면 가장자리(아이폰 뒤로 가기)에서는 하지 않음
 *  밀어도 되지 않게 하려면 data-no-swipe. 탭 줄이 화면보다 길면 지금 탭이 보이게 밀어 둠 */
(function () {
  const phone = window.matchMedia("(max-width: 880px)");
  const EDGE = 26, FAR = 64, LONG = 700;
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

  function step(dir, from) {
    const cal = from.closest(".dy-cal");
    if (cal) {
      const go = document.querySelectorAll("#main .dy-cal__nav .dy-arrow")[dir > 0 ? 1 : 0];
      if (go) go.click();
      return;
    }
    const strip = strips().pop(), on = strip && strip.querySelector(`nav :is(a, button):is(${ON}), [role="tablist"] :is(a, button):is(${ON})`);
    if (!on) return;
    const tabs = Array.from(on.parentElement.children).filter((x) => x.matches("a, button"));
    const to = tabs[tabs.indexOf(on) + dir];
    if (to) to.click();
  }

  document.addEventListener("touchstart", (e) => {
    at = null;
    if (!phone.matches || e.touches.length !== 1 || document.querySelector("dialog[open]")) return;
    const t = e.touches[0], el = e.target;
    if (!(el instanceof Element) || !el.closest("#main") || t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) return;
    if (!strips().length || el.closest(OFF) || sideways(el)) return;
    at = { x: t.clientX, y: t.clientY, time: e.timeStamp, el };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => { if (e.touches.length !== 1) at = null; }, { passive: true });
  document.addEventListener("touchcancel", () => { at = null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!at) return;
    const s = at, t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    at = null;
    if (e.timeStamp - s.time > LONG || Math.abs(dx) < FAR || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (window.getSelection && String(window.getSelection())) return;   // 글을 고르는 중
    step(dx < 0 ? 1 : -1, s.el);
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
