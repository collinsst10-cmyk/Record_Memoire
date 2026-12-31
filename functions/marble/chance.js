// 복사본 — 고치지 말 것. 원본: assets/marble/js/chance.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 찬스카드 데이터 (29종 · 45장. 24종 37장은 2026-12-26 최종 규칙 지시서 4 · 5절, 2026-12-31 사용자 결정으로 셋을 더하고 넷을 바꾼 뒤 황금카드 둘을 더함)
 * 카드 = 데이터만. 효과가 하는 일은 chance-fx.js 의 FX 에 있고 카드는 fx.k 로 가리킴 → 새 카드는 보통 여기 한 줄
 *   qty  장수 · fx 의 숫자(n 금액 만원 · off 줄어드는 비율 · rounds 라운드)도 여기 한 곳
 *   use  방어카드를 쓸 수 있는 때: attack 공격받을 때 · toll 통행료 · resort 숙박 · acquire 인수
 */
(function (root) {
  const N = "normal", G = "gold";
  const CARDS = [
    { id: "travel-grant", grade: N, kind: "gain", title: "여행 지원금", text: "주사위를 굴려 나온 합 × 100만원을 받아요.", qty: 1, fx: { k: "throw", per: 100 } },
    { id: "peak-season", grade: N, kind: "gain", title: "성수기", text: "내 도시 하나의 다음 통행료가 3배가 돼요.", qty: 1, fx: { k: "boost", off: -2 } }, // off 가 0보다 작으면 늘어남(1 - off = 3배)
    { id: "foreign-investment", grade: N, kind: "gain", title: "해외 투자 유치", text: "500만원을 받아요.", qty: 2, fx: { k: "gain", n: 500 } },

    { id: "olympic-tour", grade: N, kind: "move", title: "올림픽 관광", text: "올림픽 개최 도시로 이동해요.", qty: 1, fx: { k: "olympicTour" } },
    { id: "olympic-host", grade: N, kind: "move", title: "올림픽 개최", text: "내 도시에 올림픽을 열어요.", qty: 2, fx: { k: "olympicHost" } },
    { id: "tax-collection", grade: N, kind: "move", title: "세금 징수", text: "국세청으로 이동해요.", qty: 1, fx: { k: "go", to: "tax" } },
    { id: "world-tour", grade: N, kind: "move", title: "세계여행", text: "가덕도 신공항으로 이동해요.", qty: 2, fx: { k: "go", to: "airport" } },
    { id: "resort-visit", grade: N, kind: "move", title: "리조트 방문", text: "리조트로 이동해요.", qty: 1, fx: { k: "go", to: "resort" } },
    { id: "hometown", grade: N, kind: "move", title: "고향 방문", text: "START로 이동해요.", qty: 2, fx: { k: "go", to: "start" } },

    { id: "landmark-visit", grade: N, kind: "move", title: "랜드마크 방문", text: "가장 가까운 랜드마크로 가요. 없으면 통행료가 가장 비싼 도시로 가요.", qty: 2, fx: { k: "landmark" } },

    { id: "payment", grade: N, kind: "fee", title: "수하물 초과 요금", text: "모두 홀짝을 골라요. 틀린 사람은 500만원을 내요.", qty: 3, fx: { k: "parity", n: 500, sec: 25 } }, // sec 온라인에서 다 함께 고르는 시간

    { id: "earthquake", grade: N, kind: "attack", title: "지진", text: "상대 도시의 건물이 한 단계 내려가요.", qty: 2, fx: { k: "drop" } },
    { id: "blackout", grade: N, kind: "attack", title: "정전", text: "상대 도시의 통행료를 한 번 면제해요.", qty: 2, fx: { k: "tollOnce", off: 1 } },
    { id: "yellow-dust", grade: N, kind: "attack", title: "황사", text: "상대 도시의 통행료가 한 번 절반이 돼요.", qty: 0, fx: { k: "tollOnce", off: .5 } }, // 덱에서 뺌(성수기로 바꿈). 하던 경기의 덱과 통행료에 남아 있을 수 있어 지우지 않음
    { id: "epidemic", grade: N, kind: "attack", title: "전염병", text: "한 컬러 지역의 통행료가 2라운드 동안 절반이 돼요.", qty: 1, fx: { k: "tollGroup", off: .5, rounds: 2 } },

    { id: "cash-grab", grade: N, kind: "attack", title: "현금 강탈", text: "상대 한 명의 현금을 20% 가져와요. 최대 1,000만원.", qty: 2, fx: { k: "rob", rate: .2, max: 1000 } },

    { id: "discount-coupon", grade: N, kind: "defend", title: "할인쿠폰", text: "통행료를 절반만 내요.", qty: 2, use: ["toll"], fx: { k: "hold", off: .5 } },
    { id: "shield", grade: N, kind: "defend", title: "방패", text: "상대의 공격을 막아요.", qty: 2, use: ["attack"], fx: { k: "hold" } },
    { id: "resort-escape", grade: N, kind: "defend", title: "리조트 탈출권", text: "리조트에서 바로 무료로 나가요.", qty: 1, use: ["resort"], fx: { k: "hold" } },
    { id: "takeover-coupon", grade: N, kind: "defend", title: "인수할인 쿠폰", text: "도시 인수 비용을 절반만 내요.", qty: 1, use: ["acquire"], fx: { k: "hold", off: .5 } },

    { id: "global-investment", grade: G, kind: "gain", title: "글로벌 투자 유치", text: "1,000만원을 받아요.", qty: 1, fx: { k: "gain", n: 1000 } },
    { id: "jackpot", grade: G, kind: "gain", title: "JACKPOT", text: "3,000만원을 받아요.", qty: 1, fx: { k: "gain", n: 3000 } },
    { id: "birthday-party", grade: G, kind: "gain", title: "생일 파티", text: "상대 모두에게서 250만원씩 받아요.", duo: "상대에게서 500만원을 받아요.", qty: 2, fx: { k: "party", each: 250, duo: 500 } }, // duo 두 명으로 시작한 경기의 글 · 금액
    { id: "free-build", grade: G, kind: "gain", title: "무료 건설", text: "내 도시 하나를 공짜로 한 단계 올려요.", qty: 2, fx: { k: "rise" } },
    { id: "alien-invasion", grade: G, kind: "attack", title: "외계인 침공", text: "한 컬러 지역의 건물이 모두 한 단계 내려가요.", qty: 1, fx: { k: "dropGroup" } },
    { id: "city-swap", grade: G, kind: "attack", title: "도시 교환", text: "내 도시와 상대 도시를 바꿔요.", qty: 2, fx: { k: "swap" } },
    { id: "forced-sale", grade: G, kind: "attack", title: "강제 매각", text: "상대 도시를 팔아 주인 없는 땅으로 만들어요.", qty: 2, fx: { k: "sell" } },
    { id: "forced-takeover", grade: G, kind: "attack", title: "강제 인수", text: "통행료만큼 내고 상대 도시를 가져와요.", qty: 1, fx: { k: "seize" } },
    { id: "land-grab", grade: G, kind: "attack", title: "부동산 강탈", text: "상대 도시 하나를 건물까지 공짜로 가져와요.", qty: 1, fx: { k: "grab" } },
    { id: "angel", grade: G, kind: "defend", title: "천사", text: "통행료를 모두 면제받거나 상대의 공격을 막아요.", qty: 1, use: ["toll", "attack"], fx: { k: "hold", off: 1 } },
  ];
  // 묶음별 총 장수 — 장수를 바꿔도 이 합이 맞는지 시험이 확인
  const TOTAL = { all: 45, normal: 31, gold: 14, "normal/gain": 4, "normal/move": 11, "normal/fee": 3, "normal/attack": 7, "normal/defend": 6, "gold/gain": 6, "gold/attack": 7, "gold/defend": 1 };

  const get = (id) => CARDS.find((c) => c.id === id);
  const textOf = (c, seats) => (seats === 2 && c.duo) || c.text; // 카드에 적는 글
  const list = () => CARDS.flatMap((c) => Array(c.qty).fill(c.id)); // 새 덱
  const X = { CARDS, TOTAL, HOLD_MAX: 1, get, list, textOf };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).chance = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
