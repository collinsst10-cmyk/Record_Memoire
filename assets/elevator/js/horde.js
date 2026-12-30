/**
 * 심야 승강기 — 36 달려오는 떼(캐릭터팀 7, 콜린스 「28일후처럼 달리는 좀비」 「우루루 뛰어오는」 「유리창에 피 토하고」)
 * 윤곽 여섯이 가만히 서 있음 → 먼 등이 하나씩 꺼지며 발소리가 겹침 → 한꺼번에 전력으로 달려옴(드러난 때부터 문턱까지 RUN 초)
 * → 닫히면 유리에 몸을 던져 매달리고, 둘이 유리에 피를 토함. 피는 유리에 토한 뒤에만 보임. 덜 놀라게: 피는 물자국, 흔들림 적음
 * 그림은 img/who/z-이름.webp(달려올 때) · z-이름-o.webp(토한 뒤) 두 장씩. 새 그림으로 바꾸면 아래 LOOK 의 숫자만 고치면 됨(만드는 코드 scripts/elevator/horde.py)
 */
window.EV = window.EV || {};
EV.horde = (function () {
  /* w 너비/키 · c 몸 가운데 · neck 목 · hem 윗옷 끝 · arm 팔 안쪽 선(9 = 팔이 안 움직임) · h 키(m) */
  const LOOK = {
    "z-dad": { w: .3266, c: .49, neck: .844, hem: .455, arm: 9, h: 1.76 }, "z-florist": { w: .425, c: .381, neck: .841, hem: .3, arm: .098, bag: { x: .073, z: .2 }, h: 1.63 },
    "z-grandpa": { w: .361, c: .531, neck: .838, hem: .395, arm: .1, bag: { side: -1, x: .115, z: .005 }, h: 1.72 }, "z-coats": { w: .486, c: .493, neck: .867, hem: .365, arm: .1, h: 1.78 },
  };
  const WHO = []; for (const n in LOOK) for (const k of [n, n + "-o"]) { const { w, c, neck, h, ...r } = LOOK[n]; EV.RIG[k] = { w, c, neck: neck + .006 }; EV.body.CUT[k] = Object.assign({ c, neck }, r); WHO.push(k); }
  const STAND = 1.5, CUE = [1.1, 2], RUN = [1.9, 2.5], FROM = 7.6;      // 서 있는 초 · 등이 꺼지는 초(보통, 덜 놀라게) · 달려오는 초 · 맨 앞이 서 있는 자리(m)
  /* 한 사람: 그림, 서 있는 자리(x 는 창 가운데가 ±1, 뒤로 m), 달릴 때의 줄, 늦게 떠나는 초, 유리 앞 자리(x, y m), 팔을 뻗은 정도, 휘청이는 때(달린 비율) */
  const SEAT = [
    { who: "z-grandpa", x: -.5, back: 0, lane: -.95, lag: 0, at: [-1, .12], arm: .95, trip: 9, ph: 0 },
    { who: "z-florist", x: .85, back: .3, lane: .9, lag: .04, at: [1, .12], arm: .7, trip: 9, ph: .37 },
    { who: "z-coats", x: .1, back: 1, lane: -.02, lag: .12, at: [.1, .62], arm: 1.15, trip: .42, ph: .71 },
    { who: "z-dad", x: 2.05, back: .7, lane: 1.5, lag: .2, at: [1.45, .75], arm: .5, trip: 9, ph: .18 },
    { who: "z-coats", x: -1.95, back: .8, lane: -1.55, lag: .26, at: [-1.5, .85], arm: .6, trip: 9, ph: .55, h: .94 },
    { who: "z-grandpa", x: -1.2, back: 1.5, lane: .4, lag: .36, at: [-.45, 1.25], arm: 1, trip: .6, ph: .9, h: 1.05 },
  ];
  const cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  /** 여섯 사람을 세움. pane 창 가운데의 x */
  const pack = (pane) => SEAT.map((s, i) => ({ who: s.who, rig: s.who, kind: "horde", human: false, horde: s, n: i, pane, h: LOOK[s.who].h * (s.h || 1), x: s.x * pane, y: FROM + s.back, ph: s.ph, step: null, amp: 0, sil: true, hold: true, on: false, plain: i > 2, tilt: [.05, -.09, 0, .12, -.04, .07][i], glow: 1.05 }));
  /** 달린 지 t 초일 때 문까지 남은 거리. 0.25초 만에 전력이 됨 */
  const far = (f, t, T) => { const s = f.horde, D = FROM + s.back, u = Math.max(0, t - s.lag), v = D / (T - .12 + s.back / FROM * T * .55), w = u < .25 ? u * u / .5 : u - .125; let y = D - v * w; if (s.trip < 2) { const q = u / T - s.trip; if (q > 0) y += v * .16 * ss(q / .1); } return y; };
  /** 달리는 몸. 줄이 서로 엇갈리고 어깨가 부딪히며 고개가 따로 흔들림 */
  function run(f, t, T, dt) {
    t = Math.floor(t * 16) / 16; if (f.last === t) return 0; if (f.last != null && t > f.last) dt = t - f.last; f.last = t;          // 1초에 열여섯 장으로 끊어 움직임(셔터를 짧게 연 화면처럼 거칠게)
    const s = f.horde, y0 = f.y, y = far(f, t, T), u = Math.max(0, t - s.lag), v = Math.max(0, (y0 - y) / (dt || .016)), q = cl(1 - y / FROM), tr = s.trip < 2 ? Math.exp(-(((u / T - s.trip - .05) / .07) ** 2)) : 0;
    f.hold = false; f.on = true; f.y = y; f.amp = f.run = ss(u / .22); f.fast = 1; f.ph += v * dt / 2.05; f.crouch = .1 * ss(u / .2) + .2 * tr; f.neck = -.045 * f.run; f.rv = .82 * ss((3.4 - y) / 2.7);          // 문 앞 등 밑에 올 때까지 윤곽만
    f.x = f.pane * (s.x + (s.lane - s.x) * ss(q * 1.4) + .07 * Math.sin(t * 9 + s.ph * 7) * f.run); f.armF = s.arm * ss((u - .1) / .4) + .22 * Math.sin(t * 13 + s.ph * 9) * f.run + tr * .5; f.style = { arms: 1.25, sway: 1.9, bob: 1.35, head: .5 };
    f.tilt = [.16, -.24, .06, .3, -.2, .12][f.n] * f.run + .13 * Math.sin(t * 8.3 + s.ph * 11) * f.run; f.lean = .035 * Math.sin(t * 6.1 + s.ph * 8) * f.run + .09 * tr; return v;
  }
  /* 유리에 매달린 뒤의 시간표(초). HEAVE 토하는 두 사람 [누구, 시작] · END 이 뒤에 내려감 */
  const HEAVE = [[0, .95], [1, 2.05], [0, 2.75]], END = 3.9;
  /** 유리 앞에 닿은 지 t 초(음수면 아직 달려오는 중). 되돌려 주는 값: 이번에 일어난 일 "hit" · "beat" · "vomit" */
  function pile(f, t, dt, soft) {
    const s = f.horde, front = f.n < 2, X = f.pane * s.at[0], b = Math.min(1, dt * 9); let ev = null; f.on = true; f.hold = false; f.x += (X - f.x) * b; f.run = f.amp = Math.max(0, f.run - dt * 7); f.crouch += ((front ? .015 : 0) - f.crouch) * b; f.sil = false; f.rv = f.rv == null ? .6 : Math.min(1, f.rv + dt * 5);
    if (!f.hit) { f.hit = 1; f.neck = 0; f.beat = t + .42 + s.ph * .5; f.off = [0, 0]; ev = "hit"; }
    let push = Math.exp(-t * 7) * .1, tl = .16 * Math.sin(t * 2.3 + s.ph * 9) + [.12, -.14, .05, .2, -.16, .1][f.n], loom = 0;
    /* 두 손으로 번갈아 유리를 두드림. 뒤에 있는 것들은 앞사람을 밀며 팔을 휘두름 */
    if (t > f.beat) { f.beat = t + (soft ? .8 : .3) + .34 * ((f.n * 7 + ((t * 10) | 0) * 3) % 10) / 10; f.arm = 1 - (f.arm || 0); f.off[f.arm] = 1; ev = ev || (f.threw && front && !(f.smear & (1 << f.arm)) ? "smear" : "beat"); if (ev === "smear") f.smear |= 1 << f.arm; }
    f.off = f.off.map((o) => Math.max(0, o - dt * 5.5));
    if (front) {
      for (const [n, a] of HEAVE) if (n === f.n && t > a - .5 && t < a + 1.1) { const q = t - a, up = ss((q + .5) / .32) * (1 - ss((q + .08) / .1)), dn = ss((q + .06) / .1) * (1 - ss((q - .5) / .5)); push -= .1 * up; loom += .1 * dn; tl = tl * (1 - Math.max(up, dn)) + .05 * Math.sin(t * 47) * dn; f.neck = .035 * up - .045 * dn; f.crouch += .05 * dn * b; const k = n + ":" + a; if (q >= 0 && f.threw !== k) { f.threw = k; if (!soft) f.who = s.who + "-o"; ev = "vomit"; } }
      EV.fx.hands(f, 1, { off: f.off, down: .5 * cl(t / 4) }); f.palms[f.n ? 0 : 1].z -= .1; f.palms[f.n ? 1 : 0].z -= .27; f.palms.forEach((p) => { p.k *= .72; });          // 얼굴을 가리지 않게 한 손은 뺨 옆, 한 손은 가슴 높이
    } else f.armF = 1.15 + .5 * Math.sin(t * (7 + f.n) + s.ph * 9);
    f.loom = loom; f.y += (Math.max(.1, s.at[1] - push + (front ? .05 * Math.max(...f.off) : .07 * Math.sin(t * 5 + s.ph * 9))) - f.y) * Math.min(1, dt * 14); f.tilt += (tl - f.tilt) * b; f.lean += (.05 * Math.sin(t * 3.1 + s.ph * 6) - f.lean) * b; f.ph += dt * .2; return ev;
  }
  return { WHO, LOOK, STAND, CUE, RUN, END, FROM, pack, far, run, pile };
})();
