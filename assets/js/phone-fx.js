/** 휴대폰 화면 전환 · 작은 효과 (사용자 요청 2026-12-24 「전환효과도 넣어. 이펙트들도 필요한곳에 넣고」)
 *  모양은 phone-fx.css, 옮겨 그리기는 motion.js 가 함. 880px 이하에서만, 움직임 줄이기면 모두 끔. 게임 화면에는 쓰지 않음
 *   1) 방향 있는 전환  JJ.phoneFx.way(옛 화면, 새 화면): 오른쪽 메뉴 · 안쪽 화면으로 가면 오른쪽에서, 돌아가면 왼쪽에서 들어옴
 *                     JJ.phoneFx.hint(±1): 같은 메뉴 안의 탭을 바꾸기 직전에 방향을 알려 둠 (탭 누르기는 여기서, 밀기는 swipe-tabs.js)
 *   2) 숫자 세기 · 막대 차오르기: 화면에 처음 들어올 때 (NUMS · BARS 에 한 줄씩)
 *   3) 사진 크게 보기: 누른 사진 자리에서 커지며 열림 (VIEWS)
 *   4) 체크할 때 물감 점, 남기기를 마쳤을 때 종이 조각
 *   5) 누르는 동안 살짝 눌림 */
window.JJ = window.JJ || {};
JJ.phoneFx = (function () {
  const phone = window.matchMedia("(max-width: 880px)"), reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const GAME = ".view:has(> :is(.cap, .gm, .jw, .fm))";
  const on = () => phone.matches && !reduce.matches && !document.hidden && typeof Element.prototype.animate === "function";
  const playing = () => !!document.querySelector(`#main > ${GAME}`);
  const EASE = "cubic-bezier(0.25, 1, 0.5, 1)";

  /* ---------- 1) 방향 ---------- */
  // 화면 → 탭바 칸 순서 (없는 화면은 「전체」 칸 = 6)
  const ORDER = { home: 0, memories: 0, memoryDetail: 0, timeline: 0, albums: 0, albumDetail: 0, record: 0, schedule: 1, diary: 2, story: 2, trips: 3, knit: 4, knitPattern: 4, knitAi: 4, playroom: 5, capital: 5, game: 5, farm: 5, jewel: 5 };
  const spot = (v) => (v in ORDER ? ORDER[v] : 6);
  const depth = (p) => p.split("/").filter(Boolean).length;
  function way(a, b) {
    if (!a || !on()) return 0;
    const d = spot(b.view) - spot(a.view) || depth(b.path) - depth(a.path);
    return Math.sign(d) || 1;
  }
  let told = 0, toldAt = 0;
  const hint = (d) => { told = d; toldAt = performance.now(); };
  const take = () => { const d = on() && performance.now() - toldAt < 500 ? told : 0; told = 0; return d; };
  const NOW = "[aria-current='page'], [aria-selected='true'], .is-active, .is-on";
  document.addEventListener("click", (e) => {
    const to = e.target instanceof Element && e.target.closest("#main [data-pg-tabs] :is(a, button)");
    if (!to || !to.parentElement) return;
    const row = Array.from(to.parentElement.children), was = row.findIndex((x) => x.matches(NOW)), now = row.indexOf(to);
    if (was >= 0 && now !== was) hint(now > was ? 1 : -1);
  }, true);

  /* ---------- 2) 숫자 · 막대 ---------- */
  const NUMS = ".home-dday__num [data-elapsed], .kh-patch b, .wed-stat strong, .wed-sum strong, .eat-tile__n, .cq-level__count strong, .cq-ring__pct strong, .dy-stats strong, .pk-stat__pct";
  const BARS = ".wed-bar i, .cq-bar i, .pk-bar i";
  function count(el) {
    const n = Array.from(el.childNodes).find((x) => x.nodeType === 3 && x.nodeValue.trim());
    if (!n) return;
    const text = n.nodeValue, m = text.match(/^(\D*)(\d[\d,]*)(\D*)$/), goal = m && Number(m[2].replace(/,/g, ""));
    if (!goal || goal < 2) return;
    const comma = m[2].includes(","), t0 = performance.now(), ms = 700;
    let last = text;
    const step = (t) => {
      if (!n.isConnected || n.nodeValue !== last) { if (!n.isConnected) n.nodeValue = text; return; } // 그 사이 다른 값으로 바뀌면 손대지 않음
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      if (k === 1) { n.nodeValue = text; return; }
      const v = Math.round(goal * (1 - Math.pow(1 - k, 4)));
      last = m[1] + (comma ? v.toLocaleString("en-US") : v) + m[3];
      n.nodeValue = last;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  let shown = "", seen = new Set();
  const eye = "IntersectionObserver" in window ? new IntersectionObserver((xs) => xs.forEach((x) => {
    if (!x.isIntersecting) return;
    eye.unobserve(x.target);
    const el = x.target, key = `${el.className || el.parentElement.className}|${el.textContent}`;
    if (seen.has(key)) return;   // 같은 화면을 다시 그린 것 — 한 번 센 숫자는 다시 세지 않음
    seen.add(key);
    if (el.matches(BARS)) el.animate({ transform: ["scaleX(0)", "scaleX(1)"], transformOrigin: ["0 50%", "0 50%"] }, { duration: 700, easing: EASE });
    else count(el);
  }), { threshold: .4 }) : null;
  document.addEventListener("jj:route", () => {
    if (!eye) return;
    if (shown !== location.hash) { shown = location.hash; seen = new Set(); }
    eye.disconnect();
    if (on()) document.querySelectorAll(`#main :is(${NUMS}, ${BARS})`).forEach((el) => eye.observe(el));
  });

  /* ---------- 3) 사진 크게 보기 ---------- */
  const VIEWS = ".ga-view__pic, .fam-zoom__pic";
  let tapped = null;
  document.addEventListener("click", (e) => {
    const box = e.target instanceof Element && e.target.closest("#main :is(a, button, figure)");
    const img = box && (e.target.closest("img") || box.querySelector("img"));
    tapped = img && img.naturalWidth ? { img, r: img.getBoundingClientRect(), t: performance.now(), round: getComputedStyle(img.closest("[class*='pic'], figure, button") || img).borderRadius } : null;
  }, true);
  new MutationObserver((xs) => xs.forEach(({ target: d }) => {
    if (d.tagName !== "DIALOG" || !d.open || !tapped || performance.now() - tapped.t > 600 || !on()) return;
    const stage = d.querySelector(VIEWS), { img, r, round } = tapped;
    tapped = null;
    if (!stage || !r.width) return;
    const s = stage.getBoundingClientRect(), k = Math.min(s.width / img.naturalWidth, s.height / img.naturalHeight);
    if (!k) return;
    const w = img.naturalWidth * k, h = img.naturalHeight * k, fly = new Image();
    fly.src = img.currentSrc || img.src;
    fly.alt = "";
    fly.className = "fx-fly";
    d.append(fly);
    const px = (x, y, a, b, c) => ({ left: `${x}px`, top: `${y}px`, width: `${a}px`, height: `${b}px`, borderRadius: c });
    stage.animate({ opacity: [0, 0, 1] , offset: [0, .7, 1] }, { duration: 340 });
    fly.animate([px(r.left, r.top, r.width, r.height, round), px(s.left + (s.width - w) / 2, s.top + (s.height - h) / 2, w, h, "0px")], { duration: 320, easing: EASE, fill: "forwards" })
      .finished.then(() => fly.animate({ opacity: [1, 0] }, { duration: 120, fill: "forwards" }).finished).catch(() => {}).finally(() => fly.remove());
  })).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["open"] });

  /* ---------- 4) 물감 점 · 종이 조각 ---------- */
  const COLORS = ["#FFE08A", "#A8C6E7", "#7FA8D6", "#FFF2B2", "#1F3A5F"];
  const rand = (a, b) => a + Math.random() * (b - a);
  function burst(x, y, big) {
    if (!on()) return;
    const box = document.createElement("div"), n = big ? 22 : 9;
    box.className = "fx-burst";
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = `left:${x}px;top:${y}px`;
    const all = [];
    if (!big) { const ring = document.createElement("b"); box.append(ring); all.push([ring, { transform: ["scale(.3)", "scale(1)"], opacity: [.9, 0] }, 420]); }
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i"), c = COLORS[i % COLORS.length];
      const a = big ? rand(-Math.PI * .92, -Math.PI * .08) : (i / n) * Math.PI * 2 + rand(-.2, .2), far = big ? rand(70, 170) : rand(20, 32);
      const dx = Math.cos(a) * far, dy = Math.sin(a) * far;
      p.style.cssText = big ? `background:${c};width:${rand(6, 9)}px;height:${rand(9, 14)}px;border-radius:2px` : `background:${c};width:6px;height:6px`;
      box.append(p);
      all.push([p, big
        ? [{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${rand(-140, 140)}deg)`, opacity: 1, offset: .45, easing: "ease-in" }, { transform: `translate(${dx * 1.15}px,${dy + 130}px) rotate(${rand(-260, 260)}deg)`, opacity: 0 }]
        : [{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.4)`, opacity: 0 }], big ? rand(1000, 1400) : 480]);
    }
    (document.querySelector("dialog[open]") || document.body).append(box);
    Promise.allSettled(all.map(([el, f, d]) => el.animate(f, { duration: d, easing: EASE, fill: "forwards" }).finished)).then(() => box.remove());
  }
  const from = (el) => { const r = el.getBoundingClientRect(); if (r.width) burst(r.left + r.width / 2, r.top + r.height / 2); };
  document.addEventListener("click", (e) => {
    const b = e.target instanceof Element && e.target.closest(".wed-check[aria-pressed='false']");
    if (b) from(b);
  }, true);
  document.addEventListener("change", (e) => { if (e.target.matches && e.target.matches("[data-pk-check]") && e.target.checked) from(e.target.closest("label") || e.target); }, true);
  // 알림(JJ.toast) — 마친 일이면 앞에 체크 표시, 새로 남겼을 때는 종이 조각
  const bar = document.getElementById("toast");
  if (bar) new MutationObserver(() => {
    const t = bar.textContent;
    bar.classList.toggle("is-ok", /(했|었|았|였|겼|뒀)어요\.?$|끝!$/.test(t) && !/못|이미|없/.test(t));
    if (/(남겼|만들었|등록했|옮겼)어요|끝!$/.test(t) && !playing()) burst(window.innerWidth / 2, window.innerHeight - 110, true);
  }).observe(bar, { childList: true });

  /* ---------- 5) 누르는 느낌 ---------- */
  let held = null;
  const lift = () => {
    if (!held) return;
    const [el, a] = held, now = getComputedStyle(el).scale;   // 눌리던 만큼에서 되돌아옴
    held = null;
    a.cancel();
    if (now !== "none") el.animate({ scale: [now, "1"] }, { duration: 180, easing: EASE });
  };
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !on() || !(e.target instanceof Element) || playing()) return;
    const el = e.target.closest("#main :is(a, button), .tabbar__item, .menu-sheet :is(a, button), .fab, dialog.sm button");
    if (!el || el.closest("dialog.kq, .kp-desk, .jj-map, [draggable='true'], [data-pg-tabs]") || getComputedStyle(el).display === "inline" || el.disabled) return;
    const w = el.offsetWidth;
    if (!w) return;
    lift();
    held = [el, el.animate({ scale: ["1", String(Math.max(.94, 1 - 8 / w))] }, { duration: 110, easing: "ease-out", fill: "forwards" })];
  }, { passive: true });
  ["pointerup", "pointercancel"].forEach((n) => document.addEventListener(n, lift, { passive: true }));

  return { way, hint, take, burst, on };
})();
