/**
 * CREW MARBLE — 캡슐을 쓸 때 뜨는 이름 · 결과 한 줄과, 움직이는 말의 꼬리(용원, 사용자 2027-01-01 「캡슐별로 연출도 넣자」). 큰 효과는 strike.js · blow.js, 뽑는 장면은 summon.js, 모양은 css/cast.css
 *   CM.cast.open({ id, who, sub, rate, snd }) 가운데 바다에 그림 · 이름 · 결과 한 줄이 뜸(판을 가리지 않음) → 잠깐 뒤 풀리는 약속
 *   CM.cast.trail(효과, 자리를 돌려주는 함수, u) 움직이는 말을 따라가는 꼬리 → 멈추는 함수 · CM.cast.say(글) 결과 한 줄 바꾸기(떠 있을 때만)
 *   한 번에 1~1.5초(사용자가 긴 컷신을 지루해함), 화면을 누르면 남은 연출을 건너뜀. 인물은 그리지 않고 원작의 기술 이름 · 무늬는 쓰지 않음.
 *   휴대폰 발열: 캔버스 한 장 · 해상도 1.5배까지 · 그릴 것이 없으면 멈춤
 */
(function (root) {
  const CM = root.CM, D = document, TAU = Math.PI * 2, SY = .574, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out = (v) => 1 - (1 - clamp(v)) ** 3, inn = (v) => clamp(v) ** 2, hump = (v) => Math.sin(Math.PI * clamp(v)), mix = (a, b, v) => a + (b - a) * v, still = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  let cv = null, q = null, W = 0, H = 0, list = [], on = false, bar = null, barT = 0, fast = false, waits = new Set(), R8 = 1, plain = false;

  /* ---------- 붓 ---------- */
  const dots = {}; const dot = (c) => dots[c] || (dots[c] = (() => { const o = D.createElement("canvas"); o.width = o.height = 64; const x = o.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(.18, c); g.addColorStop(.5, c + "66"); g.addColorStop(1, c + "00"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return o; })());
  const puffs = {}; const puff = (c) => puffs[c] || (puffs[c] = (() => { const o = D.createElement("canvas"); o.width = o.height = 64; const x = o.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, c + "e0"); g.addColorStop(.55, c + "80"); g.addColorStop(1, c + "00"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return o; })());
  const lit = (x, y, r, c, a) => { if (a <= 0 || r <= 0) return; q.globalAlpha = clamp(a); q.globalCompositeOperation = "lighter"; q.drawImage(dot(c), x - r, y - r, r * 2, r * 2); q.globalCompositeOperation = "source-over"; };
  const fog = (x, y, r, c, a) => { if (a <= 0 || r <= 0) return; q.globalAlpha = clamp(a); q.drawImage(puff(c), x - r, y - r * .7, r * 2, r * 1.4); };
  const way = (p) => { q.beginPath(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); };
  const neon = (p, c, w, a) => { if (a <= 0 || p.length < 2) return; q.lineCap = q.lineJoin = "round"; way(p); q.globalCompositeOperation = "lighter"; q.strokeStyle = c; q.globalAlpha = a * .22; q.lineWidth = w * 3.4; q.stroke(); q.globalCompositeOperation = "source-over"; q.globalAlpha = a; q.lineWidth = w * 1.5; q.stroke(); q.strokeStyle = "#fff"; q.globalAlpha = a * .95; q.lineWidth = w * .55; q.stroke(); }; // 빛나는 선
  const oval = (x, y, r, c, w, a) => { if (a <= 0 || r <= 0) return; q.beginPath(); q.ellipse(x, y, r, r * SY, 0, 0, TAU); q.strokeStyle = c; q.globalCompositeOperation = "lighter"; q.globalAlpha = a * .35; q.lineWidth = w * 3; q.stroke(); q.globalCompositeOperation = "source-over"; q.globalAlpha = a; q.lineWidth = w; q.stroke(); };
  const flame = (x, y, h, c, d, a) => { q.globalAlpha = a; for (const [k, cc] of [[1, c], [.55, d]]) { q.fillStyle = cc; q.beginPath(); q.moveTo(x, y - h * k); q.bezierCurveTo(x + h * .12 * k, y - h * .6 * k, x + h * .42 * k, y - h * .35 * k, x + h * .26 * k, y); q.quadraticCurveTo(x, y + h * .14 * k, x - h * .26 * k, y); q.bezierCurveTo(x - h * .4 * k, y - h * .3 * k, x - h * .05 * k, y - h * .5 * k, x, y - h * k); q.fill(); } };
  const ring = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n); };

  /* ---------- 꼬리: 움직이는 말을 따라가며 남는 것 ---------- */
  const TAIL = {
    flame: [26, (p, v, u) => flame(p.x + p.r * u * .5, p.y + u * .6 - v * u * 1.1, u * (1.05 - .8 * v) * (.7 + .5 * p.r2), p.r2 > .5 ? "#ff5a1c" : "#ff8f2a", "#ffe27a", 1 - v), 620],
    water: [30, (p, v, u) => { lit(p.x + p.r * u * .7, p.y + u * .5 - hump(v) * u * (.5 + p.r2), u * (.5 - .3 * v), p.r2 > .5 ? "#3a9fe0" : "#9fe0ff", 1 - v); if (p.r2 > .7) oval(p.x, p.y + u * .6, u * (.4 + 1.3 * v), "#aee6ff", u * .07, 1 - v); }, 620],
    spark: [30, (p, v, u) => lit(p.x + p.r * u * (1 + v), p.y + p.r2 * u * .8, u * (.45 - .35 * v), "#ffd93b", 1 - v), 420],
    mist: [22, (p, v, u) => fog(p.x + p.r * u * .7, p.y + u * .3, u * (.7 + .9 * v), "#d6ecef", .7 * (1 - v)), 700],
    snake: [60, null, 480], // 흰 띠가 구불구불
  };
  function tailDraw(o, now) {
    const [gap, f, life] = TAIL[o.kind], at = !o.done && o.at(); if (at && now - o.last > gap) { o.last = now; o.p.push({ x: at[0], y: at[1], t: now, r: Math.random() * 2 - 1, r2: Math.random() }); } o.p = o.p.filter((p) => now - p.t < life);
    if (f) o.p.forEach((p) => f(p, (now - p.t) / life, o.u)); else { const p = o.p.map((p, i) => [p.x + Math.sin(p.t / 60) * o.u * .35, p.y + o.u * .3]); if (at) p.push([at[0], at[1] + o.u * .3]); ring(3, (i) => neon(p.map(([x, y]) => [x, y + (i - 1) * o.u * .18]), ["#9fb6e8", "#ffffff", "#c9a6ff"][i], o.u * (.18 - .04 * i), .9)); }
    return !o.done || o.p.length > 0;
  }

  /* ---------- 돌리기 ---------- */
  function size() { const k = Math.min(1.5, root.devicePixelRatio || 1); W = innerWidth; H = innerHeight; if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); } q.setTransform(k, 0, 0, k, 0, 0); }
  function loop() {
    if (!list.length) { on = false; if (cv) cv.remove(); cv = null; return; } const now = performance.now(); size(); q.clearRect(0, 0, W, H);
    list = list.filter((o) => { q.save(); let keep; if (o.tail) keep = tailDraw(o, now); else { const v = (now - o.t0) / o.ms; keep = v < 1; if (keep && v >= 0) E[o.kind](v, o); } q.restore(); q.globalAlpha = 1; q.globalCompositeOperation = "source-over"; return keep; }); requestAnimationFrame(loop);
  }
  function add(o) { if (!cv) { cv = D.createElement("canvas"); cv.className = "cast__c"; q = cv.getContext("2d"); D.body.append(cv); } list.push(o); if (!on) { on = true; loop(); } return o; }
  const wait = (ms) => new Promise((done) => { if (fast) return done(); const w = { done: () => { clearTimeout(id); waits.delete(w); done(); } }, id = setTimeout(w.done, ms); waits.add(w); });
  const skip = () => { if (!bar) return; fast = true; list = list.filter((o) => o.tail); [...waits].forEach((w) => w.done()); CM.strike.end(); shut(); }; // 누르면 남은 연출을 건너뜀
  addEventListener("pointerdown", skip, true);
  function shut() { clearTimeout(barT); if (!bar) return; CM.strike.end(); const b = bar; bar = null; b.classList.add("is-off"); setTimeout(() => b.remove(), 200); }
  const keep = (ms) => { clearTimeout(barT); barT = setTimeout(shut, ms / R8); };
  async function open(o) {
    shut(); fast = false; R8 = o.rate || 1; plain = !!o.plain || still && still.matches; const SL = CM.stall, id = o.id, [name] = SL.HERO[id], b = bar = D.createElement("div"); b.className = `cast${o.big ? " is-big" : ""}${SL.gold(id) ? " is-gold" : SL.dark(id) ? " is-dark" : SL.evil(id) ? " is-bad" : ""}`; b.setAttribute("role", "status"); b.style.setProperty("--k", 1 / R8); b.innerHTML = `<img src="${SL.art(id)}" alt=""><div><small>${o.who || ""}</small><strong${name.length > 4 ? ' class="is-long"' : ""}>${name}</strong><p>${o.sub || SL.ITEMS[id][0]}</p></div>`; D.body.append(b); keep(o.big ? 2600 : 1900); await wait((o.ms || (o.big ? 480 : 380)) / R8); if (o.big) { b.classList.add("is-past"); await wait(110 / R8); }
  }
  function trail(kind, at, u) { if (plain || still && still.matches || D.hidden) return () => {}; const o = add({ tail: true, kind, at, u, p: [], last: 0 }); return () => { o.done = true; }; }
  const say = (t) => { if (!bar) return false; const big = bar.classList.contains("is-big"); bar.querySelector("p").innerHTML = t; if (big) bar.classList.add("is-line"); keep(1300); return true; };
  CM.cast = { open, trail, say, wait, shut, stay: (ms) => { if (bar) keep(ms * R8); } /* 긴 장면 동안 누르면 건너뛰기가 살아 있게 */, get on() { return !!bar; } };
})(globalThis);
