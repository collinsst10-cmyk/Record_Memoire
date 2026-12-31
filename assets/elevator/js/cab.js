/**
 * 심야 승강기 — 엘리베이터 안. 닫힌 문 그림 한 장(img/closed.webp, 16:9)을 벽 · 틀 · 버튼판과 문 두 짝으로 나눠 화면에 맞게 다시 놓음
 * 16:9 쯤(PC)은 그림 그대로, 휴대폰 가로(더 긴 화면)는 복도를 65%로 넓히고 버튼판 · 문 닫기를 키움
 * 새 그림이 오면 closed.webp 를 바꾸고 아래 자리(1280x720 그림의 점)만 맞추면 됨
 */
window.EV = window.EV || {};
EV.cab = (function () {
  const A = {
    door: [391, 888], glass: [[440, 76, 588, 530], [692, 76, 840, 530]],     // 문 두 짝 · 창유리를 넉넉히 감싼 네모(이 안의 까만 점만 뚫음)
    fl: [342, 391], fr: [888, 938],                                          // 왼 · 오른 문틀. 버튼 판은 그림을 쓰지 않고 board() 가 그림
  };
  const WIDE = .65;                                                         // 휴대폰에서 복도가 차지하는 너비
  const SMALL = { 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71111", 8: "75757", 9: "75717" };          // 3x5 점
  const BIG = { 0: "ehhhhhe", 1: "4c4444e", 2: "eh1248v", 3: "eh161he", 4: "26aiv22", 5: "vgu11he", 6: "68guhhe", 7: "v124444", 8: "ehhehhe", 9: "ehhf12c" };   // 5x7 점(32진수 한 줄)
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext("2d", { willReadFrequently: true })]; };
  /** 화면(px)과 양옆 노치 여백 → 그림 두 장과 자리(px). 그림은 세로 720 으로 만듦 */
  function build(img, W, H, sl, sr, plain, rows, cols) {
    const FL = plain ? 0 : Math.round(rows * .125), D = 720 / rows, b = 720 - FL * D, u = H / 720, w = W / u, DX = w / cols, a = A.door, [cab, g] = cv(w, 720), src = (x0, y0, x1, y1, X, Y, X1, Y1) => g.drawImage(img, x0, y0, x1 - x0, y1 - y0, X, Y, X1 - X, Y1 - Y);
    /* 벽: from 에서 바깥(dir)으로 to 까지. 그림이 모자라면 끝을 거울처럼 이어 붙임 */
    const wall = (x0, x1, from, to, dir) => { const n = x1 - x0; for (let i = 0, p = from; dir < 0 ? p > to : p < to; i++, p += dir * n) { g.save(); g.translate(dir < 0 ? p - n : p, 0); if (i % 2) { g.translate(n, 0); g.scale(-1, 1); } g.drawImage(img, x0, 0, n, 720, 0, 0, n, 720); g.restore(); } };
    let d, L, v = [0, b], bx;                                              // bx 버튼 판의 [왼쪽, 너비]
    if (w / 720 < 1.9 || plain) {
      const o = (w - 1280) / 2; wall(0, 110, o, 0, -1); g.drawImage(img, o, 0); wall(0, 160, o + 1100, w, 1);
      d = [o + a[0], o + a[1]]; L = { top: 2.6 * b / 720 }; bx = [o + 948, 156];
    } else {
      const pw = 200, p1 = w - sr / u - 8, p0 = p1 - pw, f = 26; d = [p0 - f - w * WIDE, p0 - f]; v = [24, 24 + 538 * b / 720];   // 문은 아래 빈 철판을 잘라 창이 크게
      wall(0, 342, d[0] - 40, 0, -1); wall(1094, 1280, p1, w, 1); src(...[A.fl[0], 0, A.fl[1], 720], d[0] - 40, 0, d[0], 720); src(A.fr[0], 0, A.fr[1], 720, d[1], 0, p0, 720); L = { top: 2.2 * (b + 40) / 720 }; bx = [p0, pw];
    }
    if (FL) EV.door.floor((x, y, a, c, f) => { g.fillStyle = f; g.fillRect(x * DX, y * D, a * DX, c * D); }, 0, cols, Math.round(d[0] / DX), Math.round(d[1] / DX), rows - FL, rows, (rows - FL) / L.top);
    Object.assign(L, board(g, DX, D, Math.round(bx[0] / DX), Math.round(bx[1] / DX), 4, rows - 4, rows));
    for (const [x, y] of [[d[0] - 240, 0], [d[1] + 420, w]]) if (y ? x < y : x > y) { const q = g.createLinearGradient(x, 0, y, 0); q.addColorStop(0, "rgb(6 6 5 / 0)"); q.addColorStop(1, "rgb(6 6 5 / .8)"); g.fillStyle = q; g.fillRect(Math.min(x, y), 0, Math.abs(x - y), 720); }
    g.clearRect(d[0], 0, d[1] - d[0], b);
    const door = leaves(img, d[1] - d[0], b, ...v);
    const btn = button(L.close[2], L.close[3], DX, D);
    return { cab, door, btn, mon: L.mon, cw: L.cw, dx: L.dx * u, count: L.count.map((n) => n * u), pause: L.pause.map((n) => n * u), top: L.top, l: d[0] * u, r: d[1] * u, b: b * u, u, sign: [L.sign[0] * u, L.sign[1] * u, ...L.sign.slice(2)], close: L.close.map((n) => n * u) };
  }
  /**
   * 휴대폰 세로. 문이 위에서부터 b 까지 차지하고 버튼판은 오른쪽(콜린스 참고 화면 배치). 그림 단위는 점 하나 = 8/3
   * st · sb 위아래 안전 영역(px). l r b 문 자리, 나머지는 build 와 같음
   */
  function tall(img, W, H, st, sb, rows, cols) {
    const D = 8 / 3, w = cols * D, h = rows * D, u = W / w, [cab, g] = cv(w, h);
    /* 틀 · 문턱 · 문은 js/door.js 가 버튼 판과 같은 철판으로 그림. 자리는 화면 점(정수)이라 문이 움직여도 점이 어긋나지 않음 */
    const pad = sb / u, X = Math.round((w - Math.min(172, w * .25)) / D), l = 11, r = X - 8 - ((X - 8 - l) % 2), T = 5, B = Math.round((h - pad) / D) - EV.door.FLOOR, d = [l * D, r * D], t = T * D, b = B * D, p0 = X * D; let L;
    EV.door.casing(g, D, l, r, T, B, X, Math.ceil(h / D));
    L = Object.assign({ top: EV.door.TALL }, board(g, D, D, Math.round(p0 / D), Math.round(w / D) - Math.round(p0 / D), Math.round(Math.max(st / u, 10) / D), Math.round((h - pad) / D) - 6, rows));
    g.clearRect(d[0], t, d[1] - d[0], b - t);
    const door = EV.door.leaf(r - l, B - T), btn = EV.rust.close(button(L.close[2], L.close[3], D, D), D);
    const box = ([x, y, a, c]) => [Math.round((x - a / 2) / D), Math.round((y - c / 2) / D), Math.round(a / D), Math.round(c / D)], close = box(L.close), hs = L.holes.concat([close]);
    const wear = { door: EV.rust.door(door, 3), cab: EV.rust.cab(cab, { D, l, r, t: T, b: B, X, low: L.low, holes: hs, keys: L.keys, close, pause: L.pause.map((v) => v / D) }) };          // 낡음과 얼룩(js/rust.js). 층에 따라 stage 가 골라 올림
    return { keys: L.keys.map(([x, y, d, , f]) => [x, y, d, f]), cab, door, btn, wear, mon: L.mon, cw: L.cw, dx: L.dx * u, count: L.count.map((n) => n * u), pause: L.pause.map((n) => n * u), top: L.top, l: d[0] * u, r: d[1] * u, t: t * u, b: b * u, u, sign: [L.sign[0] * u, L.sign[1] * u, ...L.sign.slice(2)], close: L.close.map((n) => n * u) };
  }
  /** 문 두 짝: 창유리만 비치게. y0 ~ y1 은 그림에서 쓸 높이 */
  function leaves(img, w, h, y0, y1) {
    const a = A.door, [t, k] = cv(a[1] - a[0], 720); k.drawImage(img, -a[0], 0);
    for (const [gx, gy, x1, b] of A.glass) { const p = k.getImageData(gx - a[0], gy, x1 - gx, b - gy), q = p.data; for (let i = 0; i < q.length; i += 4) if (Math.max(q[i], q[i + 1], q[i + 2]) < 22) { q[i] = 14; q[i + 1] = 22; q[i + 2] = 21; q[i + 3] = 18; } k.putImageData(p, gx - a[0], gy); }
    const [door, r] = cv(w, h); r.drawImage(t, 0, y0, t.width, y1 - y0, 0, 0, door.width, door.height); return door;
  }
  /** 층 단추 숫자 — 화면 점(DX, D)에 꼭 맞춰 찍음. big 이면 5x7, 아니면 3x5. 아래로 한 점 밝은 턱을 넣어 새긴 것처럼 */
  function small(g, n, x, y, hot, DX, D, big) {
    const s = String(n), F = big ? BIG : SMALL, cw = big ? 5 : 3, base = big ? 32 : 16, X = Math.round(x / DX - (s.length * (cw + 1) - 1) / 2), Y = Math.round(y / D - (big ? 3.5 : 2.5));
    for (const [dy, c] of [[1, hot ? "rgb(255 236 190 / .55)" : "rgb(214 222 205 / .4)"], [0, hot ? "#5a2606" : "#0c0f10"]]) { g.fillStyle = c; [...s].forEach((d, i) => [...F[d]].forEach((h, r) => { for (let k = 0; k < cw; k++) if (parseInt(h, base) & (1 << (cw - 1 - k))) g.fillRect((X + i * (cw + 1) + k) * DX, (Y + r + dy) * D, DX, D); })); }
  }
  /* ---------- 버튼 판: 이어진 철판 한 장. 판 · 표시창 · 층 단추 · CLOSE 가 모두 steel() 한 가지 재질, 빛은 늘 위에서(콜린스 「따로 노네」, 2026-12-31). 단위는 화면 점 ---------- */
  const floors = (top = EV.EASY.from) => Array.from({ length: top }, (_, i) => top - i).filter((f) => f !== 4);          // 층 단추. 4층은 없음. 출발 층이 난이도마다 다름. 16개가 넘으면 세 칸씩, 30개가 넘으면 네 칸씩
  const LETTER = { C: ".#####.|#######|##...##|##.....|##.....|##.....|##.....|##...##|#######|.#####.", L: "##.....|##.....|##.....|##.....|##.....|##.....|##.....|##.....|#######|#######", O: ".#####.|#######|##...##|##...##|##...##|##...##|##...##|##...##|#######|.#####.", S: ".#####.|#######|##...##|##.....|######.|.######|.....##|##...##|#######|.#####.", E: "#######|#######|##.....|##.....|######.|######.|##.....|##.....|#######|#######" };
  /** 결이 세로로 난 녹슨 철판을 점으로 찍음. k 밝기 */
  function steel(p, x, y, w, h, k, seed, H) {
    let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, col = Array.from({ length: w }, () => (rnd() - .5) * .13);
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const v = k * (1.12 - .3 * (y + b) / H) * (1 + col[a] + (rnd() - .5) * .07); p(x + a, y + b, 1, 1, `rgb(${78 * v | 0} ${88 * v | 0} ${85 * v | 0})`); }
    return rnd;
  }
  const bevel = (p, x, y, w, h, up) => { const a = "rgb(196 208 200/.5)", b = "rgb(4 6 6/.75)"; p(x, y, w, 1, up ? a : b); p(x, y, 1, h, up ? "rgb(196 208 200/.26)" : b); p(x, y + h - 1, w, 1, up ? b : a); p(x + w - 1, y, 1, h, up ? b : "rgb(196 208 200/.26)"); };
  /** 판 전체. X 왼쪽 끝 · w 너비 · y0 쓸 수 있는 맨 위 · y1 맨 아래 · H 화면 높이(점). 자리(점)를 돌려줌 */
  function board(g, DX, D, X, w, y0, y1, H) {
    const p = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x * DX, y * D, a * DX, b * D); }, FLOORS = floors(), COLS = FLOORS.length > 30 ? 4 : FLOORS.length > 16 ? 3 : 2, n = Math.ceil(FLOORS.length / COLS), room = y1 - y0 - 8, m = 5, iw = w - m * 2, cx = X + w / 2;
    p(X, 0, w, H, "#070a0a"); const rnd = steel(p, X + 1, 0, w - 2, H, 1, 7, H); p(X + 1, 0, 1, H, "rgb(196 208 200/.35)"); p(X + w - 2, 0, 1, H, "rgb(4 6 6/.6)");
    for (let i = 0; i < H * .9; i++) { const e = rnd() < .5 ? 2 + rnd() * rnd() * 7 : w - 3 - rnd() * rnd() * 7; p(X + (e | 0), rnd() * H | 0, 1, 1 + rnd() * 5 | 0, `rgb(${96 + rnd() * 34 | 0} 56 30/${.16 + rnd() * .3})`); } const stain = (x, y, n, l) => { for (let i = 0; i < n; i++) { const a = x + (rnd() - .5) * n * .5 | 0, h = 2 + rnd() * rnd() * l | 0; for (let k = 0; k < h; k++) if (a > X && a < X + w - 1) p(a, y + k, 1, 1, `rgb(${88 + rnd() * 30 | 0} 50 26/${.5 * (1 - k / h)})`); } };          // 흘러내린 녹
    for (const [q, n, l] of [[.02, 22, 26], [.7, 14, 20], [.93, 24, 16]]) stain(X + (rnd() < .5 ? 5 : w - 6), H * q | 0, n, l);
    for (let i = 0; i < 7; i++) { const x = X + 6 + rnd() * (w - 14) | 0, y = rnd() * H | 0; for (let k = 0; k < 5; k++) p(x + k, y - k, 1, 1, "rgb(200 210 202/.16)"); }
    const screw = (x, y) => { p(x, y, 3, 3, "#0d1211"); p(x, y, 2, 2, "#8b9690"); p(x + 1, y + 1, 1, 1, "#39423f"); }; for (const y of [y0 - 1, y1 - 4]) { screw(X + 3, y); screw(X + w - 6, y); }
    /* 높이 나누기: 짧은 화면에서는 단추를 줄임 */
    const side = room < 300, top = side ? 17 : 38, sg = side ? 30 : Math.min(38, room * .1 | 0) , ch0 = side ? 38 : 46, bw = Math.min(Math.floor((iw - 2 * (COLS - 1)) / COLS), Math.floor((room - top - sg - ch0 - 20) / n) - (side ? 1 : 3)), step = bw + (side ? 1 : 3); let y = y0 + 3;
    const win = (x, y, a, b) => { p(x - 1, y - 1, a + 2, b + 2, "#0a0e0d"); p(x, y, a, b, "#050706"); bevel(p, x - 2, y - 2, a + 4, b + 4, false); };
    const round = (cx, cy, d, hot, txt) => {                                // 둥근 쇠 단추. 가장자리 홈 → 밝은 테 → 살짝 볼록한 면
      const R = d / 2; if (hot) for (let q = 5; q; q--) { g.fillStyle = "rgb(255 150 60/.07)"; g.beginPath(); g.ellipse(cx * DX, cy * D, (R + q * 1.6) * DX, (R + q * 1.6) * D, 0, 0, 7); g.fill(); }
      for (let b = 0; b < d; b++) for (let a = 0; a < d; a++) { const u = (a + .5 - R) / R, v = (b + .5 - R) / R, q = Math.hypot(u, v); if (q > 1) continue; const l = -(u * .35 + v) * .5; let k; if (q > .9) k = .1; else if (q > .72) k = 1.4 + l * .95; else if (q > .62) k = .34; else k = 1.16 + l * .5 + (rnd() - .5) * .06; p(Math.round(cx - R) + a, Math.round(cy - R) + b, 1, 1, hot && q <= .62 ? `rgb(${255 * Math.min(1, 1.1 - q * .4) | 0} ${196 - q * 90 | 0} ${110 - q * 90 | 0})` : `rgb(${84 * k | 0} ${94 * k | 0} ${90 * k | 0})`); }
      if (txt) small(g, txt, cx * DX, cy * D, hot, DX, D, bw > 22);
    };
    const pd = side ? 15 : 20, px = side ? X + m + pd / 2 : cx, P = [px, y + pd / 2]; round(...P, pd, false); for (const e of [-2, 1]) { p(Math.round(px) + e, Math.round(y + pd / 2) - 3, 1, 6, "#0c1010"); p(Math.round(px) + e + 1, Math.round(y + pd / 2) - 2, 1, 6, "rgb(214 222 205/.4)"); }
    const C = side ? [X + m + pd + 5, y + 1, iw - pd - 6, 13] : [X + m + 2, y + pd + 5, iw - 4, 14]; win(...C.map(Math.round)); y += top + 4; const Sg = [X + m + 2, y, iw - 4, sg]; win(...Sg.map(Math.round)); y += sg + 6;
    const keys = []; FLOORS.forEach((f, i) => { const K = [cx + (i % COLS - (COLS - 1) / 2) * (bw + (COLS > 2 ? 2 : 3)), y + bw / 2 + ((i / COLS) | 0) * step, bw, f === 1, f]; round(...K); keys.push(K); }); y += n * step + 4;
    const ch = Math.min(56, Math.max(ch0, (y1 - y) * .3 | 0), y1 - y - 5), K = [Math.round(X + m), Math.round(y), Math.round(iw), ch]; p(K[0] - 1, K[1] - 1, K[2] + 2, ch + 2, "#050706"); bevel(p, K[0] - 2, K[1] - 2, K[2] + 4, ch + 4, false); stain(K[0] + 8, K[1] + ch + 2, 12, 22); stain(K[0] + K[2] - 7, K[1] + ch + 2, 9, 30); y += ch + 10;
    if (y1 - y > 34) for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const x = Math.round(cx) - 14 + c * 4, Y = y + r * 4; p(x, Y, 2, 2, "#060909"); p(x, Y + 2, 2, 1, "rgb(196 208 200/.3)"); }          // 말하는 구멍
    let mon = null, low = y + 24; const holes = [C.map(Math.round), Sg.map(Math.round)]; { const Y = y + 26, h = Math.min(46, y1 - Y - 10); if (!side && h > 30) { const x = X + m + 1, a = iw - 2; win(x, Y, a, h); stain(x + a - 6, Y + h + 3, 8, 16); mon = [x * DX, Y * D, a, h]; low = Y + h; holes.push([Math.round(x), Math.round(Y), Math.round(a), Math.round(h)]); } }          // 승객 화면 자리(js/hud.js)
    return { mon, keys, holes, low, cw: C[2], dx: DX, sign: [cx * DX, (Sg[1] + sg / 2) * D, Sg[2], sg], close: [(K[0] + K[2] / 2) * DX, (K[1] + ch / 2) * D, K[2] * DX, ch * D], count: [(C[0] + C[2] / 2) * DX, (C[1] + C[3] / 2) * D], pause: [P[0] * DX, P[1] * D] };
  }
  /** 켜진 층 단추 한 개(js/ride.js 의 call). d 단추 지름(점). 둘레의 번진 빛까지 d + 16 */
  function lit(n, d) {
    const [c, g] = cv(d + 16, d + 16), m = d / 2 + 8, R = d / 2; for (let q = 5; q; q--) { g.fillStyle = "rgb(255 150 60/.07)"; g.beginPath(); g.arc(m, m, R + q * 1.6, 0, 7); g.fill(); }
    for (let b = 0; b < d; b++) for (let a = 0; a < d; a++) { const u = (a + .5 - R) / R, v = (b + .5 - R) / R, q = Math.hypot(u, v); if (q > 1) continue; const l = -(u * .35 + v) * .5, k = q > .9 ? .1 : q > .72 ? 1.4 + l * .95 : .34; g.fillStyle = q <= .62 ? `rgb(${255 * Math.min(1, 1.1 - q * .4) | 0} ${196 - q * 90 | 0} ${110 - q * 90 | 0})` : `rgb(${84 * k | 0} ${94 * k | 0} ${90 * k | 0})`; g.fillRect(8 + a, 8 + b, 1, 1); }
    small(g, n, m, m, true, 1, 1, d > 22); return c;
  }
  /** CLOSE: 판과 같은 철판을 도드라지게. 글자는 층 숫자처럼 점으로 새김 */
  function button(w, h, DX, D) {
    const [c, g] = cv(w, h), W = Math.round(w / DX), H = Math.round(h / D), p = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x * DX, y * D, a * DX, b * D); }; const rnd = steel(p, 0, 0, W, H, 1.3, 23, H * 1.6);
    bevel(p, 0, 0, W, H, true); bevel(p, 1, 1, W - 2, H - 2, true); p(3, 3, W - 6, 1, "rgb(4 6 6/.35)"); p(3, 3, 1, H - 6, "rgb(4 6 6/.35)"); p(3, H - 4, W - 6, 1, "rgb(196 208 200/.3)"); p(W - 4, 3, 1, H - 6, "rgb(196 208 200/.2)");
    for (let i = 0; i < 46; i++) { const e = rnd(), x = rnd() < .5 ? rnd() * 5 : W - 1 - rnd() * 5, y = e * H; p(x | 0, y | 0, 1, 1 + rnd() * 3 | 0, `rgb(112 60 30/${.2 + rnd() * .3})`); }
    const gap = W > 47 ? 2 : 1, tw = 35 + gap * 4, X = Math.round((W - tw) / 2), Y = Math.round((H - 10) / 2); for (const [dy, f] of [[1, "rgb(214 224 214/.5)"], [0, "#0b0f0f"]]) [..."CLOSE"].forEach((l, i) => LETTER[l].split("|").forEach((r, b) => [...r].forEach((v, a) => { if (v === "#") p(X + i * (7 + gap) + a, Y + b + dy, 1, 1, f); })));
    return c;
  }
  /** 층 표시: 한 칸이 화면 점 p 개(사이 한 점 비움)인 점 숫자판 */
  function digits(n, p) {
    const s = String(n), [c, g] = cv((s.length * 6 - 1) * p, 7 * p); const q = p > 2 ? p - 1 : p;
    [...s].forEach((d, i) => [...BIG[d]].forEach((h, r) => { for (let k = 0; k < 5; k++) { g.fillStyle = parseInt(h, 32) & (16 >> k) ? "#ffbe55" : p > 2 ? "#1c1a12" : "#080807"; g.fillRect((i * 6 + k) * p, r * p, q, q); } }));
    return c;
  }
  /** 내려가는 화살표. 움직이는 동안 한 칸 까딱임(흘러내리면 「-14」처럼 읽혀서 바꿈) */
  function arrow(p, ph) { const [c, g] = cv(5 * p, 7 * p), q = p > 2 ? p - 1 : p; ["v", "e", "4"].forEach((h, r) => { for (let k = 0; k < 5; k++) if (parseInt(h, 32) & (16 >> k)) { g.fillStyle = "#ffbe55"; g.fillRect(k * p, (r + 2 + (ph > 3 ? 1 : 0)) * p, q, q); } }); return c; }
  /** 제목: 붓글씨(송명)를 작은 판에 찍어 점 그림으로 */
  async function logo(c) {
    await document.fonts.load("52px EVtitle", "심야 승강기").catch(() => {}); const g = c.getContext("2d", { willReadFrequently: true }); c.width = 250; c.height = 64;
    g.font = "52px EVtitle"; g.textBaseline = "middle"; g.fillText("심야 승강기", 5, 33); const p = g.getImageData(0, 0, 250, 64), d = p.data, on = (i) => d[i * 4 + 3] > 118, a = Array.from({ length: 250 * 64 }, (_, i) => on(i));
    const K = [[255, 246, 214], [226, 214, 176], [150, 138, 106]]; g.clearRect(0, 0, 250, 64); g.fillStyle = "#050606";
    a.forEach((v, i) => v && g.fillRect(i % 250 - 1, (i / 250 | 0) - 1, 4, 4));
    a.forEach((v, i) => { if (!v) return; const y = i / 250 | 0, q = !a[i - 250] ? K[0] : !a[i + 250] || (y > 38 && (i % 250 + y) % 2) ? K[2] : K[1]; g.fillStyle = `rgb(${q})`; g.fillRect(i % 250, y, 1, 1); });
  }
  return { build, tall, lit, digits, arrow, logo, steel, bevel };
})();
