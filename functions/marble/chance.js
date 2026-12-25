// 복사본 — 고치지 말 것. 원본: assets/marble/js/chance.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 찬스카드. TODO: 최종 목록은 미확정, 아래는 시험용 카드(test: true)
 * 돈 카드는 50~300만원 안에서(2026-12-25 경제 지시서)
 * 새 카드 = CARDS 에 한 줄. 새 효과 종류 = engine.js 의 CHANCE 에 함수 하나.
 *   cash 돈 받기/내기(n 음수) · go 그 칸으로 이동(to) · shield 통행료 면제권 · boost 내 도시 하나 통행료 2배(rounds) · all 모두 받기
 */
(function (root) {
  const CARDS = [
    { id: "t-support", test: true, tone: "good", title: "여행 지원금", text: "여행 지원금 100만원을 받아요.", fx: { k: "cash", n: 100 } },
    { id: "t-photo",   test: true, tone: "good", title: "사진 공모전 당선", text: "여행 사진이 뽑혀 50만원을 받아요.", fx: { k: "cash", n: 50 } },
    { id: "t-bag",     test: true, tone: "bad",  title: "수하물 추가 요금", text: "가방이 무거워 50만원을 내요.", fx: { k: "cash", n: -50 } },
    { id: "t-gift",    test: true, tone: "bad",  title: "기념품 한가득", text: "기념품을 사느라 100만원을 써요.", fx: { k: "cash", n: -100 } },
    { id: "t-home",    test: true, tone: "move", title: "벚꽃이 피었어요", text: "START로 이동해 월급을 받아요.", fx: { k: "go", to: "start" } },
    { id: "t-fly",     test: true, tone: "move", title: "깜짝 항공권", text: "인천국제공항으로 이동해요.", fx: { k: "go", to: "airport" } },
    { id: "t-rest",    test: true, tone: "move", title: "휴가 초대장", text: "리조트로 이동해 쉬어 가요.", fx: { k: "go", to: "resort" } },
    { id: "t-pass",    test: true, tone: "good", title: "통행료 면제권", text: "통행료를 한 번 내지 않아도 돼요.", fx: { k: "shield" } },
    { id: "t-boom",    test: true, tone: "city", title: "관광객이 몰려요", text: "내 도시 한 곳의 통행료가 3라운드 동안 2배가 돼요.", fx: { k: "boost", rounds: 3 } },
    { id: "t-fest",    test: true, tone: "event", title: "세계 여행의 날", text: "모두 50만원씩 받아요.", fx: { k: "all", n: 50 } },
  ];
  const X = { CARDS, get: (id) => CARDS.find((c) => c.id === id) };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).chance = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
