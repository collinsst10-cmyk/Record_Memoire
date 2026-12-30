/**
 * 심야 승강기 — 엘리베이터 안. 닫힌 문 그림 한 장(img/closed.webp, 16:9)을 벽 · 틀 · 버튼판과 문 두 짝으로 나눠 화면에 맞게 다시 놓음
 * 16:9 쯤(PC)은 그림 그대로, 휴대폰 가로(더 긴 화면)는 복도를 65%로 넓히고 버튼판 · 문 닫기를 키움
 * 새 그림이 오면 closed.webp 를 바꾸고 아래 자리(1280x720 그림의 점)만 맞추면 됨
 */
window.EV = window.EV || {};
EV.cab = (function () {
  const A = {
    door: [391, 888], glass: [[440, 76, 588, 530], [692, 76, 840, 530]],     // 문 두 짝 · 창유리를 넉넉히 감싼 네모(이 안의 까만 점만 뚫음)
    fl: [342, 391], fr: [888, 938], panel: [961, 1094],                      // 왼 · 오른 문틀, 버튼판
    sign: [1028, 207], close: [1028, 586, 126, 112],                         // 층 표시창 가운데 · CLOSE 단추(가운데, 크기)
    btn: [984, 500, 1072, 539, 8], col: [999, 1056], row: [322, 383, 443],   // 그림 속 네모 단추(끝 8점은 테두리) · 층 단추 가운데
  };
  const WIDE = .65;                                                         // 휴대폰에서 복도가 차지하는 너비
  const NUM = [15, 13, 10, 8, 5, 1];                                        // 층 단추 숫자. 맨 위가 출발 층, 맨 아래 오른쪽이 불 켜진 1층(가는 곳). 4층은 없음
  const SMALL = { 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71111", 8: "75757", 9: "75717" };          // 3x5 점
  const BIG = { 0: "ehhhhhe", 1: "4c4444e", 2: "eh1248v", 3: "eh161he", 4: "26aiv22", 5: "vgu11he", 6: "68guhhe", 7: "v124444", 8: "ehhehhe", 9: "ehhf12c" };   // 5x7 점(32진수 한 줄)
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext("2d", { willReadFrequently: true })]; };
  /** 화면(px)과 양옆 노치 여백 → 그림 두 장과 자리(px). 그림은 세로 720 으로 만듦 */
  function build(img, W, H, sl, sr, plain, rows, cols) {
    const D = 720 / rows, u = H / 720, w = W / u, DX = w / cols, a = A.door, [cab, g] = cv(w, 720), src = (x0, y0, x1, y1, X, Y, X1, Y1) => g.drawImage(img, x0, y0, x1 - x0, y1 - y0, X, Y, X1 - X, Y1 - Y);
    /* 벽: from 에서 바깥(dir)으로 to 까지. 그림이 모자라면 끝을 거울처럼 이어 붙임 */
    const wall = (x0, x1, from, to, dir) => { const n = x1 - x0; for (let i = 0, p = from; dir < 0 ? p > to : p < to; i++, p += dir * n) { g.save(); g.translate(dir < 0 ? p - n : p, 0); if (i % 2) { g.translate(n, 0); g.scale(-1, 1); } g.drawImage(img, x0, 0, n, 720, 0, 0, n, 720); g.restore(); } };
    let d, L, v = [0, 720];
    if (w / 720 < 1.9 || plain) {
      const o = (w - 1280) / 2; wall(0, 110, o, 0, -1); wall(1170, 1280, o + 1280, w, 1); g.drawImage(img, o, 0); const y2 = A.row[1] - 30, y3 = A.row[2] - 30;
      src(970, y3, 1090, y3 + 60, o + 970, y2, o + 1090, y2 + 60); src(970, y2, 1090, y2 + 60, o + 970, y3, o + 1090, y3 + 60);          // 불 켜진 단추를 맨 아래로
      src(970, 552, 1086, 568, o + 970, 484, o + 1086, 556); NUM.forEach((n, i) => small(g, n, o + A.col[i % 2], A.row[i >> 1], i === 5, DX, D));   // 작은 네모 단추는 지우고 큰 것을 얹음
      d = [o + a[0], o + a[1]]; L = { top: 2.6, sign: [o + A.sign[0], A.sign[1], 1], close: [o + A.close[0], ...A.close.slice(1)] };
    } else {
      const pw = 216, k = pw / (A.panel[1] - A.panel[0]), p1 = w - sr / u - 8, p0 = p1 - pw, f = 26; d = [p0 - f - w * WIDE, p0 - f]; v = [24, 562];   // 문은 아래 빈 철판을 잘라 창이 크게
      wall(0, 342, d[0] - 40, 0, -1); wall(1094, 1280, p1, w, 1); src(...[A.fl[0], 0, A.fl[1], 720], d[0] - 40, 0, d[0], 720); src(A.fr[0], 0, A.fr[1], 720, d[1], 0, p0, 720);
      const P = A.panel, y1 = 118 * k, y2 = y1 + 126 * k; src(P[0], 560, P[1], 720, p0, y2, p1, 720); src(P[0], 145, P[1], 263, p0, 0, p1, y1); src(P[0], 292, P[1], 418, p0, y1, p1, y2);   // 표시창 · 버튼 두 줄 · 빈 철판
      L = { top: 2.2, sign: [p0 + (A.sign[0] - P[0]) * k, (A.sign[1] - 145) * k, k], close: [(p0 + p1) / 2, (y2 + 704) / 2, pw - 14, 232] };
      [NUM[0], NUM[2], NUM[4], NUM[5]].forEach((n, i) => small(g, n, p0 + (A.col[i % 2] - P[0]) * k, y1 + (A.row[i >> 1] - 292) * k, i === 3, DX, D, k * 40 / D > 15));
    }
    for (const [x, y] of [[d[0] - 240, 0], [d[1] + 420, w]]) if (y ? x < y : x > y) { const q = g.createLinearGradient(x, 0, y, 0); q.addColorStop(0, "rgb(6 6 5 / 0)"); q.addColorStop(1, "rgb(6 6 5 / .8)"); g.fillStyle = q; g.fillRect(Math.min(x, y), 0, Math.abs(x - y), 720); }
    g.clearRect(d[0], 0, d[1] - d[0], 720);
    const door = leaves(img, d[1] - d[0], 720, ...v);
    const btn = button(img, L.close[2], L.close[3], D);
    return { cab, door, btn, top: L.top, l: d[0] * u, r: d[1] * u, b: H, u, sign: [L.sign[0] * u, L.sign[1] * u, L.sign[2] * u], close: L.close.map((n) => n * u) };
  }
  /**
   * 휴대폰 세로. 문이 위에서부터 b 까지 차지하고 버튼판은 오른쪽(콜린스 참고 화면 배치). 그림 단위는 점 하나 = 8/3
   * st · sb 위아래 안전 영역(px). l r b 문 자리, 나머지는 build 와 같음
   */
  function tall(img, W, H, st, sb, rows, cols) {
    const D = 8 / 3, w = cols * D, h = rows * D, u = W / w, a = A.door, P = A.panel, [cab, g] = cv(w, h), src = (x0, y0, x1, y1, X, Y, X1, Y1) => g.drawImage(img, x0, y0, x1 - x0, y1 - y0, X, Y, X1 - X, Y1 - Y);
    /* 녹슨 철판을 거울처럼 이어 붙여 네모를 채움 */
    const plate = (X, Y, X1, Y1) => { const n = 330, m = 224; g.save(); g.beginPath(); g.rect(X, Y, X1 - X, Y1 - Y); g.clip(); for (let j = 0; Y + j * m < Y1; j++) for (let i = 0; X + i * n < X1; i++) { g.save(); g.translate(X + i * n + (i % 2 ? n : 0), Y + j * m + (j % 2 ? m : 0)); g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); g.drawImage(img, 398, 552, 234, 160, 0, 0, n, m); g.restore(); } g.restore(); };
    const line = (X, Y, X1, Y1, c) => { g.fillStyle = c; g.fillRect(X, Y, X1 - X, Y1 - Y); }, pad = sb / u; let L, d, b;
    const t = Math.round(Math.max(st / u - 6, 14) / D) * D, pw = Math.min(172, w * .25), k = pw / 133, p0 = w - pw, f = 24; d = [36, p0 - f]; b = Math.round((h - pad - 14) / D) * D;
    src(A.fl[0], 0, A.fl[1], 720, 0, 0, d[0], h); src(A.fr[0], 0, A.fr[1], 720, d[1], 0, p0, h); for (let i = 0, n = 150 * k; i * n < h; i++) { g.save(); g.translate(p0, i % 2 ? (i + 1) * n : i * n); g.scale(1, i % 2 ? -1 : 1); g.drawImage(img, P[0], 566, 133, 140, 0, 0, pw, n + 1); g.restore(); }
    plate(d[0], 0, d[1], t); line(d[0], t - D * 2, d[1], t, "#0b0f0f"); plate(d[0], b, d[1], h); line(d[0], b, d[1], b + D * 3, "#0b0f0f"); line(d[0], b + D * 3, d[1], b + D * 4, "#77827c");
    /* 판: 멈춤 · 태운 사람 수(글자는 CSS) → 층 표시창 → 버튼 세 줄 → CLOSE. 짧은 화면에서는 사이를 줄임 */
    const y0 = Math.max(st / u, 10) + 150, y1 = y0 + 118 * k, y2 = y1 + 186 * k, end = h - pad - 40, ch = Math.min(230, end - y2 - 30), cy = Math.min(y2 + 40 + ch / 2 + Math.max(0, (end - y2 - ch - 40) * .28), end - ch / 2);
    src(P[0], 145, P[1], 263, p0, y0, w, y1);
    src(P[0], 292, P[1], 352, p0, y1, w, y1 + 60 * k); src(P[0], 413, P[1], 473, p0, y1 + 60 * k, w, y1 + 120 * k); src(P[0], 353, P[1], 413, p0, y1 + 120 * k, w, y1 + 180 * k);     // 불 켜진 단추를 맨 아래로
    NUM.forEach((n, i) => small(g, n, p0 + (A.col[i % 2] - P[0]) * k, y1 + (30 + (i >> 1) * 60 ) * k, i === 5, D, D, k * 40 / D > 15));
    L = { top: 2.58, sign: [p0 + (A.sign[0] - P[0]) * k, y0 + (A.sign[1] - 145) * k, k], close: [p0 + pw / 2, cy, pw - 14, ch] };
    g.clearRect(d[0], t, d[1] - d[0], b - t);
    const door = leaves(img, d[1] - d[0], b - t, 0, 720), btn = button(img, L.close[2], L.close[3], D);
    return { cab, door, btn, top: L.top, l: d[0] * u, r: d[1] * u, t: t * u, b: b * u, u, sign: [L.sign[0] * u, L.sign[1] * u, L.sign[2] * u], close: L.close.map((n) => n * u) };
  }
  /** 문 두 짝: 창유리만 비치게. y0 ~ y1 은 그림에서 쓸 높이 */
  function leaves(img, w, h, y0, y1) {
    const a = A.door, [t, k] = cv(a[1] - a[0], 720); k.drawImage(img, -a[0], 0);
    for (const [gx, gy, x1, b] of A.glass) { const p = k.getImageData(gx - a[0], gy, x1 - gx, b - gy), q = p.data; for (let i = 0; i < q.length; i += 4) if (Math.max(q[i], q[i + 1], q[i + 2]) < 22) { q[i] = 14; q[i + 1] = 22; q[i + 2] = 21; q[i + 3] = 70; } k.putImageData(p, gx - a[0], gy); }
    const [door, r] = cv(w, h); r.drawImage(t, 0, y0, t.width, y1 - y0, 0, 0, door.width, door.height); return door;
  }
  /** 층 단추 숫자 — 화면 점(DX, D)에 꼭 맞춰 찍음. big 이면 5x7, 아니면 3x5. 아래로 한 점 밝은 턱을 넣어 새긴 것처럼 */
  function small(g, n, x, y, hot, DX, D, big) {
    const s = String(n), F = big ? BIG : SMALL, cw = big ? 5 : 3, base = big ? 32 : 16, X = Math.round(x / DX - (s.length * (cw + 1) - 1) / 2), Y = Math.round(y / D - (big ? 3.5 : 2.5));
    for (const [dy, c] of [[1, hot ? "rgb(255 236 190 / .55)" : "rgb(214 222 205 / .4)"], [0, hot ? "#5a2606" : "#0c0f10"]]) { g.fillStyle = c; [...s].forEach((d, i) => [...F[d]].forEach((h, r) => { for (let k = 0; k < cw; k++) if (parseInt(h, base) & (1 << (cw - 1 - k))) g.fillRect((X + i * (cw + 1) + k) * DX, (Y + r + dy) * D, DX, D); })); }
  }
  /** CLOSE 단추: 콜린스 그림의 네모 단추를 테두리는 그대로, 가운데만 늘려 크게 */
  function button(img, w, h, D) {
    const [c, g] = cv(w, h), [x0, y0, x1, y1, e] = A.btn, b = e * Math.min(2, w / 100), sx = [x0, x0 + e, x1 - e, x1], sy = [y0, y0 + e, y1 - e, y1], dx = [0, b, w - b, w], dy = [0, b, h - b, h];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g.drawImage(img, sx[i], sy[j], sx[i + 1] - sx[i], sy[j + 1] - sy[j], dx[i], dy[j], dx[i + 1] - dx[i], dy[j + 1] - dy[j]);
    let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; g.fillStyle = "rgb(200 206 192 / .12)"; g.fillRect(b, b, w - b * 2, h - b * 2);
    for (let y = b; y < h - b; y += D) for (let x = b; x < w - b; x += D) { const v = rnd(), edge = Math.min(x - b, w - b - x, y - b, h - b - y) / D; if (v < .1) { g.fillStyle = v < .05 ? "rgb(255 255 240 / .1)" : "rgb(0 0 0 / .13)"; g.fillRect(x, y, D * 3, D); } if (edge < 5 && rnd() < .2 - edge * .04) { g.fillStyle = "rgb(116 62 30 / .6)"; g.fillRect(x, y, D, D * 2); } }
    g.font = `700 ${w * .2}px Georgia, "Times New Roman", serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgb(235 240 225 / .5)"; g.fillText("CLOSE", w / 2, h / 2 + D); g.fillStyle = "#101314"; g.fillText("CLOSE", w / 2, h / 2);
    return c;
  }
  /** 층 표시: 한 칸이 화면 점 p 개(사이 한 점 비움)인 점 숫자판 */
  function digits(n, p) {
    const s = String(n), [c, g] = cv((s.length * 6 - 1) * p, 7 * p); const q = p > 2 ? p - 1 : p;
    [...s].forEach((d, i) => [...BIG[d]].forEach((h, r) => { for (let k = 0; k < 5; k++) { g.fillStyle = parseInt(h, 32) & (16 >> k) ? "#ffbe55" : p > 2 ? "#1c1a12" : "#080807"; g.fillRect((i * 6 + k) * p, r * p, q, q); } }));
    return c;
  }
  /** 신발 한 켤레(앞코가 이쪽) — 색 네 가지 */
  function shoes() {
    const [c, g] = cv(64, 8); [["#7d2a26", "#c9beac"], ["#23262a", "#55585c"], ["#8b8577", "#d8d2c2"], ["#4a3826", "#7d6446"]].forEach(([a, b], i) => { for (const x of [1, 9]) { const X = i * 16 + x; g.fillStyle = a; g.fillRect(X, 1, 6, 6); g.fillRect(X + 1, 0, 4, 1); g.fillStyle = "#0b0b0b"; g.fillRect(X + 1, 1, 4, 2); g.fillStyle = b; g.fillRect(X, 6, 6, 1); g.fillRect(X + 1, 4, 2, 1); } });
    return c;
  }
  /** 제목: 붓글씨(송명)를 작은 판에 찍어 점 그림으로 */
  async function logo(c) {
    await document.fonts.load("52px EVtitle", "심야 승강기").catch(() => {}); const g = c.getContext("2d", { willReadFrequently: true }); c.width = 250; c.height = 64;
    g.font = "52px EVtitle"; g.textBaseline = "middle"; g.fillText("심야 승강기", 5, 33); const p = g.getImageData(0, 0, 250, 64), d = p.data, on = (i) => d[i * 4 + 3] > 118, a = Array.from({ length: 250 * 64 }, (_, i) => on(i));
    const K = [[255, 246, 214], [226, 214, 176], [150, 138, 106]]; g.clearRect(0, 0, 250, 64); g.fillStyle = "#050606";
    a.forEach((v, i) => v && g.fillRect(i % 250 - 1, (i / 250 | 0) - 1, 4, 4));
    a.forEach((v, i) => { if (!v) return; const y = i / 250 | 0, q = !a[i - 250] ? K[0] : !a[i + 250] || (y > 38 && (i % 250 + y) % 2) ? K[2] : K[1]; g.fillStyle = `rgb(${q})`; g.fillRect(i % 250, y, 1, 1); });
  }
  return { build, tall, digits, shoes, logo };
})();
