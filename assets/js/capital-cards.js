/**
 * MÉMOIRE CAPITAL — 부동산 카드 28장 화면 자료 (2026-12-19, 사용자 제공 cards.json · 그림 28종)
 * ---------------------------------------------------------
 * 화면 표시용만 — 카드 번호 · 금액 · 임대료 판정은 capital-core.js 그대로(값이 같은지는 scripts/test-capital.js 가 확인).
 * 이어 붙이는 방법: 색 글자(A~J) = 세트, 같은 색 카드의 순번(카드 번호 순) = cards 의 순번.
 * 원본: assets/data/capital/cards.json (순서는 화면 자료용). 그림은 768px WebP 파생본 assets/img/capital/art/{id}.webp
 * 공항(I) · 인프라(J) 명소 이름은 임시(provisional).
 * 액션 10종(2026-12-19, actions.json): artId → 엔진 효과(act)를 아래 ACTIONS 에 직접 적어 이어 붙임.
 *   bank = 은행 가치(엔진 value 와 같아야 함, 시험이 확인) · 효과 금액($5 · $2 · +$3 · +$4)은 desc · icon 에만.
 *   그림 assets/img/capital/actions/{art}.webp (768px). 장수 · 판정 · 통신은 엔진 그대로.
 */
(function (root) {
  "use strict";
  var SETS = {
    A: { group: "vienna", title: "VIENNA", color: "brown", value: 1, rents: [1, 2], provisional: false,
         cards: [["vienna-01", "쇤브룬 궁전"], ["vienna-02", "슈테판 대성당"]] },
    B: { group: "lucerne", title: "LUCERNE", color: "lightBlue", value: 1, rents: [1, 2, 3], provisional: false,
         cards: [["lucerne-01", "카펠교"], ["lucerne-02", "루체른 호수"], ["lucerne-03", "필라투스산"]] },
    C: { group: "barcelona", title: "BARCELONA", color: "pink", value: 2, rents: [1, 2, 4], provisional: false,
         cards: [["barcelona-01", "사그라다 파밀리아"], ["barcelona-02", "카사 바트요"], ["barcelona-03", "구엘 공원"]] },
    D: { group: "rome", title: "ROME", color: "orange", value: 2, rents: [1, 3, 5], provisional: false,
         cards: [["rome-01", "콜로세움"], ["rome-02", "트레비 분수"], ["rome-03", "판테온"]] },
    E: { group: "tokyo", title: "TOKYO", color: "red", value: 3, rents: [2, 3, 6], provisional: false,
         cards: [["tokyo-01", "도쿄 타워"], ["tokyo-02", "도쿄 스카이트리"], ["tokyo-03", "센소지"]] },
    F: { group: "paris", title: "PARIS", color: "yellow", value: 3, rents: [2, 4, 6], provisional: false,
         cards: [["paris-01", "에펠탑"], ["paris-02", "개선문"], ["paris-03", "루브르 박물관"]] },
    G: { group: "seoul", title: "SEOUL", color: "green", value: 4, rents: [2, 4, 7], provisional: false,
         cards: [["seoul-01", "남산서울타워"], ["seoul-02", "경복궁"], ["seoul-03", "롯데월드타워"]] },
    H: { group: "new-york", title: "NEW YORK", color: "darkBlue", value: 4, rents: [3, 8], provisional: false,
         cards: [["new-york-01", "자유의 여신상"], ["new-york-02", "엠파이어 스테이트 빌딩"]] },
    I: { group: "airport", title: "AIRPORT", color: "black", value: 2, rents: [1, 2, 3, 4], provisional: true,
         cards: [["airport-01", "인천공항"], ["airport-02", "샤를 드골 공항"], ["airport-03", "하네다공항"], ["airport-04", "취리히공항"]] },
    J: { group: "utility", title: "INFRA", color: "white", value: 2, rents: [1, 2], provisional: true,
         cards: [["utility-01", "수력 발전소"], ["utility-02", "풍력 발전소"]] },
  };
  // 액션: 엔진 효과 id → 화면 자료 (원본 assets/data/capital/actions.json)
  var ACTIONS = {
    buyout: { art: "fox", name: "적대적 인수", bank: 5, badge: "#781C27", icon: "set", hint: "세트 이동",
      desc: "상대의 완성 세트 하나를 건물까지 모두 가져옵니다." },
    steal: { art: "raccoon", name: "기습 매입", bank: 3, badge: "#781C27", icon: "one", hint: "한 장 이동",
      desc: "상대의 미완성 세트에서 부동산 한 장을 가져옵니다." },
    swap: { art: "monkey", name: "강제 거래", bank: 3, badge: "#781C27", icon: "swap", hint: "교차 화살표",
      desc: "서로의 미완성 세트에서 부동산을 한 장씩 골라 맞바꿉니다." },
    no: { art: "turtle", name: "거래 거부", bank: 4, badge: "#344E72", icon: "shield", hint: "방패",
      desc: "나를 겨냥한 액션 하나를 막습니다. 상대의 거부도 막을 수 있습니다." },
    debt: { art: "bulldog", name: "채권 회수", bank: 3, badge: "#805810", icon: "$5", hint: "$5",
      desc: "상대에게 $5를 청구합니다." },
    bday: { art: "rabbit", name: "생일 축하", bank: 2, badge: "#805810", icon: "$2", hint: "$2",
      desc: "상대에게 생일 선물로 $2를 청구합니다." },
    draw2: { art: "squirrel", name: "추가 드로우", bank: 1, badge: "#27624F", icon: "two", hint: "카드 두 장",
      desc: "덱에서 카드 두 장을 더 뽑습니다." },
    double: { art: "cat", name: "임대료 2배", bank: 1, badge: "#805810", icon: "×2", hint: "×2",
      desc: "임대료 카드와 함께 써서 청구액을 두 배로 올립니다." },
    house: { art: "beaver", name: "주택", bank: 3, badge: "#9A492F", icon: "house", hint: "주택 +$3",
      desc: "완성한 도시 세트에 지으면 임대료가 $3 오릅니다." },
    hotel: { art: "bear", name: "호텔", bank: 4, badge: "#9A492F", icon: "hotel", hint: "호텔 +$4",
      desc: "주택이 있는 도시 세트에 지으면 임대료가 $4 더 오릅니다." },
  };
  var IMG = "assets/img/capital/art/";
  var ACT_IMG = "assets/img/capital/actions/";
  // 카드 번호 → { set, id, title, landmark, img, rents, i(세트 안 순번) }
  var cache = null;
  function build(core) {
    cache = {};
    var seen = {};
    core.CARDS.forEach(function (c, id) {
      if (c.kind !== "prop") return;
      var s = SETS[c.color], i = seen[c.color] = (seen[c.color] == null ? 0 : seen[c.color] + 1);
      var x = s && s.cards[i];
      if (!x) return;
      cache[id] = { key: c.color, set: s, id: x[0], title: s.title, landmark: x[1], img: IMG + x[0] + ".webp", rents: s.rents, i: i };
    });
    return cache;
  }
  function action(core, id) {
    var c = core.CARDS[id], a = c && c.kind === "action" && ACTIONS[c.act];
    return a ? { act: c.act, art: a.art, name: a.name, bank: a.bank, badge: a.badge, icon: a.icon, hint: a.hint, desc: a.desc, img: ACT_IMG + a.art + ".webp" } : null;
  }
  var api = {
    SETS: SETS,
    ACTIONS: ACTIONS,
    action: action,
    // 화면에 보일 카드 이름: 액션은 그림 카드 이름(적대적 인수 …), 나머지는 엔진 이름
    name: function (core, id) { var a = action(core, id); return a ? a.name : core.CARDS[id].name; },
    of: function (core, id) { return (cache || build(core))[id] || null; },
    all: function (core) { return cache || build(core); },
    set: function (k) { return SETS[k] || null; },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.JJ = root.JJ || {}; root.JJ.capitalCards = api; }
})(typeof window !== "undefined" ? window : globalThis);
