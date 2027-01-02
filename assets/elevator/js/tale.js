/**
 * 심야 승강기 — 세계 귀신 셋(캐릭터팀 12, 콜린스 2026-12-31 「귀신 넷 준비해」). 그림 글은 프로젝트 폴더 elevator/characters/세계귀신_프롬프트.md
 *   dulla 둘라한(아일랜드) · bolong 순델 볼롱(인도네시아) · chang 창귀(한국). 층에는 "M:dulla" 처럼 적음
 * 셋 다 주민인 척 걸어오다가, 문 앞에서 멈추지 않고 오는 도중에 등이 .3초 꺼진 사이 바뀌어 그대로 들어옴. 바뀌는 순서는 js/turn.js 와 같음
 * 그림이 오면: python3 scripts/elevator/tale.py 이름 처음.png 변한것.png → 그림 두 장과 아래 SIZE 한 줄이 저절로 생김. SIZE 에 없는 귀신은 켜지지 않고 게임에 아무 영향이 없음
 */
window.EV = window.EV || {};
EV.tale = (function () {
  /* 그림에서 잰 값 {그림: {w 너비/키, c 몸 가운데, neck 목 높이, k 처음 그림에 대한 키}}. scripts/elevator/tale.py 가 적음 */
  const SIZE = /*SIZE*/{"dulla": {"w": 0.416, "c": 0.588, "neck": 0.845, "k": 1}, "dulla-z": {"w": 0.476, "c": 0.588, "neck": 0.967, "k": 0.873}, "bolong": {"w": 0.211, "c": 0.541, "neck": 0.845, "k": 1}, "bolong-b": {"w": 0.314, "c": 0.487, "neck": 0.845, "k": 1.0}, "chang": {"w": 0.336, "c": 0.545, "neck": 0.845, "k": 1}, "chang-t0": {"w": 0.697, "c": 0.5, "neck": 0.95, "k": 1.379}, "chang-r0": {"w": 0.694, "c": 0.5, "neck": 0.95, "k": 1.379}, "chang-j": {"w": 0.758, "c": 0.5, "neck": 0.95, "k": 1}, "slim": {"w": 0.322, "c": 0.505, "neck": 0.845, "k": 1}, "slim-l": {"w": 0.783, "c": 0.495, "neck": 0.845, "k": 0.844}, "vamp": {"w": 0.327, "c": 0.456, "neck": 0.845, "k": 1}, "vamp-z": {"w": 0.353, "c": 0.46, "neck": 0.845, "k": 1.0}, "medu": {"w": 0.314, "c": 0.507, "neck": 0.845, "k": 1}, "medu-z": {"w": 0.459, "c": 0.507, "neck": 0.845, "k": 1.0}, "wolf": {"w": 0.375, "c": 0.477, "neck": 0.845, "k": 1}, "wolf-z": {"w": 0.482, "c": 0.483, "neck": 0.845, "k": 0.995}}/*SIZE*/;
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
    chang: { name: "사람의 윤곽을 한 것", to: "chang-t0", paw: true, dim: .1, face: .36, end: [.46, .3, .56], h: 1.74, leg: [], x: .16, tug: .8, how: [""], not: [],
      clue: "발끝이 바닥에 끌리고 있었다.", rule: 9,
      hand: { free: true, pic: "paw", tone: "#b5b0a8", gray: .3, hands: [{ s: 1, z: 1.02, way: "clench", size: .44 }] } },
    /* 서양 괴물 넷(콜린스 2027-01-02 「슬렌더라던지 흡혈귀라던지 서양 괴물 귀신도 추가하자」). 그림 글은 elevator/characters/서양괴물_프롬프트.md (501~508). 걸음은 다른 주민과 같음 */
    slim: { name: "옷이 작아진 청년", to: "slim-l", face: .5, end: [.5, .42, .5], h: 1.76, leg: ["slim"], skit: true, how: ["", "sil", "near"], not: [],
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
  const HEM = { dulla: .402, "bolong-b": .396, slim: .39, vamp: .39, "vamp-z": .39, medu: .36, "medu-z": .36, wolf: .355, "wolf-z": .335 };                         // 몸 조각의 아래 끝. 내린 손이 다 들어가야 손이 늘어지지 않음(손끝 바로 아래)
  const LEAD = [[3, 2.75], [11, 2.5], [99, 2.35]];
  /* 창귀와 호랑이. 콜린스 2027-01-02 「호랑이에 물린 사람은 사람인 것 같은 실루엣을 보이다가 호랑이가 보이면서 호랑이만 엘베로 빠르게 뛰어와야지」 「장산범 같은 컨셉」(사람인 척 꾀어내는 원리만)
     사람의 검은 윤곽(dim)으로 옴 → 등이 꺼졌다 켜지면 어둠 속의 눈 둘과 물려 있는 사람 → 다시 꺼졌다 켜지면 사람은 없고 호랑이만 몸을 낮춤 → 마지막에 뛰어옴
     HOP [변한 뒤 몇 초(lead 에 대한 비율), 그때 남은 길의 비율, 그림, 밝기] · run 뛰기 시작하는 때(lead 에 대한 비율) · leaps 뜀 수 · hop 뛰어오르는 높이(m) · off 등이 꺼지는 초 · jaw 뛰는 그림 · tall 그때의 키(m) */
  const HOP = [[0, .9, "chang-t1", 2.6], [.36, .84, "chang-r0", 2.8]], PAW = { off: .15, creep: .04, run: .58, leaps: 3, hop: .2, jaw: "chang-j", tall: 2.25 };
  if (SIZE["chang-t0"]) SIZE["chang-t1"] = SIZE["chang-t0"]; const PAWS = ["chang-t1", "chang-r0", PAW.jaw].filter((n) => SIZE[n]);
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, E = EV.EASY, list = Object.keys(K).filter((k) => SIZE[k] && SIZE[K[k].to]);
  for (const k of list) {
    const t = K[k]; for (const n of [k, t.to, ...(t.paw ? PAWS : [])]) { EV.RIG[n] = SIZE[n]; if (!E.looks.includes(n)) E.looks.push(n); if (t.leg.includes(n)) EV.body.CUT[n] = { c: SIZE[n].c, neck: SIZE[n].neck, hem: HEM[n] || .46, arm: 9, hide: 1 }; }
    if (typeof t.rule === "string") t.rule = E.rules.push(t.rule); E.tell[k] = [t.name, t.rule, t.clue]; EV.finger.GRABS[k] = t.hand;
  }
  /** 변한 뒤 남은 길의 비율. q 0 변하기 시작 ~ 1 문턱 */
  function stalk(q, lead) { if (q * lead < .1) return 1; const n = HOP.filter((h) => q >= h[0]).length - 1, h = HOP[n], end = n + 1 < HOP.length ? HOP[n + 1][0] : PAW.run; if (q < PAW.run) return h[1] - PAW.creep * (q - h[0]) / (end - h[0]); const z = Math.min(1, (q - PAW.run) / (1 - PAW.run)); return (h[1] - PAW.creep) * (1 - z * (.55 + .45 * z)); }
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
    if (t.dim) f.rv = t.dim;          // 사람인 것 같은 검은 윤곽
    if (t.wall) { const s = Math.random() < .5 ? -1 : 1, T = EV.stage; f.side = s; f.turn = -s; f.x = f.tx = s * (T.WALL - SIZE[k].w * t.h / 2 / T.KX); } else f.x = f.tx = t.x || 0;          // 그림은 등이 왼쪽. 오른쪽 벽이면 뒤집음
    return f;
  }
  /** 네 팔다리로 짚고 오는 것(길어진 주민): 온 거리에 맞춰 이쪽저쪽으로 무게를 옮기며 뚝뚝 끊겨 옴 */
  function skit(f, foot) { const d = f.y / .3, n = Math.floor(d), q = d - n; f.tilt = (n % 2 ? 1 : -1) * .035 * (1 - ss(q / .35) * .2); f.lift = .05 * Math.sin(Math.PI * q); if (f.ski != null && n !== f.ski && f.y > 0) foot(f); f.ski = n; }
  /** 걷는 동안 game.js step 이 부름: 디디고 끌리는 소리 */
  function tick(f, foot, jolt) { if (f.paws != null) return pad(f, jolt); if (K[f.tale].skit && f.swapped) return skit(f, foot); if (!f.path || !K[f.tale].tug || f.turned != null && K[f.tale].wall) return; const p = f.path(f.pt || 0); f.lift = p.lift; if (f.beat != null && p.beat > f.beat && f.y > 0) foot(f); f.beat = p.beat; }
  /** 호랑이: 때가 되면 등을 잠깐 끄고 그 어둠 속에서 바뀜. 뛸 때는 앞발이 닿을 때마다 낮은 소리와 흔들림 */
  function pad(f, jolt) {
    const q = (f.turned || 0) / f.lead, near = Math.max(0, 1 - Math.max(0, f.y) / 5), hit = (k) => { if (jolt) jolt(k * (.35 + .6 * near)); EV.sound.play("body" + (1 + f.paws % 2), { vol: k * (.34 + .4 * near), rate: .62, pan: f.x, lp: 500 + 900 * near }); }, bare = () => { f.who = PAW.jaw; f.h = PAW.tall; f.glow = 1.35; };
    if (f.rush || !f.path) { if (!f.dashed) { f.dashed = true; f.lift = f.tilt = 0; bare(); } return; }          // 닫히는 문으로 달려들 때
    const n = HOP.filter((h) => q >= h[0] - PAW.off * .5 / f.lead).length; if (n > f.paws) { f.paws = n; EV.turn.dark(PAW.off, 1); f.next = f.turned + PAW.off * .5; }
    if (f.next != null && f.turned >= f.next) { const h = HOP[f.paws - 1]; f.next = null; f.who = h[2]; f.glow = h[3]; hit(.5); }
    if (q < PAW.run) { f.lift = -.05 * ss((q - PAW.run + .12) / .12) + .008 * Math.sin(EV.stage.st.t * 2.6); return; }          // 뛰기 직전에 몸을 낮춤
    const z = Math.min(1, (q - PAW.run) / (1 - PAW.run)) * PAW.leaps, i = Math.min(PAW.leaps - 1, Math.floor(z)), u = Math.min(1, z - i); if (i !== f.leap1) { f.leap1 = i; f.paws++; bare(); hit(1); }
    f.lift = PAW.hop * 4 * u * (1 - u); f.tilt = (i % 2 ? -1 : 1) * .05 * Math.sin(Math.PI * u);
  }
  /** 등이 꺼진 사이 바뀜(js/turn.js) */
  function swap(f) { const t = K[f.tale]; if (f.swapped) return; f.swapped = true; f.who = t.to; f.h *= SIZE[t.to].k || 1; f.turn = 1; f.lift = 0; if (t.paw) { f.paws = 1; f.who = "chang-t1"; f.glow = HOP[0][3]; f.rv = 1; f.broad = 2.3; f.x = f.tx = t.px || 0; } if (t.wall) { f.tx = 0; f.pull = 2; f.step = null; } }
  return { K, SIZE, LEAD, list, make, path, tick, swap };
})();
