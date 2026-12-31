/**
 * 심야 승강기 — 세계 귀신 셋(캐릭터팀 12, 콜린스 2026-12-31 「귀신 넷 준비해」). 그림 글은 프로젝트 폴더 elevator/characters/세계귀신_프롬프트.md
 *   dulla 둘라한(아일랜드) · bolong 순델 볼롱(인도네시아) · chang 창귀(한국). 층에는 "M:dulla" 처럼 적음
 * 셋 다 주민인 척 걸어오다가, 문 앞에서 멈추지 않고 오는 도중에 등이 .3초 꺼진 사이 바뀌어 그대로 들어옴. 바뀌는 순서는 js/turn.js 와 같음
 * 그림이 오면: python3 scripts/elevator/tale.py 이름 처음.png 변한것.png → 그림 두 장과 아래 SIZE 한 줄이 저절로 생김. SIZE 에 없는 귀신은 켜지지 않고 게임에 아무 영향이 없음
 */
window.EV = window.EV || {};
EV.tale = (function () {
  /* 그림에서 잰 값 {그림: {w 너비/키, c 몸 가운데, neck 목 높이, k 처음 그림에 대한 키}}. scripts/elevator/tale.py 가 적음 */
  const SIZE = /*SIZE*/{"dulla": {"w": 0.416, "c": 0.588, "neck": 0.845, "k": 1}, "dulla-z": {"w": 0.476, "c": 0.588, "neck": 0.967, "k": 0.873}, "bolong": {"w": 0.211, "c": 0.541, "neck": 0.845, "k": 1}, "bolong-b": {"w": 0.314, "c": 0.487, "neck": 0.845, "k": 1.0}, "chang": {"w": 0.692, "c": 0.413, "neck": 0.845, "k": 1}, "chang-t0": {"w": 0.697, "c": 0.5, "neck": 0.95, "k": 1.379}}/*SIZE*/;
  /* face 처음 그림에서 얼굴의 가로 자리 · end 결과 화면에 크게 보일 곳 [가로, 세로, 높이](변한 그림에 대한 비율)
     to 변한 그림 · h 키(m) · leg 다리가 걷는 그림(나머지는 한 장 그대로 미끄러짐) · wall 벽에 붙어 옴 · x 오는 줄(창귀는 발이 그림 가운데라 몸이 왼쪽으로 치우친 만큼) · tug 한 번 끌리거나 디디는 초
     clue 태웠을 때 보여 줄 한 줄 · rule 근무 수칙 번호(글이면 새 수칙으로 맨 끝에 붙음) · hand 닫히는 문을 잡는 손(js/finger.js GRABS)
     how 쓸 수 있는 등장 방식("" 은 그냥 걸어옴) · not 한 판에 같이 두지 않는 것. 둘은 층을 뽑는 쪽(game.js mixed)이 읽음 */
  const K = {
    dulla: { name: "헬멧을 든 배달 기사", to: "dulla-z", face: .62, end: [.48, .2, .6], h: 1.76, leg: ["dulla", "dulla-z"], how: ["", "sil", "near"], not: [],
      clue: "머리가 목 가운데에 있지 않았다.", rule: "머리가 제자리에 있는지 본다. 비켜 있으면 태우지 않는다.",
      hand: { free: true, tone: "#beb8b1", gray: .6, hands: [{ s: 1, z: 1.08, way: "clench" }] } },                       // 왼팔은 머리를 안고 있어 한 손만
    bolong: { name: "등을 보이지 않는 회사원", to: "bolong-b", face: .5, end: [.5, .36, .5], h: 1.63, leg: ["bolong-b"], wall: true, tug: .62, how: [""], not: ["back"],
      clue: "벽에서 등을 한 번도 떼지 않았다.", rule: 9,
      hand: { free: true, tone: "#d2ddd9", gray: .56, hands: [{ s: -1, z: 1.12, way: "seep", size: .22, sq: [1.7, .7] }] } },          // 등 안에서 나온 손
    chang: { name: "끌려온 청년", to: "chang-t0", paw: true, face: .13, end: [.46, .3, .56], h: 1.74, leg: [], x: .16, tug: .8, how: [""], not: [],
      clue: "발끝이 바닥에 끌리고 있었다.", rule: 9,
      hand: { free: true, tone: "#afaba4", gray: .64, hands: [{ s: 1, z: 1.24, way: "clench" }] } },
  };
  /* 변하기 시작해 문턱까지(초). 위 · 가운데 · 아래 층(plan/로그라이크.md 2번: 2.6 · 2.3 · 2.1 이상보다 조금 넉넉하게) */
  const HEM = { dulla: .402, "bolong-b": .396 };                         // 몸 조각의 아래 끝. 내린 손이 다 들어가야 손이 늘어지지 않음(손끝 바로 아래)
  const LEAD = [[3, 2.75], [11, 2.5], [99, 2.35]];
  /* 청년을 문 호랑이(콜린스 2026-12-31 「호랑이가 뒤에 이어지는거야? 머리만 덩그러니 있는거야?」): 몸이 이어진 그림 여덟 장(chang-t0~7, tale.py tiger)을 온 거리만큼 넘김
     0~3 왼쪽 앞발로 디딤 · 4~7 오른쪽 앞발로 디딤. S 한 걸음(m) · hit 앞발이 닿는 때(걸음 안에서) · dip 디딜 때 몸이 내려앉는 높이(m) · jolt 바닥 흔들림 */
  const PAW = { S: .98, N: 8, hit: .06, dip: .035, jolt: .35 };
  if (SIZE["chang-t0"]) for (let i = 1; i < PAW.N; i++) SIZE["chang-t" + i] = SIZE["chang-t0"];
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, E = EV.EASY, list = Object.keys(K).filter((k) => SIZE[k] && SIZE[K[k].to]);
  for (const k of list) {
    const t = K[k]; for (const n of [k, t.to, ...(t.paw ? Array.from({ length: PAW.N - 1 }, (_, i) => "chang-t" + (i + 1)) : [])]) { EV.RIG[n] = SIZE[n]; if (!E.looks.includes(n)) E.looks.push(n); if (t.leg.includes(n)) EV.body.CUT[n] = { c: SIZE[n].c, neck: SIZE[n].neck, hem: HEM[n] || .46, arm: 9, hide: 1 }; }
    if (typeof t.rule === "string") t.rule = E.rules.push(t.rule); E.tell[k] = [t.name, t.rule, t.clue]; EV.finger.GRABS[k] = t.hand;
  }
  /** 걸어오는 길. 문턱에 닿는 때는 다른 사람과 같고, 디디고 끌리는 박자만 다름. turn 초부터 bolong 은 뒷걸음 */
  function path(k, from, o) {
    const t = K[k], A = E.start - 4.5, far = Math.max(0, from - 4.5), T1 = o.far * far / A, T = T1 + o.near * Math.min(from, 4.5) / 4.5, turn = T - o.lead, end = t.wall ? turn : T, P = end / Math.max(1, Math.round(end / t.tug));
    const lin = (u) => (u < T1 ? from - A * u / o.far : Math.min(from, 4.5) - 4.5 * (u - T1) / o.near), f = (u) => {
      const back = t.wall && u >= turn, n = Math.floor(u / P), q = u / P - n, pull = (u, n = Math.floor(u / P)) => lin((n + ss((u / P - n) / .62)) * P), y = back ? lin(u) : t.paw && u >= turn ? pull(turn) * Math.max(0, T - u) / (T - turn) : pull(u);          // 호랑이는 드러난 뒤 멈칫하지 않고 고르게 걸어옴
      return { y, ph: back ? (lin(turn) - y) / WALK.STRIDE : 0, amp: back ? Math.min(1, (u - turn) / .3) : 0, run: 0, fast: 0, crouch: 0, armF: 0, breath: 0, beat: back ? -1 : n, lift: !t.leg.length ? .018 * Math.sin(Math.PI * Math.min(1, q / .62)) : 0, done: false, state: back ? "back" : "come" };
    }; let e = T; while (e > turn && f(e - .02).y <= .06) e -= .02; f.total = e; return f;
  }
  /** game.js easyMonster 가 부름. i 층 순서 · near · far 문 앞 4.5m 와 그 앞을 오는 초 */
  function make(k, o) {
    const t = K[k], lead = LEAD.find((l) => o.i < l[0])[1] + EV.vary.late(k) * .6, f = { rig: k, who: k, kind: k, tale: k, to: t.to, h: t.h, wear: true, lead, at: 5.6, style: { arms: 0, head: 0, sway: .4 } };
    if (t.tug) { f.step = 0; f.gait = (y) => path(k, y || E.start, { near: o.near, far: o.far, lead }); }
    if (t.wall) { const s = Math.random() < .5 ? -1 : 1, T = EV.stage; f.side = s; f.turn = -s; f.x = f.tx = s * (T.WALL - SIZE[k].w * t.h / 2 / T.KX); } else f.x = f.tx = t.x || 0;          // 그림은 등이 왼쪽. 오른쪽 벽이면 뒤집음
    return f;
  }
  /** 걷는 동안 game.js step 이 부름: 디디고 끌리는 소리 */
  function tick(f, foot, jolt) { if (f.paws != null) return pad(f, jolt); if (!f.path || !K[f.tale].tug || f.turned != null && K[f.tale].wall) return; const p = f.path(f.pt || 0); f.lift = p.lift; if (f.beat != null && p.beat > f.beat && f.y > 0) foot(f); f.beat = p.beat; }
  /** 호랑이의 네 발 걸음. 온 거리로 넘겨 늦어지면 같이 느려지고, 멈추면 디딘 채로 있음. 앞발이 닿을 때마다 낮은 소리와 흔들림 */
  function pad(f, jolt) {
    const d = Math.max(0, f.py - f.y); f.py = f.y; f.paws += d / PAW.S; const n = Math.floor(f.paws), q = f.paws - n;
    f.who = "chang-t" + ((n % 2) * (PAW.N / 2) + Math.min(PAW.N / 2 - 1, Math.floor(q * PAW.N / 2))); f.lift = -PAW.dip * Math.pow(Math.max(0, 1 - q / .55), 2) + .012 * Math.sin(Math.PI * q) + (d ? 0 : .007 * Math.sin(EV.stage.st.t * 1.9));          // 서 있을 때는 천천히 숨을 쉼
    if (q >= PAW.hit && n > f.pawn && d) { f.pawn = n; const near = Math.max(0, 1 - Math.max(0, f.y) / 6); if (jolt) jolt(PAW.jolt * (.35 + .65 * near)); EV.sound.play("body" + (1 + n % 2), { vol: .22 + .4 * near, rate: .62, pan: f.x, lp: 500 + 900 * near }); }
  }
  /** 등이 꺼진 사이 바뀜(js/turn.js) */
  function swap(f) { const t = K[f.tale]; if (f.swapped) return; f.swapped = true; f.who = t.to; f.h *= SIZE[t.to].k || 1; f.turn = 1; f.lift = 0; if (t.paw) { f.paws = 0; f.pawn = -1; f.broad = 2.3; f.py = f.y; f.x = f.tx = t.px || 0; } if (t.wall) { f.tx = 0; f.pull = 2; f.step = null; } }
  return { K, SIZE, LEAD, list, make, path, tick, swap };
})();
