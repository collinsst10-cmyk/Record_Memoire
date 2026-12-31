/**
 * 심야 승강기 — 위쪽 문틈에서 흘러내리는 젖은 머리카락(화면팀 13). 콜린스 「머리카락 덮이는 연출도 써보자. 머리카락 무섭잖아」 2026-12-31
 *  ride  내려가는 동안(jump "hair"): 머리카락이 미끄러지다 멎다 하며 내려와 문과 두 창을 덮음 → 머리카락이 갈라지며 감은 눈이 드러남 → 눈이 뜸 → 한 번에 위로 빨려 올라감
 *  full  젖은 머리 주민 앞에서 문을 못 닫음: 눈앞으로 쏟아져 문 앞을 다 덮고, 눈이 뜬 채 등이 나감
 * 그림을 아래위로 옮기기만 함. 늘이거나 비틀거나 투명도로 나타내지 않음. 문틀 안에만 그려 버튼 판은 덮지 않음
 * 그림(img/shroud): hair1~3 젖은 머리카락(위는 빽빽하고 아래는 갈라짐) · eye0 감은 눈 · eye1 뜬 눈(테두리는 머리카락 결대로 오려 둠). 하나라도 없으면 쓰지 않음(ok)
 */
window.EV = window.EV || {};
EV.shroud = (function () {
  const T = EV.stage, st = T.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* 그림의 가로세로 비율은 2:3. sp 는 눈 앞에서 갈라지는 겹, part [갈라지기 시작하는 초, 걸리는 초, 갈라지는 폭의 반] */
  const R = 1.5, KEYS = ["hair1", "hair2", "hair3", "eye0", "eye1"]; let ok = false; const EYE = .44;          // 눈 그림에서 눈의 높이(위에서). 얼굴은 문 앞에 선 주민과 같은 크기 · 같은 눈높이(콜린스 「얼굴이 너무 크잖아」)
  /* 한 겹: n 그림 · w 너비 · x 가운데(문 너비에 대한 비율) · k 밝기 · go [초, 그때까지 내려온 정도] — 미끄러지고 멎기를 되풀이 */
  const RIDE = { at: .9, len: 6.6, part: [3.4, .16, .06], open: 3.75, up: 4.85, pull: .2,
    lay: [{ n: "hair2", w: 2.5, x: .3, k: .62, go: [[0, 0], [.5, .16], [1.05, .2], [1.75, .62], [2.1, .65], [2.6, 1]] }, { n: "hair3", sp: 1, w: 2.6, x: -.34, k: .8, go: [[.45, 0], [.95, .22], [1.4, .25], [2, .7], [2.35, .73], [2.75, 1]] }, { n: "hair1", sp: 1, w: 2.5, x: .05, k: 1, go: [[1.1, 0], [1.5, .2], [1.9, .24], [2.6, .92], [3, 1]] }],
    eye: { w: .34, x: 0, z: 1.6, k: 1.9 } };
  /* 문 바로 앞이라 머리카락은 더 크고 빠름. 0.4초 안에 덮음 */
  const FULL = { at: 0, len: 1.5, part: [.4, .1, .06], open: .52, up: 99, pull: 1,
    lay: [{ n: "hair3", w: 5, x: .5, k: .45, go: [[.02, 0], [.36, 1]] }, { n: "hair2", w: 3.4, x: .2, k: .6, go: [[0, 0], [.22, 1]] }, { n: "hair3", sp: 1, w: 3.6, x: -.25, k: .8, go: [[.07, 0], [.31, 1]] }, { n: "hair1", sp: 1, w: 3.2, x: .06, k: 1, go: [[.15, 0], [.4, 1]] }],
    eye: { w: .34, x: 0, z: 1.6, k: 1.2 } };
  const along = (p, t) => { if (t <= p[0][0]) return 0; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * ss((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return 1; };
  const load = (n) => new Promise((yes) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => yes(null); i.src = `img/shroud/${n}.webp?v=2`; });
  /** 갈라지는 겹을 가닥 결을 따라 삐뚤빼뚤하게 둘로 가름. 붙어 있을 때는 이은 자리가 보이지 않음 */
  function halves(L, I, m) {
    const w = 640, h = 960; let s = 7 + Math.round(m * 999); const R0 = () => (s = s * 16807 % 2147483647) / 2147483647, P = []; for (let y = -20, d = 1; y < h + 240; d = -d) { P.push([m * w + d * (3 + R0() * 9), y]); y += 80 + R0() * 150; } L.m = m;
    for (const v of [0, 1]) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), X = v ? w : 0; g.beginPath(); g.moveTo(X, -20); g.lineTo(...P[0]); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], y = (a[1] + b[1]) / 2; g.bezierCurveTo(a[0], y, b[0], y, ...b); } g.lineTo(X, h + 240); g.closePath(); g.clip(); g.drawImage(I, 0, 0, w, h); T.put("sh:" + (L.id = L.n + Math.round(m * 1e4)) + v, c); }
  }
  async function looks() { const a = await Promise.all(KEYS.map(load)); if (a.some((i) => !i)) return; KEYS.forEach((k, i) => T.put("sh:" + k, a[i])); for (const c of [RIDE, FULL]) c.lay.forEach((L) => { if (L.sp) halves(L, a[KEYS.indexOf(L.n)], (c.eye.x - L.x) / L.w + .5); }); ok = true; }
  /** kind "ride" | "full", t0 시작한 때(게임 시계) */
  const start = (kind, t0) => { st.shroud = { c: kind === "full" ? FULL : RIDE, t0: t0 + (kind === "full" ? FULL : RIDE).at }; }, stop = () => { st.shroud = null; };
  /** stage.js 가 문과 문틀 사이에서 부름. b.pic(그림, x0, z0, x1, z1, u0, u1, 밝기), hw 문 반 너비 · top 문 위 끝. 놓인 자리를 화소에 맞춰 떨리지 않게 하고, 머리카락은 그림 위 끝이 문 위로 드러나기 바로 전까지 내려옴 */
  function draw(t, b) {
    const s = st.shroud; if (!s || !ok) return; const c = s.c, u = t - s.t0; if (u < 0 || u > c.up + c.pull) return st.shroud = u < 0 ? s : null;
    const W = b.hw * 2, up = u > c.up ? Math.pow((u - c.up) / c.pull, 2) : 0, px = (z) => Math.round(z / b.px) * b.px, y = (bottom, q) => px(b.top + (bottom - b.top) * q + (b.top - bottom + .05) * up), gap = c.part[2] * ss((u - c.part[0]) / c.part[1]) * W;
    const E = () => { if (u < c.part[0]) return; const e = c.eye, h = e.w * W * R, z = y(e.z - h * (1 - EYE), 1); if (z < b.top) b.pic("sh:eye" + (u >= c.open ? 1 : 0), px(e.x * W) - e.w * W / 2, z, px(e.x * W) + e.w * W / 2, z + h, 0, 1, e.k); };
    let seen = false; for (const L of c.lay) {
      if (L.sp && !seen) { seen = true; E(); }                          // 눈은 갈라지는 머리카락(sp) 바로 뒤
      const q = along(L.go, u), w = L.w * W, h = w * R, z = y(b.top - h + .03, q), x = px(L.x * W) - w / 2; if (!q || z >= b.top) continue; if (!L.sp || !gap) { b.pic("sh:" + L.n, x, z, x + w, z + h, 0, 1, L.k); continue; }
      const g = px(gap); [0, 1].forEach((v) => { const d = v ? g : -g; b.pic("sh:" + L.id + v, x + d, z, x + w + d, z + h, 0, 1, L.k); });          // 가운데에서 양옆으로 갈라짐
    }
  }
  return { looks, start, stop, draw, RIDE, FULL, get ok() { return ok; } };
})();
