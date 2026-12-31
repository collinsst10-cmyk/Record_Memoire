/**
 * 심야 승강기 — 주민을 덮쳐 무는 것(캐릭터팀 7, 콜린스 「좀비가 달려와서 주민을 덥쳐서 무는 연출도 하자」)
 * 주민이 걸어옴 → 먼 등이 꺼지며 뒤에서 뛰는 발소리 → 주민이 멈춤 → 어둠 → 이미 매달려 물고 있음 → 어둠 → 바닥 → 고개만 듦 → 문까지 달려옴
 * 물린 주민은 태울 수 없고 놓친 것으로 치지 않음. 언제 닫아도 맞음. 그림은 아직 윤곽뿐(scripts/elevator/bite.py) — 새 그림이 오면 ART 만 고침
 */
window.EV = window.EV || {};
EV.bite = (function () {
  /* 그림 이름 → [너비/높이, 키(m)]. 0 쓰러진 주민 · 1 매달려 묾 · 2 바닥에서 묾 · 3 고개를 듦 */
  const ART = { "bite-0": [.9, 2], "bite-1": [.9, 2], "bite-2": [.9, 2], "bite-3": [.9, 2] }, WHO = Object.keys(ART); for (const k of WHO) EV.RIG[k] = { w: ART[k][0], c: .5, neck: 1.2 };
  /* 때(초): walk 걸어옴 · lamps 등이 꺼지는 간격 · freeze 주민이 멈춰 선 시간 · d1 어둠 · hang 매달려 있음 · d2 어둠 · eat 바닥 · look 이쪽을 봄 · run 문턱까지. 매달린 것이 보인 때부터 문턱까지 3.4초쯤 */
  const T = { lamps: .32, freeze: .34, d1: .15, hang: .62, d2: .2, eat: .75, look: .55, run: 1.25 }, Y = { from: 7.4, stop: 4.7, fall: 4.1 };
  /** 무는 몸의 떨림: 물고 고개를 흔드는 짧은 경련 */
  const gnaw = (f, t, k = 1) => { t = Math.floor(t * 16) / 16; const j = Math.sin(t * 31) * Math.exp(-((t * 2.4) % 1) * 3); f.lean = .05 * j * k; f.x = f.x0 + .025 * j * k; f.neck = 0; };
  /** 달려오는 몸(0~1). 두 손을 앞으로, 어깨가 흔들림 */
  const run = (f, t, y0) => { t = Math.floor(t * 16) / 16; const u = Math.min(1, t / T.run), q = u * (.55 + .45 * u); f.y = y0 - (y0 + .05) * q; f.ph = .1 + (y0 - f.y) / 1.9; f.amp = f.run = Math.min(1, t / .12); f.fast = 1; f.crouch = .16; f.armF = .95 + .25 * Math.sin(t * 15); f.tilt = .22 * Math.sin(t * 11); f.lean = .05 * Math.sin(t * 9); f.style = { arms: 1.2, sway: 1.8, bob: 1.3, head: .5 }; return u; };
  return { WHO, T, Y, gnaw, run };
})();
