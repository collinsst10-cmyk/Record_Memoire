/**
 * PLAY › 주얼 컬렉터 — 소리 · 날아가는 보석 · 말풍선 (JJ.jewelFx)
 * (사용자 2026-12-22 「밤동안 작업해놓으면 좋은거 다 해놔」 → 컬렉터: 효과음 · 연출 · 둘이 할 때의 재미)
 * ---------------------------------------------------------
 * 소리는 캐피탈 딜과 같은 실제 녹음(Kenney CC0, assets/audio/capital/sfx — 출처는 그 폴더 README)을 겹쳐 만듦.
 * 코드로 합성한 소리는 사용자가 싫어해서 쓰지 않음(파일을 못 읽으면 조용히). 끄기는 이 게임 메뉴의 「소리」(이 기기에만).
 * 원칙: 보석은 하나씩 「짤랑 · 짤랑 · 짤랑」(하나 더할수록 살짝 높게), 카드는 「휙 → 탁」, 점수 카드는 「칭」을 더함,
 *       귀빈 · 승패만 크게, 남이 한 일은 테이블 건너편 소리(작고 먹먹하게).
 * 아이폰은 손가락을 뗀 순간(touchend · click)에만 소리를 깨울 수 있어서 그때 깨움.
 * 연출(fly · pop · bubble)은 transform · opacity 만 — 움직임 줄이기면 건너뜀. 판정 · 저장과 무관.
 */
