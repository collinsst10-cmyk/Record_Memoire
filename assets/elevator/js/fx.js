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
    const names = [...Object.keys(EV.EASY.people), ...EV.EASY.looks], im = {}; await Promise.all(names.map(async (n) => { im[n] = await img(n); }));
    T.put("beam", mk(4, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, "rgb(214 226 196/0)"); q.addColorStop(.4, "rgb(214 226 196/.17)"); q.addColorStop(.6, "rgb(214 226 196/.17)"); q.addColorStop(1, "rgb(214 226 196/0)"); g.fillStyle = q; g.fillRect(0, 0, 4, 64); }));
    /* 유리에 댄 얼굴 없는 회사원(캐릭터팀 1). 어깨 아래는 서 있는 그림의 몸을 같은 크기로 이어 붙임 */
    const GP = await img("glass-park"), GH = await img("glass-palm");
    T.put("face", mk(668, 2300, (g) => { const I = im["park-x"], k = 4.85, y = 128; g.drawImage(I, 0, y, I.width, 346, 334 - I.width * EV.RIG.park.c * k, y * k, I.width * k, 346 * k); const q = g.createLinearGradient(0, 640, 0, 1900); q.addColorStop(0, "rgb(0 0 0/0)"); q.addColorStop(1, "rgb(4 5 5/.85)"); g.globalCompositeOperation = "source-atop"; g.fillStyle = q; g.fillRect(0, 620, 668, 1680); g.globalCompositeOperation = "source-over"; g.drawImage(GP, 0, 0); }));
    const hand = (g, c) => { g.fillStyle = g.strokeStyle = c; g.lineCap = "round"; g.beginPath(); g.ellipse(40, 78, 19, 22, 0, 0, 7); g.fill(); for (const [x0, y0, x1, y1, w] of [[27, 64, 17, 30, 9], [36, 58, 32, 16, 10], [46, 58, 48, 15, 10], [55, 64, 64, 27, 9], [24, 84, 5, 66, 10]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
    T.put("palm", mk(451, 640, (g) => g.drawImage(GH, 0, 0)));
    /* 유리를 두드리는 팔: 소매 색은 그 주민의 그림에서 잰 것 */
    for (const n of Object.keys(EV.EASY.people)) { const I = im[n], q = mk(1, 1, (g) => g.drawImage(I, I.width * EV.RIG[n].c - I.height * .09, I.height * .3, I.height * .05, I.height * .1, 0, 0, 1, 1)).getContext("2d").getImageData(0, 0, 1, 1).data, C = (k) => `rgb(${q[0] * k | 0} ${q[1] * k | 0} ${q[2] * k | 0})`;
      T.put("arm:" + n, mk(80, 260, (g) => { g.fillStyle = C(.75); g.beginPath(); g.moveTo(22, 112); g.lineTo(58, 112); g.lineTo(74, 260); g.lineTo(2, 260); g.fill(); g.fillStyle = C(1.05); g.beginPath(); g.moveTo(30, 112); g.lineTo(48, 112); g.lineTo(56, 260); g.lineTo(26, 260); g.fill(); g.fillStyle = C(.5); g.fillRect(21, 110, 38, 5); g.fillStyle = "#96735a"; g.fillRect(28, 90, 24, 21); hand(g, "#a88268"); g.globalCompositeOperation = "source-atop"; for (const [x, y, r] of [[40, 80, 16], [17, 30, 6], [32, 16, 6], [48, 15, 6], [64, 27, 6], [6, 67, 6]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "#e6cdb4"); q.addColorStop(1, "rgb(230 205 180/0)"); g.fillStyle = q; g.fillRect(0, 0, 80, 106); } })); }
    for (const n in ITEM) T.put("it:" + n, draw(n));
    T.put("print", mk(451, 640, (g) => { g.drawImage(GH, 0, 0, 451, 560, 0, 0, 451, 560); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(196 208 200/.5)"; g.fillRect(0, 0, 451, 640); g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 1500; i++) { g.fillStyle = "rgb(0 0 0/.5)"; g.fillRect((Math.random() * 90 | 0) * 5, (Math.random() * 128 | 0) * 5, 15, 10); } }));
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

  /** 내려가기 시작. o: {t, d, n, from, kind, dim, mon:{who, rig}, pal} */
  function start(o) { cur = o; st.move = { t: o.t, d: o.d, n: o.n, trail: o.trail, from: o.from, mark: o.kind ? -1 : o.mark, wall: o.kind && o.kind !== "pass" ? .4 : .92 }; st.move.gap = o.kind && o.kind !== "pass" ? Math.max(1, Math.round((1.9 * (o.d - .925) / o.n - T.TOP) / EV.door.GAP)) : 1; st.fx = RIDE; st.jy = 0; st.glass = null; if (mist && o.t - mist.t < 4 && !o.kind) o.mist = mist; mist = null; }          // 유리에 비치는 장면은 콘크리트를 길게 해서 늘 같은 빠르기(1.9m/s)로 내려감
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
    st.glass = [0, 1].map((s) => { const me = rest ? .55 : side === s ? hit : 0, back = rest || side === s ? 0 : Math.min(1, d * 5) * .045 * (k < T.hit.length ? 1 : .3), p = at(s); return { n: "arm:" + f.rig, x: p.x, z: p.z + back - .02 * me - 1.6 * down * (s ? 1 : .92), w: .17, h: .56, k: .72 + .25 * me - .3 * down, a: 1 }; });
    { const b = ss((u - T.still + 1) / 1) * (.94 + .06 * Math.sin(u * 4)); if (b > .02) st.glass.push({ n: "fog", x: f.x + .01, z: f.h * .87 - .06 - .1 * b, w: .24 * b, h: .2 * b, k: 1, a: .75 }); }          // 입김은 번지며 커짐
    /* 유리에 남는 것: 자국은 한 판 내내 쌓임 */
    if (down > 0 && EV.marks) { if (f.marked !== i) { f.marked = i; const F = Math.min(1, T0.KX * .72), sd = f.x < 0 ? "L" : "R", put = (n, x, z, o) => { const w = 1.4 + (z - 1.4) * F, W = win(), X = (x - ((f.x < 0 ? -1 : 1) * W.x - W.w / 2)) / W.w; EV.marks.add(n, Object.assign({ side: sd, x: X, y: ((1 - w / T0.TOP) - .082) / (W.z0 ? .918 - W.z0 / T0.TOP : .618), who: "man" }, o)); }; [0, 1].forEach((s) => put("hand", at(s).x, at(s).z + .392, { slide: .3, slow: 1.05, flip: !!s })); put("breath", f.x, f.h * .87 - .06, {}); } }          // 흔적은 화면팀 6 의 EV.marks 가 있으면 그쪽에 맡김
    else if (down > 0) { let m = st.marks.find((q) => q.i === i); if (!m) st.marks.push(m = { i, born: 0, list: [0, 1].map((s) => { const p = at(s); return { x: p.x, z: p.z + .56 - .237 - .26, w: .17, h: .5, s }; }), fog: { x: f.x + .01, z: f.h * .87 - .16 } }); m.grow = down; }
  }
  /** 달려오는 동안 두 손이 아래에서 올라옴. r 0~1 */
  function reach(f, r) { const z = f.h * .74, e = r * r * (3 - 2 * r); f.noArm = r > .35; st.glass = [0, 1].map((s) => ({ n: "arm:" + f.rig, x: f.x + (s ? .125 : -.125), z: z - .46 + (s ? .05 : 0) - .9 * (1 - e) * (s ? 1.1 : 1), w: .17, h: .56, k: .72, a: 1 })); }
  /** 자국을 그릴 목록. 막 생겼을 때는 또렷하고 두 층쯤 지나면 옅게 남음. 문짝을 따라 움직임 */
  const marks = (t) => st.marks.flatMap((m) => { m.born = m.born || t; const e = t - m.born, a = .7, b = Math.max(0, Math.min(1, 1 - (e - 2) / 6)); return m.list.map((p) => ({ n: "smear", x: p.x, z: p.z + p.h * (1 - m.grow), w: p.w, h: p.h * m.grow, v: m.grow, k: 1, a })).concat({ n: "fog", x: m.fog.x, z: m.fog.z + .1 * (1 - b), w: .24 * b, h: .2 * b, k: 1, a: e > 2 && b > .02 ? .6 : 0 }); });
  let mist = null; const left = (t) => { mist = st.glass && st.glass[0] && { t, g: Object.assign({}, st.glass[0]) }; };          // 두고 온 주민의 입김은 유리에 남아 내려가는 동안 줄어듦
  function arrive() { st.move = st.fx = st.pass = null; if (!cur) return; if (cur.kind === "press" || cur.maw) return; st.glass = null; cur = null; }          // 유리에 묻은 것(피 · 손자국)은 문짝과 함께 비켜남
  /** 창 하나의 가운데 x · 너비 w(문 너비 단위). 화면팀 5가 EV.door.WIN 으로 정함 */
  const win = () => EV.door.WIN || { x: .328, w: .358 };
  /** 바깥 벽과 같은 빠르기 V 로 움직이다 tau 초 동안 멈춰 선 거리. x 멈출 때까지 남은(또는 떠난 뒤의) 초 */
  const glide = (x, V, tau) => (x <= 0 ? 0 : V * (x < tau ? x * x / 2 / tau : x - tau / 2));
  function tick(clock, sign) {
    if (!cur) return; const o = cur, u = clock - o.t, q = RIDE.q(u, { d: o.d, n: o.n }), end = o.light || (o.dim ? DIM : ON), W = win();
    if (!st.move) { if (st.door > .99) { if (o.maw === 1) st.blood = Math.min(3, (st.blood || 0) + 1); st.glass = null; cur = null; } else if (o.maw) EV.maw.tick(o, u); return; }
    const kick = (e, A, w, k) => (e > 0 ? A * Math.exp(-e * k) * Math.sin(e * w) : 0); st.jy = kick(u, .02, 9, 3.5) - kick(u - o.d + .1, .034, 13, 4);      // 출발 · 도착 때만 무게가 실림
    sign(label(o.from, Math.round(Math.max(0, Math.min(o.n, q)))));
    /* 층의 불은 도중에 밝아지거나 어두워지지 않음. 켜진 층은 켜진 채로, 꺼진 층은 꺼진 채로 지나감 */
    const P = {}; if (o.kind === "pass") { const y = [6.5, 3.6, .25][o.hop]; for (let j = 1; j < o.n; j++) P[j] = { light: BACK, figs: [{ who: "guard", rig: "guard", h: 1.74, x: Math.max(-1.1, -W.x * (1.9 + y) / 1.9), y, step: 0, glow: y < 2 ? .13 : .03 }] }; }          // 어느 거리에서나 왼쪽 창 한가운데
    else if (o.kind) { P[0] = { light: ON }; for (let j = 1; j < o.n; j++) P[j] = { light: mul(ON, 0) }; }
    P[o.n] = { light: end, figs: o.figs }; st.pass = P; if (o.jump) EV.jump.tick(o, u, q);
    if (o.mist) { const g = o.mist.g, b = 1 - u / 2.4; st.glass = b > .05 ? [Object.assign({}, g, { z: g.z + g.h * (1 - b) / 2, w: g.w * b, h: g.h * b })] : null; }
    if (o.kind === "press") {          // 콘크리트에 붙어 있던 것이 벽과 함께 올라오다 유리를 붙잡고 멈춤 → 손을 댐 → 놓치고 아래로 떨어짐. 손자국은 남아 문이 열릴 때 문짝과 함께 비켜남
      const V = o.n * (T.TOP + EV.door.GAP * st.move.gap) / (o.d - .925), IN = 1.9, OUT = o.d - 1.9, F = Math.min(1, T.KX * .72), fall = Math.max(0, u - OUT), dz = -glide(IN - u, V, .45) / F - 5 * fall * fall, near = ss((u - IN + .45) / .45), z1 = W.z1 || T.TOP * .918, H = z1 - (W.z0 || T.TOP * .3), at = (v) => 1.4 + (z1 - H * v - 1.4) / F;          // at(v) 창 위 끝에서 v 만큼 내려온 높이
      const w = W.w * T.KX / F * 1.5 * (.9 + .1 * near), h = w * 2300 / 668, slap = Math.max(0, Math.min(1, (u - 2.2) / .1)), late = Math.max(0, fall - .12), fog = ss((u - IN) / .5) * (1 - ss((u - OUT) / 2)), X = W.x, pw = w * .5, ph = pw * 640 / 451, px = X - w * .1, pz = Math.max(at(.97), at(.1) - w * .82 - ph);
      st.glass = []; if (slap >= 1) st.glass.push({ n: "print", x: px, z: pz, w: pw, h: ph, k: 1, a: 1 }); if (dz > -3 && fall < 1.2) st.glass.push({ n: "face", x: X, z: at(.1) - h + dz, w, h, k: .55 + .35 * near, a: 1 }); if (fog > .02) st.glass.push({ n: "fog", x: X, z: at(.42) - .23 * fog, w: .62 * fog, h: .46 * fog, k: 1, a: .7 });
      if (slap && late < .8) st.glass.push({ n: "palm", x: px, z: pz - 1.1 * (1 - slap) * (1 - slap) - 5 * late * late, w: pw, h: ph, k: .9, a: 1 });
    }
    if (o.kind === "mirror" && o.maw) EV.maw.tick(o, u); else if (o.kind === "mirror") {          // 비친 얼굴: 바깥이 어두운 만큼 보임. 등이 한 번 꺼졌다 켜지면 바뀌어 있음
      const mid = o.d * .5, off = u >= mid && u < mid + .16, bad = u >= mid, s = bad ? 1 + .16 * ss((u - mid) / .9) : 1, who = !bad ? o.mon.rig : o.mon.who !== o.mon.rig ? o.mon.who : o.mon.rig + "!";
      const R = (N, X, s, a) => ({ n: "r:" + N, ref: 1, x: X, z: 1.3 - .62 * s + (s - 1) * .1, w: .4032 * s, h: .68 * s, k: .95, a });
      st.cab = off ? .3 : 1; st.glass = off ? [] : [R(who, -W.x - .007, 1.75 * s, .8)]; if (o.pal && !off) st.glass.unshift(R(o.pal, W.x + .007, 1.45, .6));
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
    band: "...kkkk....|..krpprk...|.krk..krk..|.kpk..kpk..|.krk..krk..|..krpprk...|...kkkk....",
    score: ".kkkkkkkkkkk.|.kWWWWWWWWWk.|.kWgggggggWk.|.kWWWkWWkWWk.|.kWgkkgkkgWk.|.kWWkWWkWWWk.|.kWgggggggWk.|.kWWWWWWkWWk.|.kWgkggkkgWk.|.kwwkkwwwwwk.|.kkkkkkkkkkk.",
    badge: "....kkk....|....kgk....|kkkkkkkkkk.|kWWWWWWWWk.|kWccWdddWk.|kWccWWWWWk.|kWccWddWWk.|kwwwwwwwwk.|kkkkkkkkkk.",
    key: "..kkkk.......|.kyyyyk......|kyykkyykkkkkk|kyk..kyyyyyyk|kyykkyykkykyk|.kyyyyk..k.k.|..kkkk.......",
    torch: "...........kk.|kkkkkkkkkkkgk.|kgDgDgDDDkggyk|kDDDDDDrDDDgyy|kDdDdDdDDkDgyk|kddddddddkdDk.|kkkkkkkkkkkkk.",
  };
  /** 점 크기를 그대로 두고 두 배로 키움(scale2x) */
  const twice = (R) => { const at = (x, y) => (R[y] && R[y][x]) || ".", o = []; R.forEach((r, y) => { let a = "", b = ""; [...r].forEach((p, x) => { const A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1); a += (C === A && C !== D && A !== B ? A : p) + (A === B && A !== C && B !== D ? B : p); b += (D === C && D !== B && C !== A ? C : p) + (B === D && B !== A && D !== C ? D : p); }); o.push(a, b); }); return o; };
  const SIZE = {}; for (const n in ITEM) { ITEM[n] = twice(ITEM[n].split("|").map((r) => r.padEnd(14, "."))).map((r) => r.slice(0, 2 * Math.max(...ITEM[n].split("|").map((q) => q.length)))).join("|"); const R = ITEM[n].split("|"); SIZE[n] = [Math.max(...R.map((r) => r.length)), R.length]; }
  /** 물건 그림 한 장(캔버스). z 점 하나의 크기 */
  const draw = (n, z = 4) => { const [w, h] = SIZE[n]; return mk(w * z, h * z, (g) => ITEM[n].split("|").forEach((r, y) => [...r].forEach((c, x) => { if (PAL[c]) { g.fillStyle = PAL[c]; g.fillRect(x * z, y * z, z, z); } }))); };
  /** 결과 화면에서도 씀: EV.left.item("park") 는 그 주민이 남긴 물건의 캔버스 */
  EV.left = { item: (who, z) => draw(EV.EASY.memo[who][4], z) };
  return { ITEM: SIZE, PLEAD, plead, left, reach, win, marks, label, count, looks, start, stop, arrive, tick, DIM };
})();
