/**
 * 심야 승강기 — 위쪽 문틈에서 흘러내리는 젖은 머리카락(화면팀 13). 콜린스 「머리카락 덮이는 연출도 써보자. 머리카락 무섭잖아」 2026-12-31
 *  ride  내려가는 동안(jump "hair"): 머리카락이 미끄러지다 멎다 하며 내려와 문과 두 창을 덮음 → 감겨 있던 눈이 뜸 → 한 번에 위로 빨려 올라감
 *  full  젖은 머리 주민 앞에서 문을 못 닫음: 눈앞으로 쏟아져 문 앞을 다 덮고, 눈이 뜬 채 등이 나감
 * 그림을 아래위로 옮기기만 함. 늘이거나 비틀거나 투명도로 나타내지 않음. 문틀 안에만 그려 버튼 판은 덮지 않음
 * 그림(img/shroud): hair1~3 젖은 머리카락(위는 빽빽하고 아래는 갈라짐) · eye0 감은 눈 · eye1 뜬 눈(테두리는 머리카락 결대로 오려 둠). 하나라도 없으면 쓰지 않음(ok)
 */
window.EV = window.EV || {};
EV.shroud = (function () {
  const T = EV.stage, st = T.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* 그림의 가로세로 비율은 2:3. dense 위에서부터 빈틈없는 부분, eye 눈 그림에서 눈 가운데의 높이(위에서) */
  const R = 1.5, KEYS = ["hair1", "hair2", "hair3", "eye0", "eye1"]; let ok = false;
  /* 한 겹: n 그림 · w 너비 · x 가운데(문 너비에 대한 비율) · k 밝기 · f 좌우 뒤집기 · end 끝난 자리(그림 아래 끝의 높이 m) · go [초, 그때까지 내려온 정도] — 미끄러지고 멎기를 되풀이 */
  const RIDE = { at: .9, len: 6.6, open: 3.75, up: 4.85, pull: .2,
    lay: [{ n: "hair2", w: 1.9, x: .16, k: .62, end: -.35, go: [[0, 0], [.5, .16], [1.05, .2], [1.75, .62], [2.1, .65], [2.6, 1]] }, { n: "hair3", w: 2, x: -.2, k: .8, f: 1, end: -.5, go: [[.45, 0], [.95, .22], [1.4, .25], [2, .7], [2.35, .73], [2.75, 1]] }, { n: "hair1", w: 2.1, x: .05, k: 1, end: -.6, go: [[1.1, 0], [1.5, .2], [1.9, .24], [2.6, .92], [3, 1]] }],
    eye: { w: 1.25, x: 0, z: 1.5, go: [[1.5, 0], [2.05, .3], [2.4, .34], [3.05, 1]] } };
  /* 문 바로 앞이라 더 크고 빠름. 0.4초 안에 덮음 */
  const FULL = { at: 0, len: 1.5, open: .52, up: 99, pull: 1,
    lay: [{ n: "hair2", w: 2.6, x: .2, k: .6, end: -1.2, go: [[0, 0], [.22, 1]] }, { n: "hair3", w: 2.8, x: -.25, k: .8, f: 1, end: -1.5, go: [[.07, 0], [.31, 1]] }, { n: "hair1", w: 3, x: .06, k: 1, end: -1.7, go: [[.15, 0], [.4, 1]] }],
    eye: { w: 1.9, x: 0, z: 1.38, go: [[.15, 0], [.42, 1]] } };
  const along = (p, t) => { if (t <= p[0][0]) return 0; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * ss((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return 1; };
  const load = (n) => new Promise((yes) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => yes(null); i.src = `img/shroud/${n}.webp?v=1`; });
  async function looks() { const a = await Promise.all(KEYS.map(load)); if (a.some((i) => !i)) return; const flip = (I) => { const c = document.createElement("canvas"); c.width = I.width; c.height = I.height; const g = c.getContext("2d"); g.translate(I.width, 0); g.scale(-1, 1); g.drawImage(I, 0, 0); return c; }; KEYS.forEach((k, i) => T.put("sh:" + k, k === "hair3" ? flip(a[i]) : a[i])); ok = true; }
  /** kind "ride" | "full", t0 시작한 때(게임 시계) */
  const start = (kind, t0) => { st.shroud = { c: kind === "full" ? FULL : RIDE, t0: t0 + (kind === "full" ? FULL : RIDE).at }; }, stop = () => { st.shroud = null; };
  /** stage.js 가 문과 문틀 사이에서 부름. p(그림, x0, z0, x1, z1, 밝기), hw 문 반 너비 · top 문 위 끝. 놓인 자리를 화소에 맞춰 떨리지 않게 하고, 그림 위 끝이 문 위로 드러나지 않는 데까지만 내려옴 */
  function draw(t, b) {
    const s = st.shroud; if (!s || !ok) return; const c = s.c, u = t - s.t0; if (u < 0 || u > c.up + c.pull) return st.shroud = u < 0 ? s : null;
    const W = b.hw * 2, up = u > c.up ? Math.pow((u - c.up) / c.pull, 2) : 0, px = (z) => Math.round(z / b.px) * b.px, put = (n, w, x, bottom, q, k) => { const h = w * W * R; bottom = Math.max(bottom, b.top - h + .03); const z = px(b.top + (bottom - b.top) * q + (b.top - bottom + .05) * up), X = px(x * W); if (z < b.top) b.pic("sh:" + n, X - w * W / 2, z, X + w * W / 2, z + h, k); };
    for (const L of c.lay) { const q = along(L.go, u); if (q > 0) put(L.n, L.w, L.x, L.end, q, L.k); }
    const e = c.eye, q = along(e.go, u); if (q > 0) put(u >= c.open && u < c.up ? "eye1" : "eye0", e.w, e.x, e.z - e.w * W * R / 2, q, 1);
  }
  return { looks, start, stop, draw, RIDE, FULL, get ok() { return ok; } };
})();
