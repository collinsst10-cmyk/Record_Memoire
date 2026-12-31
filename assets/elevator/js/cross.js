/** 심야 승강기 — 복도를 가로질러 지나가는 검은 옆모습(기획: plan/연구반영.md 14번). 그림 없이 코드로 그림. ph 한 걸음 주기 0~1, 오른쪽을 봄
   고개를 떨군 긴 머리의 사람. 관절은 사람 걸음의 엉덩이 · 무릎 · 발목 각도(한 주기)를 따르고, 머리카락과 옷자락은 몸보다 늦게 따라옴(캐릭터팀 3) */
window.EV = window.EV || {};
EV.cross = (function () {
  const c = document.createElement("canvas"); c.width = 256; c.height = 384; const x = c.getContext("2d"), K = 356, G = 376, R = Math.PI / 180;
  const cyc = (T) => (q) => { q = ((q % 1) + 1) % 1; let i = 0; while (T[i + 1][0] < q) i++; const [a, u] = T[i], [b, v] = T[i + 1], t = (q - a) / (b - a), s = t * t * (3 - 2 * t); return u + (v - u) * s; };
  /* 한 주기 0 = 발꿈치가 닿는 순간, .6 = 발끝이 떨어짐. 도 */
  const HIP = cyc([[0, 25], [.12, 21], [.5, -11], [.62, -3], [.84, 29], [1, 25]]), KNEE = cyc([[0, 4], [.13, 15], [.4, 5], [.52, 12], [.72, 58], [.94, 5], [1, 4]]), ANK = cyc([[0, 2], [.08, -7], [.42, 9], [.62, -19], [.8, 1], [1, 2]]);
  const to = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];
  /** 굵기가 달라지는 팔다리 [x, y, 반지름]들을 매끈하게 이음 */
  function limb(P) { for (let i = 0; i < P.length; i++) { const [a, b, r] = P[i]; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); if (!i) continue; const [m, n, s] = P[i - 1], d = Math.hypot(a - m, b - n) || 1, nx = -(b - n) / d, ny = (a - m) / d; x.beginPath(); x.moveTo(m + nx * s, n + ny * s); x.lineTo(a + nx * r, b + ny * r); x.lineTo(a - nx * r, b - ny * r); x.lineTo(m - nx * s, n - ny * s); x.fill(); } }
  const blob = (P) => { x.beginPath(); const n = P.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; x.moveTo(...m(P[n - 1], P[0])); P.forEach((p, i) => x.quadraticCurveTo(...p, ...m(p, P[(i + 1) % n]))); x.fill(); };
  function leg(q, H) {
    const a = HIP(q) * R, b = a - KNEE(q) * R, f = b + ANK(q) * R, N = to(H, a, K * .245), F = to(N, b, K * .235), M = to(H, a + .05, K * .12), C = to(N, b - .13, K * .08), e = (u, v) => [F[0] + Math.cos(f) * u + Math.sin(f) * v, F[1] - Math.sin(f) * u + Math.cos(f) * v];
    limb([[...H, 21], [...M, 17], [...N, 11.5], [...C, 11.5], [...to(N, b, K * .17), 7.5], [...F, 6]]);
    blob([e(-9, -5), e(-11, 7), e(-9, 14), e(4, 13), e(30, 14.5), e(34, 9), e(20, 3), e(7, -5)]); return Math.max(e(-9, 14)[1], e(28, 14)[1]);          // 구두 굽과 앞코
  }
  function arm(q, S, d) {
    const a = (-19 * Math.cos(q * 2 * Math.PI) + 3) * R, b = a + (9 - 6 * Math.cos((q - .06) * 2 * Math.PI)) * R, E = to(S, a, K * .17), W = to(E, b, K * .145), h = b + .1;
    limb([[...S, 13], [...to(S, a, K * .08), 11.5], [...E, 9.5], [...to(E, b, K * .06), 9.5], [...W, 8]]); limb([[...W, 4.6], [...to(W, h, 12), 6.4]]);          // 넓은 소매 끝에서 손이 나옴
    [[-.3, 21], [-.08, 25], [.12, 25], [.32, 21]].forEach(([o, l]) => { const p = to(W, h, 13), k = to(p, h + o, l * .5); limb([[...p, 2.6], [...k, 2.2], [...to(k, h + o + .28, l * .42), 1.5]]); }); const t = to(W, h, 6); limb([[...t, 2.6], [...to(t, h + .85, 12), 1.8]]);
  }
  const draw = function (ph, look = 0) {
    const q = ((ph % 1) + 1) % 1, T = q * 2 * Math.PI, w = (m, d) => Math.sin(m * T - d); x.clearRect(0, 0, 256, 384); x.fillStyle = "#fff";
    /* 디딘 발이 늘 바닥에 닿도록 엉덩이 높이를 정함 */
    const reach = (p) => { const a = HIP(p) * R, b = a - KNEE(p) * R, f = b + ANK(p) * R; return Math.cos(a) * K * .245 + Math.cos(b) * K * .235 + Math.max(9 * Math.sin(f), -28 * Math.sin(f)) + 14 * Math.cos(f); }, H = [116, G - Math.max(reach(q), reach(q + .5))], lean = .13 + .012 * w(2, .4), at = (u, v) => [H[0] + u * Math.cos(lean) + v * Math.sin(lean), H[1] + u * Math.sin(lean) - v * Math.cos(lean)];
    arm(q, at(1, K * .275), -1); leg(q + .5, [H[0] - 1, H[1]]); leg(q, H);
    /* 외투: 등이 굽고, 뒷자락은 다리에 채여 늦게 펄럭임 */
    const s = w(1, 1.1), fl = w(2, 1.9), bk = -31 - 7 * fl - 4 * s, fr = 25 + 6 * w(2, 1.2);
    blob([at(-5, K * .34), at(-24, K * .31), at(-31, K * .23), at(-23, K * .12), at(-23, 0), [H[0] + bk, H[1] + 40], [H[0] + bk - 5, H[1] + 78], [H[0] + bk + 14, H[1] + 73], [H[0] - 4, H[1] + 80], [H[0] + fr - 6, H[1] + 74], [H[0] + fr + 2, H[1] + 70], [H[0] + 24, H[1] + 26], at(21, K * .07), at(25, K * .17), at(21, K * .27), at(11, K * .325)]);
    [[-26, 82, 3], [-14, 88, 2.4], [6, 85, 2.2], [15, 80, 2.6]].forEach(([u, v, r], i) => { const k = u < 0 ? (bk + 31) * .9 : (fr - 25) * .9; limb([[H[0] + u + k * .7, H[1] + 64, r + 3], [H[0] + u + k * 1.1, H[1] + v, r * .5]]); });          // 올이 풀린 옷단
    /* 고개를 떨군 머리와 앞으로 쏟아진 긴 머리카락. 어깨보다 늦게 흔들림 */
    const nod = (.52 + .035 * w(2, 1)) * (1 - look), N0 = at(7, K * .325), S0 = at(23, K * .385), hd = (u, v) => [S0[0] + u * Math.cos(nod) - v * Math.sin(nod), S0[1] + u * Math.sin(nod) + v * Math.cos(nod)];
    limb([[...N0, 11], [...S0, 10]]); blob([hd(-22, -4), hd(-19, -19), hd(-4, -27), hd(13, -23), hd(21, -8), hd(20, 5), hd(23, 11), hd(17, 15), hd(15, 24), hd(4, 26), hd(-9, 18), hd(-21, 10)]);          // 이마 · 코 · 턱
    const sw = (d) => 5 * w(1, d) + 3 * w(2, d + .5), str = (p, l, o, r) => { const m = [p[0] + sw(1.2) * .4 + o * .5, p[1] + l * .5], e = [p[0] + sw(1.9) + o, p[1] + l]; limb([[...p, r], [...m, r], [...e, 1.3]]); };
    [[-19, 2, 74, -5, 8], [-15, 9, 86, -2, 8], [-8, 14, 92, 1, 7], [-2, 17, 84, 3, 5.5], [4, 14, 76, 3, 7], [9, 9, 72, 1, 6.5], [13, 3, 66, 2, 5.5], [16, -3, 54, 4, 4], [-21, -5, 58, -10, 4.5], [-12, 12, 104, -7, 3], [2, 16, 98, 7, 2.4]].forEach(([u, v, l, o, r]) => str(hd(u, v), l, o, r));
    if (look > .55) { const [a, b] = [S0[0] - 7, S0[1] - 4]; blob([[a - 21, b - 8], [a - 13, b - 27], [a + 1, b - 32], [a + 15, b - 26], [a + 22, b - 8], [a + 24, b + 30], [a + 15, b + 64], [a, b + 40], [a - 15, b + 66], [a - 24, b + 30]]); draw.eye = [[a - 7, b - 3], [a + 8, b - 3]]; } else draw.eye = null;          // 고개를 이쪽으로 돌림
    arm(q + .5, at(-1, K * .275), 1); return c;
  }; return draw;
})();
