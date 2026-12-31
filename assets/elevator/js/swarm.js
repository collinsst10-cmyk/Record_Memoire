/**
 * 심야 승강기 — 쥐떼 · 바퀴벌레떼(화면팀 18). 콜린스 「바닥 뚥었으면 쥐가 우루루 나오던지. 바퀴벌레 우루루 나오는 연출도 해보자」 2026-12-31
 * 새 그림 없음. 한 마리는 작은 입체 하나이고 다리 · 등 · 꼬리 · 더듬이는 꼭짓점 셰이더가 움직임. 모두 한 번에 그림(인스턴스)
 * st.swarm = EV.swarm.start("rat" | "roach", clock, { from: "hole" | "dark", soft, calm }). hole 은 st.breach(바닥)와 함께, dark 는 복도 끝 어둠에서
 * 자리는 breach.js 와 같은 자: x 옆 · y 문에서 복도 쪽 깊이 · z 높이(눈이 0, 바닥 -1.5). y < 0 은 승강기 안
 * 바퀴벌레는 바닥 · 벽 · 천장을 한 장으로 편 자리 u 로 다님(|u| < X 바닥, 그 밖은 벽, 더 밖은 천장)
 */
window.EV = window.EV || {};
EV.swarm = (function () {
  /* n 마릿수 · size 몸길이 m · speed 초속 m · scout 구멍이 난 뒤 먼저 나오는 것들의 때 · flood 쏟아지기 시작 · pour 쏟아지는 초 · glass 닫힌 유리에 붙는 수 */
  const T = {
    many: 1,          // 마릿수 배율. 많아 보이거나 휴대폰이 버거우면 이 한 줄만 낮춤(.6 이면 열에 여섯)
    rat: { n: 65, size: [.16, .27], speed: [1.5, 2.8], scout: [.55], flood: 1.25, pour: 2.4, glass: 0 },
    roach: { n: 200, size: [.062, .108], speed: [.8, 2.1], scout: [.5, .72, 1.02], flood: 1.45, pour: 3, glass: 36 },
  };
  const FLOOR = -1.5, HOLE = { y: 1.75, rx: .5, ry: .46 }, TAU = Math.PI * 2;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t, wrap = (a) => a - TAU * Math.round(a / TAU);

  /* ---------- 생김새: 점마다 [x, y, z, 부위, 법선 셋, 밝기, 다리 흔들림, 박자, 꼬리 0~1, 들림]. 몸길이 1, 앞이 +y ---------- */
  function shape(kind) {
    const V = [], I = [], add = (p, n, part, sh = 1, a = [0, 0, 0, 0]) => { const l = Math.hypot(...n) || 1; V.push(p[0], p[1], p[2], part, n[0] / l, n[1] / l, n[2] / l, sh, ...a); return V.length / 12 - 1; };
    const loft = (R, m, part, tone, anim) => { const base = V.length / 12; R.forEach(([y, w, h, z], i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], dy = b[0] - a[0] || 1e-3, sl = -((b[1] + b[2]) - (a[1] + a[2])) / 2 / dy; for (let j = 0; j < m; j++) { const t = j / m * TAU, c = Math.cos(t), s = Math.sin(t); add([c * w, y, z + s * h], [c * h, sl * Math.sign(dy) * Math.max(w, h), s * w], part, tone ? tone(i, c, s) : 1, anim ? anim(i, y) : undefined); } }); for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < m; j++) { const a = base + i * m + j, b = base + i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); } };
    /** 가는 다리: 마디 P 를 잇는 납작한 띠 둘(+ 모양) */
    const limb = (P, w, part, anim, sh = 1) => { for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { let last = null; P.forEach((p, i) => { const r = w * (1 - .45 * i / (P.length - 1)), n = [.2, 0, 1], a = anim(i / (P.length - 1)), q = [add([p[0] - d[0] * r, p[1] - d[1] * r, p[2] - d[2] * r], n, part, sh, a), add([p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r], n, part, sh, a)]; if (last) I.push(last[0], last[1], q[0], last[1], q[1], q[0]); last = q; }); } };
    if (kind === "rat") {
      loft([[-.5, .02, .02, .12], [-.47, .085, .08, .125], [-.39, .135, .13, .145], [-.27, .165, .165, .17], [-.12, .16, .172, .182], [.03, .135, .15, .168], [.15, .108, .12, .152], [.24, .098, .1, .15], [.32, .083, .083, .143], [.4, .056, .056, .126], [.47, .03, .032, .112], [.5, .012, .014, .108]], 9, 0, (i, c, s) => (.62 + .38 * ss(s * .5 + .6)) * (i > 9 ? 1.25 : 1));
      for (const s of [-1, 1]) {
        const c = add([s * .088, .235, .245], [s * .3, .9, .5], 1, .5), e = []; for (let k = 0; k < 7; k++) { const t = k / 7 * TAU; e.push(add([s * (.088 + .046 * Math.cos(t)), .225 - .012 * Math.sin(t), .25 + .052 * Math.sin(t)], [s * .3, .9, .5], 1, .95)); } for (let k = 0; k < 7; k++) I.push(c, e[k], e[(k + 1) % 7]);          // 귀
        const o = add([s * .068, .365, .175], [s * .8, .5, .6], 2), q = [[.018, 0], [0, .017], [-.018, 0], [0, -.017]].map(([a, b]) => add([s * .064, .362 + a, .173 + b], [s * .8, .5, .6], 2)); for (let k = 0; k < 4; k++) I.push(o, q[k], q[(k + 1) % 4]);          // 눈
        limb([[s * .1, .15, .1], [s * .125, .2, .05], [s * .12, .25, .008], [s * .125, .31, .006]], .026, 1, (t) => [.15 * t, s * .45, 0, .075 * t], .8);
        limb([[s * .125, -.25, .12], [s * .165, -.17, .07], [s * .15, -.27, .01], [s * .155, -.13, .006]], .034, 1, (t) => [.19 * t, Math.PI + s * .35, 0, .08 * t], .8);
      }
      loft(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [-.47 - .98 * t, mix(.034, .007, t), mix(.034, .007, t), mix(.11, .022, Math.min(1, t * 2.4))]; }), 5, 1, () => .8, (i) => [0, 0, i / 12, 0]);
    } else {
      loft([[-.5, .03, .012, .06], [-.42, .13, .035, .065], [-.24, .195, .06, .075], [-.02, .215, .075, .082], [.16, .2, .072, .084], [.24, .185, .06, .084], [.27, .19, .066, .088], [.36, .15, .055, .085], [.42, .075, .035, .07], [.47, .02, .015, .06]], 8, 0, (i, c, s) => (i === 5 ? .35 : i > 5 && i < 8 ? 1.5 : 1) * (Math.abs(c) < .2 && i < 5 ? .55 : 1));
      for (const s of [-1, 1]) {
        [[.2, .34, .34, .52, 0], [.05, .1, .4, .06, Math.PI], [-.08, -.16, .42, -.5, 0]].forEach(([y0, y1, x1, y2, b]) => limb([[s * .12, y0, .05], [s * x1 * .8, y1, .13], [s * (x1 + .06), y2, .004]], .024, 1, (t) => [.13 * t, b + (s > 0 ? Math.PI : 0), 0, .05 * t]));
        limb([[s * .04, .44, .08], [s * .14, .72, .13], [s * .27, 1.02, .1], [s * .4, 1.28, .06]], .016, 1, (t) => [0, 0, -t * s, 0], .9);          // 더듬이(꼬리 칸이 -)
      }
    }
    return { v: new Float32Array(V), i: new Uint16Array(I) };
  }

  /* ---------- 움직임 ---------- */
  function start(kind, clock, o = {}) {
    const K = T[kind], k = o.soft ? .45 : 1, s = { kind, t: clock, from: o.from || "hole", soft: o.soft, calm: o.calm, last: clock, L: [], glass: [], shut: null, born: 0, said: 0, seed: 1 + ((Math.random() * 1e6) | 0) };
    s.R = () => (s.seed = s.seed * 16807 % 2147483647) / 2147483647; const R = s.R, rr = (a) => mix(a[0], a[1], R()), lead = s.from === "hole" ? EV.breach.len("floor") : 0; s.lead = lead; s.flood = lead + K.flood; s.roar = s.flood + (s.from === "dark" ? 1.7 : 0);          // roar 쏟아지는 소리: 복도 끝에서 올 때는 가까워질 때쯤
   
    const n = Math.round(K.n * k * T.many), one = (at, first) => ({ at, first, size: rr(K.size) * (first ? 1.05 : 1), v: rr(K.speed) * (first ? .8 : 1), ph: R() * TAU, seed: R() * 99, tone: .7 + .6 * R(), bend: 0, amp: 1, stop: 0, next: .3 + R() * 2.5, role: R(), h: 0, up: [0, 0, 1], f: [0, -1, 0], p: [0, 0, -9], lift: 0, wob: .5 + R() });
    K.scout.forEach((d) => s.L.push(one(lead + d, true))); for (let i = 0; i < n; i++) { const e = (i + R()) / n; s.L.push(one(s.flood + K.pour * (Math.floor(e * 7) + .55 * (e * 7 % 1)) / 7, false)); }          // 몇 마리씩 끊겨 나옴
    if (kind === "rat") [.12, .45].forEach((q, i) => { const a = s.L[Math.floor(s.L.length * q)]; if (a) { a.stare = 1.05 + .5 * i; a.role = 0; a.wide = (i ? -1 : 1) * .3; } });          // 두 마리는 문 앞에서 멈춰 이쪽을 봄
    return s;
  }
  /** 복도를 편 자리(u, y) → 실제 자리와 면의 방향 */
  function lay(a, X, C) {
    const H = C - FLOOR, s = a.u < 0 ? -1 : 1, d = Math.abs(a.u) - X, sh = Math.sin(a.h), ch = -Math.cos(a.h);
    if (d < 0) { a.p = [a.u, a.y, FLOOR]; a.f = [sh, ch, 0]; a.up = [0, 0, 1]; } else if (d < H) { a.p = [s * X, a.y, FLOOR + d]; a.f = [0, ch, sh * s]; a.up = [-s, 0, 0]; } else { a.p = [s * (X - (d - H)), a.y, C]; a.f = [-sh, ch, 0]; a.up = [0, 0, -1]; }
    const c = .035; if (d > -c && d < c) { const q = (d + c) / (2 * c); a.up = [-s * q, 0, 1 - q]; a.f = [sh * (1 - q), ch, sh * s * q]; }          // 바닥에서 벽으로 꺾는 자리
  }
  function birth(s, a, E) {
    const R = s.R, X = E.X, rat = s.kind === "rat"; a.on = true; a.wall = R() < .5 ? -1 : 1;
    if (!rat && !a.first && a.role >= .9) { const x = a.wall * (.1 + .5 * R()); a.lamp = true; a.rise = null; a.u = a.wall * (X + E.C - FLOOR + X - Math.abs(x)); a.y = E.LY + (R() < .5 ? -.13 : .13); a.h = R() * TAU; a.v *= .7; return; }          // 천장 등의 틈에서도 나와 등 위를 지나감
    if (s.from === "hole") {          // 구멍 가장자리를 넘어 나옴. 문 쪽 가장자리로 가장 많이
      let th = (R() - .5) * (a.first ? .5 : R() < .72 ? 2.3 : TAU); a.th = th; a.rise = 0; a.r = .55 + .3 * R(); a.h = th; a.len = (rat ? .3 : .34) * (.8 + .5 * R());
    } else { a.y = 11 + R() * 3; a.u = (R() * 2 - 1) * X * .85; a.h = (R() - .5) * .3; a.rise = null; a.v *= rat ? 1.5 : 1.9; }
    a.goal = a.wide || (R() * 2 - 1) * .62; a.deep = 2.5 + 3.2 * R() * R();          // 휴대폰 세로에서는 문에서 2.5m 보다 먼 벽만 보임
    if (!rat && s.from === "hole" && a.role >= .52) { a.th = a.h = a.role < .86 ? a.wall * (1.5 + 1.1 * R()) : Math.PI + (R() - .5) * 1.4; a.v *= 1.3; }
  }
  function step(s, a, dt, E) {
    const { X, C, HW, door } = E, rat = s.kind === "rat", R = s.R, age = (a.age = (a.age || 0) + dt);
    if (a.rise != null) {          // 구멍에서 가장자리로
      a.rise += dt / a.len; const q = a.rise, c = Math.sin(a.th), d = -Math.cos(a.th), k = mix(a.r, 1.14, ss(q)), hop = Math.sin(Math.PI * cl(q)) * (rat ? .1 : .025), z = FLOOR + (q < .72 ? -(rat ? .3 : .2) * (1 - q / .72) ** 1.4 : 0) + hop, w = a.p, n = [c * HOLE.rx * k, HOLE.y + d * HOLE.ry * k, z];
      if (w[2] > -5) { const v = [n[0] - w[0], n[1] - w[1], n[2] - w[2]], l = Math.hypot(...v) || 1; a.f = a.f.map((o, i) => mix(o, v[i] / l, .45)); const m = Math.hypot(...a.f) || 1; a.f = a.f.map((o) => o / m); const u = [0, 0, 1], t = a.f[2]; a.up = [u[0] - a.f[0] * t, u[1] - a.f[1] * t, 1 - t * t]; const ul = Math.hypot(...a.up) || 1; a.up = ul < .2 ? [0, -1, 0] : a.up.map((o) => o / ul); } else { a.f = [c * .4, d * .4, .82]; a.up = [-c * .82, -d * .82, .4]; }
      a.p = n; a.ph += dt * 26; a.amp = 1; if (q >= 1) { a.rise = null; a.u = n[0]; a.y = n[1]; a.h = a.th; } return;
    }
    /* 멈칫: 앞서 나온 것은 잠깐 서서 살피고, 바퀴벌레는 자주 끊겨 움직임 */
    if (a.stop > 0) { a.stop -= dt; a.amp = Math.max(0, a.amp - dt * 9); } else { a.amp = Math.min(1, a.amp + dt * 8); a.next -= dt; if (a.next < 0) { const late = age > 1.6; a.stop = a.first ? .34 : rat ? (R() < (late ? .5 : .12) ? .15 + .5 * R() : 0) : (R() < .55 ? .06 + .3 * R() * R() : 0); a.next = a.first ? 1.4 : rat ? .5 + 1.6 * R() : .18 + .9 * R(); if (!rat) a.h += (R() - .5) * 1.5; } }
    if (a.first && age > (rat ? .42 : .3) && !a.held) { a.held = true; a.stop = rat ? .42 : .25; }
    /* 가려는 쪽 */
    let to; const u = a.u, y = a.y, inside = y < .02, floor = Math.abs(u) < X;
    if (rat) { if (a.role < .74 || a.first) to = inside ? cl((a.goal - u) * .2, -.6, .6) : Math.atan2(cl(a.goal, -HW * .88, HW * .88) - u, Math.max(.25, y)); else if (a.role < .9) { const e = a.wall * (X - .09); to = Math.abs(u - e) > .1 && y > .5 ? Math.atan2(e - u, y * .7) : Math.atan2(cl(a.goal, -HW * .88, HW * .88) - u, Math.max(.2, y)); } else to = Math.PI + (u - a.wall * X * .8) * a.wall * .6; }
    else if (a.lamp) to = a.h + Math.sin(age * 1.7 * a.wob + a.seed) * .9; else if (a.role < .52) to = Math.atan2(cl(a.goal, -HW * .9, HW * .9) - u, Math.max(.25, y)); else if (a.role < .86) to = floor ? Math.atan2(a.wall * X - u, y - a.deep) : a.wall * (1.57 + .75 * Math.sin(a.seed + age * .7) + (y < 2.6 ? .5 : 0)); else to = Math.PI + Math.sin(a.seed) * .5;
    /* 콜린스 「엘베 안으로 들어오면 안됨」: 문턱 앞에서 가까운 쪽 옆으로 갈라져 앞벽 뒤로 빠짐 */
    if (floor && !a.lamp && y < 1.15 && Math.abs(wrap(a.h)) < 2.4) { a.side = a.side || (Math.abs(u) > .12 ? Math.sign(u) : R() < .5 ? -1 : 1); to = mix(to, a.side * (y < .3 ? 1.75 : 1.5), ss((1.15 - y) / .6)); }
    if (a.stare && y < a.stare + .25) to = 0; if (a.stare && y < a.stare) { a.stare = 0; a.stop = 1.15; a.h *= .2; }
    const wob = Math.sin(age * 5.3 * a.wob + a.seed) * .5 + Math.sin(age * 11.7 * a.wob + a.seed * 2) * .28, turn = cl(wrap(to + wob * (rat ? .75 : 1.3) - a.h) * (rat ? 6 : 7), -9, 9) + a.push * (rat ? 1.6 : .5); a.h += turn * dt * (a.amp > .1 ? 1 : .2); a.bend = mix(a.bend, cl(turn * .07, -.5, .5), Math.min(1, dt * 12));
    const v = a.v * a.amp * (1 + .15 * Math.sin(age * 3 + a.seed)), du = Math.sin(a.h) * v * dt, dy = -Math.cos(a.h) * v * dt; a.u += du; a.y += dy; a.ph += v * dt / a.size * (rat ? 4.6 : 6.6);
    /* 막힌 곳 */
    if (rat) { const lim = a.y < 0 ? 9 : X - .05; if (Math.abs(a.u) > lim) { a.u = Math.sign(a.u) * lim; a.h = mix(a.h, Math.abs(wrap(a.h)) < 1.7 ? 0 : Math.PI, .25); } }
    const e = Math.hypot(a.u / HOLE.rx, (a.y - HOLE.y) / HOLE.ry); if (s.from === "hole" && floor && e < 1.08) { const k = 1.08 / Math.max(.2, e); a.u *= k; a.y = HOLE.y + (a.y - HOLE.y) * k; a.h += wrap(Math.atan2(a.u, -(a.y - HOLE.y)) - a.h) * Math.min(1, dt * 14); }
    if (a.y < .1) { a.y = .1; if (!floor) a.gone = true; } if (a.y > 15 || (a.side && a.y < .8 && Math.abs(a.u) > HW * 1.2 + .15)) a.gone = true;
    if (rat) { a.lift = mix(a.lift, a.over ? .045 : 0, Math.min(1, dt * 9)); a.p = [a.u, a.y, FLOOR + a.lift + (a.y < 0 ? -.012 : 0)]; a.f = [Math.sin(a.h), -Math.cos(a.h), 0]; a.up = [0, 0, 1]; }
    else { if (Math.abs(a.u) > X + C - FLOOR + X) a.gone = true; lay(a, X, C); if (a.y < 0 && floor) a.p[2] -= .01; }
  }
  /** 서로 비켜 감. 붙으면 한쪽이 등을 타고 넘음 */
  function crowd(s) {
    const L = s.A, rat = s.kind === "rat"; for (const a of L) { a.push = 0; a.over = false; } if (L.length < 2) return; const D = rat ? .13 : .035;
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.rise != null) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.rise != null) continue; const y = a.y - b.y; if (y > D || y < -D) continue; const x = a.u - b.u; if (x > D || x < -D) continue; const d = Math.hypot(x, y); if (d > D) continue; const k = (1 - d / D) * 3, g = x * Math.cos(a.h) + y * Math.sin(a.h) > 0 ? 1 : -1; a.push += g * k; b.push -= g * k; if (d < D * .72) (a.seed > b.seed ? a : b).over = true; } }
  }
  /** 닫힌 문의 바깥 유리를 기어오르는 바퀴벌레(배가 보임), 안쪽으로 올라오는 몇 마리(등이 보임). 문 바로 앞의 면(x, z)에서 다님 */
  function pane(s, t, dt, E) {
    const K = T[s.kind], R = s.R; if (E.door < .02 && s.shut == null && s.L.some((a) => a.on)) { s.shut = t; const W = E.WIN, n = Math.round(K.glass * T.many * (s.soft ? .4 : 1) * cl(.3 + (t - s.t - s.flood) / 1.2));
      for (let i = 0; i < n; i++) { const q = R(), sd = i % 2 ? 1 : -1; s.glass.push({ out: true, at: t + .05 + 1.9 * q, x: sd * (W.x + (R() - .5) * W.w * 1.1), z: W.z0 - .06 - .1 * R(), h: (R() - .5) * .9, size: mix(.06, .1, R()), v: .25 + .5 * R(), ph: R() * TAU, seed: R() * 99, tone: .8 + .4 * R(), amp: 1, stop: 0, next: .2 + R(), life: 4.2 + 3.5 * R() }); } }
    for (const a of s.glass) { if (t < a.at || a.gone) continue; a.on = true; a.life -= dt; if (a.stop > 0) { a.stop -= dt; a.amp = Math.max(0, a.amp - dt * 9); } else { a.amp = Math.min(1, a.amp + dt * 8); a.next -= dt; if (a.next < 0) { a.next = .15 + .8 * R(); a.stop = R() < .6 ? .08 + .5 * R() * R() : 0; a.h += (R() - .5) * (a.out ? 1.7 : .8); } }
      const v = a.v * (a.life < 0 ? 2.4 : 1) * a.amp, w = Math.sin(t * 6 + a.seed) * 1.2 * dt; if (a.life < 0) a.h += wrap((a.x > 0 ? 1.5 : -1.5) - a.h) * dt * 3; else a.h += wrap((a.out && a.z > E.WIN.z1 - .1 ? Math.PI : 0) - a.h) * dt * (a.out ? .5 : 1.2); a.h += w * a.amp; a.x += Math.sin(a.h) * v * dt; a.z += Math.cos(a.h) * v * dt; a.ph += v * dt / a.size * 6.6; if (a.z > E.TOP + .1 || (a.life < -2.5)) a.gone = true;
      a.p = [a.x, a.out ? .01 : -.02, a.z - 1.5]; a.f = [Math.sin(a.h), 0, Math.cos(a.h)]; a.up = [0, a.out ? 1 : -1, 0]; }
    s.glass = s.glass.filter((a) => !a.gone);
  }
  function run(s, t, E) {
    let left = Math.min(.1, t - s.last); s.last = t; if (left <= 0) return; const u = t - s.t, A = EV.sound, say = (n, k) => { if (s.said < n) { s.said = n; if (A && A.swarm) A.swarm(s.kind, k, s.soft); } };
    if (u >= s.lead + T[s.kind].scout[0]) say(1, "scout"); if (u >= s.roar) say(2, "flood"); if (s.shut != null) say(3, "shut");
    for (const a of s.L) if (!a.on && u >= a.at && !(E.door < .02)) birth(s, a, E);
    s.A = s.L.filter((a) => a.on && !a.gone); crowd(s); while (left > 1e-4) { const dt = Math.min(.025, left); left -= dt; for (const a of s.A) if (!a.gone) step(s, a, dt, E); pane(s, t, dt, E); }
  }
  /** 떼가 다 지나갔나(문이 열린 채): 안 나온 것이 없고 바닥에 몇 마리 안 남음 */
  const thin = (s) => !!s.A && s.L.every((a) => a.on) && s.A.filter((a) => a.p[1] > 0 && a.p[1] < 6).length < s.L.length * .12;

  /* ---------- 그리기 ---------- */
  const VS = `attribute vec4 p;attribute vec4 q;attribute vec4 a;attribute vec4 i0;attribute vec4 i1;attribute vec4 i2;attribute vec4 i3;uniform vec4 vp;uniform float up;uniform float T;uniform float rat;varying vec3 N;varying vec3 V;varying vec3 P;varying vec2 m;varying vec4 k;
    void main(){vec3 v=p.xyz,n=q.xyz;float ph=i1.w,A=i3.z,b=i2.w,g=sin(ph+a.y);
      if(rat>.5){float f=sin(ph);if(a.z<=0.&&a.x==0.){v.y*=1.+.1*f*A;v.z+=(.035*f*A+.02*sin(T*9.+i3.w)*(1.-A)*step(.2,v.y))*(1.-.5*abs(v.y))+.035*A*sin(ph+.9)*v.y*2.;}
        float t=max(a.z,0.);v.x+=t*(.17*sin(ph*.5-t*4.+i3.w)*(.35+.65*A)+.1*sin(T*1.7+i3.w)*t)-b*t*t*.9;v.z+=t*.05*A*max(0.,sin(ph-t*3.));}
      else if(a.z!=0.){float t=abs(a.z);v.x+=t*t*.3*sin(T*7.+i3.w*3.+sign(a.z)*1.3);v.z+=t*t*.2*sin(T*5.3+i3.w*5.+sign(a.z));}
      v.y+=a.x*g*A;v.z+=a.w*max(0.,cos(ph+a.y))*A;v.x+=b*v.y*abs(v.y)*(v.y>0.?.9:-.5);
      vec3 F=normalize(i1.xyz),U=normalize(i2.xyz),R=normalize(cross(F,U));V=v;vec3 w3=i0.xyz+i0.w*(R*v.x+F*v.y+U*v.z);N=R*n.x+F*n.y+U*n.z;P=w3;m=vec2(p.w,q.w);k=i3;
      float w=(1.9+w3.y)/1.9;gl_Position=vec4(vp.x*w+w3.x*vp.z,vp.y*w+(w3.z+up)*vp.w,w-.34,w);}`;
  const FS = (GREY) => `precision highp float;${GREY}varying vec3 N;varying vec3 V;varying vec3 P;varying vec2 m;varying vec4 k;uniform vec3 tint;uniform float rat;uniform float C;uniform vec2 lamp;uniform float flat_;
    float h1(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
    void main(){vec3 n=normalize(N);vec3 e=normalize(vec3(0.,-1.9,0.)-P);if(dot(n,e)<0.&&m.x>.5)n=-n;float L=k.x;vec3 c;float sp=0.;
      float clump=1.;if(rat>.5&&m.x<.5){float a=atan(V.x,V.z-.12);clump=n2(vec2(a*7.+k.w,V.y*9.+a*1.5));n=normalize(n+vec3(clump-.5,n2(vec2(a*9.,V.y*13.+k.w))-.5,0.)*.75);}
      vec3 l1=normalize(vec3(0.,lamp.x,C)-P),l2=normalize(vec3(0.,lamp.y,C)-P);float d=.3+.55*max(0.,dot(n,l1))+.35*max(0.,dot(n,l2))+.2*max(0.,dot(n,e));
      if(rat>.5)c=m.x<.5?mix(vec3(.02,.017,.014),vec3(.1,.085,.07),clump*clump)*k.y:m.x<1.5?vec3(.13,.09,.078)*(.7+.3*k.y):vec3(.004);
      else c=(m.x<.5?vec3(.088,.043,.02):vec3(.07,.036,.02))*k.y;
      c*=m.y*d*2.1*L;float g=rat>.5?30.:150.;sp=pow(max(0.,dot(n,normalize(l1+e))),g)+.8*pow(max(0.,dot(n,normalize(l2+e))),g);
      if(m.x<.5)c+=vec3(1.,.98,.9)*sp*L*(rat>.5?.085*smoothstep(.45,.9,clump):.3);else if(m.x>1.5)c+=vec3(.8,.76,.66)*(.25+sp)*min(1.,L+.12);
      if(flat_>.5)c*=.8;if(flat_>1.5)c=c*2.4+vec3(.006,.002,.0);c*=tint;c=c/(1.+c*.3);gl_FragColor=out_(c);}`;
  const VS_S = `attribute vec4 p;attribute vec4 i0;attribute vec4 i1;attribute vec4 i2;uniform vec4 vp;uniform float up;varying vec2 u;void main(){u=p.xy;vec3 F=normalize(i1.xyz),U=normalize(i2.xyz),R=normalize(cross(F,U));vec3 w3=i0.xyz+i0.w*(R*p.x*.36+F*p.y*.62)+U*.002;float w=(1.9+w3.y)/1.9;gl_Position=vec4(vp.x*w+w3.x*vp.z,vp.y*w+(w3.z+up)*vp.w,w-.34,w);}`;
  const FS_S = "precision mediump float;varying vec2 u;uniform float o;void main(){float d=1.-dot(u,u);if(d<=0.)discard;gl_FragColor=vec4(0.,0.,0.,o*d);}";
  let G = null;
  /** gl 이 바뀌면(휴대폰이 뒤로 갔다 옴) 다시 만듦 */
  function ready(gl, prog, GREY) {
    if (G && G.gl === gl && gl.isProgram(G.p.p)) return G; const X = gl.getExtension("ANGLE_instanced_arrays"); if (!X) return null; G = { gl, X, p: prog(VS, FS(GREY)), s: prog(VS_S, FS_S), m: {}, b: gl.createBuffer(), data: new Float32Array(16 * 640) };
    const D = gl.createBuffer(), q = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; q.push(0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, Math.cos(b), Math.sin(b), 0, 0); } gl.bindBuffer(gl.ARRAY_BUFFER, D); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); G.disc = D;
    for (const k of ["rat", "roach"]) { const M = shape(k), v = gl.createBuffer(), i = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, M.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.i, gl.STATIC_DRAW); G.m[k] = { v, i, n: M.i.length }; }
    return G;
  }
  /** O = { gl, prog, GREY, vp, up, tint, grey, light(y), C, lamp:[y,y], cab }. where: "hall" y > 0 · "in" 승강기 안 바닥 · "pane" 바깥 유리 · "skin" 안쪽 면 */
  function draw(s, where, O) {
    const { gl } = O, g = ready(gl, O.prog, O.GREY); if (!g || !s.A) return; const front = where === "pane" || where === "skin", L = front ? s.glass.filter((a) => a.on && a.out === (where === "pane" || undefined)) : s.A.filter((a) => !a.gone && a.p[2] > -5 && (where === "hall" ? a.p[1] > 0 : a.p[1] <= 0)); if (!L.length) return;
    const d = g.data, n = Math.min(640, L.length); for (let i = 0; i < n; i++) { const a = L[i], j = i * 16; d[j] = a.p[0]; d[j + 1] = a.p[1]; d[j + 2] = a.p[2]; d[j + 3] = a.size; d[j + 4] = a.f[0]; d[j + 5] = a.f[1]; d[j + 6] = a.f[2]; d[j + 7] = a.ph % (TAU * 2); d[j + 8] = a.up[0]; d[j + 9] = a.up[1]; d[j + 10] = a.up[2]; d[j + 11] = a.bend || 0; const deep = a.rise != null ? .25 + .75 * cl((a.p[2] - FLOOR + .22) / .24) : 1; d[j + 12] = (front ? O.cab : O.light(a.p[1])) * deep; d[j + 13] = a.tone; d[j + 14] = a.amp; d[j + 15] = a.seed; }
    gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n * 16), gl.DYNAMIC_DRAW); const on = [], M = g.m[s.kind], at = (p, name, size, stride, off, div) => { const l = gl.getAttribLocation(p.p, name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off); g.X.vertexAttribDivisorANGLE(l, div); on.push(l); }, inst = (p) => { gl.bindBuffer(gl.ARRAY_BUFFER, g.b); ["i0", "i1", "i2", "i3"].forEach((k, i) => at(p, k, 4, 64, i * 16, 1)); }, off = () => { for (const l of on) { g.X.vertexAttribDivisorANGLE(l, 0); if (l) gl.disableVertexAttribArray(l); } on.length = 0; };
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    if (where !== "pane") { gl.depthMask(false); gl.useProgram(g.s.p); inst(g.s); gl.bindBuffer(gl.ARRAY_BUFFER, g.disc); at(g.s, "p", 4, 16, 0, 0); gl.uniform4fv(g.s.u.vp, O.vp); gl.uniform1f(g.s.u.up, O.up); gl.uniform1f(g.s.u.o, s.kind === "rat" ? .75 : .5); g.X.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 36, n); off(); gl.depthMask(true); }
    const u = g.p.u; gl.useProgram(g.p.p); inst(g.p); gl.bindBuffer(gl.ARRAY_BUFFER, M.v); at(g.p, "p", 4, 48, 0, 0); at(g.p, "q", 4, 48, 16, 0); at(g.p, "a", 4, 48, 32, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.i);
    gl.uniform4fv(u.vp, O.vp); gl.uniform1f(u.up, O.up); gl.uniform1f(u.T, s.last - s.t); gl.uniform1f(u.rat, s.kind === "rat" ? 1 : 0); gl.uniform3fv(u.tint, O.tint); gl.uniform1f(u.gr, O.grey); gl.uniform1f(u.C, O.C); gl.uniform2fv(u.lamp, O.lamp); gl.uniform1f(u.flat_, where === "pane" ? 1 : where === "skin" ? 2 : 0);
    g.X.drawElementsInstancedANGLE(gl.TRIANGLES, M.n, gl.UNSIGNED_SHORT, 0, n); off(); gl.disable(gl.DEPTH_TEST); gl.enableVertexAttribArray(0);
  }
  return { T, start, run, draw, thin, shape };
})();
