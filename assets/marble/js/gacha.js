/**
 * CREW MARBLE — 용원 문방구 뽑기 기계. 손잡이를 손가락으로 한 바퀴 돌리면 캡슐 하나가 떨어져 굴러 나옴(사용자 2027-01-01 「진짜 뽑기처럼 돌려서 나오게하자」)
 *   html() 창 · run(box, o) 돌리기. o = { snd, done } — 캡슐이 나오면 done() 한 번. 무엇이 들었는지는 규칙(yongwon.js)이 정하고, 여는 모습은 stall.js 의 got
 *   돌리는 법: 기계 어디를 잡고 돌려도 되고, 톡 누르면 반의반 바퀴. 거꾸로는 안 돌아감. 높이 200 을 기준으로 그림(U)
 */
(function (root) {
  const CM = root.CM, TAU = Math.PI * 2, NEED = TAU - .04, CLICK = Math.PI / 6, K = [-.4, 140.8, 19.5], DOOR = [-.3, 179], BOX = [-40.2, 40.7, 13, 109], R = 12.6; // K 손잡이 · DOOR 나오는 곳 · BOX 유리통(왼 · 오른 · 위 · 아래)
  const pic = (src) => { const i = new Image(); i.onload = () => { i.ok = true; }; i.src = src; return i; }, BODY = pic("town/gacha.webp?v=1"), DIAL = pic("town/gacha-dial.webp?v=1"); // 사용자가 고른 그림(scripts/marble/orbart.py)
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out = (u) => 1 - (1 - clamp(u)) ** 3;
  const html = () => `<article class="cs gm"><span class="clk"></span><header><small>문방구 뽑기</small><h2>손잡이를 돌려요!</h2></header><div class="gm__s" role="button" tabindex="0" aria-label="손잡이 돌리기"></div></article>`;

  function run(box, o) {
    const el = box.querySelector(".gm__s"), cv = document.createElement("canvas"), q = cv.getContext("2d"), w = el.clientWidth, h = el.clientHeight, U = Math.min(h / 212, w / 150), d = Math.min(2, devicePixelRatio || 1), cx = w / U / 2, oy = (h / U - 200) / 2; cv.width = w * d; cv.height = h * d; el.append(cv);
    const balls = CM.stall.ART.slice().sort(() => Math.random() - .5).slice(0, 10).map((id, i) => ({ x: -26 + (i % 3) * 26 + (i % 2) * 2, y: 24 + Math.floor(i / 3) * 24, vx: 0, vy: 0, a: (Math.random() - .5) * 1.2, im: pic(CM.stall.orb(id)) }));
    let ang = 0, show = 0, push = 0, clicks = 0, grab = null, over = false, fall = null, last = performance.now(), shake = 0, t = 0, idle = 0;
    const grad = (x0, y0, x1, y1, ...s) => { const g = q.createLinearGradient(x0, y0, x1, y1); s.forEach(([a, c]) => g.addColorStop(a, c)); return g; }, rr = (x, y, a, b, r, f) => { q.fillStyle = f; q.beginPath(); q.roundRect(x, y, a, b, r); q.fill(); };
    const orb = (x, y, r, a, im) => { if (!im.ok) return; q.save(); q.translate(x, y); q.rotate(a); q.drawImage(im, -r, -r, r * 2, r * 2); q.restore(); };
    // 나온 캡슐은 빛에 싸여 있음: 무엇인지는 summon.js 가 보여 줌
    function glow(x, y, r) { const g = q.createRadialGradient(x, y, r * .2, x, y, r * 1.7); g.addColorStop(0, "#fffdf2"); g.addColorStop(.56, "#fff3c4"); g.addColorStop(.62, "#ffe08a73"); g.addColorStop(1, "#ffd25a00"); q.fillStyle = g; q.beginPath(); q.arc(x, y, r * 1.7, 0, TAU); q.fill(); }
    function physics(e) { // 둥근 캡슐이 쌓이고 밀치는 만큼만
      for (const b of balls) { b.vy += 620 * e; b.vx *= .985; b.x += b.vx * e; b.y += b.vy * e; b.a += b.vx * e / R; }
      for (let n = 0; n < 4; n++) {
        for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; if (l >= R * 2) continue; const k = (R * 2 - l) / 2 / l, v = ((b.vx - a.vx) * dx + (b.vy - a.vy) * dy) / l; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; if (v < 0) { const m = v * .55 / l; a.vx += dx * m; a.vy += dy * m; b.vx -= dx * m; b.vy -= dy * m; } }
        for (const b of balls) { if (b.x < BOX[0] + R) { b.x = BOX[0] + R; b.vx = Math.abs(b.vx) * .3; } if (b.x > BOX[1] - R) { b.x = BOX[1] - R; b.vx = -Math.abs(b.vx) * .3; } if (b.y > BOX[3] - R) { b.y = BOX[3] - R; b.vy = -Math.abs(b.vy) * .18; b.vx *= .9; } if (b.y < BOX[2] + R) { b.y = BOX[2] + R; b.vy = Math.abs(b.vy) * .2; } }
      }
    }
    const mixy = (v, y2) => DOOR[1] + (y2 - DOOR[1]) * v, stir = (v) => balls.forEach((b) => { const low = clamp((b.y - 30) / 60); b.vx += (Math.random() - .5) * 150 * v * low; b.vy -= Math.random() * 130 * v * low; });
    function turn(by) { // 앞으로만
      if (over || by <= 0) return; ang += by; idle = 0; while (clicks < Math.floor(ang / CLICK)) { clicks++; o.snd("tick", .35, .7 + clicks * .03); stir(.9); shake = 1.6; }
      if (ang >= NEED) { over = true; grab = null; const b = balls.filter((x) => x.y > 70).sort((a, c) => Math.abs(a.x - 30) - Math.abs(c.x - 30))[0] || balls[0]; balls.splice(balls.indexOf(b), 1); fall = { t: 0, c: "#ffe08a", n: 0 }; o.snd("knock", .7, .8); stir(1.6); shake = 5; box.classList.add("is-out"); }
    }
    const at = (e) => { const r = cv.getBoundingClientRect(); return Math.atan2((e.clientY - r.top) / r.height * (h / U) - oy - K[1], (e.clientX - r.left) / r.width * 2 * cx - cx - K[0]); };
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); if (over) return; grab = { a: at(e), sum: 0 }; try { el.setPointerCapture(e.pointerId); } catch (x) { /* 못 잡아도 돌아감 */ } o.snd("press", .3); });
    el.addEventListener("pointermove", (e) => { if (!grab || over) return; const a = at(e); let by = a - grab.a; if (by > Math.PI) by -= TAU; if (by < -Math.PI) by += TAU; grab.a = a; grab.sum += Math.abs(by); turn(Math.min(.8, by)); });
    const off = () => { if (grab && !over && grab.sum < .15) push += TAU / 4; grab = null; }; el.addEventListener("pointerup", off); el.addEventListener("pointercancel", () => { grab = null; }); el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); push += TAU / 4; } });

    (function frame() {
      if (!box.isConnected) return; const n = performance.now(), dt = Math.min(33, n - last), e = dt / 1000; last = n; t += dt; idle += dt; if (push > 0) { const v = Math.min(push, e * 9); push -= v; turn(v); } show += (ang - show) * Math.min(1, e * 26); physics(e); shake *= Math.pow(.002, e);
      q.setTransform(d * U, 0, 0, d * U, 0, 0); q.clearRect(0, 0, w / U, h / U); q.translate(cx + (Math.random() - .5) * shake, oy + (Math.random() - .5) * shake);
      const beam = q.createLinearGradient(0, -oy, 0, 195); beam.addColorStop(0, "#bcd2ff4d"); beam.addColorStop(1, "#bcd2ff00"); q.fillStyle = beam; for (const z of [1, .7]) { q.beginPath(); q.moveTo(-26 * z, -oy); q.lineTo(26 * z, -oy); q.lineTo(128 * z, 196); q.lineTo(-128 * z, 196); q.fill(); } const pool = q.createRadialGradient(0, 0, 0, 0, 0, 130); pool.addColorStop(0, "#a9c4ff59"); pool.addColorStop(1, "#a9c4ff00"); q.save(); q.translate(0, 192); q.scale(1, .13); q.fillStyle = pool; q.beginPath(); q.arc(0, 0, 130, 0, TAU); q.fill(); q.restore(); // 위에서 떨어지는 조명
      q.fillStyle = "#04122a80"; q.beginPath(); q.ellipse(0, 199, 62, 5, 0, 0, TAU); q.fill(); if (BODY.ok) q.drawImage(BODY, -50.4, 0, 100.8, 200);
      q.save(); q.beginPath(); q.rect(BOX[0], BOX[2] - 2, BOX[1] - BOX[0], BOX[3] - BOX[2] + 3); q.clip(); balls.forEach((b) => orb(b.x, b.y, R, b.a, b.im)); // 유리통 속
      q.fillStyle = grad(BOX[0], 0, BOX[1], 60, [0, "#ffffff4d"], [.2, "#ffffff14"], [.34, "#ffffff2e"], [.36, "#ffffff00"], [1, "#ffffff00"]); q.fillRect(BOX[0], BOX[2] - 2, 90, 110); q.restore();
      { // 손잡이
        const [x, y, r] = K; q.save(); q.translate(x, y); q.rotate(show); if (DIAL.ok) q.drawImage(DIAL, -18.14, -18.14, 36.28, 36.28); q.restore();
        q.lineCap = "round"; q.strokeStyle = "#7d0f14"; q.lineWidth = 3.4; q.beginPath(); q.arc(x, y, r + 3.4, 0, TAU); q.stroke(); if (show > .01) { q.strokeStyle = "#fff"; q.beginPath(); q.arc(x, y, r + 3.4, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(show / NEED)); q.stroke(); } // 돌린 만큼 참
        if (!grab && idle > 500 && !over) { const a = -.9 + ((t / 1100) % 1) * 1.9, rr2 = r + 14; q.globalAlpha = .55 + .45 * Math.sin(t / 180); q.strokeStyle = "#fff"; q.lineWidth = 3.6; q.beginPath(); q.arc(x, y, rr2, -1.5 + a * .4, .1 + a * .4); q.stroke(); const z = .1 + a * .4, px = x + Math.cos(z) * rr2, py = y + Math.sin(z) * rr2; q.save(); q.translate(px, py); q.rotate(z + Math.PI / 2); q.beginPath(); q.moveTo(-5, -6.5); q.lineTo(3.5, 0); q.lineTo(-5, 6.5); q.stroke(); q.restore(); q.globalAlpha = 1; } // 돌리는 쪽
      }
      if (fall) { // 떨어져 튀고 → 기계가 어둠에 잠기며 → 조명 아래 가운데로. 마지막 크기와 자리가 summon.js 의 첫 모습과 같음
        fall.t += e; const u = fall.t, v = out((u - .34) / .5), R2 = Math.min(h * .21, w * .3) / U, y2 = h * .47 / U - oy; if (v > 0) { q.globalAlpha = .93 * v; q.fillStyle = "#03050c"; q.fillRect(-cx - 9, -oy - 9, w / U + 18, h / U + 18); q.globalAlpha = v; const z = q.createRadialGradient(DOOR[0] * (1 - v), mixy(v, y2), 0, DOOR[0] * (1 - v), mixy(v, y2), R2 * 2.6); z.addColorStop(0, fall.c + "66"); z.addColorStop(1, fall.c + "00"); q.fillStyle = z; q.fillRect(-cx, -oy, w / U, h / U); q.globalAlpha = 1; }
        if (u < .34) { q.save(); q.beginPath(); q.roundRect(-16.4, 165, 32.2, 26, 3); q.clip(); glow(DOOR[0], 152 + 27 * (u / .34) ** 2, 10.5); q.restore(); } else { if (!fall.n) { fall.n = 1; o.snd("thud", .5, 1.3); shake = 4; } glow(DOOR[0] * (1 - v), mixy(v, y2) - Math.abs(Math.sin(clamp((u - .34) / .5) * Math.PI * 1.5)) * 12 * (1 - v), 10.5 + (R2 - 10.5) * v); if (u > .96 && fall.n === 1) { fall.n = 2; o.done(); } } }
      requestAnimationFrame(frame);
    })();
  }
  const X = { html, run };
  CM.gacha = X;
})(globalThis);
