/**
 * 공통 모션 엔진 — 화면을 다시 그릴 때 이전 화면과 새 화면을 비교해 「실제로 바뀐 것만」 부드럽게 잇는다
 * ---------------------------------------------------------
 *   JJ.motion.swap(root, fn, { full })  root 안을 다시 그리는 fn 을 감싼다. 바뀌지 않은 요소는 그대로 두고
 *       · 남아 있는 요소: 옛 자리 → 새 자리 (FLIP)      · 새 요소: 페이드 + 6px      · 없어진 요소: 잔상이 흐려짐
 *       · 선택 표시(is-active · aria-current …): 배경이 미끄러짐      · 버튼 문구가 바뀌면 너비 변화
 *       · 높이가 바뀐 상자: 옛 높이 → 새 높이 (푸터 · 아래 콘텐츠는 저절로 따라 움직임, 끝나면 auto)
 *       full: true 면 화면 자체가 바뀐 것(메인 메뉴) → 통째로 교차 페이드
 *       way: ±1 (휴대폰, phone-fx.js) 이면 오른쪽(1) · 왼쪽(-1)에서 들어옴 — full 이 아니면 탭 줄만 이어 그리고 영역은 통째로
 *   JJ.motion.resize(el, fn)  화면을 다시 그리지 않고 el 안의 일부를 열고 닫을 때(hidden 등)
 *   JJ.motion.slide(oldEl, newEl, from)  다시 그리지 않는 메뉴(헤더 · 탭바)의 선택 표시 이동
 *   JJ.motion.ms(이름)  tokens.css 의 --motion-이름 (ms 숫자, 움직임 줄이기면 0)
 * 새 DOM 은 fn 이 끝난 즉시 조작할 수 있고, 애니메이션은 모양만 바꾼다 (기다리지 않음).
 * 전환 중 다시 부르면 지금 보이는 위치에서 이어지고 앞의 전환은 정리된다. 오류가 나면 애니메이션만 포기한다.
 */
window.JJ = window.JJ || {};

