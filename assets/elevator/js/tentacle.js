/**
 * 심야 승강기 — 문으로 들어오려는 촉수(캐릭터팀 15). 콜린스 2026-12-31 「엘베에 들어오려는 촉수를 추가하자 … 터치해야 제거가 가능한거야. 다 제거하고 닫기 버튼 눌러야하고」
 * 층의 M:tentacle. 진행은 game.js 의 feelers, 값은 data.js 의 tense.tent
 * 복도 가운데의 어둠에서 다섯 줄기가 나와 문틀을 감아쥠 → 톡 누르면 손을 놓고 어둠으로 빨려 들어감 → 하나라도 남아 있으면 CLOSE 를 눌러도 문이 줄기에 걸려 떨다가 도로 열림
 * 그림 img/hang/tent.webp(scripts/elevator/tent.py 가 오림). CELLS 한 줄 = 한 줄기: s 감은 쪽(l · r · b 문턱) · at 문 안에서의 자리(0~1. 옆은 위에서, 문턱은 왼쪽에서) · a 감아쥔 그림 · b 놓친 그림 [x, y, w, h, 문틀 끝의 x, y]
 * 들어오고 빠지는 것은 문 가운데(어둠)를 향해 통째로 줄이는 것뿐(멀어지는 원근). 가만히 있을 때는 몸통만 한두 점 꿈틀거리고 끝은 붙어 있음
 * st.hang = { kind "tentacle", T: [{ i, on 나온 때, cut 떼인 때, slip 저절로 미끄러진 때 }], tight 0~1 조여 오는 정도, jam 문이 걸린 때, near }
 */
window.EV = window.EV || {};
EV.tentacle = (function () {
  /* CELLS 시작 */
  const CELLS = [{s: "l", at: 0.209, a: [0, 0, 118, 121, 31, 36], b: [120, 0, 81, 107, -6, 22]},
    {s: "r", at: 0.311, a: [0, 123, 138, 176, 101, 103], b: [140, 123, 114, 128, 101, 55]},
    {s: "l", at: 0.61, a: [0, 301, 124, 186, 36, 70], b: [126, 301, 100, 112, 12, 70]},
    {s: "r", at: 0.78, a: [0, 489, 113, 195, 82, 116], b: [115, 489, 76, 106, 82, 116]},
    {s: "b", at: 0.337, a: [0, 686, 91, 211, 41, 174], b: [93, 686, 83, 156, 32, 174]}];
  /* CELLS 끝 */
  const st = EV.stage.st, N = 8, IN = .13, HURT = .11, OUT = .24, REACH = 32, cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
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
  /** 문밖: 어두워진 복도와 가운데의 새까만 덩어리(줄기가 나오는 곳) */
  function back(t, b) {
    const h = st.hang; if (h.near) return; if (!b.has("tn-n")) { const [n, g] = cv(1, 1); g.fillRect(0, 0, 1, 1); b.tex("tn-n", n); const [c, q] = cv(64, 128), r = q.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, "#000"); r.addColorStop(.6, "rgb(0 0 0/.96)"); r.addColorStop(1, "rgb(0 0 0/0)"); q.scale(1, 2); q.fillStyle = r; q.fillRect(0, 0, 64, 64); b.tex("tn-m", c); }
    const e = h.t0 == null ? 0 : ss((t - h.t0) / .5); b.pic("tn-n", -b.hw, 0, b.hw * 2, b.top, 1, (.42 + .3 * (h.tight || 0)) * e); b.pic("tn-m", -b.hw, b.top * .08, b.hw * 2, b.top * .84, 1, e);
  }
  function hands(t, b) { const h = st.hang; if (h.near || !ready()) return; for (const p of h.T.slice().sort((p, q) => (p.cut == null) - (q.cut == null))) one(t, b, p, h); }
  /** 못 막았을 때 석 장: 남은 줄기가 모두 화면 앞으로 밀려옴 → 암전 */
  function over(t, b) {
    const h = st.hang; if (!h.near) return; b.pic("tn-n", b.x0, b.z1 - b.h, b.w, b.h, 1, h.near > 3 ? 1 : .86); if (h.near > 3) return; const z = [0, 1.35, 1.9, 2.7][h.near];
    for (let i = 0; i < CELLS.length; i++) { const q = CELLS[i], n = "tn-" + i + "b", c = q.b; if (!b.has(n)) b.tex(n, C[i].b); const [gx, gz] = grab(b, q), w = q.s === "b" ? 1 : 0, W = c[2] + w * 6, H = c[3] + (1 - w) * 6, cz = b.top * .5; b.pic(n, (gx - c[4]) * z * .8 + (h.kx || 0) * (i % 2 ? 1 : -1), cz + (gz + c[5] - H - cz) * z * .8 + (h.kz || 0), W * z, H * z, 1); }
  }
  /** 누른 자리(점)에 가장 가까운 줄기. 줄기에서 REACH 점(아이폰에서 45px쯤) 안이면 맞은 것 */
  function hit(x, z, b, t) {
    let best = null, d0 = REACH; for (const p of st.hang.T) { if (p.cut != null || t < p.on + IN * .5) continue; const q = CELLS[p.i], [ax, az] = grab(b, q), bx = ax * .3, bz = az + (b.top * .5 - az) * .55, vx = bx - ax, vz = bz - az, u = cl(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)), d = Math.hypot(x - ax - vx * u, z - az - vz * u); if (d < d0) { d0 = d; best = p; } } return best;
  }
  const left = () => st.hang && st.hang.kind === "tentacle" ? st.hang.T.filter((p) => p.cut == null).length : 0;
  return { looks, ready, back, hands, over, hit, left, get n() { return CELLS.length; }, x: (i) => { const s = CELLS[i].s; return s === "l" ? -.3 : s === "r" ? .3 : 0; } };
})();
