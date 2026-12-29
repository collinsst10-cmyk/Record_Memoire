/**
 * CREW MARBLE — 황금찬스 열기(사용자 2026-12-29 「황금찬스라는 이펙트가 있어야」 「좀 더 게임성 있게는 안되나」)
 *   덮인 황금카드를 세 번 두드리면 금이 점점 번짐 → 잠깐 멈췄다가 산산조각 → 「황금찬스!」 → 진짜 카드가 돌며 튀어나옴
 *   내 차례만 직접 두드림. 두드리지 않아도 조금 뒤 저절로 이어지므로 경기가 멈추지 않음. 상대 · 컴퓨터 차례는 빠르게 저절로
 * 결과 · 규칙은 모름(카드는 이미 정해져 있음). 부르는 것은 app.js 의 chance, 시간은 tempo.js 의 golden, 모양은 css/card3d.css 맨 아래
 * 조각은 한 번만 잘라 두고(작은 캔버스) 옮기기만 함. 매 장면 shadowBlur · clip 을 쓰지 말 것(휴대폰 버벅거림)
 */
(function (root) {
  const CM = root.CM, D = document, still = matchMedia("(prefers-reduced-motion: reduce)"), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  const SHEET = "effects/fx-light.webp?v=1", CX = .5, CY = .62; let sheet = null; // 금이 시작되는 자리(카드 너비 = 1, 높이 = 1.5)
  const load = () => sheet || (sheet = new Promise((ok) => { const im = new Image(); im.onload = () => ok([0, 1, 2, 7, 8].reduce((m, n) => { const c = D.createElement("canvas"), s = im.width / 3; c.width = c.height = 320; c.getContext("2d").drawImage(im, (n % 3) * s, Math.floor(n / 3) * s, s, s, 0, 0, 320, 320); m[n] = c; return m; }, {})); im.onerror = () => ok(null); im.src = SHEET; }));

  // 가운데에서 퍼지는 금: 살 12개 × 고리 4개. 조각과 금이 같은 점을 씀
  function web() {
    const N = 12, R = [0, .17, .4, .72, 1.5], P = R.map((r, j) => Array.from({ length: N }, (_, i) => { const a = (i + rnd(-.3, .3) + (j % 2) * .25) / N * TAU, q = j && j < 4 ? r * rnd(.8, 1.2) : r; return [CX + Math.cos(a) * q, CY + Math.sin(a) * q]; }));
    const S = []; for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const n = (i + 1) % N; S.push(j ? [P[j][i], P[j + 1][i], P[j + 1][n], P[j][n]] : [P[0][0], P[1][i], P[1][n]]); }
    return { P, S, N };
  }
  // step 1~3: 금이 번진 만큼만 그림
  function crack(c, w, step) {
    const g = c.getContext("2d"), u = c.width, line = (a, b) => { const mx = (a[0] + b[0]) / 2 + rnd(-.025, .025), my = (a[1] + b[1]) / 2 + rnd(-.025, .025); g.moveTo(a[0] * u, a[1] * u); g.lineTo(mx * u, my * u); g.lineTo(b[0] * u, b[1] * u); };
    w.S.forEach((s, k) => { if (k < step * w.N && Math.random() < .1 + step * .07) { g.fillStyle = `rgba(255,250,215,${rnd(.25, .7)})`; g.beginPath(); s.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0] * u, p[1] * u)); g.fill(); } });
    g.beginPath(); for (let i = 0; i < w.N; i++) { if (step > 1 || i % 2 === 0) line(w.P[step - 1][i], w.P[step][i]); if (step === 3) line(w.P[3][i], w.P[4][i]); if (step > 1 && (step === 3 || i % 3)) line(w.P[step - 1][i], w.P[step - 1][(i + 1) % w.N]); }
    g.lineCap = g.lineJoin = "round"; [["#6b3d0066", .03], ["#ffb92e8c", .024], ["#ffe88a", .013], ["#fff", .006]].forEach(([k, t]) => { g.strokeStyle = k; g.lineWidth = u * t; g.stroke(); });
  }
  function cut(img, w, W) { // 뒷면을 조각으로 자름(한 번만)
    return w.S.map((s) => {
      const xs = s.map((p) => Math.max(0, Math.min(1, p[0]))), ys = s.map((p) => Math.max(0, Math.min(1.5, p[1]))), x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0; if (bw < .02 || bh < .02) return null;
      const c = D.createElement("canvas"), g = c.getContext("2d"); c.width = Math.ceil(bw * W); c.height = Math.ceil(bh * W); g.translate(-x0 * W, -y0 * W); g.beginPath(); s.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0] * W, p[1] * W)); g.closePath(); g.save(); g.clip(); g.fillStyle = "#e0a22c"; g.fillRect(0, 0, W, W * 1.5); if (img && img.naturalWidth) g.drawImage(img, 0, 0, W, W * 1.5); g.restore(); g.strokeStyle = "#fff3b8"; g.lineWidth = Math.max(1.5, W * .008); g.stroke();
      return { c, x: x0 + bw / 2, y: y0 + bh / 2 };
    }).filter(Boolean);
  }

  // 화면 전체 캔버스 한 장: 조각 · 불티 · 금종이. 다 떨어지면 스스로 사라짐
  function sky(fx) {
    const c = D.createElement("canvas"), k = Math.min(2, root.devicePixelRatio || 1), W = innerWidth, H = innerHeight, g = c.getContext("2d"), L = []; c.className = "gzc"; c.width = W * k; c.height = H * k; D.body.append(c); let last = performance.now(), idle = 0, dead = false;
    const draw = (now) => {
      if (dead) return; const dt = Math.min(.04, (now - last) / 1000); last = now; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i]; if ((p.wait -= dt) > 0) continue; p.t += dt; const v = p.t / p.life; if (v >= 1) { L.splice(i, 1); continue; }
        p.vy += (p.g || 0) * dt; const drag = Math.pow(p.drag || 1, dt * 60); p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; const s = p.s0 + (p.s1 - p.s0) * (1 - (1 - v) * (1 - v)); g.globalAlpha = Math.min(1, (1 - v) * (p.fade || 3)); g.globalCompositeOperation = p.add ? "lighter" : "source-over";
        if (p.dot) { const a = Math.atan2(p.vy, p.vx), l = Math.min(p.dot * 7, Math.hypot(p.vx, p.vy) * .035) + p.dot; g.setTransform(k * Math.cos(a), k * Math.sin(a), -k * Math.sin(a), k * Math.cos(a), k * p.x, k * p.y); g.fillStyle = p.color; g.fillRect(-l, -p.dot / 2, l, p.dot); continue; }
        const co = Math.cos(p.r) * k, si = Math.sin(p.r) * k, f = p.flip ? Math.cos(p.t * p.flip) : 1; g.setTransform(co * s, si * s, -si * s * f, co * s * f, k * p.x, k * p.y);
        if (p.c) g.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h); else { g.fillStyle = f > 0 ? p.color : p.dark; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      }
      if (L.length) idle = 0; else if (++idle > 240) return end(); requestAnimationFrame(draw);
    }, end = () => { dead = true; c.remove(); }; requestAnimationFrame(draw);
    const add = (o) => L.push(Object.assign({ t: 0, wait: 0, life: 1, vx: 0, vy: 0, r: 0, vr: 0, s0: 1, s1: 1 }, o)), pic = (n, x, y, w, o) => fx && add(Object.assign({ c: fx[n], x, y, w, h: w, add: true }, o));
    return { end, W, H, add, pic,
      sparks(x, y, n, sp) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = sp * rnd(.35, 1); add({ dot: rnd(1.6, 3.6), color: ["#fff", "#ffe88a", "#ffc53a"][i % 3], x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .2, g: sp * 1.6, drag: .965, life: rnd(.35, .8), add: true }); } },
      paper(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), v = rnd(.5, 1.5) * H, w = rnd(5, 11) * Math.max(1, H / 600); add({ color: ["#ffe27a", "#ffc93c", "#fff3c0", "#f3a91e"][i % 4], dark: "#b97712", w, h: w * rnd(.5, .9), x: x + rnd(-40, 40), y, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v, g: H * .95, drag: .955, r: rnd(0, 6), vr: rnd(-5, 5), flip: rnd(6, 13), life: rnd(1.6, 2.9), fade: 4 }); } },
      burst(list, box) { const u = box.width, cx = box.left + u * CX, cy = box.top + u * CY; list.forEach((s) => { const x = box.left + s.x * u, y = box.top + s.y * u, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, v = H * rnd(.9, 1.9) * (.6 + .4 * Math.min(1, d / u)), z = rnd(1.2, 2.6); add({ c: s.c, w: s.c.width / s.c.k, h: s.c.height / s.c.k, x, y, vx: dx / d * v, vy: dy / d * v - H * .25, g: H * 1.9, drag: .975, vr: rnd(-7, 7), flip: rnd(2, 8), s1: z, life: rnd(.75, 1.2), fade: 3.5 }); }); } };
  }

  // card: 덮인 카드(.c3--gold) · o { mine, k: 줄임, snd, sleep, rate, shake, shout }
  async function open(card, o) {
    const T = CM.tempo.golden, say = () => o.shout("황금찬스!", { cls: "is-golden", ms: T.word * o.k }), body = card.querySelector(".c3__t"), face = card.querySelector(".ch__b"); if (still.matches || !body || !face) { o.snd("gold", .7); await say(); return; }
    const fx = await Promise.race([load(), o.sleep(400)]) || null, w = web(), img = face.querySelector("img"), S = sky(fx), ck = D.createElement("canvas"); ck.className = "gzk"; ck.width = 440; ck.height = 660; face.append(ck);
    const px = Math.round(card.getBoundingClientRect().width * Math.min(2, root.devicePixelRatio || 1)), parts = cut(img, w, px), box = () => face.getBoundingClientRect(); parts.forEach((p) => { p.c.k = px / card.getBoundingClientRect().width; });
    let hit = null, at = null, ready = 0; const down = (e) => { if (e.target.closest && e.target.closest("button")) return; at = [e.clientX, e.clientY]; if (hit) { hit(); hit = null; } else ready = Math.min(2, ready + 1); }; // 빠르게 연달아 두드린 것도 셈
    if (o.mine) { root.addEventListener("pointerdown", down, true); card.insertAdjacentHTML("beforeend", `<div class="gzt"><i></i><b>두드려!</b></div>`); }
    const done = () => root.removeEventListener("pointerdown", down, true); card.classList.add("is-charge"); card.style.setProperty("--lit", .25); o.snd("rise", .4);
    try {
      for (let n = 1; n <= 3; n++) {
        at = null; if (ready) { ready--; await o.sleep(70); } else await Promise.race([o.sleep((o.mine ? T.tap : T.auto) * o.k), new Promise((ok) => { hit = ok; })]); hit = null; if (!card.isConnected) return S.end();
        const b = box(), x = at ? at[0] : b.left + b.width * CX, y = at ? at[1] : b.top + b.width * CY; crack(ck, w, n); card.style.setProperty("--lit", .25 + n * .25); card.dataset.hit = n; o.snd("knock", .7, .9 + n * .14); o.snd("hit", .3 + n * .1, .8 + n * .15); o.shake(1.5 + n * 1.5);
        S.pic(2, x, y, b.width * (.8 + n * .25), { life: .34, s0: .5, s1: 1.25, r: rnd(0, 1), fade: 2 }); S.sparks(x, y, 12 + n * 10, S.H * (.7 + n * .3)); body.animate([{ scale: 1 }, { scale: .9 - n * .015, rotate: `${n % 2 ? -2.5 : 2.5}deg`, offset: .22 }, { scale: 1.03 + n * .015, offset: .6 }, { scale: 1 + n * .012 }], { duration: 230, easing: "ease-out", fill: "forwards" }); if (navigator.vibrate) try { navigator.vibrate(12 + n * 8); } catch (e) {}
      }
      done(); card.classList.add("is-held"); await o.sleep(T.hold); if (!card.isConnected) return S.end(); // 터지기 직전의 짧은 멈춤
      const b = box(), x = innerWidth / 2, y = b.top + b.height / 2, u = b.height; card.classList.add("is-broken"); S.burst(parts, b); S.pic(0, x, y, u * 2.3, { life: .55, s0: .4, s1: 1.35, vr: .5, fade: 1.6 }); S.pic(1, x, y, u * 1.5, { life: .6, s0: .25, s1: 2.4, fade: 1.8 }); S.pic(1, x, y, u * 1.1, { wait: .09, life: .7, s0: .25, s1: 2.6, fade: 1.6 }); S.pic(7, x, y, u * 1.9, { life: .95, s0: .3, s1: 1.7, fade: 1.8 }); S.sparks(x, y, 70, S.H * 2.4); S.paper(x, y, 90);
      o.snd("slam", .75); if (CM.sound.cry) CM.sound.cry("golden"); /* 진행자 「황금찬스!」 */ o.snd("gold", .75); o.snd("firework", .35); o.shake(9); if (navigator.vibrate) try { navigator.vibrate([40, 30, 60]); } catch (e) {} await say(); if (!card.isConnected) return; const q = card.getBoundingClientRect(); S.pic(0, q.left + q.width / 2, q.top + q.height / 2, u * 1.6, { life: .5, s0: .3, s1: 1.2, fade: 1.6 }); card.classList.add("is-born"); body.getAnimations().forEach((a) => a.effect.target === body && a.playState === "finished" && a.cancel());
    } finally { done(); }
  }
  CM.golden = { open, load };
})(globalThis);
