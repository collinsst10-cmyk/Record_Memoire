/**
 * 심야 승강기 — 피(콜린스 「19금 연출로 가자」, 2026-12-31. 기준: plan/연구반영.md 18번)
 * leaf 문짝에 남는 자국(문과 함께 움직임) · spray 튀는 순간 화면 · trail 빈 복도의 오래된 끌린 자국
 * 다가오는 사람에게는 쓰지 않음(정답 힌트가 되면 안 됨). 색은 검붉게, 화면이 밝은 빨강으로 번쩍이지 않게
 */
window.EV = window.EV || {};
EV.blood = (function () {
  const seed = (r) => () => (r = (r * 16807) % 2147483647) / 2147483647, cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
  const tone = (rnd, a) => { const v = rnd(); return `rgb(${58 + v * 34 | 0} ${8 + v * 6 | 0} ${8 + v * 7 | 0}/${a})`; };
  /** 방울 하나: 던져진 쪽(dx, dy)으로 길쭉함 */
  function drop(g, rnd, x, y, r, dx, dy, a) { const n = Math.max(1, r * 2 | 0); for (let i = 0; i <= n; i++) { const q = i / n, w = Math.max(1, Math.round(r * (1 - q * .8))); g.fillStyle = tone(rnd, a); g.fillRect(Math.round(x + dx * q * r * 2 - w / 2), Math.round(y + dy * q * r * 2 - w / 2), w, w); } }
  /** (x, y)에서 터진 것처럼. n 방울 수, R 퍼지는 거리, drip 흘러내리는 길이 */
  function burst(g, rnd, x, y, n, R, drip) {
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.pow(rnd(), .62) * R, r = Math.max(1, (1 - d / R) * 6 * rnd() * rnd() + rnd() * 1.8), X = x + Math.cos(a) * d * .8, Y = y + Math.sin(a) * d; drop(g, rnd, X, Y, r, Math.cos(a), Math.sin(a), .72 + rnd() * .25); if (drip && r > 2.2) { const l = rnd() * rnd() * drip | 0, w = r > 4 ? 2 : 1; for (let k = 0; k < l; k++) { g.fillStyle = tone(rnd, .8 * (1 - k / l * .5)); g.fillRect(Math.round(X), Math.round(Y) + k, w, 1); } g.fillRect(Math.round(X) - (w > 1 ? 1 : 0), Math.round(Y) + l, w + 1, 2); } }
  }
  /** 문 두 짝에 남는 자국. n 몇 번째(1~3) */
  function leaf(w, h, n) { const [c, g] = cv(w, h), rnd = seed(17 + n * 31); for (let i = 0; i < n; i++) { const x = w * [.72, .27, .56][i], y = h * [.4, .5, .3][i]; burst(g, rnd, x, y, 260, w * .5, h * .2); burst(g, rnd, x, y, 60, w * .13, h * .3); } return c; }
  function spray(w, h, k) { const [c, g] = cv(w, h), rnd = seed(41 + k); burst(g, rnd, w * .46, h * .46, k > 1 ? 760 : 380, h * (k > 1 ? .62 : .42), 0); for (let i = 0; i < (k > 1 ? 9 : 4); i++) { const a = rnd() * 6.283, d = rnd() * w * .5; burst(g, rnd, w * .5 + Math.cos(a) * d, h * .46 + Math.sin(a) * d * 1.4, 40, w * .16, 0); } return c; }
  /** 바닥의 끌린 자국. 가로는 문 앞 2m, 세로는 눈높이 원근을 미리 먹인 그림(위 = 14m 앞, 아래 = 0.6m). 발자국 모양은 만들지 않음 */
  const FAR = 14, NEAR = .6, kOf = (y) => 1.9 / (1.9 + y);
  function trail(w = 160, h = 220) {
    const [c, g] = cv(w, h), rnd = seed(77), k0 = kOf(FAR), k1 = kOf(NEAR), grain = Array.from({ length: 23 }, () => rnd());
    for (let r = 0; r < h; r++) { const k = k0 + (k1 - k0) * r / h, y = 1.9 / k - 1.9, mid = .16 * Math.sin(y * .62 + .5) + .05 * Math.sin(y * 1.9), half = .15 + .035 * Math.sin(y * 2.3 + 1), ends = Math.min(1, Math.max(0, (y - NEAR - .5) / 1.2));
      for (let i = 0; i < w; i++) { const X = ((i + .5) / w - .5) * 2 / k, d = (X - mid) / half; if (Math.abs(d) > 1) continue; const s = grain[Math.floor((d + 1) * 11.4)], gap = Math.sin(y * 3.1 + s * 9) * .5 + .5, a = (.34 + .5 * s) * (.35 + .65 * gap) * (1 - Math.pow(Math.abs(d), 5)) * ends; if (a > .08) { g.fillStyle = `rgb(${48 + s * 20 | 0} ${11 + s * 5 | 0} 9/${a})`; g.fillRect(i, r, 1, 1); } } }
    return c;
  }
  return { leaf, spray, trail, FAR, NEAR, kOf };
})();
