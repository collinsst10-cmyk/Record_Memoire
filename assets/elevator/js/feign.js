/**
 * 심야 승강기 — 사람인 척하다 갑자기 달려드는 좀비(캐릭터팀 16, 콜린스 「달려오는 좀비는 사람인척하다가 갑자기 좀비로 달려드는걸로 하자」)
 * 이사 온 청년과 똑같이 상자를 들고 걸어옴 → 걸으면서 눈이 뜨이고 고개가 떨어짐 → 불이 한 번 나가며 상자를 떨어뜨리고 좀비로 전력 질주. 멈추지 않음
 * 단서 하나: 입가에서 목으로 흐른 피. 진짜 청년(H:mover)은 피가 없음. 얼굴이 드러나는 자리는 둘이 똑같이 UP 만큼 멀리(js/stage.js reveal)
 * 변하기 시작해 문턱까지 T.total 초(난이도의 빠르기 EASY.quick 를 곱함). 언제 닫아도 맞음: 문을 잡지 않고, 닫는 것을 보면 그 자리에서 변해 유리에 부딪힘
 * 층 줄 "M:feign"(뒤에 붙는 글자 없이). 떼(js/horde.js, "Z:")의 맨 앞사람도 이 모습으로 걸어옴
 * 그림: img/who/feign · -m1 · -m2 · -box(굽는 코드 scripts/elevator/feign.py), 달리는 몸은 bite-4 · 5(js/bite.js)
 */
window.EV = window.EV || {};
EV.feign = (function () {
  const PICS = ["feign", "feign-m1", "feign-m2", "feign-box"]; EV.RIG.feign = EV.RIG.mover; EV.body.CUT.feign = EV.body.CUT.mover; EV.RIG["feign-box"] = { w: 118 / 92, c: .5, neck: 1.2 };
  /* at 변하기 시작하는 자리(m) · early 만날 때마다 앞당기는 자리의 최대(m, 얼굴이 다 드러나는 5.4m 보다 가깝게) · lurch 고개가 떨어지며 걷는 초 · slow 그동안의 걸음(m/초) · dark 정전(초) · total 변하기 시작해 문턱까지(초) · rush 닫는 것을 보고 달려올 때의 빠르기(m/초) */
  const T = { at: 4.5, early: .4, lurch: .9, slow: 1, dark: .16, total: 2.4, rush: 4.6 }, UP = 1.2;
  const from = (f) => T.at + Math.min(T.early, (f.vl || 0) * .9);
  /** 떨어뜨린 상자. 바닥에 남음 */
  const box = (f) => ({ who: "feign-box", rig: "feign-box", human: true, prey: true, plain: true, x: f.x + (f.x > 0 ? -.34 : .34), y: Math.max(.3, f.y - .12), h: .27, ph: 0, step: 0, hold: true, on: false, rv: 1, glow: 2.4, noSmear: true });
  return { PICS, T, UP, from, box };
})();
