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
    yongwon: { name: "용원", hot: "핫플레이스", note: "용원초에서 출발해 동네 가게를 사요. 36칸이라 더 빨리 돌아요", free: true, busFare: true, won: 50, coin: 2, salary: [1000, 1300, 1600, 2000] /* 사람 수와 상관없이. 「5만원에서 10만원으로」 「4바퀴 돌면 10만원 되게」 2027-01-01, 중간 값은 제안 */, hues: { a1: "#6A3315", a2: "#7CD9F8", b1: "#D82C86", b2: "#FF9420", c1: "#C4102B", c2: "#FFE22E", d1: "#0E8A3E", d2: "#1A2C9E" }, inks: { a2: "#03122C", b2: "#2A1200", c2: "#2A1F00" }, money: { "땅 통행료": "빈 가게 이용료", "통행료": "이용료", "땅값": "가게 사는 값", "빈 땅": "빈 가게", "월급": "용돈" }, words: { "세계여행": "버스 여행", "도시": "가게", "찬스": "캡슐뽑기" }, skip: ["olympic-tour", "olympic-host", "resort-escape"], sides: [
      { name: "편의점 거리", tiles: [L("yw-school", "start", "용원초등학교", "YONGWON SCHOOL", "우리 동네 학교", { short: "용원초" }), L("yewon", "shanghai", "예원문구", "YEWON", "등굣길에 들르는 문구점"), L("yw-mtb", "taipei", "용원 MTB", "YONGWON MTB", "씽씽 달리는 자전거", { short: "용원MTB" }), L("yw-claw", "casino", "인형뽑기", "CLAW MACHINE", "한 번만 더!", { type: "claw" }),
        "yw-play", L("cu", "osaka", "CU", "CU", "보라 간판 편의점"), L("gs25", "kyoto", "GS25", "GS25", "파란 간판 편의점"), L("seven-eleven", "singapore", "세븐일레븐", "7-ELEVEN", "슬러시와 삼각김밥"), "yw-gacha"] },
      { name: "마트 골목", tiles: [L("yw-library", "resort", "동부도서관", "LIBRARY", "만화책도 있는 도서관", { type: "library" }), "yw-play", L("hanaro", "tokyo", "하나로마트", "HANARO MART", "과일이 많은 큰 마트"), L("daiso", "istanbul", "다이소", "DAISO", "없는 게 없는 가게"), L("yw-flea", "tax", "벼룩시장", "FLEA MARKET", "가게를 맞바꿔요", { type: "flea", short: "벼룩시장" }),
        L("subway", "athens", "서브웨이", "SUBWAY", "내 맘대로 샌드위치"), L("hotdog", "dubai", "명랑핫도그", "HOT DOG", "쭉 늘어나는 치즈"), L("bbq", "sydney", "BBQ", "BBQ", "황금빛 치킨"), "yw-gacha"] },
      { name: "학원 거리", tiles: [L("yw-bus", "airport", "버스 정류장", "BUS STOP", "어디든 데려다줘요", { type: "bus" }), "yw-play", L("taekwondo", "prague", "극동태권도", "TAEKWONDO", "우렁찬 기합 소리"), L("artclass", "vienna", "아트앤하트 미술학원", "ART CLASS", "알록달록 물감", { short: "아트앤하트" }), L("noonnoppi", "berlin", "눈높이", "NOONNOPPI", "매일 조금씩 쑥쑥"),
        "yw-gacha", L("mcdonalds", "rome", "맥도날드", "McDONALD'S", "해피밀 장난감"), L("kfc", "barcelona", "KFC", "KFC", "바삭한 치킨"), L("dominos", "amsterdam", "도미노피자", "DOMINO'S", "따끈한 피자 한 판")] },
      { name: "신나는 거리", tiles: [L("yw-gym", "olympics", "헬스 404", "GYM 404", "힘이 불끈", { type: "gym" }), "yw-gacha", L("gongcha", "paris", "공차", "GONG CHA", "쫀득한 펄"), L("paris-baguette", "london", "파리바게뜨", "PARIS BAGUETTE", "생일 케이크"), L("fish-market", null, "용원어시장", "FISH MARKET", "통발과 갈매기", { type: "market", short: "어시장" }),
        "yw-play", L("yw-pharm", "lucerne", "온누리약국", "ONNURI PHARMACY", "비타민 사탕"), L("yw-hani", "santorini", "성진한의원", "SEONGJIN CLINIC", "쑥 향기와 따뜻한 찜질"), L("yw-semyung", "new-york", "세명병원", "SEMYUNG HOSPITAL", "동네에서 가장 큰 병원")] },
    ] },
  };
  // 새 장소를 places.js 에 등록
  const local = {}; // 맵 → { 세계 여행 칸 id: 그 맵에서 짝인 칸 id }
  P.PLACES["yw-gacha"] = { type: "capsule", name: "캡슐뽑기", en: "CAPSULE", mark: "캡슐 속에 뭐가 있을까", short: "뽑기" };
  P.PLACES["yw-play"] = { type: "play", name: "미니게임", en: "MINI GAME", mark: "이기면 구슬 하나!" };
  Object.entries(LIST).forEach(([m, x]) => { local[m] = {}; x.sides.forEach((s) => { s.tiles = s.tiles.map((t) => {
    if (typeof t === "string") return t; const w = P.PLACES[t.as] || {}, { id, ...o } = t; P.PLACES[id] = Object.assign({ type: w.type }, w.group ? { group: w.group } : {}, o); if (t.as) local[m][t.as] = id; return id;
  }); }); });
  const heard = []; let now = "world";
  const pick = (id) => (Object.prototype.hasOwnProperty.call(LIST, id) ? id : "world");
  const HUE = {}; Object.keys(P.GROUPS).forEach((g) => { HUE[g] = [P.GROUPS[g].color, P.GROUPS[g].ink]; }); // hues: 그 맵에서만 쓰는 가게 무리의 색(용원: 여덟 색이 서로 더 벌어지게), inks: 그 위의 짙은 글자색
  function use(id) {
    id = pick(id); if (id === now) return false; now = id; E.on(id); Object.keys(HUE).forEach((g) => { const k = P.GROUPS[g], ink = (LIST[id].inks || {})[g] || HUE[g][1]; k.color = (LIST[id].hues || {})[g] || HUE[g][0]; if (ink) k.ink = ink; else delete k.ink; });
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
  const money = (t) => { const w = LIST[now].money; return w ? String(t).replace(/땅 통행료|통행료|땅값|월급|빈 땅(은|이|을|과)?(?![가-힣])/g, (x, j) => (j ? w["빈 땅"] + JOSA[j] : w[x])) : t; };
  // 돈의 크기는 화면에서만 다름: 계산은 어느 맵이나 만원 단위, won 이 있는 맵은 1만을 그만큼의 원으로 보여 줌(용원 50 = 월급 1,000만이 용돈 50,000원)
  //   coin = 가장 작은 돈(만원 단위): 용원은 2 = 100원. engine.js 의 won 이 모든 금액을 이 배수로 맞춤
  const coin = () => LIST[now].coin || 1, won = () => LIST[now].won || 0, cash = (t) => (won() ? String(t).replace(/(\d[\d,]*)만원?/g, (_, n) => (+n.replace(/,/g, "") * won()).toLocaleString("ko-KR") + "원") : t);
  const corner = (i) => { do i = (i + 1) % B.SIZE; while (!B.TILES[i].corner); return i; }; // i 다음 모서리
  const X = { LIST, corner, ids: Object.keys(LIST), use, on, pick, key, here, tide, say, won, coin, cash, money, get now() { return now; }, info: (id) => LIST[pick(id)] };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).maps = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
