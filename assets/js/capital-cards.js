/**
 * MÉMOIRE CAPITAL — 카드 114장 화면 자료 · 에셋 매핑(단일 manifest) (2026-12-19)
 *   부동산 28장 · 액션 10종 · 돈 6종(money/) = 사용자 제공 그림(cards.json · actions.json) / 와일드 · 만능 와일드 · 임대료 · 만능 임대료 · 뒷면 = 코드로 그림
 *   design(core, id) · manifest(core) — 같은 디자인의 중복 카드는 같은 key(에셋 하나). 그림이 아직 없는 칸은 slot + ready:false.
 * ---------------------------------------------------------
 * 화면 표시용만 — 카드 번호 · 금액 · 임대료 판정은 capital-core.js 그대로(값이 같은지는 scripts/test-capital.js 가 확인).
 * 이어 붙이는 방법: 색 글자(A~J) = 세트, 같은 색 카드의 순번(카드 번호 순) = cards 의 순번.
 * 원본: assets/data/capital/cards.json (순서는 화면 자료용). 그림은 768px WebP 파생본 assets/img/capital/art/{id}.webp
 * 공항(I) · 인프라(J) 명소 이름은 임시(provisional).
 * 액션 10종(2026-12-19, actions.json): artId → 엔진 효과(act)를 아래 ACTIONS 에 직접 적어 이어 붙임.
 *   bank = 은행 가치(엔진 value 와 같아야 함, 시험이 확인) · 효과 금액($5 · $2 · +$3 · +$4)은 desc · icon 에만.
 *   그림 assets/img/capital/actions/{art}.webp (768px). 장수 · 판정 · 통신은 엔진 그대로.
 *   카드 앞면 통째 그림 actions/card/{art}.webp (600×900, 사용자 Memoire-Action10.png, 2026-12-20 v6.2.2) — 배지 · 이름 · 설명이 그림 안에 있음.
 * 부동산 28종 새 디자인(사용자 Property28-v2.zip, 2026-12-20): 카드 앞면 통째 art/card/{id}.webp (600×900 — 금액 배지 · 도시 · 명소 · 임대료가 그림 안에),
 *   랜드마크 그림 art/{id}.webp(619px, 메달 · 와일드 반쪽에 씀)도 새 그림으로 바꿈. 금액 · 임대료는 엔진 값과 같음(scripts/test-capital.js).
 */
