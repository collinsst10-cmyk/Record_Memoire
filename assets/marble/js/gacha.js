/**
 * CREW MARBLE — 용원 캡슐뽑기 기계. 손잡이를 손가락으로 한 바퀴 돌리면 캡슐 하나가 떨어져 굴러 나옴(사용자 2027-01-01 「진짜 뽑기처럼 돌려서 나오게하자」)
 *   html() 창 · run(box, o) 돌리기. o = { snd, done } — 캡슐이 나오면 done() 한 번. 무엇이 들었는지는 규칙(yongwon.js)이 정하고, 여는 모습은 stall.js 의 got
 *   손잡이는 기계 오른쪽에 크게 따로(사용자 2027-01-02 「돌리는거 따로 빼서 돌리게는 안되나? 지금은 너무 작다」). 기계의 작은 손잡이도 같이 돌아감
 *   다른 사람 화면(o.watch): put("g0.53") 돌린 만큼 따라 돌고, finish() 나온 것이 정해지면 끝까지 돌아 캡슐이 나온 뒤 풀리는 약속. 내 것은 o.tell 로 돌린 만큼 보냄
 *   돌리는 법: 화면 어디를 잡고 돌려도 되고, 톡 누르면 반의반 바퀴. 거꾸로는 안 돌아감. 높이 200 을 기준으로 그림(U)
 */
