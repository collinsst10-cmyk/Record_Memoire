/**
 * 심야 승강기 — 내려가는 동안 창밖에 나오는 귀신(화면팀 21). 콜린스 「내려갈 때 뜨는 귀신들 다시 만들어. 전혀 안 무섭고 연출이 별로다」 2027-01-01
 * 서 있다가 지나가기만 하던 것(passby.js 의 외투 · 긴 생머리 · 기는 주민, jump.js 의 face · blink, 유리에 댄 얼굴)을 대신함. 규칙: 나온 것은 반드시 우리에게 무언가 함 · 앞에 조용한 틈 · 정체는 밝게 · 페이드 없음
 *   run    앞 층에 서 있던 사람이 우리를 보고 뛰기 시작함 → 다음 층에서 이미 달려오고 있음 → 두 손으로 유리를 치고 붙잡음(승강기가 겨우 끌려 내려감) → 층이 올라가며 사라짐 → 지붕에 내려앉는 소리
 *   fall   누가 창밖으로 떨어짐 → 쿵, 승강기 밑에 매달림(승강기가 끌려 느려짐) → 손이 유리 아래에서 번갈아 짚으며 몸을 끌어올림 → 창 앞에서 소리 지르며 유리를 치고 → 지붕으로 기어오름. 몸은 승강기에 매달려 있어 층과 함께 올라가지 않음
 *   crowd  등을 돌린 주민들 → 승강기가 그 층을 느리게 지나는 동안 한꺼번에 홱 돌아서며 달려와 두 창을 가득 채움. 사람이라 한 층 안에서 끝남
 *   spider 층 사이에 멎음 → 위에서 손톱 소리 → 머리부터 거꾸로 유리를 기어 내려옴 → 얼굴을 들이밀고 아래로 사라짐
 * 걸리는 초와 자리는 아래 T. 무작위는 부르는 쪽(ride.js 의 plan · make)에서만. 등이 나가는 것은 한 번에 .14초, 한 장면에 한두 번
 */
