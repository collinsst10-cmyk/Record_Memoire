/**
 * 심야 승강기 — 내려가는 동안 창밖에 나오는 귀신(화면팀 21). 콜린스 「내려갈 때 뜨는 귀신들 다시 만들어. 전혀 안 무섭고 연출이 별로다」 2027-01-01
 * 서 있다가 지나가기만 하던 것(passby.js 의 외투 · 긴 생머리 · 기는 주민, jump.js 의 face · blink, 유리에 댄 얼굴)을 대신함. 규칙: 나온 것은 반드시 우리에게 무언가 함 · 앞에 조용한 틈 · 정체는 밝게 · 페이드 없음
 *   run    복도 끝에 등을 보이고 선 여자 → 돌아서서 전력으로 달려와 유리에 부딪힘. 그 순간 승강기가 걸려 멈칫함
 *   fall   창밖으로 사람이 떨어짐 → 승강기가 멎음 → 조용함 → 아래에서 손, 손, 얼굴이 기어올라 지붕으로 넘어감
 *   cling  지나가는 층에 선 여자. 층은 올라가는데 혼자 창 앞에 그대로 남음 → 입을 벌리고 유리에 달라붙음 → 등이 나갔다 켜지면 다음 층 저 끝에 서 있음
 *   crowd  등을 돌린 주민들 → 다음 층에 같은 사람들이 모두 이쪽을 봄 → 등이 나갔다 켜지면 모두 유리 앞(세 층 이상)
 *   spider 층 사이에 멎음 → 위에서 손톱 소리 → 머리부터 거꾸로 유리를 기어 내려옴 → 얼굴을 들이밀고 아래로 사라짐
 * 걸리는 초와 자리는 아래 T. 무작위는 부르는 쪽(ride.js 의 plan · make)에서만. 등이 나가는 것은 한 번에 .14초, 한 장면에 한두 번
 */
