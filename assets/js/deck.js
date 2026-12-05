/** 영역별로 넘겨 보는 화면의 공통 엔진 — HOME(views/home.js) · 일정관리(views/schedule.js)
 *  페이지 스크롤은 그대로 쓰고(주소창 · 당겨서 새로고침 유지) html 에 opt.cls 를 붙여 CSS 스크롤 스냅을 켬.
 *  휠 · 트랙패드 한 번 = 한 영역, 키보드 ↑↓ · PageUp/Down · Space · Home/End, 점 메뉴 · 「다음 영역」 버튼.
 *  영역이 화면보다 길면 그 끝까지 평소처럼 스크롤한 뒤 넘어감. 팝업(dialog)이 열려 있으면 가로채지 않음.
 *  JJ.deck(root, { sec: "영역 선택자", dot: "점 선택자", go: "이동 속성 이름", cls: "html 클래스" }) → 정리 함수
 *  지금 영역에는 is-current, 한 번 본 영역에는 is-seen 이 붙음 ([data-reveal] 은 순서 --ri 를 받음)
 *  영역 · 점은 쓸 때마다 다시 찾음 — 화면이 영역 안을 다시 그려도(메뉴 화면, page-deck.js) 그대로 동작 */
window.JJ = window.JJ || {};
JJ.deck = function (root, opt) {
  const html = document.documentElement;
  const all = (sel) => Array.from(root.querySelectorAll(sel));
  if (!all(opt.sec).length) return () => {};
  JJ.deck.keep = opt.cls; // 앞 화면이 같은 클래스를 떼려던 것을 취소 (아래 정리 함수)
  if (!html.classList.contains(opt.cls)) html.classList.add(opt.cls);
  // 영역 안에서 나타나는 순서 (home-deck.css 의 --ri → 조금씩 늦게)
  all(opt.sec).forEach((s) => s.querySelectorAll("[data-reveal]").forEach((el, k) => el.style.setProperty("--ri", k)));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let idx = 0, locked = false, armed = true, lastWheel = 0, unlockTimer = 0, raf = 0;

  // 헤더 아래 · 탭바 위의 실제 보이는 범위
  const band = () => {
    const top = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
    // 아래는 화면 끝 − 떠 있는 탭바(모바일). 영역이 화면보다 긴 화면(일정 주간 보기 등)도 맞게
    const bar = document.querySelector(".tabbar");
    const tb = bar && bar.getClientRects().length ? Math.max(0, window.innerHeight - bar.getBoundingClientRect().top) : 0;
    return { top, bottom: window.innerHeight - tb };
  };
  const nearest = () => {
    const { top } = band();
    let best = 0, dist = Infinity;
    all(opt.sec).forEach((s, i) => {
      const d = Math.abs(s.getBoundingClientRect().top - top);
      if (d < dist) { dist = d; best = i; }
    });
    return best;
  };
  const mark = (i) => {
    idx = i;
    all(opt.dot).forEach((d, k) => {
      if (k === i) d.setAttribute("aria-current", "true");
      else d.removeAttribute("aria-current");
    });
    all(opt.sec).forEach((s, k) => { s.classList.toggle("is-current", k === i); if (k === i) s.classList.add("is-seen"); });
  };
  const unlock = () => {
    clearTimeout(unlockTimer);
    locked = false;
    armed = false; // 트랙패드 관성으로 이어지는 휠은 무시 — 잠깐 멈춘 뒤의 휠부터 다시 받음
  };
  const go = (i) => {
    const secs = all(opt.sec);
    if (!secs.length) return;
    const to = Math.max(0, Math.min(secs.length - 1, i));
    mark(to);
    locked = true;
    clearTimeout(unlockTimer);
    secs[to].scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    unlockTimer = setTimeout(unlock, reduce.matches ? 60 : 900); // scrollend 가 없거나 이미 그 자리일 때
  };
  // 지금 영역이 화면보다 길면, 그 방향 끝을 아직 못 봤는지
  const roomInside = (dir) => {
    const s = all(opt.sec)[idx];
    if (!s) return false;
    const r = s.getBoundingClientRect();
    const b = band();
    return dir > 0 ? r.bottom > b.bottom + 2 : r.top < b.top - 2;
  };
  // 영역 안의 스크롤 상자(목록 등)가 그 방향으로 더 움직일 수 있으면 그쪽에 맡김
  const innerScroll = (el, dir) => {
    for (let n = el; n && n !== root && n !== document.body; n = n.parentElement) {
      if (n.scrollHeight <= n.clientHeight + 1) continue;
      const oy = getComputedStyle(n).overflowY;
      if (oy !== "auto" && oy !== "scroll") continue;
      if (dir > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true;
    }
    return false;
  };
  const busyElsewhere = () => document.querySelector("dialog[open]") || document.body.classList.contains("is-menu-open");

  const onWheel = (e) => {
    if (e.ctrlKey || busyElsewhere()) return; // 확대 · 팝업은 그대로
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const now = performance.now();
    const gap = now - lastWheel;
    lastWheel = now;
    if (!locked && (innerScroll(e.target, dir) || roomInside(dir))) { armed = true; return; }
    e.preventDefault();
    if (locked) return;
    if (!armed) { if (gap < 160) return; armed = true; }
    if (Math.abs(e.deltaY) < 2) return;
    const to = idx + dir;
    if (to < 0 || to >= all(opt.sec).length) return;
    armed = false;
    go(to);
  };
  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || busyElsewhere()) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    let to = null;
    if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) to = idx + 1;
    else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) to = idx - 1;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = all(opt.sec).length - 1;
    if (to === null) return;
    if (e.key === " " && t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName)) return; // 버튼 누르기 우선
    const dir = to > idx ? 1 : -1;
    if ((e.key.startsWith("Arrow") || e.key.startsWith("Page") || e.key === " ") && roomInside(dir)) return; // 긴 영역은 평소처럼
    e.preventDefault();
    if (to >= 0 && to < all(opt.sec).length && to !== idx) go(to);
  };
  const onScroll = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; if (!locked) mark(nearest()); });
  };
  const onScrollEnd = () => { if (locked) unlock(); mark(nearest()); };
  const onClick = (e) => {
    const b = e.target.closest(`[${opt.go}]`);
    if (!b || !root.contains(b)) return;
    go(Number(b.getAttribute(opt.go)));
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  document.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("scrollend", onScrollEnd);
  root.addEventListener("click", onClick);
  // 처음 그린 다음 장면에서 표시 → 첫 영역도 살며시 나타남
  let first = requestAnimationFrame(() => { first = requestAnimationFrame(() => { first = 0; mark(nearest()); }); });

  return () => {
    // 클래스는 이번 일이 끝날 때 뗌 — 다음 화면도 같은 영역 화면이면 그대로 두어
    // html 클래스를 뗐다 붙이며 문서 전체 스타일을 두 번 다시 계산하지 않게 (메뉴 전환 버벅임, v3.18)
    JJ.deck.keep = "";
    queueMicrotask(() => { if (JJ.deck.keep !== opt.cls) html.classList.remove(opt.cls); });
    clearTimeout(unlockTimer);
    if (raf) cancelAnimationFrame(raf);
    if (first) cancelAnimationFrame(first);
    window.removeEventListener("wheel", onWheel);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("scrollend", onScrollEnd);
    root.removeEventListener("click", onClick);
  };
};
