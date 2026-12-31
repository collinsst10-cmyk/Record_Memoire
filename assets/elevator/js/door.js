/**
 * 심야 승강기 — 문 두 짝 · 문틀 · 문턱 · 층 사이 벽(화면팀 5). 버튼 판과 같은 회녹색 철판을 같은 점 크기로 그림
 * 단위는 모두 화면 점. 그림은 점 하나 = K 칸으로 크게 찍어 둠(다른 그림과 같은 또렷함)
 * leaf(문 두 짝) · casing(승강기 쪽 틀) · gate(층마다의 문틀 · 문턱) · shaft(층 사이 콘크리트) · level(벽에 칠한 층 번호) · open(t)(열리는 박자)
 */
window.EV = window.EV || {};
EV.door = (function () {
  /* 유리 자리(문짝 한 짝에 대한 비율): x 가운데 · hw 반 너비 · top bottom 위아래. 창 연출은 WIN(m)을 보고 따라감. 가로 문은 그림이라 WIN 이 없음 */
  const PANE = { x: .51, hw: .39, top: .082, bottom: .75 };
  const glass = (top, half) => ({ x: PANE.x * half, w: PANE.hw * 2 * half, z0: (1 - PANE.bottom) * top, z1: (1 - PANE.top) * top });
  const K = 3, GAP = 1.1, OPEN = 1.5;                                       // GAP 층과 층 사이 콘크리트 높이(m) · OPEN 문이 다 열리는 초
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w * K; c.height = h * K; const g = c.getContext("2d", { willReadFrequently: true }); return [c, (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(Math.round(x) * K, Math.round(y) * K, Math.round(a) * K, Math.round(b) * K); }, g]; };
  const seed = (r) => () => (r = (r * 16807) % 2147483647) / 2147483647;
  const LT = (a) => `rgb(196 208 200/${a})`, DK = (a) => `rgb(4 6 6/${a})`;
  /** 세로결 철판. shade(x, y) 는 그 점의 밝기 */
  function steel(p, x, y, w, h, rnd, shade, c = [78, 88, 85]) {
    const col = Array.from({ length: w }, () => (rnd() - .5) * .11); for (let i = 1; i < w; i++) col[i] = (col[i] + col[i - 1]) / 1.4;
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const v = shade(a, b) * (1 + col[a] + (rnd() - .5) * .07); p(x + a, y + b, 1, 1, `rgb(${c[0] * v | 0} ${c[1] * v | 0} ${c[2] * v | 0})`); }
  }
  /** 흘러내린 녹 */
  const stain = (p, rnd, x, y, n, l, ok) => { for (let i = 0; i < n; i++) { const a = Math.round(x + (rnd() - .5) * n * .6), h = 2 + rnd() * rnd() * l | 0, c = `${76 + rnd() * 22 | 0} ${50 + rnd() * 8 | 0} 32`; for (let k = 0; k < h; k++) if (!ok || ok(a, y + k)) p(a, y + k, 1, 1, `rgb(${c}/${.4 * (1 - k / h)})`); } };
  /** 칠이 벗겨진 자리: 가장자리는 밝은 테, 안은 녹 */
  function chip(p, rnd, x, y, r, ok) {
    const k = Array.from({ length: 4 }, () => [rnd() * 6.3, .04 + rnd() * .07]), lobe = Array.from({ length: 4 }, () => [(rnd() - .5) * r * .9, (rnd() - .5) * r * 2.1, r * (.35 + rnd() * .4)]), m = (a, b) => (!ok || ok(a, b)) && lobe.some(([u, v, q]) => { const dx = a - x - u, dy = (b - y - v) * .72, t = Math.atan2(dy, dx); return Math.hypot(dx, dy) < q * (1 + k.reduce((n, [f, h], i) => n + h * Math.sin(t * (i * 2 + 2) + f), 0)); });
    for (let b = Math.round(y - r * 2); b < y + r * 2.2; b++) for (let a = Math.round(x - r * 1.5); a < x + r * 1.5; a++) { if (!m(a, b)) { if (m(a, b - 1) && (!ok || ok(a, b))) p(a, b, 1, 1, "rgb(134 146 138/.75)"); continue; } const v = rnd() * 12 | 0, n = !m(a, b - 1) || !m(a - 1, b); p(a, b, 1, 1, n ? "rgb(22 20 16)" : `rgb(${66 + v} ${56 + (v >> 1)} ${42 + (v >> 2)})`); }
  }
  const screw = (p, x, y) => { p(x, y, 3, 3, "#0d1211"); p(x, y, 2, 2, "#8b9690"); p(x + 1, y + 1, 1, 1, "#39423f"); };

  /** 문 두 짝(왼 · 오른). w 는 두 짝 너비(짝수), h 높이 */
  function leaf(w, h) {
    const [c, p, g] = cv(w, h), n = w / 2;
    for (const s of [0, 1]) {
      const rnd = seed(s ? 91 : 37), X = (a) => (s ? n + a : n - 1 - a), P = (a, b, l, m, f) => p(s ? n + a : n - a - l, b, l, m, f);      // a 는 가운데 틈에서 바깥으로 잰 점
      const mid = Math.round(n * PANE.x), hw = Math.round(n * PANE.hw), x0 = mid - hw, x1 = mid + hw, y0 = Math.round(h * PANE.top), y1 = Math.round(h * PANE.bottom), F = 6, C = 7, kick = Math.round(h * .87);
      const cut = (a, b, e) => { const dx = Math.min(a - (x0 - e), x1 + e - 1 - a), dy = Math.min(b - (y0 - e), y1 + e - 1 - b); return dx < 0 || dy < 0 || dx + dy < C + e * .6 ? -1 : Math.min(dx, dy, dx + dy - (C + e * .6 | 0)); };   // 모서리를 깎은 네모 안쪽 거리
      const solid = (a, b) => a >= (s ? n : 0) + 3 && a < (s ? w : n) - 3 && b > 3 && b < h - 3 && cut(s ? a - n : n - 1 - a, b, F) < 0;
      steel(p, s ? n : 0, 0, n, h, rnd, (a, b) => { const o = s ? a : n - 1 - a, t = b / h; return (1.06 - .34 * t * t) * (1 - .22 * Math.max(0, (o - n * .8) / (n * .2))) * (.8 + .2 * Math.min(1, b / 26)); });
      for (const y of [y1 + F + 9, kick]) { P(5, y, n - 9, 1, DK(.7)); P(5, y + 1, n - 9, 1, LT(.24)); }                                  // 철판 이음매
      for (let a = 9; a < n - 8; a += Math.round((n - 20) / 4)) for (const y of [kick + 5, h - 8]) screw(p, s ? n + a : n - a - 3, y);
      for (let i = 0; i < 16; i++) { const y = kick + 8 + rnd() * (h - kick - 16), x = 6 + rnd() * (n - 30), l = 4 + rnd() * 16; P(x, y, l, 1, i % 3 ? LT(.1) : DK(.25)); }                       // 신발에 긁힌 자국
      const pos = (a) => (s ? n + a : n - 1 - a); for (const [a, b, r] of s ? [[n * .93, .15, 9], [5, .5, 10], [n * .3, .79, 7]] : [[4, .3, 11], [n * .95, .57, 9], [n * .78, .95, 9]]) { chip(p, rnd, pos(a), h * b, r, solid); stain(p, rnd, pos(a), Math.round(h * b + r * .7), 7, 34, solid); }
      stain(p, rnd, pos(x0 + 3), y1 + F, 11, 44, solid); stain(p, rnd, pos(x1 - 4), y1 + F, 13, 60, solid); stain(p, rnd, pos(n * .5), 4, 26, 16, solid);
      for (let i = 0; i < 5; i++) { const x = pos(8 + rnd() * (n - 20)), y = h * (.72 + rnd() * .24) | 0; for (let k = 0; k < 6; k++) if (solid(x + k, y - k)) p(x + k, y - k, 1, 1, LT(.17)); }
      /* 창틀: 문과 같은 철을 두껍게 덧댄 것. 위에서 빛을 받아 위 · 바깥은 밝고 아래 · 안쪽은 어두움 */
      for (let b = y0 - F - 1; b <= y1 + F + 1; b++) for (let a = x0 - F - 1; a <= x1 + F; a++) {
        const e = cut(a, b, F); if (e < 0) { if (cut(a, b, F + 1) >= 0) p(X(a), b, 1, 1, DK(.55)); continue; } if (cut(a, b, 0) >= 0) continue;
        const up = b < (y0 + y1) / 2, side = b > y0 + 2 && b < y1 - 3, t = 1.12 - .3 * b / h, v = (e === 0 ? (up || side ? 1.75 : .55) : e === F - 1 ? .3 : e === F - 2 ? (up && !side ? .6 : 1.5) : 1.22 + (rnd() - .5) * .07) * t; p(X(a), b, 1, 1, `rgb(${78 * v | 0} ${88 * v | 0} ${85 * v | 0})`);
      }
      for (let b = y0 + 12; b < y1 - 8; b += Math.round((y1 - y0 - 24) / 5)) for (const a of [x0 - 4, x1 + 2]) { p(X(a), b, 1, 1, "#0f1413"); p(X(a), b + 1, 1, 1, LT(.7)); }                             // 창틀 나사
      /* 유리: 거의 비침. 열려 있을 때와 같은 복도가 같은 밝기로 보여야 함 */
      for (let b = y0; b < y1; b++) for (let a = x0; a < x1; a++) { if (cut(a, b, 0) < 0) continue; const x = X(a), e = cut(a, b, 0), q = (x + b * .55) % 150; g.clearRect(x * K, b * K, K, K); p(x, b, 1, 1, e < 1 ? DK(.8) : e < 3 ? DK(.3) : q > 8 && q < 17 ? "rgb(190 206 198/.045)" : q > 20 && q < 23 ? "rgb(190 206 198/.035)" : "rgb(10 16 15/.06)"); }
      P(0, 0, 1, h, "#050707"); P(1, 0, 2, h, "#161b1a"); P(3, 0, 1, h, LT(.34)); P(4, 0, 1, h, DK(.35)); P(n - 1, 0, 1, h, DK(.6)); p(s ? n : 0, 0, n, 1, DK(.8)); p(s ? n : 0, h - 2, n, 2, DK(.7));            // 맞닿는 고무 · 위아래 끝
    }
    return c;
  }
  /** 승강기 쪽 틀을 캡(cab) 그림에 바로 그림. l r 문 양옆 · t b 위아래 · R 버튼 판 시작 · H 화면 높이(점). D 점 하나의 크기 */
  function casing(g, D, l, r, t, b, R, H) {
    const p = (x, y, a, h, f) => { g.fillStyle = f; g.fillRect(x * D, y * D, a * D, h * D); }, rnd = seed(53), tone = (k) => (a, y) => k * (1.12 - .3 * y / H);
    p(0, 0, R, H, "#070a0a"); steel(p, 0, 0, l, H, rnd, tone(1.02)); steel(p, r, 0, R - r, H, rnd, tone(1.02)); steel(p, 0, 0, R, t, rnd, tone(1.05));
    for (const [x, w, s] of [[0, l, 1], [r, R - r, 0]]) { p(x + w - 1, t, 1, b - t, s ? DK(.85) : DK(.7)); p(x, t, 1, b - t, s ? DK(.4) : DK(.85)); const e = s ? x + w - 4 : x + 2; p(e, t, 1, b - t, LT(.42)); p(e + (s ? 1 : -1), t, 1, b - t, DK(.35)); }
    p(0, t - 1, R, 1, DK(.9)); p(0, t - 2, R, 1, LT(.4)); for (let y = 24; y < b - 10; y += 74) { l > 9 && screw(p, l - 9, y); R - r > 7 && screw(p, r + 4, y); }
    stain(p, rnd, 3, H * .3 | 0, 7, 50, (a, y) => a >= 0 && a < l - 1 && y < b); stain(p, rnd, l - 5, H * .64 | 0, 8, 60, (a, y) => a >= 0 && a < l - 1 && y < b); stain(p, rnd, r + 5, H * .46 | 0, 7, 60, (a, y) => a > r && a < R && y < b);
    floor(p, 0, R, l, r, b, H, (b - t) / TALL);
  }
  /**
   * 내가 서 있는 승강기 바닥(콜린스 「타는 느낌이 없는데」). 복도와 같은 소실점(문 가운데 · 눈높이 1.5m)으로 이쪽으로 넓어짐.
   * x0 ~ x1 그릴 폭 · l r 문 양옆 · b 문 아래 끝 · H 화면 높이(점) · m 1미터의 점 수. 문 앞에서부터 검은 틈 → 문이 미끄러지는 쇠 문턱 → 장판
   */
  const TALL = 2.42, FLOOR = 36;                                           // 세로 화면에서 보이는 문 높이(m) · 바닥 높이(점)
  function floor(p, x0, x1, l, r, b, H, m) {
    const rnd = seed(61), cx = (l + r) / 2, hw = (r - l) / 2, eye = 1.5 * m, GAPY = 4, LIP = 12, K = Array.from({ length: 24 * 24 }, rnd), n2 = (x, y) => { const a = Math.floor(x), c = Math.floor(y), u = x - a, v = y - c, f = (i, j) => K[((j % 24) + 24) % 24 * 24 + ((i % 24) + 24) % 24], g = (t) => t * t * (3 - 2 * t), h = (i, j, t) => i + (j - i) * t; return h(h(f(a, c), f(a + 1, c), g(u)), h(f(a, c + 1), f(a + 1, c + 1), g(u)), g(v)); };
    for (let y = b; y < H; y++) for (let x = x0; x < x1; x++) {
      const d = y - b, k = 1 + (d + .5) / eye, X = (x + .5 - cx) / k, Y = 1.9 * (1 - 1 / k), on = Math.abs(X) < hw + 3, side = Math.max(0, Math.abs(X) - hw) / m; let v, c;
      if (on && d < GAPY) { p(x, y, 1, 1, d === 0 ? "#1b201e" : d === GAPY - 1 && rnd() < .3 ? "#141816" : "#020303"); continue; }                                    // 승강로로 떨어지는 틈
      if (on && d < LIP) { v = [2.05, 1.35, 1.2, .24, .3, 1.55, 1.15, .5][d - GAPY] * (1 + (rnd() - .5) * .1) * (1.1 - .3 * Math.abs(X) / hw); if (Math.abs(X) > hw + 1) v *= .5; c = [92, 96, 86]; if (n2(X / 7, d / 2 + 40) > .74) c = [104, 78, 54]; p(x, y, 1, 1, `rgb(${c.map((q) => q * v | 0)})`); continue; }
      const T = .3 * m, u = X / T + 100.5, w = (Y - .075) / .3 + 50, fu = u % 1, fw = w % 1, e = 1.1 / T / k, q = ((u | 0) + (w | 0)) % 2; c = q ? [72, 76, 66] : [58, 64, 58];
      v = .84 + n2(X / 11, Y * m / 7) * .34 + (rnd() - .5) * .12 - .1 * Math.max(0, n2(X / 26 + 9, Y * m / 16) - .55) * 4; if (fu < e || fw < e * 1.4) v *= .42; else if (fu < e * 2) v *= 1.14;
      v *= .62 + .5 * Math.min(1, d / 34); if (side > 0) v *= 1 - .55 * Math.max(0, 1 - d / 9); if (on) v *= .55 + .45 * Math.min(1, (d - LIP + 1) / 5); if (d < 2) v *= .2;                                       // 벽 밑은 어둡고 이쪽으로 올수록 천장 등이 비침
      if (Math.abs(X) < hw * .5) v *= 1.07; p(x, y, 1, 1, `rgb(${c.map((g) => g * v | 0)})`);
    }
    for (let i = 0; i < (x1 - x0) / 9; i++) { const x = x0 + rnd() * (x1 - x0) | 0, y = b + LIP + 2 + rnd() * Math.max(2, H - b - LIP - 4) | 0, s = (x - cx) / eye; for (let j = 0; j < 3 + rnd() * 5; j++) p(Math.round(x + s * j), y + j, 1, 1, i % 3 ? DK(.28) : LT(.1)); }                 // 끌린 자국
    for (const s of [-1, 1]) { const x = Math.round(cx + s * hw * .8); if (x > x0 && x < x1) screw(p, x, b + 5); }
  }
  /** 열린 문으로 바닥에 들어온 복도 빛(문이 닫히면 너비가 줄어 사라짐) · 걸어오는 사람이 이쪽으로 드리운 그림자 */
  function cast(hw, h, m) {
    const W = Math.round(hw * 3.2), c = document.createElement("canvas"), g = c.getContext("2d"), eye = 1.5 * m; c.width = W; c.height = h;
    for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const k = 1 + y / eye, e = hw * (1 + (k - 1) * 1.9) - Math.abs(x + .5 - W / 2), soft = 2 + y * .22, a = Math.max(0, Math.min(1, e / soft + .5)) * (y < 4 ? .06 : y < 12 ? 1 : .9 * Math.pow(1 - y / h, .55)); if (a > 0) { g.fillStyle = `rgb(178 206 180/${a * .72})`; g.fillRect(x, y, 1, 1); } }
    const s = document.createElement("canvas"), q = s.getContext("2d"); s.width = 64; s.height = 64; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const w = 13 + y * .28, a = Math.max(0, Math.min(1, (w - Math.abs(x - 31.5)) / (3 + y * .1))) * (1 - y / 80); if (a > 0) { q.fillStyle = `rgb(0 0 0/${a})`; q.fillRect(x, y, 1, 1); } }
    return { light: c, shade: s };
  }
  /** 층마다 붙어 있는 바깥 문틀 셋: 문턱(발판) · 윗틀 · 양옆. 복도 빛을 받으므로 밝기는 stage 가 곱함 */
  const SILL = 15, HEAD = 8, SIDE = 5;
  function gate(w, h) {
    const rnd = seed(19), [a, p] = cv(w, SILL), [b, q] = cv(w, HEAD), [c, r] = cv(w, h);
    for (let y = 0; y < SILL; y++) { const k = y === 0 ? .35 : y === 1 ? 1.5 : y === SILL - 1 ? .5 : [1.1, 1.02, .42, 1.42][(y - 2) % 4]; steel(p, 0, y, w, 1, rnd, (x) => k * (1.16 - .5 * Math.abs(x / w - .5)), [104, 106, 94]); }
    for (let i = 0; i < 26; i++) p(rnd() * w | 0, 2 + rnd() * (SILL - 4) | 0, 2 + rnd() * 6 | 0, 1, i % 2 ? "rgb(98 62 36/.4)" : DK(.3)); for (let x = 9; x < w; x += Math.round((w - 21) / 4)) screw(p, x, 6);
    for (let y = 0; y < HEAD; y++) steel(q, 0, y, w, 1, rnd, () => (y === HEAD - 1 ? 1.45 : y === HEAD - 2 ? .4 : .5 + y * .05), [92, 98, 88]);
    for (const s of [0, 1]) for (let y = 0; y < h; y++) for (let i = 0; i < SIDE; i++) { const v = [.42, .6, .7, .34, 1.35][i] * (1 + (rnd() - .5) * .08) * (y < HEAD ? .7 : 1); r(s ? w - 1 - i : i, y, 1, 1, `rgb(${92 * v | 0} ${98 * v | 0} ${88 * v | 0})`); }
    return { sill: a, head: b, side: c };
  }
  /** 층과 층 사이. 위 끝은 바닥 끝의 철제 띠, 아래는 무늬 없는 콘크리트. kind 1 은 아주 가끔 나오는 손자국 */
  function shaft(w, h, kind) {
    const [c, p] = cv(w, h), rnd = seed(kind ? 77 : 29), N = 24, grid = Array.from({ length: 40 * N }, rnd), noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, f = (i, j) => grid[(((j % 40) + 40) % 40) * N + (((i % N) + N) % N)], s = (t) => t * t * (3 - 2 * t), m = (i, j, t) => i + (j - i) * t; return m(m(f(a, b), f(a + 1, b), s(u)), m(f(a, b + 1), f(a + 1, b + 1), s(u)), s(v)); };
    const S = 9, L = 7;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (y < S) { const k = [1.7, 1.25, 1.1, 1.05, 1, .95, .9, .5, .16][y] * (1 + (rnd() - .5) * .1); p(x, y, 1, 1, `rgb(${86 * k | 0} ${92 * k | 0} ${84 * k | 0})`); continue; }
      if (y >= h - L) { const k = [.2, 1.25, .8, .72, .66, .6, .3][y - h + L] * (1 + (rnd() - .5) * .1); p(x, y, 1, 1, `rgb(${70 * k | 0} ${76 * k | 0} ${70 * k | 0})`); continue; }
      const q = noise(x / 26, y / 20) * .55 + noise(x / 9 + 7, y / 8) * .28 + noise(x / 3 + 3, y / 3) * .17, t = Math.min(1, (y - S) / 14), u = Math.min(1, (h - L - y) / 18), k = (.58 + q * .62) * (.42 + .58 * t) * (.7 + .3 * u) * (1 + (rnd() - .5) * .09); p(x, y, 1, 1, `rgb(${74 * k | 0} ${78 * k | 0} ${70 * k | 0})`);
    }
    /* 승강로 벽 그림(img/screen/shaft.webp, 위아래로 이어짐). 못 읽었으면 위에서 찍은 콘크리트 */
    if (EV.door.wall) { const g = c.getContext("2d"), im = EV.door.wall, H = Math.round(im.height * w / im.width); g.save(); g.scale(K, K); g.beginPath(); g.rect(0, S, w, h - S - L); g.clip(); g.imageSmoothingQuality = "high"; for (let y = S; y < h; y += H) g.drawImage(im, 0, y, w, H); for (const [a, b, t] of [[S, S + 16, 1], [h - L - 18, h - L, 0]]) { const G = g.createLinearGradient(0, a, 0, b); G.addColorStop(t ? 0 : 1, "rgb(0 0 0/.6)"); G.addColorStop(t ? 1 : 0, "rgb(0 0 0/0)"); g.fillStyle = G; g.fillRect(0, a, w, b - a); } g.restore(); }
    for (let x = 12; x < w; x += Math.round((w - 27) / 4)) screw(p, x, 3); const seam = S + Math.round((h - S - L) * .52); if (!EV.door.wall) { p(0, seam, w, 1, DK(.5)); p(0, seam + 1, w, 1, LT(.07)); }                          // 거푸집 이음매
    const ok = (a, y) => a >= 0 && a < w && y > S && y < h - L; if (!EV.door.wall) for (const [x, n, l] of [[.2, 9, 90], [.83, 12, 130], [.6, 5, 50]]) stain(p, rnd, w * x, S + 1, n, l, ok);
    if (!EV.door.wall) for (let i = 0; i < 46; i++) { const x = rnd() * w | 0, y = S + 8 + rnd() * (h - S - L - 14) | 0; p(x, y, 1, 1, DK(.6)); p(x, y + 1, 1, 1, LT(.12)); }
    if (kind) for (const [x, y, s] of [[w * .7, h * .42, 1], [w * .8, h * .5, -1]]) for (const [a, b, l, m] of [[-4, 0, 9, 9], [-5, -10, 2, 10], [-2, -13, 2, 13], [1, -12, 2, 12], [4, -8, 2, 8], [6, 2, 4, 2]]) for (let j = 0; j < m + 26; j++) for (let i = 0; i < l; i++) { const d = j < m ? .62 : .4 * (1 - (j - m) / 26); if (b >= 0 || j < m) if (rnd() < d + .2) p(x + (a + i) * s, y + b + j, 1, 1, `rgb(46 24 18/${d})`); }
    return c;
  }
  /** 콘크리트에 칠한 층 번호. 오래돼 군데군데 벗겨짐 */
  function level(n) {
    const G = { 0: "ehhhhhe", 1: "4c4444e", 2: "eh1248v", 3: "eh161he", 4: "26aiv22", 5: "vgu11he", 6: "68guhhe", 7: "v124444", 8: "ehhehhe", 9: "ehhf12c" }, s = String(n), z = 3, [c, p] = cv(52, 28), rnd = seed(100 + n), x0 = Math.round((52 - (s.length * 6 - 1) * z) / 2);
    [...s].forEach((d, i) => [...G[d]].forEach((r, y) => { for (let k = 0; k < 5; k++) if (parseInt(r, 32) & (16 >> k)) for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) if (rnd() > .1) p(x0 + (i * 6 + k) * z + a, y * z + b, 1, 1, `rgb(186 178 142/${.62 + rnd() * .2})`); })); return c;
  }
  /** 문짝 옆면에 닿는 복도 빛(위 등불 → 가운데 어둑함 → 바닥에서 되비친 빛) · 문틈에서 번지는 빛 */
  function glow() {
    const c = document.createElement("canvas"), g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 0, 128); c.width = 4; c.height = 128; for (const [t, f] of [[0, "#6d7568"], [.13, "#e2f2df"], [.24, "#97a593"], [.5, "#4f6a58"], [.72, "#767b69"], [1, "#a09a83"]]) q.addColorStop(t, f); g.fillStyle = q; g.fillRect(0, 0, 4, 128);
    const d = document.createElement("canvas"), k = d.getContext("2d"); d.width = 64; d.height = 4; const r = k.createLinearGradient(0, 0, 64, 0); r.addColorStop(0, "rgb(196 220 200/0)"); r.addColorStop(.5, "rgb(196 220 200/.5)"); r.addColorStop(1, "rgb(196 220 200/0)"); k.fillStyle = r; k.fillRect(0, 0, 64, 4);
    const e = document.createElement("canvas"), m = e.getContext("2d"); e.width = 64; e.height = 4; const o = m.createLinearGradient(0, 0, 64, 0); o.addColorStop(0, "rgb(0 0 0/.72)"); o.addColorStop(.35, "rgb(0 0 0/.3)"); o.addColorStop(1, "rgb(0 0 0/0)"); m.fillStyle = o; m.fillRect(0, 0, 64, 4); const f = document.createElement("canvas"), v = f.getContext("2d"); f.width = f.height = 2; v.fillStyle = "#b3aa92"; v.fillRect(0, 0, 2, 2); return { edge: c, leak: d, dusk: e, dust: f };
  }
  /** 열리는 박자: 걸쇠가 풀리며 틈이 살짝 → 잠깐 멈칫 → 묵직하게 점점 빨라지며 활짝 → 끝에서 턱. t 초 → 0~1 */
  function open(t) {
    const s = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; if (t >= OPEN) return 1; if (t < .34) return .035 * s(t / .14);
    const x = (t - .34) / (OPEN - .34); return .035 + .965 * (x < .74 ? x * x / .74 : 1 - (1 - x) * (1 - x) / .26);
  }
  /* ---------- 문을 치는 연출(콜린스 2026-12-31, 기획 plan/연구반영.md 16번) ---------- */
  let hits = [];
  /** 한 번 침. t 지금(clock) · k 세기 0~1 · o.x 어느 쪽 문(-1 왼 · 1 오른 · 0 둘 다) · o.dim 등이 한 번 어두워짐 · o.soft 덜 놀라게(흔들림 · 깜박임 없음) */
  function hit(t, k = 1, o = {}) { const rnd = seed((t * 997 | 0) + 3); hits = hits.filter((h) => t - h.t < 2.5); hits.push({ t, k, x: o.x || 0, dim: o.dim && !o.soft, soft: !!o.soft, dust: Array.from({ length: o.soft ? 0 : 16 + 26 * k | 0 }, (_, i) => [i % 3 ? (rnd() - .5) * 1.9 : (rnd() - .5) * .05, (i % 4 ? .32 : .05) + rnd() * .3, .4 + rnd() * .6, (rnd() - .5) * .1, rnd() < .3 ? 2 : 1]) }); }
  /** 지금의 상태: push[왼, 오른] 문짝이 안쪽으로 밀린 정도(점) · sx sy 화면 흔들림(점) · dark 불빛에 곱할 값 · dust [[x(문 반 너비), 떨어진 m, 투명도, 크기]] */
  function state(t) {
    if (!hits.length) return null; const r = { push: [0, 0], sx: 0, sy: 0, dark: 1, dust: [] };
    for (const h of hits) {
      const e = t - h.t; if (e < 0 || e > 2.5) continue; const p = e < .05 ? e / .05 : Math.exp(-(e - .05) * 7.5) * Math.cos((e - .05) * 15);
      if (!h.soft) { [0, 1].forEach((i) => { r.push[i] += 6 * h.k * p * (h.x && (h.x < 0 ? 0 : 1) !== i ? .35 : 1); }); if (e < .22) { const a = 3.6 * h.k * (1 - e / .22); r.sx += a * Math.sin(e * 64) * (h.x || .6); r.sy += a * Math.cos(e * 52); } }
      if (h.dim) r.dark *= 1 - .72 * (e < .05 ? e / .05 : e < .2 ? 1 : Math.max(0, 1 - (e - .2) / .35));
      for (const [x, d, v, dx, z] of h.dust) { const u = e - d; if (u > 0 && u < 1.7) r.dust.push([x + dx * u, v * u * .35 + 1.1 * u * u, .9 * (1 - u / 1.7), z]); }
    }
    return r;
  }
  return { WIN: null, TALL, FLOOR, floor, cast, glass, hit, state, clear() { hits = []; }, GAP, OPEN, SILL, HEAD, SIDE, leaf, casing, gate, shaft, level, glow, open };
})();
