/**
 * 심야 승강기 — 붉은 비상등과 얼굴이 안 보이는 주민(화면팀 14, 콜린스가 보낸 포스터 2026-12-31. 원리만 가져오고 장면은 우리 것)
 * 붉은 비상등: 빈 층(E:)의 cues 에 red: true. 등이 모두 나감 → 0.15초 뒤 비상등만 켜져 멀리 있던 것이 까만 윤곽으로 보임 → 흰 등이 들어오면 없음
 *   → 문이 닫힌 뒤 한 번 더: 창 너머 붉은 빛을 등진 사람들과 유리에 눌린 손 → 흰 등이 들어오면 없음(자국도 남지 않음)
 * 얼굴이 안 보이는 주민: 층에 M:shade. 빈 복도의 등이 나갔다 켜지면 저 끝 등 밑에 서 있고, 등이 나갔다 켜질 때마다 다가와 있음. 그 사람보다 가까운 등은 죽고 등 뒤의 등만 살아 온몸이 어둡고 어깨 · 머리 가장자리만 밝음(T.shade.back). 마지막은 걸어옴. 끝까지 얼굴이 안 보임(그림은 scripts/elevator/shade.py)
 * 사람이 오는 층(화면팀 26, 콜린스 2026-12-31 「빨간등은 왜 안버이노. 등장 확률 높여」): 층에 붙이는 표시 red. 빈 복도의 등이 나가고 비상등만 켜진 채 걸어오다가, 얼굴을 알아볼 자리 앞에서 흰 등이 돌아옴(walk). 진짜 주민과 귀신에게 똑같이 나옴 → 붉은 등만 보고는 답을 알 수 없음. 자리는 plan 이 난이도마다 many 층 고름
 *   red 가 "pane" 이면 모두 태우고 문을 닫은 뒤 창 너머 장면(pane)까지. 서지 않고 지나가는 층 하나에도 붉은 등(js/passby.js 의 red)
 * 빈 층의 것과 창 너머의 것은 한 판에 한 번씩만. 뚝 꺼지고 뚝 켜짐(페이드 없음). 붉은 화면은 2초쯤 켜져 있고, 꺼진 뒤 적어도 1.1초는 흰 등
 * 「깜박임 줄이기」면 캄캄한 틈 없이 어두운 붉은 등이 켜졌다 꺼지고, 「덜 놀라게」면 유리의 손과 소리가 줄어듦
 */
