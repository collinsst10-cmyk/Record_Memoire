/**
 * 심야 승강기 — 불 꺼진 층(화면팀 23, 헬 전용. 콜린스 2026-12-31 「3, 4번은 헬」)
 * 복도 등이 하나도 안 켜진 층에 한 사람만 옴. 들리는 것은 발소리, 보이는 것은 뒤쪽 등이 잠깐씩 들어올 때의 까만 윤곽뿐. 얼굴은 문턱 바로 앞에서야 보임
 * 켜는 법: 층에 dark 를 붙임(list[i].dark = true, js/hell.js 가 고름). 글자는 H:이름 이면 진짜, M:무엇이든 이면 아래 KIND 가운데 하나로 바뀜(그 귀신의 원래 연출은 쓰지 않음)
 * 진짜와 가짜는 T.turn(m)까지 똑같음. 거기서부터 가짜는 단서 하나만 다름. 진짜도 같은 자리에서 같은 빠르기로 바뀌므로 걸음으로는 알 수 없음
 *   dkhush 발소리가 끊겼는데 비칠 때마다 더 가까움 · dktilt 발소리는 그대로인데 윤곽의 고개가 꺾여 있음 · dkpalm 서서 걷는 윤곽인데 발소리가 손바닥 짚는 소리로 바뀜
 * 비치는 것은 1초에 한 번을 넘지 않음. 「깜박임 줄이기」면 서서히 들어왔다 나감. 자리와 시간은 m 와 초로만 정함(함께 하기에서 두 휴대폰이 같게)
 */
window.EV = window.EV || {};
EV.unlit = (function () {
  /* v 멀리서의 걸음(m/초) · turn 단서가 시작되는 곳(m) · last 거기서 문턱까지(초, 난이도의 quick 을 곱하고 floor 보다 짧아지지 않음) · at 비치는 자리(m) · on 비치는 초 · glow 그 빛의 세기 · face 얼굴이 드러나기 시작하는 곳과 다 드러난 곳(m)
     tilt 꺾인 고개 · rest 아무도 안 비칠 때의 등(문 앞만 겨우) */
  const T = { v: 1.25, turn: 4, last: 3.4, floor: 2.4, at: [7.4, 5.4, 3.5, 1.9], on: .42, glow: .8, haze: 1.5, face: [.85, .3], tilt: 1.02, rest: [.035, 0, 0, 0, 0, .06] };
  const KIND = ["dkhush", "dktilt", "dkpalm"], LY = [1.9, 5.1, 8.3, 11.5, 14.7], ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* 몸: 까만 윤곽일 때의 그림 · 얼굴이 드러날 때의 그림 · 창을 칠 때의 모습(js/bang.js) */
  const BODY = { dkhush: { who: "park-x", rig: "park", h: 1.76, bang: "noface" }, dktilt: { who: "grin-calm", face: "grin-wide", rig: "grin-calm", h: 1.72, bang: "grin" }, dkpalm: { who: "park-x", rig: "park", h: 1.76, bang: "noface" } };
  const st = EV.stage.st; let G = null, glow = 0, src = 3;
  const last = () => Math.max(T.floor, T.last * EV.EASY.quick) + (G.g.duo ? EV.EASY.duo.near : 0);
  /** 지금의 복도 등. game.js 의 lights 가 불이 꺼진 층에서 이것만 씀 */
  function lamp(out) { for (let i = 0; i < 6; i++) out[i] = T.rest[i]; if (glow > 0) { out[src] = T.glow * glow; if (src < 4) out[src + 1] = T.glow * .7 * glow; } }
  /** 이 층에 온 것. f 는 game.js 의 person 이 만든 몸 */
  function make(person, a, human) {
    if (human) return Object.assign(person(a, { step: null }), { duck: null, x: 0, tx: 0 });
    const k = KIND.includes(a) ? a : KIND[Math.random() * KIND.length | 0], B = BODY[k]; return Object.assign(person(B.rig, { human: false, kind: k, step: null, h: B.h, x: 0, tx: 0, bangAs: EV.bang.LOOK[B.bang] }), { who: B.who });
  }
  /** 걸음. 멈추지 않고 문턱을 넘음 */
  function walk(f) {
    const y0 = EV.EASY.start, t1 = (y0 - T.turn) / T.v, v2 = T.turn / last(); let ph = f.ph || 0, was = y0; Object.assign(f, { hold: false, go: 1, far: 1, pt: 0, y: y0, rv: 0, sil: false, born: null, cut: null, snuff: null });
    f.path = (t) => {
      const y = Math.max(-1.4, t < t1 ? y0 - T.v * t : T.turn - v2 * (t - t1)), sly = f.kind && !f.human && y < T.turn; ph += (was - y) / 1.4; was = y; f.rv = Math.max(f.back || 0, ss((T.face[0] - y) / (T.face[0] - T.face[1]))); f.still = sly && f.kind === "dkhush"; f.palm = sly && f.kind === "dkpalm";
      const B = BODY[f.kind]; if (B && B.face && y < T.face[0]) { f.who = B.face; f.style = { arms: .35 }; }
      return { y, ph, amp: .85, run: 0, fast: 0, crouch: 0, armF: 0, breath: 0, tilt: sly && f.kind === "dktilt" ? T.tilt * ss((T.turn - y) / .4) : 0, state: "come", done: false };
    };
  }
  /** 뒤쪽 등이 잠깐 들어와 윤곽이 비침. 그 사람보다 뒤에 있는 가장 가까운 등만. 등 뒤의 옅은 빛(haze)은 꺾인 고개가 어둠에 묻히지 않게 */
  async function glimpse(gone, f, n, B) {
    const on = G.calm ? T.on * 1.5 : T.on, t0 = G.clock; src = Math.max(1, LY.findIndex((y) => y > f.y + 1.2)); G.A.play("tick", { vol: .22, rate: .8 }); if (n > 1 && !f.human && f.knew == null) f.knew = t0;          // 단서가 보인 때(늦게 닫음을 재는 데 씀)
    await G.until(() => { const u = (G.clock - t0) / on; glow = u >= 1 ? 0 : G.calm ? Math.sin(Math.PI * u) : 1; B.haze = T.haze * glow; return u >= 1 || gone(); }); glow = B.haze = 0;
  }
  /** come 과 나란히 돎: 정해 둔 자리를 지날 때마다 비침. 문턱 앞에 올 때까지 몸은 늘 까맣게(f.back), 그 뒤로는 승강기 불빛을 받음 */
  async function watch(f) {
    const me = G.g, gone = () => G.g !== me || me.over || me.shut || f.done || f.y < T.face[0], B = st.back = { get lamp() { return st.light; }, haze: 0 }; f.back = f.rv = .02;
    for (const [n, y] of T.at.entries()) { await G.until(() => f.y <= y || gone()); if (gone()) break; await glimpse(gone, f, n, B); } await G.until(gone); f.back = 0; if (st.back === B) st.back = null;
  }
  const begin = () => { glow = 0; if (G.A.hush) G.A.hush((EV.EASY.start - T.turn) / T.v + last() + 2); };          // 발소리만 남김
  return { T, KIND, BODY, make, walk, watch, lamp, begin, bind: (o) => { G = o; } };
})();