JJ.motion = (function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const main = () => document.getElementById("main");
  const STATE = '.is-active,.is-on,.is-selected,[aria-current]:not([aria-current="false"]),[aria-selected="true"],[aria-pressed="true"]';
  const OPAQUE = "svg,canvas,video,iframe,picture,.leaflet-container,.jj-map"; // 안을 비교하지 않는 요소
  const NOSIZE = "svg,img,picture,canvas,video,iframe,input,textarea,select,table,thead,tbody,tfoot,tr,td,th,dialog,summary,.leaflet-container,.jj-map";
  const NOMOVE = /^(TR|TD|TH|THEAD|TBODY|TFOOT|OPTION|OPTGROUP|COL|COLGROUP|DIALOG|BR)$/;
  const FIXED = ".fd-sheet:not([hidden]),.is-full,.hm-slim.is-on"; // position:fixed 를 품은 요소는 translate 하지 않음
  // 선택 배경을 ::before / ::after 로 그리는 메뉴 → 그 가상 요소를 미끄러뜨림
  const MARKS = [
    [".site-nav__link", "", "::after"],
    [".hm-sec", "span", "::before"],
    [".sched .month__grid .cell", "", "::before"],
  ];
  const MAX = 6000; // 요소가 너무 많으면 전환 없이 바로 그림
  let depth = 0;
  let runs = []; // 진행 중인 전환

  const token = (name) => getComputedStyle(document.documentElement).getPropertyValue("--motion-" + name).trim();
  const ms = (name) => (reduce.matches ? 0 : parseFloat(token(name)) || 0);
  const can = () => !reduce.matches && !document.hidden && typeof Element.prototype.animate === "function";

  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height }; };
  const onScreen = (r) => r.w > 0 && r.h > 0 && r.y + r.h > window.scrollY - 200 && r.y < window.scrollY + window.innerHeight + 200;

  function end(run) {
    if (run.ended) return;
    run.ended = true;
    run.anims.forEach((a) => a.cancel());
    run.undo.forEach((f) => f());
  }
  function stop(root) {
    runs = runs.filter((run) => {
      const apart = run.root.isConnected && run.root !== root && !root.contains(run.root) && !run.root.contains(root);
      if (!apart) end(run);
      return apart;
    });
  }
  function begin(root) {
    const run = { root, anims: [], undo: [], ease: token("ease") || "ease-out" };
    runs.push(run);
    return run;
  }
  function play(run, el, frames, name, opt) {
    const a = el.animate(frames, { duration: ms(name), easing: run.ease, ...opt });
    run.anims.push(a);
    return a;
  }
  // 끝나거나 취소되면 정리 (잔상 · 배경 조각 · 임시 스타일)
  function after(run, a, f) {
    let done = false;
    const once = () => { if (!done) { done = true; f(); } };
    run.undo.push(once);
    a.finished.then(once, once);
  }
  function settle(run) {
    const done = () => { end(run); runs = runs.filter((r) => r !== run); };
    Promise.allSettled(run.anims.map((a) => a.finished)).then(done);
    setTimeout(done, 400 + 2 * Math.max(0, ...run.anims.map((a) => a.effect.getTiming().duration))); // 화면이 가려져 프레임이 멈춘 경우에도 최종 상태로 정리
  }

  /* ---------- 이전 화면 기억 ---------- */
  const look = (el) => ({ color: getComputedStyle(el).color });
  function capture(root) {
    const all = root.querySelectorAll("*:not(svg *)");
    if (all.length > MAX) return null;
    const rects = new Map([[root, box(root)]]), clips = new Map(), looks = new Map(), dialogs = [];
    all.forEach((el) => {
      const r = box(el);
      rects.set(el, r);
      if (r.w && el.clientWidth && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && getComputedStyle(el).overflow !== "visible") clips.set(el, r);
    });
    root.querySelectorAll(STATE).forEach((el) => { const r = rects.get(el); if (r && r.w) looks.set(el, look(el)); });
    // 열려 있거나 닫히는 중인 팝업 — 다시 그리면서 없어지면 이어서 흐려지게
    root.querySelectorAll("dialog").forEach((d) => {
      if (!rects.get(d).w) return;
      const c = getComputedStyle(d), b = getComputedStyle(d, "::backdrop");
      dialogs.push({ d, r: rects.get(d), o: c.opacity, display: c.display, dim: b.backgroundColor, dimO: b.opacity });
    });
    return { rects, clips, looks, dialogs, kids: [...root.children], scroll: window.scrollY };
  }
  // 메인 메뉴를 바꿀 때(full)는 옛 화면을 통째로 흐리게 할 뿐이라 껍데기 크기만 잼
  // (요소마다 자리를 재면 큰 화면에서 탭 한 번에 수천 번 측정 — 메뉴 전환 버벅임의 원인, 2026-12-05)
  function captureLite(root) {
    const rects = new Map([[root, box(root)]]), dialogs = [];
    [...root.children].forEach((k) => rects.set(k, box(k)));
    root.querySelectorAll("img[data-drive-id].is-loaded").forEach((i) => rects.set(i, null)); // quietPhotos 용
    root.querySelectorAll("dialog").forEach((d) => {
      const r = box(d);
      if (!r.w) return;
      rects.set(d, r);
      const c = getComputedStyle(d), b = getComputedStyle(d, "::backdrop");
      dialogs.push({ d, r, o: c.opacity, display: c.display, dim: b.backgroundColor, dimO: b.opacity });
    });
    return { rects, clips: new Map(), looks: new Map(), dialogs, kids: [...root.children], scroll: window.scrollY };
  }

  /* ---------- 비교 ---------- */
  function sig(el, memo) {
    if (memo.has(el)) return memo.get(el);
    let s = "<" + el.tagName;
    const img = el.tagName === "IMG" && el.dataset.driveId; // 드라이브 사진은 나중에 채워지는 주소 · 상태를 빼고 비교
    for (const a of el.attributes) {
      if (img && (a.name === "src" || a.name === "class" || a.name === "style")) continue;
      s += ` ${a.name}=${a.name === "src" ? a.value.slice(0, 200) : a.value}`;
    }
    if (!el.matches(".leaflet-container,.jj-map,canvas,video,iframe")) {
      for (const n of el.childNodes) {
        if (n.nodeType === 1) s += sig(n, memo);
        else if (n.nodeType === 3 && n.nodeValue.trim()) s += "|" + n.nodeValue.trim();
      }
    }
    s += ">";
    memo.set(el, s);
    return s;
  }
  const base = (el) => el.tagName + "." + (el.getAttribute("class") || "").split(/\s+/).filter((c) => c && !/^(is|has)-/.test(c)).sort().join(".");
  function key(el) {
    if (el.id) return "#" + el.id;
    let k = "";
    for (const n in el.dataset) if (el.dataset[n]) k += `;${n}=${el.dataset[n]}`;
    if (el.tagName === "A" && el.getAttribute("href")) k += ";h=" + el.getAttribute("href");
    if (el.getAttribute("name")) k += ";n=" + el.getAttribute("name");
    return k ? base(el) + k : "";
  }
  function match(olds, news, memo) {
    const pairs = [];
    const step = (f) => {
      const q = new Map();
      olds.forEach((o) => { const k = f(o); if (k) { if (!q.has(k)) q.set(k, []); q.get(k).push(o); } });
      news = news.filter((n) => {
        const k = f(n), xs = k && q.get(k);
        if (!xs || !xs.length) return true;
        pairs.push([xs.shift(), n]);
        return false;
      });
      const used = new Set(pairs.map((p) => p[0]));
      olds = olds.filter((o) => !used.has(o));
    };
    step((el) => sig(el, memo)); step(key); step(base);
    return { pairs, exits: olds, enters: news };
  }
  const ownText = (el) => { let s = ""; for (const n of el.childNodes) if (n.nodeType === 3) s += n.nodeValue.trim() + " "; return s.trim(); };

  function walk(st, list, olds, news, ctx) {
    const m = match(olds, news, ctx.memo);
    ctx.exits.push(...m.exits);
    ctx.enters.push(...m.enters);
    m.pairs.forEach(([o, n]) => list.push(pair(st, o, n, ctx)));
  }
  function pair(st, o, n, ctx) {
    const p = { o, n, or: st.rects.get(o), kids: [] };
    const wasOn = st.looks.has(o), isOn = n.matches(STATE);
    if (isOn && !wasOn) ctx.on.push(p); else if (wasOn && !isOn) ctx.off.push(p);
    if (o === n || sig(o, ctx.memo) === sig(n, ctx.memo)) return p;
    p.changed = true;
    if (n.matches(OPAQUE)) return p;
    if (n.tagName === "IMG") { if (!n.dataset.driveId && o.getAttribute("src") !== n.getAttribute("src")) ctx.fades.push(n); return p; }
    const a = ownText(o), b = ownText(n);
    if (a !== b && b) ctx.texts.push(n);
    p.label = o.textContent !== n.textContent;
    walk(st, p.kids, [...o.children], [...n.children], ctx);
    return p;
  }

  /* ---------- 재생 ---------- */
  function animate(root, st, opt) {
    // 화면에 고정된 요소(data-fixed): 다시 그리며 스크롤이 바뀌어도 제자리이므로 옛 자리도 함께 옮김
    const jump = window.scrollY - st.scroll;
    if (jump) st.rects.forEach((r, el) => { if (el.closest("[data-fixed]")) r.y += jump; });
    const ctx = { memo: new Map(), on: [], off: [], enters: [], exits: [], texts: [], fades: [] };
    const run = begin(root);
    const tops = [];
    if (root !== main()) tops.push({ o: root, n: root, or: st.rects.get(root), kids: [] });
    const into = tops.length ? tops[0].kids : tops;
    if (opt.full && st.kids[0] && root.children[0]) {
      // 화면이 바뀜: 새 화면 조각이 떠오름 — opacity · translate 만 써서
      // 기기의 합성(GPU)으로 돌아감. 높이 전환은 하지 않음(매 장면 화면 전체를 다시 배치해 버벅였음, 2026-12-05)
      // 옛 화면은 바로 내리고(잔상을 만들면 옛 화면 전체를 다시 계산 · 배치해야 함) 새 화면만 살며시 — 「페이드 스루」
      ctx.enters.push(...root.children[0].children);
    } else if (opt.way && st.tabs.length) {
      // 같은 메뉴의 옆 탭: 탭 줄의 선택 표시만 미끄러지고, 영역은 옆에서 들어옴 (요소마다 비교하지 않음)
      walk(st, into, st.tabs, [...root.querySelectorAll("[data-pg-tabs]")], ctx);
      ctx.exits.length = 0;
      ctx.enters.push(...root.querySelectorAll("[data-pg-sec]"));
    } else walk(st, into, st.kids, [...root.children], ctx);

    // 1) 최종 크기를 한 번에 재고
    const all = [];
    const collect = (p) => { p.nr = box(p.n); all.push(p); p.kids.forEach(collect); };
    tops.forEach(collect);
    // 2) 너비(버튼 문구 · 빈 막대) → 3) 높이: 안쪽부터, 안쪽만으로 설명되지 않는 만큼만 바깥에
    all.forEach((p) => width(run, p));
    tops.forEach((p) => height(run, p));
    // 4) 높이가 옛 값인 상태에서 남는 자리 차이만 이동
    const moves = [];
    const measure = (p, dx, dy) => {
      let ax = dx, ay = dy;
      if (p.or && p.or.w && p.n.getClientRects().length) {
        const r = box(p.n), x = p.or.x - r.x, y = p.or.y - r.y;
        if ((Math.abs(x - dx) > 1.5 || Math.abs(y - dy) > 1.5) && (onScreen(p.or) || onScreen(r)) && movable(p.n, x - dx, y - dy)) {
          moves.push([p.n, x - dx, y - dy]);
          ax = x; ay = y;
        }
      }
      p.kids.forEach((k) => measure(k, ax, ay));
    };
    if (!opt.full) tops.forEach((p) => measure(p, 0, 0));
    const seen = ctx.enters.filter((n) => onScreen(box(n)));
    const enters = seen.filter((n) => !NOMOVE.test(n.tagName));
    const rows = seen.filter((n) => /^(TR|TD|TH|TBODY)$/.test(n.tagName));
    // 5) 여기부터는 애니메이션만 시작
    ctx.exits.forEach((o) => ghost(run, st, root, o));
    st.dialogs.forEach((x) => { if (!x.d.isConnected) ghostDialog(run, x); });
    marks(run, st, ctx);
    moves.forEach(([n, x, y]) => play(run, n, { translate: [`${x}px ${y}px`, "0px 0px"] }, "move"));
    const by = opt.way ? `${opt.way * 44}px 0` : `0 ${token("shift") || "6px"}`;
    enters.forEach((n) => {
      const still = n.matches(FIXED) || n.querySelector(FIXED) || getComputedStyle(n).position === "fixed";
      play(run, n, [still ? { opacity: 0, offset: 0 } : { opacity: 0, translate: by, offset: 0 }], opt.full || opt.way ? "page" : "content");
    });
    rows.concat(ctx.fades).forEach((n) => play(run, n, [{ opacity: 0, offset: 0 }], "content"));
    ctx.texts.forEach((n) => play(run, n, [{ color: "transparent", offset: 0 }], "content"));
    quietPhotos(root, st);
    settle(run);
  }
  function movable(n, x, y) {
    if (NOMOVE.test(n.tagName) || n.matches(FIXED) || n.querySelector(FIXED)) return false;
    if (Math.abs(x) > window.innerWidth || Math.abs(y) > window.innerHeight) return false;
    const c = getComputedStyle(n);
    return c.display !== "inline" && c.display !== "contents" && c.position !== "fixed" && c.position !== "sticky";
  }
  function width(run, p) {
    if (!p.changed || !p.or || !p.or.w || !p.nr.w || Math.abs(p.or.w - p.nr.w) < 2 || !onScreen(p.nr)) return;
    const n = p.n;
    const button = p.label && n.matches("button,a,[role=button]") && Math.abs(p.or.h - p.nr.h) < 6 && p.nr.h < 80;
    const bar = !n.children.length && !n.textContent.trim() && !n.matches(NOSIZE + ",button");
    if ((!button && !bar) || getComputedStyle(n).display === "inline") return;
    const f = (w) => ({ width: `${w}px`, minWidth: "0px", boxSizing: "border-box", ...(button ? { whiteSpace: "nowrap", overflow: "clip" } : {}) });
    play(run, n, [f(p.or.w), f(p.nr.w)], "button");
  }
  const tall = (h, c) => ({ height: `${h}px`, minHeight: "0px", maxHeight: "none", boxSizing: "border-box", ...(c.overflowY === "visible" ? { overflowY: "clip", overflowClipMargin: "16px" } : {}) });
  function height(run, p) {
    p.kids.forEach((k) => height(run, k));
    if (!p.or || !p.or.h || !p.nr.h || Math.abs(p.or.h - p.nr.h) < 2 || p.n.matches(NOSIZE)) return;
    if (!onScreen(p.or) && !onScreen(p.nr)) return;
    const c = getComputedStyle(p.n);
    if (!/^(block|flex|grid|flow-root|list-item)$/.test(c.display) || /absolute|fixed/.test(c.position)) return;
    if (Math.abs(box(p.n).h - p.or.h) < 2) return; // 안쪽 높이 전환만으로 이미 옛 높이
    play(run, p.n, [tall(p.or.h, c), tall(p.nr.h, c)], "height");
  }

  /* 없어진 요소의 잔상 — 떼어 낸 옛 요소를 옛 자리에 잠깐 띄움 (클래스 상속을 위해 부모 껍데기를 display:contents 로 감쌈) */
  function layer(run, top) {
    const k = top ? "topLayer" : "layer";
    if (!run[k]) {
      const el = (run[k] = document.createElement("div"));
      el.className = "motion-ghosts" + (top ? " motion-ghosts--top" : "");
      el.setAttribute("aria-hidden", "true");
      el.inert = true;
      document.body.append(el);
      run.undo.push(() => el.remove());
    }
    return run[k];
  }
  function clean(el) { // 남은 화면의 id · 라디오 묶음과 섞이지 않게
    [el, ...el.querySelectorAll("[id],[name],[for],[autofocus]")].forEach((x) => ["id", "name", "for", "autofocus"].forEach((a) => x.removeAttribute(a)));
    el.querySelectorAll("dialog,video,iframe,audio,script").forEach((x) => x.remove());
  }
  function place(el, r, scroll) {
    const s = { position: "fixed", left: `${r.x}px`, top: `${r.y - scroll}px`, right: "auto", bottom: "auto", width: `${r.w}px`, height: `${r.h}px`, margin: "0", "box-sizing": "border-box", "max-width": "none", "max-height": "none", "min-width": "0", "min-height": "0", transform: "none", translate: "none" };
    for (const k in s) el.style.setProperty(k, s[k], "important");
  }
  function ghost(run, st, root, o) {
    const r = st.rects.get(o);
    if (!r || !r.w || !r.h || NOMOVE.test(o.tagName) || o.isConnected) return;
    const top = r.y - st.scroll;
    if (top > window.innerHeight || top + r.h < 0) return;
    // 안쪽 스크롤 영역에 가려져 있던 부분은 잔상에서도 가림
    const cut = { t: -9999, l: -9999, b: -9999, r: -9999 };
    let hid = false;
    const clip = (el) => {
      const c = st.clips.get(el);
      if (!c) return;
      hid = true;
      cut.t = Math.max(cut.t, c.y - r.y); cut.l = Math.max(cut.l, c.x - r.x);
      cut.b = Math.max(cut.b, r.y + r.h - c.y - c.h); cut.r = Math.max(cut.r, r.x + r.w - c.x - c.w);
    };
    const chain = [];
    for (let a = o.parentElement; a; a = a.parentElement) { clip(a); chain.push(a); }
    if (!chain.includes(root)) for (let a = root; a && a !== main() && a !== document.body; a = a.parentElement) { clip(a); chain.push(a); }
    if (hid && (cut.t >= r.h || cut.b >= r.h || cut.l >= r.w || cut.r >= r.w)) return;
    clean(o);
    let el = o;
    chain.forEach((a) => {
      if (a === main() || a.tagName === "DIALOG") return;
      const w = a.cloneNode(false);
      clean(w);
      w.classList.add("motion-ghosts__wrap");
      w.append(el);
      el = w;
    });
    place(o, r, st.scroll);
    if (hid) o.style.setProperty("clip-path", `inset(${cut.t}px ${cut.r}px ${cut.b}px ${cut.l}px)`, "important");
    layer(run).append(el);
    after(run, play(run, o, { opacity: [getComputedStyle(o).opacity, 0] }, "exit", { fill: "forwards" }), () => el.remove());
  }
  function ghostDialog(run, x) {
    const l = layer(run, true), d = document.createElement("div"), dim = document.createElement("div");
    d.className = x.d.className;
    d.append(...x.d.childNodes);
    clean(d);
    place(d, x.r, window.scrollY);
    d.style.setProperty("display", x.display === "none" ? "block" : x.display, "important");
    dim.className = "motion-dim";
    dim.style.background = x.dim;
    l.append(dim, d);
    play(run, dim, { opacity: [x.dimO, 0] }, "popup", { fill: "forwards" });
    play(run, d, { opacity: [x.o, 0] }, "popup", { fill: "forwards" });
  }

  /* ---------- 선택 배경 이동 ---------- */
  const regOf = (el) => MARKS.find(([s]) => el.matches(s));
  function inner(el) { const m = regOf(el); return (m && m[1] && el.querySelector(m[1])) || el; }
  const clear = (v) => v === "transparent" || /,\s*0\)$/.test(v) || /\/\s*0\)$/.test(v);
  function marks(run, st, ctx) {
    ctx.off.forEach((p) => play(run, p.n, [{ color: st.looks.get(p.o).color, offset: 0 }], "menu"));
    const used = new Set();
    ctx.on.forEach((p) => {
      let best = null, far = 5;
      ctx.off.forEach((q) => {
        if (used.has(q) || base(q.n) !== base(p.n)) return;
        let d = 1;
        for (let a = p.n.parentElement; a && !a.contains(q.n); a = a.parentElement) d++;
        if (d < far) { far = d; best = q; }
      });
      if (!best) return;
      used.add(best);
      move(run, best.n, p.n, st.rects.get(inner(best.o)) || best.or);
    });
  }
  function move(run, oldEl, newEl, from) {
    const reg = regOf(newEl), n = inner(newEl), to = box(n);
    if (!from || !from.w || !to.w || Math.abs(from.y - to.y) > window.innerHeight) return;
    const name = newEl.matches(".hm-day,.cell,[data-day]") ? "date" : "menu";
    if (reg) {
      const x = from.x + from.w / 2 - (to.x + to.w / 2), y = from.y + from.h / 2 - (to.y + to.h / 2);
      play(run, n, { opacity: [1, 1], translate: [`${x}px ${y}px`, "0px 0px"], scale: [`${from.w / to.w} 1`, "1 1"], transitionProperty: ["none", "none"] }, name, { pseudoElement: reg[2] });
      play(run, inner(oldEl), { opacity: [0, 0] }, name, { pseudoElement: reg[2] });
      return;
    }
    const c = getComputedStyle(n), o = getComputedStyle(oldEl);
    const color = c.color, was = o.color;
    if (clear(c.backgroundColor) && c.backgroundImage === "none" && c.boxShadow === "none") return void play(run, n, [{ color: was, offset: 0 }], name);
    if (n.matches("tr,td,th")) return;
    let host = n.parentElement;
    while (host && !host.contains(oldEl)) host = host.parentElement;
    if (!host) return;
    // 다른 칸이나 묶음 상자(날짜의 도시 상자 등)에 배경이 있으면 부모 뒤가 아니라 새 칸에서 출발하고, 묶음째 앞으로 올림
    const groups = [];
    for (const el of [n, oldEl]) for (let a = el.parentElement; a && a !== host; a = a.parentElement) groups.push([a, getComputedStyle(a)]);
    const boxed = groups.some(([, g]) => !clear(g.backgroundColor) || g.backgroundImage !== "none");
    const own = boxed || !clear(o.backgroundColor);
    if (own && (c.overflow !== "visible" || groups.some(([, g]) => g.overflow !== "visible"))) return void play(run, n, [{ backgroundColor: o.backgroundColor, color: was, offset: 0 }], name);
    const at = own ? n : host, lifts = [at, ...(own ? groups.map(([a]) => a).filter((a) => a.contains(n)) : [])];
    const keeps = lifts.map((a) => [a, a.getAttribute("style")]), flat = lifts.map((a) => getComputedStyle(a).position === "static");
    const pill = document.createElement(/^(UL|OL)$/.test(at.tagName) ? "li" : "span");
    pill.className = "motion-pill";
    pill.setAttribute("aria-hidden", "true");
    const look = { background: c.background, border: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`, borderRadius: c.borderRadius, boxShadow: c.boxShadow, width: `${to.w}px`, height: `${to.h}px` };
    Object.assign(pill.style, look);
    at.style.isolation = "isolate";
    if (own) lifts.forEach((a, i) => { if (flat[i]) a.style.position = "relative"; a.style.zIndex = "1"; });
    at.append(pill);
    const z = box(pill);
    const pos = (r) => ({ translate: `${r.x - z.x}px ${r.y - z.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    const a = play(run, pill, [pos(from), pos(to)], name);
    const none = { backgroundColor: "transparent", backgroundImage: "none", borderColor: "transparent", boxShadow: "none" };
    play(run, n, [none, none], name);
    play(run, n, { color: [was, color] }, name);
    after(run, a, () => {
      pill.remove();
      keeps.forEach(([a, v]) => (v != null ? a.setAttribute("style", v) : a.removeAttribute("style")));
    });
  }
  // 이미 보이던 드라이브 사진은 다시 페이드하지 않음 (화면을 다시 그릴 때 사진 깜박임 방지)
  function quietPhotos(root, st) {
    const seen = new Set();
    st.rects.forEach((r, el) => { if (el.tagName === "IMG" && el.dataset.driveId && el.classList.contains("is-loaded")) seen.add(el.dataset.driveId); });
    if (seen.size) root.querySelectorAll("img[data-drive-id]").forEach((i) => { if (seen.has(i.dataset.driveId)) i.style.transition = "none"; });
  }

  /* ---------- 밖에서 쓰는 함수 ---------- */
  function swap(root, fn, opt) {
    opt = opt || {};
    if (depth || opt.skip || !root || !root.isConnected || !can()) return fn();
    const st = opt.full ? captureLite(root) : capture(root);
    if (!st) { stop(root); return fn(); }
    st.tabs = opt.way && !opt.full ? [...root.querySelectorAll("[data-pg-tabs]")] : [];
    const m = main(), keep = m ? m.style.minHeight : "";
    if (m) m.style.minHeight = `${m.offsetHeight}px`; // 비워지는 순간 스크롤 위치가 튀지 않게
    stop(root);
    depth++;
    let out;
    try { out = fn(); } catch (e) { if (m) m.style.minHeight = keep; throw e; } finally { depth--; }
    try { animate(root, st, opt); } catch (e) { console.warn("전환 효과를 건너뜀", e); stop(root); }
    if (m) m.style.minHeight = keep;
    return out;
  }
  function resize(el, fn) {
    if (depth || !el || !el.isConnected || !can()) return fn();
    const h0 = box(el).h, seen = new Set([...el.querySelectorAll("*")].filter((x) => x.getClientRects().length));
    stop(el);
    const out = fn();
    try {
      const h1 = box(el).h, c = getComputedStyle(el), fresh = new Set([...el.querySelectorAll("*:not(svg *)")].filter((x) => !seen.has(x) && x.getClientRects().length));
      const run = begin(el);
      if (Math.abs(h1 - h0) > 2) play(run, el, [tall(h0, c), tall(h1, c)], "height");
      fresh.forEach((x) => { if (!fresh.has(x.parentElement)) play(run, x, [{ opacity: 0, offset: 0 }], "content"); });
      settle(run);
    } catch (e) { console.warn("전환 효과를 건너뜀", e); stop(el); }
    return out;
  }
  function slide(oldEl, newEl, from) {
    if (!oldEl || !newEl || oldEl === newEl || !can() || !newEl.getClientRects().length) return;
    stop(newEl);
    const run = begin(newEl);
    // CSS transition 이 남아 있으면 아직 옛 색으로 읽히므로 잠시 끔
    [oldEl, newEl].forEach((el) => { const v = el.style.transition; el.style.transition = "none"; run.undo.push(() => { el.style.transition = v; }); });
    try { move(run, oldEl, newEl, from); } catch (e) { console.warn("전환 효과를 건너뜀", e); }
    settle(run);
  }
  return { swap, resize, slide, box, ms };
})();
