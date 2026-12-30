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
    q(t, m) { const D = m.d, a = .7, b = .9, V = m.n / (D - a / 2 - b / 2); let x; if (t <= 0) x = 0; else if (t < a) x = V * t * t / 2 / a; else if (t < D - b) x = V * (t - a / 2); else if (t < D) { const r = D - t; x = m.n - V * r * r / 2 / b; } else x = m.n; const e = t - D + .12; if (e > 0) x += .012 * Math.sin(Math.min(1, e / .55) * Math.PI); return x; },
    v(t, m) { return cur && cur.kind ? 0 : ss(t / .7) * ss((m.d - t) / .9); },
  };
  let cur = null;
  /** from 층에서 k 층 내려간 곳의 번호. 4층은 없는 층이라 5 다음이 3 */
  const label = (from, k) => (from > 4 && from - k <= 4 ? from - k - 1 : from - k), count = (from, to) => from - to - (from > 4 && to < 4 ? 1 : 0);

  const img = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=2`; });
  async function looks() {
    const names = [...Object.keys(EV.EASY.people), "park-x", "granny-b"], im = {}; await Promise.all(names.map(async (n) => { im[n] = await img(n); }));
    T.put("slab", mk(128, 32, (g) => { g.fillStyle = "#3b423e"; g.fillRect(0, 0, 128, 32); for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? "#2c322f" : "#4a524c"; g.fillRect(Math.random() * 128 | 0, Math.random() * 32 | 0, 3, 1); } g.fillStyle = "#8d9488"; g.fillRect(0, 0, 128, 2); g.fillStyle = "#0c0f0e"; g.fillRect(0, 3, 128, 2); g.fillRect(0, 28, 128, 4); }));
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
    T.put("print", mk(80, 110, (g) => { hand(g, "rgb(196 208 200/.55)"); g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 420; i++) { g.fillStyle = "rgb(0 0 0/.5)"; g.fillRect(Math.random() * 80 | 0, Math.random() * 110 | 0, 3, 2); } }));
    T.put("fog", mk(96, 96, (g) => { const q = g.createRadialGradient(48, 48, 4, 48, 48, 46); q.addColorStop(0, "rgb(190 204 198/.6)"); q.addColorStop(.55, "rgb(190 204 198/.3)"); q.addColorStop(1, "rgb(190 204 198/0)"); g.fillStyle = q; g.fillRect(0, 0, 96, 96); }));
    /* 유리에 비친 윗몸. "!" 가 붙은 것은 눈 · 입 자리가 꺼진 얼굴(따로 바뀐 그림이 없는 괴물용) */
    const half = (I, bad, r) => mk(I.width, 330, (g) => {
      g.drawImage(I, 0, 0); const cx = I.width * r.c; if (bad) { g.globalCompositeOperation = "source-atop"; for (const [x, y, rx, ry] of [[cx - 14, 57, 9, 10], [cx + 14, 57, 9, 10], [cx, 84, 11, 14]]) { g.fillStyle = "rgb(6 5 5/.93)"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); } }
      g.globalCompositeOperation = "destination-in"; const q = g.createLinearGradient(0, 170, 0, 330); q.addColorStop(0, "#000"); q.addColorStop(1, "rgb(0 0 0/0)"); g.fillStyle = q; g.fillRect(0, 0, I.width, 330);
    });
    for (const n of names) T.put("r:" + n, half(im[n], false, EV.RIG[n] || EV.RIG.park)); for (const n of Object.keys(EV.EASY.people)) T.put("r:" + n + "!", half(im[n], true, EV.RIG[n]));
  }

  /** 내려가기 시작. o: {t, d, n, from, kind, dim, shoes, mon:{who, rig}, pal} */
  function start(o) { cur = o; st.move = { t: o.t, d: o.d, n: o.n, shoes: o.shoes }; st.fx = RIDE; st.jy = 0; st.glass = null; }
  function stop() { cur = null; st.move = st.fx = st.pass = st.glass = null; }
  /** 도착: 움직임만 끝내고 손자국은 문이 열릴 때까지 옅어지며 남음 */
  /* ---------- 문을 닫은 직후의 창(기획: plan/연구반영.md 15번). 시민은 두드리고 괴물은 두드리지 않음 ---------- */
  const HIT = [0, .14, .28, .4, .53, .65, 1.05, 1.18, 1.32, 1.46, 1.57];                       // A.tap 소리(0초에 3번, 1.05초에 2번 파일)에서 잰 두드리는 때
  /** u 두드리기 시작한 뒤의 초. f 를 유리 쪽으로 움직이고 두 손을 번갈아 침 */
  function pound(f, u, out) {
    const H = HIT, k = H.filter((t) => t <= u).length, d = k ? u - H[k - 1] : 9, hit = Math.exp(-d * 16), side = k % 2, a = ss(u / .12 + 1) * (1 - out), z = f.h * .74; f.y = .13 - .05 * hit; f.tilt = Math.sin(u * 5.3) * .05; f.breath = .012 * Math.sin(u * 9);
    st.glass = [0, 1].map((i) => { const me = side === i ? hit : 0, back = side === i ? 0 : Math.min(1, d * 5) * .045 * (k && k < H.length ? 1 : .3); return { n: "arm:" + f.rig, x: f.x + (i ? .125 : -.125), z: z - .46 + (i ? .05 : 0) + back - .02 * me, w: .17, h: .56, k: .72 + .25 * me, a }; });
  }
  function arrive() { st.move = st.fx = st.pass = null; if (cur && cur.kind !== "press") { st.glass = null; cur = null; } }
  function tick(clock, sign) {
    if (!cur) return; const o = cur, u = clock - o.t, q = RIDE.q(u, { d: o.d, n: o.n }), end = o.dim ? DIM : ON, near = o.kind && o.kind !== "pass" ? ss((u - o.d + 1.1) / .45) : ss((q - o.n + .6) / .35);
    if (st.move) {
      const kick = (e, A, w, k) => (e > 0 ? A * Math.exp(-e * k) * Math.sin(e * w) : 0); st.jy = kick(u, .02, 9, 3.5) - kick(u - o.d + .1, .034, 13, 4);      // 출발 · 도착 때만 무게가 실림
      sign(label(o.from, Math.round(Math.max(0, Math.min(o.n, q)))));
      const P = {}; if (o.kind === "pass") { const y = [8.5, 3.6, .25], x = [-.95, -.8, -.37], i = o.hop; for (let j = 1; j < o.n; j++) { P[j] = { light: BACK, figs: [{ who: "guard", rig: "guard", h: 1.74, x: x[i], y: y[i], step: 0, glow: y[i] < 2 ? .13 : .03 }] }; } }
      else if (o.kind) { P[0] = { light: mul(ON, 1 - ss(u / .7)) }; for (let j = 1; j < o.n; j++) P[j] = { light: mul(ON, 0) }; }
      P[o.n] = { light: o.kind && o.kind !== "pass" ? mul(end, near) : end }; st.pass = P;
    }
    if (o.kind === "press") {
      const a = ss((u - .8) / 1.1), c = ss((u - 1.9) / .35), k = .72 + .28 * ss((u - .8) / 1.2), gone = near > .25; if (gone && !o.g) o.g = clock;
      const left = o.g ? Math.max(0, 1 - (clock - o.g) / 2.6) : 0, w = .8 * k, h = .945 * k; if (o.g && !left) { st.glass = null; cur = st.move ? Object.assign(o, { kind: "" }) : null; return; }
      st.glass = [{ n: "face", x: .335, z: 1.5 - h * .55, w, h, k: .2 + .62 * c, a: gone ? 0 : a }, { n: "fog", x: .335, z: .92, w: .62, h: .46, k: 1, a: c * (gone ? left : 1) * .7 }, { n: gone ? "print" : "palm", x: .25, z: .42, w: .38, h: .52, k: gone ? 1 : .75, a: gone ? left : ss((u - 2.3) / .25) }];
    }
    if (o.kind === "mirror") {
      const mid = o.d * .5, b = ss((u - .6) / .4) * (1 - near), n = b * ss((mid - u) / .25), x = b * ss((u - mid - .3) / .15), s = 1 + .16 * ss((u - mid) / .9), after = o.mon.who !== o.mon.rig ? o.mon.who : o.mon.rig + "!";
      const R = (N, X, s, a) => ({ n: "r:" + N, x: X, z: 1.3 - .62 * s + (s - 1) * .1, w: .4032 * s, h: .68 * s, k: .95, a });
      st.glass = [R(o.mon.rig, -.335, 1.75, n * .72), R(after, -.335, 1.75 * s, x * .85)]; if (o.pal) st.glass.unshift(R(o.pal, .335, 1.45, Math.max(n, x) * .6));
    }
  }
  return { pound, label, count, looks, start, stop, arrive, tick, DIM };
})();
