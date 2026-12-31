/**
 * 심야 승강기 — 유리에 남는 흔적(화면팀 6, 콜린스 2026-12-31 「피가 튀거나 손자국이 남거나」)
 * 문짝 유리에 붙어 문과 함께 움직이고, 내려가는 동안 흘러내려 씻김(wash). 글은 쓰지 않음(콜린스 2026-12-31 「유리창에 글은 쓰지마, 시간 지나면 다시 깨끗해지면 좋겠다」). 화면 점 하나 = 칸 하나로 찍음
 *   EV.marks.begin(soft)                새 판(모두 지움). soft 면 피가 물자국이 되고 튀지 않고 번져 나옴
 *   EV.marks.add(종류, {side: "L"|"R", x, y, who: "man"|"mon", ...})   x · y 는 그 유리창 안의 자리 0~1(왼쪽 위가 0)
 *     hand    손자국. man 작고 다섯 손가락 · 떨림, mon 두 배 크기에 긴 손가락 넷. blood 피 묻은 손 · slide 아래로 미끄러진 길이(m) · rot 기울기 · flip 반대 손
 *     breath  입김. 5초쯤에 줄어들어 사라짐(사람, 문틈의 괴물). k 크기 · a 짙기
 *     blood   피가 튐. k 크기 0.5~1.3
 *     drip    위에서 흘러내리는 피 한 줄. len(m)
 *   EV.marks.wash(wait, sec)            지금까지의 흔적이 흘러내려 씻김(game.js 의 go 가 이동마다 부름)
 *     scratch 손톱에 긁힌 자국 셋(괴물만) · crack 금이 감. level 1~3(같은 창에 다시 부르면 그 금이 자람)
 * 정해 둔 차이: 옅고 작은 다섯 손가락 · 입김 = 두고 온 사람 / 크고 검은 네 손가락 · 긁힘 · 금 · 피 = 괴물(기획 plan/연구반영.md 18번)
 */
