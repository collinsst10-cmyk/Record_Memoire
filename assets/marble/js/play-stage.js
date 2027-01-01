/**
 * CREW MARBLE — 용원 미니게임의 무대(js/play.js 가 씀): 화면 전체 캔버스 · 카메라 · 타격 효과 · 말 · 소품
 *   CM.playStage(자리, { bg 배경 그림, sky 그림이 오기 전 색, seed }) → X
 *   좌표: 바닥이 늘 y 200, 가로 폭은 X.W(330 이상, 화면 비율에 따라). X.top 은 화면 맨 위의 y(0 이하)
 *   X.run({ scene(dt) 카메라를 따라 움직이는 것, front(dt) 그중 효과 앞에 오는 것(손), ui(dt) 화면에 붙은 것 }) · X.go() 부터 X.t(ms)가 흐름(그 전에는 X.i 만) · X.now() 는 누른 순간의 정확한 X.t
 *   맞는 순간: stop 멈칫 · shake 흔들림 · look 카메라 · star 별 모양 번쩍 · ring 퍼지는 고리 · lines 집중선 · bits 조각 · puff 먼지 · flash 하얗게(눈이 아프지 않게 옅고 짧게)
 *   X.jolt 멈칫하는 동안 맞은 것만 좌우로 떨림 · X.kick 친 쪽으로 밀렸다 돌아옴 · X.slowmo 느리게 · X.dark 맞은 곳만 밝게 · X.split 화면이 비스듬히 잘려 어긋남 · X.art(이름) play/ 의 그림(없으면 null)
 *   소품은 배경 그림처럼 짙은 먹선(INK)을 두르고 위에서 빛을 받게 그림
 */
