/**
 * 심야 승강기 — 36 달려오는 떼(캐릭터팀 7, 콜린스 「28일후처럼 달리는 좀비」 「우루루 뛰어오는」 「유리창에 피 토하고」)
 * 맨 앞사람은 사람인 척 걸어옴(캐릭터팀 16, js/feign.js). 청년 하나가 걸어옴 → 먼 등이 하나씩 꺼지며 발소리가 겹침 → 어둠에서 한꺼번에 전력으로 달려 나옴(RUN 초 뒤 문턱)
 * → 닫히면 유리에 몸을 던져 두 번 부딪히고(손자국), 둘이 유리에 피를 토함. 덜 놀라게: 피는 물자국, 흔들림 적음
 * 달리는 그림은 좌우로 뒤집은 두 장을 한 걸음마다 바꿈. 굽는 코드 scripts/elevator/bite.py. 층 줄 "Z:"
 */
window.EV = window.EV || {};
EV.horde = (function () {
  /* 그림 이름 → 너비/높이. bite-4 · 5 는 js/bite.js 와 같은 사람. z-glass 유리에 매달린 그 사람(무릎 위까지) · z-old 는 늘 어둠 속에만 */
  const ART = { "bite-4": .672, "bite-5": .672, "z-girl": .594, "z-girl-b": .594, "z-check": .6, "z-check-b": .6, "z-old": .566, "z-glass": .504 }, WHO = Object.keys(ART); for (const k of WHO) EV.RIG[k] = { w: ART[k], c: .5, neck: 1.2 };
  const STAND = 1.5, CUE = [1.1, 2], RUN = [2.2, 2.8], FROM = 12, STEP = .125;      // 빈 복도 초 · 등이 꺼지는 초(보통, 덜 놀라게) · 달려오는 초 · 맨 앞이 어둠에서 나오는 자리(m) · 한 걸음 초
  /* 한 사람: 그림 두 장, 달릴 때의 줄 x0 → x1(창 가운데가 ±1), 뒤로 m, 늦게 떠나는 초, 유리 앞 자리(x, y m), 휘청이는 때(달린 비율), 밝기. far 는 끝까지 어두운 윤곽 */
  const SEAT = [
    { who: ["bite-4", "bite-5"], h: 1.76, x: [-1.9, -.8], back: 0, lag: 0, at: [-1, .12], trip: 9, rv: .9 },
    { who: ["z-girl", "z-girl-b"], h: 1.66, x: [2.4, 1.2], back: .7, lag: .05, at: [1.25, .27], trip: 9, rv: .9 },
    { who: ["z-check", "z-check-b"], h: 1.76, x: [.3, .1], back: 2.2, lag: .1, at: [.12, .7], trip: .45, rv: .85 },
    { who: ["z-old"], h: 1.74, x: [-4, -2], back: 3, lag: .16, at: [-1.75, 1.2], trip: 9, rv: .28, far: true },
    { who: ["z-girl-b", "z-girl"], h: 1.6, x: [4.4, 2.2], back: 3.6, lag: .22, at: [2, 1.5], trip: .6, rv: .2, far: true },
    { who: ["bite-5", "bite-4"], h: 1.8, x: [-2, -.6], back: 5, lag: .3, at: [-.5, 1.9], trip: 9, rv: .2, far: true },
  ];
  const cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  /** 여섯 사람. 달리기 전에는 어둠에 묻혀 안 보임(none). pane 창 가운데의 x */
  const pack = (pane) => SEAT.map((s, i) => ({ who: s.who[0], rig: s.who[0], kind: "horde", biter: true, noSmear: true, human: false, horde: s, n: i, pane, h: s.h, x: s.x[0] * pane, y: FROM + s.back, ph: 0, step: 0, amp: 0, none: true, hold: true, on: false, plain: i > 1, glow: 1, rv: 0 }));
  /** 달린 지 t 초일 때 문까지 남은 거리. 0.25초 만에 전력이 됨. 휘청인 사람은 잠깐 처졌다가 옴 */
  const far = (f, t, T) => { const s = f.horde, D = f.from || FROM + s.back, u = Math.max(0, t - s.lag), v = D / (T - .12 + s.back / FROM * T * .55), w = u < .25 ? u * u / .5 : u - .125; let y = D - v * w; if (s.trip < 2) { const q = u / T - s.trip; if (q > 0) y += v * .14 * ss(q / .1); } return y; };
  /** 달리는 몸: 한 걸음마다 그림을 바꾸고 자리도 툭 옮김. 걸음이 바뀌면 true */
  function run(f, t, T) {
    const s = f.horde, u = Math.max(0, t - s.lag), e = u / STEP + f.n * .37, n = Math.floor(e), k = (n + .35 * (e - n) - f.n * .37) * STEP + s.lag, q = cl(u / T), tr = s.trip < 2 ? Math.exp(-(((u / T - s.trip - .05) / .06) ** 2)) : 0;
    f.none = false; f.y = far(f, Math.max(0, k), T); f.who = f.rig = s.who[n % s.who.length]; f.x = f.from ? f.sx + (f.pane * s.x[1] - f.sx) * ss(q) : f.pane * (s.x[0] + (s.x[1] - s.x[0]) * ss((q - .6) / .4)) + (n % 2 ? .05 : -.05); f.lean = (n % 2 ? .04 : -.04) + .12 * tr * (f.n % 2 ? 1 : -1); f.drop = .12 * tr;
    f.rv = f.from ? s.rv : s.rv * (.6 + .4 * ss((8 - f.y) / 4)); if (n !== f.k) { f.k = n; return true; } return false;
  }
  /* 유리에 매달린 뒤의 시간표(초). HIT 앞의 둘이 유리에 몸을 던지는 때 · HEAVE 토하는 두 사람 [누구, 때] · END 이 뒤에 내려감 */
  const HIT = [[0, .62], [.1, .8]], HEAVE = [[0, 1.45], [1, 2.35]], END = 4;
  /** 유리 앞에 닿은 지 t 초. 되돌려 주는 값: 이번에 일어난 일 "hit" 첫 부딪힘 · "again" 두 번째 · "vomit" · "beat" 뒤에서 미는 것 */
  function pile(f, t, soft) {
    const s = f.horde, front = f.n < 2; let ev = null; f.none = false; t = Math.floor(t * 16 + 1e-4) / 16;
    if (f.x1 == null) { f.x1 = f.x; f.y1 = f.y; f.hits = 0; } const b = ss(t / .15), X = f.pane * s.at[0]; f.x = f.x1 + (X - f.x1) * b; f.y = f.y1 + (s.at[1] - f.y1) * b; f.drop = 0;
    if (!front) { const beat = Math.floor(t / (soft ? .9 : .42) + f.n * .31); f.y += .09 * Math.sin(t * 6 + f.n * 2); f.x += .035 * Math.sin(t * 4.3 + f.n * 3); f.lean = .06 * Math.sin(t * 5 + f.n * 2); f.rv = s.rv * (s.far ? .8 : .9); if (beat !== f.beat) { ev = f.beat == null ? null : "beat"; f.beat = beat; } return ev; }
    f.rv = 1; if (f.n === 0) { f.who = f.rig = "z-glass"; f.h = 1.3; f.lift = .33; } else f.who = f.rig = s.who[0];
    const [a, c] = HIT[f.n], h = HEAVE[f.n][1]; if (f.hits < 1 && t >= a) { f.hits = 1; ev = "hit"; } else if (f.hits < 2 && t >= c) { f.hits = 2; ev = "again"; } else if (f.hits < 3 && t >= h) { f.hits = 3; ev = "vomit"; }
    const back = ss((t - a - .12) / .3) * (1 - ss((t - c + .07) / .07)), up = ss((t - h + .4) / .3) * (1 - ss((t - h + .06) / .08)), jerk = Math.exp(-(((t - h - .05) / .16) ** 2));          // 물러났다가 다시 던짐 · 고개를 젖혔다가 앞으로 토함
    f.y += (f.n ? .28 : .13) * back + (f.n ? .14 : .07) * up; f.drop = .05 * jerk; f.lean = .035 * Math.sin(t * 3.1 + f.n * 2) + (f.n ? -1 : 1) * (.05 * back + .03 * jerk); return ev;
  }
  /** 유리에 닿은 손바닥의 자리(m, 문 가운데 바닥이 0): [가로, 세로]. 그림에서 잰 값. 손을 든 사람(첫째)만 자국이 남음 */
  const palm = (f) => (f.n ? null : [f.x * EV.stage.KX + .185 * f.h * ART[f.who], f.lift + f.h * .9]);
  return { WHO, STAND, CUE, RUN, END, FROM, pack, run, pile, palm };
})();
