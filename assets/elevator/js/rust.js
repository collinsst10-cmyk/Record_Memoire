/**
 * 심야 승강기 — 승강기 안의 낡음과 얼룩(화면팀 5, 콜린스 「너무 깔끔한거 아니가. 좀 섬뜩한 분위기면」). 세로 화면만
 * 그림 파일 없이 철판 위에 화면 점 크기로 덧찍음: 때 · 벗겨진 칠 · 물 자국 · 닦다 만 검붉은 얼룩 · 손톱자국 · 떼어 낸 스티커 자리
 * level(n) 층 → 0~3. 아래로 갈수록 늘기만 함(같은 자리의 것은 그대로). 바뀌는 순간은 등이 잠깐 약해질 때. 글자는 쓰지 않음
 */
window.EV = window.EV || {};
EV.rust = (function () {
  const seed = (r) => () => (r = (r * 16807) % 2147483647) / 2147483647, cl = (v) => Math.max(0, Math.min(1, v)), ss = (v) => { v = cl(v); return v * v * (3 - 2 * v); };
  function field(sd) { const r = seed(sd), G = Float32Array.from({ length: 4096 }, r), n = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, f = (i, j) => G[(j & 63) * 64 + (i & 63)], s = (t) => t * t * (3 - 2 * t), p = f(a, b), q = f(a, b + 1), U = s(u); return (p + (f(a + 1, b) - p) * U) * (1 - s(v)) + (q + (f(a + 1, b + 1) - q) * U) * s(v); }; return n; }
  const Q = 2;                                                              // 덧칠의 고운 정도: 바탕 철판의 점 하나를 Q x Q 로 나눔(아래 자리와 길이는 모두 바탕 점 단위)
  const level = (n) => (n >= 20 ? 0 : n >= 14 ? 1 : n >= 8 ? 2 : 3);
  /**
   * 덧칠 한 장(화면 점 크기의 작은 그림). edge(x, y) 0~1 칠이 잘 벗겨지는 정도 · skip(x, y) 덧칠하지 않을 곳(0 그대로 · 1 다 칠함) · dim(x, y) 어둠 0~1
   */
  function sheet(W, H, sd, edge, skip, dim) {
    const w = W * Q, h = H * Q;
    const N = field(sd), M = field(sd + 5), peel = new Float32Array(w * h), dirt = new Float32Array(w * h), sk = new Float32Array(w * h), dk = new Float32Array(w * h), grit = new Float32Array(w * h), r = seed(sd + 9);
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
      const x = X / Q, y = Y / Q, i = Y * w + X; sk[i] = skip(x | 0, y | 0); if (sk[i] < 0) { sk[i] = 0; peel[i] = -1; continue; }          // 문 자리처럼 뚫린 곳은 셈하지 않음
      const wx = N(x / 9 + 40, y / 9) * 7, wy = N(x / 9, y / 9 + 40) * 9; dk[i] = dim(x, y); grit[i] = r();
      peel[i] = N((x + wx) / 21, (y + wy) / 33) * .5 + N((x + wx) / 8, (y + wy) / 11 + 9) * .28 + M(x / 3.2, y / 3.2) * .15 + M(x / 1.1, y / 1.3 + 30) * .07 + edge(x, y) * .3;
      dirt[i] = M(x / 34, y / 52) * .5 + M(x / 11 + 7, y / 15) * .3 + N(x / 2.2, y / 9 + 20) * .2;
    }
    return { w, h, peel, dirt, sk, dk, grit, N };
  }
  /** 한 단계의 덧칠. items [단계, 그리는 함수] 는 그 단계부터 계속 남음 */
  function layer(S, lv, items, th) {
    const { w, h } = S, c = document.createElement("canvas"), g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data; c.width = w; c.height = h; const T = th[lv];
    const put = (x, y, R, G, B, a) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; a *= S.sk[y * w + x]; if (a <= .004) return; const i = (y * w + x) * 4, A = d[i + 3] / 255, o = a + A * (1 - a); d[i] = (R * a + d[i] * A * (1 - a)) / o; d[i + 1] = (G * a + d[i + 1] * A * (1 - a)) / o; d[i + 2] = (B * a + d[i + 2] * A * (1 - a)) / o; d[i + 3] = o * 255; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, q = S.dirt[i], n = S.grit[i]; if (S.peel[i] < 0) continue; put(x, y, 15, 14, 9, .3 + .05 * lv + cl((q - .34) * 2.2) * (.5 + .05 * lv));                                     // 손때와 먼지
      const p = S.peel[i]; if (p > T) { const up = y ? S.peel[i - w] : 0, le = x ? S.peel[i - 1] : 0, deep = p > T + .03 + S.N(x / 9, y / 9 + 50) * .06, v = .66 + n * .4 + (S.N(x / 6, y / 8) - .5) * .7; if (up <= T || le <= T) put(x, y, 9, 8, 6, .85); else if (deep) { const z = cl((S.N(x / 26 + 11, y / 34) - .3) * 2.4) * v; put(x, y, 30 + 34 * z, 21 + 15 * z, 15 + 7 * z, .93); } else put(x, y, 70 * v, 66 * v, 54 * v, .8); }
      else if (y && S.peel[i - w] > T) put(x, y, 128, 134, 120, .42); else if (p > T - .02 && n > .45) put(x, y, 8, 8, 6, .3);                                               // 들뜬 칠의 가장자리
    }
    for (const [from, f] of items) if (lv >= from) f((x, y, R, G, B, a) => put(x * Q, y * Q, R, G, B, a), 1 / Q);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (S.dk[i] > 0) { const k = S.sk[i]; S.sk[i] = 1; put(x, y, 3, 4, 3, S.dk[i] * (.92 + S.grit[i] * .16)); S.sk[i] = k; } }
    g.putImageData(im, 0, 0); return c;
  }
  /* ---------- 자국들 ---------- */
  /* 모두 (put, e) => … : put(x, y, r, g, b, 진하기) 는 바탕 점 단위(소수 가능), e 는 고운 점 하나의 크기 */
  /** 위에서 흘러내린 물때 · 녹물. blood 이면 검붉게 말라붙은 것 */
  const run = (x, y, n, l, sd, blood) => (put, e) => { const r = seed(sd); for (let i = 0; i < n * 1.6; i++) { let a = x + (r() - .5) * n * 1.6; const len = l * (.2 + r() * r()), W = .4 + r() * r() * 2, k = .22 + r() * .42; for (let j = 0; j < len; j += e) { const t = j / len; if (r() < .04) a += (r() - .5) * 1.4; const v = k * (1 - t * t * .85) * (t > .94 ? 1.5 : 1); for (let b = 0; b < W; b += e) blood ? put(a + b, y + j, 52 - 18 * t, 9, 7, v * 1.4) : put(a + b, y + j, i % 3 ? 13 : 78, i % 3 ? 13 : 42, i % 3 ? 9 : 20, v); } } };
  /** 닦다 만 검붉은 얼룩: 걸레가 지나간 결대로 옅은 줄이 남고, 한쪽 끝에 덜 닦인 덩어리 */
  const wipe = (x, y, W, H, a, sd) => { const N = field(sd); return (put, e) => { const ca = Math.cos(a), sa = Math.sin(a); for (let j = -W; j < W; j += e) for (let i = -W; i < W; i += e) { const u = (i * ca + j * sa) / W, v = (-i * sa + j * ca) / H + u * u * .5; if (Math.abs(u) > 1 || Math.abs(v) > 1.3) continue; const wob = N(u * 3 + 5, v * 2 + 5) * .5, s = N(v * 13 + 9, u * 1.8 + 9) * .5 + N(v * 30 + 9, u * 3 + 30) * .3 + N(i / 2.4 + 20, j / 2.4 + 20) * .2, f = ss((1 - Math.abs(u)) * 3.5) * ss((1.15 - Math.abs(v) - wob * .5) * 2.4), q = N(i / 5 + 3, j / 5 + 3), lump = ss((u - .3) / .35) * ss((.95 - u) / .3) * ss((q - .3) * 3); const k = cl((s - .4 + lump * .3) * 2.7) * f; if (k > .04) put(x + i, y + j, 52 - 30 * lump, 11 - 6 * lump, 9 - 5 * lump, Math.min(.92, k * (.75 + lump * .5))); } }; };
  /** 손톱자국 넷: 처음은 깊고 끝은 얕게. 칠이 파여 쇠가 드러남. dx 는 아래로 가며 옆으로 쏠리는 정도 */
  const claw = (x, y, l, dx, sd, gap = 3.2) => (put, e) => { const r = seed(sd), N = field(sd); for (let f = 0; f < 4; f++) { const L = l * [.72, 1, .93, .66][f] * (.9 + r() * .2), y0 = y + [5, 0, 1, 6][f] + r() * 3, bend = (r() - .5) * 4; for (let j = 0; j < L; j += e) { const t = j / L, n = N(j / 3 + f * 9, f * 5), a = x + f * gap + dx * 2.4 * Math.pow(t, 1.4) + bend * Math.sin(t * 3) + (n - .5) * .9, W = (1 - t * .8) * 1.25 * (.6 + n * .7) * Math.min(1, t * 14), k = (1 - t * t * .8); if (r() < t * .3) continue; put(a - W / 2 - e, y0 + j, 3, 4, 3, .85 * k); for (let b = -W / 2; b < W / 2; b += e) { const v = .8 + r() * .35; put(a + b, y0 + j, 104 * v, 103 * v, 92 * v, .78 * k); } if (n > .45) put(a + W / 2, y0 + j, 92, 50, 26, .6 * k); if (n > .8 && r() < .5) put(a + W / 2 + e, y0 + j, 150, 150, 138, .5 * k); } } };
  /** 떼어 낸 스티커 자리: 칠이 덜 바랜 네모, 때가 낀 테두리, 찢겨 남은 종이 */
  const tape = (x, y, w, h, sd) => { const N = field(sd); return (put, e) => { const r = seed(sd); for (let j = 0; j < h; j += e) for (let i = 0; i < w; i += e) { const m = Math.min(i, j, w - e - i, h - e - j), n = N(i / 7, j / 6) * .6 + N(i / 2.4 + 9, j / 2.4) * .25 + N(i / .9 + 9, j / .9 + 9) * .15, s = i * .05, paper = n > .56 && (i < w * .4 || j > h * .6); if (paper) { const v = (.62 + r() * .14 + N(i / 3, j / 3 + 20) * .28); put(x + i, y + j + s, 124 * v, 114 * v, 88 * v, .88); if (n < .585) put(x + i, y + j + s, 14, 12, 8, .55); } else if (m < 1) { if (r() < .85) put(x + i, y + j + s, 10, 9, 6, .5); } else put(x + i, y + j + s, 112, 122, 112, .09 + .07 * r()); } }; };
  /** 틈을 붙잡고 미끄러진 손가락 자국(검붉게 마름). s 는 손가락이 뻗은 쪽 */
  const slip = (x, y, s, l, sd) => { const N = field(sd); return (put, e) => { const r = seed(sd); for (let f = 0; f < 4; f++) { const y0 = y + f * 4.6, len = [12, 15, 14, 10][f], D = l * (.45 + r() * .55); for (let i = 0; i < len; i += e) for (let b = -1.7; b < 1.7; b += e) { const u = i / len, R = 1.7 * (u > .85 ? Math.sqrt(Math.max(0, 1 - ((u - .85) / .15) ** 2)) : Math.abs(u - .45) < .06 ? .8 : 1); if (Math.abs(b) < R) put(x + s * i, y0 + b + u * 1.5, 52, 10, 8, (.35 + .55 * N(i / 1.7, b / 1.4 + f * 7)) * (u > .6 ? 1.1 : .75)); } for (let j = 0; j < D; j += e) for (let b = -1.6; b < 1.6; b += e) { const n = N(b * 1.4 + f * 9 + 9, j / 8); if (n > .3 + j / D * .5) put(x + s * (len - 2 + b + j * .12), y0 + 2 + j, 46, 9, 7, .72 * (1 - j / D) + .1); } } }; };
  /** 눌려서 닳은 단추: 손때가 둘레에 끼고, worn 이면 숫자 한쪽이 지워짐(읽히기는 함) */
  const key = ([cx, cy, d, hot], sd, worn) => { const N = field(sd); return (put, e) => { const R = d / 2; for (let j = -R - 3; j < R + 3; j += e) for (let i = -R - 3; i < R + 3; i += e) { const q = Math.hypot(i, j) / R, n = N(i / 2.2 + 20, j / 2.2 + 20); if (q > 1.3) continue; if (q > .62) put(cx + i, cy + j, 13, 10, 6, q > 1 ? (1.3 - q) * 1.9 * n : (j > 0 ? .72 : .42) * (.4 + n)); else if (!hot) { put(cx + i, cy + j, 24, 18, 10, .04 + n * .22 + (q > .45 ? .14 : 0)); if (worn && i + j * .4 > R * .16 && n > .42) put(cx + i, cy + j, 70, 72, 62, .72); } } }; };
  /** 바닥에 무언가를 끌고 들어온 자국: 문턱에서 이쪽으로 벌어짐 */
  const drag = (cx, x, y, h, eye, sd) => { const N = field(sd); return (put, e) => { for (let j = 0; j < h; j += e) { const k = 1 + j / eye; for (const [o, w] of [[0, 7], [15, 5]]) for (let i = -w; i <= w; i += e) { const n = N(i * 1.3 + 30 + o, j / 13), v = 1 - Math.abs(i) / (w + 1); if (n * .7 + v * .5 > .5) put(cx + (x + o + i) * k, y + j, 48, 9, 7, Math.min(.92, .45 + .7 * v * n)); } } }; };

  /** 문 두 짝. src 는 깨끗한 문 그림(한 점 = K 칸). 유리는 건드리지 않음 */
  function door(src, K) {
    const w = src.width / K, h = src.height / K, n = w / 2, P = src.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, src.width, src.height).data, solid = (x, y) => (P[((y * K + 1) * src.width + x * K + 1) * 4 + 3] > 250 ? 1 : -1);
    const y1 = h * .75, S = once("door", w + "," + h, () => sheet(w, h, 311, (x, y) => { const o = x < n ? n - 1 - x : x - n; return Math.max(ss((y / h - .74) / .26), ss(1 - Math.min(o + 5, n - o) / 13) * .6, y < 16 ? .5 : 0); }, solid, (x, y) => { const o = Math.abs(x - n + .5) / n; return .44 * ss((o - .62) / .5) + .3 * ss((y / h - .8) / .25) + .3 * ss(1 - y / 40); }));
    const B = y1 + 8, items = [
      [0, run(n * .5, B, 13, h * .13, 3)], [0, run(n * 1.45, B, 15, h * .16, 4)], [0, run(n * .97, 3, 6, h * .2, 5)], [0, tape(n * 1.3, h * .845, 31, 20, 71)], [0, claw(n + 5, h * .765, h * .07, 5, 12, 3)], [0, wipe(n * .5, h * .86, 40, 13, -.3, 81)],
      [1, claw(n - 22, h * .79, h * .11, -7, 14)], [1, run(n * 1.86, B, 6, h * .2, 6, true)], [1, run(n * .1, h * .5, 5, h * .4, 7)],
      [2, wipe(n * 1.45, h * .91, 44, 16, .22, 83)], [2, claw(n * 1.62, h * .775, h * .09, 9, 15)], [2, slip(n - 3, h * .8, -1, 26, 16)],
      [3, slip(n + 2, h * .775, 1, 40, 17)], [3, claw(n * .2, h * .77, h * .16, 6, 18)], [3, run(n * .78, B, 11, h * .22, 8, true)], [3, claw(n * 1.14, h * .87, h * .09, -4, 19)]];
    return paint(src, S, items, [.76, .73, .7, .665]);
  }
  /** 틀 · 버튼 판 · 바닥. o { D 한 점의 크기, l r t b 문 자리, X 버튼 판 시작, holes 건드리지 않을 창, keys 층 단추 } — 모두 화면 점 */
  function cab(src, o) {
    const { D, l, r, b, X } = o, w = Math.round(src.width / D), h = Math.round(src.height / D), hole = o.holes, on = (x, y) => { for (const [a, c, W, H] of hole) if (x >= a - 1 && x < a + W + 1 && y >= c - 1 && y < c + H + 1) return 0; if (Math.hypot(x + .5 - o.pause[0], y + .5 - o.pause[1]) < 11) return .25; for (const [cx, cy, d] of o.keys) if (Math.hypot(x + .5 - cx, y + .5 - cy) < d / 2) return -1; return 1; };
    const S = once("cab", [w, h, l, r, b, X, o.low].join(), () => sheet(w, h, 523, (x, y) => (y >= b && x < X ? .1 : x >= X ? Math.max(ss(1 - Math.min(x - X, w - 1 - x) / 9), ss((y - o.low) / 40) * .8, ss(1 - y / 14)) : .5), (x, y) => (x > l + 1 && x < r - 2 && y > o.t + 1 && y < b - 2 ? -1 : Math.max(0, on(x, y))), (x, y) => (Math.hypot(x - o.pause[0], y - o.pause[1]) < 11 ? .3 : 1) * ((y >= b && x < X ? .34 * ss(1 - Math.min(x, r + 8 - x) / 30) : 0) + .42 * ss(1 - y / 34) + (x >= X ? .4 * ss((x - X) / (w - X) - .55) * .7 + .5 * ss((y - o.low - 20) / (h - o.low)) * .8 : .16))));
    const keysOn = (f) => (put, e) => { const k = S.sk; S.sk = ONE(w * Q, h * Q); f(put, e); S.sk = k; }, pw = w - X, cx = (l + r) / 2, eye = 1.5 * (b - o.t) / EV.door.TALL, K = o.close;
    const items = [[0, keysOn((put, e) => o.keys.forEach((k, i) => key(k, 200 + i, [3, 7, 13, 18].includes(i))(put, e)))],
      [0, run(X + pw * .5, K[1] + K[3] + 3, 12, 46, 31)], [0, run(X + 5, h * .2, 5, 90, 32)], [0, run(X + pw - 6, h * .42, 5, 120, 33)], [0, tape(X + 10, o.low + 14, pw - 26, 24, 72)], [0, claw(1, h * .52, 40, 2, 34, 3)], [0, run(l - 5, 10, 5, 120, 35)],
      [0, run(X + pw * .25, K[1] + K[3] + 3, 5, 40, 36, true)], [1, claw(X + pw * .52, o.low + 34, 34, 8, 37)], [1, wipe(X + pw * .42, o.low + 52, 22, 9, -.5, 84)], [1, claw(1, h * .3, 52, 1, 38, 3)], [1, wipe(cx - 30, b + 22, 24, 6, .1, 85)],
      [2, run(r + 4, h * .5, 4, 110, 39, true)], [2, slip(X + 3, K[1] + K[3] + 8, 1, 30, 40)], [2, run(X + pw * .6, 2, 9, 30, 41, true)], [3, drag(cx, -4, b + 5, h - b, eye, 86)], [3, claw(1, h * .68, 70, 3, 42, 3)], [3, claw(X + pw * .16, o.low + 58, 44, -5, 43)], [3, run(l * .5, h * .12, 4, 170, 44, true)]];
    return paint(src, S, items, [.775, .745, .715, .68]);
  }
  /** 같은 크기로 다시 부르면 셈해 둔 것을 씀(화면이 처음 뜰 때 크기를 두 번 잼) */
  let memo = {}; const once = (n, k, f) => (memo[n] && memo[n].k === k ? memo[n].v : (memo[n] = { k, v: f() }).v);
  const ONE = (w, h) => new Float32Array(w * h).fill(1);
  /** 깨끗한 그림을 두고, 단계마다 덧칠한 새 그림을 돌려주는 함수 */
  function paint(src, S, items, th) { return (lv) => { const [c, g] = [document.createElement("canvas"), 0], q = c.getContext("2d"); c.width = src.width; c.height = src.height; q.drawImage(src, 0, 0); q.globalCompositeOperation = "source-atop"; q.imageSmoothingEnabled = false; q.drawImage(layer(S, lv, items, th), 0, 0, c.width, c.height); return c; }; }
  /** CLOSE: 테두리에만 녹과 때. 글자 자리는 그대로 */
  function close(src, D) {
    const w = Math.round(src.width / D), h = Math.round(src.height / D), t = (h - 10) / 2, mid = (x, y) => 1 - .8 * ss(1.4 - Math.max(Math.abs(y - h / 2) / 9, Math.abs(x - w / 2) / (w * .4)) * .9), S = sheet(w, h, 733, (x, y) => ss(1 - Math.min(x, y, w - 1 - x, h - 1 - y) / 8), mid, () => 0); return paint(src, S, [[0, run(w * .8, h - 12, 5, 12, 51)], [0, run(w * .15, 2, 4, 12, 52)]], [.74, .74, .74, .74])(0);
  }
  /** 가끔 약해지는 등: 뚝 떨어졌다 돌아오고 한 번 더 살짝. 1초에 두 번. t 시작한 뒤의 초 → 밝기 */
  const sag = (e, one) => (e < 0 || e > (one ? .4 : .92) ? 1 : e < .34 ? .24 : e < .4 ? .7 : e < .72 ? 1 : e < .8 ? .58 : 1);
  return { level, door, cab, close, sag };
})();