(function (root) {
  const CM = root.CM, A = CM.assets, TAU = Math.PI * 2, INK = "#221a2c", FONT = '"Black Han Sans", "Do Hyeon", sans-serif';
  const still = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, out = (u) => 1 - Math.pow(1 - clamp(u), 3), pop = (u) => { u = clamp(u); return 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); }; // pop: 살짝 넘쳤다 돌아옴
  const pics = {}, pic = (u) => { let i = pics[u]; if (!i) { i = pics[u] = new Image(); i.src = u; } return i.complete && i.naturalWidth ? i : null; };
  const masks = {}, mask = (i, col) => { const k = i.src + col; if (masks[k]) return masks[k]; const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 400; g.drawImage(i, 0, 0, 400, 400); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, 400, 400); return (masks[k] = c); };
  const puffs = {}, smoke = (col) => { if (puffs[col]) return puffs[col]; const c = document.createElement("canvas"), g = c.getContext("2d"), l = g.createRadialGradient(32, 32, 2, 32, 32, 32); c.width = c.height = 64; l.addColorStop(0, col); l.addColorStop(.45, col + "b0"); l.addColorStop(1, col + "00"); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return (puffs[col] = c); };
  const figure = (who, back) => A.dyed(who.char || "architect", back ? "token-back" : "token", who.seat), warm = (who) => { pic(figure(who)); sat(who); ["ready", "hit"].forEach((p) => foil(who, p)); };
  // 순간 승부의 상대: 목검을 쥔 모습(ready) · 맞고 날아가는 모습(hit). play/duel/ 은 scripts/marble/duelart.py. 그림이 없는 직업은 null(말 그림으로 대신함)
  const DUEL = ["gambler", "architect", "fortuneteller", "investor", "lawyer"], foil = (who, p) => { const m = /club\/(\w+)\/seat\/token-(\d)/.exec(figure(who)); return m && DUEL.includes(m[1]) ? pic(`play/duel/${m[1]}-${p}-${m[2]}.webp`) : null; };
  // 주저앉은 모습(순간 승부에서 짐): 동아리 그림에서 둥근 받침을 뺀 것(모양은 play/sit-{직업}.webp, scripts/marble/sitmask.py). 없으면 null
  const sat = (who) => { const u = A.dyed(who.char || "architect", "sad", who.seat), m = /club\/(\w+)\//.exec(u); if (!m) return null; if (masks["sit" + u]) return masks["sit" + u]; const i = pic(u), n = pic(`play/sit-${m[1]}.webp`); if (!i || !n) return null; const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 400; c.height = 600; g.drawImage(i, 0, 0, 400, 600); g.globalCompositeOperation = "destination-in"; g.drawImage(n, 0, 0, 400, 600); return (masks["sit" + u] = c); };

  function stage(el, { bg, sky }) {
    const cv = document.createElement("canvas"), q = cv.getContext("2d"), w = el.clientWidth, h = el.clientHeight, U = Math.min(h / 200, w / 330), d = Math.min(2, root.devicePixelRatio || 1), W = w / U, H = h / U, TOP = 200 - H, MID = 200 - H / 2;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); el.replaceChildren(cv); pic(bg);
    const cam = { z: 1, x: W / 2, y: MID, r: 0 }, eye = { z: 1, x: W / 2, y: MID, r: 0, k: .012 }; let last = performance.now(), slow = 0, held = 1, lag = 0, rate = 1, kx = 0, ky = 0, kt = 1e4, dim = null, cut = null, shot = null, amp = 0, white = 0, stars = [], rings = [], bits = [], fog = [], ray = null;
    const X = { q, W, top: TOP, INK, t: 0, i: 0, on: false, still: !!(still && still.matches) };
    X.go = () => { X.on = true; X.t = 0; last = performance.now(); };
    X.now = () => X.t + (slow > 0 ? 0 : Math.min(50, performance.now() - last) * (lag > 0 ? rate : 1));
    X.kick = (x, y) => { if (!X.still) { kx = x; ky = y; kt = 0; } }; X.slowmo = (v, ms) => { rate = v; lag = ms; }; X.dark = (x, y, a = .6, ms = 260) => { if (!X.still) dim = { x, y, a, ms, t: 0 }; }; X.art = (n) => pics[`play/${n}.webp`] && pic(`play/${n}.webp`);
    X.split = (y1, y2, d, ms) => { if (shot && !X.still) cut = { c: shot, y1, y2, d, ms, t: 0 }; }; // 잘리는 것은 X.keep 을 켠 마지막 장면
    X.stop = (ms) => { slow = held = ms; }; X.jolt = () => (slow > 0 && !X.still ? Math.sin(X.i / 7) * 3.6 * slow / held : 0); X.shake = (v) => { if (!X.still) amp = Math.max(amp, v); }; X.flash = (v) => { if (!X.still) white = Math.max(white, v); };
    X.look = (z, x, y, k = .012, r = 0) => Object.assign(eye, { z, x: x ?? W / 2, y: y ?? MID, k, r }); X.punch = (z) => { if (!X.still) cam.z *= z; };
    X.star = (x, y, r, art, col = "#ffd23e") => stars.push({ x, y, r, col, art, t: 0, a: Math.random() * .6, p: Array.from({ length: 24 }, (_, i) => (i % 2 ? .46 + Math.random() * .1 : .82 + Math.random() * .3)) });
    X.ring = (x, y, r, flat = 1, col = "#ffffff") => rings.push({ x, y, r, flat, col, t: 0 }); X.lines = (x, y, ms = 320, col = "#ffffff") => { if (!X.still) ray = { x, y, ms, col, t: 0 }; };
    X.bits = (x, y, n, cols, o = {}) => { for (let i = 0; i < n; i++) { const a = o.a == null ? Math.random() * TAU : o.a + (Math.random() - .5) * (o.fan || 1), p = (60 + Math.random() * 190) * (o.v || 1); bits.push({ x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - 70 * (o.v || 1), r: (1.4 + Math.random() * 3.2) * (o.r || 1), c: cols[i % cols.length], a: Math.random() * 6, s: (Math.random() - .5) * 16, art: o.art, n: i % 8, g: o.g ?? 560, f: o.floor, t: 0, l: (.5 + Math.random() * .6) * (o.l || 1), k: [.9 + Math.random() * .5, .6 + Math.random() * .6, .8 + Math.random() * .5] }); } };
    X.puff = (x, y, n, col = "#e9d9bd", o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; fog.push({ x: x + Math.cos(a) * (o.w || 20) * Math.random(), y, vx: Math.cos(a) * (o.v || 70), vy: -Math.random() * 22, r: 6 + Math.random() * 10, c: col, t: 0, l: .5 + Math.random() * .5 }); } };
    /* ---------- 그리기 도구 ---------- */
    X.shape = (f, fill, lw = 2) => { q.beginPath(); f(q); if (fill) { q.fillStyle = fill; q.fill(); } if (lw) { q.strokeStyle = INK; q.lineWidth = lw; q.lineJoin = q.lineCap = "round"; q.stroke(); } };
    X.grad = (x1, y1, x2, y2, ...a) => { const g = q.createLinearGradient(x1, y1, x2, y2); a.forEach(([p, c]) => g.addColorStop(p, c)); return g; };
    X.ball = (x, y, r, ...a) => { const g = q.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r * 1.05); a.forEach(([p, c]) => g.addColorStop(p, c)); return g; };
    X.shade = (x, y, r, k = 1) => { q.fillStyle = `rgba(12,10,30,${.3 * k})`; q.beginPath(); q.ellipse(x, y, r, r * .24, 0, 0, TAU); q.fill(); };
    // 큰 글자. col: gold · hot 은 위아래로 물든 색
    X.say = (t, x, y, size, col = "#fff", k = 1, a = 1) => {
      if (k <= 0 || a <= 0) return; q.save(); q.globalAlpha *= a; q.translate(x, y); q.scale(k, k); q.font = `400 ${size}px ${FONT}`; q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round"; const g = { gold: ["#fffbd0", "#ffc21a"], hot: ["#ffe08a", "#ff3d2e"], ice: ["#ffffff", "#9fd4ff"] }[col];
      q.strokeStyle = "#0b1430"; q.lineWidth = size * .26; q.strokeText(t, 0, size * .05); q.strokeStyle = "#17264d"; q.lineWidth = size * .17; q.strokeText(t, 0, 0); q.fillStyle = g ? X.grad(0, -size * .42, 0, size * .42, [0, g[0]], [1, g[1]]) : col; q.fillText(t, 0, 0); q.restore();
    };
    // 판정: 숫자 하나와 그 위의 한마디. u 는 나타난 뒤의 ms
    X.verdict = (word, text, x, y, u, top, size = 46) => { if (u < 0) return; X.say(word, x, y - size * .74, size * .46, top ? "hot" : "ice", pop((u - 90) / 260)); X.say(text, x, y, size, top ? "gold" : "#fff", u < 200 ? 1.7 - .7 * out(u / 200) : 1 + (top ? Math.sin(u / 90) * .018 : 0), clamp(u / 70)); };
    // 말. x · y 발끝, h 키, o = { back 뒷모습, flip, r 기울기, sx sy 눌림, tint 한 색으로, a 투명, air 그림자 없이, glow 둘레 빛 }
    X.tint = (i, col) => { const k = i.src + col; if (masks[k]) return masks[k]; const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return (masks[k] = c); }; // 비율 그대로 한 색으로
    X.man = (who, x, y, mh, o = {}) => {
      const i = pic(figure(who, o.back)), z = mh * 1.38; if (!o.air) X.shade(x, y - 1, mh * .29, o.a ?? 1); if (!i) return;
      q.save(); q.globalAlpha *= o.a ?? 1; q.translate(x + (o.dx || 0), y + (o.dy || 0)); q.rotate(o.r || 0); q.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
      if (o.glow) { const m = mask(i, o.glow); q.save(); q.globalAlpha *= .5; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; q.drawImage(m, -z / 2 + Math.cos(a) * 3, -z * .844 + Math.sin(a) * 3, z, z); } q.restore(); }
      q.drawImage(o.tint ? mask(i, o.tint) : i, -z / 2, -z * .844, z, z); q.restore();
    };
    // 칼을 든 상대: x · y 발끝 가운데, h 선 키. 칼이 내 칼과 겹치지 않게 좌우를 뒤집어 오른쪽에 둠
    X.foil = (who, p, x, y, mh, o = {}) => { const i = foil(who, p); if (!i) return false; const z = mh / 420, w = i.naturalWidth * z, h = i.naturalHeight * z; if (!o.air) X.shade(x, y - 1, mh * .29); q.save(); q.translate(x, y + (o.dy || 0) - (p === "hit" ? mh / 2 : 0)); q.rotate(o.r || 0); q.scale(-(o.sx || 1), o.sy || 1); q.drawImage(o.tint ? X.tint(i, o.tint) : i, -w / 2, p === "hit" ? -h / 2 : -h, w, h); q.restore(); return true; };
    X.sit = (who, x, y, h, sx = 1, sy = 1) => { const i = sat(who); if (!i) return false; X.shade(x, y - 6, h * .3); q.save(); q.translate(x, y); q.scale(sx, sy); q.drawImage(i, -h / 3, -h * .9, h / 1.5, h); q.restore(); return true; };
    // 소매 낀 팔: 어깨 → 손. 옷은 자리 색
    X.arm = (who, x1, y1, x2, y2, t = 9) => { q.lineCap = "round"; [[INK, t + 3.4], [A.SEATS[who.seat].color, t]].forEach(([c, l]) => { q.strokeStyle = c; q.lineWidth = l; q.beginPath(); q.moveTo(x1, y1); q.lineTo(x2, y2); q.stroke(); }); };
    X.fist = (x, y, r) => X.shape((p) => p.arc(x, y, r, 0, TAU), X.ball(x, y, r, [0, "#ffe9d6"], [.7, "#f7c9a6"], [1, "#d99a75"]), 1.7);

    X.back = () => { const i = pic(bg); if (i) { const a = i.naturalWidth / i.naturalHeight, z = Math.max(H + 32, (W + 40) / a); q.drawImage(i, (W - z * a) / 2, (200 - z) * .79, z * a, z); } else { q.fillStyle = X.grad(0, TOP, 0, 200, [0, sky[0]], [1, sky[1]]); q.fillRect(-60, TOP - 60, W + 120, H + 120); } };
    X.run = ({ scene, front, ui }) => (function frame() {
      if (!cv.isConnected) return; if (X.keep) { X.keep = false; if (!shot) { shot = document.createElement("canvas"); shot.width = cv.width; shot.height = cv.height; } shot.getContext("2d").drawImage(cv, 0, 0); } const n = performance.now(), real = Math.min(50, n - last); let dt = real; last = n; if (slow > 0) { slow -= dt; dt = 0; } else if (lag > 0) { lag -= real; dt *= rate; } kt += real; if (X.on) X.t += dt; X.i += real; const e = dt / 1000;
      // 카메라: 그림 밖이 보이지 않게 가둠
      const k = 1 - Math.exp(-eye.k * real); cam.z = mix(cam.z, eye.z, k); cam.r = mix(cam.r, X.still ? 0 : eye.r, k); cam.x = mix(cam.x, eye.x, k); cam.y = mix(cam.y, eye.y, k); const z = Math.max(1, cam.z), cx = clamp(cam.x, W / 2 / z - 6, W - W / 2 / z + 6), cy = clamp(cam.y, TOP + H / 2 / z - 4, 200 - H / 2 / z + 3);
      q.setTransform(d * U, 0, 0, d * U, 0, -TOP * d * U); q.save(); const kk = kt < 700 ? Math.exp(-kt / 95) * Math.cos(kt / 30) : 0; q.translate(W / 2 + (Math.random() - .5) * amp + kx * kk, MID + (Math.random() - .5) * amp + ky * kk); q.rotate(cam.r); q.scale(z, z); q.translate(-cx, -cy); amp = amp < .3 ? 0 : amp * Math.pow(.0025, real / 1000);
      X.back(); scene(dt);
      fog = fog.filter((b) => { b.t += e; if (b.t > b.l) return false; const u = b.t / b.l, r = b.r * (1 + u * 1.6); b.x += b.vx * e * (1 - u); b.y += b.vy * e; q.globalAlpha = .55 * (1 - u); q.drawImage(smoke(b.c), b.x - r, b.y - r, r * 2, r * 2); return true; }); q.globalAlpha = 1;
      rings = rings.filter((b) => { b.t += real / 380; if (b.t >= 1) return false; const r = b.r * out(b.t); q.globalAlpha = 1 - b.t; q.strokeStyle = b.col; q.lineWidth = 7 * (1 - b.t) + .6; q.beginPath(); q.ellipse(b.x, b.y, r, r * b.flat, 0, 0, TAU); q.stroke(); return true; }); q.globalAlpha = 1;
      stars = stars.filter((b) => { b.t += real / 230; if (b.t >= 1) return false; const r = b.r * pop(b.t * 2.6) * (b.t > .55 ? 1 - (b.t - .55) * .5 : 1); q.globalAlpha = clamp((1 - b.t) * 2.4); const im = b.art && X.art(b.art); if (im) { const z = b.r * 3.1 * (.55 + .45 * out(b.t * 4) + b.t * .16); q.save(); q.translate(b.x, b.y); q.rotate((b.a - .3) * .5); q.drawImage(im, -z / 2, -z / 2, z, z * im.naturalHeight / im.naturalWidth); q.restore(); return true; } [[1, b.col, 2.4], [.6, "#fffbe3", 0]].forEach(([m, c, l]) => X.shape((p) => { b.p.forEach((v, i) => { const a = b.a + i / 24 * TAU; p.lineTo(b.x + Math.cos(a) * r * v * m, b.y + Math.sin(a) * r * v * m); }); p.closePath(); }, c, l)); return true; }); q.globalAlpha = 1;
      bits = bits.filter((b) => { b.t += e; if (b.t > b.l) return false; b.vy += b.g * e; b.x += b.vx * e; b.y += b.vy * e; if (b.f && b.y > b.f) { b.y = b.f; b.vy *= -.35; b.vx *= .6; b.s *= .5; } q.save(); q.globalAlpha = clamp((b.l - b.t) * 4); q.translate(b.x, b.y); q.rotate(b.a + b.t * b.s); const im = b.art && X.art(b.art); if (im) { const c = im.naturalWidth / 4, z = b.r * 4.2; q.drawImage(im, (b.n % 4) * c, (b.n >> 2) * c, c, c, -z / 2, -z / 2, z, z); q.restore(); return true; } q.beginPath(); q.moveTo(-b.r * b.k[0], -b.r * .5); q.lineTo(b.r * .3, -b.r * b.k[1]); q.lineTo(b.r * b.k[2], b.r * .2); q.lineTo(-b.r * .2, b.r * .8); q.closePath(); q.fillStyle = b.c; q.fill(); q.restore(); return true; });
      if (front) front(dt); q.restore();
      if (ray) { ray.t += real; const u = ray.t / ray.ms; if (u >= 1) ray = null; else { const x = W / 2 + (ray.x - cx) * z, y = MID + (ray.y - cy) * z, R = W + H, s = Math.floor(ray.t / 45); q.fillStyle = ray.col; q.globalAlpha = .8 * (1 - u); q.beginPath(); for (let i = 0; i < 46; i++) { const a = (i + Math.sin(i * 7.3 + s * 2.1) * .5) / 46 * TAU, w0 = .008 + .014 * Math.abs(Math.sin(i * 3.7 + s)), r = (62 + 46 * Math.abs(Math.sin(i * 5.1 + s * 1.7))) * (1 + u * .7); q.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .8); q.lineTo(x + Math.cos(a - w0) * R, y + Math.sin(a - w0) * R); q.lineTo(x + Math.cos(a + w0) * R, y + Math.sin(a + w0) * R); } q.fill(); q.globalAlpha = 1; } }
      if (dim) { dim.t += real; const u = dim.t / dim.ms; if (u >= 1) dim = null; else { const x = W / 2 + (dim.x - cx) * z, y = MID + (dim.y - cy) * z, g = q.createRadialGradient(x, y, 46, x, y, W * .62); g.addColorStop(0, "#0a061400"); g.addColorStop(1, `rgba(10,6,20,${dim.a * (1 - u * u)})`); q.fillStyle = g; q.fillRect(0, TOP, W, H); } }
      if (cut) { cut.t += real; const u = cut.t / cut.ms; if (u >= 1) cut = null; else { const s = cut.d * out(u * 2.2), v = (cut.y2 - cut.y1) / W, l = Math.hypot(1, v), dx = s / l, dy = s * v / l, a = clamp((1 - u) * 5); q.globalAlpha = a; q.fillStyle = "#0a0614"; q.fillRect(0, TOP, W, H); [1, -1].forEach((k) => { q.save(); q.translate(-k * dx, -k * dy); q.beginPath(); q.moveTo(-60, cut.y1 - 60 * v); q.lineTo(W + 60, cut.y2 + 60 * v); q.lineTo(W + 60, k > 0 ? TOP - 80 : 290); q.lineTo(-60, k > 0 ? TOP - 80 : 290); q.closePath(); q.clip(); q.drawImage(cut.c, 0, TOP, W, H); q.restore(); }); q.strokeStyle = "#fff"; q.lineWidth = 3 * (1 - u); q.beginPath(); q.moveTo(0, cut.y1); q.lineTo(W, cut.y2); q.stroke(); q.globalAlpha = 1; } }
      if (ui) ui(dt);
      if (white > 0) { q.fillStyle = `rgba(255,255,255,${clamp(white)})`; q.fillRect(0, TOP, W, H); white -= real / 260; }
      requestAnimationFrame(frame);
    })();
    return X;
  }
  CM.playStage = Object.assign(stage, { clamp, mix, out, pop, warm, pic });
})(globalThis);
