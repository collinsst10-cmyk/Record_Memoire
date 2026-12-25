// 복사본 — 고치지 말 것. 원본: assets/marble/js/economy.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 경제 · 규칙 숫자를 모아 둔 곳 (단위: 만원)
 * 확정값 · 초기 밸런스 적용안 · 미확정(TODO)을 나눠 적음. 도시마다 숫자를 따로 박지 않고 토지 가격 × 배율로만 계산
 */
(function (root) {
  const X = {
    // ── 확정 (2026-12-25 경제 지시서) ──
    salary: 300,                       // 출발점 통과 · 도착 월급
    startCash: 1500,                   // 초기 자금
    levels: ["토지", "에어비앤비", "부티크 호텔", "그랜드 호텔", "랜드마크"],
    levelsEn: ["LAND", "AIRBNB", "BOUTIQUE HOTEL", "GRAND HOTEL", "LANDMARK"],
    unlockLap: [1, 1, 2, 3, 4],        // 단계마다 풀리는 바퀴차(사람마다 따로 · 시작 = 1바퀴차) · 아래 단계를 건너뛰어도 됨 · 올릴 때는 차액만

    // ── 초기 밸런스 적용안 (시험 뒤 바뀔 수 있음) ──
    price: {
      shanghai: 100, taipei: 120, osaka: 140, kyoto: 160, singapore: 200,
      tokyo: 220, istanbul: 240, athens: 260, dubai: 280, sydney: 300,
      prague: 320, vienna: 340, berlin: 360, rome: 380, barcelona: 400, amsterdam: 420,
      paris: 460, london: 490, lucerne: 520, santorini: 560, "new-york": 600,
      uyuni: 250, "grand-canyon": 350, jungfrau: 450, lofoten: 550,
      ryokan: 300, "universal-studios": 400, disneyland: 600,
    },
    build: [0, .5, 1, 2, 3],           // 누적 건설비 = 토지 가격 × 배율
    toll: [.2, .5, 1, 2, 3.5],         // 단계별 기본 통행료 = 토지 가격 × 배율
    acquire: { enabled: true, rate: 1.5, maxLevel: 3, types: ["city"], buildAfter: true }, // 인수: 총투자액의 150% · 랜드마크와 관광지는 인수 불가. TODO buildAfter(인수 뒤 바로 건설)는 미확정
    sellRate: .5,                      // 매각 = 총투자액의 절반
    bankruptToCreditor: true,          // TODO 미확정: 파산하면 남은 돈(매각 대금 포함)을 받을 사람에게

    // 통행료 특수 효과. stack: add(합산: 2배+2배=3배) | multiply(곱) | max(가장 큰 것만) · 일반 도시에만
    monopoly: { rate: 2 },
    x2: { count: 3, rate: 2, rounds: 0 },                 // TODO 미확정: 시작할 때 고르는 도시 수 · 지속 라운드(0 = 끝까지)
    olympics: { rate: 2, rounds: 5, single: true, noCity: "skip" }, // TODO 미확정: 지속 라운드 · 한 곳만 개최 · 도시가 없으면 그냥 지나감
    tollStack: "add", tollCap: 4,

    nature: { toll: { uyuni: 100, "grand-canyon": 140, jungfrau: 180, lofoten: 220 }, growth: [1, 1.8, 3, 5] },     // 같은 사람이 가진 곳 수에 따라
    premium: { toll: { ryokan: 150, "universal-studios": 200, disneyland: 300 }, growth: [1, 1.5, 2, 2.5, 3, 4], growthById: {}, resetOnSell: false }, // TODO 미확정 resetOnSell: 팔리거나 파산하면 방문 수를 0으로 할지 · 통행료를 낸 방문 수에 따라(다음 방문부터) · 주인 방문은 세지 않음

    resort: { earlyFee: 30, endsDouble: true },           // 조기 퇴실 30만원. TODO endsDouble: 더블로 도착해도 추가 턴 없음(미확정)
    airport: { fee: 50, when: "now", salaryOnPass: true, allowStay: true }, // 이용료 50만원. TODO 미확정: when now 바로 이동 | next 다음 턴에 이동, 출발점을 지나면 월급
    tax: { rate: .05, include: { cash: false, land: true, building: true } },  // 부동산 총투자액의 5%
    casino: { reward: { 2: 40, 3: 50, 4: 60, 5: 80, 6: 100, 7: 100, 8: 110, 9: 130, 10: 150, 11: 170, 12: 200 } }, // 무료 · 잃는 돈 없음: 주사위 합마다 받는 돈(최대 200)
    dice: { doublesLimit: 3, onLimit: "resort" },         // TODO 미확정: 더블 3번째는 리조트로(end 로 바꾸면 턴만 끝남)

    turnSeconds: 60, awaySeconds: 6,                      // 온라인: 고르는 시간 · 자리를 비운 사람은 짧게
    rounds: 30,                                           // TODO 미확정: 제한 라운드(방 만들 때 고름)
    roundChoices: [15, 20, 30, 0],                        // 0 = 제한 없음
    players: { min: 2, max: 4 },
  };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).economy = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
