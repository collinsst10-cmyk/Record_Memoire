/**
 * 심야 승강기 — 세계 귀신 셋(캐릭터팀 12, 콜린스 2026-12-31 「귀신 넷 준비해」). 그림 글은 프로젝트 폴더 elevator/characters/세계귀신_프롬프트.md
 *   dulla 둘라한(아일랜드) · bolong 순델 볼롱(인도네시아) · chang 창귀(한국). 층에는 "M:dulla" 처럼 적음
 * 셋 다 주민인 척 걸어오다가, 문 앞에서 멈추지 않고 오는 도중에 등이 .3초 꺼진 사이 바뀌어 그대로 들어옴. 바뀌는 순서는 js/turn.js 와 같음
 * 그림이 오면: python3 scripts/elevator/tale.py 이름 처음.png 변한것.png → 그림 두 장과 아래 SIZE 한 줄이 저절로 생김. SIZE 에 없는 귀신은 켜지지 않고 게임에 아무 영향이 없음
 */
window.EV = window.EV || {};
EV.tale = (function () {
  /* 그림에서 잰 값 {그림: {w 너비/키, c 몸 가운데, neck 목 높이, k 처음 그림에 대한 키}}. scripts/elevator/tale.py 가 적음 */
  const SIZE = /*SIZE*/{"dulla": {"w": 0.416, "c": 0.588, "neck": 0.845, "k": 1}, "dulla-z": {"w": 0.476, "c": 0.588, "neck": 0.967, "k": 0.873}, "bolong": {"w": 0.211, "c": 0.541, "neck": 0.845, "k": 1}, "bolong-b": {"w": 0.314, "c": 0.487, "neck": 0.845, "k": 1.0}, "chang": {"w": 0.336, "c": 0.545, "neck": 0.845, "k": 1}, "chang-t0": {"w": 0.697, "c": 0.5, "neck": 0.95, "k": 1.379}}/*SIZE*/;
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
    chang: { name: "끌려온 청년", to: "chang-t0", paw: true, face: .36, end: [.46, .3, .56], h: 1.74, leg: [], x: .16, tug: .8, how: [""], not: [],
      clue: "발끝이 바닥에 끌리고 있었다.", rule: 9,
      hand: { free: true, tone: "#afaba4", gray: .64, hands: [{ s: 1, z: 1.24, way: "clench" }] } },
    /* 서양 괴물 넷(콜린스 2027-01-02 「슬렌더라던지 흡혈귀라던지 서양 괴물 귀신도 추가하자」). 그림 글은 elevator/characters/서양괴물_프롬프트.md (501~508). 걸음은 다른 주민과 같음 */
    slim: { name: "옷이 작아진 청년", to: "slim-z", face: .5, end: [.5, .42, .5], h: 1.76, leg: ["slim"], how: ["", "sil", "near"], not: [],
      clue: "소매도 바지도 몸보다 짧았다.", rule: "옷이 몸에 맞는지 본다. 팔다리가 소매 밖으로 길게 나와 있으면 태우지 않는다.",
      hand: { free: true, tone: "#beb8b1", gray: .6, hands: [{ s: -1, z: 1.1, way: "seep" }, { s: 1, z: 1.3, way: "seep" }] } },
    vamp: { name: "코피를 막고 온 청년", to: "vamp-z", face: .5, end: [.5, .18, .42], h: 1.77, leg: ["vamp", "vamp-z"], how: ["", "near"], not: ["mask"],
      clue: "손수건에 밴 것은 제 피가 아니었다.", rule: "입을 가린 것에 붉은 얼룩이 있으면 태우지 않는다.",
      hand: { free: true, tone: "#c6c2bd", gray: .6, hands: [{ s: 1, z: 1.14, way: "clench" }] } },
    medu: { name: "머리에 수건을 두른 주민", to: "medu-z", face: .5, end: [.5, .2, .5], h: 1.72, leg: ["medu", "medu-z"], how: ["", "near"], not: [],
      clue: "수건 밑으로 나온 것은 머리카락이 아니었다.", rule: "머리카락이 저 혼자 말려 올라가면 태우지 않는다.",
      hand: { free: true, tone: "#aeaca8", gray: .68, hands: [{ s: -1, z: 1.12, way: "clench" }] } },
    wolf: { name: "한 손이 큰 청년", to: "wolf-z", face: .5, end: [.5, .2, .5], h: 1.8, leg: ["wolf", "wolf-z"], how: ["", "sil"], not: [],
      clue: "한쪽 손이 사람 손이 아니었다.", rule: "두 손이 같은지 본다. 한쪽에 털과 검은 손톱이 있으면 태우지 않는다.",
      hand: { free: true, tone: "#6d675f", gray: .7, hands: [{ s: 1, z: 1.3, way: "clench" }] } },
  };
  /* 변하기 시작해 문턱까지(초). 위 · 가운데 · 아래 층(plan/로그라이크.md 2번: 2.6 · 2.3 · 2.1 이상보다 조금 넉넉하게) */
  const HEM = { dulla: .402, "bolong-b": .396 };                         // 몸 조각의 아래 끝. 내린 손이 다 들어가야 손이 늘어지지 않음(손끝 바로 아래)
  const LEAD = [[3, 2.75], [11, 2.5], [99, 2.35]];
  /* 청년을 문 호랑이. 콜린스 2027-01-02 「호랑이부분 안무섭고 어색하다. 어렵지도 않고」 → 걸어오는 모습을 보이지 않고, 등이 꺼질 때마다 어둠 속에서 가까워져 있음. 마지막에는 확 달려듦
     HOP [변한 뒤 몇 초(lead 에 대한 비율), 그때까지 남은 길의 비율, 그림, 밝기]. 첫 모습은 어둠 속의 눈 둘과 피뿐 · off 등이 꺼지는 초 · creep 등이 켜진 동안 슬금슬금 오는 몫 · dash 마지막에 달려드는 초 */
  const HOP = [[0, .84, 1, 2.6], [.44, .5, 2, 1.7], [.7, .25, 3, 1.35]], PAW = { off: .15, creep: .1, dash: .24, jaw: "chang-j" };
  if (SIZE["chang-t0"]) for (const i of [1, 2, 3]) SIZE["chang-t" + i] = SIZE["chang-t0"];
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, E = EV.EASY, list = Object.keys(K).filter((k) => SIZE[k] && SIZE[K[k].to]);
  for (const k of list) {
    const t = K[k]; for (const n of [k, t.to, ...(t.paw ? ["chang-t1", "chang-t2", "chang-t3", ...(SIZE[PAW.jaw] ? [PAW.jaw] : [])] : [])]) { EV.RIG[n] = SIZE[n]; if (!E.looks.includes(n)) E.looks.push(n); if (t.leg.includes(n)) EV.body.CUT[n] = { c: SIZE[n].c, neck: SIZE[n].neck, hem: HEM[n] || .46, arm: 9, hide: 1 }; }
    if (typeof t.rule === "string") t.rule = E.rules.push(t.rule); E.tell[k] = [t.name, t.rule, t.clue]; EV.finger.GRABS[k] = t.hand;
  }
  /** 변한 뒤 남은 길의 비율. q 0 변하기 시작 ~ 1 문턱 */
  function stalk(q, lead) { if (q * lead < .1) return 1; const d = 1 - PAW.dash / lead, n = HOP.filter((h) => q >= h[0]).length - 1, h = HOP[n], end = n + 1 < HOP.length ? HOP[n + 1][0] : d, v = h[1] - PAW.creep * Math.min(1, (q - h[0]) / (end - h[0])); if (q < d) return v; const z = Math.min(1, (q - d) / (1 - d)); return v * (1 - z * z); }
  /** 걸어오는 길. 문턱에 닿는 때는 다른 사람과 같고, 디디고 끌리는 박자만 다름. turn 초부터 bolong 은 뒷걸음 */
  function path(k, from, o) {
    const t = K[k], A = E.start - 4.5, far = Math.max(0, from - 4.5), T1 = o.far * far / A, T = T1 + o.near * Math.min(from, 4.5) / 4.5, turn = T - o.lead, end = t.wall ? turn : T, P = end / Math.max(1, Math.round(end / t.tug));
    const lin = (u) => (u < T1 ? from - A * u / o.far : Math.min(from, 4.5) - 4.5 * (u - T1) / o.near), f = (u) => {
      const back = t.wall && u >= turn, n = Math.floor(u / P), q = u / P - n, pull = (u, n = Math.floor(u / P)) => lin((n + ss((u / P - n) / .62)) * P), y = back ? lin(u) : t.paw && u >= turn ? pull(turn) * stalk((u - turn) / o.lead, o.lead) : pull(u);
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
  /** 호랑이: 때가 되면 등을 잠깐 끄고, 그 어둠 속에서 다른 자세로 바뀜. 다시 켜질 때 앞발이 바닥을 치는 낮은 소리 */
  function pad(f, jolt) {
    const q = (f.turned || 0) / f.lead, near = Math.max(0, 1 - Math.max(0, f.y) / 5), hit = (v) => { if (jolt) jolt(.3 + .5 * near); EV.sound.play("body" + (1 + f.paws % 2), { vol: .3 + .4 * near, rate: .62, pan: f.x, lp: 500 + 900 * near }); };
    if (f.rush || !f.path) { if (f.paws < 3) { f.paws = 3; f.who = SIZE[PAW.jaw] ? PAW.jaw : "chang-t3"; } return; }          // 닫히는 문으로 달려들 때
    const n = HOP.filter((h) => q >= h[0] - PAW.off * .5 / f.lead).length; if (n > f.paws) { f.paws = n; EV.turn.dark(PAW.off, 1); f.next = f.turned + PAW.off * .5; }
    if (f.next != null && f.turned >= f.next) { f.next = null; f.who = "chang-t" + HOP[f.paws - 1][2]; f.glow = HOP[f.paws - 1][3]; hit(); }
    if (q >= 1 - PAW.dash / f.lead && !f.dashed) { f.dashed = true; if (SIZE[PAW.jaw]) f.who = PAW.jaw; hit(); }
    f.lift = -.02 * near + .008 * Math.sin(EV.stage.st.t * 2.6);          // 낮게 숨을 쉼
  }
  /** 등이 꺼진 사이 바뀜(js/turn.js) */
  function swap(f) { const t = K[f.tale]; if (f.swapped) return; f.swapped = true; f.who = t.to; f.h *= SIZE[t.to].k || 1; f.turn = 1; f.lift = 0; if (t.paw) { f.paws = 1; f.who = "chang-t1"; f.glow = HOP[0][3]; f.broad = 2.3; f.x = f.tx = t.px || 0; } if (t.wall) { f.tx = 0; f.pull = 2; f.step = null; } }
  return { K, SIZE, LEAD, list, make, path, tick, swap };
})();