window.EV = window.EV || {};
EV.haunt = (function () {
  const S = EV.stage, st = S.st, cl = (v) => Math.max(0, Math.min(1, v)), ss = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, OFF = .14;
  const T = {
    run: { v: .72, slow: .13, hold: 1.05, pound: .62, stand: 5.2, see: -.3, from: 9.2, sec: 1.8, at: -.03, roof: .9, glow: 1.5, who: "mask" },          // v 승강기 빠르기(층/초) · 붙잡힌 동안의 빠르기(비율)와 초 · 한 번 더 내리치는 때 · 앞 층에서 서 있는 자리(m) · 우리를 알아보는 때(그 층이 맞기 전 층 수) · 달려오는 거리와 초 · 부딪히는 때 · 지붕에 내려앉는 때(층 수)
    fall: { v: .72, slow: .2, hold: 4, soft: 1.3, at: .42, drop: .36, hand: .5, step: .25, up: .22, stay: 1.05, slam: [.38, .72], go: .17, leap: .42, roof: [.3, .62] },          // at 이만큼 내려왔을 때 쿵 · drop 창을 지나 떨어지는 초 · hand 쿵 뒤 첫 손 · step 한 번 당겨 오르는 초와 up 그 높이(m) · stay 창 앞에서 들여다보는 초와 slam 유리를 치는 때 · go · leap 지붕으로 오를 때의 step · up · roof 지붕에 닿는 소리
    crowd: { v: .72, near: .23, lead: .66, slow: .13, hold: 1.5, at: .05, sec: .52, spin: .34, go: .5, hits: [.3, .52, .68, .95, 1.1, 1.32] },          // near 그 층에 다가가며 느려진 빠르기(층/초) · lead 몇 층 앞에서부터 느려지는지 · spin 돌아서는 초 · go 돌다가 이만큼에서 뛰기 시작 · sec 뛰어오는 초 · hits 첫 부딪힘 뒤 유리를 치는 때
    spider: { at: .58, claw: [.55, .95, 1.2], step: [[1.45, .16], [1.62, .3], [2.05, .42], [2.17, .58]], face: 2.85, drop: 3.3, end: 3.95 },          // step [초, 머리가 창 위 끝에서 내려온 만큼(창 높이 비율)]
  };
  /** run 의 사람. near [가까운 그림, 높이 m, 위 끝 m, 가운데에서 비낀 만큼]: 유리에 닿은 뒤의 한 장(팔까지 이어진 그림) · k 밝기 */
  /* 달려오는 사람. who 온몸 그림 · near 코앞 그림(같은 사람): h 높이 · top 위 끝의 높이(m, 유리에 붙었을 때) · from 이 거리부터 온몸 대신 씀 · hand 손이 오르내리는 폭(그림의 점) · jaw 턱이 더 벌어지는 만큼 */
  const LOOK = { mask: { who: "mask-run", rig: "mask", h: 1.68, near: { pic: "mask", h: 1.12, top: 1.7, from: 1.5, k: .95, hand: 105, jaw: 46 } } };
  const KINDS = ["run", "fall", "crowd", "spider"], LONG = {};                      // 몇 층 이상이어야 하는지(없으면 2)
  const LIT = [.1, .35, .7, .95, 1.2, 1.2], NONE = [0, 0, 0, 0, 0, 0];
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=7`; });
  const size = {};
  /* 코앞 그림을 살아 움직이게: 열마다 아래위로 밀어 두 손이 따로 오르내리고 턱이 벌어짐, 줄마다 옆으로 밀어 고개를 흔듦. 자른 자리가 없어 이음매가 없음 */
  let NEAR = null, c1 = null, c2 = null;
  function pose(l, r, jaw, sway) {
    const W = NEAR.width, H = NEAR.height, D = 3; if (!c1) { c1 = mk(W, H, () => 0); c2 = mk(W, H, () => 0); } const a = c1.getContext("2d"), b = c2.getContext("2d"), R = Math.round; a.imageSmoothingEnabled = b.imageSmoothingEnabled = false; a.clearRect(0, 0, W, H); b.clearRect(0, 0, W, H);
    for (let x = 0; x < W; x += D) {
      const dy = R(l * ss((150 - x) / 95) + r * ss((x - W + 150) / 95)), j = R(jaw * ss(Math.min(x - 165, 385 - x) / 45)); if (!j) { a.drawImage(NEAR, x, 0, D, H, x, dy, D, H); continue; }
      a.drawImage(NEAR, x, 0, D, 212, x, 0, D, 212); a.drawImage(NEAR, x, 212, D, 138, x, 212, D, 138 + j); a.drawImage(NEAR, x, 350, D, 250, x, 350 + j, D, 250 - j); a.drawImage(NEAR, x, 600, D, H - 600, x, 600, D, H - 600);
    }
    for (let y = 0; y < H; y += D) b.drawImage(c1, 0, y, W, D, R(sway * ss((430 - y) / 260)), y, W, D); S.patch("h:mask", c2);
  }
  /* 기어오르는 몸(그림 who/climber, 굽는 법 scripts/elevator/climber.py). 소매의 길이만 늘었다 줄어, 손은 유리에 붙은 채 몸이 끌려 올라감. arms [[어깨에서 손까지 m, 안쪽으로 기운 각도]] 왼 · 오른 · jaw 턱 · tilt 고개 · big 얼굴을 들이민 만큼 */
  const CW = 700, CH = 1290, CY = 480, DOT = 574, SHY = CY + 60; let CLIMB = null, c3 = null;
  function limbs(arms, jaw, tilt, big = 1) {
    if (!c3) c3 = mk(CW, CH, () => 0); const g = c3.getContext("2d"), R = Math.round, X0 = CW / 2 - 151; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.imageSmoothingEnabled = false; g.drawImage(CLIMB, 0, 0, 322, 811, X0, CY, 322, 811);
    arms.forEach(([m, a], s) => { const len = R(Math.max(70, Math.min(400, m * DOT - 50))); g.setTransform(s ? -1 : 1, 0, 0, 1, X0 + (s ? 250 : 54), SHY); g.rotate(a); g.drawImage(CLIMB, 427, 0, 84, 119, -44, -len - 92, 84, 119); g.drawImage(CLIMB, 322, 0, 105, 526, -56, -len, 105, len + 34); });
    const j = R(26 * jaw); g.setTransform(1, 0, 0, 1, X0 + 151, CY + 30); g.rotate(tilt); g.scale(big, big); g.drawImage(CLIMB, 511, 0, 150, 152, -75, -185, 150, 152); g.drawImage(CLIMB, 511, 152, 150, 65, -75, -33, 150, 65 + j); return c3;
  }
  async function looks() {
    const [A, D, E] = await Promise.all(["climber", "drag", "pass-crawl"].map(load)), put = (n, c) => { size[n] = c.width / c.height; S.put("h:" + n, c); }, one = (I) => mk(I.width, I.height, (g) => g.drawImage(I, 0, 0));
    NEAR = await load("../pounce/mask"); put("mask", one(NEAR));
    CLIMB = A; put("climber", one(limbs([[.6, .1], [.45, .1]], .6, .1))); put("faller", mk(CW, CH, (g) => { g.translate(CW / 2, CH / 2); g.rotate(Math.PI + .16); g.drawImage(c3, -CW / 2, -CH / 2); })); put("dark", mk(4, 4, (g) => { g.fillStyle = "#020303"; g.fillRect(0, 0, 4, 4); }));
    /* 벽을 기어 내려오는 여자: 디딜 때마다 좌우를 바꿈. 들이미는 얼굴은 같은 사람의 가까운 그림 */
    for (const s of [0, 1]) put("sp" + s, mk(D.width, D.height, (g) => { g.translate(s ? D.width : 0, 0); g.scale(s ? -1 : 1, 1); g.drawImage(D, 0, 0); })); put("near", mk(E.width - 414, 570, (g) => g.drawImage(E, -414, 0)));
  }
  /* ---- 유리 위에 그리는 것: 값은 문의 실제 높이(m)와 창 너비 단위 ---- */
  const F = () => Math.min(1, S.KX * .72), pane = () => { const W = EV.fx.win(), a = W.z1 || S.TOP * .918, b = W.z0 || S.TOP * .3; return { x: W.x, w: W.w * S.KX, top: a, low: b, h: a - b }; };
  /** x 창 너비 단위의 가운데 · top 그림 위 끝의 높이(m) · h 그림의 높이(m) */
  const glass = (n, x, top, h, k = 1) => ({ n: "h:" + n, x, z: 1.4 + (top - h - 1.4) / F(), w: h * size[n] / F(), h: h / F(), k, a: 1 });
  const night = (a) => { const p = pane(); return [-1, 1].map((i) => ({ n: "h:dark", x: i * p.x, z: -1, w: .9, h: 5, k: 1, a })); };
  const fig = (who, rig, h, x, y, o) => Object.assign({ who, rig, h, x, y, step: 0, rv: 1, noLit: true, glow: 1.35, hold: true, ph: .25, amp: 0, on: false }, o), shake = (e, A = .02, w = 38, k = 8) => (e > 0 ? A * Math.exp(-e * k) * Math.sin(e * w) : 0);

  /** 달리던 승강기가 q0 에서 붙잡혀 C.hold 초 동안 겨우 끌려 내려가다 풀림. 멈추지는 않음. C.near 가 있으면 C.lead 층 앞에서부터 그 빠르기로 느려짐(ease 그때). { d, at(u), grab 붙잡힌 때 } */
  function haul(n, q0, C) {
    const HZ = 1 / 120, K = [0], lo = C.v * C.slow, near = C.near || C.v; let q = 0, t = 0, grab = 0, ease = 0; const B = C.v * .95 / 2, mix = (a, b, x) => a + (b - a) * x;
    for (; q < n - .0005 && t < 30; t += HZ) { let v = C.v * ss(t / .8); if (C.near && q >= q0 - C.lead && !ease) ease = t; if (ease) v = mix(v, near, ss((t - ease) / .5)); if (q >= q0 && !grab) grab = t; if (grab) { const e = t - grab; v = e < C.hold ? mix(near, lo, Math.min(1, e / .09)) : mix(lo, C.v, ss((e - C.hold) / .3)); } const left = n - q; if (left < B) v = Math.min(v, Math.max(.02, C.v * Math.sqrt(left / B))); q = Math.min(n, q + v * HZ); K.push(q); }
    K.push(n); const N = K.length - 1; return { d: N * HZ, grab, ease, at: (u) => { const x = Math.max(0, Math.min(N, u / HZ)), i = Math.floor(x); return K[i] + (K[Math.min(N, i + 1)] - K[i]) * (x - i); } };
  }
  /** ride.js 의 make 가 부름. R 은 그쪽의 { G, road, go, lab } */
  function make(kind, from, n, R) {
    const { G, road, go } = R, soft = G.soft, side = Math.random() < .5 ? -1 : 1, M = EV.passby.map; for (let k = 1; k < n; k++) M[R.lab(k)] = "empty"; let hitAt = -9, off0 = -9;
    const hit = (k, x) => { hitAt = G.clock; EV.door.hit(G.clock, k, { x, soft }); G.jolt(soft ? .25 : k); G.buzz(soft ? 0 : 50); }, rock = () => { st.jy += shake(G.clock - hitAt, soft ? .006 : .02); }, off = () => G.clock - off0 < OFF;
    const on = (f) => async (me, w) => { const A = G.A, go1 = async (u) => { await w.till(u); return G.g === me && !me.over; }; return f(A, go1); };
    const A0 = (d, path, scene, run) => ({ event: kind, d, path, side, scene, run: on(run) });

    if (kind === "run") {          // 승강기는 한 번도 멈추지 않음. 몸이 움직인 만큼만 보이고, 사라지는 것은 층이 올라가서
      const C = T.run, k = n - 1, r = haul(n, k + C.at, C), tk = r.grab, when = (q) => { let u = 0; while (u < r.d && r.at(u) < q) u += .01; return u; }, LEN = S.TOP + EV.door.GAP, E0 = 1.9, lane = (y) => side * EV.fx.win().x * (E0 + y) / E0;          // lane: 그 거리에서 창 한쪽의 한가운데로 보이는 자리. 달려오는 동안 문틀 뒤로 숨지 않음
      const gait = EV.gait.dart({ from: C.from, time: C.sec }), first = EV.gait.dart({ from: C.stand, time: C.sec * .9 }), t1 = k > 1 ? when(k - 1 + C.see) : 0, t0 = tk - C.sec, tr = when(k + C.roof), K = LOOK[C.who], man = () => fig(K.who, K.rig, K.h, 0, 9, { hand: K.hand, noLit: false, glow: C.glow, step: null }), a = man(), b = man();
      const press = (m, o) => { EV.fx.hands(b, m, Object.assign({ at: side > 0 ? [[-.05, .1, -.16], [.07, -.2, .22]] : [[-.07, -.2, -.22], [.05, .1, .16]] }, o)); if (b.palms) for (const h of b.palms) h.k *= .8; };          // 한 손은 위, 한 손은 아래: 두 손이 얼굴을 가리지 않음
      const N = K.near, near = (y, p) => { const g = (1.9 + .1) / (1.9 + y); pose(p.l, p.r, N.jaw * p.jaw, p.sway); b.palms = null; b.noArm = true; const h = N.h * g * (p.big || 1); st.glass = [glass(N.pic, side * EV.fx.win().x, 1.4 + (N.top - 1.4) * g + (p.up || 0) + (h - N.h * g) * .3, h, N.k * (.55 + .45 * ss((g - .6) / .4)))]; };          // 눈높이 1.4m 를 가운데로 거리만큼 커짐: 온몸에서 코앞 그림으로 넘어갈 때 크기가 튀지 않음
      const KEY = ["y", "ph", "amp", "run", "crouch", "pitch", "lean", "tilt", "style"], put = (f, p) => { for (const c of KEY) f[c] = p[c]; };
      return Object.assign(A0(r.d, r.at, (P, u, q) => {
        rock(); st.glass = null; const e = u - tk;
        if (k > 1) { const v = u - t1; if (v <= 0) Object.assign(a, { y: C.stand, x: lane(C.stand), amp: 0, step: 0, tilt: .1 * side * ss((v + .25) / .2) }); else { put(a, first(v)); a.step = null; a.x = lane(a.y); } P[k - 1] = { light: LIT, figs: [a] }; }
        if (e < 0 || soft) { put(b, gait(Math.max(0, u - t0))); if (soft) b.y = Math.max(2.2, b.y); b.x = lane(Math.max(0, b.y)); if (!soft) { const m = ss((1.7 - b.y) / 1.2); if (N && b.y < N.from) { const c = 1 - b.y / N.from; near(Math.max(.1, b.y), { up: (q - k - C.at) * LEN + .2 * (1 - c), l: -N.hand * ss(c * 2), r: -N.hand * .8 * ss(c * 2), jaw: .15 + .3 * c, sway: 12 * Math.sin(u * 20) }); } else if (m > .02) press(m, { off: [1, 1] }); } }
        else {          /* 부딪힘 → 손은 유리에 붙은 채 층만 올라감: 손이 유리를 긁으며 끌려 올라가고, 눈을 놓치지 않으려고 몸을 낮춤 */
          const up = Math.max(0, q - k - C.at) * LEN, back = .09 * Math.sin(Math.min(1, e / .3) * Math.PI), v = e - C.pound, wind = v > -.3 && v < 0 ? (v < -.07 ? ss((v + .3) / .18) : -v / .07) : 0, off = v > -.3 && v < 0 ? 1 : 0, s = side > 0 ? 1 : 0, two = (x) => s ? [0, x] : [x, 0];
          const z = gait(C.sec), m = Math.exp(-e * 13), to = { y: .1 + back, run: 0, amp: 0, pitch: .1 * ss((e - .25) / .4), lean: .03 * side * Math.sin(e * 5), crouch: .1 * ss(e / .3), tilt: .07 * side * Math.exp(-e * 8) * Math.sin(e * 26) + .17 * side * ss((e - .22) / .35) };          // m: 달려온 몸이 부딪힌 몸으로 이어지는 만큼(한 장 만에 바뀌지 않게)
          for (const c in to) b[c] = to[c] + (z[c] - to[c]) * m; Object.assign(b, { x: lane(0), neck: -.03 * ss((e - .2) / .4), breath: .014 * Math.sin(e * 11), loom: .1 * (1 - m) });
          press(1, { off: two(off), wind: two(wind), drop: Math.min(.5, up * .6), k: 1 });
          if (N) { const hit = v > 0 ? v : e, j = Math.exp(-hit * 9) * Math.sin(hit * 34), drag = Math.min(95, up * 780 / N.h), up1 = (i) => off && i !== s ? -N.hand * wind : drag; near(.1, { up, l: up1(0), r: up1(1), jaw: .55 + .45 * Math.exp(-hit * 3) + .1 * Math.sin(e * 31), sway: 15 * side * Math.sin(e * 15) * ss(e / .12) * (1 - .5 * ss((e - 1) / .5)) - 14 * side * wind, big: 1 + .035 * j - .05 * wind }); b.y = .2; }
        }
        P[k] = { light: LIT, figs: N && e < 0 && !soft && b.y < N.from ? [] : [b] }; const t = u - tr; st.cab = t > 0 && t < .5 && !G.calm && !soft ? (t < .07 || t > .16 && t < .2 ? .35 : .8) : 1;
      }, async (A, at) => {
        const steps = async (from, y0, y1, sec, n) => { for (let i = 0; i < n; i++) { if (!await at(from + i * sec / n)) return false; A.dash ? A.dash(y0 + (y1 - y0) * i / n, { shoe: "shoe", x: side * .3 }) : A.step(2, { run: true }); } return true; };
        if (k > 1 && !await steps(t1 + .1, C.stand, C.stand - 3.2, .75, 4)) return false; if (!await steps(Math.max(t0 + .1, t1 + .95), C.from, 0, tk - Math.max(t0 + .1, t1 + .95) - .05, 6)) return false; if (!await at(tk)) return false;
        if (!soft) { A.slam(2, .1, "noface"); A.palm && A.palm(); hit(.9, side); A.leave && A.leave(C.who, 0); if (!await at(tk + .2)) return false; A.claw && A.claw(.9, side * .4); if (!await at(tk + C.pound)) return false; A.slam(1, .15, "noface"); hit(.55, side); if (!await at(tk + C.hold)) return false; G.jolt(.5); if (!await at(tr)) return false; A.inside && A.inside("roof1"); hit(.7, 0); } return true; }), { k });
    }
    if (kind === "fall") {
      const C = T.fall, r = haul(n, C.at, { v: C.v, slow: C.slow, hold: soft ? C.soft : C.hold }), tk = r.grab, p = pane(), REACH = .45, M1 = [], X = side * p.x;
      /* 손 · 몸이 움직이는 차례: [때, 손(0 왼 · 1 오른), 몸이 오를 높이, 걸리는 초]. 손을 먼저 짚고 그 손으로 몸을 당김 */
      let z = p.low - .57, t = tk + C.hand; const Z0 = z, ZL = p.low + p.h * .52, n1 = Math.round((ZL - z) / C.up); for (let i = 0; i < n1; i++) { z = Z0 + (ZL - Z0) * (i + 1) / n1; M1.push([t, i % 2, z, C.step]); t += C.step; }
      const tl = t, t2 = tl + C.stay; t = t2; for (let i = 0; z < p.top + 1.3; i++) { z += C.leap; M1.push([t, (n1 + i) % 2, z, C.go]); t += C.go; } const te = t;
      const at3 = (u) => {          // 그때의 몸 높이와 두 손 높이(m)
        let y = Z0; const h = [Z0 + .2, Z0 + .2]; for (const [a, s, to, d] of M1) { const e = (u - a) / d; if (e <= 0) break; const g = to + REACH; h[s] += (g - h[s]) * ss(e / .42); y += (to - y) * ss((e - .36) / .64); } return { y, h };
      };
      return A0(r.d, r.at, (P, u) => {
        const e = u - tk, L = []; rock(); st.cab = e > 0 && u < te + .6 && !G.calm ? .8 : 1; const f = (e + C.drop) / C.drop;
        if (f > 0 && f < 1.25) L.push(Object.assign(glass("faller", X, p.top + 2.3 - (p.h + 2.9) * (.55 * f + .45 * f * f), CH / DOT, .85)));
        if (!soft && e > C.hand && u < te) {
          const b = at3(u), q = u - tl, in1 = q > 0 && u < t2, hs = C.slam.filter((a) => q >= a).pop(), nx = C.slam.find((a) => a > q), w = in1 && nx != null && nx - q < .26 ? (nx - q < .07 ? (nx - q) / .07 : ss((.26 - nx + q) / .17)) : 0, v = q - (hs == null ? 0 : hs), hit = in1 ? Math.exp(-v * 9) * Math.sin(v * 36) : 0, s = side < 0 ? 1 : 0; if (in1) b.y += .012 * Math.sin(q * 23) - .03 * w + .012 * hit;
          const jaw = u < tl - .2 ? .1 : in1 ? ss((q + .2) / .3) + .15 * Math.sin(q * 33) : .6, out = in1 ? ss(q / .2) * (1 - ss((q - C.stay + .2) / .2)) : 0, arm = (i) => { const m = b.h[i] - b.y; return i === s ? [m + (.58 + .12 * w - m) * out, .2 - (.74 - .2 * w) * out] : [m, .2]; };          // 안쪽 손은 가운데 문틀 너머 옆 창을 침
          limbs([arm(0), arm(1)], jaw, in1 ? .13 * Math.sin(q * 17) * ss(q / .15) : .07 * Math.sin(u * Math.PI / C.step), 1 + (in1 ? .1 * ss(q / .15) + .05 * hit : 0)); S.patch("h:climber", c3); L.push(glass("climber", X, b.y + SHY / DOT, CH / DOT, 1));
        }
        st.glass = L.length ? L : null;
      }, async (A, at) => {
        if (!await at(tk - C.drop - .1)) return false; A.hush && A.hush(soft ? 1.5 : 1.2); if (!await at(tk)) return false; A.slam(1, .4, "slide"); hit(soft ? .3 : .9, 0); if (soft) return true;
        for (const [a, s, , d] of M1.filter((m) => m[0] < tl)) { if (!await at(a + d * .4)) return false; A.palm && A.palm(); hit(.25, s ? 1 : -1); } if (!await at(tl)) return false; A.jump && A.jump("face"); hit(.5, side);
        for (const a of C.slam) { if (!await at(tl + a)) return false; A.slam(0, .15, "slide"); A.palm && A.palm(); hit(.6, side); } if (!await at(t2)) return false; A.claw && A.claw(.6, side * .4); for (const [a, s, , d] of M1.filter((m) => m[0] >= t2)) { if (!await at(a + d * .4)) return false; A.palm && A.palm(); hit(.2, s ? 1 : -1); }
        for (let i = 0; i < 2; i++) { if (!await at(te + C.roof[i])) return false; A.inside && A.inside(i ? "roof1" : "roof2"); hit(i ? .25 : .5, 0); } return true; });
    }
    if (kind === "crowd") {          // 모두 등을 돌리고 가만히 서 있다가, 승강기가 그 층을 느리게 지나는 동안 한꺼번에 홱 돌아서며 달려와 두 창을 가득 채움. 승강기는 멈추지 않음
      const C = T.crowd, k = n - 1, r = haul(n, k + C.at, C), tk = r.grab, when = (q) => { let u = 0; while (u < r.d && r.at(u) < q) u += .01; return u; }, LEN = S.TOP + EV.door.GAP, w0 = tk - C.sec - C.spin * C.go;
      /* [뒷모습, 그 몸, 앞모습, 몸, 키, 선 자리(창 가운데에서), 거리, 유리까지 가는 쪽(없으면 뒤에서 기웃거림), 늦는 초] */
      const W = [["mover-b", "mover-b", "gasp", "gasp", 1.74, -.1, 2.7, side, 0], ["guard-b", "guard", "guard-z", "guard-x", 1.76, .12, 3, -side, .13], ["jogger-b", "jogger-b", "jogger-x", "jogger-x", 1.68, .2, 4.2, side, .22], ["hood-b", "hood", "hood-x", "hood-x", 1.78, -.16, 4.6, -side, .3]].map(([bw, br, fw, fr, h, dx, y2, s, late], i) => ({ bw, br, fw, fr, h, dx, y2, s, late, i, front: i < 2, end: [.1, .1, .75, 1.5][i], run: EV.gait.dart({ from: y2 - (i < 2 ? 0 : [.75, 1.5][i - 2]), time: C.sec + late * .3, R: () => .5 }) }));
      const lane = (s, y, dx) => (s * EV.fx.win().x + dx) * (1.9 + y) / 1.9, back = (p, y, tilt) => fig(p.bw, p.br, p.h, lane(p.s, y, p.dx * .5), y, { glow: 1.5, style: { face: -1 }, step: 0, tilt, breath: .004 * Math.sin(G.clock * 2 + p.i) });
      const KEY = ["y", "ph", "amp", "run", "crouch", "pitch", "lean", "tilt", "style"], who = W.map((p) => fig(p.fw, p.fr, p.h, 0, p.y2, { noLit: false, glow: 1.5, step: null, hand: "park" }));
      return Object.assign(A0(r.d, r.at, (P, u, q) => {
        rock(); st.cab = 1;
        const L = W.map((p) => {
          const f = who[p.i], a = u - w0 - p.late, sp = cl(a / C.spin), yaw = Math.PI * ss(sp), g = a - C.spin * C.go; if (a <= 0) return back(p, p.y2, 0);
          const z = p.run(Math.max(0, Math.min(g, p.run.total))), hit = C.sec + p.late * .3, e = g - hit; for (const c of KEY) f[c] = z[c]; const off = p.front ? 0 : p.end, y = Math.max(soft ? 2.2 : p.end, z.y + off);
          f.y = y; f.style = z.style; f.who = p.fw; f.rig = p.fr; f.palms = null; f.noArm = false; f.yaw = 0;
          if (sp < 1) { const fr = yaw > Math.PI / 2; f.yaw = (fr ? yaw - Math.PI : yaw) * (p.i % 2 ? -1 : 1); if (!fr) { f.who = p.bw; f.rig = p.br; f.style = { face: -1 }; f.run = 0; f.pitch = 0; } f.tilt = z.tilt * sp; }
          let x = p.dx * .5 * cl(y / p.y2); if (!p.front) x += p.s * (p.i === 3 ? -.2 : .2) * (1 - cl((y - p.end) / 2));
          if (e > 0 && !soft) {          /* 부딪힌 몸: 앞의 둘은 두 손으로 번갈아 치고, 뒤의 둘은 어깨 너머로 기웃거림 */
            const m = Math.exp(-e * 13), b = C.hits.filter((t, i) => i % 2 === p.i % 2 && e >= t).pop(), h = e - (b || 0), to = { y: p.end + (p.front ? .05 * Math.exp(-h * 9) * Math.sin(h * 30) : 0), run: 0, amp: 0, pitch: .08, lean: (p.front ? .02 : .06) * Math.sin(e * 6 + p.i), crouch: p.front ? .09 * ss(e / .3) : 0, tilt: (p.front ? .12 : .24) * (p.i === 1 || p.i === 2 ? -1 : 1) * side * ss(e / .3) + .06 * Math.sin(e * 17 + p.i) };
            for (const c in to) f[c] = to[c] + ((c === "y" ? y : z[c]) - to[c]) * m; f.loom = p.front ? .1 * (1 - m) : 0; f.breath = .014 * Math.sin(e * 11);
          }
          if (p.front && !soft) { const rise = ss((1.7 - f.y) / 1.2); if (rise > .02) { const wave = (s) => { if (e < 0) return 1; const nx = C.hits.find((t, i) => i % 2 === p.i % 2 && (i >> 1) % 2 === s && t > e), d = nx == null ? 9 : nx - e; return d < .07 ? d / .07 : d < .26 ? ss((.26 - d) / .15) : 0; }, v = [wave(0), wave(1)]; EV.fx.hands(f, rise, { at: p.s > 0 ? [[-.05, .1, -.16], [.07, -.2, .22]] : [[-.07, -.2, -.22], [.05, .1, .16]], off: e < 0 ? [1, 1] : v.map((a) => (a > 0 ? 1 : 0)), wind: e < 0 ? [0, 0] : v, drop: e < 0 ? 0 : Math.min(.5, Math.max(0, q - k - C.at) * LEN * .6), k: 1 }); if (f.palms) for (const h of f.palms) h.k *= .8; } }
          f.x = lane(p.s, Math.max(0, f.y), x); return f;
        });
        P[k] = { light: LIT, figs: L.sort((a, b) => b.y - a.y) };
      }, async (A, at) => {
        if (!await at(r.ease)) return false; G.jolt(.3); A.neck && A.neck(.5, 0); if (!await at(w0)) return false; A.neck && A.neck(.35, side * .3);
        for (let i = 0; i < 5; i++) { if (!await at(w0 + C.spin * C.go + .06 + i * .1)) return false; A.dash ? A.dash(2.7 - i * .5, { shoe: i % 2 ? "snk" : "shoe", x: (i % 2 ? -side : side) * .3 }) : A.step(2, { run: true }); } if (!await at(tk)) return false; if (soft) return true;
        A.slam(2, .1, "slide"); A.palm && A.palm(); hit(.9, side); if (!await at(tk + .17)) return false; A.slam(1, .15, "slide"); A.palm && A.palm(); hit(.6, -side);
        for (let i = 0; i < C.hits.length; i++) { if (!await at(tk + C.hits[i])) return false; A.palm && A.palm(); if (i % 2) A.slam(0, .3, "slide"); hit(.3, i % 2 ? -side : side); } if (!await at(tk + C.hold)) return false; G.jolt(.5); A.claw && A.claw(.6, side * .4); return true; }), { k });
    }
    /* spider */
    const C = T.spider, k = Math.max(1, n - 1) - 1 + C.at, r = road([[k, go(k), .2], [null, C.end], [n, go(n - k)]]), [, H, DOWN] = r.L, N = C.step.length;
    return A0(r.d, r.at, (P, u) => {
      const p = pane(), e = u - H.t; rock(); st.cab = e > 0 && u < DOWN.t && !G.calm ? .68 : 1; st.glass = null; if (e < C.step[0][0] || e > C.drop + .3 || u < H.t) return;
      const i = C.step.filter((s) => e >= s[0]).length, [t1, v1] = C.step[i - 1], v0 = i > 1 ? C.step[i - 2][1] : 0, v = v0 + (v1 - v0) * cl((e - t1) / .07), q = soft ? 0 : e - C.face, d = Math.max(0, e - C.drop), fall = 16 * d * d;
      if (q > 0) { const k = 1 - .3 * Math.exp(-q * 18), h = p.h * 2 * k; st.glass = night(.6).concat(glass("near", side * p.x - .11 * h * size.near / F(), p.top - p.h * .42 + h * .22 - fall + .012 * Math.sin(e * 48), h, 1.3)); return; }          // 눈이 창 한가운데 오게
      st.glass = night(.35).concat(glass("sp" + i % 2, side * p.x * .8, p.top - p.h * v + p.h * .62 * .75 - fall, p.h * .75, 1.7));
    }, async (A, at) => {
      if (!await at(H.t - .1)) return false; A.stop(); A.slam(0, .5, "slide"); A.hush && A.hush(C.end); G.jolt(.8); for (const t of C.claw) { if (!await at(H.t + t)) return false; A.claw && A.claw(2.5, side * .2); }
      for (let i = 0; i < N; i++) { if (!await at(H.t + C.step[i][0])) return false; A.claw && A.claw(.8, side * .4); hit(.12, side); } if (!soft) { if (!await at(H.t + C.face)) return false; A.jump && A.jump("face"); hit(.7, side); } if (!await at(H.t + C.drop + .25)) return false; A.slam(0, .6, "slide"); if (!await at(DOWN.t)) return false; G.jolt(.6); A.rideOn(.3); return true; });
  }
  return { looks, make, KINDS, LONG, T };
})();