window.EV = window.EV || {};
EV.red = (function () {
  /* 숫자는 모두 초 · m. far: 문이 열리고 등이 나가기까지 · 붉은 등이 켜져 있는 시간 · 윤곽이 선 곳. pane: 문이 닫히고 나서. slap 붉은 등이 켜진 뒤 손이 새로 닿는 때 */
  const T = { gap: .15, far: { wait: 1.3, on: 1.7, y: 6.6 }, pane: { wait: 1.1, on: 2.1, slap: [.55, .85, 1.35] }, 
    /* many 난이도마다 사람이 오는 붉은 층 수 · apart 사이에 둘 층 · wait 문이 열리고 등이 나가기까지 · y · left 맨 앞사람이 이만큼(m) 오거나 문턱까지 이만큼(초) 남으면 흰 등(변신이 시작되는 때보다 늦추지 말 것. 달려드는 좀비는 멀리서 변하므로 그 자리 1m 앞) · min · max 켜져 있는 시간 */
    walk: { many: { normal: 2, night: 3, hell: 3, abyss: 3 }, apart: 3, wait: .4, y: 4.6, left: 2.5, min: .8, max: 6 }, shade: { at: [8.3, 5.1, 2.75], stand: [1.5, 1.1, .55], off: .42, walk: 2.3, back: [[.02, .02, .05, 1, .9, .6], [.02, .04, 1, .8, .6, .5], [.05, .95, .8, .6, .5, .4]], haze: 1.5 },
    /* z 문 앞에서 빛의 위 끝(m) · s 1m 멀어질 때마다 낮아지는 만큼 · from 발소리가 시작되는 곳 · v 걸음(m/초) · neck · face 경계가 키의 어디에 왔을 때 멈추는지 · stop · look 멈춰 선 시간 · last 얼굴이 드러난 곳에서 문턱까지. look + last 는 2.1초보다 길게 */
    legs: { z: 2.55, s: .34, soft: .2, from: 8.4, v: 1.2, neck: .79, hold: 3.4, rise: [2.2, 1.72], v2: .92, face: 1.72, last: 2.35, lit: .72, lamp: [.85, .26, .13, .05, 0, 0], roll: [-.08, .2, .42] } };
  /* 비상등: 복도 등 다섯 가운데 먼 쪽만 약하게. 비상구 등은 색을 못 바꾸므로 끔 */
  const LAMP = [.012, .05, .3, .72, .9, 0], TINT = [1.25, .035, .022], CAB = .36;
  const S = EV.stage, st = S.st, mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d", { willReadFrequently: true })); return c; };
  /* 유리에 눌린 손: 있는 손바닥 그림(glass-palm)의 손목에서 아래팔과 소매를 이어 그리고 붉은 빛을 등진 색으로. [손 기울기, 뒤집기, 팔이 뻗는 쪽] */
  const HANDS = [[-.16, 1, -.1], [.2, -1, .16], [.05, 1, .05], [-.34, -1, -.22]], PW = 620, PH = 2400;
  async function looks() {
    await Promise.all(["office", "plain", "r1", "r2", "white"].map((n) => new Promise((ok) => { const i = new Image(), k = "lg-" + n, o = n === "office"; i.onerror = ok; i.onload = () => {          // 다리부터 보이는 연출의 두 사람(scripts/elevator/legs.py)
      EV.RIG[k] = { w: i.width / i.height, c: o ? .445 : .464, neck: .85 }; EV.body.CUT[k] = o ? { c: .445, neck: .85, hem: .445, arm: .1, bag: { x: .07, z: .21 } } : { c: .464, neck: .85, hem: .43, arm: .108, hide: 1 };
      S.put("w:" + k, i); S.put("b:" + k, EV.body.cut(k, i)); ok(); }; i.src = `img/who/${k}.webp?v=3`; })));
    const I = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "img/who/glass-palm.webp?v=2"; });
    HANDS.forEach(([rot, flip, lean], n) => S.put("rhand" + n, mk(PW, PH, (g) => {
      const x0 = PW / 2, y0 = 640;                                        // 손목
      const x1 = x0 + lean * 1500, arm = (w0, w1, a, b) => { const p = (t, s, w) => [x0 + (x1 - x0) * t + s * w, y0 - 24 + (PH - y0 + 24) * t]; g.beginPath(); g.moveTo(...p(a, -1, w0)); g.lineTo(...p(a, 1, w0)); g.lineTo(...p(b, 1, w1)); g.lineTo(...p(b, -1, w1)); g.fill(); };
      g.fillStyle = "#777"; arm(94, 118, 0, .2); g.fillStyle = "#1c1c1c"; arm(132, 190, .18, 1);
      g.save(); g.translate(x0, y0); g.rotate(rot); g.scale(flip, 1); g.drawImage(I, -238, -622); g.restore();
      const D = g.getImageData(0, 0, PW, PH), d = D.data, B = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) B[i] = d[i + 3] > 110 ? 1 : 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 110) { d[i + 3] = 0; continue; } const y = i / 4 / PW | 0, l = (d[i] + d[i + 1] + d[i + 2]) / 765, v = Math.pow(l, 2.4) * (y < 660 ? 1 : .3), x = i / 4 % PW, e = y < 980 && (!B[i - 28] || !B[i + 28] || !B[i - 28 * PW]) && x > 7 && x < PW - 8 ? 1 : 0; d[i] = 5 + 22 * v + 30 * e; d[i + 1] = 1 + 2 * v + 2 * e; d[i + 2] = 1 + 2 * v + 2 * e; d[i + 3] = 255; }          // e 붉은 빛이 가장자리로 새어 드는 테
      g.putImageData(D, 0, 0);
    })));
  }
  /* 창 하나 안의 자리: x 창 가운데에서(창 너비의 비율) · v 창 위에서 손끝까지(창 높이의 비율) · w 손 그림 너비(창 너비의 비율) · n 그림 · s 새로 닿는 순서(없으면 처음부터) */
  const SPOT = [
    { sd: -1, x: -.22, v: .27, w: .66, n: 0 }, { sd: -1, x: .22, v: .07, w: .6, n: 1, s: 1 }, { sd: -1, x: .2, v: .4, w: .64, n: 3 },
    { sd: 1, x: .2, v: .12, w: .68, n: 2 }, { sd: 1, x: -.22, v: .3, w: .62, n: 3, s: 0 }, { sd: 1, x: .16, v: .47, w: .66, n: 1, s: 2 },
  ];
  /** u 붉은 등이 켜진 뒤의 초 */
  function press(u, slap) {
    const W = EV.fx.win(), F = Math.min(1, S.KX * .72), z1 = W.z1 || S.TOP * .918, z0 = W.z0 || S.TOP * .3, out = [];
    SPOT.forEach((p, i) => {
      const t = p.s == null ? 9 : u - slap[p.s]; if (t < -.05) return; const w = W.w * S.KX * p.w / F * (PW / 451) * .8, h = w * PH / PW, hit = t < 0 ? 1.06 : 1, slide = p.s == null ? .012 * u : .02 * Math.max(0, t - .25), top = z1 - (z1 - z0) * p.v - slide * (1 + i % 3 * .5);
      out.push({ n: "rhand" + p.n, x: p.sd * W.x + p.x * W.w, z: 1.4 + (top - 1.4) / F - h * hit, w: w * hit, h: h * hit, k: 1, a: 1, one: 1 });
    });
    return out;
  }
  const CROWD = [["mover", 1.76, -1, -.1, .75], ["nurse", 1.62, 1, .16, .95], ["park", 1.77, 1, -.3, 1.5], ["guard", 1.75, -1, .34, 1.7]];          // 유리 너머에 선 어른들의 윤곽: 그림 · 키 · 창 · 옆 · 거리
  const shape = (who, h, x, y) => ({ who, rig: who, h, x, y, ph: .25, amp: 0, step: 0, hold: true, on: false, rv: 0, plain: false, look: "red" });

  /** G 는 game.js 가 주는 것(시계 · 기다리기 · 소리 · 설정) */
  let G = null; const on = (k) => { st.red = { light: LAMP.map((v) => v * k * (G.calm ? .55 : 1)), tint: TINT }; }, live = (me) => G.g === me && !me.over;
  /** 등이 모두 나갔다가 비상등만. run 동안 붉고, 끝나면 뚝 흰 등. 어느 때에 끊겨도 등은 제자리로 */
  async function lamp(me, k, show, hold, hide, thru) {
    if (!G.calm) { G.dim(true); G.A.cut && G.A.cut(T.gap + .5); await G.wait(T.gap); if (!live(me)) { hide(); return G.g === me && G.dim(false); } }
    show(); on(k); G.dim(true); st.cab = CAB; const A = G.A; A.red && A.red(true, !!thru); await hold(); st.red = null; hide(); A.red && A.red(false); if (G.g === me) { G.dim(false); A.red || A.play("zap", { vol: .3 }); }          // 소리는 sound.js 의 red · palm(음향팀). 없는 판에서는 예전 소리
  }
  /** 빈 층에서. 문을 닫아도 붉은 등은 제 시간만큼 켜져 있음 */
  async function far() {
    const me = G.g, F = T.far; me.red = 1; if (await G.shutIn(F.wait)) return; if (!live(me)) return; const f = shape("mover", 1.78, .1, F.y);
    await lamp(me, 1, () => st.figs.push(f), () => G.wait(F.on), () => G.drop(f));
  }
  const crowd = () => { const W = EV.fx.win(); return CROWD.map(([w, h, s, x, y]) => shape(w, h, (s * W.x + x * W.w) * (1.9 + y) / 1.9, y)); };
  /** 사람이 오는 층: 걸음은 그대로 두고 등만 바꿈. 걸어오는 것과 나란히 돎 */
  async function walk() {
    const me = G.g, acts = me.acts, K = T.walk; if (await G.shutIn(K.wait)) return; if (!live(me) || me.dark) return;
    const close = () => st.figs.some((f) => f.on && !f.done && f.y > 0 && (f.y < (f.kind === "feign" ? EV.feign.from(f) + 1 : K.y) || f.y / Math.max(.3, f.speed * EV.vary.gait(f)) < K.left));
    await lamp(me, 1, () => {}, () => { const t0 = G.clock; return G.until(() => { const u = G.clock - t0; return !live(me) || me.acts !== acts || me.shut || u > K.max || (u > K.min && close()); }); }, () => {});
  }
  /** 뽑은 층 표에서 붉은 층을 고름(Math.random 만). 주민만 오는 층과 귀신이 있는 층을 번갈아. win 다음 길에 창문 연출이 있는 층 */
  const WALKER = /^(H:(?!walker|hat|carry)\w+|M:(noface|grin|dup|mask|nunas|echo|feign))(:(with|late|tail|ahead))?$/, TAKEN = ["ring", "cut", "snuff", "slit", "clue", "lit", "dark", "lie", "both", "soon"];
  function plan(list, win = {}) {
    const K = T.walk, mix = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]), foe = (i) => list[i].some((x) => x[0] === "M"), lit = (i) => (list[i] || []).some((x) => /^E:(red|soak|creep|sheet)$/.test(x)) || (list[i] || []).dark;
    const all = mix(list.map((f, i) => i).filter((i) => i && i < list.length - 1 && !TAKEN.some((k) => list[i][k]) && !lit(i - 1) && !lit(i + 1) && list[i].every((x) => WALKER.test(x)))), set = []; let want = Math.random() < .5;
    while (set.length < K.many[EV.level.now]) { const c = all.filter((i) => set.every((j) => Math.abs(i - j) >= K.apart)), i = c.find((i) => foe(i) === want) ?? c[0]; if (i == null) break; set.push(i); list[i].red = true; want = !foe(i); }
    if (!list.flat().includes("E:red")) { const i = set.find((i) => !foe(i) && !win[i + 1]); if (i != null) list[i].red = "pane"; }
    return set;
  }
  /** 문이 닫힌 뒤 */
  async function pane() {
    const me = G.g, P = T.pane; if (me.red === 2) return; me.red = 2; me.pane = true; await G.until(() => !st.red || G.g !== me); await G.wait(P.wait); if (!live(me)) return;
    const men = crowd(), slap = G.soft ? [9, 9, 9] : P.slap, n0 = st.glass; let done = 0;
    await lamp(me, 1.9, () => { st.figs.push(...men); }, async () => { const t0 = G.clock; await G.until(() => { const u = G.clock - t0; if (G.g !== me) return true; st.glass = press(u, slap); while (done < 3 && u >= slap[done]) { const n = done++, p = SPOT.find((q) => q.s === n); EV.door.hit(G.clock, .3, { x: p.sd, soft: G.soft }); G.A.palm ? G.A.palm() : G.A.slam && G.A.slam(0, .35, "slide"); if (navigator.vibrate) navigator.vibrate(25); } return u >= P.on; }); }, () => { men.forEach(G.drop); st.glass = n0 || null; }, true);
    await G.wait(.6);
  }
  /** M:shade 의 움직임. come 이 부르기 바로 앞에 시작함 */
  async function shade(f) {
    const me = G.g, K = T.shade, off = G.calm ? 1 : K.off, gone = () => !live(me) || me.shut;
    Object.assign(f, { hold: true, sil: false, born: null, cut: null, snuff: null, balk: 0, x: 0, tx: 0, amp: 0, run: 0, armF: 0, ph: .25, noLit: false, rv: 1, back: 1.7, y: K.at[0], style: { arms: .1, sway: 0, head: 0 } });
    for (let i = 0; i < K.at.length; i++) {
      { st.back = null; G.dim(true); i && G.A.closer ? G.A.closer(K.at[i], 0) : G.A.cut && G.A.cut(off); f.rv = 0; if (!i) { f.y = 60; f.clear = 1; } await G.shutIn(off); if (G.g !== me) return; f.rv = 1; f.clear = 0; f.y = K.at[i]; st.back = { lamp: K.back[i], haze: K.haze }; G.dim(false); if (gone()) return; }
      if (await G.shutIn(K.stand[i]) || gone()) return;
    }
    f.hold = false; f.go = 1; f.pt = 0; const y0 = f.y; f.path = (t) => { const d = y0 * Math.min(1.05, t / K.walk); return { y: y0 - d, ph: .25 + d / 1.45, amp: .8, run: 0, fast: 0, crouch: 0, armF: 0, breath: 0, state: "come", done: false }; };
  }
  /** 다리부터 보임(아무 주민 · 괴물에나, 층에 H:이름:legs · M:종류:legs). 복도의 등이 모두 죽고 승강기 문에서 새어 나온 빛만 바닥에 깔림. 그 빛의 위 경계는 멀수록 낮아서(z - s × 거리)
   * 걸어오는 만큼 신발 → 다리 → 손 → 가슴이 경계를 지나며 드러남. 한 번도 멈추지 않고 걸어 들어옴(콜린스 2026-12-31 「엘베 앞에서 제발 멈추지마」) — 빛은 목 높이에 머물다가(neck) 문 가까이(rise, m)에서야 얼굴로 올라감. 얼굴이 드러난 뒤 문턱까지 last 초(닫을 시간, 2.1 밑으로 줄이지 말 것). roll: 눈이 뒤집히는 때(얼굴이 드러난 때부터의 초). 밝기는 시간에 따라 바뀌지 않음 */
  function legs(f) {
    const K = T.legs, y2 = K.face, seg = [[0, K.from]]; let t = 0; const go = (y, d) => seg.push([t += d, y]);
    st.low = { z: K.z, s: K.s, soft: K.soft, rise: K.rise, neck: K.neck, lamp: K.lamp, lit: K.lit }; go(K.hold, (K.from - K.hold) / K.v); go(y2, (K.hold - y2) / K.v2); const fc = t; go(-1.4, (y2 + 1.4) / (y2 / K.last)); f.legs = { face: fc, sill: fc + K.last };
    const L = !!S.img("w:lg-white"), W = !L ? null : f.kind === "white" ? ["lg-plain", "lg-r1", "lg-r2", "lg-white"] : f.who === "park" ? ["lg-office"] : null; if (W) { f.who = W[0]; f.h = W[1] ? 1.72 : 1.74; f.style = null; f.hand = W[1] ? "lg" : f.hand; }          // 새 그림체: 회사원 · 눈이 뒤집히는 남자
    G.A.cut && G.A.cut(f.legs.face);          // 얼굴이 드러날 때까지 발소리만
    Object.assign(f, { hold: false, go: 1, pt: 0, sil: false, born: null, cut: null, snuff: null, x: 0, tx: 0, rv: 1, noLit: true, y: K.from, step: null });
    let ph = .25, was = K.from; const amp = .8; f.path = (u) => { let i = 1; while (i < seg.length - 1 && u > seg[i][0]) i++; const [a, p] = seg[i - 1], [b, q] = seg[i], e = Math.min(1, Math.max(0, (u - a) / (b - a || 1))), y = p + (q - p) * e; ph += (was - y) / 1.4; was = y; if (W && W[1]) f.who = W[K.roll.filter((r) => u >= fc + r).length]; return { y, ph, amp, run: 0, fast: 0, crouch: 0, armF: 0, breath: 0, state: "come", done: false }; };
  }
  /** 지나가는 층의 붉은 등(stage.js 가 그 층을 그릴 때만 씀) */
  const pass = () => ({ light: LAMP.map((v) => v * 1.9 * (G && G.calm ? .55 : 1)), tint: TINT });
  return { T, looks, press, far, walk, plan, crowd, pass, pane, shade, legs, bind: (o) => { G = o; } };
})();
