// 복사본 — 고치지 말 것. 원본: assets/marble/js/chance.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 찬스카드 데이터 (2026-12-25 찬스카드 지시서: 24종 · 37장)
 * 카드 = 데이터만. 효과가 하는 일은 chance-fx.js 의 FX 에 있고 카드는 fx.k 로 가리킴 → 새 카드는 보통 여기 한 줄
 *   qty  정해진 장수 · qtyDraft 제안 장수(사용자 확인 전)
 *   use  방어카드를 쓸 수 있는 때: attack 공격받을 때 · toll 통행료 · resort 숙박 · acquire 인수
 * 미확정 규칙은 RULES 에 v: null 로 두고 draft 에 제안값만 적음. 확정되면 v 를 채움(제안값을 확정값처럼 쓰지 말 것)
 * 덱 이름: test 시험용 10장(지금 게임) · draft 효과를 만든 카드만 제안값으로(개발 확인용) · main 37장(미확정이 하나라도 남으면 만들어지지 않음)
 */
(function (root) {
  const DECK = "test"; // 게임이 쓰는 덱. 규칙 확정 + 효과가 모두 끝나면 main 으로
  const RULES = {
    qty: { v: null, draft: true, q: "이동 · 일반 공격 · 방어 카드의 장수(아래 qtyDraft)" },
    payment: { v: null, draft: { title: "수하물 초과 요금", amt: 150 }, q: "비용 지불 카드의 이름과 금액" },
    hometown: { v: { salary: true }, q: "고향 방문의 월급과 바퀴 수(확정 2026-12-25 통합 지시서 8절)" },
    moveStart: { v: null, draft: { salary: true }, q: "고향 방문 말고 다른 이동카드로 START 를 지날 때 월급과 바퀴 수" },
    noOlympics: { v: null, draft: "square", q: "올림픽이 열리지 않았을 때 올림픽 관광(square 올림픽 칸으로)" },
    noTarget: { v: null, draft: "discard", q: "고를 대상이 없을 때(discard 효과 없이 버림)" },
    tourist: { v: null, draft: "immune", q: "자연 · 프리미엄 관광지가 공격을 받는지(immune 모두 면역)" },
    guard: { v: null, draft: { group: "own", onTimeout: "use" }, q: "방어 순서와 범위(대상을 고른 뒤 물음 · 지역 공격은 막은 사람의 도시만 지킴 · 시간이 지나면 씀)" },
    epidemic: { v: null, draft: { off: .5, rounds: 2 }, q: "전염병 감소율과 기간" },
    forcedSale: { v: null, draft: { pay: .5 }, q: "강제 매각 때 주인이 받는 돈(총투자액 비율)" },
    forcedTakeover: { v: null, draft: { cost: "toll", short: "exclude" }, q: "강제 인수 비용(지금 통행료를 주인에게) · 돈이 모자란 도시는 고를 수 없음" },
  };
  const N = "normal", G = "gold";
  const CARDS = [
    { id: "travel-grant", grade: N, kind: "gain", title: "여행 지원금", text: "100만원을 받아요.", qty: 1, fx: { k: "gain", n: 100 } },
    { id: "foreign-investment", grade: N, kind: "gain", title: "해외 투자 유치", text: "500만원을 받아요.", qty: 2, fx: { k: "gain", n: 500 } },

    { id: "olympic-tour", grade: N, kind: "move", title: "올림픽 관광", text: "올림픽 개최 도시로 이동해요.", qty: null, qtyDraft: 1, fx: { k: "olympicTour" } },
    { id: "olympic-host", grade: N, kind: "move", title: "올림픽 개최", text: "내 도시에 올림픽을 열어요.", qty: null, qtyDraft: 2, fx: { k: "olympicHost" } },
    { id: "tax-collection", grade: N, kind: "move", title: "세금 징수", text: "국세청으로 이동해요.", qty: null, qtyDraft: 1, fx: { k: "go", to: "tax" } },
    { id: "world-tour", grade: N, kind: "move", title: "세계여행", text: "인천국제공항으로 이동해요.", qty: null, qtyDraft: 2, fx: { k: "go", to: "airport" } },
    { id: "resort-visit", grade: N, kind: "move", title: "리조트 방문", text: "리조트로 이동해요.", qty: null, qtyDraft: 2, fx: { k: "go", to: "resort" } },
    { id: "hometown", grade: N, kind: "move", title: "고향 방문", text: "START로 이동해요.", qty: null, qtyDraft: 2, fx: { k: "go", to: "start", rule: "hometown" } },

    { id: "payment", grade: N, kind: "fee", title: "비용 지불", text: "비용을 내요.", qty: 3, fx: { k: "fee" } }, // 이름 · 금액은 RULES.payment

    { id: "earthquake", grade: N, kind: "attack", title: "지진", text: "상대 도시의 건물이 한 단계 내려가요.", qty: null, qtyDraft: 2, fx: { k: "drop" } },
    { id: "blackout", grade: N, kind: "attack", title: "정전", text: "상대 도시의 통행료를 한 번 면제해요.", qty: null, qtyDraft: 2, fx: { k: "tollOnce", off: 1 } },
    { id: "yellow-dust", grade: N, kind: "attack", title: "황사", text: "상대 도시의 통행료가 한 번 절반이 돼요.", qty: null, qtyDraft: 1, fx: { k: "tollOnce", off: .5 } },
    { id: "epidemic", grade: N, kind: "attack", title: "전염병", text: "한 컬러 지역의 통행료가 줄어요.", qty: null, qtyDraft: 1, fx: { k: "tollGroup" } },

    { id: "discount-coupon", grade: N, kind: "defend", title: "할인쿠폰", text: "통행료를 절반만 내요.", qty: null, qtyDraft: 2, use: ["toll"], fx: { k: "hold", off: .5 } },
    { id: "shield", grade: N, kind: "defend", title: "방패", text: "상대의 공격을 막아요.", qty: null, qtyDraft: 2, use: ["attack"], fx: { k: "hold" } },
    { id: "resort-escape", grade: N, kind: "defend", title: "리조트 탈출권", text: "리조트에서 바로 무료로 나가요.", qty: null, qtyDraft: 1, use: ["resort"], fx: { k: "hold" } },
    { id: "takeover-coupon", grade: N, kind: "defend", title: "인수할인 쿠폰", text: "도시 인수 비용을 절반만 내요.", qty: null, qtyDraft: 1, use: ["acquire"], fx: { k: "hold", off: .5 } },

    { id: "global-investment", grade: G, kind: "gain", title: "글로벌 투자 유치", text: "1,000만원을 받아요.", qty: 1, fx: { k: "gain", n: 1000 } },
    { id: "jackpot", grade: G, kind: "gain", title: "JACKPOT", text: "3,000만원을 받아요.", qty: 1, fx: { k: "gain", n: 3000 } },
    { id: "alien-invasion", grade: G, kind: "attack", title: "외계인 침공", text: "한 컬러 지역의 건물이 모두 한 단계 내려가요.", qty: 1, fx: { k: "dropGroup" } },
    { id: "city-swap", grade: G, kind: "attack", title: "도시 교환", text: "내 도시와 상대 도시를 바꿔요.", qty: 2, fx: { k: "swap" } },
    { id: "forced-sale", grade: G, kind: "attack", title: "강제 매각", text: "상대 도시를 강제로 팔아요.", qty: 2, fx: { k: "sell" } },
    { id: "forced-takeover", grade: G, kind: "attack", title: "강제 인수", text: "통행료만큼 내고 상대 도시를 가져와요.", qty: 1, fx: { k: "seize" } },
    { id: "angel", grade: G, kind: "defend", title: "천사", text: "통행료를 모두 면제받거나 상대의 공격을 막아요.", qty: 1, use: ["toll", "attack"], fx: { k: "hold", off: 1 } },
  ];
  // 묶음별 총 장수(지시서 확정값) — 장수를 바꿔도 이 합이 맞는지 시험이 확인
  const TOTAL = { all: 37, normal: 28, gold: 9, "normal/gain": 3, "normal/move": 10, "normal/fee": 3, "normal/attack": 6, "normal/defend": 6, "gold/gain": 2, "gold/attack": 6, "gold/defend": 1 };

  // 1단계 게임의 시험용 카드(위 24종이 켜지면 지움)
  const TEST = [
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

  const bad = (m) => { const e = new Error(m); e.code = "rule"; throw e; };
  const get = (id) => CARDS.concat(TEST).find((c) => c.id === id);
  // 규칙 값. 확정 전이면 draft 덱에서만 제안값을 돌려줌
  function rule(key, deck) { const r = RULES[key]; if (r.v != null) return r.v; if (deck === "draft") return r.draft; return bad("아직 정하지 않은 규칙이에요: " + r.q); }
  const count = (c) => (c.qty != null ? c.qty : c.qtyDraft);
  // 화면에 보일 이름 · 설명(비용 지불 카드는 규칙에서)
  function face(id) { const c = get(id); if (id !== "payment") return c; const p = RULES.payment.v || RULES.payment.draft; return Object.assign({}, c, { title: p.title, text: `${p.amt}만원을 내요.` }); }
  // ready(카드) = 효과가 만들어졌는지 (chance-fx.js 가 알려 줌)
  function list(deck, ready) {
    if (deck === "test") return TEST.map((c) => c.id);
    if (deck === "main") {
      const open = Object.keys(RULES).filter((k) => RULES[k].v == null), todo = CARDS.filter((c) => !ready(c));
      if (open.length || todo.length) bad(`찬스카드 덱이 아직 준비되지 않았어요(미확정 ${open.length} · 만들 효과 ${todo.length}).`);
    } else if (deck !== "draft") bad("없는 덱이에요.");
    const out = []; CARDS.forEach((c) => { if (deck === "draft" && !ready(c)) return; for (let i = 0; i < count(c); i++) out.push(c.id); }); return out;
  }
  const X = { DECK, CARDS, TEST, RULES, TOTAL, HOLD_MAX: 1, get, face, rule, count, list };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).chance = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
