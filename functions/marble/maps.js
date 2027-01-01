// 복사본 — 고치지 말 것. 원본: assets/marble/js/maps.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 맵(판의 주제). 순수 자료 + 지금 맵 바꾸기 · 화면과 서버가 같이 씀
 * use(id) 가 board.js 의 칸 목록을 그 자리에서 바꿈(배열 · 객체는 그대로, 속만). 경기 상태 s.map(없으면 world)을 다루기 전에 늘 부를 것
 * 맵마다 칸 수가 다를 수 있음(네 면의 칸 수는 서로 같게). 칸 목록에서 미리 뽑아 두는 값은 on() 안에서 만들 것. 새 장소는 짝인 세계 여행 칸(as)의 종류 · 색 · 땅값 · 통행료를 씀
 * 맵만의 규칙은 숫자가 economy.js, 진행이 engine.js · yongwon.js. 결정과 까닭은 docs/marble/RULES.md
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const need = (n) => (node ? require("./" + n + ".js") : root.CM[n]);
  const B = need("board"), P = need("places"), E = need("economy");
  const L = (id, as, name, en, mark, more) => Object.assign({ id, as, name, en, mark }, more); // 장소 하나. as = 짝인 세계 여행 칸(종류 · 색 그룹 · 땅값 · 통행료를 그대로 씀) · short 판 위의 짧은 이름 · type 짝과 종류가 다를 때만
  const LIST = {
    world: { name: "세계 여행", note: "인기 여행지가 바뀌고 마카오에서 홀짝을 걸어요", hot: "HOT CITY", sides: B.SIDES.map((s) => ({ name: s.name, tiles: s.tiles.slice() })) },
    // 용원: 용원초 둘레의 가게로 도는 36칸(사용자 2026-12-31 「애들이 알법한 곳 … 가게 중심으로」 「칸은 8칸 4줄로」 「더 빨리 도는 게 목적이야」 「학원들도 … 넣자」 「태권도 학원」, 2027-01-01 「첫번째는 예원문구」 「두번째는 용원 MTB」, 하늘색은 편의점 셋)
    //   모서리는 기본 맵과 다른 규칙(「기존 맵과는 모서리가 다른 규칙을 넣자」): 용원초 · 동부도서관(쉬지 않고 이득) · 버스 정류장 · 헬스 404. 다른 칸의 규칙(어시장 · 인형뽑기 · 캡슐뽑기 · 벼룩시장)은 yongwon.js. 올림픽 · 공항 · 리조트 · 마카오가 없음
    //   free 출발 칸에 멈추면 공짜로 한 단계 · skip 덱에서 빼는 찬스카드
    yongwon: { name: "용원", hot: "핫플레이스", note: "용원초에서 출발해 동네 가게를 사요. 36칸이라 더 빨리 돌아요", free: true, busFare: true, won: 50, coin: 2, salary: [1000, 1300, 1600, 2000] /* 사람 수와 상관없이. 「5만원에서 10만원으로」 「4바퀴 돌면 10만원 되게」 2027-01-01, 중간 값은 제안 */, hues: { a1: "#6A3315", a2: "#7CD9F8", b1: "#D82C86", b2: "#FF9420", c1: "#C4102B", c2: "#FFE22E", d1: "#0E8A3E", d2: "#1A2C9E" }, inks: { a2: "#03122C", b2: "#2A1200", c2: "#2A1F00" }, money: { "땅 통행료": "빈 가게 이용료", "통행료": "이용료", "땅값": "가게 사는 값", "빈 땅": "빈 가게" }, words: { "세계여행": "버스 여행", "도시": "가게", "찬스": "캡슐뽑기" }, skip: ["olympic-tour", "olympic-host", "resort-escape"], sides: [
      { name: "편의점 거리", tiles: [L("yw-school", "start", "용원초등학교", "YONGWON SCHOOL", "우리 동네 학교", { short: "용원초" }), L("yewon", "shanghai", "예원문구", "YEWON", "등굣길에 들르는 문구점"), L("yw-mtb", "taipei", "용원 MTB", "YONGWON MTB", "씽씽 달리는 자전거", { short: "용원MTB" }), L("yw-claw", "casino", "인형뽑기", "CLAW MACHINE", "한 번만 더!", { type: "claw" }),
        "yw-play", L("cu", "osaka", "CU", "CU", "보라 간판 편의점"), L("gs25", "kyoto", "GS25", "GS25", "파란 간판 편의점"), L("seven-eleven", "singapore", "세븐일레븐", "7-ELEVEN", "슬러시와 삼각김밥"), "yw-gacha"] },
      { name: "마트 골목", tiles: [L("yw-library", "resort", "동부도서관", "LIBRARY", "만화책도 있는 도서관", { type: "library" }), "yw-play", L("hanaro", "tokyo", "하나로마트", "HANARO MART", "과일이 많은 큰 마트"), L("daiso", "istanbul", "다이소", "DAISO", "없는 게 없는 가게"), L("yw-flea", "tax", "벼룩시장", "FLEA MARKET", "가게를 맞바꿔요", { type: "flea", short: "벼룩시장" }),
        L("subway", "athens", "서브웨이", "SUBWAY", "내 맘대로 샌드위치"), L("hotdog", "dubai", "명랑핫도그", "HOT DOG", "쭉 늘어나는 치즈"), L("bbq", "sydney", "BBQ", "BBQ", "황금빛 치킨"), "yw-gacha"] },
      { name: "학원 거리", tiles: [L("yw-bus", "airport", "버스 정류장", "BUS STOP", "어디든 데려다줘요", { type: "bus" }), "yw-play", L("taekwondo", "prague", "극동태권도", "TAEKWONDO", "우렁찬 기합 소리"), L("artclass", "vienna", "아트앤하트 미술학원", "ART CLASS", "알록달록 물감", { short: "아트앤하트" }), L("noonnoppi", "berlin", "눈높이", "NOONNOPPI", "매일 조금씩 쑥쑥"),
        "yw-gacha", L("mcdonalds", "rome", "맥도날드", "McDONALD'S", "해피밀 장난감"), L("kfc", "barcelona", "KFC", "KFC", "바삭한 치킨"), L("dominos", "amsterdam", "도미노피자", "DOMINO'S", "따끈한 피자 한 판")] },
      { name: "신나는 거리", tiles: [L("yw-gym", "olympics", "헬스 404", "GYM 404", "힘이 불끈", { type: "gym" }), "yw-gacha", L("gongcha", "paris", "공차", "GONG CHA", "쫀득한 펄"), L("paris-baguette", "london", "파리바게뜨", "PARIS BAGUETTE", "생일 케이크"), L("fish-market", null, "용원어시장", "FISH MARKET", "통발과 갈매기", { type: "market", short: "어시장" }),
        "yw-play", L("yw-pharm", "lucerne", "온누리약국", "ONNURI PHARMACY", "비타민 사탕"), L("yw-hani", "santorini", "성진한의원", "SEONGJIN CLINIC", "쑥 향기와 따뜻한 찜질"), L("yw-semyung", "new-york", "세명병원", "SEMYUNG HOSPITAL", "동네에서 가장 큰 병원")] },
    ] },
    // 우주맵 「태양계 탐험」(사용자 2027-01-02 「태양계 탐험으로 해야됨. 애들 학습에도 도움이 되어야하니깐」 「기본적으로 사고, 이용료 내고 하는 형태는 유지해야함」 「행성 색에 맞추기」): 태양에서 출발해 가까운 차례로 한 바퀴. 계획은 프로젝트 폴더 우주맵/기획안.md
    //   자리 · 값은 용원과 같은 36칸. 칸을 바꿀 때는 이 목록만(칸 수도 네 면이 같으면 됨). facts 도착하면 발견(js/space.js) · planet 행성 여덟(흰 테두리, 다섯을 모으면 승리) · more 화면 글 바꾸기. 시험판이라 TEST 를 켜야 고를 수 있음
    space: { name: "태양계 탐험", hot: "", test: true, facts: true, note: "천체를 발견하고 사요. 행성 다섯을 모으면 승리!", free: true, sign: "₿", unit: "무리", mine: "내 천체", coin: 10, salary: [1000, 1300, 1600, 2000], hues: { a1: "#6A3315", a2: "#1A2C9E", b1: "#C4102B", b2: "#FF9420", c1: "#FFE22E", c2: "#7CD9F8", d1: "#D82C86", d2: "#0E8A3E" }, inks: { a2: "#FFFFFF", b2: "#2A1200", c1: "#2A1F00", c2: "#03122C" }, money: { "땅 통행료": "빈 땅 이용료", "통행료": "이용료" }, groups: { a1: "태양 가까이", a2: "지구와 달", b1: "화성과 소행성대", b2: "목성 가족", c1: "토성 가족", c2: "먼 행성", d1: "해왕성 너머", d2: "태양계 끝" }, words: { "세계여행": "중력 도움", "도시": "땅", "찬스": "영화" }, skip: ["olympic-tour", "olympic-host", "resort-escape"],
      more: [["용원초등학교", "태양"], ["용원초", "태양"], ["학교로", "태양으로"], ["용돈", "월급"], ["가게", "땅"], ["여행 시작", "탐험 시작"]], sides: [
      { name: "안쪽 행성", tiles: [L("sun", "start", "태양", "SUN", "스스로 빛나는 별"), L("mercury", "shanghai", "수성", "MERCURY", "태양에서 첫 번째 행성", { planet: 1 }), L("venus", "taipei", "금성", "VENUS", "태양에서 두 번째 행성", { planet: 1 }), "sp-quiz", "sp-worm1",
        L("earth", "osaka", "지구", "EARTH", "태양에서 세 번째 행성", { planet: 1 }), L("moon", "kyoto", "달", "THE MOON", "지구의 위성"), "sp-dim", "sp-rose"] },
      { name: "화성에서 목성까지", tiles: [L("sp-scope", "resort", "우주 망원경", "TELESCOPE", "멀리서도 볼 수 있어요", { type: "scope" }), "sp-farm", L("mars", "singapore", "화성", "MARS", "태양에서 네 번째 행성", { planet: 1, group: "b1" }), L("ceres", "tokyo", "세레스", "CERES", "화성과 목성 사이의 왜행성"),
        L("jupiter", "istanbul", "목성", "JUPITER", "태양에서 다섯 번째 행성", { planet: 1, group: "b2" }), L("io", "athens", "이오", "IO", "목성의 위성"), L("europa", "dubai", "유로파", "EUROPA", "목성의 위성"), L("ganymede", "sydney", "가니메데", "GANYMEDE", "목성의 위성"), "sp-train"] },
      { name: "토성에서 해왕성까지", tiles: [L("sp-swing", "airport", "중력 도움", "GRAVITY ASSIST", "행성 옆을 스치며 더 빨리", { type: "swing" }), "sp-worm2", L("saturn", "prague", "토성", "SATURN", "태양에서 여섯 번째 행성", { planet: 1 }), L("titan", "vienna", "타이탄", "TITAN", "토성의 위성"), L("enceladus", "berlin", "엔셀라두스", "ENCELADUS", "토성의 위성"), "sp-wreck",
        L("uranus", "rome", "천왕성", "URANUS", "태양에서 일곱 번째 행성", { planet: 1 }), L("neptune", "barcelona", "해왕성", "NEPTUNE", "태양에서 여덟 번째 행성", { planet: 1 }), L("triton", "amsterdam", "트리톤", "TRITON", "해왕성의 위성")] },
      { name: "해왕성 너머", tiles: [L("sp-voyager", "olympics", "보이저 1호", "VOYAGER 1", "가장 멀리 간 탐사선", { type: "voyager" }), "sp-meteor", L("pluto", "paris", "명왕성", "PLUTO", "해왕성 너머의 왜행성"), L("charon", "london", "카론", "CHARON", "명왕성의 위성"), "sp-quiz", "sp-meteor",
        L("eris", "lucerne", "에리스", "ERIS", "태양계 끝의 왜행성"), L("sedna", "santorini", "세드나", "SEDNA", "태양계 끝의 작은 천체"), L("oort", "new-york", "오르트 구름", "OORT CLOUD", "태양계를 둘러싼 구름", { short: "오르트구름" })] },
    ] },
  };
  // 우주맵의 영화 칸(사용자 2027-01-02 「이대로 넣기」): 모두 청록색, film 은 「상상」 표시
  [["sp-worm1", "worm", "웜홀", "WORMHOLE", "반대쪽 웜홀로 나와요"], ["sp-worm2", "worm", "웜홀", "WORMHOLE", "반대쪽 웜홀로 나와요"], ["sp-dim", "dim", "태양 구하기", "SAVE THE SUN", "짝과 함께 태양을 밝혀요", "태양구하기"], ["sp-rose", "rose", "장미 별", "ROSE PLANET", "장미가 내 땅을 지켜요", "장미별"], ["sp-farm", "farm", "감자 농장", "POTATO FARM", "라운드마다 감자가 자라요", "감자농장"], ["sp-train", "train", "은하열차역", "GALAXY STATION", "모서리 어디든 가요"], ["sp-wreck", "wreck", "버려진 우주선", "LOST SHIP", "보물이 있을까, 뭔가 탔을까", "빈우주선"]].forEach(([id, type, name, en, mark, short]) => { P.PLACES[id] = { type, name, en, mark, film: 1, as: id, ...(short && { short }) }; });
  P.PLACES["sp-quiz"] = { type: "quiz", name: "태양계 퀴즈", en: "QUIZ", mark: "가장 먼저 맞혀요", short: "퀴즈", as: "sp-quiz" };
  P.PLACES["sp-meteor"] = { type: "meteor", name: "운석", en: "METEOR", mark: "어디에 떨어질까", as: "sp-meteor" };
  // 새 장소를 places.js 에 등록
  const local = {}; // 맵 → { 세계 여행 칸 id: 그 맵에서 짝인 칸 id }
  P.PLACES["yw-gacha"] = { type: "capsule", name: "캡슐뽑기", en: "CAPSULE", mark: "캡슐 속에 뭐가 있을까", short: "뽑기" };
  P.PLACES["yw-play"] = { type: "play", name: "미니게임", en: "MINI GAME", mark: "이기면 구슬 하나!" };
  Object.entries(LIST).forEach(([m, x]) => { local[m] = {}; x.sides.forEach((s) => { s.tiles = s.tiles.map((t) => {
    if (typeof t === "string") return t; const w = P.PLACES[t.as] || {}, { id, ...o } = t; P.PLACES[id] = Object.assign({ type: w.type }, w.group ? { group: w.group } : {}, o); if (t.as) local[m][t.as] = id; return id;
  }); }); });
  const heard = []; let now = "world";
  const pick = (id) => (Object.prototype.hasOwnProperty.call(LIST, id) ? id : "world");
  const HUE = {}; Object.keys(P.GROUPS).forEach((g) => { HUE[g] = [P.GROUPS[g].color, P.GROUPS[g].ink, P.GROUPS[g].name]; }); // hues: 그 맵에서만 쓰는 가게 무리의 색(용원: 여덟 색이 서로 더 벌어지게), inks: 그 위의 짙은 글자색
  function use(id) {
    id = pick(id); if (id === now) return false; now = id; E.on(id); Object.keys(HUE).forEach((g) => { const k = P.GROUPS[g], ink = (LIST[id].inks || {})[g] || HUE[g][1]; k.color = (LIST[id].hues || {})[g] || HUE[g][0]; k.name = (LIST[id].groups || {})[g] || HUE[g][2]; if (ink) k.ink = ink; else delete k.ink; });
    LIST[id].sides.forEach((s, a) => { B.SIDES[a].name = s.name; B.SIDES[a].tiles.splice(0, B.SIDES[a].tiles.length, ...s.tiles); }); B.lay();
    Object.entries(local[id]).forEach(([w, t]) => { if (!(w in B.at)) B.at[w] = B.at[t]; }); // 세계 여행 이름으로도 짝인 칸을 찾음(찬스카드의 국세청 · 공항)
    heard.forEach((f) => f(id)); return true;
  }
  const here = (id) => local[now][id] || id; // 세계 여행 칸 id → 지금 맵에서 짝인 칸 id(그림 · 이름을 보일 때)
  const on = (f) => { heard.push(f); f(now); }; // 칸 자료를 따로 베껴 둔 파일(engine · scene)이 같이 바꿈
  // 숫자를 찾을 이름(땅값 · 통행료 · 작은 그림 순서)
  const key = (id) => { const p = P.PLACES[id]; return (p && p.as) || id; };
  // 물때: 라운드 r 에 { high 밀물인지, left 다음 물때까지 라운드, groups 통행료가 오르는 색 }. 라운드로만 정해지므로 저장하지 않음
  function tide(id, r) { const D = E.tide, m = LIST[pick(id)]; if (!m.tide || !D) return null; const n = Math.floor((r - 1) / D.every), high = n % 2 === 0; return { high, left: D.every - ((r - 1) % D.every), groups: high ? D.sea : D.land }; }
  // 카드 글처럼 세계 여행의 특별한 칸 이름이 적힌 글을 지금 맵의 이름으로
  const WORDS = { "마카오": "casino", "국세청": "tax", "가덕도 신공항": "airport", "공항": "airport", "리조트": "resort", "올림픽": "olympics", START: "start" };
  const ro = (n) => { const c = (n.charCodeAt(n.length - 1) - 0xac00) % 28; return c > 0 && c !== 8 ? "으로" : "로"; }; // 세관으로 · 마을버스로
  const say = (t) => (now === "world" ? t : String(t).replace(/(마카오|국세청|가덕도 신공항|공항|리조트|올림픽|START|세계여행|도시|찬스)(으로|로)?/g, (_, w, r) => { const n = (LIST[now].words || {})[w] || (WORDS[w] ? P.PLACES[here(WORDS[w])].name : w); return n + (r ? ro(n) : ""); }));
  // 돈의 이름(통행료 → 이용료). 화면의 글은 lingo.js 가 모두 바꾸고, 캔버스에 그리는 글만 직접 부름
  const JOSA = { "은": "는", "이": "가", "을": "를", "과": "와" };
  const money = (t) => { const w = LIST[now].money, own = LIST[now].mine; if (sign()) t = cash(t); if (own) t = String(t).replace(/내 땅(이에요|(?:은|이|을|과)(?![가-힣]))?/g, (_, j) => own + (j === "이에요" ? "예요" : j ? JOSA[j] : "")); return w ? String(t).replace(/땅 통행료|통행료|땅값|빈 땅(은|이|을|과)?(?![가-힣])/g, (x, j) => (j ? (w["빈 땅"] ? w["빈 땅"] + JOSA[j] : x) : w[x] || x)).replace(...more()) : t; };
  // more: 용원 말로 적힌 글을 그 맵의 말로(가게는 → 땅은). 받침이 달라지면 뒤의 토씨도 바꿈
  const FIT = { "는": "은", "가": "이", "를": "을", "와": "과", "로": "으로" }, END = (w) => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0, more = () => { const a = LIST[now].more; if (!a) return ["", ""]; const m = Object.fromEntries(a); return [new RegExp(`(${a.map((x) => x[0]).join("|")})(는|가|를|와|로)?(?![가-힣])|(${a.map((x) => x[0]).join("|")})`, "g"), (x, w, j, v) => (v ? m[v] : m[w] + (j ? (END(m[w]) && !END(w) ? FIT[j] : j) : ""))]; };
  // 돈의 크기는 화면에서만 다름: 계산은 어느 맵이나 만원 단위, won 이 있는 맵은 1만을 그만큼의 원으로 보여 줌(용원 50 = 월급 1,000만이 용돈 50,000원)
  //   coin = 가장 작은 돈(만원 단위): 용원은 2 = 100원. engine.js 의 won 이 모든 금액을 이 배수로 맞춤
  //   sign 이 있으면 숫자는 그대로 두고 단위만(우주맵: 240만원 → ₿240. 사용자 2027-01-02 「우주맵에서는 돈 단위를 바꾸자 비트코인으로」)
  const coin = () => LIST[now].coin || 1, won = () => LIST[now].won || 0, sign = () => LIST[now].sign || "", cash = (t) => (sign() ? String(t).replace(/(\d[\d,]*)만(?:원|(?!\s*(?:\d|년|킬로|km)|[가-힣a-z]))/g, (_, n) => sign() + n) : won() ? String(t).replace(/(\d[\d,]*)만원?/g, (_, n) => (+n.replace(/,/g, "") * won()).toLocaleString("ko-KR") + "원") : t);
  const corner = (i) => { do i = (i + 1) % B.SIZE; while (!B.TILES[i].corner); return i; }; // i 다음 모서리
  const X = { LIST, corner, ids: Object.keys(LIST).filter((k) => !LIST[k].test || (root.CM && root.CM.TEST)), use, on, pick, key, here, tide, say, won, sign, unit: () => LIST[now].unit || "그룹", coin, cash, money, get now() { return now; }, info: (id) => LIST[pick(id)] };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).maps = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