(function (root) {
  const CM = root.CM, TAU = Math.PI * 2, NEED = TAU - .04, CLICK = Math.PI / 6, K = [-22.3, 139.1, 14.6], DOOR = [27.9, 150.4], HOLE = [13.6, 130.9, 28.6, 31.2], BOX = [-39.4, 41.0, 21.7, 103.4], R = 11.6, ROOM = [-263.9, -17.6, 527.3, 226.0]; // K 손잡이 · DOOR 나오는 곳 · HOLE 구멍(왼 · 위 · 너비 · 높이) · BOX 유리통(왼 · 오른 · 위 · 아래) · ROOM 뽑기방 그림 자리. 그림을 바꾸면 여기 숫자만 다시 재면 됨
  const pic = (src) => { const i = new Image(); i.onload = () => { i.ok = true; }; i.src = src; return i; }, BODY = pic("town/gacha-room.webp?v=1"), DIAL = pic("town/gacha-knob.webp?v=1"); // 요즘 캡슐 뽑기방(scripts/marble/gachart.py)
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out = (u) => 1 - (1 - clamp(u)) ** 3;
  const html = (o = {}) => `<article class="cs gm${o.watch ? " is-watch" : ""}"><span class="clk"></span><header><h2>${o.watch ? `${CM.cards.esc(o.name || "")} 차례` : "손잡이를 돌려요!"}</h2></header><div class="gm__s"${o.watch ? "" : ` role="button" tabindex="0" aria-label="손잡이 돌리기"`}></div></article>`;

  function run(box, o) {
    const el = box.querySelector(".gm__s"), cv = document.createElement("canvas"), q = cv.getContext("2d"), w = el.clientWidth, h = el.clientHeight, U = Math.min(h / 212, w / 150), d = Math.min(2, devicePixelRatio || 1), cx = w / U / 2, oy = (h / U - 200) / 2, SH = Math.min(100, cx - 61 - Math.max(8, (2 * cx - 244) / 3)), B = [SH * 2, 113, 50]; cv.width = w * d; cv.height = h * d; el.append(cv);
    const balls = CM.stall.ART.slice().sort(() => Math.random() - .5).slice(0, 10).map((id, i) => ({ x: -25 + (i % 3) * 25 + (i % 2) * 2, y: 35 + Math.floor(i / 3) * 21, vx: 0, vy: 0, a: (Math.random() - .5) * 1.2, im: pic(CM.stall.orb(id)) }));
    let ang = 0, show = 0, push = 0, clicks = 0, grab = null, over = false, fall = null, last = performance.now(), shake = 0, t = 0, idle = 0, rate = 9, ended = null; // 기계는 왼쪽, 손잡이는 오른쪽으로 SH 만큼씩: 두 바깥 여백과 사이가 같아짐(사용자 2027-01-02 「기계만 너무 가운데다 왼쪽에 여백이 있는데. 그래서 오른쪽은 좀 좁아보여」) · B 큰 손잡이(기계에서 잰 가운데 x · y · 반지름)
    { const t = box.querySelector("header"); t.style.left = (cx + SH) * U + "px"; t.style.top = (oy + 27) * U + "px"; }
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
      if (over || by <= 0) return; if (o.cap) by = Math.min(by, Math.max(0, NEED * .94 - ang)); ang += by; idle = 0; if (o.tell) o.tell("g" + clamp(ang / NEED).toFixed(2)); while (clicks < Math.floor(ang / CLICK)) { clicks++; o.snd("tick", .35, .7 + clicks * .03); buzz(9); stir(.9); shake = 1.6; }
      if (ang >= NEED) { over = true; grab = null; const b = balls.filter((x) => x.y > 70).sort((a, c) => Math.abs(a.x - 30) - Math.abs(c.x - 30))[0] || balls[0]; balls.splice(balls.indexOf(b), 1); fall = { t: 0, c: "#ffe08a", n: 0 }; o.snd("knock", .7, .8); buzz([26, 40, 18]); stir(1.6); shake = 5; box.classList.add("is-out"); }
    }
    const at = (e) => { const r = cv.getBoundingClientRect(); return Math.atan2((e.clientY - r.top) / r.height * (h / U) - oy - B[1], (e.clientX - r.left) / r.width * 2 * cx - cx + SH - B[0]); };
    const buzz = (n) => { if (!o.watch) try { navigator.vibrate && navigator.vibrate(n); } catch (e) { /* 진동이 없는 기기 */ } };
    if (!o.watch) { el.addEventListener("pointerdown", (e) => { e.preventDefault(); if (over) return; grab = { a: at(e), sum: 0 }; try { el.setPointerCapture(e.pointerId); } catch (x) { /* 못 잡아도 돌아감 */ } o.snd("press", .3); });
    el.addEventListener("pointermove", (e) => { if (!grab || over) return; const a = at(e); let by = a - grab.a; if (by > Math.PI) by -= TAU; if (by < -Math.PI) by += TAU; grab.a = a; grab.sum += Math.abs(by); turn(Math.min(.8, by)); });
    const off = () => { if (grab && !over && grab.sum < .15) push += TAU / 4; grab = null; }; el.addEventListener("pointerup", off); el.addEventListener("pointercancel", () => { grab = null; }); el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); push += TAU / 4; } }); }

    // 오른쪽의 큰 손잡이: 은색 테두리 · 돌린 만큼 차는 노란 띠 · 돌리는 쪽 화살표
    function knob() {
      const [x, y, r] = B, a0 = -Math.PI / 2, arc = (k, a, b, c, lw) => { q.strokeStyle = c; q.lineWidth = lw; q.beginPath(); q.arc(x, y, k, a, b); q.stroke(); };
      q.fillStyle = "#0009"; q.beginPath(); q.ellipse(x, y + r * .16, r * 1.2, r * 1.19, 0, 0, TAU); q.fill();
      q.fillStyle = grad(x - r, y - r * 1.2, x + r, y + r * 1.2, [0, "#fbfcff"], [.3, "#aab4c6"], [.52, "#eef2f8"], [.78, "#8591a8"], [1, "#d5dce8"]); q.beginPath(); q.arc(x, y, r * 1.2, 0, TAU); q.fill();
      q.fillStyle = "#111a31"; q.beginPath(); q.arc(x, y, r * 1.13, 0, TAU); q.fill(); q.lineCap = "round"; if (show > .01) { q.shadowColor = "#ffc933"; q.shadowBlur = 9 * U * d; arc(r * 1.06, a0, a0 + TAU * clamp(show / NEED), "#ffc933", r * .1); q.shadowBlur = 0; }
      q.save(); q.translate(x, y); q.rotate(show); if (DIAL.ok) q.drawImage(DIAL, -r, -r, r * 2, r * 2); q.restore();
      if (!o.watch && !grab && idle > 500 && !over) { const k = r * 1.06, z = -1.1 + ((t / 1300) % 1) * 1.7; arc(k, z - .9, z, "#ff9416", r * .1); q.save(); q.translate(x + Math.cos(z) * k, y + Math.sin(z) * k); q.rotate(z + Math.PI / 2); q.fillStyle = "#ff9416"; q.beginPath(); q.moveTo(0, -r * .19); q.lineTo(r * .3, 0); q.lineTo(0, r * .19); q.closePath(); q.fill(); q.restore(); }
    }
    (function frame() {
      if (!box.isConnected) return; const n = performance.now(), dt = Math.min(33, n - last), e = dt / 1000; last = n; t += dt; idle += dt; if (push > 0) { const v = Math.min(push, e * rate); push -= v; turn(v); } show += (ang - show) * Math.min(1, e * 26); physics(e); shake *= Math.pow(.002, e);
      q.setTransform(d * U, 0, 0, d * U, 0, 0); q.clearRect(0, 0, w / U, h / U); const slide = -SH * (1 - (fall ? out((fall.t - .34) / .5) : 0)); q.translate(cx + slide + (Math.random() - .5) * shake, oy + (Math.random() - .5) * shake);
      if (BODY.ok) { q.drawImage(BODY, ...ROOM); q.save(); q.translate((ROOM[0] + ROOM[2]) * 2 - .6, 0); q.scale(-1, 1); q.drawImage(BODY, ...ROOM); q.restore(); } /* 오른쪽은 뒤집어 이어 붙임 */ q.fillStyle = grad(62, 0, 104, 0, [0, "#050a1c00"], [1, "#050a1cb8"]); q.fillRect(62, -oy - 9, cx + SH, h / U + 18); q.fillStyle = grad(-cx + SH, 0, -66, 0, [0, "#050a1cb8"], [1, "#050a1c00"]); q.fillRect(-cx - 9, -oy - 9, cx - 57, h / U + 18); // 손잡이와 기계가 도드라지게 양옆을 어둡게
      q.save(); q.beginPath(); q.rect(BOX[0], BOX[2] - 2, BOX[1] - BOX[0], BOX[3] - BOX[2] + 3); q.clip(); balls.forEach((b) => orb(b.x, b.y, R, b.a, b.im)); // 유리통 속
      if (BODY.ok) { q.globalCompositeOperation = "screen"; q.globalAlpha = .55; q.drawImage(BODY, ...ROOM); q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; } q.restore();
      { // 손잡이
        const [x, y, r] = K; q.save(); q.translate(x, y); q.rotate(show); if (DIAL.ok) q.drawImage(DIAL, -r, -r, r * 2, r * 2); q.restore();
        knob();
      }
      if (fall) { // 떨어져 튀고 → 기계가 어둠에 잠기며 → 조명 아래 가운데로. 마지막 크기와 자리가 summon.js 의 첫 모습과 같음
        fall.t += e; const u = fall.t, v = out((u - .34) / .5), R2 = Math.min(h * .21, w * .3) / U, y2 = h * .47 / U - oy; if (v > 0) { q.globalAlpha = .985 * v; q.fillStyle = "#03050c"; q.fillRect(-cx - 9, -oy - 9, w / U + 18 + SH, h / U + 18); q.globalAlpha = v; const z = q.createRadialGradient(DOOR[0] * (1 - v), mixy(v, y2), 0, DOOR[0] * (1 - v), mixy(v, y2), R2 * 2.6); z.addColorStop(0, fall.c + "66"); z.addColorStop(1, fall.c + "00"); q.fillStyle = z; q.fillRect(-cx, -oy, w / U + SH, h / U); q.globalAlpha = 1; }
        if (u < .34) { q.save(); q.beginPath(); q.roundRect(...HOLE, [14.3, 14.3, 2, 2]); q.clip(); glow(DOOR[0], HOLE[1] - 12 + (DOOR[1] - HOLE[1] + 12) * (u / .34) ** 2, 10.5); q.restore(); } else { if (!fall.n) { fall.n = 1; o.snd("thud", .5, 1.3); shake = 4; } glow(DOOR[0] * (1 - v), mixy(v, y2) - Math.abs(Math.sin(clamp((u - .34) / .5) * Math.PI * 1.5)) * 12 * (1 - v), 10.5 + (R2 - 10.5) * v); if (u > .96 && fall.n === 1) { fall.n = 2; if (o.done) o.done(); if (ended) ended(); } } }
      requestAnimationFrame(frame);
    })();
    if (o.watch) o.cap = 1;
    return { box, put(v) { if (v[0] !== "g" || over) return; const by = clamp(+v.slice(1) || 0) * NEED - ang - push; if (by > 0) push += by; },
      finish: () => new Promise((ok) => { let off = 0; ended = () => { clearTimeout(off); ok(); }; off = setTimeout(ok, 6000); /* 화면이 꺼져 있어도 게임은 이어짐 */ if (fall && fall.n === 2) return ended(); const go = () => { o.cap = 0; rate = 5.2; push = NEED + .05 - ang; }; if (ang > .1) go(); else setTimeout(go, 420); }) };
  }
  const X = { html, run };
  CM.gacha = X;
})(globalThis);
