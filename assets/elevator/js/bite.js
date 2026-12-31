/**
 * 심야 승강기 — 주민을 덮쳐 무는 것(캐릭터팀 7, 콜린스 「좀비가 달려와서 주민을 덥쳐서 무는 연출도 하자」)
 * 주민이 걸어옴 → 먼 등이 꺼지며 뒤에서 뛰는 발소리 → 주민이 멈춤 → 어둠 → 이미 매달려 물고 있음 → 어둠 → 바닥 → 고개만 듦 → 문까지 달려옴
 * 물린 주민은 태울 수 없고 놓친 것으로 치지 않음. 언제 닫아도 맞음
 */
window.EV = window.EV || {};
EV.bite = (function () {
  /* 그림 이름 → 너비/높이. 0 쓰러진 주민 · 1 매달려 묾 · 2 바닥에서 묾(얼굴이 어둠에 묻힘) · 3 고개를 듦 · 4 · 5 달려오는 두 장(좌우로 번갈아). 굽는 코드 scripts/elevator/bite.py */
  const ART = { "bite-0": 2.85, "bite-1": .662, "bite-2": .995, "bite-3": .995, "bite-4": .672, "bite-5": .672 }, WHO = Object.keys(ART); for (const k of WHO) EV.RIG[k] = { w: ART[k], c: .5, neck: 1.2 };
  /* 때(초): walk 걸어옴 · lamps 등이 꺼지는 간격 · freeze 주민이 멈춰 선 시간 · d1 어둠 · hang 매달려 있음 · d2 어둠 · eat 바닥 · look 이쪽을 봄 · run 문턱까지. 매달린 것이 보인 때부터 문턱까지 3.4초쯤 */
  const T = { lamps: .32, freeze: .34, d1: .15, hang: .62, d2: .2, eat: .75, look: .55, run: 1.25 }, Y = { from: 6, stop: 3.5, fall: 3, far: 12 }, CHASE = 1.35;
  /** 무는 몸의 떨림: 물고 고개를 흔드는 짧은 경련 */
  const gnaw = (f, t, k = 1) => { t = Math.floor(t * 16) / 16; const j = Math.sin(t * 31) * Math.exp(-((t * 2.4) % 1) * 3); f.lean = .05 * j * k; f.x = f.x0 + .025 * j * k; };
  /** 달려오는 몸: 두 장을 한 걸음마다 바꾸고, 바뀔 때마다 자리도 툭 옮겨 옴. y0 → y1 을 sec 초에, x 는 x0 → x1 */
  const STEP = .125, run = (f, t, y0, y1, sec, x0 = 0, x1 = 0) => { const n = Math.floor(t / STEP + 1e-4), u = Math.min(1, (n + .35 * (t / STEP - n)) * STEP / sec), q = u * (.6 + .4 * u); f.y = t >= sec ? y1 : y0 - (y0 - y1) * q; f.x = x0 + (x1 - x0) * Math.max(0, u - .62) / .38 + (n % 2 ? .06 : -.06); f.who = f.rig = n % 2 ? "bite-5" : "bite-4"; f.drop = 0; f.lean = n % 2 ? .04 : -.04; if (n !== f.k) { f.k = n; return true; } return false; };
  const H = { "bite-0": .37, "bite-1": 1.84, "bite-2": 1.24, "bite-3": 1.24, "bite-4": 1.76, "bite-5": 1.76 };          // 그림 높이(m). 몸을 숙이고 뛰니 쳐든 손끝까지의 높이. 문 앞에서도 두 손이 문틀 안에 들어옴
  return { WHO, H, T, Y, CHASE, gnaw, run };
})();
