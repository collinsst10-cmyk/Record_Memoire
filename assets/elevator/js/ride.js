/**
 * 심야 승강기 — 여러 층을 한 번에 내려가는 동안 생기는 일(화면팀 21). 콜린스 「여러층 내려가기도 하고. 내려가면서 이벤트 발생하는경우도 만들자」 2026-12-31
 * 두 층 이상 내려가는 길에서만. 창밖의 귀신 다섯(run · fall · cling · crowd · spider)은 js/haunt.js, 모든 난이도. 여기 있는 call 은 EV.EASY.ride.on 이 true 인 난이도에서만(노말은 false)
 *   call  누르지 않은 층 단추가 켜지고 그 층에 섬 → 복도 끝에서 달려와 두 손이 문을 벌림: 두드려 닫음(손자국 신호, js/fight.js 의 EV.mash). 못 닫으면 생명력 한 칸. 때로는 아무도 없음
 * 이벤트가 없는 긴 길은 더 빨리 지나감(다음에 무엇이 올지 모르게). 글 · 화살표 없음. 새 그림 · 새 소리 없음
 * 무작위는 plan · make 에서만(Math.random). 화면 크기는 쓰지 않음 → 함께 하기에서 두 휴대폰이 같음
 */
window.EV = window.EV || {};
EV.ride = (function () {
  const T = {
    most: 4, gap: 2, first: 3,                                              // 한 판에 많아야 · 이벤트 사이에 둘 길 · 몇 번째 층부터
    quick: [1.4, .42, 3],                                                    // 이벤트 없는 긴 길: 초 + 층마다, 길어도 3초(콜린스 「너무 지루해도 안되긴함」)
    pace: [.9, .65],                                                          // 이벤트 있는 길에서 움직일 때: 초 + 층마다
    call: { key: .35, wait: 1.45, seen: .3, dash: .75, none: 1.7, open: .34, sec: 3.8, first: 1.6, n: 11, easy: 7, soft: .7 },          // key 길의 어디쯤에서 단추가 켜지는지 · open 처음 벌어진 틈(0~1) · sec 막을 시간 · n 두드릴 횟수
  };
  const cl = (v) => Math.max(0, Math.min(1, v)), st = EV.stage.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, pick = (a) => a[Math.floor(Math.random() * a.length)], mix = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);
  const LOOK = { noface: ["park-x", "park", 1.76], grin: ["grin-wide", "grin-wide", 1.72] }, WHO = Object.keys(LOOK), body = (k) => ({ kind: k, who: LOOK[k][0], rig: LOOK[k][1], h: LOOK[k][2], human: false, slow: true }), HANDS = /M:(tentacle|pry|limbs|clump)|X:(moth|hair)|^[NZB]:/;
  let G = null; const on = () => !!(EV.EASY.ride && EV.EASY.ride.on), live = (me) => G.g === me && !me.over;

  /** 판을 시작할 때. num 서는 층들 · from 출발 층 · busy(i) 그 길에 다른 연출이 있음 · list 층마다 할 일 → { i: 종류 } */
  function plan(num, from, busy, list) {
    const out = {}, n = (i) => EV.fx.count(i ? num[i - 1] : from, num[i]), hands = (i) => [i, i - 1].some((j) => HANDS.test((list[j] || []).join())), H = EV.haunt, need = (k) => H.LONG[k] || 2;
    const way = mix(num.map((_, i) => i).filter((i) => i >= T.first && i < num.length - 1 && n(i) > 1 && !busy(i))).sort((a, b) => (n(b) > 2) - (n(a) > 2)), long = way.filter((i) => n(i) > 2).length, most = Math.min(on() ? T.most : T.most - 1, Math.max(2, long - 1)), at = [];          // 세 층 이상인 길 하나는 늘 비워 둠
    for (const i of way) if (at.length < most && at.every((j) => Math.abs(i - j) >= T.gap)) at.push(i);
    const last = EV.store.getItem("ev.ride"), kinds = mix(H.KINDS.concat(on() ? "call" : [])); if (kinds[0] === last) kinds.push(kinds.shift()); at.sort((a, b) => a - b);
    for (const i of at) { const k = kinds.find((k) => n(i) >= need(k) && (k !== "call" || !hands(i))); if (!k) continue; kinds.splice(kinds.indexOf(k), 1); out[i] = k; }
    const one = Object.values(out)[0]; if (one) EV.store.setItem("ev.ride", one); return out;
  }
  /** 구간을 이어 붙인 길. [어디까지(층), 초, 느려지는 초] 또는 [null, 멈춘 초]. 움직일 때마다 서서히 빨라졌다 느려짐. 느려지는 초를 짧게 적으면 덜컥 멎음 */
  function road(legs) {
    let t = 0, q = 0; const L = legs.map(([to, d, br = .95]) => { const o = { t, d, br, a: q, b: to == null ? q : to }; t += d; q = o.b; return o; });
    const at = (u) => { const o = L.find((l) => u < l.t + l.d) || L[L.length - 1], x = Math.max(0, Math.min(1, (u - o.t) / o.d)), a = Math.min(.45, .7 / o.d), b = Math.min(.5, o.br / o.d), V = 1 / (1 - a / 2 - b / 2), e = x < a ? V * x * x / 2 / a : x < 1 - b ? V * (x - a / 2) : 1 - V * (1 - x) * (1 - x) / 2 / b; return o.a + (o.b - o.a) * e; };
    return { d: t, at, L };
  }
  const go = (n) => T.pace[0] + T.pace[1] * n, bump = (e, A = .02, w = 13, k = 5) => (e > 0 ? A * Math.exp(-e * k) * Math.sin(e * w) : 0);

  /** 그 길의 값: fx.start 에 그대로 들어감. 확인할 때는 EV.ride.force = 종류 · EV.ride.opt = { none } (다음 길에 바로 나옴). d 걸리는 초 · path(u) 내려온 층 수 · scene(P, u, q) 매 장면(P 지나가는 층들) · run() 두드리기 · 소리 */
  function make(kind, from, n, o) {
    o = o || {}; const soft = G.soft, lab = (k) => EV.fx.label(from, k);
    if (EV.haunt.KINDS.includes(kind)) return EV.haunt.make(kind, from, n, { G, road, go, lab });
    if (kind === "call") {
      const C = T.call, k = 1 + Math.floor(Math.random() * (n - 1)), none = o.none != null ? o.none : Math.random() < .3, r = road([[k, go(k)], [null, none ? C.none : C.wait], [n, go(n - k)]]), [IN, H, DOWN] = r.L, who = pick(WHO), f = Object.assign(body(who), { x: 0, y: .42, step: 0, rv: 1, noLit: true, glow: 1.4, hold: true, ph: .25, amp: 0, on: false }); let m = null, was = 0; const off = pick([-.45, .45]);
      EV.passby.map[lab(k)] = "empty";
      return { event: kind, d: r.d, path: r.at, scene(P, u) { st.jy += bump(u - H.t, .03) - bump(u - DOWN.t, .02); if (P[k]) { const e = u - H.t, run = cl((e - (C.wait - C.dash)) / C.dash); if (!m) { f.y = 9 + (.42 - 9) * run * (.7 + .3 * run); f.x = off + (Math.sign(off) * EV.fx.win().x - off) * run;          /* 가운데 문틀 뒤로 숨지 않게 한쪽 창으로 */ f.run = f.fast = run > 0 ? 1 : 0; f.amp = run > 0 ? 1 : 0; f.step = run > 0 ? null : 0; f.ph = .25 + (9 - f.y) / 1.9; } else { f.run = f.fast = f.amp = 0; f.step = 0; } P[k] = { light: [.1, .2, .35, .6, 1, 1.1], figs: m || !none && e >= C.seen ? [f] : [] }; } },
        async run(me, w) {
          const A = G.A; await w.till(IN.t + IN.d * C.key); if (!live(me)) return false; st.key = lab(k); A.play("pressB", { vol: .5 }); await w.till(H.t - .12); if (!live(me)) return false; A.stop(); G.jolt(.5); A.play("ding", { vol: .7 }); A.hush && A.hush(5); await w.till(H.t + .55); if (!live(me)) return false; st.key = null; if (!none) for (let i = 0; i < 4; i++) { await w.till(H.t + C.wait - C.dash + i * .18); if (!live(me)) return false; A.dash ? A.dash(9 * (1 - i / 4), { shoe: "shoe" }) : A.step(3, { run: true }); } await w.till(DOWN.t - .02); if (!live(me)) return false;
          if (none) { G.jolt(.5); A.rideOn(.3); return true; }
          /* 두 손이 문을 벌림. 두드린 만큼 닫힘 */
          const met = EV.store.getItem("ev.fought") === "1", D = G.duo; me.ride = true; G.freeze(true); document.body.classList.remove("is-ride"); EV.finger.grip(0, { kind: who }); A.grab ? A.grab(soft) : A.slam(1, .1, who); EV.door.hit(G.clock, .8, { soft }); G.jolt(soft ? .3 : .8); G.buzz(soft ? 0 : 80);
          m = EV.mash.on({ cue: { wait: met ? .5 : .2, at: () => [[-.3, 1.05], [.3, 1.2]].map((p) => G.toScreen(...p)) }, n: Math.max(4, Math.round((met ? C.n : C.easy) * (soft ? C.soft : 1) * (D ? D.mash : 1))), each: D ? D.share : 0, sec: C.sec + (met ? 0 : C.first), hit(q) { A.strain && A.strain(q.q); G.jolt(.22); G.buzz(18); }, nudge() { A.strain && A.strain(.2); } });
          const t0 = G.clock; let open = 0; await G.until(() => { const dt = Math.min(.05, G.clock - (was || t0)); was = G.clock; if (!live(me)) return true; const want = (C.open + .3 * (1 - m.left)) * (1 - m.q) + .03 - .05 * m.kick; open += (Math.max(.02, want) * ss((G.clock - t0) / .18) - open) * Math.min(1, dt * 14); st.door = Math.max(.01, open); EV.finger.grip(1, { q: m.q * .9, jerk: m.kick }); EV.fx.pry(f, st.door * .65); f.y = .42 - .2 * (1 - m.left); f.tilt = soft ? 0 : .06 * Math.sin(m.t * 4) + .08 * m.kick * (m.c % 2 ? 1 : -1); return m.done; });
          const won = m.won; EV.mash.off(); EV.finger.grip(null); if (!live(me)) { me.ride = false; return false; }
          if (won) { EV.store.setItem("ev.fought", "1"); st.door = 0; m = null; A.pinch ? A.pinch(1) : A.shut(); A.gap && A.gap(0); EV.door.hit(G.clock, 1, { soft }); G.jolt(.6); G.buzz(soft ? 0 : 60); await G.wait(.7); }
          else { st.door = .9; const end = await G.hurt(who, f); if (!end || !live(me)) { me.ride = false; return false; } st.door = 0; m = null; await G.wait(.5); }
          me.ride = false; if (!live(me)) return false; G.freeze(false); document.body.classList.add("is-ride"); A.rideOn(.3); return true;
        } };
    }
    return null;
  }
  /** easyRide 가 부름. o 는 make 의 값이 합쳐진 길. false 면 그 판이 끝났거나 바뀜 */
  const run = (o) => o.run(G.g, { till: (u) => G.until(() => G.g == null || G.clock - o.t >= u) });
  /** 이벤트 없는 긴 길의 초. 지나가는 층에 사람이 있으면 null(원래 길이) */
  const quick = (from, n) => (on() && n > 1 && !EV.passby.any(from, n) ? Math.min(T.quick[2], T.quick[0] + T.quick[1] * n) : null);
  /** 길이 끝나거나 판이 바뀔 때 */
  const end = () => { st.key = null; st.up = false; };
  return { force: null, opt: null, T, plan, make, run, quick, end, get on() { return on(); }, bind: (o) => { G = o; } };
})();