window.JJ = window.JJ || {};
JJ.jewelFx = (function () {
  "use strict";
  const DIR = "assets/audio/capital/sfx/", KEY = "jj.jewel.sound";
  const FILES = ["clink-1", "clink-2", "chips-1", "chips-2", "chips-3", "ching", "sparkle", "place-1", "place-2", "place-3", "place-4",
    "slide-1", "slide-2", "slide-3", "slide-4", "paper", "latch", "bell", "glass", "jingle-set", "jingle-win", "jingle-lose", "jingle-warn",
    "jingle-start", "coins-in", "coins-out", "tick", "error", "pluck", "fan", "shuffle", "wood-heavy-1", "wood-heavy-2", "metal", "grab"];
  const BUF = {};
  let ctx = null, master = null, far = null, loaded = "";
  let on = (() => { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } })();
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ac() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400; lp.Q.value = 0.5;
    far = ctx.createGain(); far.gain.value = 0.5; far.connect(lp).connect(master);
    load();
    return ctx;
  }
  function load() {
    if (loaded) return; loaded = "loading";
    let left = FILES.length;
    FILES.forEach((n) => fetch(DIR + n + ".mp3").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
      .then((b) => { BUF[n] = b; }, () => {}).then(() => { if (--left === 0) loaded = "ok"; }));
  }
  let armed = false;
  function wake() {
    if (!armed || !on) return;
    const c = ac(); if (!c) return;
    if (c.state !== "running") { c.resume().catch(() => {}); try { const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start(0); } catch (e) {} }
  }
  ["touchend", "click", "keydown"].forEach((ev) => window.addEventListener(ev, wake, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ctx && armed && ctx.state !== "running") ctx.resume().catch(() => {}); });

  // 한 겹: 파일(여럿이면 아무거나) · 크기 · 몇 초 뒤 · 높이(±4% 흔들림)
  function hit(names, vol, at, rate, bus) {
    const list = [].concat(names).filter((n) => BUF[n]); if (!list.length) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = BUF[list[Math.floor(Math.random() * list.length)]];
    src.playbackRate.value = (rate || 1) * (0.96 + Math.random() * 0.08);
    g.gain.value = vol;
    src.connect(g).connect(bus || master);
    src.start(ctx.currentTime + (at || 0) + 0.005);
  }
  const CLINK = ["clink-1", "clink-2"], CHIPS = ["chips-1", "chips-2", "chips-3"], PLACE = ["place-1", "place-2", "place-3", "place-4"],
    SLIDE = ["slide-1", "slide-2", "slide-3", "slide-4"], HEAVY = ["wood-heavy-1", "wood-heavy-2"];

  // 이름 → 녹음 겹. o = 상황(보석 수 · 점수 등), b = 건너편이면 far
  const REC = {
    tap: (o, b) => hit("tick", 0.28, 0, 1, b),
    // 은행에서 보석을 고를 때: 고른 개수만큼 조금씩 높게(1 · 2 · 3)
    sel: (o, b) => hit(CLINK, 0.32, 0, 1 + 0.1 * ((o && o.n) || 1), b),
    unsel: (o, b) => hit(CLINK, 0.22, 0, 0.82, b),
    take: (o, b) => { const n = (o && o.n) || 3; for (let i = 0; i < n; i++) hit(CLINK, 0.5, i * 0.085, 1 + i * 0.07, b); hit(CHIPS, 0.32, n * 0.085 + 0.04, 1.05, b); },
    pair: (o, b) => { hit(CLINK, 0.55, 0, 0.98, b); hit(CLINK, 0.55, 0.075, 0.98, b); hit(CHIPS, 0.4, 0.16, 0.95, b); },
    // 찜: 카드를 끌어와 엎어 둠 + 황금 「칭」
    reserve: (o, b) => { hit(SLIDE, 0.45, 0, 1, b); hit("paper", 0.4, 0.09, 1, b); if (o && o.gold) { hit("ching", 0.55, 0.2, 1.08, b); hit("sparkle", 0.2, 0.22, 1, b); } },
    // 사기: 휙 → 탁(3단계는 묵직하게) · 점수가 있으면 칭 · 공짜로 사면 반짝 + 유리 「띵」
    buy: (o, b) => {
      o = o || {};
      hit(SLIDE, 0.45, 0, 1.05, b); hit(PLACE, 0.75, 0.11, o.t === 3 ? 0.88 : 1, b);
      if (o.t === 3) hit(HEAVY, 0.3, 0.11, 1, b);
      if (o.p) { hit("ching", 0.35 + Math.min(0.4, o.p * 0.08), 0.2, 1 + Math.min(0.2, o.p * 0.03), b); hit("sparkle", 0.18 + o.p * 0.04, 0.22, 1, b); }
      if (o.free) { hit("glass", 0.4, 0.24, 1.1, b); hit("sparkle", 0.3, 0.26, 1.15, b); }
    },
    // 낸 보석이 은행으로 돌아감: 적으면 짤랑 몇 번, 많으면 와르르
    pay: (o, b) => { const n = (o && o.n) || 0; if (!n) return; if (n >= 5) hit("coins-out", 0.4, 0, 1.05, b); else for (let i = 0; i < n; i++) hit(CLINK, 0.25, i * 0.06, 0.9 - i * 0.03, b); },
    deal: (o, b) => hit(SLIDE, 0.3, 0, 0.85, b),
    discard: (o, b) => { hit(CHIPS, 0.45, 0, 0.95, b); hit("coins-out", 0.3, 0.08, 1, b); },
    patron: (o, b) => { hit("bell", 0.5, 0, 1, b); hit("jingle-set", 0.6, 0.14, 1, b); hit("sparkle", 0.35, 0.2, 1, b); hit(CHIPS, 0.3, 0.6, 1.1, b); },
    near: (o, b) => hit("glass", 0.3, 0, 1.3, b),          // 귀빈이 거의 다 옴(두 장 남음)
    turn: (o, b) => { hit("glass", 0.42, 0, 1, b); hit("metal", 0.12, 0.02, 1.4, b); },   // 내 차례: 맑은 띵
    last: (o, b) => hit("jingle-warn", 0.55, 0, 1, b),
    start: (o, b) => { hit("shuffle", 0.5, 0, 1, b); hit("fan", 0.5, 0.35, 1, b); hit("jingle-start", 0.45, 0.7, 1, b); },
    win: (o, b) => { hit("jingle-win", 0.8, 0, 1, b); [0.4, 0.52, 0.64, 0.76, 0.88].forEach((t, i) => hit(CLINK, 0.35, t, 1 + i * 0.06, b)); hit("coins-in", 0.5, 1, 1, b); },
    lose: (o, b) => hit("jingle-lose", 0.65, 0, 1, b),
    emote: (o, b) => hit("pluck", 0.42, 0, 1, b),
    open: (o, b) => hit(SLIDE, 0.22, 0, 1.25, b),          // 카드 크게 보기
    no: (o, b) => hit("error", 0.3, 0, 0.9, b),
    count: (o, b) => hit(CLINK, 0.2, 0, 1.3 + Math.random() * 0.2, b),   // 점수가 올라가며 짤랑
  };
  const last = {};
  function play(name, o) {
    armed = true;
    if (!on || !REC[name]) return;
    const c = ac(); if (!c) return;
    if (c.state !== "running") { wake(); if (c.state !== "running") return; }
    if (loaded !== "ok" && !Object.keys(BUF).length) return;
    if (last[name] && c.currentTime - last[name] < 0.06) return;
    last[name] = c.currentTime;
    try { REC[name](o, o && o.far ? far : null); } catch (e) {}
  }

  /* ---------- 연출 ---------- */
  // 한 점(요소의 가운데)
  const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  // html 조각을 from(사각형) 에서 to(사각형) 로 포물선을 그리며 날림. 끝나면 지움.
  function fly(layer, html, from, to, o) {
    o = o || {};
    if (!layer || !from || !to || calm()) return null;
    const a = mid(from), z = mid(to);
    const el = document.createElement("div");
    el.className = "jw-fly" + (o.cls ? " " + o.cls : "");
    el.innerHTML = html;
    const w = o.w || from.width, h = o.h || from.height;
    el.style.cssText = `left:${a.x - w / 2}px;top:${a.y - h / 2}px;width:${w}px;height:${h}px`;
    layer.appendChild(el);
    const dx = z.x - a.x, dy = z.y - a.y, lift = o.lift == null ? Math.min(90, Math.hypot(dx, dy) * 0.28) : o.lift, s1 = o.s1 || 1, s2 = o.s2 == null ? Math.max(0.35, Math.min(1, (to.width || w) / w)) : o.s2;
    const anim = el.animate([
      { transform: `translate(0,0) scale(${s1})`, opacity: o.fadeIn ? 0 : 1, offset: 0 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - lift}px) scale(${(s1 + s2) / 2 * (o.pop || 1.08)}) rotate(${o.spin || 0}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s2})`, opacity: o.fadeOut === false ? 1 : 0.85, offset: 1 },
    ], { duration: o.dur || 520, delay: o.delay || 0, easing: "cubic-bezier(.45,.05,.35,1)", fill: "both" });
    anim.onfinish = () => { el.remove(); if (o.done) o.done(); };
    return anim;
  }
  // 어떤 요소 위로 떠오르는 글자(+3 같은 것)
  function pop(layer, target, html, o) {
    if (!layer || !target || calm()) return;
    const r = target.getBoundingClientRect(), el = document.createElement("div");
    el.className = "jw-popn" + (o && o.cls ? " " + o.cls : "");
    el.innerHTML = html;
    el.style.left = r.left + r.width / 2 + "px"; el.style.top = r.top + r.height * 0.3 + "px";
    layer.appendChild(el);
    el.animate([{ transform: "translate(-50%,-30%) scale(.6)", opacity: 0 }, { transform: "translate(-50%,-90%) scale(1.15)", opacity: 1, offset: 0.25 }, { transform: "translate(-50%,-150%) scale(1)", opacity: 0 }],
      { duration: 1300, delay: (o && o.delay) || 0, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" }).onfinish = () => el.remove();
  }
  // 요소를 한 번 통 튀게(받는 쪽이 「받았다」)
  function bump(el, delay) {
    if (!el || calm()) return;
    el.animate([{ transform: "scale(1)" }, { transform: "scale(1.16)" }, { transform: "scale(1)" }], { duration: 300, delay: delay || 0, easing: "ease-out" });
  }
  // 빛 알갱이가 사방으로 튐(카드가 내려앉은 자리)
  function burst(layer, target, color, n) {
    if (!layer || !target || calm()) return;
    const c = mid(target.getBoundingClientRect());
    for (let i = 0; i < (n || 8); i++) {
      const el = document.createElement("i"), a = (i / n) * Math.PI * 2 + Math.random() * 0.6, d = 26 + Math.random() * (n > 10 ? 70 : 34);
      el.className = "jw-spk"; el.style.cssText = `left:${c.x}px;top:${c.y}px;--c:${color}`;
      layer.appendChild(el);
      el.animate([{ transform: "translate(-50%,-50%) scale(1.2)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2)`, opacity: 0 }],
        { duration: 480 + Math.random() * 320, easing: "cubic-bezier(.1,.7,.3,1)", fill: "both" }).onfinish = () => el.remove();
    }
  }
  // 말풍선(감정 표현) — target 근처에 2.6초
  function bubble(layer, target, text, below) {
    if (!layer || !target) return;
    const r = target.getBoundingClientRect(), el = document.createElement("div");
    el.className = "jw-bub" + (below ? " is-below" : "");
    el.textContent = text;
    layer.appendChild(el);
    const W = layer.clientWidth || innerWidth, bw = Math.min(220, el.offsetWidth || 120);
    el.style.left = Math.max(8, Math.min(W - bw - 8, r.left + r.width / 2 - bw / 2)) + "px";
    el.style.top = (below ? r.bottom + 8 : r.top - (el.offsetHeight || 40) - 8) + "px";
    el.style.setProperty("--ax", Math.max(14, Math.min(bw - 14, r.left + r.width / 2 - parseFloat(el.style.left))) + "px");
    if (!calm()) el.animate([{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1.06)", opacity: 1, offset: 0.6 }, { transform: "scale(1)", opacity: 1 }], { duration: 260, easing: "ease-out" });
    setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 300); }, 2600);
  }
  // 숫자를 a → b 로 세어 올림(점수판)
  function count(el, a, b, ms) {
    if (!el) return;
    if (calm() || a === b) { el.textContent = b; return; }
    const t0 = performance.now(), d = ms || 700;
    let lastV = a;
    const step = (t) => { const k = Math.min(1, (t - t0) / d), v = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))); el.textContent = v; if (v !== lastV) { lastV = v; play("count"); } if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  return {
    play, fly, pop, bump, burst, bubble, count, calm,
    on: () => on,
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} if (on) { armed = true; wake(); play("tap"); } return on; },
    // 감정 표현 말(고정 8개 — 자유 입력 없음)
    EMOTES: ["잘했어!", "앗, 그거 내 거야", "음… 고민 중", "한 수 배웠어", "운이 좋은데?", "이번엔 내가 이긴다", "고마워 :)", "빨리 와~"],
  };
})();