(function (root) {
  "use strict";
  var SETS = {
    K: {"group":"london","title":"LONDON","value":4,"rents":[2,4,7],"color":"#832b50","cards":[["london-01","빅벤"],["london-02","타워 브리지"],["london-03","런던 아이"]]},
    L: {"group":"venice","title":"VENICE","value":2,"rents":[1,3,5],"color":"#127e86","cards":[["venice-01","리알토 다리"],["venice-02","대운하"],["venice-03","산마르코 광장"]]},
    M: {"group":"sydney","title":"SYDNEY","value":3,"rents":[1,3,6],"color":"#8463b7","cards":[["sydney-01","오페라 하우스"],["sydney-02","하버 브리지"],["sydney-03","본다이 비치"]]},
    N: {"group":"dubai","title":"DUBAI","value":4,"rents":[3,5,8],"color":"#b58d44","cards":[["dubai-01","부르즈 할리파"],["dubai-02","팜 주메이라"],["dubai-03","부르즈 알아랍"]]},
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
    J: { group: "utility", title: "INFRA", color: "white", value: 2, rents: [1, 2, 4], provisional: true,
         cards: [["utility-01", "수력 발전소"], ["utility-02", "풍력 발전소"], ["utility-03", "컨테이너 항만"], ["utility-04", "고속철도"]] },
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
    hotel: { art: "bear", v: "20261220-rule", name: "호텔", bank: 4, badge: "#9A492F", icon: "hotel", hint: "호텔 +$4",
      desc: "완성한 도시 세트에 주택 없이도 바로 지어 임대료가 $4 오릅니다. 주택과 함께면 $7." },
    // 새 액션 3종 (사용자 2026-12-20 「경매 · 보험 · 시타델처럼 부동산을 부수는 카드」) — 사용자 Memoire-Capital.zip(ChatGPT 그림):
    //   카드 앞면 통째 actions/card/{cardArt}.webp(600×900) + 동물 그림 actions/{art}.webp(768). 통째 그림 파일 이름이 동물 이름과 달라 cardArt 로 따로 적음.
    auction: { art: "owl", cardArt: "auction", name: "경매", bank: 2, badge: "#27624F", icon: "gavel", hint: "망치",
      desc: "덱에서 부동산 한 장을 뒤집고 둘이 몰래 입찰합니다. 높은 쪽이 가져가고 건 돈을 상대에게 냅니다." },
    guard: { art: "hedgehog", cardArt: "guard", name: "보험", bank: 3, badge: "#344E72", icon: "umbrella", hint: "우산",
      desc: "다음 내 턴 전까지 임대료를 포함한 첫 공격을 한 번 막습니다." },
    demolish: { art: "rhino", cardArt: "demolish", name: "철거", bank: 3, badge: "#781C27", icon: "wreck", hint: "철거 공",
      desc: "상대 미완성 세트의 부동산 한 장이나 건물 하나를 부숩니다." },
  };
  // 돈 6종 · 와일드 · 렌트 · 뒷면 (2026-12-19 「카드 디자인 완성」) — 그림 없이 코드(CSS · SVG)로 그리는 카드.
  //   tone = 금액 배지 · 테두리 색(앤틱 계열), 값은 엔진 value 그대로.
  var MONEY = { 1: "#A88A4E", 2: "#B0705A", 3: "#6F8F62", 4: "#4F7896", 5: "#7D6496", 10: "#8E6A1E" };
  // 돈 카드 앞면 그림 (사용자 제공 Memoire-Money.zip, 2026-12-20 v6.2.2) — 금액 배지 · 본문 · 테두리가 그림 안에 있음.
  //   금액(액면가)마다 하나 assets/img/capital/money/money-{값}.webp · edge = 그림 바깥 테 색(카드 비율과 다른 위아래 틈을 채움)
  //   그림을 못 불러오면 화면(views/capital.js)이 예전 코드 은행권을 그대로 보여 줌.
  var MONEY_IMG = "assets/img/capital/money/";
  var MONEY_EDGE = { 1: "#BCCB9C", 2: "#B2CCDB", 3: "#EBAFAC", 4: "#CDA8BF", 5: "#8CCABD", 10: "#F4B865" };
  function moneyArt(v) { return MONEY_EDGE[v] ? { img: MONEY_IMG + "money-" + v + ".webp", edge: MONEY_EDGE[v] } : null; }
  var WILD = { name: "와일드 부동산", label: "WILD", desc: "두 도시 중 한 곳의 부동산으로 씁니다. 돌리면 위쪽 도시 색이 됩니다." };
  var ALL_WILD = { name: "만능 와일드", label: "WILD", desc: "어느 색 세트에나 놓을 수 있습니다. 은행이나 지불에는 쓸 수 없습니다.",
    slot: "assets/img/capital/wild/all-wild.webp", ready: true };
  // 와일드 카드 앞면 통째 그림 (사용자 제공 Wild-V2.zip, 2026-12-20) — 금액 · 도시 · 임대료가 그림 안에 있음(600×900).
  //   두 색은 colors 첫 색이 위(0°), 둘째 색이 위면 180° 돌림. 만능은 돌리지 않음. 파일 이름 = design key.
  var WILD_IMG = "assets/img/capital/wild/card/";
  var RENT = { name: "임대료", label: "ACTION", target: "모든 상대", desc: "두 색상 중 하나를 선택하여 모든 상대에게 임대료를 받습니다.",
    slot: "assets/img/capital/rent/rent.webp", ready: false };
  var ALL_RENT = { name: "만능 임대료", label: "ACTION", target: "상대 1명", desc: "원하는 색상 하나를 선택하여 상대 한 명에게 임대료를 받습니다.",
    slot: "assets/img/capital/rent/rent-all.webp", ready: false };
  // 임대료 카드 앞면 통째 그림 (사용자 Memoire-Rent-Back.zip, 2026-12-20) — 금액 · 이름 · RENT 원 · 대상 · 설명이 그림 안에(600×900).
  //   파일 이름 = design key(rent-{도시}-{도시} · rent-all), 두 색 5종은 key 마다 다른 파일. 그림 실패 시 화면이 예전 코드 앞면.
  var RENT_IMG = "assets/img/capital/rent/card/";
  // 카드 뒷면 = 모든 비공개 카드 공통 그림(같은 ZIP, 600×900 · MC 모노그램) — 덱 · 상대 손패 · 선공 고르기 · 뽑기 연출(.cap-back)
  var BACK = { img: "assets/img/capital/card-back.webp", status: "final" };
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
      var x = s && s.cards[c.infra != null ? 2 + c.infra : i];   // infra = 나중에 더한 인프라 2장(2026-12-24)
      if (c.tile != null) {
        var landmark = ["벨베데레 궁전","빈사의 사자상","카사 밀라","산탄젤로성","시부야 교차로","노트르담 대성당","광화문","브루클린 다리","공항 관제탑","태양광 발전소","세인트 폴 대성당","미래 박물관"][c.tile];
        cache[id] = { key:c.color, set:s, id:"long-"+c.tile, title:s.title, landmark:landmark, img:tint("long-"+c.tile,".jpg"), card:null, rents:core.rents({economy:true},c.color), i:i };
        return;
      }
      if (!x) return;
      cache[id] = { key: c.color, set: s, id: x[0], title: s.title, landmark: x[1], img: tint(x[0], c.color > "J" ? ".jpg" : ".webp"), card: c.color > "J" ? null : IMG + "card/" + x[0] + (TINT[x[0]] ? "-" + TINT[x[0]] : "") + ".webp", rents: s.rents, i: i };
    });
    return cache;
  }
  function action(core, id) {
    var c = core.CARDS[id], a = c && c.kind === "action" && ACTIONS[c.act];
    return a ? { act: c.act, art: a.art, name: a.name, bank: a.bank, badge: a.badge, icon: a.icon, hint: a.hint, desc: a.desc, img: a.art ? ACT_IMG + a.art + ".webp" : null, card: a.art && c.act !== "guard" ? ACT_IMG + "card/" + (a.cardArt || a.art) + ".webp" + (a.v ? "?v=" + a.v : "") : null } : null;
  }
  // 세트의 대표 그림(와일드 · 렌트 반쪽에 씀) = 그 세트 첫 장
  // 공항 = 검은 밤 + 금빛 불빛 · 인프라 = 흰 눈 + 주황 새 그림(사용자 2026-12-24 「색이 다른 거랑 너무 유사해서 헷갈림」) — 다른 도시가 안 쓰는 검정 · 흰색이라 한눈에 구분
  var TINT = { "airport-01": "night", "airport-02": "night", "airport-03": "night", "airport-04": "night", "long-8": "night", "utility-01": "snow", "utility-02": "snow", "utility-03": "snow", "utility-04": "snow", "long-9": "snow" };
  function tint(name, ext) { return IMG + name + (TINT[name] ? "-" + TINT[name] + ".webp" : ext); }
  function longArt(n) { return tint("long-" + n, ".jpg"); }
  function cover(k) { var s = SETS[k]; return s ? tint(s.cards[0][0], k > "J" ? ".jpg" : ".webp") : null; }
  var slug = function (k) { return SETS[k].group; };
  // 카드 한 장 → 디자인 하나. 같은 디자인(중복 카드)은 같은 key · 같은 에셋.
  //   status: final = 사용자 그림(확정) · coded = 코드로 그린 확정 레이아웃 · temp = 임시(그림 요청 중)
  function design(core, id) {
    var c = core.CARDS[id];
    if (!c) return null;
    if (c.kind === "prop") { var p = api.of(core, id); return { key: "prop-" + p.id, kind: "prop", status: "final", asset: p.img }; }
    if (c.kind === "action") { var a = action(core, id); return { key: "action-" + (a.art || a.act), kind: "action", status: a.img ? "final" : "temp", asset: a.img }; }
    if (c.kind === "cash") { var m = moneyArt(c.value); return { key: "money-" + c.value, kind: "money", status: m ? "final" : "coded", tone: MONEY[c.value], asset: m ? m.img : null }; }
    if (c.kind === "wild") return wild(c);
    if (c.kind === "rent") return rent(c);
    return null;
  }
  // 임대료 한 장 → 디자인(통째 그림 card) — 화면(views/capital.js)도 이 card 를 씀
  function rent(c) {
    if (!c || c.kind !== "rent") return null;
    var key = c.colors === "*" ? "rent-all" : "rent-" + slug(c.colors[0]) + "-" + slug(c.colors[1]);
    var d = { key: key, kind: c.colors === "*" ? "rent-all" : "rent", status:"coded", asset:IMG+"rent-cash.png", card:null };
    if (c.colors !== "*") d.colors = c.colors.split("");
    return d;
  }
  // 와일드 한 장 → 디자인(통째 그림 card) — 화면(views/capital.js)도 이 card 를 씀
  function wild(c) {
    if (!c || c.kind !== "wild") return null;
    if (c.colors === "*") return { key: "wild-all", kind: "wild-all", status: "final", asset: WILD_IMG + "wild-all.webp", card: WILD_IMG + "wild-all.webp", slot: ALL_WILD.slot };
    var key = "wild-" + slug(c.colors[0]) + "-" + slug(c.colors[1]);
    if (/[K-N]/.test(c.colors)) return { key:key, kind:"wild", status:"coded", colors:c.colors.split(""), asset:c.colors.split("").map(cover), card:null };
    return { key: key, kind: "wild", status: "final", colors: c.colors.split(""), asset: WILD_IMG + key + ".webp", card: WILD_IMG + key + ".webp" };
  }
  // 전체 매핑(단일 manifest): 카드 번호 → 디자인 key, 디자인 key → 정보 · 장수. 뒷면은 모든 카드 공통 하나.
  function manifest(core) {
    var designs = {}, cards = [];
    core.CARDS.forEach(function (c, id) {
      var d = design(core, id);
      cards.push(d ? d.key : null);
      if (d) { if (!designs[d.key]) { designs[d.key] = d; d.count = 0; } designs[d.key].count++; }
    });
    designs.back = { key: "back", kind: "back", status: BACK.status, asset: BACK.img, count: cards.length };
    return { cards: cards, designs: designs, unique: Object.keys(designs).length, total: cards.length };
  }
  var api = {
    SETS: SETS,
    ACTIONS: ACTIONS,
    MONEY: MONEY, moneyArt: moneyArt, WILD: WILD, ALL_WILD: ALL_WILD, RENT: RENT, ALL_RENT: ALL_RENT, BACK: BACK,
    cover: cover, longArt: longArt, design: design, manifest: manifest, wild: wild, rent: rent,
    action: action,
    // 화면에 보일 카드 이름: 액션은 그림 카드 이름(적대적 인수 …), 나머지는 엔진 이름
    name: function (core, id) {
      var a = action(core, id); if (a) return a.name;
      var c = core.CARDS[id], n = function (k) { return core.COLORS[k].name; };
      if (c.kind === "rent") return c.colors === "*" ? ALL_RENT.name : RENT.name + "(" + n(c.colors[0]) + " · " + n(c.colors[1]) + ")";
      if (c.kind === "wild") return c.colors === "*" ? ALL_WILD.name : "와일드(" + n(c.colors[0]) + " · " + n(c.colors[1]) + ")";
      if (c.kind === "cash") return "$" + c.value;
      return c.name;
    },
    of: function (core, id) { return (cache || build(core))[id] || null; },
    all: function (core) { return cache || build(core); },
    set: function (k) { return SETS[k] || null; },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.JJ = root.JJ || {}; root.JJ.capitalCards = api; }
})(typeof window !== "undefined" ? window : globalThis);
