// 복사본 — 고치지 말 것. 원본: assets/marble/js/economy.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 경제 · 규칙 숫자를 모아 둔 곳 (단위: 만원)
 * 확정값 · 초기 밸런스 적용안 · 미확정(TODO)을 나눠 적음. 도시마다 숫자를 따로 박지 않고 토지 가격 × 배율로만 계산
 */
(function (root) {
  const X = {
    // 표시: [확정] 사용자 결정 · [초기값] 시험 뒤 사용자 승인으로만 바꿈 · [미정] 판이 돌아가게 넣어 둔 임시 처리(docs/marble/RULES.md)
    // ── [확정] 2026-12-25 통합 지시서 ──
    // 바퀴차(시작 = 1)마다 다른 값: at(목록, 바퀴차). 목록 끝 값이 상한
    salary: [800, 800, 800, 900, 1000], // 3 · 4명, 팀전 「4명 게임할때 돈이 너무 부족하다」 2026-12-28(그 전 400·600·800·900·1000) START 통과 · 도착 월급
    salaryAt: "before",                // [확정 2026-12-26] before: 방금 마친 바퀴의 월급(첫 도착 = 1바퀴의 월급) | after: 새로 들어서는 바퀴의 월급
    resortFee: [100, 150, 200, 300, 400], // [확정 2026-12-26] 「너무 싸다 탈출하는게」 → 카드에서 고른 금액(그 전 40·80·160·240·240)
    airFare: [20, 30, 40, 50, 50],
    at: (list, lap) => list[Math.min(Math.max(lap, 1), list.length) - 1],
    startCash: 3000,                   // 초기 자금(3 · 4명, 팀전). 그 전 2000(위와 같은 요청)
    // 1:1(두 명으로 시작한 경기)에서만 쓰는 숫자 — 여기 없는 것은 위아래의 공통 숫자(사용자 2026-12-27 「1:1일때랑 여러명일때랑 규칙을 다르게」)
    //   돈은 넉넉하게: 사용자 「1:1 에서는 부동산을 많이 사는 재미」 「너무 고민하게는 하지마 충분히 살 수 있어야해」 2026-12-27
    //   toll: 「통행료가 약해서 긴장감이 덜함」 2026-12-27 → 땅은 그대로, 건물이 클수록 크게(그 전 .2 · .4 · .8 · 1.6 · 3.2 → .2 · .5 · 1.1 · 2.4 · 5) → 「파산확률 좀 더 높여봐」 「35프로는 나오게」 2026-12-28 · acquireRate(인수 배율)도 넣을 수 있음
    pair: { startCash: 3000, salary: [1000, 1200, 1200, 1200, 1200], toll: [.2, .6, 1.5, 3, 6] },
    levels: ["토지", "에어비앤비", "부티크 호텔", "그랜드 호텔", "랜드마크"],
    levelsEn: ["LAND", "AIRBNB", "BOUTIQUE HOTEL", "GRAND HOTEL", "LANDMARK"],
    unlockLap: [1, 1, 1, 2, 3],        // [확정 2026-12-26] 시작부터 부티크 호텔까지, 한 바퀴 뒤 그랜드 호텔, 두 바퀴 뒤 랜드마크. 단계마다 풀리는 바퀴차(사람마다 따로 · 시작 = 1바퀴차) · 아래 단계를 건너뛰어도 됨 · 올릴 때는 차액만

    landmarkAfter: 3,                  // [확정 2026-12-27] 「랜드마크 바로 안되게」 「그랜드호텔 짓고 나서」 「그 다음 기회 있을때」: 이 단계가 이미 서 있는 도시만 랜드마크로. 없으면 예전처럼 건너뛰어 지음
    startBuild: true,                  // [확정 2026-12-27] START 에 딱 도착하면 내 도시 하나를 골라 한 단계(건설비는 그대로 · 안 해도 됨)
    homeCure: true,                    // [확정 2026-12-27] 내 땅에 내가 도착하면 그 칸의 불리한 효과(통행료를 줄이는 카드: 정전 · 황사 · 전염병)가 풀림

    // ── [초기값] ──
    rounding: "round",                 // [미정] 소수점: round 반올림 | floor 내림 | ceil 올림 — 모든 금액이 이 한 곳을 따름
    price: {
      // 도시는 2026-12-26 「도시 사는게 너무 비싸던데」 → 약 20% 낮춤(그 전 상하이 100 ~ 뉴욕 600)
      shanghai: 80, taipei: 100, osaka: 110, kyoto: 130, singapore: 160,
      tokyo: 180, istanbul: 190, athens: 210, dubai: 220, sydney: 240,
      prague: 260, vienna: 270, berlin: 290, rome: 300, barcelona: 320, amsterdam: 340,
      paris: 370, london: 390, lucerne: 420, santorini: 450, "new-york": 480,
      uyuni: 250, "grand-canyon": 350, jungfrau: 450, lofoten: 550,
      ryokan: 300, "universal-studios": 400, disneyland: 600,
    },
    build: [0, .4, .8, 1.5, 2.5],           // 누적 건설비 = 토지 가격 × 배율
    toll: [.2, .5, 1.1, 2.4, 4.5],     // 단계별 기본 통행료 = tollBase × 배율(3 · 4명, 팀전). 돈을 늘린 만큼 큰 건물만 올려 경기가 늘어지지 않게(그 전 1 · 2 · 3.5)
    // 도시 통행료의 기준 = flat + 땅값 × slope. 「너무 3,4면 쪽에만 통행료가 몰빵이야」 「1,2면 도시들 통행료 좀 올리자」 2026-12-28 → 싼 도시도 무섭게(그 전 땅값 그대로)
    tollBase: { flat: 160, slope: .65, unit: 10 }, // unit: 단계별 통행료를 이 단위로 맞춤
    acquire: { enabled: true, rate: 1.5, maxLevel: 3, types: ["city"], buildAfter: true }, // 인수: 기본 가치의 150%(그 전 120%, 「인수비용 좀 더 올려」 2026-12-28)(앞 주인이 얼마에 샀는지와 상관없음 → 되풀이해도 오르지 않음) · 랜드마크와 관광지는 인수 불가. [미정] buildAfter: 인수 뒤 바로 건설
    // [확정 2026-12-26] 부동산의 값은 셋(engine.js): base 기본 가치(땅값 + 단계) | paid 실제 취득원가(지금 주인이 낸 돈) | min 둘 중 낮은 값
    //   asset 총자산 · sell 매각 기준가 · acquire 인수 가격의 기준. swap: 도시 교환 뒤 취득원가 — land 땅을 따라감(사용자 확정 2026-12-26) | owner 저마다 내준 땅의 취득원가를 이어받음(총자산이 그대로)
    basis: { asset: "paid", sell: "min", acquire: "base", swap: "land" },
    sellRate: .5,                      // 매각 대금 = 매각 기준가의 절반(은행 매각 · 강제 매각)
    bankrupt: { toCreditor: true, sellFirst: true }, // [확정] 땅은 주인 없는 상태로, 남은 현금은 받을 사람에게. [미정] sellFirst: 남은 현금에 매각 대금을 넣을지

    // 통행료 특수 효과. stack: add(합산: 2배+2배=3배) | multiply(곱) | max(가장 큰 것만) · 일반 도시에만
    monopoly: { rate: 2 },
    hot: { count: 3, every: 5, rate: 2, repeat: true },   // [확정] 인기 여행지(hot.js): 도시 수 · 다시 뽑는 라운드 간격([초기값]) · 배율 · repeat 직전 도시도 다시 뽑힐 수 있음
    x2: { rate: 2, home: 4 },                             // 「자기 부동산에 도착하면 랜드마크 경우 통행료 2배로 만들자」 2026-12-28 [확정]: home 단계 이상인 내 도시에 도착하면 붙음(없으면 규칙 없음). [초기값] 주인이 바뀔 때까지 이어지고 다시 도착해도 그대로
    olympics: { rate: 2, rounds: 0, onOwnerChange: "keep" }, // [확정] 전체에서 한 곳, 다음 개최 때까지(rounds 0). [미정] onOwnerChange: keep 주인이 바뀌거나 없어져도 도시에 남음 | end 끝남
    tollStack: "add", tollCap: 4,

    // 관광지: 「사는가격에 비해 통행료가 싸다」 2026-12-28 → 땅값의 약 70%(그 전 자연 100 · 140 · 180 · 220, 프리미엄 150 · 200 · 300)
    nature: { toll: { uyuni: 180, "grand-canyon": 250, jungfrau: 310, lofoten: 380 }, growth: [1, 1.8, 3] },        // 같은 사람이 가진 곳 수에 따라 · 4곳이면 관광지 독점 승리
    premium: { toll: { ryokan: 220, "universal-studios": 300, disneyland: 440 }, growth: [1, 1.5, 2, 2.5, 3, 4], growthById: {}, resetOnSell: false }, // [미정] resetOnSell: 팔리거나 파산하면 방문 수를 0으로 할지 · 통행료를 낸 방문 수에 따라(다음 방문부터) · 주인 방문은 세지 않음

    // 리조트: 도착하면 턴 끝(확정). 내 차례마다 요금 · 탈출권 · 더블(보통 주사위) 중 하나, 세 번째 차례에는 더블이 아니어도 무료로 출발(확정 2026-12-26)
    //   maxTurns: 더블에 도전하거나 요금을 낼 수 있는 차례 수(2 → 세 번째 차례는 무료) · freeOn: next 다 실패한 다음 차례에 무료로 평소처럼 굴림 | third 마지막으로 실패한 그 눈만큼 바로 출발 · [미정] doubleAgain: 더블로 나온 뒤 한 번 더 굴릴지
    //   feeStep: 갇힌 뒤 차례마다 요금에 곱함 [확정 2026-12-27] 「첫번째 체크아웃에서 마지막 체크아웃 갈수록 싸게」: 첫 차례 그대로 → 두 번째 절반 → 세 번째 무료
    resort: { maxTurns: 2, feeStep: [1, .5], freeOn: "next", doubleAgain: false },
    airport: { allowStay: true },                         // 도착하면 턴 끝, 다음 차례에 출국(확정). [미정] allowStay: 안 타고 주사위를 굴려도 되는지
    tax: { rate: .1 },                                    // [확정] 보관금이 없으면 보유 현금의 10% 를 내서 보관, 있으면 전액 환급
    // [확정] 마카오: 판돈을 고르고 주사위 두 개의 합이 홀인지 짝인지 맞힘. 단계마다 성공 확률 chance, 최대 3번, 맞히면 건 돈의 mult 배를 받고 멈추거나 이어서 도전, 틀리면 건 돈을 잃음
    //   chance: 배수마다 맞힐 확률 「마카오는 배수 높일수록 확률 낮춰」 2026-12-28(그 전 모두 .5). 주사위는 이 확률로 정해진 결과를 보여 주므로 화면에 확률을 늘 적을 것(js/macau.js)
    //   판돈 stake: 「너무 판돈이 크다」 「걸 수 있는 판돈을 낮춰」 2026-12-28(그 전 300 · 1,000 · 3,000, 후반 올인). allIn false 면 가진 돈으로 걸 수 있는 것만 보임(없으면 예전처럼 가진 돈 전부), least 도 없으면 구경만. 올인은 후반전부터(아래 late.allIn)
    //   사용자 「수익을 좀 더 올려 … 역전의 빌미를 마련할 수 있어야지」 2026-12-28. 그 전 판돈 1:1 100 · 300 · 1,000, 3~4명 100 · 300 · 500, 역전 찬스 없음
    macau: { chance: [.5, .4, .3], mult: [2, 4, 8], stake: [200, 500, 1000], least: 200, allIn: false },
    // 초반 = 누군가 laps 바퀴를 마치기 전. 「잿팍은 초반에 안 뜨게하자. 뜨는순간 게임이 쉬워진다」 2026-12-28: ban 카드는 뽑히지 않고(더미에 남음), 마카오는 steps 번 · 판돈 stake 까지
    early: { laps: 2, ban: ["jackpot"], steps: 2, stake: 500 },
    // 후반 = 누군가 laps 바퀴를 마친 뒤. 모두에게 똑같이 판이 커짐 — 지는 사람만 돕던 「역전 찬스」는 「너무 대놓고 편드는거 아니가?」 2026-12-28 로 없앰(다시 넣지 말 것)
    //   gold 찬스 칸에서 남은 황금카드부터 · allIn 마카오 판돈 맨 끝에 「올인」(가진 돈 전부)을 하나 더함 — 「마카오에 올인 선택지도 넣어줘」 「올인은 후반전부터 가능해지게」 2026-12-28 [확정]
    late: { laps: 3, gold: true, allIn: true },
    // 추격전: 후반전에 1등의 총자산이 2등의 on 배 이상이면 켜지고 off 배 아래로 좁혀지거나 1등이 바뀌면 꺼짐(차례가 바뀔 때마다 봄, 팀전은 편끼리 합쳐서) — 「1등이 독보적인 경우 역전할 수 있는 빌미가 제공되어야」 「2배로 하자. 1등 현상금 넣고. 1등 따라잡기도 넣자」 2026-12-28
    //   [확정] on · toll 현상금(1등이 남의 땅에 걸리면 통행료에 곱함) · catch 1등 말을 따라잡을 확률(그 전 catch.chance), [초기값] off
    chase: { on: 2, off: 1.7, toll: 1.5, catch: .5 },
    // 따라잡기: 주사위로 움직여 상대 말이 있는 칸에 딱 도착하면 chance 의 확률로 상대 현금의 rate 를 가져옴 — 「상대방의 말을 따라 잡은경우」 「일정확률로 상대방 돈의 몇 %를 가져가는걸로 하자」 → 「상대 현금의 15%로 하자. 확률 25%에」 2026-12-28
    //   [확정] chance · rate, [초기값] max(한 번에 가져오는 상한) · except(잡지 못하는 칸). 여럿이면 현금이 가장 많은 한 명, 같은 편은 제외
    catch: { chance: .25, rate: .15, max: 1000, except: ["start"] },
    dice: { control: .3, edge: .1, lift: .15, doublesLimit: 3, onLimit: "resort" }, // control: 목표 숫자 보정 확률. edge: 목표가 2 · 12 일 때의 보정(맞으면 늘 더블이라 낮게, 사용자 「더블이 왜이렇게 자주나오지?」 「더블 줄이기 진행」 2026-12-29, 전략가의 %p 는 그대로 더함). lift: 보정이 안 걸린 주사위의 합이 짝수일 때 같은 합의 더블로 바꿀 확률(더블 16.7 → 21.7%, 합의 확률은 그대로. 목표 2 · 12 는 제외, 사용자 「너무 더블 안나온다. 확률 쪼금만 올리자」 2026-12-29). [미정] 세 번째 더블은 그 눈만큼 가지 않고 바로 리조트로(end 면 턴만 끝남)

    turnSeconds: 60, awaySeconds: 6, comShowSeconds: 13, moveShowSeconds: 7,   // 온라인: 고르는 시간 · 자리를 비운 사람은 짧게 · 컴퓨터 턴 하나를 보여 주는 시간 · 주사위를 던진 뒤 말이 도착할 때까지(둘 다 사람 시간에 더함, tempo.js 와 함께 볼 것)
    // 2대2 팀전(team.js). [확정] 지원 · 방어 방식, [초기값] aidUses 한 사람이 경기에서 지원할 수 있는 횟수 · aidMax 한 번의 최대 금액 · answerSeconds 부탁에 답할 시간 · guardCards 팀원 대신 쓸 수 있는 방어카드
    team: { aidUses: 3, aidMax: 500, answerSeconds: 10, guardCards: ["shield", "angel"] },
    win: { colorGroups: 3 },                              // [확정] 컬러 독점 승리에 필요한 그룹 수
    // [확정] 캐릭터 능력(characters.js): 레벨마다의 값. 최대 레벨 = 칸 수
    grow: { architect: [.10, .12, .14, .16], investor: [.10, .12, .14, .16], traveler: [.20, .24, .28, .32], strategist: [.02, .04, .05, .07],
      negotiator: [.15, .2, .25, .3], lawyer: [.06, .08, .1, .12], gambler: [.08, .11, .14, .17], fortuneteller: [.5, .7, .85, 1] },
    danger: { out: 0 },                                   // [확정 2026-12-26] 파산 위기 표시: 다음 주사위 두 개로 땅을 다 팔아도 못 낼 칸에 설 확률(engine.js 의 risk)이 이보다 크면
    modes: { QUICK: 20, HALF: 30, STANDARD: 40, LONG: 60, UNLIMITED: 0 }, // [확정] 제한 시간(분). 0 = 없음. 30분은 사용자 2026-12-28 「30분 짜리 게임도 추가하자」
    mode: "STANDARD",
    players: { min: 2, max: 4 },
  };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).economy = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
