/**
 * 심야 승강기 — 위쪽 문틈에서 흘러내리는 젖은 머리카락(화면팀 13). 콜린스 「머리카락 덮이는 연출도 써보자. 머리카락 무섭잖아」 2026-12-31
 *  ride  내려가는 동안(jump "hair"): 머리카락이 미끄러지다 멎다 하며 내려와 문과 두 창을 덮음 → 머리카락이 갈라지며 감은 눈이 드러남 → 눈이 뜸 → 한 번에 위로 빨려 올라감
 *  full  젖은 머리 주민 앞에서 문을 못 닫음: 눈앞으로 쏟아져 문 앞을 다 덮고, 눈이 뜬 채 등이 나감
 * 눈이 뜨면 승강기가 멎고, 문 어디든 NEED 번 두드려야 물러감(콜린스 「눈 나왔을 때 터치를 다다다닥 해야 없어지는 걸로 하자. 안그러면 죽는걸로」). 글로 알리지 않음: 두드릴 때마다 머리카락이 움찔하며 한 뭉치씩 뜯겨 떨어지고 눈이 찡그림.
 *  엉뚱한 높이에서 눈이 하나씩 더 뜨고, 두드린 만큼 하나씩 감김(남은 눈 = 남은 횟수). 그동안 머리카락이 승강기 천장에서 안으로 기어 내려옴(남은 시간). 못 하면 안으로 쏟아져 다 덮고 온통 눈
 * 눈(콜린스 「머리카락 사이의 눈은 더 섬뜩하게 해줘. 기괴하게」)은 점으로 새로 그림: 바늘구멍 같은 눈동자, 넓은 흰자. 눈동자가 뚝뚝 끊겨 움직이다 이쪽에서 딱 멈춤. 얼굴 그림은 비틀지 않음
 * 그림을 아래위로 옮기기만 함. 늘이거나 비틀거나 투명도로 나타내지 않음. 문틀 안에만 그려 버튼 판은 덮지 않음
 * 그림(img/shroud): hair1~3 젖은 머리카락(위는 빽빽하고 아래는 갈라짐) · eye0 감은 눈 · eye1 뜬 눈(테두리는 머리카락 결대로 오려 둠). 하나라도 없으면 쓰지 않음(ok)
 * game.js: start("ride") → opened(t) 가 참이면 fight(t, 초) → 두드리면 tap(t, x, z) → result(t) "free" | "dead" → dead 면 end(t) 까지 기다린 뒤 짐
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
  const load = (n) => new Promise((yes) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => yes(null); i.src = `img/shroud/${n}.webp?v=3`; });
  /** 갈라지는 겹을 가닥 결을 따라 삐뚤빼뚤하게 둘로 가름. 붙어 있을 때는 이은 자리가 보이지 않음 */
  function halves(L, I, m) {
    const w = 640, h = 960; let s = 7 + Math.round(m * 999); const R0 = () => (s = s * 16807 % 2147483647) / 2147483647, P = []; for (let y = -20, d = 1; y < h + 240; d = -d) { P.push([m * w + d * (3 + R0() * 9), y]); y += 80 + R0() * 150; } L.m = m;
    for (const v of [0, 1]) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), X = v ? w : 0; g.beginPath(); g.moveTo(X, -20); g.lineTo(...P[0]); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], y = (a[1] + b[1]) / 2; g.bezierCurveTo(a[0], y, b[0], y, ...b); } g.lineTo(X, h + 240); g.closePath(); g.clip(); g.drawImage(I, 0, 0, w, h); T.put("sh:" + (L.id = L.n + Math.round(m * 1e4)) + v, c); }
  }
  /* ---------- 눈 ---------- 단위는 화면의 점. D 한 점을 그리는 화소. open 0 감음 ~ 1 다 뜸 */
  const D = 14, EW = 22, EH = 24, NEED = 7, mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w * D; c.height = h * D; const g = c.getContext("2d"); g.scale(D, D); f(g); return c; };
  function lid(g, w, o) { const h = 4.5 * o + .25; g.beginPath(); g.moveTo(-w, .7); g.bezierCurveTo(-w * .62, -h * 1.15, w * .45, -h * 1.3, w, -.5); g.bezierCurveTo(w * .55, h * .95, -w * .5, h * 1.05, -w, .7); g.closePath(); }
  /** skin 이면 머리카락 틈으로 드러난 살까지 */
  function eyeball(o, skin, n) {
    let s = 31 + n * 17; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
    return mk(EW, EH, (g) => { g.translate(EW / 2, EH / 2); g.lineCap = "round"; const w = skin ? 5.6 : 6.2;
      if (skin) { g.save(); g.beginPath(); const N = 14, e = []; for (let i = 0; i < N; i++) { const a = i / N * 6.283; e.push([Math.cos(a) * (6.6 + R() * 1.6), Math.sin(a) * (7.4 + R() * 3.4)]); } e.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.clip(); const q = g.createRadialGradient(0, 0, 1, 0, 0, 10); q.addColorStop(0, "#6d675c"); q.addColorStop(.55, "#3b3832"); q.addColorStop(1, "#060606"); g.fillStyle = q; g.fillRect(-11, -12, 22, 24); g.restore(); }
      const v = g.createRadialGradient(0, .3, 1, 0, .3, 8); v.addColorStop(0, "rgba(38,12,12,.95)"); v.addColorStop(.6, "rgba(58,20,18,.7)"); v.addColorStop(1, "rgba(20,10,10,0)"); g.save(); g.scale(1, .82); g.fillStyle = v; g.fillRect(-9, -9, 18, 18); g.restore();          // 짓무른 눈가
      if (o > 0) { g.save(); lid(g, w, o); const W = g.createRadialGradient(-.6, .2, .5, 0, 0, w * 1.15); W.addColorStop(0, "#dcd8c8"); W.addColorStop(.55, "#b9b3a1"); W.addColorStop(1, "#5e4740"); g.fillStyle = W; g.fill(); g.clip();
        for (let i = 0; i < 11; i++) { const a = R() < .5 ? -1 : 1; let x = a * w, y = (R() - .5) * 5; g.strokeStyle = `rgba(128,26,22,${.45 + R() * .4})`; g.lineWidth = .28 + R() * .25; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x -= a * (.7 + R() * .7); y += (R() - .5) * 1.5; g.lineTo(x, y); } g.stroke(); }          // 터진 핏줄
        g.fillStyle = "rgba(10,8,8,.55)"; g.fillRect(-9, -9, 18, 9 - 3.2 * o); g.restore(); }
      g.strokeStyle = o > 0 ? "#120708" : "#1a0d0c"; g.lineWidth = .95; lid(g, w, Math.max(o, .02)); g.stroke(); if (o > 0) { g.strokeStyle = "rgba(122,34,28,.8)"; g.lineWidth = .5; g.beginPath(); g.moveTo(-w + .5, 1); g.quadraticCurveTo(0, 4.5 * o + .6, w - .5, .1); g.stroke(); }
      if (skin) for (let i = 0; i < 6; i++) { const x = -9 + i * 3.4 + R() * 2; if (Math.abs(x) < 2.2 && o) continue; g.strokeStyle = "#060606"; g.lineWidth = .5 + R() * 1.1; g.beginPath(); g.moveTo(x, -12); g.bezierCurveTo(x + R() * 3 - 1.5, -4, x + R() * 3 - 1.5, 4, x + R() * 4 - 2, 12); g.stroke(); }          // 앞을 지나는 머리카락
    });
  }
  const OPEN = [0, .4, .75, 1], LOOK = [[2.6, -1.6], [-3, .6], [3, 1.2], [-1.6, -1.8], [2.2, .2], [-2.8, -.6]];
  /* 더 뜨는 눈: 문 가운데에서 [너비 비율, 높이 m, 크기] */
  const MORE = [[-.27, 1.93, .95], [.24, 1.21, 1.05], [-.17, .96, .85], [.31, 2.05, .8], [-.36, 1.36, .75], [.1, .58, .9]], WALL = [[-.42, 2.28, 1.1], [.36, 1.72, 1.2], [.78, 1.98, 1.05], [.62, 1.02, 1.25], [.84, .4, 1], [-.08, .2, 1.15], [.52, 2.42, .9], [-.44, .62, 1.2], [.2, 2.42, 1], [.9, 1.42, .85]];
  function eyes() {
    for (const [i, o] of OPEN.entries()) { T.put("sh:m" + i, eyeball(o, false, 0)); for (const n of [0, 1, 2]) T.put("sh:e" + n + i, eyeball(o, true, n + 1)); }
    T.put("sh:pupil", mk(6, 6, (g) => { g.translate(3, 3); const q = g.createRadialGradient(0, 0, .5, 0, 0, 2.3); q.addColorStop(0, "#4a463e"); q.addColorStop(.55, "#8d8877"); q.addColorStop(.85, "#5d584b"); q.addColorStop(1, "rgba(60,56,48,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 2.3, 0, 7); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.arc(0, 0, .72, 0, 7); g.fill(); }));
  }
  /** e 뜬 뒤의 초, stare 이쪽을 보고 멈추는 때, sq 찡그림 · shut 감기기 시작한 뒤의 초 */
  function eyeAt(b, key, x, z, k, e, stare, sq, shut, seed, L) {
    let o = e < 0 ? 0 : e < .05 ? 1 : e < .1 ? 2 : 3; if (sq) o = Math.min(o, 1); if (shut != null) o = shut < .05 ? 2 : shut < .1 ? 1 : 0;
    const X = Math.round(x / b.px) * b.px, Z = Math.round(z / b.px) * b.px, w = EW * k * b.px / 2, h = EH * k * b.px / 2; b.pic("sh:" + key + o, X - w, Z - h, X + w, Z + h, 0, 1, L); if (o < 2) return;
    const n = Math.floor((e - .16) / .13), q = e < .16 ? LOOK[seed % 6] : e < stare ? LOOK[(n * 5 + seed) % 6] : [0, 0], px = X + Math.round(q[0] * k) * b.px, pz = Z - Math.round(q[1] * k * .8) * b.px, r = 3 * k * b.px; b.pic("sh:pupil", px - r, pz - r, px + r, pz + r, 0, 1, L);
  }
  /** 뜯겨 떨어지는 머리카락 뭉치 */
  function tufts() { for (let n = 0; n < 5; n++) T.put("sh:tuft" + n, mk(16, 48, (g) => { let s = 77 + n * 31; const R = () => (s = s * 16807 % 2147483647) / 2147483647, b = (R() - .5) * 10; g.lineCap = "round"; for (let i = 0; i < 17; i++) { const x = 8 + (R() - .5) * 5, y = 1 + R() * 6, l = 28 + R() * 18, m = 8 + b + (R() - .5) * 5, v = i < 9 ? 10 : 45 + R() * 75 | 0; g.strokeStyle = `rgb(${v},${v},${v * .94 | 0})`; g.lineWidth = i < 9 ? 1.5 : .8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + b * .2, y + l * .3, m, y + l * .6, 8 + b * .3 + (R() - .5) * 7, Math.min(47, y + l)); g.stroke(); } })); }
  async function looks() { const a = await Promise.all(KEYS.map(load)); if (a.some((i) => !i)) return; KEYS.forEach((k, i) => T.put("sh:" + k, a[i])); for (const c of [RIDE, FULL]) c.lay.forEach((L) => { if (L.sp) halves(L, a[KEYS.indexOf(L.n)], (c.eye.x - L.x) / L.w + .5); }); eyes(); tufts(); ok = true; }
  /** kind "ride" | "full", t0 시작한 때(게임 시계) */
  const start = (kind, t0) => { const c = kind === "full" ? FULL : RIDE; st.shroud = { c, t0: t0 + c.at, tug: [], shut: [], n: 0, mash: kind === "ride" }; }, stop = () => { st.shroud = null; };
  const HOLD = .3, POUR = { len: .36, eyes: .42, stare: .95, end: 1.45 };          // HOLD 눈이 뜬 뒤 때를 멈추는 자리 · POUR 못 했을 때 [다 쏟아지는 초, 눈이 뜨기 시작, 모두 이쪽을 봄, 캄캄해짐]
  const opened = (t) => { const s = st.shroud; return !!s && s.mash && t - s.t0 >= s.c.open; }, fight = (t, sec, need) => { const s = st.shroud; if (s) { s.f0 = t; s.sec = sec; s.need = need || NEED; } }, result = (t) => { const s = st.shroud; if (!s || s.f0 == null) return ""; if (s.free != null) return "free"; if (t >= s.f0 + s.sec) { s.dead = s.dead == null ? t : s.dead; return "dead"; } return ""; }, end = (t) => { const s = st.shroud; return !s || s.dead == null || t >= s.dead + POUR.end; };
  /** 두드림. x · z 는 문 가운데 바닥이 0 인 m. 눈이 뜨기 전에도 움찔은 하지만 세지 않음. 돌려주는 것은 지금까지 센 횟수(안 셌으면 0) */
  function tap(t, x, z) {
    const s = st.shroud; if (!s || !s.mash || s.free != null || s.dead != null || t - s.t0 < 1.6) return -1; s.tug.push({ t, x, z, n: s.tug.length }); if (s.f0 == null) return 0; s.n++;
    const W = 2 * T.HW, left = MORE.map((m, i) => i).filter((i) => !s.shut.some((q) => q.i === i)), up = left.filter((i) => t >= at(s, i)), c = (up.length ? up : left).sort((a, b) => Math.hypot(MORE[a][0] * W - x, MORE[a][1] - z) - Math.hypot(MORE[b][0] * W - x, MORE[b][1] - z))[0]; if (c != null) s.shut.push({ i: c, t });          // 가까운 눈부터 감김
    if (s.n >= (s.need || NEED)) s.free = t; return s.n;
  }
  const at = (s, i) => (s.mash ? s.f0 == null ? 1e9 : s.f0 + .5 + i * .17 : s.t0 + s.c.open + .12 + i * .06);          // 더 뜨는 눈이 뜨는 때
  /** 지금의 때: 눈이 뜬 뒤에는 떼어 낼 때까지 멈춰 있음 */
  const now = (s, t) => { const u = t - s.t0; return !s.mash || u < s.c.open + HOLD ? u : s.free != null ? s.c.up + t - s.free : s.c.open + HOLD; };
  /** stage.js 가 문과 문틀 사이에서 부름. b.pic(그림, x0, z0, x1, z1, u0, u1, 밝기), hw 문 반 너비 · top 문 위 끝. 놓인 자리를 화소에 맞춰 떨리지 않게 하고, 머리카락은 그림 위 끝이 문 위로 드러나기 바로 전까지 내려옴 */
  function draw(t, b) {
    const s = st.shroud; if (!s || !ok) return; const c = s.c, u = now(s, t); if (u < 0) return; if (u > c.up + c.pull) { if (s.tug.some((q) => t - q.t < .7)) tufty(s, t, b); else st.shroud = null; return; }
    const W = b.hw * 2, up = u > c.up ? Math.pow((u - c.up) / c.pull, 2) : 0, last = s.tug[s.tug.length - 1], e = last ? t - last.t : 9, jerk = st.calm ? 0 : .075 * Math.exp(-e * 13) * Math.cos(e * 30), back = .034 * (s.n - Math.exp(-e * 16)) * (s.n ? 1 : 0), side = last ? Math.round((last.x > 0 ? 1 : -1) * .05 * Math.exp(-e * 11) / b.px) * b.px : 0;          // 두드리면 그 자리가 홱 당겨지고, 그만큼 조금씩 물러감
    const px = (z) => Math.round(z / b.px) * b.px, y = (bottom, q) => px(b.top + (bottom - b.top) * q + (b.top - bottom + .05) * up + jerk + back), gap = c.part[2] * ss((u - c.part[0]) / c.part[1]) * W, sq = last && e < .11;
    const E = () => { if (u < c.part[0]) return; const q = c.eye, h = q.w * W * R, z = y(q.z - h * (1 - EYE), 1); if (z >= b.top) return; const X = px(q.x * W), o = s.mash && s.f0 != null ? t - s.f0 : u - c.open; b.pic("sh:eye0", X - q.w * W / 2, z, X + q.w * W / 2, z + h, 0, 1, q.k); if (o >= 0) eyeAt(b, "m", X, z + h * (1 - EYE) + b.px * .5, 1, o, s.mash ? .95 : .4, sq, s.free != null ? t - s.free : null, 0, q.k * .82); };
    let seen = false; for (const L of c.lay) {
      if (L.sp && !seen) { seen = true; E(); }                          // 눈은 갈라지는 머리카락(sp) 바로 뒤
      const q = along(L.go, u), w = L.w * W, h = w * R, near = last ? Math.max(0, 1 - Math.abs(last.x - L.x * W) / W) : 0, z = y(b.top - h + .03, q) + px(jerk * near), x = px(L.x * W) - w / 2 + (L.sp ? side : 0); if (!q || z >= b.top) continue; if (!L.sp || !gap) { b.pic("sh:" + L.n, x, z, x + w, z + h, 0, 1, L.k); continue; }
      const g = px(gap); [0, 1].forEach((v) => { const d = v ? g : -g; b.pic("sh:" + L.id + v, x + d, z, x + w + d, z + h, 0, 1, L.k); });          // 가운데에서 양옆으로 갈라짐
    }
    const lift = y(0, 1) - px(0); MORE.forEach(([x, z, k], i) => { const a = at(s, i), c0 = s.shut.find((q) => q.i === i); if (t < a && !(c0 && c0.t > a)) return; const d = c0 ? t - Math.max(c0.t, a) : null; if (c0 && c0.t < a || d > .22) return; eyeAt(b, "e" + i % 3, x * W, z + lift, k, t - a, s.mash ? s.f0 + 1.75 - a : c.open + s.t0 + .62 - a, sq, d, i + 1, c.eye.k * .8); });
    tufty(s, t, b);
  }
  function tufty(s, t, b) { for (const q of s.tug) for (const v of [0, 1, 2]) { const e = t - q.t - v * .035; if (e < 0 || e > .7) continue; const n = q.n * 3 + v, x = Math.round((q.x + (n % 3 - 1) * .09 + (n % 2 ? 1 : -1) * e * .22) / b.px) * b.px, z = Math.round((q.z + .12 + .5 * e - 5.2 * e * e) / b.px) * b.px, h = 40 * b.px * (v ? .8 : 1.1), w = h / 3; b.pic("sh:tuft" + n % 5, x - w / 2, z - h / 2, x + w / 2, z + h / 2, 0, 1, v ? .8 : 1.1); } }
  /** 승강기 안으로 넘어온 머리카락. 문틀 밖까지 다 덮음. b.x0 · x1 · z0 · z1 화면 끝(m) */
  function inside(t, b) {
    const s = st.shroud; if (!s || !ok || s.f0 == null) return; const W = b.x1 - b.x0, H = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, px = (z) => Math.round(z / b.px) * b.px, last = s.tug[s.tug.length - 1], e = last ? t - last.t : 9;
    const p = Math.min(1, (t - s.f0) / s.sec), creep = Math.max(0, p * .46 - .02 - .02 * s.n - .03 * Math.exp(-e * 10)), d = s.dead == null ? 0 : (t - s.dead) / POUR.len, off = s.free == null ? 0 : Math.pow((t - s.free) / .16, 2); if (off > 1) return;
    if (d > 0) { const z = b.z1 - H * Math.min(1, Math.pow(Math.max(0, d - .34), 1.6) * 1.6); if (z < b.z1) b.pic("jblack", b.x0, px(z), b.x1, b.z1, 0, 1, 1); }
    [["hair3", 1.5, .1, .5, 0], ["hair2", 1.7, -.14, .75, .06], ["hair1", 1.6, .05, 1, .12]].forEach(([n, w, x, k, w8], i) => { const f = d ? Math.min(1, Math.pow(Math.max(0, d - w8), 1.6) * 1.3) : 0, q = Math.max(0, creep * [1.1, .8, .95][i] * (1 - off)), h = H * [1.42, 1.5, 1.46][i], z = px(b.z1 - H * q - (h - H * q - .02) * f), X = px(cx + x * W); if (q || f) b.pic("sh:" + n, X - w * W / 2, z, X + w * W / 2, z + h, 0, 1, k * .9); });
    if (s.dead == null || t < s.dead + POUR.eyes) return; if (t >= s.dead + POUR.end) return b.pic("jblack", b.x0, b.z0, b.x1, b.z1, 0, 1, 1); const D0 = 2 * T.HW; MORE.concat(WALL).forEach(([x, z, k], i) => { const a = s.dead + POUR.eyes + (i * 7 % 16) * .022; if (t >= a) eyeAt(b, "e" + i % 3, x * D0, z, k * 1.15, t - a, s.dead + POUR.stare - a, false, null, i, 1.25); });
  }
  return { looks, start, stop, opened, fight, tap, result, end, draw, inside, NEED, RIDE, FULL, get ok() { return ok; } };
})();
