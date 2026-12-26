/**
 * CREW MARBLE — 마카오 연출(canvas 두 장): 던진 주사위 · 지폐 뭉치 · 불꽃. 언제 무엇을 할지는 macau.js 가 정하고, 여기서는 그리기만 함
 * 뒤 장(.mc__cb) = 탁자에 놓인 돈과 창밖 불꽃(버튼 뒤), 앞 장(.mc__cf) = 날아다니는 돈과 주사위(버튼 앞)
 * 주사위: 정육면체를 진짜로 돌려서 여섯 면(effects/dice-face.webp)을 비춘 모습. 끝 눈에서 거꾸로 셈해 늘 정해진 눈으로 섬.
 *   던져 올라감 → 두 번 튐 → 모서리를 딛고 두 번 구름 → 마지막 모서리에서 멈칫하다 넘어감(걸린 돈이 클수록 오래)
 * 돈: 원화 지폐 뭉치. 날 때 effects/cash.webp(22.5도씩 한 바퀴 16칸), 놓이면 cash-stack.webp(두 방향). 맞힐 때마다 탁자에 쌓이고, 틀리면 쓸려 나감
 */
(function (root) {
  const CM = root.CM, A = CM.assets, TAU = Math.PI * 2, Q = Math.PI / 2, RAD = Math.PI / 180, S2 = Math.SQRT1_2, SE = Math.sin(35 * RAD), CE = Math.cos(35 * RAD);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, now = () => performance.now(), mix = (a, b, u) => a + (b - a) * u, lim = (x) => Math.max(0, Math.min(1, x));
  const img = {}, load = (k, src) => { if (!img[k]) { img[k] = new Image(); img[k].src = src; } return img[k]; }, ready = (i) => i && i.complete && i.naturalWidth;
  let host = null, cb, cf, b, f, W = 0, H = 0, em = 14, dpr = 1, low = false, jobs = [], pot = [], plan = [], going = 0, dirty = true, gen = 0, many = 1; // many 판돈 크기에 따른 뭉치 수의 배

  /* ---------- 틀 ---------- */
  function mount(a, seed, lv, big = many) {
    if (!cb) { [cb, cf] = ["mc__cb", "mc__cf"].map((c) => { const e = document.createElement("canvas"); e.className = c; e.setAttribute("aria-hidden", "true"); return e; }); b = cb.getContext("2d"); f = cf.getContext("2d"); addEventListener("resize", () => { if (host && host.isConnected) { size(); lay(); } }); }
    load("cash", A.cash); load("face", A.diceFace); load("stack", A.cashStack).onload = () => { dirty = true; kick(); };
    try { low = localStorage.getItem("cm.gfx") === "low"; } catch (e) { low = false; }
    if (big !== many) { many = big; mount.key = null; } const fresh = host !== a || !cb.isConnected; host = a; cb.style.backgroundImage = ""; a.prepend(cb); a.append(cf); if (fresh) stop();
    size(); if (fresh || mount.key !== seed) { mount.key = seed; lay(seed, lv); } else if (lv != null && pot.length !== plan.filter((c) => c.lv <= lv).length) { pot = plan.filter((c) => c.lv <= lv); dirty = true; } kick();
  }
  function size() {
    W = host.clientWidth; H = host.clientHeight; dpr = Math.min(low ? 1.5 : 2, devicePixelRatio || 1); em = parseFloat(getComputedStyle(host).fontSize);
    for (const c of [cb, cf]) { const w = Math.round(W * dpr), h = Math.round(H * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } } dirty = true;
  }
  function stop() { gen++; jobs = []; if (f) f.clearRect(0, 0, cf.width, cf.height); }
  function add(ms, draw, { delay = 0, back = false, end } = {}) { jobs.push({ t0: now() + delay, ms, draw, back, end }); kick(); }
  function kick() { if (!going) going = requestAnimationFrame(loop); }
  function loop() {
    going = 0; if (!host || !host.isConnected) { jobs = []; return; } const t = now(), done = [];
    f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, W, H); const back = jobs.some((j) => j.back); if (back || dirty) { b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, W, H); drawPot(); }
    jobs = jobs.filter((j) => { const u = (t - j.t0) / j.ms; if (u < 0) return true; const c = j.back ? b : f; c.save(); j.draw(c, Math.min(1, u)); c.restore(); if (u >= 1) { if (j.end) done.push(j.end); if (j.back) dirty = true; return false; } return true; });
    dirty = back && !jobs.some((j) => j.back); done.forEach((e) => e()); if (jobs.length || dirty) kick();
  }
  // 닫히는 창(feel.js 가 글자로 베껴 둠)에는 canvas 가 비어 있으므로 돈 그림을 배경으로 남겨 둠
  function freeze() { if (!cb || !pot.length) return; try { const c = document.createElement("canvas"); c.width = Math.round(W); c.height = Math.round(H); c.getContext("2d").drawImage(cb, 0, 0, c.width, c.height); cb.style.background = `url(${c.toDataURL("image/webp", .8)}) 0 0 / 100% 100%`; } catch (e) { /* 없어도 됨 */ } }

  /* ---------- 돈 ---------- */
  const table = () => { const k = Math.max(W / 1920, H / 1080); return { x: W / 2, y: H - 235 * k, rx: 860 * k, ry: 122 * k }; }; // 배경 그림의 탁자 천
  const COUNT = [4, 8, 18, 46], TH = .5, rad = () => em * 1.75; // rad 뭉치 길이의 절반쯤, TH 한 뭉치의 두께(rad 기준)
  const cashAt = (c, x, y, r, fr, rot = 0) => { if (!ready(img.cash)) return; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(img.cash, (((fr % 16) + 16) % 16 | 0) * 160, 0, 160, 160, -r * 1.02, -r * 1.02, r * 2.04, r * 2.04); c.restore(); };
  const lieAt = (c, x, y, r, side) => { if (ready(img.stack)) c.drawImage(img.stack, side * 200, 0, 200, 200, x - r * 1.12, y - r * 1.12, r * 2.24, r * 2.24); };
  // 단계마다 어디에 몇 뭉치가 쌓일지 미리 정함(같은 판이면 다시 그려도 같은 자리). 가까이 떨어진 뭉치는 위로 얹힘
  function lay(seed = mount.key, lv = pot.length ? Math.max(...pot.map((c) => c.lv)) : 0) {
    let h = 7; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193); const R = () => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^= h >>> 15) >>> 0) / 4294967296; }, G = () => (R() + R() + R() - 1.5) / 1.5;
    const T = table(), r = rad(); plan = [];
    COUNT.forEach((n, l) => { for (let i = 0; i < n * many * (low ? .55 : 1); i++) {
      const side = i % 2 ? 1 : -1, far = l && R() < [0, .15, .35, .55][l]; let x, y;
      if (far) { x = l === 3 && R() < .55 ? side * (.2 + R() * .42) : side * (.45 + R() * .3); y = l === 3 ? -.75 + R() * 1.6 : .55 + R() * .35; } else { x = side * (.79 + G() * (.05 + l * .025)); y = .02 + G() * (.16 + l * .1); }
      const m = Math.hypot(x, y); if (m > .9) { x *= .9 / m; y *= .9 / m; }
      const c = { lv: l, x: T.x + x * T.rx, y: T.y + y * T.ry, z: 0, side: R() < .5 ? 0 : 1, turn: R() < .5 ? 1 : -1, r: R() }, near = plan.find((o) => o.top && Math.hypot(o.x - c.x, (o.y - c.y) / .57) < r * 1.25);
      if (near && near.z < r * TH * 3.5) { near.top = false; c.x = near.x + (R() - .5) * r * .14; c.y = near.y + (R() - .5) * r * .08; c.z = near.z + r * TH; if (c.r < .8) c.side = near.side; } c.top = true; plan.push(c); // 가까우면 그 위에 반듯하게 얹음
    } }); pot = plan.filter((c) => c.lv <= lv); dirty = true; kick();
  }
  function drawPot() {
    const r = rad(); pot.sort((p, q) => p.y - q.y || p.z - q.z); b.fillStyle = "#2b040b70"; pot.forEach((c) => { if (!c.z) { b.beginPath(); b.ellipse(c.x + r * .12, c.y + r * .34, r * 1.02, r * .56, 0, 0, 7); b.fill(); } }); pot.forEach((c) => lieAt(b, c.x, c.y - c.z, r, c.side));
  }
  // 한 뭉치가 (x0, y0)에서 솟아 제자리에 떨어짐: 돌면서 날고, 털썩 닿아 한 번 작게 들썩이고 누움
  function toss(c, x0, y0, ms, up, delay, hit) {
    const g = gen, r = rad(), A1 = .8, turns = c.turn * (1 + Math.round(c.r)), end = c.side ? .5 : -.5;
    add(ms, (q, u) => {
      const v = u < A1 ? u / A1 : (u - A1) / (1 - A1), fly = u < A1, x = mix(x0, c.x, fly ? v * .97 : .97 + v * .03), y = mix(y0, c.y - c.z, fly ? v : 1) - 4 * v * (1 - v) * (fly ? up : r * .3), s = 1 + .22 * Math.sin(Math.PI * Math.min(1, u / A1));
      if (fly) { q.globalAlpha = .28 * v; q.fillStyle = "#2b040b"; q.beginPath(); q.ellipse(x, mix(y0, c.y, v) + r * .3, r * (.6 + .4 * v), r * .5, 0, 0, 7); q.fill(); q.globalAlpha = 1; }
      if (fly) cashAt(q, x, y, r * s, 3 + turns * 16 * (1 - v), mix(end * 4 * (c.r - .5), end, v)); else lieAt(q, x, y, r, c.side);
    }, { delay, end: () => { if (g !== gen) return; pot.push(c); dirty = true; if (hit) hit(); kick(); } });
  }
  // 낱장 지폐: 뭉치가 튀는 틈으로 흩날려 천천히 내려옴(좌우로 흔들리며 뒤집힘)
  function note(x0, y0, far, k, delay) {
    const w = rad() * .62, h = w * .5, x1 = x0 + far * em * 24, top = y0 - em * (9 + Math.random() * 7), ph = Math.random() * TAU, n = 2 + Math.random() * 2; if (!ready(img.cash)) return;
    add((2100 + Math.random() * 700) / k, (q, u) => {
      const e = 1 - (1 - Math.min(1, u / .3)) ** 2, f1 = Math.max(0, (u - .22) / .78), x = mix(x0, x1, 1 - (1 - u) ** 2.2) + Math.sin(ph + u * TAU * n) * em * 1.5 * f1, y = mix(y0, top, e) + f1 ** 1.25 * em * 22, c = Math.cos(ph + u * TAU * n * 1.6); q.globalAlpha = Math.min(1, (1 - u) * 6);
      q.translate(x, y); q.rotate(Math.sin(ph + u * TAU * n) * .7); q.transform(1, c * .25, 0, Math.max(.12, Math.abs(c)), 0, 0); q.fillStyle = c > 0 ? "#bfe6c6" : "#93cba2"; q.fillRect(-w, -h, w * 2, h * 2); q.strokeStyle = "#2f8a5b"; q.lineWidth = w * .06; q.strokeRect(-w * .9, -h * .8, w * 1.8, h * 1.6); q.fillStyle = "#2f8a5b"; q.beginPath(); q.arc(0, 0, h * .46, 0, 7); q.fill(); q.fillStyle = "#e9f8ea"; q.font = `700 ${h * .62}px sans-serif`; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText("₩", 0, h * .04);
    }, { delay });
  }
  function spark(x, y, s, delay) { add(380, (q, u) => { const k = Math.sin(u * Math.PI) * s; q.globalCompositeOperation = "lighter"; q.translate(x, y); q.rotate(u * .8); q.fillStyle = "#fff6cf"; q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? k * .14 : k; q.lineTo(Math.cos(a) * d, Math.sin(a) * d); } q.fill(); }, { delay }); }
  function glow(x, y, r, col, ms, delay = 0) { add(ms, (q, u) => { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "#0000"); q.globalCompositeOperation = "lighter"; q.globalAlpha = (1 - u) * (1 - u); q.fillStyle = g; q.fillRect(x - r, y - r, r * 2, r * 2); }, { delay }); }
  function wave(x, y, r, ms) { add(ms, (q, u) => { const e = 1 - (1 - u) ** 3; q.translate(x, y); q.scale(1, .4); const g = q.createRadialGradient(0, 0, r * e * .55, 0, 0, r * e + 1); g.addColorStop(0, "#ffb95a00"); g.addColorStop(.86, "#ffcf8a"); g.addColorStop(1, "#ffcf8a00"); q.globalCompositeOperation = "lighter"; q.globalAlpha = (1 - u) ** 2 * .75; q.fillStyle = g; q.beginPath(); q.arc(0, 0, r * e + 1, 0, 7); q.fill(); }); }
  // 창밖 밤하늘의 불꽃
  function firework(x, y, s, col, delay) {
    const n = 44, P = Array.from({ length: n }, (_, i) => [i / n * TAU + Math.random() * .1, .55 + Math.random() * .45]);
    add(1250, (q, u) => { q.globalCompositeOperation = "lighter"; const e = 1 - (1 - u) ** 3; q.lineCap = "round"; P.forEach(([a, d], i) => { q.globalAlpha = (1 - u) * (u > .6 && i % 2 ? Math.random() : 1); q.strokeStyle = i % 3 ? col : "#fff3cf"; q.lineWidth = em * .16 * (1 - u * .6); const g = u * u * s * .45, r1 = s * d * e, r0 = s * d * Math.max(0, e - .16 * (1 - u)); q.beginPath(); q.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 + g * .8); q.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 + g); q.stroke(); }); }, { delay, back: true });
    glow(x, y, s * .8, col, 420, delay);
  }
  // 맞힌 순간. lv 1~3 · at 주사위 가운데 · k 빠르기 · hit 뭉치가 떨어지는 소리
  function boom(lv, k, hit) {
    if (!host || still) { pot = plan.filter((c) => c.lv <= lv); dirty = true; kick(); return; }
    const [x, y] = middle(), R = Math.random, up = em * [0, 9, 13, 17][lv], list = plan.filter((c) => c.lv === lv);
    glow(x, y, em * [0, 13, 22, 40][lv], ["", "#ffcf6bb0", "#ffd27ad0", "#ffe6a8"][lv], [0, 420, 560, 760][lv] / k); wave(x, y + em, em * [0, 13, 22, 36][lv], 620 / k, lv * .8);
    const span = [0, 160, 420, 1150][lv]; list.forEach((c, i) => toss(c, x + (R() - .5) * em * 3, y, (820 + c.r * 260 + lv * 60) / k, up * (.55 + R() * .55), (i / list.length) * span / k, i % (lv === 3 ? 7 : 5) === 0 ? hit : 0));
    for (let i = 0; i < (low ? 0 : [0, 5, 16, 46][lv]); i++) note(x, y, R() * 2 - 1, k, R() * [0, 120, 350, 1500][lv] / k);
    // 화면 쪽으로 튀어나오는 큰 뭉치
    for (let i = 0; i < [0, 0, 5, 14][lv]; i++) { const a = -Math.PI * (.08 + .84 * R()), d = em * (26 + R() * 16), t = (R() - .5) * 5, sp = R() * 16; add((760 + R() * 300) / k, (q, u) => { const e = u * (1.15 - .15 * u), s = 1 + e * e * (2.2 + lv * .6); q.globalAlpha = Math.min(1, (1 - u) * 5); cashAt(q, x + Math.cos(a) * d * e, y + Math.sin(a) * d * .62 * e + e * e * em * 9, rad() * s, sp + u * 30, t * u); }, { delay: (lv === 3 ? R() * 1100 : R() * 160) / k }); }
    for (let i = 0; i < (low ? 0 : [0, 6, 14, 40][lv]); i++) { const c = plan[(R() * plan.filter((p) => p.lv <= lv).length) | 0]; spark(c.x + (R() - .5) * em * 2, c.y - c.z - em * .3, em * (.9 + R() * .9), (600 + R() * [0, 500, 900, 2000][lv]) / k); }
    if (lv === 3) for (let i = 0; i < (low ? 3 : 8); i++) firework(W / 2 + (i % 2 ? 1 : -1) * W * (.04 + R() * .3), H * (.12 + R() * .2), em * (5 + R() * 4), ["#ffcf5a", "#ff6f8f", "#7fc8ff", "#c79bff"][i % 4], (120 + i * 250) / k);
  }
  // 틀림: 놓인 돈이 양옆으로 쓸려 나감
  function sweep(k) { const l = pot; pot = []; dirty = true; if (still) return kick(); const r = rad(); l.forEach((c) => { const s = c.x < W / 2 ? -1 : 1; add((420 + c.r * 200) / k, (q, u) => { const e = u * u; q.globalAlpha = 1 - e * .7; q.translate(c.x + s * e * W * .34, c.y - c.z + e * em * 2); q.rotate(s * e * .8); lieAt(q, 0, 0, r, c.side); }, { delay: c.r * 140 / k }); }); }
  const middle = () => { const o = host.querySelector(".mc__o"); return [o.offsetLeft + offs(o)[0] + o.offsetWidth / 2, offs(o)[1] + o.offsetTop + o.offsetHeight / 2]; };
  function offs(e) { let x = 0, y = 0; for (let p = e.offsetParent; p && p !== host; p = p.offsetParent) { x += p.offsetLeft; y += p.offsetTop; } return [x, y]; } // 화면을 당기는 중(transform)에도 자리가 흔들리지 않게 rect 대신 offset

  /* ---------- 주사위 ---------- */
  const mul = (a, c) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * c[j] + a[i * 3 + 1] * c[3 + j] + a[i * 3 + 2] * c[6 + j]); return o; };
  const rx = (t) => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rz = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const END = [rx(0), rx(-Q), rz(Q), rz(-Q), rx(Q), rx(Math.PI)]; // n 이 위로 온 모습(dice.webp 첫 줄과 같음, scripts/marble/diceart.js)
  // 면: [눈, 바깥 방향, 그림의 오른쪽, 그림의 아래]
  const FACE = [[3, [1, 0, 0], [0, 0, -1], [0, -1, 0]], [4, [-1, 0, 0], [0, 0, 1], [0, -1, 0]], [1, [0, 1, 0], [1, 0, 0], [0, 0, 1]], [6, [0, -1, 0], [1, 0, 0], [0, 0, -1]], [2, [0, 0, 1], [1, 0, 0], [0, -1, 0]], [5, [0, 0, -1], [-1, 0, 0], [0, -1, 0]]];
  const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], flat = (v) => [(v[0] - v[2]) * S2, (v[0] + v[2]) * S2 * SE - v[1] * CE], LN = Math.hypot(.6, 3, 1.7);
  function cube(q, m, x, y, L, alpha = 1) {
    const vis = FACE.map(([n, N, U, V]) => { const w = app(m, N); return { n, w, see: (w[0] + w[2]) * S2 * CE + w[1] * SE, c: flat(w), u: flat(app(m, U)), v: flat(app(m, V)) }; }).filter((s) => s.see > .01);
    q.save(); q.globalAlpha = alpha; q.lineJoin = "round"; q.lineWidth = L * .11;
    for (const s of vis) { const l = 1.9 * (.5 + .5 * s.w[1] * .5 + .25) * 1 + 2.1 * Math.max(0, (-.6 * s.w[0] + 3 * s.w[1] + 1.7 * s.w[2]) / LN); s.dim = 1 - Math.min(1, Math.max(.42, l / 3.7)) ** .4545; const e = Math.round(214 * (1 - s.dim)); q.fillStyle = q.strokeStyle = `rgb(${e},${Math.round(e * .86)},${Math.round(e * .6)})`; q.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.lineTo(x + L * (s.c[0] * .5 + (s.u[0] * i + s.v[0] * j) * .445) * .985, y + L * (s.c[1] * .5 + (s.u[1] * i + s.v[1] * j) * .445) * .985); q.closePath(); q.fill(); q.stroke(); }
    if (ready(img.face)) for (const s of vis) { const k = L / 192; q.save(); q.transform(s.u[0] * k, s.u[1] * k, s.v[0] * k, s.v[1] * k, x + L * .5 * (s.c[0] - s.u[0] - s.v[0]), y + L * .5 * (s.c[1] - s.u[1] - s.v[1])); q.drawImage(img.face, (s.n - 1) * 192, 0, 192, 192, 0, 0, 192, 192); q.globalAlpha = alpha * s.dim; q.fillStyle = "#2a1c08"; q.beginPath(); q.roundRect(0, 0, 192, 192, 21); q.fill(); q.restore(); }
    q.restore();
  }
  const moved = (d) => .5 - S2 * Math.cos((d + 45) * RAD); // 모서리를 딛고 d 도 넘어갔을 때 가운데가 나아간 거리(변의 길이 = 1)
  const tip = (p, hang) => { const a = hang ? .22 : .5, c = hang ? .74 : .5; return p < a ? .5 * (1 - (1 - p / a) ** 2) : p < c ? .5 + .035 * Math.sin((p - a) / (c - a) * TAU * 1.5) * (1 - (p - a) / (c - a) * .4) : .5 + .5 * ((p - c) / (1 - c)) ** 2; }; // 넘어가는 정도 0~1. hang 이면 모서리 위에서 멈칫
  // els 자리 둘 · v 눈 둘 · lv 단계 · side 던지는 쪽(-1 왼쪽, 1 오른쪽) · on(이름, 세기) 소리와 화면
  function roll(els, v, lv, side, k, on) {
    return new Promise((ok) => {
      const g = gen, L = els[0].offsetWidth / 2.2, d = side < 0 ? [0, 0, -1] : [-1, 0, 0], turn = side < 0 ? (a) => rx(a) : (a) => rz(-a), tense = [0, .16, .5, .95][lv], last = side < 0 ? els.length - 1 : 0; let left = els.length; // 나아가는 쪽 주사위가 나중에 섬
      els.forEach((el, i) => {
        const o = offs(el), X = o[0] + el.offsetLeft + el.offsetWidth / 2, Y = o[1] + el.offsetTop + el.offsetHeight / 2, late = i === last, D = late ? .1 : 0, T = [.46, .8, 1.0, 1.2, late ? 1.5 + tense : 1.42].map((t) => t), all = T[4] + .2, w = [470 + i * 60, 200 + i * 25, 100], far = [1.6, .95 + i * .1];
        const sx = W / 2 + side * W * .3 + (els.length < 2 ? 0 : i ? 1 : -1) * L * .7, sy = H + L * 1.6; let step = 0;
        const at = (t) => {
          let ph, rest, hop = 0, yaw = 0, s, x, y; const seg = (a, c) => (t - a) / (c - a);
          if (t < T[0]) { const u = lim(t / T[0]); ph = 180 + w[2] + w[1] + w[0] * (1 - u); rest = 2 + far[1] + far[0]; yaw = mix(230, 70, u); hop = 4 * u * (1 - u) * 2.5; } else if (t < T[1]) { const u = seg(T[0], T[1]); ph = 180 + w[2] + w[1] * (1 - u); rest = 2 + far[1] + far[0] * (1 - u); yaw = mix(70, 22, u); hop = 4 * u * (1 - u) * 1.15; } else if (t < T[2]) { const u = seg(T[1], T[2]); ph = 180 + w[2] * (1 - u); rest = 2 + far[1] * (1 - u); yaw = mix(22, 0, u); hop = 4 * u * (1 - u) * .32; }
          else if (t < T[3]) { const u = seg(T[2], T[3]), e = u + .07 * Math.sin(u * TAU); ph = 180 - 90 * e; rest = 2 - moved(90 * e); } else if (t < T[4]) { const e = tip(seg(T[3], T[4]), late && tense > .3); ph = 90 - 90 * e; rest = 1 - moved(90 * e); } else { const u = lim((t - T[4]) / .2); ph = -5 * Math.sin(u * Math.PI) * (1 - u); rest = 0; }
          const m = mul(ry(yaw * RAD), mul(turn(ph * RAD), END[v[i] - 1])), sup = (Math.abs(m[3]) + Math.abs(m[4]) + Math.abs(m[5])) / 2, p = flat([-d[0] * rest, 0, -d[2] * rest]); s = 1 + rest * .045; x = X + p[0] * L; y = Y + p[1] * L;
          if (t < T[0]) { const u = lim(t / T[0]), e = 1 - (1 - u) ** 1.7; x = mix(sx, x, e); y = mix(sy, y, e); s = mix(2.3, s, e); }
          return { m, x, gy: y + .5 * CE * L, y: y - (sup - .5 + hop) * CE * L * (t < T[0] ? 1.15 : 1), s, hop: hop + sup - .5 };
        };
        add(all * 1000 / k, (q, u) => {
          if (g !== gen) return; const t = u * all, c = at(t); if (t > T[0] * .35) { const e = 1 / (1 + c.hop * .9), r = L * c.s; q.save(); q.translate(c.x + r * .1, c.gy + r * .04); q.scale(1, .5); const gr = q.createRadialGradient(0, 0, r * .2, 0, 0, r * (1 + c.hop * .25)); gr.addColorStop(0, `rgba(30,2,8,${.62 * e})`); gr.addColorStop(1, "rgba(30,2,8,0)"); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, r * 1.6, 0, 7); q.fill(); q.restore(); }
          if (!low && t < T[1]) for (const n of [2, 1]) { const o = at(Math.max(0, t - n * .017)); cube(q, o.m, o.x, o.y, L * o.s, n === 2 ? .16 : .32); }
          cube(q, c.m, c.x, c.y, L * c.s);
          while (step < 5 && t >= T[step]) { const z = [1, .62, .36, .22, .4][step]; land(c.x, c.gy, L, z); on("hit", z); if (step === 3 && late && tense > .3) on("tense"); step++; }
        }, { delay: D * 1000 / k, end: () => { if (g !== gen) return; el.style.visibility = ""; on("rest", i); if (!--left) ok(); } });
        el.style.visibility = "hidden";
      });
    });
  }
  // 천에 부딪힌 자리: 눌린 고리와 보풀
  function land(x, y, L, z) {
    add(340, (q, u) => { const e = 1 - (1 - u) ** 2; q.globalAlpha = (1 - u) * .55 * z; q.strokeStyle = "#ffb3a0"; q.lineWidth = L * .07 * (1 - u) + .5; q.beginPath(); q.ellipse(x, y, L * (.5 + e * 1.1 * z), L * (.27 + e * .58 * z), 0, 0, 7); q.stroke(); }); if (low) return;
    for (let i = 0; i < 12 * z; i++) { const a = Math.random() * TAU, d = L * (.5 + Math.random() * 1.2) * z, h = L * Math.random() * .7 * z, r = L * (.02 + Math.random() * .035); add(300 + Math.random() * 220, (q, u) => { q.globalAlpha = (1 - u) * .8; q.fillStyle = i % 3 ? "#e4606a" : "#ffc9a8"; q.beginPath(); q.arc(x + Math.cos(a) * (L * .4 + d * u), y + Math.sin(a) * (L * .2 + d * .5 * u) - 4 * u * (1 - u) * h, r, 0, 7); q.fill(); }); }
  }
  CM.macauFx = { mount, stop, roll, boom, sweep, freeze, shine() { if (still || !host) return; const [x, y] = middle(); glow(x, y, em * 8, "#ffd98a90", 420); } };
})(globalThis);
