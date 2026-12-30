/**
 * 심야 승강기 — 내려가는 동안의 창문(화면팀 3 견본, 프로젝트 폴더 elevator/window/). 콜린스 「창문 셋 다 넣자」 2026-12-31
 * pass 지나가는 층마다 같은 사람이 더 가까이 · press 캄캄한 유리에 얼굴이 붙고 손자국만 남음 · mirror 잘못 태운 괴물의 비친 얼굴이 바뀜
 * 그림은 임시(눌린 얼굴 · 손바닥 · 탈은 새 그림이 오면 looks() 에서 바꿈)
 */
window.EV = window.EV || {};
EV.fx = (function () {
  const T = EV.stage, st = T.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; };
  const DIM = [.62, .95, 0, 0, 0, 2.6], ON = [.62, .95, .8, .9, .7, 1.1], BACK = [0, .25, 1.3, 1.9, 1.9, 1.2], mul = (a, k) => a.map((v) => v * k);
  /* 서서히 빨라짐 → 일정 → 느려짐, 끝에서 조금 지나쳤다가 맞춤 */
  const RIDE = {
    q(t, m) { const D = m.d, a = .8, b = 1.05, V = m.n / (D - a / 2 - b / 2); let x; if (t <= 0) x = 0; else if (t < a) x = V * t * t / 2 / a; else if (t < D - b) x = V * (t - a / 2); else if (t < D) { const r = D - t; x = m.n - V * r * r / 2 / b; } else x = m.n; const e = t - D + .12; if (e > 0) x += .012 * Math.sin(Math.min(1, e / .55) * Math.PI); return x; },
    v(t, m) { return cur && cur.kind ? 0 : ss(t / .7) * ss((m.d - t) / .9); },
  };
  let cur = null;
  /** from 층에서 k 층 내려간 곳의 번호. 4층은 없는 층이라 5 다음이 3 */
  const label = (from, k) => (from > 4 && from - k <= 4 ? from - k - 1 : from - k), count = (from, to) => from - to - (from > 4 && to < 4 ? 1 : 0);

  const img = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=2`; });
  async function looks() {
    const names = [...Object.keys(EV.EASY.people), "park-x", "granny-b"], im = {}; await Promise.all(names.map(async (n) => { im[n] = await img(n); }));
    T.put("beam", mk(4, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, "rgb(214 226 196/0)"); q.addColorStop(.4, "rgb(214 226 196/.17)"); q.addColorStop(.6, "rgb(214 226 196/.17)"); q.addColorStop(1, "rgb(214 226 196/0)"); g.fillStyle = q; g.fillRect(0, 0, 4, 64); }));
    T.put("face", mk(176, 208, (g) => {
      g.drawImage(im["park-x"], 52, 0, 88, 104, 0, 0, 176, 208); g.globalCompositeOperation = "source-atop"; let q = g.createRadialGradient(88, 110, 10, 88, 112, 66); q.addColorStop(0, "rgb(214 220 196/.62)"); q.addColorStop(.45, "rgb(190 196 172/.36)"); q.addColorStop(1, "rgb(0 0 0/0)"); g.fillStyle = q; g.fillRect(0, 0, 176, 208);
      for (const x of [66, 110]) { q = g.createRadialGradient(x, 90, 2, x, 90, 17); q.addColorStop(0, "rgb(30 22 18/.62)"); q.addColorStop(1, "rgb(30 22 18/0)"); g.fillStyle = q; g.fillRect(x - 20, 70, 40, 40); }
      g.globalCompositeOperation = "destination-in"; q = g.createLinearGradient(0, 150, 0, 206); q.addColorStop(0, "#000"); q.addColorStop(1, "rgb(0 0 0/0)"); g.fillStyle = q; g.fillRect(0, 0, 176, 208);
    }));
    const hand = (g, c) => { g.fillStyle = g.strokeStyle = c; g.lineCap = "round"; g.beginPath(); g.ellipse(40, 78, 19, 22, 0, 0, 7); g.fill(); for (const [x0, y0, x1, y1, w] of [[27, 64, 17, 30, 9], [36, 58, 32, 16, 10], [46, 58, 48, 15, 10], [55, 64, 64, 27, 9], [24, 84, 5, 66, 10]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
    T.put("palm", mk(80, 110, (g) => { hand(g, "#8b8570"); g.globalCompositeOperation = "source-atop"; for (const [x, y, r] of [[40, 80, 17], [17, 30, 6], [32, 16, 6], [48, 15, 6], [64, 27, 6], [6, 67, 6]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "#d5d3bb"); q.addColorStop(1, "rgb(213 211 187/0)"); g.fillStyle = q; g.fillRect(0, 0, 80, 110); } }));
    /* 유리를 두드리는 팔: 소매 색은 그 주민의 그림에서 잰 것 */
    for (const n of Object.keys(EV.EASY.people)) { const I = im[n], q = mk(1, 1, (g) => g.drawImage(I, I.width * EV.RIG[n].c - I.height * .09, I.height * .3, I.height * .05, I.height * .1, 0, 0, 1, 1)).getContext("2d").getImageData(0, 0, 1, 1).data, C = (k) => `rgb(${q[0] * k | 0} ${q[1] * k | 0} ${q[2] * k | 0})`;
      T.put("arm:" + n, mk(80, 260, (g) => { g.fillStyle = C(.75); g.beginPath(); g.moveTo(22, 112); g.lineTo(58, 112); g.lineTo(74, 260); g.lineTo(2, 260); g.fill(); g.fillStyle = C(1.05); g.beginPath(); g.moveTo(30, 112); g.lineTo(48, 112); g.lineTo(56, 260); g.lineTo(26, 260); g.fill(); g.fillStyle = C(.5); g.fillRect(21, 110, 38, 5); g.fillStyle = "#96735a"; g.fillRect(28, 90, 24, 21); hand(g, "#a88268"); g.globalCompositeOperation = "source-atop"; for (const [x, y, r] of [[40, 80, 16], [17, 30, 6], [32, 16, 6], [48, 15, 6], [64, 27, 6], [6, 67, 6]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "#e6cdb4"); q.addColorStop(1, "rgb(230 205 180/0)"); g.fillStyle = q; g.fillRect(0, 0, 80, 106); } })); }
    for (const n in ITEM) T.put("it:" + n, draw(n));
    T.put("print", mk(80, 110, (g) => { hand(g, "rgb(196 208 200/.55)"); g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 420; i++) { g.fillStyle = "rgb(0 0 0/.5)"; g.fillRect(Math.random() * 80 | 0, Math.random() * 110 | 0, 3, 2); } }));
    /* 손바닥이 닿았다가 미끄러져 내려간 자국 */
    T.put("smear", mk(80, 236, (g) => { hand(g, "rgb(204 214 206/.62)"); for (const [x, y, w, l] of [[17, 32, 7, 120], [32, 20, 8, 165], [48, 20, 8, 175], [64, 30, 7, 130], [40, 84, 30, 120]]) { const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, "rgb(204 214 206/.42)"); q.addColorStop(1, "rgb(204 214 206/0)"); g.fillStyle = q; g.fillRect(x - w / 2, y, w, l); } let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 520; i++) { g.fillStyle = "rgb(0 0 0/.45)"; g.fillRect(rnd() * 80 | 0, rnd() * 236 | 0, 3, 2 + rnd() * 5); } }));
    T.put("fog", mk(96, 96, (g) => { const q = g.createRadialGradient(48, 48, 4, 48, 48, 46); q.addColorStop(0, "rgb(190 204 198/.6)"); q.addColorStop(.55, "rgb(190 204 198/.3)"); q.addColorStop(1, "rgb(190 204 198/0)"); g.fillStyle = q; g.fillRect(0, 0, 96, 96); }));
    /* 유리에 비친 윗몸. "!" 가 붙은 것은 눈 · 입 자리가 꺼진 얼굴(따로 바뀐 그림이 없는 괴물용) */
    const half = (I, bad, r) => mk(I.width, 330, (g) => {
      g.drawImage(I, 0, 0); const cx = I.width * r.c; if (bad) { g.globalCompositeOperation = "source-atop"; for (const [x, y, rx, ry] of [[cx - 14, 57, 9, 10], [cx + 14, 57, 9, 10], [cx, 84, 11, 14]]) { g.fillStyle = "rgb(6 5 5/.93)"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); } }
      g.globalCompositeOperation = "destination-in"; const q = g.createLinearGradient(0, 170, 0, 330); q.addColorStop(0, "#000"); q.addColorStop(1, "rgb(0 0 0/0)"); g.fillStyle = q; g.fillRect(0, 0, I.width, 330);
    });
    for (const n of names) T.put("r:" + n, half(im[n], false, EV.RIG[n] || EV.RIG.park)); for (const n of Object.keys(EV.EASY.people)) T.put("r:" + n + "!", half(im[n], true, EV.RIG[n]));
  }

  /** 내려가기 시작. o: {t, d, n, from, kind, dim, shoes, mon:{who, rig}, pal} */
  function start(o) { cur = o; st.move = { t: o.t, d: o.d, n: o.n, shoes: o.shoes, trail: o.trail, from: o.from, mark: o.kind ? -1 : o.mark, wall: o.kind && o.kind !== "pass" ? .4 : .92 }; st.fx = RIDE; st.jy = 0; st.glass = null; }
  function stop() { cur = null; st.move = st.fx = st.pass = st.glass = null; }
  /** 도착: 움직임만 끝내고 손자국은 문이 열릴 때까지 옅어지며 남음 */
  /* ---------- 문을 닫은 직후의 창(기획: plan/연구반영.md 15번). 시민은 두드리고 괴물은 두드리지 않음 ---------- */
  /* 두고 온 주민(콜린스 「죄책감이 느껴지게」, 화면팀 5). 세게 두드림 → 점점 느리고 약하게 → 손을 댄 채 멈춤 → 손이 미끄러져 내려가며 자국 → 가만히 이쪽을 봄 */
  const PLEAD = [                                                          // 첫 번째 · 두 번째부터. hit [때, 세기], still 손을 댄 채 멈춤, slide 손이 내려가기 시작, end 승강기가 내려감(모두 초)
    { hit: [[0, 1], [.14, 1], [.28, 1], [.4, 1], [.53, 1], [.65, 1], [1.05, .9], [1.18, .9], [1.32, .85], [1.46, .8], [1.57, .75], [2.15, .5], [2.75, .3]], still: 2.85, slide: 3.3, end: 5.2 },
    { hit: [[0, 1], [.14, 1], [.28, 1], [.4, .9], [.53, .85], [.65, .8], [1.15, .45]], still: 1.25, slide: 1.55, end: 2.9 },
  ];
  /** u 두드리기 시작한 뒤의 초 · T 위의 한 줄 · i 몇 번째로 두고 온 주민인지(자국 자리) */
  function plead(f, u, T, i) {
    const T0 = EV.stage;
    const H = T.hit.filter((h) => h[0] <= u), k = H.length, last = H[k - 1] || [0, 0], d = u - last[0], rest = u >= T.still, down = ss((u - T.slide) / 1.05), hit = rest ? .55 : Math.exp(-d * (last[1] < .6 ? 7 : 16)) * last[1], side = k % 2, z = f.h * .74, look = ss((u - T.slide - .35) / .8);
    f.y = .13 - .05 * (rest ? .7 : hit); f.tilt = Math.sin(u * 5.3) * .05 * (1 - ss((u - T.still + .8) / .8)) + .075 * look; f.breath = .012 * Math.sin(u * (rest ? 4 : 9)); f.lean = 0; f.noArm = down < .6; st.cold = ss((u - T.still + .9) / 1.6);
    const at = (s) => ({ x: f.x + (s ? .125 : -.125), z: z - .46 + (s ? .05 : 0) });
    st.glass = [0, 1].map((s) => { const me = rest ? .55 : side === s ? hit : 0, back = rest || side === s ? 0 : Math.min(1, d * 5) * .045 * (k < T.hit.length ? 1 : .3), p = at(s); return { n: "arm:" + f.rig, x: p.x, z: p.z + back - .02 * me - .5 * down * (s ? 1 : .92), w: .17, h: .56, k: .72 + .25 * me - .3 * down, a: ss(u / .12 + 1) * (1 - ss((down - .55) / .4)) }; });
    st.glass.push({ n: "fog", x: f.x + .01, z: f.h * .87 - .13 - .03, w: .24, h: .2, k: 1, a: .75 * ss((u - T.still + 1) / 1) * (.8 + .2 * Math.sin(u * 4)) });
    /* 유리에 남는 것: 자국은 한 판 내내 쌓임 */
    if (down > 0 && EV.marks) { if (f.marked !== i) { f.marked = i; const F = Math.min(1, T0.KX * .72), sd = f.x < 0 ? "L" : "R", put = (n, x, z, o) => { const w = 1.4 + (z - 1.4) * F, X = (x - ((f.x < 0 ? -1 : 1) * .3315 - .179)) / .358; EV.marks.add(n, Object.assign({ side: sd, x: X, y: ((1 - w / T0.TOP) - .082) / .618, who: "man" }, o)); }; [0, 1].forEach((s) => put("hand", at(s).x, at(s).z + .392, { slide: .3, slow: 1.05, flip: !!s })); put("breath", f.x, f.h * .87 - .06, {}); } }          // 흔적은 화면팀 6 의 EV.marks 가 있으면 그쪽에 맡김
    else if (down > 0) { let m = st.marks.find((q) => q.i === i); if (!m) st.marks.push(m = { i, born: 0, list: [0, 1].map((s) => { const p = at(s); return { x: p.x, z: p.z + .56 - .237 - .26, w: .17, h: .5, s }; }), fog: { x: f.x + .01, z: f.h * .87 - .16 } }); m.grow = down; }
  }
  /** 자국을 그릴 목록. 막 생겼을 때는 또렷하고 두 층쯤 지나면 옅게 남음. 문짝을 따라 움직임 */
  const marks = (t) => st.marks.flatMap((m) => { m.born = m.born || t; const e = t - m.born, a = .28 + .52 * Math.exp(-Math.max(0, e - 3) / 5); return m.list.map((p) => ({ n: "smear", x: p.x, z: p.z + p.h * (1 - m.grow), w: p.w, h: p.h * m.grow, v: m.grow, k: 1, a })).concat({ n: "fog", x: m.fog.x, z: m.fog.z, w: .24, h: .2, k: 1, a: e > 2 ? .6 * Math.max(0, 1 - (e - 2) / 6) : 0 }); });
  function arrive() { st.move = st.fx = st.pass = null; if (cur && cur.kind !== "press") { st.glass = null; cur = null; } }
  function tick(clock, sign) {
    if (!cur) return; const o = cur, u = clock - o.t, q = RIDE.q(u, { d: o.d, n: o.n }), end = o.dim ? DIM : ON, near = o.kind && o.kind !== "pass" ? ss((u - o.d + 1.1) / .45) : ss((q - o.n + .6) / .35);
    if (st.move) {
      const kick = (e, A, w, k) => (e > 0 ? A * Math.exp(-e * k) * Math.sin(e * w) : 0); st.jy = kick(u, .02, 9, 3.5) - kick(u - o.d + .1, .034, 13, 4);      // 출발 · 도착 때만 무게가 실림
      sign(label(o.from, Math.round(Math.max(0, Math.min(o.n, q)))));
      const P = {}; if (o.kind === "pass") { const y = [8.5, 3.6, .25], x = [-.95, -.8, -.37], i = o.hop; for (let j = 1; j < o.n; j++) { P[j] = { light: BACK, figs: [{ who: "guard", rig: "guard", h: 1.74, x: x[i], y: y[i], step: 0, glow: y[i] < 2 ? .13 : .03 }] }; } }
      else if (o.kind) { P[0] = { light: mul(ON, 1 - ss(u / .7)) }; for (let j = 1; j < o.n; j++) P[j] = { light: mul(ON, 0) }; }
      P[o.n] = { light: o.kind && o.kind !== "pass" ? mul(end, near) : end }; st.pass = P; if (o.jump) EV.jump.tick(o, u, q);
    }
    if (o.kind === "press") {
      const a = ss((u - .8) / 1.1), c = ss((u - 1.9) / .35), k = .72 + .28 * ss((u - .8) / 1.2), gone = near > .25; if (gone && !o.g) o.g = clock;
      const left = o.g ? Math.max(0, 1 - (clock - o.g) / 2.6) : 0, w = .8 * k, h = .945 * k; if (o.g && !left) { st.glass = null; cur = st.move ? Object.assign(o, { kind: "" }) : null; return; }
      st.glass = [{ n: "face", x: .335, z: 1.5 - h * .55, w, h, k: .2 + .62 * c, a: gone ? 0 : a }, { n: "fog", x: .335, z: .92, w: .62, h: .46, k: 1, a: c * (gone ? left : 1) * .7 }, { n: gone ? "print" : "palm", x: .25, z: .42, w: .38, h: .52, k: gone ? 1 : .75, a: gone ? left : ss((u - 2.3) / .25) }];
    }
    if (o.kind === "mirror" && o.maw) EV.maw.tick(o, u, near); else if (o.kind === "mirror") {
      const mid = o.d * .5, b = ss((u - .6) / .4) * (1 - near), n = b * ss((mid - u) / .25), x = b * ss((u - mid - .3) / .15), s = 1 + .16 * ss((u - mid) / .9), after = o.mon.who !== o.mon.rig ? o.mon.who : o.mon.rig + "!";
      const R = (N, X, s, a) => ({ n: "r:" + N, x: X, z: 1.3 - .62 * s + (s - 1) * .1, w: .4032 * s, h: .68 * s, k: .95, a });
      st.glass = [R(o.mon.rig, -.335, 1.75, n * .72), R(after, -.335, 1.75 * s, x * .85)]; if (o.pal) st.glass.unshift(R(o.pal, .335, 1.45, Math.max(n, x) * .6));
    }
  }
  /* ---------- 문턱에 남는 작은 물건(누를 수 없음). 글자 하나가 점 하나 ---------- */
  const PAL = { k: "#0c0e0d", b: "#7a5230", B: "#a5713f", w: "#d9d3bf", W: "#f3eedb", g: "#8f948c", o: "#c96a1e", O: "#ee9a3c", G: "#54713a", r: "#a8392f", p: "#cf8f95", y: "#ffe39a", d: "#2b302f", D: "#4a524f", c: "#9ab7bd" };
  const ITEM = {
    bear: "...gg....|..g..g...|...gg....|.kk.kkk..|kBBkkBBk.|kBBBBBBk.|kBkBBkBk.|kBBwwBBk.|.kBwkBk..|.kbBBbk..|.kbkkbk..",
    candle: "..............|.kkkkkkkkkkkk.|kpWpcWcpWpcWck|kpWpcWcpWpcWck|kwwwwwwwwwwwwk|kwrrwrwrrwrwwk|kwwwwwwwwwwwwk|kgggggggggggk.|.kkkkkkkkkkk..",
    tangerine: ".....G....|...kGGk...|.kkOOOOkk.|kOOyOOOOok|kOyOOOOook|kOOOOOOook|kOOOOOoook|.koooooook|..kkkkkkk.",
    receipt: "..kkkkkkkk..|.kWWWWWWWk..|.kWgggggWk..|.kWWWWWWWk..|..kwwwwwwk..|..kWggggWWk.|..kWWWWWWWk.|..kWgggWrWk.|..kWWWWWWWk.|..kWkWkWkWk.|...k.k.k.k..",
    ball: "...kkkk...|.kkrrrrkk.|.krrppprrk|krrrpwprrk|krrrrpprrk|kwwrrrrwwk|krwwwwwwrk|.krrrrrrk.|.kkrrrrkk.|...kkkk...",
    torch: "...........kk.|kkkkkkkkkkkgk.|kgDgDgDDDkggyk|kDDDDDDrDDDgyy|kDdDdDdDDkDgyk|kddddddddkdDk.|kkkkkkkkkkkkk.",
  };
  /** 점 크기를 그대로 두고 두 배로 키움(scale2x) */
  const twice = (R) => { const at = (x, y) => (R[y] && R[y][x]) || ".", o = []; R.forEach((r, y) => { let a = "", b = ""; [...r].forEach((p, x) => { const A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1); a += (C === A && C !== D && A !== B ? A : p) + (A === B && A !== C && B !== D ? B : p); b += (D === C && D !== B && C !== A ? C : p) + (B === D && B !== A && D !== C ? D : p); }); o.push(a, b); }); return o; };
  const SIZE = {}; for (const n in ITEM) { ITEM[n] = twice(ITEM[n].split("|").map((r) => r.padEnd(14, "."))).map((r) => r.slice(0, 2 * Math.max(...ITEM[n].split("|").map((q) => q.length)))).join("|"); const R = ITEM[n].split("|"); SIZE[n] = [Math.max(...R.map((r) => r.length)), R.length]; }
  /** 물건 그림 한 장(캔버스). z 점 하나의 크기 */
  const draw = (n, z = 4) => { const [w, h] = SIZE[n]; return mk(w * z, h * z, (g) => ITEM[n].split("|").forEach((r, y) => [...r].forEach((c, x) => { if (PAL[c]) { g.fillStyle = PAL[c]; g.fillRect(x * z, y * z, z, z); } }))); };
  /** 결과 화면에서도 씀: EV.left.item("park") 는 그 주민이 남긴 물건의 캔버스 */
  EV.left = { item: (who, z) => draw(EV.EASY.memo[who][4], z) };
  return { ITEM: SIZE, PLEAD, plead, marks, label, count, looks, start, stop, arrive, tick, DIM };
})();
