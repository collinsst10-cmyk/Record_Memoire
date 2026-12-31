// 복사본 — 고치지 말 것. 원본: assets/marble/js/com.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 컴퓨터 상대의 판단 가중치만 모아 둔 곳 (판단 방법은 bot.js). 모두 [초기값]
 * 난이도(얼마나 잘 따지나)와 성향(무엇을 좋아하나)은 따로. 돈 · 주사위 확률 · 규칙은 사람과 똑같고 여기서도 바꾸지 않음
 */
(function (root) {
  const X = {
    LEVELS: {
      // laps 내다보는 바퀴 수 · noise 점수 흔들림 · risk 파산 위험 · win 내 독점 · deny 상대 독점 방해
      normal: { name: "NORMAL", laps: 2.2, noise: .16, reserve: .9, win: .55, deny: .3, acquire: .75, smart: false, mate: .5, ask: 150 },
      smart: { name: "SMART", laps: 3.4, noise: 0, risk: 1.1, win: 1, deny: .9, acquire: 1, smart: true, mate: .85, ask: 60 },
    },
    // 주사위 막대를 멈추는 솜씨. 난이도와 상관없이 사람과 비슷하게(사용자 2026-12-31 「주사위 바는 사람하고 비슷한 조건이여야할것 같다」)
    //   막대는 한 칸을 약 45ms 에 지나가고, 손이 어긋나는 시간의 표준편차를 60ms 로 봄 → 칸으로 1.3. 딱 맞는 때 약 30%, 한 칸 옆 약 45%, 두 칸 넘게 약 25%
    hand: 1.3,
    STYLES: {
      builder: { name: "개발형", en: "DEVELOPER", build: 1.3, sight: 1, mono: 1, risk: .85, spend: 1 },
      investor: { name: "투자형", en: "INVESTOR", build: 1.05, sight: 1, mono: 1, risk: 1.35, spend: 1.1, late: 1.25 }, // spend: 3바퀴차까지 돈을 아낌 · late: 4바퀴차부터 투자
      tourist: { name: "관광형", en: "TRAVELER", build: .95, sight: 1.45, mono: .9, risk: 1, spend: 1 },
      monopolist: { name: "독점형", en: "MONOPOLIST", build: 1, sight: 1, mono: 1.5, risk: 1, spend: 1 },
    },
    // 승리까지 남은 칸 수마다의 값(만원) — 0칸이면 바로 이김
    near: [9000, 1600, 600, 260, 110, 45, 15],
    visit: 1 / 7,          // 한 바퀴에 어떤 칸에 설 확률(주사위 두 개 평균 7칸)
    // 팀전(사람 팀원에게도 같은 기준). 위 LEVELS 의 mate 팀원 수입을 내 것에 견주어 보는 비율 · ask 지원을 부탁할 만큼 더 이로워야 하는 정도(만원)
    //   normal 은 지원한 뒤 남길 돈(keep)만 보고, smart 는 팀의 이득과 내 위험을 견줌 · alive 팀원이 살아남는 값 · last 마지막 지원을 아끼는 값 · cover 천사 카드를 쓸 만한 통행료
    team: { keep: { broke: 100, toll: 300, buy: 500, build: 500 }, alive: 800, last: 150, cover: { normal: 100, smart: 250 }, spare: 200 }, // spare: SMART 는 도와준 뒤 팀원에게 이만큼은 남을 때만 부탁
    reserveMax: 900,       // NORMAL 이 남겨 두려는 현금의 상한
    hurt: 800,             // SMART 가 공격할 때 상대의 독점 가까움을 통행료에 견주는 단위
    lapTurns: 5.5,         // 한 바퀴에 걸리는 라운드 수의 어림
    asset: .5,             // 투자한 돈 가운데 되팔 수 있는 몫
    claw: { rich: 700, miss: 17 },  // 인형뽑기: 이만큼 있으면 뽑고, 가운데에서 어긋나는 정도(표준편차). 사람이 누르는 솜씨와 비슷하게
    square: { library: 90, gym: 400, bus: 130, claw: 120, capsule: 130, flea: 60, chance: 60, resort: -70, airport: 130, start: 0, market: 300, play: 150 }, // 특수 칸에 서는 값의 어림(만원)
    macau: { rich: 4, join: .7, on: [.5, .3], all: .35, behind: .5 }, // all · behind: 후반전에 총자산이 1등의 behind 배도 안 되면 이 확률로 올인(역전을 노림) · 마카오: 판돈의 몇 배가 있어야 거나(걸 수 있는 판돈 가운데 고르게) · 참가 확률 · 한 번 · 두 번 맞힌 뒤 이어 갈 확률
    again: 90,             // 더블로 한 번 더 굴리는 값의 어림
  };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).com = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
