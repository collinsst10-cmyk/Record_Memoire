/**
 * CREW MARBLE — 경기의 박자: 말 · 건물 · 사건 사이의 쉼을 이 표 하나로 조절(사용자 「게임 진행이 너무 빨라 … 즐길 틈이 없다」 2026-12-26)
 * 단위 ms, 설정 「빠르기 = 보통」 기준. 판을 누르면 넘어가고, 「빠르게」 · 「연출 짧게」는 여기에 배율을 곱함
 * 장면은 짧게(사용자 「컷신들이 너무 길어서 좀 게임이 지루해짐」 「처음에 드는 컷신 빼고 그냥 바로 주요컷신으로 들어가」 2026-12-27): 도착만 알리는 전체 화면은 두지 않고, 큰 장면도 2초대. 말 걷기 · 주사위 · 건물 떨어지는 박자는 그대로 둠
 * 온라인에서 고를 시간은 연출만큼 늘려 줌: economy.js 의 moveShowSeconds · comShowSeconds — 박자를 크게 바꾸면 함께 볼 것
 */
(function (root) {
  const CM = root.CM || (root.CM = {});
  CM.tempo = {
    com: 1.1,                              // 컴퓨터 차례의 배율(1 = 사람과 같음)
    comTurn: 520, comReady: 380, comHold: 700, comLet: 170, // 컴퓨터가 주사위를 굴리는 모습(js/comshow.js): 말을 비춤 · 단추 앞에서 숨 고르기 · 막대가 끝까지 차는 시간 · 놓은 뒤
    comThink: 1150, comPick: 330, comWait: 60, // 살지 고민하는 시간 · 누른 뒤 · 다음 수를 부르기 전(그 밖의 고르기는 650)
    dice: 650, diceBig: 950,               // 주사위가 멈춘 뒤 합을 읽는 시간 · 더블이나 목표 성공
    hop: 330, hopFar: 290,                 // 말이 한 칸 뛰는 시간 · 9칸 이상 갈 때(마지막 두 칸은 저절로 더 느림)
    arrive: 380,                           // 마지막 칸에 내려선 뒤 숨 고르기
    runStep: 95, runMax: 4200,             // 카드로 달려갈 때 한 칸 · 한 바퀴의 최대(사용자 「조금은 빠르게」 2026-12-26)
    flyStep: 55, flyMax: 2200,             // 비행기로 칸을 지나갈 때 한 칸 · 최대
    land: 380,                             // 도착한 칸이 눌리며 빛나는 시간. 끝나면 바로 구매 창 · 월급 · 고르기로
    window: 300,                           // 창이 열리기 전
    coins: 780, count: 900,                // 돈이 날아가는 시간 · 숫자가 바뀌는 시간
    build: 560, buildGap: 420, built: 800,  // 건물 하나가 내려앉는 시간 · 다음 건물까지 · 다 지은 모습을 보는 시간
    after: { buy: 300, build: 200, acquire: 400, pay: 300, salary: 150, prize: 300, tax: 300, refund: 400, move: 0 }, // 이 일이 끝난 뒤의 쉼
    scene: { landmark: 2300, sight: 950, mono: 2600, broke: 2400, win: 1300 }, // 큰 장면: 랜드마크 · 관광지 구매(js/slam.js) · 컬러 독점 · 파산(js/moment.js) · 승리 화면으로 가기 전 이긴 땅을 비추는 시간
    level: [0, 0, 1500, 1700, 2100],       // 레벨 업(js/levelup.js): Lv.2 · 3 · 4
    flight: 2000, flightPay: 2700,         // 비행 장면(js/flight.js) · START 를 지나며 월급까지 받을 때
    wage: 1200, hot: 1000, near: 850,      // 월급 글자가 떠 있는 시간 · HOT CITY 발표 · 칸으로 다가가 보여 줄 때(올림픽 개최)
    got: 850, read: 2200,                  // 산 카드를 보여 주는 시간 · 찬스카드 읽는 시간(누르면 닫힘)
    chance: { quake: 1650, ufoIn: 620, ufoNext: 420, abduct: 1050, dark: 1000, dust: 1250, germ: 1300, guard: 1500, swap: 1350, plant: 900, pull: 620, sell: 1150, rain: 1000, jackpot: 2200, keep: 620, use: 1050 }, // 찬스카드 효과가 판에서 벌어지는 시간(js/chance-show.js): 지진 · 비행접시 등장 · 다음 칸으로 · 끌어올림 · 정전 · 황사 · 전염병 · 막기 · 교환 · 깃발 꽂기 · 뽑기 · 매각 · 돈 · JACKPOT · 카드 보관 · 카드 쓰기
    mine: 700,                             // 「내 차례!」
    turn: 350                              // 다음 사람에게 넘어가기 전
  };
})(globalThis);
