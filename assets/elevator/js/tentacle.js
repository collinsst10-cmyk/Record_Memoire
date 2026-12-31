/**
 * 심야 승강기 — 문으로 들어오려는 촉수(캐릭터팀 15). 콜린스 2026-12-31 「엘베에 들어오려는 촉수를 추가하자 … 터치해야 제거가 가능한거야. 다 제거하고 닫기 버튼 눌러야하고」
 * 층의 M:tentacle. 진행은 game.js 의 feelers, 값은 data.js 의 tense.tent
 * 복도 가운데의 어둠에서 다섯 줄기가 나와 문틀을 감아쥠 → 톡 누르면 손을 놓고 어둠으로 빨려 들어감 → 하나라도 남아 있으면 CLOSE 를 눌러도 문이 줄기에 걸려 떨다가 도로 열림
 * 그림 img/hang/tent.webp(scripts/elevator/tent.py 가 오림). CELLS 한 줄 = 한 줄기: s 감은 쪽(l · r · b 문턱) · at 문 안에서의 자리(0~1. 옆은 위에서, 문턱은 왼쪽에서) · a 감아쥔 그림 · b 놓친 그림 [x, y, w, h, 문틀 끝의 x, y] · p 누를 곳(a 그림 안의 자리)
 * 들어오고 빠지는 것은 문 가운데(어둠)를 향해 통째로 줄이는 것뿐(멀어지는 원근). 가만히 있을 때는 몸통만 한두 점 꿈틀거리고 끝은 붙어 있음
 * st.hang = { kind "tentacle", T: [{ i, on 나온 때, cut 떼인 때, slip 저절로 미끄러진 때 }], tight 0~1 조여 오는 정도, jam 문이 걸린 때, near }
 */
