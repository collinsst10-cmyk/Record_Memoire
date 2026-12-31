/**
 * 심야 승강기 — 천장을 뚫고 내려오기 · 바닥을 뚫고 올라오기(화면팀 15). 콜린스 「천창에서 뚫고 내려오는거. 바닥에서 뚫고 올라오는거」 2026-12-31
 * 새 그림 없이 지금 복도의 천장 · 바닥을 조각내서 부숨: 조각마다 두께가 있고 겉면은 그 자리의 복도 그림을 그대로 입으므로 어느 복도에서나 그 복도가 부서짐
 * st.breach = { kind "ceil" | "floor", t 시작한 때, soft, calm, man }. 때는 T(초). 그리는 곳은 stage.js 의 breach(), 여기는 조각의 모양과 움직임만
 * 자리는 눈이 (0, 0, 0)인 m: x 옆 · y 문에서 복도 쪽 깊이 · z 높이(바닥 -1.5, 천장 + C). 승강기 안(y 0.3 안쪽)으로는 아무것도 넘어오지 않음
 */
window.EV = window.EV || {};
EV.breach = (function () {
  /* hush 예고가 그친 뒤 빈 순간 · open 뚫리는 데 걸리는 초. 예고 시작부터 stay 끝까지가 문을 닫을 수 있는 시간 */
  const T = { ceil: { tell: 1.15, hush: .3, open: .22 }, floor: { tell: .95, hush: .45, open: .22 } };
  /* 뚫린 뒤 언제 나오나(콜린스 2026-12-31 「바로 나오거나 안나오다가 나중에 나오거나 하자. 긴장감을 주게」): now 바로 나올 확률 · wait 늦게 나올 때 기다리는 초(짧게~길게) · gap 지난번 길이와 적어도 이만큼 다르게 · up 나오는 데 걸리는 초 · stay 다 나온 뒤 문이 위험해질 때까지 */
  const LATE = { now: .45, wait: [1.3, 5.6], gap: .9, up: .2, stay: 2.6 };
  const HOLE = { ceil: { y: 2.55, rx: .5, ry: .62, th: .11 }, floor: { y: 1.75, rx: .5, ry: .46, th: .1 } };
  const FLOOR = -1.5, SAFE = .4, G = 9.8;
  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /** 뚫릴 자리를 금 간 조각으로 나눔(보로노이). 이웃한 조각은 같은 톱니 모양의 변을 나눠 가짐 */
  function shatter(kind, C, seed) {
    const H = HOLE[kind], R = rng(seed), z0 = kind === "ceil" ? C : FLOOR, up = kind === "ceil" ? 1 : -1, S = [], N = 125, bx = H.rx * 1.85, by = H.ry * 1.85;          // up 두께가 뻗는 쪽(보이지 않는 쪽)
    for (let n = 0; S.length < N && n < 9000; n++) { const x = (R() * 2 - 1) * bx, y = (R() * 2 - 1) * by, r = Math.hypot(x / H.rx, y / H.ry), d = .035 + .15 * R() * R() + .03 * Math.min(1.4, r); if (S.every((s) => Math.hypot(s[0] - x, s[1] - y) > d)) S.push([x, y]); }
    const jag = {}, key = (p) => Math.round(p[0] * 500) + "," + Math.round(p[1] * 500), out = [];
    S.forEach((s, i) => {
      let P = [[-bx, -by], [bx, -by], [bx, by], [-bx, by]];
      S.forEach((q, j) => { if (i === j) return; const nx = q[0] - s[0], ny = q[1] - s[1], c = (nx * (q[0] + s[0]) + ny * (q[1] + s[1])) / 2, f = (p) => p[0] * nx + p[1] * ny - c, O = []; P.forEach((a, k) => { const b = P[(k + 1) % P.length], u = f(a), v = f(b); if (u <= 0) O.push(a); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const e = u / (u - v); O.push([a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]); } }); P = O; });
      const Q = []; P.forEach((a, k) => { const b = P[(k + 1) % P.length], ka = key(a), kb = key(b), l = Math.hypot(b[0] - a[0], b[1] - a[1]); Q.push(a); if (l < .035) return; const K = ka < kb ? ka + "|" + kb : kb + "|" + ka, sg = ka < kb ? 1 : -1, J = jag[K] || (jag[K] = [(R() - .5) * .3, (R() - .5) * .3, .33 + (R() - .5) * .16]); const add = (e, o) => Q.push([a[0] + (b[0] - a[0]) * e - (b[1] - a[1]) * o * sg, a[1] + (b[1] - a[1]) * e + (b[0] - a[0]) * o * sg]); if (sg > 0) { add(J[2], J[0]); add(1 - J[2], J[1]); } else { add(J[2], J[1]); add(1 - J[2], J[0]); } });
      const cx = Q.reduce((a, p) => a + p[0], 0) / Q.length, cy = Q.reduce((a, p) => a + p[1], 0) / Q.length, an = Math.atan2(cy / H.ry, cx / H.rx), r = Math.hypot(cx / H.rx, cy / H.ry) + .1 * Math.sin(an * 3 + seed) + .07 * Math.sin(an * 7 + 2);
      if (r > 1.5) return; out.push({ P: Q.map((p) => [p[0] - cx, p[1] - cy]), c: [cx, cy + H.y, z0], o: [cx, cy + H.y, z0], r, hole: r < 1, v: [0, 0, 0], ax: [0, 0, 1], a: 0, w: 0, tone: .8 + .35 * R(), q: R(), q2: R(), th: H.th * (.75 + .5 * R()), up, dir: [cx / H.rx, cy / H.ry] });
    });
    return out;
  }
  function make(kind, C, seed = 7) {
    const H = HOLE[kind], R = rng(seed * 31 + 5), B = { kind, C, H, S: shatter(kind, C, seed), bits: [], bars: [], puffs: [], t: 0, broke: false, R, up: kind === "ceil" ? 1 : -1 };
    /* 부러진 자리의 철근: 구멍 가장자리에서 안쪽으로 나와, 뚫린 쪽으로 휨 */
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + (R() - .5) * .4, l = .1 + R() * .22, x = Math.cos(a) * H.rx * 1.02, y = Math.sin(a) * H.ry * 1.02; B.bars.push({ p: [x, H.y + y, (kind === "ceil" ? C : FLOOR) + B.up * H.th * .5], d: [-Math.cos(a), -Math.sin(a)], l, bend: .3 + R() * 1.5, tw: (R() - .5) * .5 }); }
    return B;
  }
  const len = (kind, soft) => { const Q = T[kind]; return Q.tell + Q.hush; };
  /** 뚫리는 순간: 가운데 조각부터 튕겨 나감 */
  function burst(B, soft) {
    const R = B.R, k = soft ? .55 : 1, ceil = B.kind === "ceil"; B.broke = true;
    for (const s of B.S) if (s.hole) { const r = Math.max(.1, s.r); s.free = true; s.wait = .07 * r * r; const out = .5 + 1.5 * R(); s.v = [s.dir[0] * out * k + (R() - .5) * .7, s.dir[1] * out * k * .8 + (R() - .5) * .8 - (ceil ? .25 : .1), (ceil ? -(1.2 + 3 * R()) : 2.2 + 2.8 * R() * (1.15 - .5 * r)) * k]; const a = R() * 6.28; s.ax = [Math.cos(a), Math.sin(a), (R() - .5) * .6]; const n = Math.hypot(...s.ax); s.ax = s.ax.map((v) => v / n); s.w = (3 + 9 * R()) * (R() < .5 ? -1 : 1); }
    for (let i = 0; i < 150; i++) { const a = R() * 6.28, q = Math.sqrt(R()); B.bits.push({ c: [Math.cos(a) * q * B.H.rx, B.H.y + Math.sin(a) * q * B.H.ry, ceil ? B.C : FLOOR + .02], v: [Math.cos(a) * (.4 + 2 * R()), Math.sin(a) * (.3 + 1.6 * R()), (ceil ? -4 * R() : 1.5 + 4.2 * R()) * k], s: .006 + .02 * R() * R(), tone: .45 + .5 * R(), wait: .1 * R() }); }
    const n = 70; for (let i = 0; i < n; i++) { const a = R() * 6.28, q = R(); B.puffs.push({ t: B.t + .03 * R(), c: [Math.cos(a) * q * B.H.rx, B.H.y + Math.sin(a) * q * B.H.ry, ceil ? B.C - .05 : FLOOR + .08], v: [Math.cos(a) * (.3 + .7 * R()), Math.sin(a) * .5, ceil ? -.6 - 1.9 * R() : .5 + 1.7 * R()], s: .05 + .1 * R(), g: .16 + .34 * R(), l: .7 + 1.7 * R(), a: .07 + .13 * R() }); }
  }
  /** 조각 하나를 dt 만큼. 바닥에 닿으면 한두 번 튀고 납작하게 멎음 */
  function fall(B, s, dt) {
    if (s.rest || s.gone) return; if (s.wait > 0) { s.wait -= dt; return; } s.v[2] -= G * dt; for (let i = 0; i < 3; i++) s.c[i] += s.v[i] * dt; s.a += (s.w || 0) * dt;
    if (s.c[1] < SAFE) { s.c[1] = SAFE; s.v[1] = Math.abs(s.v[1]) * .2; } const lim = B.wall - .05; if (Math.abs(s.c[0]) > lim) { s.c[0] = Math.sign(s.c[0]) * lim; s.v[0] *= -.25; }
    const base = FLOOR + (s.th ? s.th * .25 : s.s * .5), H = B.H, inHole = B.kind === "floor" && Math.hypot(s.c[0] / H.rx, (s.c[1] - H.y) / H.ry) < 1.15; if (s.c[2] > base || s.v[2] > 0) return; if (inHole) { if (s.c[2] < FLOOR - .1) s.gone = true; return; }
    s.c[2] = base; if (s.v[2] < -.9) { if (s.th && !s.hit) { s.hit = 1; B.puffs.push({ t: B.t, c: [s.c[0], s.c[1], FLOOR + .03], v: [(B.R() - .5) * .5, (B.R() - .5) * .3, .12], s: .08, g: .25, l: .8, a: .2 }); } s.v[2] *= -.24; s.v[0] *= .5; s.v[1] *= .5; s.w *= .5; } else { s.rest = true; s.v = [0, 0, 0]; }
  }
  const rot = (p, k, a) => { const c = Math.cos(a), n = Math.sin(a), d = (p[0] * k[0] + p[1] * k[1] + p[2] * k[2]) * (1 - c); return [p[0] * c + (k[1] * p[2] - k[2] * p[1]) * n + k[0] * d, p[1] * c + (k[2] * p[0] - k[0] * p[2]) * n + k[1] * d, p[2] * c + (k[0] * p[1] - k[1] * p[0]) * n + k[2] * d]; };
  /** 새로 뚫기. 바로 · 나중을 섞되 같은 쪽이 세 번 잇달아 나오지 않고, 기다리는 길이는 지난번과 늘 다름. 바닥은 바로만. out 나오기 시작하는 때 · grab 문이 위험해지는 때(둘 다 clock) */
  let ran = "", last = 0; const fresh = () => { ran = ""; last = 0; };          // 함께 하기를 시작할 때 비움(두 휴대폰의 지난 판이 다름)
  function start(kind, clock, o = {}) {
    let w = o.wait; if (w == null) { let now = kind !== "ceil" || Math.random() < LATE.now; if (kind === "ceil") { if (/NN$/.test(ran)) now = false; else if (/LL$/.test(ran)) now = true; ran = (ran + (now ? "N" : "L")).slice(-2); } w = 0; if (!now) { const [a, z] = LATE.wait; do w = a + (z - a) * Math.random(); while (Math.abs(w - last) < LATE.gap); last = w; } }
    const out = clock + len(kind) + w; return Object.assign({ kind, t: clock, seed: 1 + ((Math.random() * 9999) | 0) }, o, { wait: w, out, grab: out + LATE.up + LATE.stay });
  }
  /** 셋 중 하나는 끝까지 안 나옴(순서만 섞어 세 번에 꼭 한 번). 판을 넘어 이어지게 기기에 남김 */
  function never() { let q = []; try { q = JSON.parse(EV.store.getItem("ev.hole")) || []; } catch (e) {} if (!q.length) { q = [0, 0, 0]; q[(Math.random() * 3) | 0] = 1; } const v = q.pop(); try { EV.store.setItem("ev.hole", JSON.stringify(q)); } catch (e) {} return !!v; }
  /** 소리(음향팀 A.breach): 예고 시작 · 뚝 그침 · 터짐에 한 번씩. 늦게 불려도 지난 것은 건너뛰고 지금 것만 */
  function cue(b, u) { const Q = T[b.kind], A = EV.sound, n = u < 0 ? 0 : u < Q.tell ? 1 : u < Q.tell + Q.hush ? 2 : 3; if (n <= (b.said || 0)) return; b.said = n; if (A && A.breach) A.breach(b.kind, ["", "tell", "hush", "burst"][n], b.soft); }
  /** 구멍만 난 채 조용한 동안의 소리: "grain" 부스러기가 떨어짐 · "out" 늦게 나오는 순간. 음향팀 것이 오기 전에는 조용함 */
  const late = (B, o, what) => { const A = EV.sound; if (A && A.breachLate) A.breachLate(B.kind, what, o.soft); };
  function spill(B, n, k) { const H = B.H, a = B.R() * 6.28; for (let i = 0; i < n; i++) { const e = a + (B.R() - .5) * (k ? 6.28 : .7); B.bits.push({ c: [Math.cos(e) * H.rx * .96, H.y + Math.sin(e) * H.ry * .96, B.kind === "ceil" ? B.C : FLOOR + .02], v: [(B.R() - .5) * .3, (B.R() - .5) * .3, B.kind === "ceil" ? -.2 - k * B.R() : .4 + k * B.R()], s: .005 + .011 * B.R() * B.R() * (1 + k), tone: .5 + .4 * B.R(), wait: (k ? .08 : .4) * B.R() }); } }
  /** u 초까지 움직임. 돌려주는 것 { heave 들썩인 정도, lamp 등이 흔들리는 각, light 등 다섯의 밝기, open } */
  function run(B, u, wall, o = {}) {
    B.wall = wall; const Q = T[B.kind], at = Q.tell + Q.hush, ceil = B.kind === "ceil", soft = o.soft; let left = Math.min(.5, u - B.t); if (left < 0) return B.last;
    while (left > 1e-4) { const dt = Math.min(.012, left); left -= dt; B.t += dt; if (!B.broke && B.t >= at) burst(B, soft); for (const s of B.S) if (s.free) fall(B, s, dt); for (const s of B.bits) fall(B, s, dt);
      if (ceil && B.t < at) { const e = B.t / Q.tell, k = B.t < Q.tell ? .25 + e : .06; if (B.R() < k * dt * 90) { const a = B.R() * 6.28, q = Math.sqrt(B.R()) * .9; B.bits.push({ c: [Math.cos(a) * q * B.H.rx, B.H.y + Math.sin(a) * q * B.H.ry, B.C], v: [0, 0, -.1], s: .004 + .009 * B.R() * B.R() * (1 + e), tone: .7 + .3 * B.R(), wait: 0 }); } }
      if (!ceil && B.t < at && B.t > .2 && B.R() < dt * 30 * (B.t < .75 ? 1 : 0)) { const a = B.R() * 6.28; B.bits.push({ c: [Math.cos(a) * B.H.rx, B.H.y + Math.sin(a) * B.H.ry, FLOOR + .02], v: [Math.cos(a) * .4, Math.sin(a) * .4, .5 + B.R()], s: .004 + .008 * B.R(), tone: .6, wait: 0 }); } }
    /* 예고: 천장은 두 번에 걸쳐 처지고, 바닥은 한 번 크게 들썩였다 내려앉음(조금 솟은 채 금이 남음) */
    const b = (c, w) => { const q = (B.t - c) / w; return q < 0 || q > 1 ? 0 : Math.sin(Math.PI * Math.pow(q, .6)); };
    const heave = B.broke ? 0 : ceil ? .012 * ss((B.t - .12) / .06) + .02 * ss((B.t - .72) / .06) : .085 * b(.22, .42) + .016 * ss((B.t - .3) / .1); B.heave = heave;
    const since = B.t - at, w = o.wait || 0;
    /* 늦게 나오는 판: 아무 때나 부스러기가 조금씩. 나오기 직전이라고 더 떨어지지 않으므로 신호가 되지 않음 */
    if (w && since > 1 && since < w) { if (B.next == null) B.next = 1.1 + 1.6 * B.R(); if (since > B.next) { B.next = since + .7 + 2.4 * B.R(); spill(B, 5 + ((B.R() * 7) | 0), 0); late(B, o, "grain"); } }
    if (w && since >= w && !B.came) { B.came = true; spill(B, soft ? 14 : 34, 1.6); late(B, o, "out"); }
    /* 다가오는 소리: 천장은 등이 꺼지는 딸깍, 그 뒤로는 손이 닿을 때마다 하나씩 */
    if (o.man && !o.rush) { const e = since - w, A = EV.sound, p = ceil ? (e - CUT[1]) / (END - CUT[1]) : (e - .7) / (END - .7); if (A && ceil && e >= CUT[0] && !B.off && !o.calm && !o.soft) { B.off = 1; A.cut && A.cut(CUT[1] - CUT[0]); } if (A && p > 0 && p < 1 && !(ceil && (o.calm || o.soft))) { const i = Math.floor(p * 4); if (i !== B.step) { B.step = i; A.paw && A.paw((ceil ? 1.1 : 1.4) * (1 - p) + NEAR * p, { x: i % 2 ? .3 : -.3 }); } } }
    const k = B.broke ? ss(since / .1) : 0;
    const lamp = ceil ? (B.t < .1 ? 0 : .8 * Math.exp(-(B.t - .1) * .9) * Math.sin((B.t - .1) * 9)) + (since > 0 ? 1.7 * Math.exp(-since * .8) * Math.sin(since * 10) : 0) : 0;
    /* 어두워지는 것은 1초에 두 번까지, 흔들림은 1초에 한 번 반쯤(세 번을 넘기지 말 것) */
    const f = o.calm ? 1 : since >= 0 && since < .16 ? .45 : ceil && ((B.t > .13 && B.t < .2) || (B.t > .74 && B.t < .84)) ? .6 : 1;
    const e = since - w, gap = ceil && o.man && !o.calm && !o.soft && e >= CUT[0] && e < CUT[1];          // 매달린 채 등이 한 번 꺼지고, 켜지면 문 위까지 와 있음
    return B.last = { gap, heave, k, lamp, light: gap ? [.03, .03, .03, .03, .03, .03] : [f * (o.calm ? 1 : 1 + .12 * lamp), f, 1, 1, 1], open: B.broke, since, man: since - w };
  }
  /** 삼각형 목록으로: 점마다 [x, y, z, 밝기, 원래 x, y, z, 겉면이면 0 · 깨진 콘크리트면 그 색]. light(y) 그 깊이의 밝기 */
  function mesh(B, E, light) {
    const ceil = B.kind === "ceil", V = { hole: [], back: [], front: [], shade: [] }, eye = [0, -E, 0], open = B.broke, L = B.last || { k: 0, heave: 0 }, many = [];
    const tri = (O, a, b, c, sh, k, sa, sb, sc) => { for (const [p, s] of [[a, sa], [b, sb], [c, sc]]) O.push(p[0], p[1], p[2], sh, ...(s || p), k); };
    for (const s of B.S) {
      if (s.gone) continue; let k = [0, 0, 1], a = 0, d = [0, 0, 0];
      const under = s.r < 1.42 && (open || L.heave > .002 || s.moved); if (under) { const z = s.o[2], w = s.P.map((p) => [s.o[0] + p[0] * 1.03, s.o[1] + p[1] * 1.03, z]); w.forEach((p, i) => tri(V.hole, [s.o[0], s.o[1], z], p, w[(i + 1) % w.length], .5, .012)); }
      if (s.free) { k = s.ax; if (s.rest && !s.flat) { s.flat = true; const n = rot([0, 0, 1], s.ax, s.a)[2]; s.a = (!ceil && n < 0 ? Math.PI : 0) + (s.q - .5) * .35; s.ax = [Math.cos(s.q2 * 6), Math.sin(s.q2 * 6), 0]; k = s.ax; s.spin = 1; } a = s.a; }
      else { const h = Math.hypot(s.dir[0], s.dir[1]) || 1, e = Math.max(0, 1.5 - s.r); k = [-s.dir[1] / h, s.dir[0] / h, 0]; const amt = open ? L.k * Math.min(1, e * 2) * (.25 + .75 * s.q) : 0; a = (ceil ? -1 : 1) * -amt * .42; d[2] = -B.up * (amt * (ceil ? .035 : .05) + L.heave * Math.min(1, 1.55 - s.r) * (.55 + .9 * s.q)); if (!open) a += (s.q2 - .5) * 3.2 * L.heave; }
      const c = [s.c[0] + d[0], s.c[1] + d[1], s.c[2] + d[2]], th = s.th * (s.free ? .3 + .3 * s.q : 1), n = s.P.length, sh = .985, m = s.free && s.rest ? .5 : 0;
      const T0 = s.P.map((p) => { const q = rot([p[0] * sh, p[1] * sh, (s.free ? -s.up * th * .5 : 0)], k, a); return [q[0] + c[0], q[1] + c[1], q[2] + c[2]]; }), T1 = s.P.map((p, i) => { const g = .82 + .12 * Math.sin(i * 5.1 + s.q * 9), q = rot([p[0] * g, p[1] * g, s.up * th * (s.free ? .5 : 1)], k, a); return [q[0] + c[0], q[1] + c[1], q[2] + c[2]]; }), src = s.P.map((p) => [p[0] + s.o[0], p[1] + s.o[1], s.o[2]]);
      const mid = (Q) => { const o = [0, 0, 0]; for (const p of Q) for (let i = 0; i < 3; i++) o[i] += p[i] / n; return o; }, M0 = mid(T0), M1 = mid(T1), N = rot([0, 0, -s.up], k, a), see = (N, p) => N[0] * (eye[0] - p[0]) + N[1] * (eye[1] - p[1]) + N[2] * (eye[2] - p[2]) > 0, O = [], l = light(c[1]) * .72;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, A = T0[i], Bb = T0[j], D = T1[i], F = T1[j], e = [Bb[0] - A[0], Bb[1] - A[1], Bb[2] - A[2]], g = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; let W = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; const wl = Math.hypot(...W) || 1; W = W.map((v) => v / wl); const cm = [(M0[0] + M1[0]) / 2, (M0[1] + M1[1]) / 2, (M0[2] + M1[2]) / 2]; if (W[0] * (A[0] - cm[0]) + W[1] * (A[1] - cm[1]) + W[2] * (A[2] - cm[2]) < 0) W = W.map((v) => -v);
        if (!s.free) {          // 아직 붙어 있는 조각: 구멍을 보는 면만 두께가 다 보이고, 나머지는 원래 면보다 튀어나온 만큼만 보임
          if (!(open && s.r < 1.45 && W[0] * s.dir[0] + W[1] * s.dir[1] < -.1 && s.dir[1] > -.35)) { const z = s.o[2]; if ((A[2] - z) * -s.up < .003 && (Bb[2] - z) * -s.up < .003) continue; D[0] = A[0]; D[1] = A[1]; D[2] = z; F[0] = Bb[0]; F[1] = Bb[1]; F[2] = z; } }
        if (see(W, A)) { const q = l * s.tone * (.4 + .5 * Math.max(0, W[2]) + .45 * Math.max(0, -W[1])) * (.75 + .5 * Math.abs(Math.sin(i * 3.7 + s.q * 20))), dk = s.free ? .75 : .3; for (const [p, w] of [[A, 1], [Bb, 1], [F, dk], [A, 1], [F, dk], [D, dk]]) O.push(p[0], p[1], p[2], q * w, p[0], p[1], p[2], .3); }
      }
      const top = see(N, M0), bend = s.free ? .62 + .6 * Math.max(0, N[2]) + .25 * Math.max(0, -N[1]) : 1 - Math.min(.45, Math.abs(a) * 1.1) * (s.q > .5 ? 1 : -.35);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (top) tri(O, M0, T0[i], T0[j], bend, 0, s.o, src[i], src[j]); else tri(O, M1, T1[i], T1[j], l * (s.rest ? 1.15 : 1) * s.tone * (.5 + .45 * Math.max(0, -N[2])) * (.8 + .4 * Math.abs(Math.sin(i * 2.3 + s.q * 11))), .3); }
      if (s.free && s.c[2] < FLOOR + 1.2) V.shade.push([s.c[0], s.c[1], .11, .55 * (1 - (s.c[2] - FLOOR) / 1.2)]);
      if (s.free || s.r < 1.42) many.push([c[1] + (s.free ? 0 : .3), O]);
    }
    for (const s of B.bits) { if (s.gone || s.wait > 0) continue; const l = light(s.c[1]) * s.tone * .8, r = s.s, [x, y, z] = s.c, O = []; tri(O, [x - r, y, z - r], [x + r, y, z - r * .6], [x + r * .5, y, z + r], l, .34); tri(O, [x - r, y, z - r], [x + r * .5, y, z + r], [x - r * .7, y, z + r * .7], l * .8, .34); many.push([y, O]); }
    many.sort((a, b) => b[0] - a[0]);
    if (open) for (const b of B.bars) {          // 철근
      const u = ss(L.since / .12), n = 6; let p = b.p.slice(), g = 0; const O = V.hole; for (let i = 0; i < n; i++) { g += b.bend * u / n * 1.6; const c = Math.cos(g), q = [p[0] + (b.d[0] + b.tw * i / n * -b.d[1]) * c * b.l / n, p[1] + (b.d[1] + b.tw * i / n * b.d[0]) * c * b.l / n, p[2] - B.up * Math.sin(g) * b.l / n], r = .009, l = light(p[1]) * (.9 + .5 * (i % 2)); const dx = q[0] - p[0], dz = q[2] - p[2], m = Math.hypot(dx, dz) || 1, nx = -dz / m * r, nz = dx / m * r; tri(O, [p[0] - nx, p[1], p[2] - nz], [p[0] + nx, p[1], p[2] + nz], [q[0] + nx, q[1], q[2] + nz], l, .2); tri(O, [p[0] - nx, p[1], p[2] - nz], [q[0] + nx, q[1], q[2] + nz], [q[0] - nx, q[1], q[2] - nz], l * .6, .2); p = q; }
    }
    const Y = B.H.y; for (const [y, O] of many) { const D = y >= Y - (ceil ? 0 : .05) ? V.back : V.front; for (const v of O) D.push(v); } return V;
  }
  /* ---- 뚫고 나온 사람(그림 280-1 · 281-2, img/breach/, 굽는 코드 scripts/elevator/breach_people.py). 한 장에 두 칸: 몸 | 천장 · 바닥을 짚은 손(부서진 조각 위에 얹힘) ----
   * m 점 하나의 크기(m) · row 천장(바닥) 높이에 오는 줄 · face 얼굴 가운데 줄 · y 처음 나온 자리 · grip 손이 짚는 때(그 전에는 구멍 속) */
  const CUT = [1.05, 1.23], COLS = 219, ROWS = 292, MAN = { ceil: { tex: "br:drop", m: .0037, row: 41, face: 165, y: 2.1 }, floor: { tex: "br:rise", m: .0036, row: 211, face: 99, y: 1.4 } }, NEAR = .35, END = LATE.up + LATE.stay;
  /** 다가오는 정도 0~1. 네 번에 나눠 울컥울컥, 그 사이에도 멈추지는 않음 */
  const drag = (p) => { p = Math.max(0, Math.min(1, p)); const n = 4, i = Math.min(n - 1, Math.floor(p * n)), f = p * n - i; return { q: .35 * p + .65 * (i + ss(f / .6)) / n, bob: Math.sin(Math.PI * Math.min(1, f / .6)), i, side: i % 2 ? 1 : -1 }; };
  /** 한 손을 짚고 반대쪽 손과 어깨를 든 모습: 그림을 짚은 손을 축으로 통째로 조금 기울임(한 단계 2.2도, 몸을 비틀지 않음). n 의 부호가 드는 쪽 */
  function tip(K, M, n) {
    const id = M.tex + n; if (K.has(id)) return id; const I = K.img(M.tex); if (!I) return M.tex; const c = document.createElement("canvas"), g = c.getContext("2d"), px = n > 0 ? 28 : 190, py = 226; c.width = COLS * 2; c.height = ROWS; g.imageSmoothingEnabled = false;
    for (let i = 0; i < 2; i++) { g.save(); g.beginPath(); g.rect(i * COLS, 0, COLS, ROWS); g.clip(); g.translate(i * COLS + px, py); g.rotate(-n * .038); g.drawImage(I, i * COLS, 0, COLS, ROWS, -px, -py, COLS, ROWS); g.restore(); } K.up(id, c); return id;
  }
  /** 문을 넘어 들어온 정도 0~1(1 을 넘으면 더 코앞). 두드리는 동안(b.push 가 js/fight.js 의 진행)은 칠 때마다 밀리고, 다 밀어내면 0.16초에 뒤로 튕겨 나감. 못 밀어내면 마지막 0.2초에 더 들어옴 */
  function hold(b, m, t) {
    if (b.rush == null) return 0; const r = Math.min(1, (t - b.rush) / RUSH); if (m) { b.in = Math.max(.12, .72 * (1 - .75 * m.q) - .16 * m.kick + (b.soft ? 0 : .12 * (1 - m.left))); b.sway = b.soft ? 0 : .018 * Math.sin(m.t * 43) + .06 * m.kick * (m.c % 2 ? 1 : -1); return r * b.in; }
    if (b.push) { b.beat = b.beat || t; b.sway = 0; return (b.in || 0) - 1.6 * Math.min(1, (t - b.beat) / .16); } b.sway = 0; return b.in ? b.in + (1 - b.in) * r : r;
  }
  /** R 지금(run) · K stage.js 가 주는 자(C 천장 · lintel 문 위 끝 · light · pic · rect · spot, 눈이 0) · top 앞쪽 조각 위에 그리는 차례인지 */
  function person(R, K, b, top) {
    const M = MAN[b.kind], ceil = b.kind === "ceil", u = R.man, calm = b.soft || b.calm, up = 1 - Math.pow(1 - Math.min(1, u / LATE.up), 2), p0 = b.push && b.push(), rush = hold(b, p0, K.t); let y = M.y, d = (1 - up) * 1.02, x = 0, line = ceil ? K.C : FLOOR, k, over = false, lift = 0;
    if (ceil) {
      if (u < CUT[1] || calm) { const s = Math.max(0, u - LATE.up); d -= .13 * ss(s / 1.1) + (calm ? .1 * ss((s - 1) / 1.6) : 0); x = .022 * Math.sin(s * 5.2) * ss(s / .2); k = 1.9 / (1.9 + y); line = K.C * k; }
      else { const g = drag((u - CUT[1]) / (END - CUT[1])); y = 1.1 + (NEAR - 1.1) * g.q; k = 1.9 / (1.9 + y); line = K.lintel + .06 - .05 * g.bob * k; x = .03 * g.side * g.bob; over = true; }
      if (rush) { k = rush < 0 ? k * (1 + .35 * rush) : k + (1.45 - k) * rush * rush; line -= .32 * rush; over = true; }
    } else {
      const p = (u - .7) / (END - .7), g = drag(calm ? p * .5 : p); d -= .03 * Math.sin(Math.PI * Math.min(1, Math.max(0, u - LATE.up) / .5)); if (p > 0) { y = M.y + (NEAR - M.y) * g.q; d -= .008 * g.bob; x = .02 * g.side * g.bob; over = y < 1.24; if (!calm) lift = Math.round(4 * g.bob) * g.side; } k = 1.9 / (1.9 + y); line = FLOOR * k; if (rush) { k = rush < 0 ? k * (1 + .35 * rush) : k + (2 - k) * rush * rush; line = rush < 0 ? FLOOR * k : line + (FLOOR - line) * rush; lift = Math.round(2 * Math.sign(b.sway || 0)); }
    }
    x += b.sway || 0; const tex = lift ? tip(K, M, lift) : M.tex;
    if (over !== !!top && (over || top && d > .02)) return; const s = M.m * k, lum = K.light(y), L = lum < .1 ? lum : Math.min(1, .24 + lum * .8 + .1 * rush), z1 = line + (ceil ? 1 : -1) * d * k + M.row * s, h = ROWS * s, w = COLS * s, xc = x * k, E0 = K.EH;
    /* 몸은 구멍 안쪽으로 조금만 보이게 자름(그보다 깊은 곳은 앞쪽 조각이 못 가림) */
    const layer = (n, a, z) => { a = Math.max(0, a); z = Math.min(1, z); if (z > a) K.pic(tex, xc - w / 2, E0 + z1 - h * z, xc + w / 2, E0 + z1 - h * a, n / 2, (n + 1) / 2, L, 1, z, a); };
    const cutTop = over ? 0 : ceil ? (z1 - (K.C + (d > .3 ? .04 : .2)) * k) / h : 0, cutEnd = ceil ? 1 : (z1 - (over ? line - .004 * k : (FLOOR - (d > .015 ? .045 : .09)) * k)) / h;
    if (over || !top) { const Y = 1.9 / k - 1.9, Z = line / k; if (!ceil && over) K.spot(x, Y - .04, Z + .02, .42, .07, [0, 0, 0], .75); layer(0, cutTop, cutEnd); if (!ceil && over) for (const [w, h, a] of [[.24, .05, .8], [.3, .09, .6]]) K.spot(x, Y - .01, Z + .015 - d, w, h, [0, 0, 0], a); } if (over || top || d > .02) layer(1, 0, over || d <= .02 ? 1 : cutEnd);
  }
  const RUSH = .2, look = { drop: person, rise: person };
  /** 결과 화면 뒤에 깔리는 멈춘 그림: 어둠 속 얼굴 */
  function still(cv, kind, img) { if (!img) return null; const M = MAN[kind], c = document.createElement("canvas"), g = c.getContext("2d"), s = Math.max(1, Math.round(cv.width / 150)); c.width = cv.width; c.height = cv.height; g.fillStyle = "#040505"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, COLS, ROWS, Math.round(c.width / 2 - 109 * s), Math.round(c.height * .3 - M.face * s), COLS * s, ROWS * s); g.fillStyle = "rgb(3 4 4/.42)"; g.fillRect(0, 0, c.width, c.height); return c; }
  return { fresh, start, never, cue, T, LATE, HOLE, RUSH, CUT, END, make, run, mesh, len, look, still, drag };
})();
