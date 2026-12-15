/**
 * 카페탐방 — 탐험 규칙 (2026-11-30)
 * ---------------------------------------------------------
 * 지역 · 카페 유형 · 레벨 · 챌린지 정의와, 저장된 카페 · 방문 기록에서 성취를 계산하는 함수만 둠 (화면 · 저장 없음)
 *   성취도는 저장하지 않고 그때그때 계산 → 방문 기록을 고치거나 지우면 저절로 다시 맞춰짐
 *   저장하는 것은 「처음 달성한 날」뿐 (JJ.cafes 의 marks: 배지 bd-챌린지 · 지역 정복 rg-시도)
 * 바꾸는 법: 레벨은 LEVELS 한 줄, 챌린지는 CHALLENGES 한 줄, 유형은 TYPES 한 줄
 * 그림: 카페 유형 그림은 사용자가 준비한 수채화(assets/img/menu/ — 맛집탐방과 같은 세트)만 씀. 그림이 없는 유형은 기본 커피 그림
 */
window.JJ = window.JJ || {};

JJ.cafeQuest = (function () {
  /* ---------- 지역 (시 · 도 17곳) ---------- */
  const SIDO = "서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주".split(" ");
  const FULL = { 서울: "서울특별시", 부산: "부산광역시", 대구: "대구광역시", 인천: "인천광역시", 광주: "광주광역시", 대전: "대전광역시", 울산: "울산광역시", 세종: "세종특별자치시", 경기: "경기도", 강원: "강원특별자치도", 충북: "충청북도", 충남: "충청남도", 전북: "전북특별자치도", 전남: "전라남도", 경북: "경상북도", 경남: "경상남도", 제주: "제주특별자치도" };
  const LONG = { 충청북: "충북", 충청남: "충남", 전라북: "전북", 전라남: "전남", 경상북: "경북", 경상남: "경남" };
  // 주소의 첫 마디 → 시 · 도 짧은 이름 ("경상남도 창원시 …" → "경남"). 알 수 없으면 ""
  function sidoFrom(text) {
    const t = String(text || "").trim().split(/\s+/)[0] || "";
    const long = Object.keys(LONG).find((k) => t.startsWith(k));
    if (long) return LONG[long];
    return SIDO.find((s) => t.startsWith(s)) || "";
  }
  const sidoOf = (c) => (SIDO.includes(c.sido) ? c.sido : sidoFrom(c.address));
  const sigunguOf = (c) => c.sigungu || (sidoFrom(c.address) ? String(c.address).trim().split(/\s+/)[1] || "" : "");
  const regionMark = (name) => "rg-" + SIDO.indexOf(name); // 저장 id 는 영문 · 숫자만
  const regionText = (c) => [sidoOf(c), sigunguOf(c)].filter(Boolean).join(" ");

  /* ---------- 카페 유형 ---------- */
  // [키, 이름, 그림(assets/img/menu 의 키 · 없으면 기본 커피), 분류 글자에서 찾을 말]
  const TYPES = [
    ["coffee", "커피", "coffee", /로스터|에스프레소|커피전문|스페셜티/],
    ["latte", "라테", "", null],
    ["ice", "아이스커피", "", null],
    ["croissant", "크루아상", "bakery", /크루아상/],
    ["cake", "케이크", "cake", /케이크|케익/],
    ["bakery", "베이커리", "bakery", /베이커리|제과|빵/],
    ["dessert", "디저트 카페", "dessertcafe", /디저트|아이스크림|빙수|도넛|와플|마카롱/],
    ["brunch", "브런치 카페", "brunchcafe", /브런치/],
    ["tea", "찻집", "tea", /찻집|전통차|티룸|홍차/],
    ["matcha", "말차", "matcha", /말차|녹차/],
    ["ocean", "오션뷰", "", null],
    ["garden", "정원", "", null],
    ["hanok", "한옥", "", null],
    ["mountain", "산속 카페", "", null],
    ["book", "북카페", "", /북카페|책/],
    ["vintage", "빈티지 카페", "", null],
    ["big", "대형 카페", "", null],
  ];
  const typeBy = new Map(TYPES.map((t) => [t[0], t]));
  const typeLabel = (k) => (typeBy.get(k) || ["", ""])[1];
  const typesOf = (c) => (Array.isArray(c.types) ? c.types.filter((k) => typeBy.has(k)) : []);
  // 검색 결과의 분류 글자(예: "카페,디저트>베이커리")에 분명히 적힌 것만 유형으로 — 검색어만으로는 정하지 않음
  const typesFromCategory = (text) => { const t = String(text || ""); return TYPES.filter((x) => x[3] && x[3].test(t)).map((x) => x[0]).slice(0, 2); };
  const ARTS = [["coffee", "커피"], ["cafe", "카페"], ["cake", "케이크"], ["bakery", "베이커리"], ["dessertcafe", "디저트"], ["brunchcafe", "브런치"], ["tea", "차"], ["matcha", "말차"]];
  const artOf = (c) => (ARTS.some(([k]) => k === c.art) ? c.art : typesOf(c).map((k) => typeBy.get(k)[2]).find(Boolean) || "coffee");
  const artSrc = (k) => `assets/img/menu/${k}.webp?v=3`;

  /* ---------- 레벨 ---------- */
  // min: 이 레벨이 되는, 서로 다른 방문 카페 수. 더 높은 레벨은 줄을 덧붙이면 됨
  const LEVELS = [
    { lv: 1, name: "카페 새싹", min: 0 },
    { lv: 2, name: "카페 산책자", min: 5 },
    { lv: 3, name: "카페 탐험가", min: 15 },
    { lv: 4, name: "카페 수집가", min: 30 },
    { lv: 5, name: "카페 마스터", min: 50 },
  ];
  function level(n) {
    const i = LEVELS.reduce((at, l, k) => (n >= l.min ? k : at), 0), cur = LEVELS[i], next = LEVELS[i + 1] || null;
    return { ...cur, n, next, left: next ? next.min - n : 0, pct: next ? Math.round(((n - cur.min) / (next.min - cur.min)) * 100) : 100 };
  }
  // 방문 횟수에 따른 장식 단계 (0 기본 · 1 브론즈 · 2 세이지 · 3 골드 · 4 단골)
  const visitTier = (n) => (n >= 20 ? 4 : n >= 10 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0);

  /* ---------- 계산 ---------- */
  const SEASON = (iso) => { const m = Number(String(iso).slice(5, 7)); return m >= 3 && m <= 5 ? "봄" : m >= 6 && m <= 8 ? "여름" : m >= 9 && m <= 11 ? "가을" : m ? "겨울" : ""; };
  function stats(D) {
    const cafes = D.cafes(), count = new Map();
    D.visits().forEach((v) => count.set(v.cafeId, (count.get(v.cafeId) || 0) + 1));
    const seen = cafes.filter((c) => count.has(c.id)), goals = cafes.filter((c) => c.wish);
    const done = goals.filter((c) => count.has(c.id));
    const regions = SIDO.map((name) => {
      const g = goals.filter((c) => sidoOf(c) === name), d = g.filter((c) => count.has(c.id)).length;
      return { name, full: FULL[name], goal: g.length, done: d, left: g.length - d, pct: g.length ? Math.round((d / g.length) * 1000) / 10 : 0, seen: seen.filter((c) => sidoOf(c) === name).length, conquered: g.length > 0 && d === g.length };
    });
    const has = (c, keys) => typesOf(c).some((k) => keys.includes(k));
    return {
      cafes, count, seen, goals, done, regions,
      goal: goals.length, pct: goals.length ? Math.round((done.length / goals.length) * 100) : 0,
      level: level(seen.length),
      ocean: seen.filter((c) => has(c, ["ocean"])).length,
      dessert: seen.filter((c) => has(c, ["dessert", "cake"])).length,
      seasons: new Set(D.visits().map((v) => SEASON(v.date)).filter(Boolean)).size,
      most: Math.max(0, ...count.values()),
      sidos: regions.filter((r) => r.seen > 0).length,
      visits: D.visits().length,
    };
  }

  /* ---------- 챌린지 (배지) ---------- */
  // tier: 배지 장식 단계 (1 기본 · 2 은은한 테두리 · 3 골드). now/goal 은 stats 로 계산
  const region = (s, name) => s.regions.find((r) => r.name === name);
  const CHALLENGES = [
    { id: "first", name: "첫 번째 한 잔", cond: "첫 카페 방문", art: "coffee", tier: 1, goal: () => 1, now: (s) => s.seen.length },
    { id: "collector", name: "카페 수집가", cond: "서로 다른 카페 10곳 방문", art: "cafe", tier: 2, goal: () => 10, now: (s) => s.seen.length },
    { id: "gyeongnam", name: "경남 카페 정복", cond: "등록한 경남 카페 모두 방문", art: "bakery", tier: 2, region: "경남", goal: (s) => region(s, "경남").goal, now: (s) => region(s, "경남").done },
    { id: "busan", name: "부산 카페 투어", cond: "부산 카페 10곳 방문", art: "brunchcafe", tier: 2, goal: () => 10, now: (s) => region(s, "부산").seen },
    { id: "ocean", name: "바다를 담은 한 잔", cond: "오션뷰 카페 5곳 방문", art: "tea", tier: 2, goal: () => 5, now: (s) => s.ocean },
    { id: "sweet", name: "달콤한 여행", cond: "디저트 카페 10곳 방문", art: "dessertcafe", tier: 2, goal: () => 10, now: (s) => s.dessert },
    { id: "seasons", name: "사계절의 커피", cond: "봄 · 여름 · 가을 · 겨울 모두 카페 방문", art: "matcha", tier: 2, goal: () => 4, now: (s) => s.seasons },
    { id: "regular", name: "우리의 단골집", cond: "같은 카페 5회 방문", art: "cake", tier: 2, goal: () => 5, now: (s) => s.most },
    { id: "nation", name: "전국 카페 여행", cond: "전국 17개 시 · 도에서 1곳 이상 방문", art: "cafe", tier: 3, goal: () => 17, now: (s) => s.sidos },
    { id: "hundred", name: "백 잔의 추억", cond: "서로 다른 카페 100곳 방문", art: "coffee", tier: 3, goal: () => 100, now: (s) => s.seen.length },
  ];
  // marks: Map(id → { at }) — 처음 달성한 날
  function challenges(s, marks) {
    return CHALLENGES.map((c) => {
      const goal = c.goal(s), now = Math.min(c.now(s), goal || c.now(s));
      const live = goal > 0 && now >= goal;
      const kept = c.region ? marks.get(regionMark(c.region)) : null; // 지역 정복은 한 번 이루면 기록이 남음
      const mark = marks.get("bd-" + c.id) || kept || null;
      return { ...c, goal, now, done: live || !!kept, live, at: mark ? mark.at : "", pct: goal ? Math.min(100, Math.round((now / goal) * 100)) : 0 };
    });
  }
  // 지금 이룬 것 → 저장해야 할 표시 id 목록 (배지 · 지역 정복)
  function achieved(s) {
    const ids = new Set();
    CHALLENGES.forEach((c) => { const g = c.goal(s); if (g > 0 && c.now(s) >= g) ids.add("bd-" + c.id); });
    s.regions.forEach((r) => { if (r.conquered) ids.add(regionMark(r.name)); });
    return ids;
  }

  return { SIDO, FULL, regionMark, sidoFrom, sidoOf, sigunguOf, regionText, TYPES, ARTS, typeLabel, typesOf, typesFromCategory, artOf, artSrc, LEVELS, level, visitTier, stats, CHALLENGES, challenges, achieved };
})();