window.EV = window.EV || {};
EV.tentacle = (function () {
  /* CELLS 시작 */
  const CELLS = [{s: "l", at: 0.209, p: [49, 59], a: [0, 0, 129, 204, 13, 36], b: [131, 0, 92, 190, -24, 22]},
    {s: "r", at: 0.311, p: [71, 125], a: [0, 206, 145, 217, 108, 103], b: [147, 206, 121, 169, 108, 55]},
    {s: "l", at: 0.685, p: [63, 95], a: [0, 425, 132, 238, 18, 122], b: [134, 425, 108, 164, -6, 122]},
    {s: "r", at: 0.78, p: [64, 127], a: [0, 665, 139, 251, 108, 172], b: [141, 665, 102, 162, 108, 172]},
    {s: "b", at: 0.337, p: [60, 215], a: [0, 918, 91, 324, 41, 287], b: [93, 918, 83, 269, 32, 287]}];
  /* CELLS 끝 */
  const st = EV.stage.st, N = 8, IN = .13, HURT = .11, OUT = .24, REACH = 32, HOLE = .5085, cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  let I = null, B0 = null; const C = [];
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return [c, g]; };
  /** 꿈틀거리는 N 장: 몸통 줄마다 최대 두 점. 문틀에 가까울수록 0 이라 감아쥔 끝은 안 움직임 */
  function writhe([x, y, w, h, ex, ey], s, n) {
    const [c, g] = cv(s === "b" ? w + 6 : w, s === "b" ? h : h + 6), L = s === "b" ? h : w, e = s === "b" ? ey : ex;
    for (let k = 0; k < L; k++) { const far = s === "l" ? k - e : e - k, d = far <= 6 ? 0 : Math.round(Math.sin(k / 15 - n / N * 6.283) * Math.min(1, (far - 6) / 26) * 2.4); s === "b" ? g.drawImage(I, x, y + k, w, 1, 3 + d, k, w, 1) : g.drawImage(I, x + k, y, 1, h, k, 3 + d, 1, h); }
    return c;
  }
  async function looks() { I = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "img/hang/tent.webp?v=1"; }); if (I) CELLS.forEach((q, i) => { C[i] = { a: Array.from({ length: N }, (_, n) => writhe(q.a, q.s, n)), b: writhe(q.b, q.s, 0) }; }); }
  const ready = () => C.length > 0;
  /** 감은 자리(점, 문 한가운데 아래가 0). 옆의 것은 문짝 끝에 걸려 함께 움직임 */
  const grab = (b, q) => q.s === "b" ? [Math.round((q.at - .5) * 2 * b.hw * Math.min(1, .35 + .65 * b.o / b.hw)), 0] : [(q.s === "l" ? -1 : 1) * Math.round(b.o), Math.round(b.top * (1 - q.at))];
  /** 지금 줄기의 크기 · 밝기 · 놓쳤나 · 떨림 */
  function pose(p, t) {
    if (p.cut != null) { const e = t - p.cut; if (e > HURT + OUT) return null; const q = cl((e - HURT) / OUT); return { s: 1 - .86 * q * q, k: 1 - .9 * q, open: true, sh: e < HURT ? Math.round(Math.sin(e * 120) * 2) : 0 }; }
    const e = t - p.on; if (e < 0) return null; const q = ss(e / IN), back = p.slip != null && t - p.slip < .5; return { s: .25 + .75 * q, k: .3 + .7 * q, open: q < .9 || back, sh: back ? Math.round(Math.sin((t - p.slip) * 40) * 1.4) : 0 };
  }
  function one(t, b, p, h) {
    const q = CELLS[p.i], o = pose(p, t); if (!o) return; const w = q.s === "b", src = o.open ? q.b : q.a, n = o.open ? 0 : Math.floor(t * (5 + 7 * (h.tight || 0)) + p.i * 3) % N, name = "tn-" + p.i + (o.open ? "b" : "a" + n); if (!b.has(name)) b.tex(name, o.open ? C[p.i].b : C[p.i].a[n]);
    const [gx, gz] = grab(b, q), W = src[2] + (w ? 6 : 0), H = src[3] + (w ? 0 : 6), ax = src[4] + (w ? 3 : 0), ay = src[5] + (w ? 0 : 3), cz = b.top * .5, S = (v, c) => Math.round(c + (v - c) * o.s), J = h.jam != null && !o.open ? Math.round(Math.sin(t * 70 + p.i * 2) * 1.2) : 0;
    const x0 = S(gx - ax, 0) + o.sh, x1 = S(gx - ax + W, 0) + o.sh, z0 = S(gz + ay - H, cz) + J, z1 = S(gz + ay, cz) + J, k = o.k * b.k, lim = Math.round(b.o);
    if (x1 <= x0) return;
    if (w) {          // 문턱 위는 문틈 안에서만 보이고, 문턱 아래(승강기 바닥)는 그대로
      const l = Math.max(x0, -lim), r = Math.min(x1, lim); if (r > l && z1 > 0) b.pic(name, l, Math.max(0, z0), r - l, z1 - Math.max(0, z0), k, 1, (l - x0) / (x1 - x0), (r - x0) / (x1 - x0), z0 < 0 ? z1 / (z1 - z0) : 1);
      if (z0 < 0 && !o.open) { const m = name + "f"; if (!b.has(m)) { const c0 = C[p.i].a[n], y = Math.min(c0.height - 1, Math.round(ay)), [c, g] = cv(c0.width, c0.height - y); g.drawImage(c0, 0, -y); b.tex(m, c); } b.pic(m, x0, z0, x1 - x0, -z0, k, 1); }
      return;
    }
    const l = q.s === "l" ? x0 : Math.max(x0, -lim), r = q.s === "l" ? Math.min(x1, lim) : x1; if (r > l) b.pic(name, l, z0, r - l, z1 - z0, k, 1, (l - x0) / (x1 - x0), (r - x0) / (x1 - x0));
  }
  /** 가장자리가 찢긴 까만 구멍. 테두리의 살은 희미하게만 보임 */
  function hole() {
    const W = 120, H = 240, [c, g] = cv(W, H), I = g.createImageData(W, H), d = I.data, fr = (v) => v - Math.floor(v), n1 = (a, s) => { const i = Math.floor(a), f = ss(a - i), r = (k) => fr(Math.sin((k + 640) % 40 * 91.7 + s) * 4375.5); return r(i) * (1 - f) + r(i + 1) * f; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + .5) / W * 2 - 1, v = (y + .5) / H * 2 - 1, a = (Math.atan2(v, u) / 6.2832 + .5) * 40, r = Math.hypot(u, v), e = .7 + .16 * n1(a * .5, 1) + .1 * n1(a * 2, 7), o = (y * W + x) * 4; if (r > e + .12) continue;
      const lip = r > e ? 1 - (r - e) / .12 : Math.max(0, 1 - (e - r) / .1), l = Math.floor(lip * (.4 + .6 * n1(a * 2, 23)) * (v < 0 ? .7 : 1.1) * 5) / 5; d[o] = 30 * l; d[o + 1] = 25 * l; d[o + 2] = 24 * l; d[o + 3] = r > e && fr(Math.sin(x * 12.99 + y * 78.23) * 4375.8) > lip ? 0 : 255;
    }
    g.putImageData(I, 0, 0); return c;
  }
  /** 문밖: 어두워진 복도와 가운데의 구멍(줄기가 모여 나오는 곳, 자리는 tent.py 의 HOLE 과 같음) */
  function back(t, b) {
    const h = st.hang; if (h.near) return; if (!b.has("tn-n")) { const [n, g] = cv(1, 1); g.fillRect(0, 0, 1, 1); b.tex("tn-n", n); b.tex("tn-h", hole()); }
    const e = h.t0 == null ? 0 : ss((t - h.t0) / .5); b.pic("tn-n", -b.hw, 0, b.hw * 2, b.top, 1, (.2 + .3 * (h.tight || 0)) * e);
    const s = e * (1 + .055 * Math.sin(t * (1.5 + 1.6 * (h.tight || 0)))), w = Math.round(58 * s), v = Math.round(118 * s), cz = Math.round(b.top * HOLE); b.pic("tn-h", -w, cz - v, w * 2, v * 2, 1, 1);          // 가운데 구멍: 느리게 숨 쉼(조여 올수록 빠르게)
  }
  function hands(t, b) { const h = st.hang; if (h.near || !ready()) return; for (const p of h.T.slice().sort((p, q) => (p.cut == null) - (q.cut == null))) one(t, b, p, h); }
  /** 못 막았을 때 석 장: 남은 줄기가 모두 화면 앞으로 밀려옴 → 암전 */
  function over(t, b) {
    const h = st.hang; if (!h.near) return; b.pic("tn-n", b.x0, b.z1 - b.h, b.w, b.h, 1, h.near > 3 ? 1 : .86); if (h.near > 3) return; const z = [0, 1.35, 1.9, 2.7][h.near];
    for (let i = 0; i < CELLS.length; i++) { const q = CELLS[i], n = "tn-" + i + "b", c = q.b; if (!b.has(n)) b.tex(n, C[i].b); const [gx, gz] = grab(b, q), w = q.s === "b" ? 1 : 0, W = c[2] + w * 6, H = c[3] + (1 - w) * 6, cz = b.top * .5; b.pic(n, (gx - c[4]) * z * .92 + (h.kx || 0) * (i % 2 ? 1 : -1), cz + (gz + c[5] - H - cz) * z * .92 + (h.kz || 0), W * z, H * z, 1); }
  }
  /** 지금 줄기에서 눌러야 할 곳(점): 감은 자리와 구멍 사이의 가장 굵은 데(p) */
  const body = (b, q) => { const [x, z] = grab(b, q); return [x + q.p[0] - q.a[4], z + q.a[5] - q.p[1]]; };
  /** 누른 자리(점)에 가장 가까운 줄기. 감은 자리 → 몸통 → 구멍 쪽에서 REACH 점(아이폰에서 45px쯤) 안이면 맞은 것 */
  function hit(x, z, b, t) {
    const seg = (ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, u = cl(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)); return Math.hypot(x - ax - vx * u, z - az - vz * u); };
    let best = null, d0 = REACH; for (const p of st.hang.T) { if (p.cut != null || t < p.on + IN * .5) continue; const q = CELLS[p.i], [ax, az] = grab(b, q), [mx, mz] = body(b, q), hx = mx * .5, hz = mz + (b.top * HOLE - mz) * .5, d = Math.min(seg(ax, az, mx, mz), seg(mx, mz, hx, hz)); if (d < d0) { d0 = d; best = p; } } return best;
  }
  /** 남은 줄기(또는 한 줄기 one)의 누를 곳을 화면 px 로. px 는 stage 의 px(점 x, 점 z) */
  const spots = (px, only) => { const h = st.hang; if (!h || h.kind !== "tentacle" || h.near) return []; const b = EV.stage.spot(0, 0)[2]; return (only ? [only] : h.T.filter((p) => p.cut == null)).map((p) => px(...body(b, CELLS[p.i]))); };
  const left = () => st.hang && st.hang.kind === "tentacle" ? st.hang.T.filter((p) => p.cut == null).length : 0;
  return { looks, ready, back, hands, over, hit, spots, left, get n() { return CELLS.length; }, x: (i) => { const s = CELLS[i].s; return s === "l" ? -.3 : s === "r" ? .3 : 0; } };
})();