window.EV = window.EV || {};
EV.marks = (function () {
  const M = 2.42;                                                         // 문 높이(m)
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, seed = (r) => () => (r = (r * 16807) % 2147483647) / 2147483647;
  const RED = { d: [36, 5, 6], m: [71, 9, 9], h: [104, 21, 17] }, WET = { d: [112, 126, 122], m: [150, 166, 160], h: [204, 216, 208] }, SKIN = [198, 210, 202], SOOT = [24, 13, 11];
  let list = [], soft = false, no = 1, w = 0, h = 0, pane = [], base = null, live = null, now = 0, last = -1, dirty = true, cv = null;
  const ink = () => (soft ? WET : RED), late = (o, t) => ss((t - (o.at || 0)) / .1);

  /* ---------- 점 찍기 ---------- */
  let B, P;                                                                 // 지금 찍는 판 · 지금 유리창 {x, y, w, h}
  function dot(x, y, c, a) {
    x = Math.round(x); y = Math.round(y); if (a <= .02 || x < P.x || y < P.y || x >= P.x + P.w || y >= P.y + P.h) return; if (a > 1) a = 1;
    const i = (y * w + x) * 4, d = B.data, b = d[i + 3] / 255, n = a + b * (1 - a); for (let k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * b * (1 - a)) / n; d[i + 3] = n * 255;
  }
  const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = ss(x - a), v = ss(y - b), m = (i, j, t) => i + (j - i) * t; return m(m(hash(a, b, s), hash(a + 1, b, s), u), m(hash(a, b + 1, s), hash(a + 1, b + 1, s), u), v); };
  const cap = (x, y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(x - x0 - dx * t, y - y0 - dy * t), t]; };

  /* ---------- 손자국 ---------- */
  /* 손가락 [밑 x, 밑 y, 끝 x, 끝 y, 굵기]. 손바닥 가운데가 0, 손 길이가 1 */
  const FING = { man: [[-.17, -.14, -.27, -.42, .052], [-.06, -.2, -.1, -.56, .056], [.06, -.2, .06, -.58, .056], [.17, -.14, .22, -.46, .05], [-.2, .08, -.42, -.12, .06]], mon: [[-.12, -.06, -.33, -.58, .04], [-.04, -.1, -.1, -.74, .042], [.06, -.1, .13, -.72, .042], [.13, -.04, .36, -.5, .038]] };
  /** 눌린 세기 0~1. 마디 사이는 유리에 안 닿아 끊기고, 손끝과 손바닥 아래가 진함 */
  function press(who, x, y) {
    let v = 0; const mon = who === "mon", px = x / (mon ? .19 : .22), py = (y - .06) / .24, r = Math.hypot(px, py); if (r < 1) v = Math.min(1, (1 - r) * 5) * (.5 + .5 * Math.min(1, Math.hypot(x * 3.4, (y + .02) * 4)));      // 손바닥 가운데 오목한 곳은 옅음
    for (const [a, b, c, d, q] of FING[who]) { const [l, t] = cap(x, y, a, b, c, d), k = q * (t > .8 ? 1.12 : 1); if (l < k) { const gap = !mon && (Math.abs(t - .42) < .04 || Math.abs(t - .72) < .035); v = Math.max(v, Math.min(1, (k - l) / k * 3) * (gap ? .34 : t > .74 ? 1 : .74)); } }
    return v;
  }
  function hand(o, t, u) {
    const mon = o.who === "mon", L = (mon ? .4 : .2) * (o.size || 1) * u, cx = P.x + o.x * P.w, cy = P.y + o.y * P.h, sn = Math.sin(o.rot || 0), cs = Math.cos(o.rot || 0), f = o.flip ? -1 : 1, R = Math.ceil(L * .85), C = o.blood ? ink() : null, a0 = late(o, t) * (o.pale || 1);
    const at = (x, y) => press(o.who, (x * cs + y * sn) * f / L, (y * cs - x * sn) / L), slide = (o.slide || 0) * u * ss((t - .1) / (o.slow || .7)), S = Math.round(slide);
    /* 미끄러진 자국: 닿은 자리마다 아래로 끌린 줄 */
    if (S > 1) for (let x = -R; x <= R; x++) { let low = -1e3, v = 0; for (let y = -R; y <= R; y++) { const p = at(x, y); if (p > .3) { low = y; v = p; } else if (low > -1e3 && y - low < S) { const k = 1 - (y - low) / S, q = hash(cx + x | 0, 3, o.n); if (q > .3) dot(cx + x, cy + y, C ? (q > .72 ? C.m : C.d) : mon ? SOOT : SKIN, k * (C ? .74 : mon ? .5 : .26) * v * (.5 + q * .5)); } } for (let y = R + 1; y < low + S; y++) { const k = 1 - (y - low) / S, q = hash(cx + x | 0, 3, o.n); if (q > .3) dot(cx + x, cy + y, C ? (q > .72 ? C.m : C.d) : mon ? SOOT : SKIN, k * (C ? .74 : mon ? .5 : .26) * v * (.5 + q * .5)); } }
    /* 사람 손은 떨려서 옆에 옅은 자국이 겹침 */
    for (const [dx, dy, k] of mon ? [[0, 0, 1]] : [[2, -2, .24], [0, 0, 1]]) for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const v = at(x, y); if (!v) continue; const X = cx + x + dx, Y = cy + y + dy, g = noise(X / 2.6, Y / 2.6, o.n), q = v * (g < .2 ? .35 : .74 + g * .4) * k * a0;
      if (C) dot(X, Y, v > .6 && g > .7 ? C.h : v < .4 || g < .3 ? C.d : C.m, q * 1.1); else if (mon) { const e = !at(x, y - 1) || !at(x - 1, y) || !at(x + 1, y) || !at(x, y + 1); dot(X, Y, e && g > .42 ? [118, 122, 110] : SOOT, a0 * (e ? .5 : g < .3 ? .42 : Math.min(.93, v * 1.1 + .25)) * (.8 + .2 * hash(X, Y, 2))); } else dot(X, Y, SKIN, q * .74);
    }
    if (C) for (let i = 0; i < 3; i++) { const r = seed(o.n * 7 + i); r(); run(cx + (r() - .5) * L * .4, cy + L * .22 + S * .7, (.1 + r() * .24) * u, t - .5 - i * .7, o.n + i, C, r() > .6 ? 2 : 1); }
  }

  /* ---------- 실제로 닿은 손(js/touch.js). 자국 모양은 그 손 그림에서 나옴 ---------- */
  /** 손 그림 → 점마다 [가리는지, 눌린 세기]. L 은 손 그림 높이(점) */
  function stamp(o, u) {
    const q = EV.touch.PICS[o.pic], W = Math.max(4, Math.round(o.w * u)), H = Math.max(6, Math.round(o.h * u)), Z = 4, R = Math.ceil(Math.hypot(W, H) / 2) + 1, n = R * 2 + 1, c = document.createElement("canvas"); c.width = c.height = n * Z; const g = c.getContext("2d", { willReadFrequently: true });
    g.translate(n * Z / 2, n * Z / 2); g.rotate(o.rot || 0); g.scale(o.flip ? -1 : 1, 1); g.imageSmoothingQuality = "high"; g.drawImage(q.img, 0, 0, q.img.width, q.img.height * q.wrist, -W * Z / 2, -H * Z / 2, W * Z, H * Z * q.wrist); const hide = new Uint8Array(n * n), p = new Float32Array(n * n), d = g.getImageData(0, 0, n * Z, n * Z).data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0, l = 0; for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const k = ((y * Z + j) * n * Z + x * Z + i) * 4; a += d[k + 3]; l += (d[k] + d[k + 1] + d[k + 2]) / 3 * d[k + 3]; } if (a < 255 * Z) continue; const v = l / a, A = a / 255 / Z / Z; hide[y * n + x] = A > .3 ? 1 : 0; p[y * n + x] = A * (.3 + .7 * ss((v - q.pad[0]) / q.pad[1])); }
    return { R, n, hide, p };
  }
  function touch(o, t, u) {
    if (!o.st || o.sw !== w) { o.st = stamp(o, u); o.sw = w; o.acc = new Float32Array(w * h); o.i0 = 0; o.last = null; o.done = false; }
    const { R, n, hide, p } = o.st, acc = o.acc, mon = o.who === "mon", C = o.blood ? ink() : null, px = (q) => [Math.round(P.x + q[0] * P.w), Math.round(P.y + q[1] * P.h)];
    const lay = (X, Y, k, dx, dy) => { const m = Math.hypot(dx, dy) || 1, ax = -dy / m, ay = dx / m; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const v = p[(y + R) * n + x + R]; if (!v) continue; const a = X + x, b = Y + y; if (a < P.x || b < P.y || a >= P.x + P.w || b >= P.y + P.h) continue; const i = b * w + a, s = dx || dy ? .25 + .75 * hash(Math.round(a * ax + b * ay), 3, o.n) : 1; acc[i] = Math.max(dx || dy ? acc[i] * .97 : acc[i], v * k * s); } };
    for (; o.i0 < o.path.length; o.i0++) { const [X, Y] = px(o.path[o.i0]), l = o.last; if (l) { const dx = X - l[0], dy = Y - l[1], m = Math.max(Math.abs(dx), Math.abs(dy)); for (let i = 1; i <= m; i++) { o.run = (o.run || 0) + 1; lay(Math.round(l[0] + dx * i / m), Math.round(l[1] + dy * i / m), .62 * Math.exp(-o.run / u / .5), dx, dy); } } o.last = [X, Y]; }
    const [cx, cy] = o.last || [0, 0]; if (!o.on && !o.done) { o.done = true; lay(cx, cy, o.k, 0, 0); }
    const D = o.dry && !o.on ? (t - (o.end - o.t)) / o.dry : 0;          // dry 초: 옅은 가장자리부터 마르며 줄어들어 없어짐(다음 층을 가리지 않게)
    const under = (X, Y) => { const x = X - cx + R, y = Y - cy + R; return o.on && x >= 0 && y >= 0 && x < n && y < n && hide[y * n + x]; };
    for (let Y = P.y; Y < P.y + P.h; Y++) for (let X = P.x; X < P.x + P.w; X++) {
      const v = acc[Y * w + X]; if (v < .03 || under(X, Y)) continue; const g = noise(X / 2.6, Y / 2.6, o.n); if (D && v * .6 + g * .5 < D * 1.15) continue; const q = v * (g < .22 ? .45 : .72 + g * .42);
      if (C) dot(X, Y, v > .8 && g > .66 ? C.h : v < .4 || g < .3 ? C.d : C.m, Math.min(.96, q * 1.5)); else if (mon) dot(X, Y, SOOT, Math.min(.92, q * 1.35)); else dot(X, Y, SKIN, q * .72);
    }
    if (C && !o.on) for (let i = 0; i < 3; i++) { const r = seed(o.n * 7 + i); r(); run(cx + (r() - .5) * o.w * .6 * u, cy + o.h * .2 * u, (.1 + r() * .24) * u, t - (o.end - o.t) - .2 - i * .6, o.n + i, C, r() > .6 ? 2 : 1); }
  }

  /* ---------- 흐르는 줄 ---------- */
  /** (x, y) 에서 len 점만큼. 빨리 내려가다 멎고, 끝에 방울이 맺힘 */
  function run(x, y, len, t, n, C, fat = 1) {
    if (t <= 0) return; const r = seed(n * 31 + 7); r(); const T = 2.4 + r() * 2.6, p = 1 - Math.pow(1 - Math.min(1, t / T), 2.3), e = Math.round(len * p); let q = x;
    for (let i = 0; i < e; i++) { if (r() < .07) q += r() < .5 ? -1 : 1; const thin = i > e * .3 && fat > 1 && i < e - 4 ? fat - 1 : fat; for (let k = 0; k < thin; k++) dot(q + k, y + i, k || thin === 1 ? C.m : C.h, .9 - .3 * (i / len) * (i < e - 5 ? 1 : 0)); if (r() < .12) dot(q - 1, y + i, C.d, .5); }
    if (e > 3) for (const [a, b, c] of [[0, 0, C.m], [1, 0, C.m], [0, 1, C.m], [1, 1, C.d], [0, 2, C.d], [1, 2, C.d], [0, 0, C.h]]) dot(q + a, y + e + b - 1, c, .95);
  }

  /* ---------- 피 ---------- */
  function blood(o, t, u) {
    const C = ink(), r = seed(o.n * 97 + 5), k = o.k || 1, cx = P.x + o.x * P.w, cy = P.y + o.y * P.h, dir = o.dir == null ? -1.2 : o.dir, T = soft ? 1.6 : .16; r();
    /* 가운데는 여러 방울이 하나로 뭉친 덩어리, 바깥은 튀어 나간 방울(멀리 갈수록 잘고 길쭉함) */
    const G = [], D = []; for (let i = 0; i < 9; i++) { const a = r() * 6.3, l = r() * .1 * k; G.push([Math.cos(a) * l * u, Math.sin(a) * l * 1.5 * u, (.008 + r() * .02) * k * u]); }
    for (let i = 0; i < 74 * k; i++) { const a = dir + (r() - .5) * (i % 4 ? 1.9 : 6.3), l = (.07 + Math.pow(r(), 1.4) * .5) * k; D.push([Math.cos(a) * l, Math.sin(a) * l, Math.max(.004, (.018 * r() * r() + .004) * (1.15 - l / k)), a, l]); }
    const p0 = ss(t / T), R0 = Math.ceil(.2 * k * u), f = (x, y) => { let v = 0; for (const [a, b, q] of G) v += q * q / ((x - a) * (x - a) + (y - b) * (y - b) + 1); return v * p0 + (noise((cx + x) / 4, (cy + y) / 4, o.n) - .5) * .5 * p0; };
    if (p0) for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) { const v = f(x, y); if (v < .85) continue; const e = noise((cx + x) / 5, (cy + y) / 9, o.n + 8); dot(cx + x, cy + y, v < 1.12 ? C.d : e > .74 && v < 2.6 ? C.h : e < .34 || v > 4 ? C.d : C.m, .95); }
    for (const [dx, dy, q, a, l] of D) {
      const p = ss((t - l * (soft ? 1.4 : .22)) / T); if (!p) continue; const R = Math.max(.6, q * u * (.55 + .45 * p)), X = cx + dx * u, Y = cy + dy * u, st = 1 + Math.min(1.8, l * 5), c = Math.cos(a), s = Math.sin(a), n = Math.ceil(R * st + 1);
      for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const e = Math.hypot((x * c + y * s) / st, y * c - x * s) / R; if (e < 1) dot(X + x, Y + y, e > .7 && R > 1.6 ? C.d : C.m, .94 * p); }
    }
    const q = seed(o.n * 13 + 1); q(); for (let i = 0; i < 5; i++) run(cx + (q() - .5) * .13 * k * u, cy + (.01 + q() * .04) * k * u, (.16 + q() * .5) * k * u, t - .35 - i * .45 * q(), o.n * 5 + i, C, i < 2 ? 3 : 1 + (q() > .5));
  }

  /** 입에서 쏟아져 유리에 퍼진 피(캐릭터팀 7). 0.2초에 넓게 퍼지고, 두꺼운 막이 들쭉날쭉 흘러내리며 군데군데 유리가 비침 */
  function vomit(o, t, u) {
    const C = soft ? WET : { d: [24, 3, 4], m: [46, 5, 6], h: [74, 10, 9] }, r = seed(o.n * 61 + 11), k = o.k || 1, cx = P.x + o.x * P.w, cy = P.y + o.y * P.h, p = ss(t / (soft ? .9 : .2)), R = .125 * k * u * p; r(); if (!p) return;
    const n = Math.ceil(R * 1.5), fall = (x) => (.12 + .7 * Math.pow(noise((cx + x) / 5, 1.5, o.n + 2), 1.7)) * k * u * (1 - Math.pow(1 - Math.min(1, Math.max(0, t - .12) / 3.4), 2.2));
    for (let x = -n; x <= n; x++) {
      const e0 = Math.abs(x) / (R || 1), F = e0 < 1.05 ? fall(x) * (1.05 - e0 * .72) : 0;
      for (let y = -n; y <= n + F; y++) {
        const yy = y > 0 ? Math.max(0, y - F) * 1.25 : y * 1.55, e = Math.hypot(x, yy) / (R || 1) + (noise((cx + x) / 4, (cy + y) / 6, o.n) - .5) * .55 + (noise((cx + x) / 11, (cy + y) / 13, o.n + 9) - .5) * .85; if (e > 1) continue; const q = noise((cx + x) / 2.4, (cy + y) / 8, o.n + 5); if (o.sheer && q > .8 - .42 * Math.min(1, Math.max(0, .35 - y / (R || 1)))) continue; const low = y > R * .5, thin = low && q < .3 + .25 * Math.min(1, y / (F + R));
        dot(cx + x, cy + y, e > .9 ? C.d : q > .76 && !low ? C.h : q < .42 ? C.d : C.m, (thin ? .34 : low ? .86 : .95) * (e > .62 && !low ? Math.max(.22, 1 - (e - .62) * 2.1) * (q < .45 ? .55 : 1) : 1) * (soft ? .4 : 1) * (o.sheer ? (y < 0 ? .5 : .74) : 1));
      }
    }
    for (let i = 0; i < 46 * k; i++) { const a = r() * 6.3, l = (.1 + Math.pow(r(), 1.6) * .3) * k * u, s = Math.max(.6, r() * r() * .016 * u), d = ss((t - l / u * .3) / .14); if (!d) continue; const X = cx + Math.cos(a) * l, Y = cy + Math.sin(a) * l * .9, m = Math.ceil(s); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) if (Math.hypot(x, y) <= s) dot(X + x, Y + y, i % 5 ? C.m : C.d, .93 * d); }
    for (let i = 0; i < 9; i++) run(cx + (r() - .5) * R * 1.7, cy + r() * R * .8, (.25 + r() * .75) * k * u, t - .25 - i * .13 * r(), o.n * 3 + i, C, i % 3 ? 2 : 3);
  }

  /* ---------- 입김 ---------- */
  function fog(o, t, u) {
    const cx = P.x + o.x * P.w, cy = P.y + o.y * P.h, k = ss(t / .55) * (1 - ss((t - 1.4) / 3.4)), z = o.k || 1, RX = .15 * u * k * z, RY = .115 * u * k * z; if (k < .05) return;          // 흐려지지 않고 가장자리부터 줄어듦
    for (let y = -Math.ceil(RY * 1.25); y <= RY * 1.25; y++) for (let x = -Math.ceil(RX * 1.25); x <= RX * 1.25; x++) { const X = Math.round(cx + x), Y = Math.round(cy + y), e = Math.hypot(x / RX, y / RY) + (noise(X / 7, Y / 7, o.n) - .5) * .42; if (e < 1.1) dot(X, Y, SKIN, Math.min(1, (1.1 - e) * 1.9) * (o.a || .62) * (.78 + .3 * noise(X / 2, Y / 2, o.n + 4))); }
  }

  /* ---------- 다시 깨끗해짐 ---------- */
  /** wait 초 뒤부터 sec 초 동안, 지금까지 남은 흔적이 가는 줄로 흘러내려 위에서부터 씻김. 흐려지지 않음. 그 사이 새로 생긴 흔적은 남음 */
  let wet = null; const wash = (wait = .5, sec = 2.4) => { if (list.length) { wet = { t: now + wait, d: Math.max(.6, sec), i: no }; dirty = true; } };
  function rinse(buf, q) {                                                  // q 0~1
    const D = buf.data; for (const p of pane) {
      const lag = (x) => noise(x / 5, 1, 9) * .5 + noise(x / 1.7, 4, 9) * .22 + (hash(x >> 1, 7, 9) > .86 ? .28 : 0);          // 두세 점 너비로 뭉쳐 빠르고 느리게
      for (let x = p.x; x < p.x + p.w; x++) {
        const e = Math.round((q * 1.75 - lag(x - p.x)) * p.h); if (e <= 0) continue; const y1 = Math.min(p.h, e); let c = null, m = 0;
        for (let y = 0; y < y1; y++) { const i = ((p.y + y) * w + x) * 4; if (D[i + 3] > 90 && D[i] > D[i + 1] + 14) { if (!c || D[i + 3] > c[3]) c = [D[i], D[i + 1], D[i + 2], D[i + 3]]; m++; } D[i + 3] = 0; }
        if (!c || e >= p.h + 30) continue; const thin = hash(x >> 1, 3, 5), L = Math.min(34, 5 + m * .5) * (thin > .42 ? 1 : .25);          // 씻긴 것이 앞쪽에 모여 줄로 흐름. 하얀 금 · 긁힘은 흐르지 않고 물이 지나간 자리에서 없어짐
        for (let k = 0; k < L; k++) { const y = e - k; if (y < 0 || y >= p.h) continue; const i = ((p.y + y) * w + x) * 4, a = c[3] * (k < 3 ? 1 : .8 - .45 * k / L); if (a > D[i + 3]) { D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = a; } }
      }
    }
  }
  /** 문짝 그림에서 유리 자리를 비움. 유리의 피는 여기서 그려 씻기게 하고, 쇠에 묻은 피만 남김 */
  const frame = (c) => { const g = c.getContext("2d"); if (Math.abs(c.width - w) < 3) for (const p of pane) g.clearRect(p.x, p.y, p.w, p.h); return c; };

  /* ---------- 긁힘 · 금 ---------- */
  function line(x0, y0, x1, y1, c, a, e = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n * e; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; dot(x + 1, y + 1, [4, 7, 7], a * .55); dot(x, y, c, a); } }
  function scratch(o, t, u) {
    const r = seed(o.n * 41 + 9), cx = P.x + o.x * P.w, cy = P.y + o.y * P.h, L = (o.len || .55) * u, s = o.flip ? -1 : 1; r(); for (let i = 0; i < 3; i++) { let x = cx + ((i - 1) * .06 + (r() - .5) * .012) * u, y = cy - L / 2 + r() * .06 * u, l = L * (.8 + r() * .25), e = ss((t - i * .02) / .42), n = 9; for (let j = 0; j < n; j++) { const X = x + s * (.012 + .012 * j / n) * u * (1 + r() * .5), Y = y + l / n, k = Math.max(0, Math.min(1, e * n - j)); if (k > 0) { line(x, y, X, Y, [206, 218, 210], .82 * (1 - .45 * Math.abs(j / n - .4)), k); if (j < 6) line(x + 1, y, X + 1, Y, [120, 132, 126], .5, k); } x = X; y = Y; } }
  }
  function crack(o, t, u) {
    const r = seed((o.side === "R" ? 811 : 377) + (o.v || 0)), cx = P.x + o.x * P.w, cy = P.y + o.y * P.h, lv = [0, .3, .62, 1][o.level], was = [0, .3, .62, 1][o.from || 0], grow = (was + (lv - was) * ss(t / .09)) * .62 * u, C = [214, 226, 218], ring = []; r();
    for (let i = 0; i < 9; i++) {
      let a = i / 9 * 6.28 + (r() - .5) * .5, x = cx, y = cy, l = 0; const max = grow * (.45 + r() * .75), pts = []; for (let j = 0; j < 16; j++) { const s = (.02 + r() * .045) * u, k = r(), b = r(), q = r(); a += (k - .5) * .55; if (l >= max) continue; const e = Math.min(1, (max - l) / s), X = x + Math.cos(a) * s * e, Y = y + Math.sin(a) * s * e; line(x, y, X, Y, C, .9 - .5 * l / (.7 * u)); if (b > .8 && l > .04 * u) line(X, Y, X + Math.cos(a + (q > .5 ? .8 : -.8)) * s * 1.3 * e, Y + Math.sin(a + (q > .5 ? .8 : -.8)) * s * 1.3 * e, C, .5); x = X; y = Y; l += s; if (j === 1 || j === 4) pts[j] = [x, y]; } ring.push(pts); }
    for (const [j, n] of [[1, 1], [4, 3]]) if (o.level >= n || (j === 1 && o.level)) for (let i = 0; i < 9; i++) { const p = ring[i][j], q = ring[(i + 1) % 9][j]; if (p && q && hash(i, j, 5) > .3) line(...p, ...q, C, j === 1 ? .75 : .45); }
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) < 1.6 + o.level * .4) dot(cx + x, cy + y, [232, 240, 234], .75);
  }

  const DRAW = { hand, touch, breath: fog, blood, vomit, scratch, crack, drip: (o, t, u) => run(P.x + o.x * P.w, P.y + (o.y || 0) * P.h, (o.len || .8) * u, t, o.n, ink(), o.fat || 2) };
  /* 다 움직인 뒤에는 바탕 판에 구워 다시 그리지 않음 */
  const LIFE = { touch: (o) => (o.on ? 1e9 : o.end - o.t + (o.blood ? 7 : o.dry ? o.dry + .1 : .15)), hand: (o) => (o.blood ? 8 : .3 + (o.slide ? .2 + (o.slow || .7) : 0)), breath: () => 5, blood: () => 7.5, vomit: () => 6.4, drip: () => 5.2, scratch: () => .6, crack: () => .12 };

  /** 문 그림에서 뚫린 곳(유리)을 찾아 자리를 잡음. 화면 크기가 바뀌면 stage 가 부름. W · H 는 문의 점 수 */
  function fit(door, W, H) {
    w = W; h = H; const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = w; c.height = h; g.imageSmoothingEnabled = false; g.drawImage(door, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, open = (x, y) => d[(y * w + x) * 4 + 3] < 200, my = Math.round(h * .4); pane = [];
    for (const s of [0, 1]) { let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let x = s * (w >> 1); x < (s + 1) * (w >> 1); x++) if (open(x, my)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } const mx = (x0 + x1) >> 1; for (let y = 0; y < h; y++) if (x1 > 0 && open(mx, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } pane[s] = x1 < 0 ? { x: s * (w >> 1), y: 0, w: w >> 1, h } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
    base = new ImageData(w, h); live = new ImageData(w, h); cv = document.createElement("canvas"); cv.width = w; cv.height = h; list.forEach((o) => { o.baked = false; o.st = null; }); dirty = true;
  }
  /** 그릴 것이 바뀌었으면 새 그림을, 그대로면 null 을 돌려줌. 움직이는 동안에만 1초에 15번 */
  function tick(t) {
    now = t; if (!base || !(dirty || ((wet || list.some((o) => !o.baked)) && Math.abs(t - last) > (list.some((o) => o.on) ? .033 : .066)))) return null; last = t; dirty = false; const u = h / M;
    const one = (o, buf) => { B = buf; P = pane[o.side === "R" ? 1 : 0]; DRAW[o.kind](o, t - o.t, u); }, old = (o) => wet && o.i <= wet.i;
    if (wet && t >= wet.t + wet.d) { list = list.filter((o) => !old(o)); list.forEach((o) => { o.baked = false; }); base.data.fill(0); wet = null; }
    for (const o of list) { if (o.baked || t - o.t < LIFE[o.kind](o) || (wet && !old(o))) continue; if (list.some((p) => !p.baked && p !== o && p.i < o.i)) continue; one(o, base); o.baked = true; o.acc = o.st = null; }       // 먼저 남은 것부터 차례로 구움(겹치는 순서가 바뀌지 않게)
    live.data.set(base.data); for (const o of list) if (!o.baked && t >= o.t && old(o) !== false) one(o, live); if (wet && t > wet.t) rinse(live, (t - wet.t) / wet.d); if (wet) for (const o of list) if (!old(o) && t >= o.t) one(o, live); cv.getContext("2d").putImageData(live, 0, 0); return cv;
  }
  function add(kind, o = {}) {
    if (!DRAW[kind]) return null; o = Object.assign({ side: "L", x: .5, y: .7, who: "man" }, o, { kind, t: now + (o.wait || 0), n: no++ % 9000 + 1, i: no, at: 0 });
    if (kind === "crack") { const was = list.filter((p) => p.kind === "crack" && p.side === o.side).pop(); if (was) { o.x = was.x; o.y = was.y; o.from = was.level; o.level = Math.min(3, o.level || was.level + 1); } else o.level = o.level || 1; }
    list.push(o); dirty = true; return o;
  }
  /** 손을 뗌(js/touch.js) */
  const lift = (o) => { o.on = false; o.end = now; dirty = true; }, stir = () => { dirty = true; };
  /** 새 판 */
  function begin(s) { soft = !!s; list = []; no = 1 + (Math.random() * 7000 | 0); wet = null; if (base) base.data.fill(0); dirty = true; }

  /* ---------- 장면에서 부르는 묶음 ---------- */
  /** 두고 온 사람이 유리를 두드리는 동안의 손자국과 입김. sec 두드리는 시간 */
  function left(side, sec = 2.3) {
    const r = seed(no * 3 + 11), J = (a) => (r() - .5) * a; r(); [[.27, .62, 0], [.74, .67, .3], [.3, .83, .3], [.7, .9, 0]].forEach(([x, y, slide], i) => add("hand", { side, x: x + J(.06), y: y + J(.02), rot: (i % 2 ? .14 : -.14) + J(.2), flip: i % 2 === 1, size: .88, wait: .15 + i * sec * .17, slide: slide && slide * (.8 + r() * .4), slow: 1.3 }));
    add("breath", { side, x: .5, y: .52, wait: .3 });
  }
  /** 괴물이 문을 칠 때마다(i 0 왼쪽 · 1 오른쪽 · 2 둘 다). 큰 손자국 → 반대쪽에 손자국과 금 → 금이 자라고 피가 튐 · 긁힘. side 는 괴물이 선 쪽. 얼굴이 오는 높이는 비움 */
  function slam(i, side = "L") {
    const other = side === "L" ? "R" : "L"; if (i === 0) add("hand", { who: "mon", side, x: .47, y: .8, rot: -.16 });
    if (i === 1) { add("hand", { who: "mon", side: other, x: .55, y: .25, rot: .16, flip: true, slide: .22, slow: .9 }); add("crack", { side: other, x: .5, y: .72 }); }
    if (i === 2) { add("crack", { side: other, x: .5, y: .72, level: 3 }); add("blood", { side, x: .5, y: .8, k: .85, dir: -1.4 }); add("scratch", { side: other, x: .45, y: .84, len: .36, wait: .35 }); }
  }
  return { press, begin, lift, stir, soft: (v) => { soft = !!v; }, add, fit, tick, left, slam, wash, get busy() { return !!wet; }, frame, door: (img) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, w, h); return c; }, get pane() { return pane; }, get cv() { return cv; }, get list() { return list; }, get empty() { return !list.length; } };
})();
