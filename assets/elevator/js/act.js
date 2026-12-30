/**
 * 심야 승강기 — 덮치는 몸짓(화면팀 10, 콜린스 「덮친다는 느낌보다 그냥 커진 느낌임」 2026-12-31)
 * 그림을 키우지 않음: 카메라 앞의 공간(m)에 몸을 놓고 마디마다 앞뒤 거리를 달리해 원근으로 그림. 가까운 손 · 어깨만 크고 다리는 문턱 뒤에 작게 남음
 * 장면(초, 덮침이 시작된 때부터): 문틀을 움켜쥠 → 문틀을 붙든 채 몸이 넘어옴 → [부딪힘] 자세가 다른 장면으로 끊어 넘김 → 함께 넘어지며 얼굴이 화면을 스침 → 암전
 * 카메라 눈높이 1.5m, 문턱까지 1m. 그림은 img/pounce/이름-(body · head · arm).webp(stand 는 보기용), 굽는 곳 scripts/elevator/clerk.py
 */
window.EV = window.EV || {};
EV.act = (function () {
  const T = { grab: .1, over: .17, hit: .3, fall: .62 }, PX = 1291, EYE = 1.5;          // grab 둘째 손 · over 문턱을 넘음 · hit 부딪힘(여기서 소리) · fall 넘어지는 동안(소리와 같음)
  const C = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, t) => a + (b - a) * t, out = (x) => 1 - Math.pow(1 - C(x), 3), M = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  let g, F, X0, Y0;
  const pj = (p) => { const z = Math.max(.12, p[2]); return [X0 + F * p[0] / z, Y0 - F * (p[1] - EYE) / z, F / z]; };
  /** 그림의 세로줄을 공간의 꺾은선(길 pts, 그림의 행 rows)에 입힘. 마디마다 가까울수록 넓어짐. c 그림의 가운데 열, k 그림 화소/원본 화소 */
  function limb(I, pts, rows, c, k, flip, wide) {
    if (!I || !I.width) return; const Q = [], n = 7; for (let i = 0; i < pts.length - 1; i++) { const m = Math.max(4, Math.ceil(Math.abs(rows[i + 1] - rows[i]) / n)); for (let j = 0; j < m; j++) Q.push([M(pts[i], pts[i + 1], j / m), mix(rows[i], rows[i + 1], j / m), mix(rows[i], rows[i + 1], (j + 1) / m), M(pts[i], pts[i + 1], (j + 1) / m)]); }
    Q.sort((a, b) => b[0][2] - a[0][2]); for (const [a, r0, r1, b] of Q) { const A = pj(a), B = pj(b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), s = (A[2] + B[2]) / 2 / PX / k * (wide || 1), up = r1 < r0 ? -1 : 1; g.save(); g.translate(A[0], A[1]); g.rotate(Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.PI / 2); g.scale(flip ? -s : s, up); const y0 = Math.min(r0, r1); g.drawImage(I, 0, y0, I.width, Math.min(I.height - y0, Math.abs(r1 - r0) + .5), -c, up < 0 ? -L - 1 : 0, I.width, L + 2.6); g.restore(); }
  }
  /** 팔: 어깨 s 에서 손목 h 까지, 팔꿈치는 bend 쪽으로 꺾임, 손은 hd 쪽으로 */
  function arm(I, s, h, bend, hd, flip, fat) {
    const d = Math.hypot(h[0] - s[0], h[1] - s[1], h[2] - s[2]), q = Math.sqrt(Math.max(.0025, .0841 - d * d / 4)), l = Math.hypot(...bend), e = [0, 1, 2].map((i) => (s[i] + h[i]) / 2 + bend[i] / l * q), m = Math.hypot(...hd), f = h.map((v, i) => v + hd[i] / m * .16); limb(I, [s, e, h, f], [52, 370, 765, 962], 66, 1, flip, fat);
  }
  function head(I, p, a, s) { if (!I) return; const [x, y, k] = pj(p), z = k / PX * (s || 1); g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.drawImage(I, -165, -200); g.restore(); }
  /** 다리는 문턱에 두고 윗몸만 앞으로 꺾임. 어깨 자리를 돌려줌. f 발 · hy 엉덩이 높이 · hz 엉덩이 거리 · a 꺾인 각도 · tw 옆으로 비틀림 */
  function torso(I, f, hip, a, tw) { const L = .5, n = [hip[0] + tw, hip[1] + L * Math.cos(a), hip[2] - L * Math.sin(a)]; limb(I, [f, hip, n], [1150, 420, 26], 210, .6); return n; }
  /** 그늘 입힌 그림(한 번만 구움). stops: 위에서 아래로 [자리, 짙기] */
  const made = new Map();
  function shade(I, key, stops) { if (!I) return I; const m = made.get(I) || made.set(I, {}).get(I); if (m[key]) return m[key]; const q = document.createElement("canvas"); q.width = I.width; q.height = I.height; const b = q.getContext("2d"); b.drawImage(I, 0, 0); b.globalCompositeOperation = "source-atop"; const G = b.createLinearGradient(0, 0, 0, I.height); for (const [p, a] of stops) G.addColorStop(p, `rgb(3 5 5/${a})`); b.fillStyle = G; b.fillRect(0, 0, I.width, I.height); return (m[key] = q); }
  /** o {g, w, h, u, im(이름), door{x, w, floor, ppm}, bg} — u: 덮침이 시작된 뒤의 초. 0 보다 작으면 문턱에 가만히 섬 */
  function draw(o) {
    const { w, h, u, im, door: D, bg } = o; g = o.g; F = D.ppm; X0 = D.x + D.w / 2; Y0 = D.floor - EYE * D.ppm; const E = D.w / 2 / F, B = shade(im("body"), "d", [[0, .52], [.12, .8], [.4, .93], [1, .97]]), A = shade(im("arm"), "d", [[0, .85], [.45, .72], [.75, .3], [.85, 0], [1, 0]]), H0 = im("head"), H1 = shade(H0, "d", [[0, 0], [.35, .12], [.6, .62], [1, .92]]), H = shade(H0, "h", [[0, 0], [.5, .05], [.8, .5], [1, .9]]), J = (t, k) => (t > 0 ? Math.exp(-t * 16) * Math.sin(t * 75) * k : 0);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    const cabin = (dx, dy, r, z, sh) => { g.save(); g.translate(w / 2 + dx, h / 2 + dy); g.rotate(r); g.scale(z, z); g.drawImage(bg, -w / 2, -h / 2, w, h); g.restore(); if (sh) { g.fillStyle = `rgb(2 4 4/${sh})`; g.fillRect(0, 0, w, h); } };
    const dusk = (y0, y1, a) => { const G = g.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, "rgb(2 3 3/0)"); G.addColorStop(1, `rgb(2 3 3/${a})`); g.fillStyle = G; g.fillRect(0, 0, w, h); };
    if (u < 0) { cabin(0, 0, 0, 1); const I = im("stand"), k = 1.75 * F / 1017; g.save(); g.beginPath(); g.rect(D.x, 0, D.w, h); g.clip(); if (I) g.drawImage(I, X0 - 146 * k, D.floor - 1017 * k, I.width * k, I.height * k); g.restore(); return; }
    if (u < T.hit) {                                                          // 문틀에 붙은 손은 그대로, 몸만 그 사이로 넘어옴
      const v = u < T.over ? out(u / .1) * .5 : mix(.5, 1, Math.pow(C((u - T.over) / (T.hit - T.over)), 1.6)), jx = J(u - .03, 5) + J(u - T.grab - .03, 7), l = out(u / .05), r = out((u - T.grab + .04) / .05), a = mix(.14, .95, v), hip = [0, mix(.93, .92, v), mix(1, .86, v)];
      cabin(jx, Math.abs(jx) * .4, jx * .002, 1.02, .12 + .5 * v); g.save(); g.translate(jx, 0); const over = v > .45; g.save(); if (!over) { g.beginPath(); g.rect(D.x, 0, D.w, h); g.clip(); } const n = torso(B, [0, .02, 1.02], hip, a, -.03 * v); g.restore(); dusk(D.floor - F * .9, D.floor, .7);
      const hand = (i, t) => { const s = [n[0] + i * .17, n[1] - .02, n[2] + .02], g0 = [i * .2, .86, 1], g1 = [i > 0 ? E + .035 : -E + .02, i > 0 ? 1.3 : 1.16, .93], p = M(g0, g1, t); arm(A, s, p, [i * .55, -1, -.1], [i * mix(0, 1, t), mix(-1, .12, t), -.35 * t], i > 0); };
      hand(-1, l); hand(1, r); head(H1, [n[0] - .01, n[1] + mix(.13, .1, v), n[2] - mix(.03, .13, v)], mix(0, .2, v)); g.restore(); return;
    }
    const e = u - T.hit, v = C(e / T.fall), q = Math.pow(v, 1.7), k = J(e, 16) + J(e - .02, 9), roll = .1 + .62 * q;          // 부딪힘: 카메라가 뒤로 밀리고 옆으로 넘어감
    cabin(k + w * .05 * q, h * (.03 + .42 * q), -roll, 1.25 + .15 * q, .5 + .25 * v); g.save(); g.translate(w / 2 + k, h / 2); g.rotate(-roll * .45); g.translate(-w / 2, -h / 2 + h * .05 * q);
    const cross = out(e / .3), hp = M([.03, 1.6, .37], [-.035, 1.555, .2], Math.pow(C(e / .5), 1.5)), n = torso(B, [hp[0] + .22, .45, 1.6], [hp[0] + .1, hp[1] - .34, hp[2] + .56], 1.1, -.09); dusk(h * .45, h * .95, .8);
    const s = (i) => [n[0] + i * .17, n[1] - .01, n[2] + (i > 0 ? .06 : 0)], R = M([.3, 1.86, .62], [.115, 1.42, .27], out((e - .07) / .2)), L = M([-.13, 1.5, .3], [-.05, 1.3, .2], out(e / .16));
    arm(A, s(1), R, [.7, .8, .1], [-.35, -1, -.3], true, 1.15);
    head(H, hp, mix(-.16, .5, C(e / .6)));
    arm(A, s(-1), L, [-.8, .5, -.2], [.25 + .3 * cross, -1, -.35], false, 1.15); g.restore();
    if (v > .72) { g.fillStyle = `rgb(0 0 0/${(v - .72) / .28 * .9})`; g.fillRect(0, 0, w, h); }
  }
  return { T, draw };
})();