window.EV = window.EV || {};
EV.haunt = (function () {
  const S = EV.stage, st = S.st, cl = (v) => Math.max(0, Math.min(1, v)), ss = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, OFF = .14;
  const T = {
    run: { from: 9.5, sec: 1.3, hold: 1.05, again: .42 },                                          // 달려오는 거리(m) · 초 · 부딪힌 뒤 멈칫한 초 · 머리로 한 번 더 치는 때
    fall: { at: .58, body: .3, hand: [1.35, 1.8], face: 2.2, up: 3.0, roof: [3.35, 3.7], end: 4.15 },          // 모두 승강기가 멎은 뒤의 초
    cling: { turn: 1.2, bite: 1.38, sec: .45 },                                                     // 내려온 층 수: 고개를 움찔 · 달라붙음. sec 붙어 있는 초
    crowd: { off: .75, hold: 2.1, hits: [0, .22, .5, .62, .95] },
    spider: { at: .58, claw: [.55, .95, 1.2], step: [[1.45, .16], [1.62, .3], [2.05, .42], [2.17, .58]], face: 2.85, drop: 3.3, end: 3.95 },          // step [초, 머리가 창 위 끝에서 내려온 만큼(창 높이 비율)]
  };
  const KINDS = ["run", "fall", "cling", "crowd", "spider"], LONG = { crowd: 3 };                      // 몇 층 이상이어야 하는지(없으면 2)
  const LIT = [.1, .35, .7, .95, 1.2, 1.2], NONE = [0, 0, 0, 0, 0, 0];
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=7`; });
  const size = {};
  async function looks() {
    const [A, B, C, D, E, H] = await Promise.all(["sliver", "sliver-face", "crawl-reach", "drag", "pass-crawl", "glass-palm"].map(load)), put = (n, c) => { size[n] = c.width / c.height; S.put("h:" + n, c); }, one = (I) => mk(I.width, I.height, (g) => g.drawImage(I, 0, 0));
    put("stand", one(A)); put("gape", one(B)); put("climb", one(C)); put("dark", mk(4, 4, (g) => { g.fillStyle = "#020303"; g.fillRect(0, 0, 4, 4); }));
    put("body", mk(D.width, D.height, (g) => { g.translate(D.width / 2, D.height / 2); g.rotate(2.6); g.drawImage(D, -D.width / 2, -D.height / 2); }));
    /* 벽을 기어 내려오는 여자: 디딜 때마다 좌우를 바꿈. 들이미는 얼굴은 같은 사람의 가까운 그림 */
    for (const s of [0, 1]) put("sp" + s, mk(D.width, D.height, (g) => { g.translate(s ? D.width : 0, 0); g.scale(s ? -1 : 1, 1); g.drawImage(D, 0, 0); })); put("near", mk(E.width - 414, 570, (g) => g.drawImage(E, -414, 0)));
    put("palm", mk(226, 320, (g) => { g.drawImage(H, 0, 0, 226, 320); g.globalCompositeOperation = "multiply"; g.fillStyle = "#7f7f76"; g.fillRect(0, 0, 226, 320); g.globalCompositeOperation = "destination-in"; g.drawImage(H, 0, 0, 226, 320); }));
  }
  /* ---- 유리 위에 그리는 것: 값은 문의 실제 높이(m)와 창 너비 단위 ---- */
  const F = () => Math.min(1, S.KX * .72), pane = () => { const W = EV.fx.win(), a = W.z1 || S.TOP * .918, b = W.z0 || S.TOP * .3; return { x: W.x, w: W.w * S.KX, top: a, low: b, h: a - b }; };
  /** x 창 너비 단위의 가운데 · top 그림 위 끝의 높이(m) · h 그림의 높이(m) */
  const glass = (n, x, top, h, k = 1) => ({ n: "h:" + n, x, z: 1.4 + (top - h - 1.4) / F(), w: h * size[n] / F(), h: h / F(), k, a: 1 });
  const night = (a) => { const p = pane(); return [-1, 1].map((i) => ({ n: "h:dark", x: i * p.x, z: -1, w: .9, h: 5, k: 1, a })); };
  const fig = (who, rig, h, x, y, o) => Object.assign({ who, rig, h, x, y, step: 0, rv: 1, noLit: true, glow: 1.35, hold: true, ph: .25, amp: 0, on: false }, o), shake = (e, A = .02, w = 38, k = 8) => (e > 0 ? A * Math.exp(-e * k) * Math.sin(e * w) : 0);

  /** ride.js 의 make 가 부름. R 은 그쪽의 { G, road, go, lab } */
  function make(kind, from, n, R) {
    const { G, road, go } = R, soft = G.soft, side = Math.random() < .5 ? -1 : 1, M = EV.passby.map; for (let k = 1; k < n; k++) M[R.lab(k)] = "empty"; let hitAt = -9, off0 = -9;
    const hit = (k, x) => { hitAt = G.clock; EV.door.hit(G.clock, k, { x, soft }); G.jolt(soft ? .25 : k); G.buzz(soft ? 0 : 50); }, rock = () => { st.jy += shake(G.clock - hitAt, soft ? .006 : .02); }, off = () => G.clock - off0 < OFF;
    const on = (f) => async (me, w) => { const A = G.A, go1 = async (u) => { await w.till(u); return G.g === me && !me.over; }; return f(A, go1); };
    const A0 = (d, path, scene, run) => ({ event: kind, d, path, side, scene, run: on(run) });

    if (kind === "run") {
      const C = T.run, k = n - 1, r = road([[k, go(k) + .1, .12], [null, C.hold], [n, go(1)]]), [, H] = r.L, t0 = H.t + .1 - C.sec, f = fig("miss-b", "miss-b", 1.68, .05 * side, C.from);
      return A0(r.d, r.at, (P, u) => {
        const X = side * pane().x, e = u - t0, q = cl(e / C.sec), y1 = soft ? 2.4 : .1, hitU = u - H.t - .1; rock();
        if (k > 1 && u < t0) P[k - 1] = { light: LIT, figs: [f] };
        if (e <= 0) Object.assign(f, { who: "miss-b", y: C.from, x: .05 * side }); else if (q < 1) { const i = Math.floor(e / .125); Object.assign(f, { who: e < .2 ? "miss-run" : i % 2 ? "miss-r2a" : "miss-r2b", y: C.from + (y1 - C.from) * q * (.75 + .25 * q), x: .05 * side + (X - .05 * side) * ss(q) + .035 * (i % 2 ? 1 : -1) * (1 - q) }); f.glow = 1.2 + .7 * q; }
        else { Object.assign(f, { who: soft ? "miss-1" : "miss", y: y1 + (hitU > .2 && hitU < C.again ? .28 * Math.sin((hitU - .2) / (C.again - .2) * Math.PI) : 0), x: X, glow: 1.9 }); if (!soft) { f.loom = .5; f.tilt = .1 * side * ss((hitU - C.again) / .12); } }
        P[k] = { light: LIT, figs: [f] }; st.glass = null;
        if (!soft && hitU > 0) { const p = pane(), up = (r.at(u) - k) * (S.TOP + EV.door.GAP); if (up < S.TOP) st.glass = [-1, 1].map((s) => glass("palm", X + s * p.w * .36 / S.KX, p.top - p.h * (.34 + .03 * s) + up, .27, 1.05)); }
      }, async (A, at) => {
        if (!await at(t0)) return false; A.hush && A.hush(C.sec + C.hold); for (let i = 0; i < 5; i++) { if (!await at(t0 + .1 + i * .25)) return false; A.dash ? A.dash(C.from * (1 - i / 5), { shoe: "bare", x: side * .4 }) : A.step(2, { run: true }); }
        if (!await at(H.t + .1)) return false; A.stop(); if (!soft) { A.slam(2, .1, "slide"); hit(.9, side); if (!await at(H.t + .1 + C.again)) return false; A.slam(1, .15, "slide"); hit(.5, side); } if (!await at(H.t + C.hold)) return false; G.jolt(.5); A.rideOn(.3); return true; });
    }
    if (kind === "fall") {
      const C = T.fall, r = road([[n - 2 + C.at, go(n - 2 + C.at), .1], [null, soft ? 2.2 : C.end], [n, go(1.4)]]), [, H, DOWN] = r.L;
      return A0(r.d, r.at, (P, u) => {
        const p = pane(), e = u - H.t, L = [], b = (e + C.body) / C.body; rock(); st.cab = e > 0 && u < DOWN.t && !G.calm ? .68 : 1; if (b > 0 && b < 1) L.push(glass("body", side * p.x * .8, p.top + 1.5 - (p.h + 2.6) * b, 1.35, .95));
        if (!soft && e > C.hand[0] && e < C.up + .5) {
          const q = e < C.face ? 0 : ss((e - C.face) / .2), up = Math.max(0, e - C.up), rise = 9 * up * up, h = 1.95, top = p.low - .05 + (p.h * .9 + .05) * q + rise + (q >= 1 && !up ? .012 * Math.sin(e * 44) : 0);
          L.push(...night(.45)); if (q > 0) L.push(glass("climb", side * p.x * .95, top + .1, h, 1.5)); else [[-side, .23], [side, .27]].forEach(([s, v], i) => { const a = cl((e - C.hand[i]) / .07); if (a > 0) L.push(glass("palm", s * p.x + .03 * s, p.low + p.h * v * a, .3, .85)); });
        }
        st.glass = L.length ? L : null;
      }, async (A, at) => {
        if (!await at(H.t - .05)) return false; A.stop(); A.hush && A.hush(soft ? 2 : C.end); if (!await at(H.t + .06)) return false; A.slam(1, .5, "slide"); hit(soft ? .3 : .8, 0);
        if (!soft) { for (let i = 0; i < 2; i++) { if (!await at(H.t + C.hand[i])) return false; A.palm && A.palm(); hit(.3, i ? side : -side); } if (!await at(H.t + C.face)) return false; A.jump && A.jump("face"); hit(.7, side); if (!await at(H.t + C.up)) return false; A.claw && A.claw(.5, side * .4); for (let i = 0; i < 2; i++) { if (!await at(H.t + C.roof[i])) return false; A.inside && A.inside(i ? "roof1" : "roof2"); hit(i ? .2 : .45, 0); } }
        if (!await at(DOWN.t)) return false; G.jolt(.6); A.rideOn(.3); return true; });
    }
    if (kind === "cling") {
      const C = T.cling, r = road([[n, 1.9 + n * 1.05]]), when = (q) => { let u = 0; while (u < r.d && r.at(u) < q) u += .01; return u; }, t1 = when(C.turn), t2 = when(C.bite), t3 = t2 + (soft ? 0 : C.sec), h = 1.86;
      return A0(r.d, r.at, (P, u, q) => {
        const p = pane(), X = side * p.x, dz = Math.min(0, q - 1) * (S.TOP + EV.door.GAP); rock(); P[1] = { light: [.25, .4, .6, .8, 1, 1], figs: [] }; if (n > 2) P[2] = { light: LIT, figs: u > t3 ? [fig("sliver", "sliver", 1.86, .62 * -side, 4.6, { glow: 1.5 })] : [] };
        if (off()) { st.cab = .3; st.glass = night(1); return; } st.cab = 1; if (u >= t3) { st.glass = null; return; }
        if (u >= t2) { const e = u - t2, k = 1 - .35 * Math.exp(-e * 16), H = p.h * 1.3 * k; st.glass = night(.55).concat(glass("gape", X - side * .02 + .008 * Math.sin(e * 52), p.top - p.h * .36 + H * .28, H, 1.3)); return; }
        const j = u > t1 ? Math.floor((u - t1) * 16) % 3 - 1 : 0; st.glass = dz > -S.TOP ? [glass("stand", X + j * .012, h + dz + .05, h, 1.15)] : null;
      }, async (A, at) => {
        if (!await at(t1)) return false; A.hush && A.hush(t3 - t1 + .5); A.neck && A.neck(1.2, side * .4); if (!soft) { if (!await at(t2)) return false; A.jump && A.jump("face"); hit(.7, side); } if (!await at(t3)) return false; off0 = G.clock; A.snuff && A.snuff(0); await at(t3 + .5); return G.g != null; });
    }
    if (kind === "crowd") {
      const C = T.crowd, k = n - 1, r = road([[k, go(k) + .2], [null, C.hold], [n, go(1)]]), [, H, DOWN] = r.L, tb = H.t + C.off, W = [["park", "park", 1.76], ["nurse", "nurse", 1.66], ["hood", "hood", 1.74], ["guard", "guard", 1.74], ["jogger", "jogger", 1.64]];
      const FAR = [[-.62, 4.2], [.5, 3.5], [-.15, 5.6], [.75, 6.6], [-.9, 7.4]], NEAR = [[-1, .08], [1, .08], [-.1, 1.1], [1.45, 1.5], [-1.5, 1.7]];
      const set = (x, near, tilt) => W.map(([w, rig, h], i) => { const [a, y] = (near ? NEAR : FAR)[i], f = fig(w + x, rig, h, near ? a * pane().x : a * side, y, { glow: near ? (i < 2 ? 1.5 : 1) : 1.5, tilt: tilt * (i % 2 ? 1 : -1) }); if (near && i < 2) { f.loom = .15; EV.fx.hands(f, 1, { off: [0, 1].map((s) => .5 + .5 * Math.sin(G.clock * 21 + s * 3 + i * 1.7) > .55 ? 1 : 0) }); } return f; }).sort((a, b) => b.y - a.y);
      return A0(r.d, r.at, (P, u) => {
        rock(); const e = u - tb, dark = e >= 0 && e < OFF; P[k - 1] = { light: LIT, figs: set("-b", false, 0) }; P[k] = dark && !soft ? { light: NONE, figs: [] } : { light: e >= 0 && !soft ? [.5, .8, .9, .9, .8, .7] : LIT, figs: set("-x", e >= 0 && !soft, .1 * ss((u - H.t - .2) / .1)) }; st.cab = dark && !soft ? .3 : 1;
      }, async (A, at) => {
        if (!await at(H.t - .1)) return false; A.stop(); A.hush && A.hush(C.hold); if (!await at(H.t + .2)) return false; A.neck && A.neck(2.5, 0); if (!await at(tb)) return false; if (!soft) { A.snuff && A.snuff(0); for (let i = 0; i < C.hits.length; i++) { if (!await at(tb + OFF + C.hits[i])) return false; A.slam(i ? 0 : 2, .1, "slide"); A.palm && A.palm(); hit(i ? .35 : .8, i % 2 ? 1 : -1); } } if (!await at(DOWN.t)) return false; G.jolt(.5); A.rideOn(.3); return true; });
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
