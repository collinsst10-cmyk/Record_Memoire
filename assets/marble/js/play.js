/**
 * CREW MARBLE — 용원 미니게임의 화면: 놀이 고르기(choose) · 놀이 창(html · run) · 결과(result) · 구슬(marbles). 놀이의 이름과 셈은 games.js, 규칙은 yongwon.js, 모양은 css/play.css
 *   RUN.{놀이}(s, o) — s = { box 창, stage 놀이 자리, btn 큰 단추 }, o = { seed 모두 같은 난수 씨, snd, me · foe 나와 상대 { char, seat }, end(값) } 한 번만 부름. 5초 안에 끝낼 것
 *   창이 사라지면(시간이 지나 저절로 넘어감) 조용히 그만둠
 */
(function (root) {
  const CM = root.CM, A = CM.assets, E = CM.economy, G0 = CM.games.GAMES, esc = CM.cards.esc, LIMIT = 5000, goal = () => (E.play ? E.play.goal : 4);
  const live = (s, f) => (function run() { if (!s.box.isConnected || f() === false) return; requestAnimationFrame(run); })();
  const press = (el, f) => { el.addEventListener("pointerdown", (e) => { e.preventDefault(); f(e); }); el.addEventListener("contextmenu", (e) => e.preventDefault()); el.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); f(e); } }); };
  const marbles = (n, all = goal()) => `<span class="mbs" role="img" aria-label="구슬 ${n}개">${Array.from({ length: Math.max(all, n) }, (_, i) => `<u class="mb${i < n ? " is-on" : ""}"></u>`).join("")}</span>`;

  /* ---------- 놀이를 그리는 자리 ---------- 높이 200 을 기준으로 그림(U). 맞는 순간 멈칫(stop) · 흔들림(shake) · 불꽃(boom) · 조각(bits) */
  const pics = {}, pic = (u) => { let i = pics[u]; if (!i) { i = pics[u] = new Image(); i.src = u; } return i.complete && i.naturalWidth ? i : null; }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out = (u) => 1 - Math.pow(1 - clamp(u), 3), rnd = (seed) => CM.engine.rng(seed);
  const HIT = CM.assets.skin("effects/impact.webp"), DUST = CM.assets.skin("effects/impact-dust.webp");
  function table(s, sky, bg) { // bg = 배경 그림(play/bg-*.webp). 아직 못 받았으면 sky 색
    const cv = document.createElement("canvas"), q = cv.getContext("2d"), w = s.stage.clientWidth, h = s.stage.clientHeight, U = h / 200, d = Math.min(2, devicePixelRatio || 1), W = w / U; cv.width = w * d; cv.height = h * d; s.stage.replaceChildren(cv);
    const X = { q, W, bits: [], booms: [], amp: 0, slow: 0, t: 0, flash: 0 }; let last = performance.now();
    // 배경: 자리를 꽉 채움. wide = 옆으로 더 그려 둘 폭(흐르는 놀이), dx = 흐른 만큼
    X.art = bg && pic(bg); X.back = (dx) => { X.art = bg && pic(bg); if (!X.art) return; const a = X.art.naturalWidth / X.art.naturalHeight, z = Math.max(212, (W * (1 + (X.wide || 0)) + 16) / a); q.drawImage(X.art, (X.wide ? -8 : (W - z * a) / 2) - dx, (200 - z) * .79, z * a, z); };
    X.stop = (ms) => { X.slow = ms; }; X.shake = (v) => { X.amp = Math.max(X.amp, v); }; X.boom = (x, y, k = 1) => X.booms.push({ x, y, k, t: 0 });
    X.spray = (x, y, n, cols, v = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, p = (60 + Math.random() * 190) * v; X.bits.push({ x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p - 90 * v, r: 1.6 + Math.random() * 3.6, c: cols[i % cols.length], a: Math.random() * 6, t: 0, l: .5 + Math.random() * .5 }); } };
    X.box = (x, y, bw, bh, r, f) => { q.fillStyle = f; q.beginPath(); q.roundRect(x, y, bw, bh, r); q.fill(); };
    X.say = (t, x, y, size, c = "#fff", k = 1, line = "#10264d", fat = .2) => { q.save(); q.translate(x, y); q.scale(k, k); q.font = `800 ${size}px ${getComputedStyle(s.box).fontFamily}`; q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round"; q.lineWidth = size * fat; q.strokeStyle = line; q.strokeText(t, 0, 0); q.fillStyle = c; q.fillText(t, 0, 0); q.restore(); };
    // 판 위의 말 그림을 세움. x · y 발끝, h 키, o = { flip, r 기울기, sx sy 눌림 }
    X.man = (who, x, y, mh, o = {}) => { const i = pic(A.dyed(who.char || "architect", "token", who.seat)); q.save(); q.translate(x, y); if (!o.air) { q.fillStyle = "#0a1c3a40"; q.beginPath(); q.ellipse(0, 0, mh * .3, mh * .08, 0, 0, 7); q.fill(); } q.translate(o.dx || 0, o.dy || 0); q.rotate(o.r || 0); q.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); if (i) { const z = mh * 1.28; q.drawImage(i, -z / 2, -z * .83, z, z); } q.restore(); };
    X.run = (draw) => live(s, () => {
      const n = performance.now(); let dt = Math.min(50, n - last); last = n; if (X.slow > 0) { X.slow -= dt; dt = 0; } X.t += dt; const e = dt / 1000;
      q.setTransform(d * U, 0, 0, d * U, 0, 0); const g = q.createLinearGradient(0, 0, 0, 200); sky.forEach((c, i) => g.addColorStop(i / (sky.length - 1), c)); q.fillStyle = g; q.fillRect(0, 0, W, 200); q.save(); if (X.amp > .3) { q.translate((Math.random() - .5) * X.amp, (Math.random() - .5) * X.amp * 1.4); X.amp *= Math.pow(.004, (dt || 12) / 1000); }
      X.back(0); draw(dt);
      X.booms = X.booms.filter((b) => { const im = pic(HIT); b.t += (dt || 8) / 330; if (b.t >= 1) return false; if (im) { const z = (70 + 190 * out(b.t)) * b.k; q.save(); q.globalAlpha = 1 - b.t * b.t; q.globalCompositeOperation = "lighter"; q.drawImage(im, b.x - z / 2, b.y - z * .3, z, z * .5625); q.restore(); } return true; });
      X.bits = X.bits.filter((b) => { b.t += e; if (b.t > b.l) return false; b.vy += 520 * e; b.x += b.vx * e; b.y += b.vy * e; q.save(); q.globalAlpha = 1 - b.t / b.l; q.translate(b.x, b.y); q.rotate(b.a + b.t * 9); q.fillStyle = b.c; q.fillRect(-b.r, -b.r * .7, b.r * 2, b.r * 1.4); q.restore(); return true; });
      q.restore(); if (X.flash > 0) { q.fillStyle = `rgba(255,255,255,${clamp(X.flash)})`; q.fillRect(0, 0, W, 200); X.flash -= (dt || 10) / 130; }
    });
    return X;
  }
  const ground = (X, c1, c2) => { if (X.art) return; const g = X.q.createLinearGradient(0, 150, 0, 200); g.addColorStop(0, c1); g.addColorStop(1, c2); X.q.fillStyle = g; X.q.fillRect(-20, 158, X.W + 40, 60); };

  const RUN = {
    // 기와 격파: 막대가 오가고, 누르면 뛰어올라 내려침. 힘만큼 위에서부터 와르르
    kiwa(s, o) {
      const X = table(s, ["#ffe9c4", "#f7c98a"], "play/bg-kiwa.webp"), { q, W } = X, cx = W * .5, TOP = 52, H = 10, SWEEP = 600; let x = 0, hit = null, v = 0, n = 0, broke = 0, landed = false;
      const slab = (y, half, dx = 0, r = 0) => { q.save(); q.translate(cx + dx, y + H / 2); q.rotate(r); const a = half < 0 ? -58 : half > 0 ? 0 : -58, w = half ? 58 : 116, g = q.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, "#7d8fa8"); g.addColorStop(.35, "#53647d"); g.addColorStop(1, "#2f3d54"); X.box(a, -H / 2, w, H - 1.4, 3, g); q.fillStyle = "#ffffff38"; q.fillRect(a + 4, -H / 2 + 1.2, w - 8, 1.5); q.restore(); };
      const parts = [];
      X.run((dt) => {
        ground(X, "#c98f55", "#a56f3c"); X.box(cx - 66, 152, 20, 14, 2, "#7a4f2b"); X.box(cx + 46, 152, 20, 14, 2, "#7a4f2b");
        if (hit == null) { const u = (X.t / SWEEP) % 2; x = u < 1 ? u : 2 - u; if (X.t > LIMIT) { hit = -1; o.end(0); } }
        const k = hit > 0 ? (X.t - hit) / 210 : 0;
        for (let i = 9; i >= broke; i--) slab(TOP + i * H, 0);
        if (landed && broke < n && X.t - landed > broke * 34) { const y = TOP + broke * H; parts.push({ y, s: -1, t: 0 }, { y, s: 1, t: 0 }); X.spray(cx, y + 5, 7, ["#8fa1ba", "#53647d", "#d9e2ee"], .8); X.shake(5 + broke * .7); o.snd("knock", .5, .8 + broke * .07); broke++; }
        parts.forEach((p) => { p.t += dt / 1000; if (p.t < .5) { q.globalAlpha = clamp((.5 - p.t) * 5); slab(Math.min(146, p.y + 260 * p.t * p.t), p.s, p.s * (40 * p.t + 90 * p.t * p.t), p.s * Math.min(.5, p.t * 1.5)); q.globalAlpha = 1; } });
        const deep = TOP + (landed ? broke * H : 0), up = k > 0 && k < 1; // 뛰어올라 기와 위로
        if (hit > 0) X.man(o.me, k < 1 ? cx - 118 + 118 * k : cx, k < 1 ? 166 - (166 - TOP) * k - Math.sin(Math.PI * Math.min(1, k)) * 34 : deep, 62, { air: 1, r: up ? .35 * (1 - k) : 0, sy: landed && X.t - landed < 120 ? .82 : 1, sx: landed && X.t - landed < 120 ? 1.14 : 1 }); else X.man(o.me, cx - 118, 166, 62, { sy: 1 + Math.sin(X.t / 130) * .02 });
        if (k >= 1 && !landed) { landed = X.t || 1; X.stop(70); X.boom(cx, TOP + 4, .7 + v / 130); X.shake(8 + v / 9); X.flash = v > 90 ? .8 : .35; o.snd("slam", .4 + v / 190); }
        if (landed && broke >= n) X.say(`${n}장!`, cx + 128, 78, 36, v > 90 ? "#ffd84d" : "#fff", 1 + .5 * (1 - out((X.t - landed - n * 34) / 180)));
        const g = q.createLinearGradient(24, 0, W - 24, 0); [[0, "#5fb4ff"], [.36, "#ffc93c"], [.46, "#ff4f5e"], [.54, "#ff4f5e"], [.64, "#ffc93c"], [1, "#5fb4ff"]].forEach(([a, c]) => g.addColorStop(a, c)); X.box(22, 178, W - 44, 14, 7, "#fff"); X.box(24, 180, W - 48, 10, 5, g); X.box(24 + (W - 48) * x - 3.5, 173, 7, 24, 3.5, "#fff"); X.box(24 + (W - 48) * x - 2, 174.5, 4, 21, 2, "#17325a");
      });
      return () => { if (hit != null) return; hit = X.t || 1; v = o.ease(Math.max(1, Math.round((100 - Math.abs(x - .5) * 200) * 10) / 10)); n = CM.games.tiles(v); o.snd("press", .4); setTimeout(() => o.end(v), 560 + n * 34 + 650); };
    },
    // 순간 승부: 마주 보다가 느낌표가 뜨는 순간. 그 전에 누르면 실패
    duel(s, o) {
      const X = table(s, ["#2b2354", "#a4486a", "#f3a35c"], "play/bg-duel.webp"), { q, W } = X, r = rnd(o.seed), WAIT = 1100 + r() * 2300; let shown = 0, hit = null, v = 0; const L = W * .27, R = W * .73, G = 172;
      X.run(() => {
        if (!X.art) { q.fillStyle = "#ffd98a"; q.beginPath(); q.arc(W / 2, 128, 46, 0, 7); q.fill(); } ground(X, "#4a2b45", "#2b1a30");
        const k = hit ? out((X.t - hit) / 110) : 0, win = v > 0 && v <= 450, calm = hit ? 0 : Math.sin(X.t / 240) * .012;
        const mx = v ? L + (R + 46 - L) * k : L; X.man(o.me, mx, G, 74, { sy: 1 + calm, r: v && k < 1 ? .3 : v ? .06 : hit ? -.22 : 0 });
        const fall = win ? out((X.t - hit - 260) / 260) : 0; X.man(o.foe, v ? R - 40 * k * (fall ? 1 : .4) : R, G, 74, { flip: 1, sy: 1 - calm, r: -fall * 1.35, dy: fall * 4 });
        if (v && X.t - hit < 420) { const u = clamp((X.t - hit) / 420); q.save(); q.globalAlpha = 1 - u; q.strokeStyle = "#fff"; q.lineWidth = 7 * (1 - u) + 1; q.lineCap = "round"; q.beginPath(); q.moveTo(L - 10, G - 6); q.quadraticCurveTo(W / 2, G - 74, R + 60, G - 62); q.stroke(); q.restore(); }
        if (!hit && !shown && X.t >= WAIT) { shown = performance.now(); o.snd("alert", .6); }
        if (shown && !hit) { const p = out((performance.now() - shown) / 90); X.say("!", W / 2, 76, 108, "#f0283c", 1.5 - .5 * p, "#fff", .13); if (performance.now() - shown > 1500) { hit = X.t; v = 0; o.end(0); X.late = 1; } }
        if (hit) X.say(v ? `${(v / 1000).toFixed(3)}초` : X.late ? "늦었어요!" : "너무 빨랐어요!", W / 2, 56, 36, v && v < 300 ? "#ffd84d" : "#fff", 1 + .5 * (1 - out((X.t - hit) / 180)));
      });
      return () => { if (hit) return; const late = shown ? performance.now() - shown : 0; hit = X.t || 1; v = shown ? o.ease(Math.max(1, Math.round(late))) : 0; if (v) { X.flash = 1; X.stop(90); X.shake(16); X.boom(R, G - 40, 1.1); o.snd("hit", .8, 1.1); setTimeout(() => o.snd("thud", .5), 320); } else o.snd("nope", .5); setTimeout(() => o.end(v), 1250); };
    },
    // 홈런 치기: 공이 방망이 앞에 오는 순간. 어긋난 만큼 덜 날아감
    homer(s, o) {
      const X = table(s, ["#7cc6f5", "#dff3ff"], "play/bg-homer.webp"), { q, W } = X, r = rnd(o.seed), WIND = 700 + r() * 900, FLY = 470 + r() * 330, AT = WIND + FLY, bx = W * .27, by = 122, px = W * .88; X.wide = .2; let hit = null, v = 0, trail = [], over = false;
      const ball = (x, y, z) => { const g = q.createRadialGradient(x - z * .3, y - z * .35, z * .1, x, y, z); g.addColorStop(0, "#fff"); g.addColorStop(1, "#c9d3df"); q.fillStyle = g; q.beginPath(); q.arc(x, y, z, 0, 7); q.fill(); q.strokeStyle = "#5b6f8c"; q.lineWidth = 1.2; q.stroke(); q.save(); q.clip(); q.strokeStyle = "#e2574c"; q.lineWidth = z * .16; q.beginPath(); q.arc(x - z * .95, y, z * .85, -.7, .7); q.stroke(); q.beginPath(); q.arc(x + z * .95, y, z * .85, 2.45, 3.85); q.stroke(); q.restore(); };
      X.run(() => {
        const far = v && hit ? out((X.t - hit) / 1000) : 0; if (X.art) { if (far) X.back(far * W * .2); } else { q.save(); q.translate(-far * W * .25, 0); q.fillStyle = "#4f9a57"; q.fillRect(0, 128, W * 1.6, 40); q.fillStyle = "#2f6f3b"; for (let i = 0; i < 14; i++) q.fillRect(i * W * .12, 122, W * .1, 14); q.restore(); } ground(X, "#d9a566", "#bd8748");
        const t = X.t, u = (t - WIND) / FLY, wind = clamp(1 - Math.abs(t - WIND + 120) / 260); X.man(o.foe, px, 164, 52, { flip: 1, r: -wind * .3, dy: -wind * 6 });
        const sw = hit ? out((t - hit) / 90) : 0; X.man(o.me, bx - 40, 172, 78, { r: sw * .16 }); q.save(); q.translate(bx - 22, 128); q.rotate(-2.2 + sw * 2.55 + (hit ? 0 : Math.sin(t / 150) * .05)); const g = q.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, "#f6cf8f"); g.addColorStop(1, "#a96a2c"); q.fillStyle = g; q.beginPath(); q.moveTo(0, -2.2); q.lineTo(26, -3); q.quadraticCurveTo(58, -7, 62, 0); q.quadraticCurveTo(58, 7, 26, 3); q.lineTo(0, 2.2); q.fill(); q.restore();
        if (!hit || !v) { if (u >= 0) { const x = px - 20 - (px - 20 - bx) * u, y = 112 - Math.sin(Math.PI * clamp(u)) * 14 + (by - 112) * u; if (x > -30) ball(x, y, 8 + 4 * clamp(u)); } if (!hit) { q.strokeStyle = "#ffffffb8"; q.lineWidth = 2; q.setLineDash([5, 5]); q.beginPath(); q.arc(bx, by, 17, 0, 7); q.stroke(); q.setLineDash([]); } }
        else { const f = (t - hit) / 1000, P = .35 + v / 150 * .65, x = bx + f * W * .95 * P, y = by - f * 250 * P + 95 * f * f; trail.push([x, y]); if (trail.length > 16) trail.shift(); trail.forEach(([a, b], i) => { q.fillStyle = `rgba(255,216,77,${i / 26})`; q.beginPath(); q.arc(a, b, 2 + i * .45, 0, 7); q.fill(); }); ball(x, y, 11); X.say(`${(v * out((t - hit) / 800)).toFixed(1)}m`, W * .55, 84, 42, v >= 120 ? "#ffd84d" : "#fff"); if (v >= 120 && t - hit > 700) X.say("홈런!", W * .55, 40, 30, "#ff6b5e", 1 + .5 * (1 - out((t - hit - 700) / 180))); }
        if ((hit && !v && t - hit > 60) || over) X.say("헛스윙!", W * .55, 76, 36); if (!hit && !over && t > AT + 260) { over = true; o.snd("bad", .4); setTimeout(() => o.end(0), 700); }
      });
      return () => { if (hit || over) return; hit = X.t || 1; v = o.ease(CM.games.fly(Math.abs(X.t - AT))); if (v) { X.stop(80 + v * .5); X.shake(8 + v / 10); X.flash = v >= 120 ? .9 : .4; X.boom(bx + 4, by, .6 + v / 170); X.spray(bx, by, 14, ["#ffd84d", "#fff", "#ff9b3d"]); o.snd("hit", .5 + v / 300, 1.15); if (v >= 120) setTimeout(() => o.snd("firework", .5), 750); } else o.snd("fly", .4, 1.3); setTimeout(() => o.end(v), v ? 1450 : 900); };
    },
    // 펀치 기계: 힘이 차올랐다가 끝에서 뚝 떨어짐. 갈수록 빨라짐
    punch(s, o) {
      const X = table(s, ["#1b2c5e", "#4a3b8f"], "play/bg-punch.webp"), { q, W } = X, bx = W * .56, LAPS = [1150, 950, 800, 700, 640, 640]; let hit = null, v = 0, p = 0, done = false; const gx = W * .82;
      const power = (t) => { for (const n of LAPS) { if (t < n) return Math.min(1, Math.pow(t / (n - 45), 1.7)); t -= n; } return -1; };
      X.run(() => {
        ground(X, "#2a2150", "#17123a"); if (hit == null) { p = power(X.t); if (p < 0) { p = 0; hit = -1; o.end(0); } }
        const k = hit > 0 ? (X.t - hit) / 100 : 0, after = k > 1 ? (X.t - hit - 100) / 1000 : 0; if (k >= 1 && !done) { done = true; X.stop(60 + v * .8); X.shake(6 + v / 6); X.flash = v > 90 ? .9 : .3; X.boom(bx - 24, 104, .6 + v / 110); X.spray(bx - 24, 104, 6 + v / 6, ["#ffd84d", "#fff", "#ff6b5e"], .6 + v / 120); o.snd(v > 60 ? "slam" : "hit", .4 + v / 200); }
        q.save(); q.translate(bx, 8); q.rotate(-(done ? Math.sin(after * 11) * Math.exp(-after * 2.2) * (.2 + v / 105) : 0)); q.strokeStyle = "#c6cede"; q.lineWidth = 3; q.beginPath(); q.moveTo(0, -20); q.lineTo(0, 44); q.stroke(); const g = q.createLinearGradient(-26, 0, 26, 0); g.addColorStop(0, "#ff8274"); g.addColorStop(.4, "#e2433a"); g.addColorStop(1, "#8d1c22"); X.box(-26, 42, 52, 98, 20, g); X.box(-26, 66, 52, 7, 0, "#ffffff40"); X.box(-26, 112, 52, 7, 0, "#ffffff40"); q.restore();
        const go = k > 0 ? (k < 1 ? k * k : Math.max(0, 1 - after * 3)) : 0; X.man(o.me, bx - 112 + 56 * go, 172, 80, { r: hit > 0 ? .34 * go : -.12 * p, sx: 1 + .08 * go, sy: 1 - .05 * p * (hit ? 0 : 1) });
        X.box(gx - 15, 18, 30, 146, 9, "#0b1636"); const f = hit > 0 ? v / 100 : p, h = 138 * f, gg = q.createLinearGradient(0, 160, 0, 22); gg.addColorStop(0, "#5fb4ff"); gg.addColorStop(.6, "#ffc93c"); gg.addColorStop(1, "#ff3f4f"); X.box(gx - 11, 160 - h, 22, h, 6, gg); q.fillStyle = "#fff"; q.fillRect(gx - 19, 21, 38, 3);
        if (done) X.say(`${Math.round(v * 9.99 * out(after / .55))}`, W * .27, 52, 48, v > 90 ? "#ffd84d" : "#fff");
      });
      return () => { if (hit != null) return; hit = X.t || 1; v = o.ease(Math.max(1, Math.round(p * 1000) / 10)); o.snd("press", .3); setTimeout(() => o.end(v), 1500); };
    },
  };
  const choose = (q) => `<article class="cs pg"><span class="clk"></span><header><small>미니게임 · 이기면 구슬 하나</small><h2>어떤 놀이를 할까요?</h2></header><div class="pg__c" data-n="${q.list.length}">${q.list.map((id) => `<button data-play="${id}"><b>${G0[id].name}</b><span>${G0[id].how}</span></button>`).join("")}</div></article>`;
  const face = (s, k) => `<span class="vt__f">${A.face(k, s.players[k].char)}</span>`, row = (s, k, more, cls = "") => `<li class="${cls}" data-p="${k}" style="--c:${A.SEATS[k].color}">${face(s, k)}<b>${esc(s.players[k].name)}</b>${more}</li>`;
  const state = (q, k) => (q.wait.includes(k) ? "하는 중" : "끝!");
  // k = 지금 하는 자리. 한 기기에서 여럿이 하면 누구 차례인지 적음
  const html = (s, q, k, many) => `<article class="cs pl" data-game="${q.game}" style="--c:${A.SEATS[k].color}"><span class="clk"></span><header><small>${many ? `${esc(s.players[k].name)} 차례 · ` : ""}${G0[q.game].name}</small><h2>${G0[q.game].how}</h2></header><div class="pl__s"><b>${G0[q.game].name}</b></div><button class="bt bt--go pl__b" type="button">시작</button><ul class="pl__p">${q.all.filter((x) => s.players[x].alive).map((x) => row(s, x, `<em>${state(q, x)}</em>`)).join("")}</ul></article>`;
  const marks = (box, q) => q.all.forEach((k) => { const e = box.querySelector(`.pl__p [data-p="${k}"] em`); if (e) e.textContent = state(q, k); }); // 다른 사람이 끝냄: 표시만 바꿈
  // 「시작」을 누르면 5초가 흐름 → 놀이가 끝나면 done(값)
  function run(box, q, o) { // o = { snd, me · foe { char, seat }, done }
    const s = { box, stage: box.querySelector(".pl__s"), btn: box.querySelector(".pl__b") }; let hit = null, over = false; const end = (v) => { if (over || !box.isConnected) return; over = true; s.btn.disabled = true; box.classList.add("is-over"); setTimeout(() => { if (box.isConnected) o.done(v); }, 350); };
    pic(HIT); [o.me, o.foe].forEach((w) => pic(A.dyed(w.char || "architect", "token", w.seat))); const tap = (e) => { if (over || (!hit && e.currentTarget !== s.btn)) return; if (hit) { return hit(); } o.snd("tap", .4); box.classList.add("is-go"); hit = RUN[q.game](s, { quiz: q.quiz, ease: (v) => CM.games.ease(q.game, v, ((q.wide || []).find((x) => x[0] === o.me.seat) || [0, 0])[1]), seed: q.seed, snd: o.snd, me: o.me, foe: o.foe, end }); };
    press(s.btn, tap); press(s.stage, tap); // 시작한 뒤에는 놀이 자리를 눌러도 됨
  }
  // 결과: 잘한 순서로. e = 기록의 match
  function result(s, e) {
    const g = G0[e.game], list = e.who.slice().sort((a, b) => (b.p === e.won) - (a.p === e.won) || g.score(b.v) - g.score(a.v));
    return `<article class="cs pl is-end"><header><small>${g.name}</small><h2>${e.won == null ? e.quiz ? "아무도 못 맞혔어요" : "아무도 못 이겼어요" : e.amt ? `${esc(s.players[e.won].name)}, ${CM.money(e.amt)}!` : `${esc(s.players[e.won].name)}, 구슬 하나!`}</h2>${e.quiz ? `<p class="sp__w">${esc(e.quiz.why)}</p>` : ""}</header><ul class="pl__r">${list.map((x, n) => row(s, x.p, `<em>${g.fmt(x.v)}</em>${e.quiz ? "" : marbles(s.players[x.p].marbles || 0)}`, x.p === e.won ? "is-won" : "")).join("")}</ul></article>`;
  }
  CM.play = { RUN, LIMIT, live, choose, html, run, marks, result, marbles };
})(globalThis);
