// 복사본 — 고치지 말 것. 원본: assets/marble/js/com.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 컴퓨터 상대의 판단 가중치만 모아 둔 곳 (판단 방법은 bot.js). 모두 [초기값]
 * 난이도(얼마나 잘 따지나)와 성향(무엇을 좋아하나)은 따로. 돈 · 주사위 확률 · 규칙은 사람과 똑같고 여기서도 바꾸지 않음
 */
(function (root) {
  const X = {
    // 세 난이도(사용자 2027-01-01 「난이도 3개로 하자 보통, 어려움, 매우 어려움」 「보통도 꽤 잘하게 해줘 … 이름에 걸맞게」). 셋 다 같은 것을 따지고, 얼마나 멀리 · 정확히 보는지가 다름. 숨은 정보 · 확률 조작은 어느 난이도에도 없음
    //   see 저마다 어느 칸에 설지 내다보는 차례 수(0 이면 어느 칸이나 같다고 봄) · laps 본전을 따지는 바퀴 수 · noise 점수 흔들림 · slip 두 번째로 좋은 것을 고르는 실수의 확률
    //   risk 파산 위험 · win 내 독점 · deny 상대 독점 방해 · lead 1등이거나 이기기 직전인 상대를 더 견제하는 정도 · acquire 인수 · hit 상대의 벌이를 줄이는 값 · mate 팀원 수입 · ask 지원을 부탁할 만큼 더 이로워야 하는 정도(만원)
    //   save 통행료를 막는 캡슐 · 카드를 판에서 가장 큰 통행료의 이 몫보다 클 때 씀 · wait 캡슐을 좋은 때까지 아끼는 정도(1 이면 items 의 값만큼 이로울 때)
    //   hand 손으로 하는 것(사용자 「인간처럼 하자 … 어려움으로 올라갈수록 피지컬이 좋다고」 「주사위 맞추는 것도 인간같게」). 모두 표준편차라 매우 어려움도 빗나감
    //     aim 주사위 막대가 어긋나는 칸(한 칸 약 45ms) · tap 헬스 404 연타 [평균, 퍼짐] · claw 집게가 어긋나는 정도(9 로 나눈 것이 기계 폭 100 에서의 퍼짐) · rich 인형뽑기를 할 만큼 가진 돈 · play 미니게임 { off 어긋남 배수 · late 순간 승부에서 가장 빠른 반응(ms) · miss 아예 놓칠 확률 }
    LEVELS: {
      normal: { name: "보통", see: 0, laps: 3, noise: .1, slip: .06, risk: 1, win: .85, deny: .55, lead: 0, acquire: .9, hit: .25, mate: .7, ask: 100, save: 0, wait: .5, hand: { aim: 1.5, tap: [22, 4], claw: 24, rich: 700, play: { off: 1.15, late: 310, miss: .1 } } },
      smart: { name: "어려움", see: 1, laps: 3.4, noise: .03, slip: .01, risk: 1.1, win: 1, deny: .95, lead: .25, acquire: 1, hit: .45, mate: .85, ask: 60, save: .35, wait: .8, hand: { aim: 1.1, tap: [27, 4], claw: 19, rich: 500, play: { off: .9, late: 292, miss: .06 } } },
      master: { name: "매우 어려움", see: 3, laps: 3.6, noise: 0, slip: 0, risk: 1.1, win: 1.1, deny: 1.1, lead: .5, acquire: 1, hit: .6, mate: .9, ask: 40, save: .5, wait: 1, hand: { aim: .8, tap: [32, 4], claw: 15, rich: 400, play: { off: .7, late: 275, miss: .04 } } },
    },
    ahead: 3,              // 매우 어려움이 내다보는 차례 수(bot.js 의 trail)
    again2: 2.3,             // 통발: 그 뒤로 더 지나갈 바퀴 수의 어림
    ruin: .5,              // 땅을 다 팔아도 못 낼 통행료를 만날 때 잃는 것으로 보는 총자산의 몫
    then: .35,             // 매우 어려움: 다음 차례의 값을 지금에 견주어 보는 비율
    trick: 110,            // 이보다 덜 좋은 캡슐은 속여서 건넬 수 있으면 건넴(items 의 값)
    // 캡슐마다 「이만큼 이로우면 쓸 만한 때」(만원). 캡슐을 고를 때의 좋은 순서도 이것
    items: { balloon: 450, lock: 170, scooter: 320, ttakji: 150, top: 60, yoyo: 120, home: 200, horn: 200, block: 150, slip: 220, dash: 260, toxin: 90, twice: 60, umbrella: 330, mirror: 240, hand: 150, cure: 90, bookmark: 180, vbreak: 300, vcool: 120, vswap: 120, vweb: 40, vhalf: 180, vsleep: 110, vleech: 250, vban: 40, vrain: 250, vwipe: 240, castle: 120 },
    STYLES: {
      builder: { name: "개발형", en: "DEVELOPER", build: 1.3, sight: 1, mono: 1, risk: .85, spend: 1 },
      investor: { name: "투자형", en: "INVESTOR", build: 1.05, sight: 1, mono: 1, risk: 1.35, spend: 1.1, late: 1.25 }, // spend: 3바퀴차까지 돈을 아낌 · late: 4바퀴차부터 투자
      tourist: { name: "관광형", en: "TRAVELER", build: .95, sight: 1.45, mono: .9, risk: 1, spend: 1 },
      monopolist: { name: "독점형", en: "MONOPOLIST", build: 1, sight: 1, mono: 1.5, risk: 1, spend: 1 },
    },
    // 승리까지 남은 칸 수마다의 값(만원) — 0칸이면 바로 이김
    near: [9000, 1600, 600, 260, 110, 45, 15],
    visit: 1 / 7,          // 한 바퀴에 어떤 칸에 설 확률(주사위 두 개 평균 7칸)
    // 팀전(사람 팀원에게도 같은 기준): alive 팀원이 살아남는 값 · last 마지막 지원을 아끼는 값 · cover 천사 카드를 쓸 만한 통행료 · spare 도와준 뒤 팀원에게 이만큼은 남을 때만 부탁 · guard 내 땅을 지키는 카드를 쓸 만한 값
    team: { alive: 800, last: 150, cover: 250, spare: 200, guard: 120 },
    hurt: 800,             // 공격할 때 상대의 독점 가까움을 통행료에 견주는 단위
    lapTurns: 5.5,         // 한 바퀴에 걸리는 라운드 수의 어림
    asset: .5,             // 투자한 돈 가운데 되팔 수 있는 몫
    square: { library: 90, gym: 400, bus: 130, claw: 120, capsule: 130, flea: 60, chance: 60, resort: -70, airport: 130, start: 0, market: 300, play: 150 }, // 특수 칸에 서는 값의 어림(만원)
    macau: { rich: 4, join: .7, on: [.5, .3], all: .35, behind: .5 }, // all · behind: 후반전에 총자산이 1등의 behind 배도 안 되면 이 확률로 올인(역전을 노림) · 마카오: 판돈의 몇 배가 있어야 거나(걸 수 있는 판돈 가운데 고르게) · 참가 확률 · 한 번 · 두 번 맞힌 뒤 이어 갈 확률
    again: 90,             // 더블로 한 번 더 굴리는 값의 어림
  };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).com = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
