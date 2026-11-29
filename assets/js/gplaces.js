/**
 * Google 장소 (Places API New · Geocoding) — 여행 계획 › 맛집탐방
 * ---------------------------------------------------------
 * 무료 운영 원칙(2026-11-29): 사용자가 검색을 실행했을 때만 요청 (검색 버튼 · Enter · 「이 지역에서 검색」). 같은 검색은 다시 묻지 않음(메모리)
 *   저장한 매장 조회 · 상세 · 사진 · 현지어 이름을 따로 부르는 함수는 두지 않음 — 검색 결과에 온 정보만 씀
 *   모든 요청은 먼저 서버(gmapsUse)에서 자리를 예약 — 하루(한국 시간) · 한 달(태평양 시간) 한도, 두 사람 합산. 새 Google 호출을 추가하면 반드시 reserve 를 거칠 것
 *   search  텍스트 검색 (Text Search Enterprise + Atmosphere · 월 1,000건 무료) — 검색 한 번 = 1건, 최대 12곳
 *   geo     검색할 도시의 범위 (Geocoding · 월 10,000건) — 그 도시를 처음 검색할 때 한 번, 30일 보관
 *   load    지도 만들기 (Dynamic Maps · 월 10,000건) — 페이지를 연 뒤 첫 검색 때 한 번
 *   detail · photo 는 지금 쓰지 않음 (서버 한도 · 사용량 표시는 유지)
 * 저장 정책: Google 의 별점 · 리뷰 수 · 사진 · 소개 · 주소 · 영업시간은 저장하지 않음(이 페이지가 열려 있는 동안만 메모리).
 *   Place ID 는 계속 저장 가능, 좌표는 30일까지만 → 화면(food.js)이 geoAt 으로 관리
 * 값이 없으면 비워 둠 (별점 · 소개를 만들어 내지 않음)
 */
window.JJ = window.JJ || {};

JJ.gplaces = (function () {
  const cfg = () => window.JJ_MAPS || {};
  const fail = (code, message) => Object.assign(new Error(message), { code });
  const DAY30 = 30 * 86400000;
  const MAX = 12;

  /* ---------- 사용량 (서버 집계 — 두 사람 · 모든 여행 합산) ----------
     실제 요청을 보내기 전에 reserve 로 서버에서 자리를 받고, 받지 못하면(한도 · 확인 실패) 보내지 않음. 기기 저장소의 숫자는 쓰지 않음 */
  const NAME = { load: "지도 로딩", search: "맛집 검색", detail: "상세 정보", photo: "매장 사진", geo: "위치 찾기" };
  const UNKNOWN = "API 사용량을 확인하지 못해 요청을 멈췄어요. 저장한 목록은 그대로 쓸 수 있어요.";
  const ymd = (tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  let api = null, U = null, uErr = "", attached;
  const ready = new Promise((ok) => { attached = ok; });
  const blocked = {}; // Google 이 한도 · 권한 오류를 돌려준 종류 → 이 페이지에서는 다시 부르지 않음
  const emit = () => document.dispatchEvent(new CustomEvent("jj:gmaps-usage"));
  const setU = (u) => { U = u; uErr = ""; emit(); };
  try { localStorage.removeItem("jj.gmaps.usage"); } catch (e) {} // 예전 기기별 집계는 쓰지 않음
  function attachCloud(fn, pre) {
    if (pre && pre.gmapsVersion >= 1) api = fn; else uErr = UNKNOWN; // 서버가 아직 옛 버전이거나 설정을 못 받음 → 막음
    attached();
    if (!api) emit();
  }
  const waitReady = () => (JJ.cloud && JJ.cloud.enabled ? ready : Promise.resolve());
  let refreshJob = null;
  function refresh() {
    if (!refreshJob) refreshJob = (async () => {
      await waitReady();
      if (!api) { uErr = UNKNOWN; emit(); return; }
      try { setU((await api("gmapsUsage")).usage); } catch (e) { U = null; uErr = UNKNOWN; emit(); }
    })().finally(() => { refreshJob = null; });
    return refreshJob;
  }
  // 날짜 · 달이 바뀌었으면 0 부터 (최종 판단은 서버)
  function usage(k) {
    const x = U && U.items[k];
    if (!x) return null;
    return { ...x, day: U.day === ymd("Asia/Seoul") ? x.day : 0, month: U.month === ymd("America/Los_Angeles").slice(0, 7) ? x.month : 0 };
  }
  function reached(k) { const x = usage(k); return !x ? "" : x.month >= x.monthLimit ? "month" : x.day >= x.dayLimit ? "day" : ""; }
  // 남은 횟수. 아직 확인 전이면 1(요청할 때 서버에서 확인), 확인에 실패했으면 0
  function left(k) { if (blocked[k] || uErr) return 0; const x = usage(k); return x ? Math.max(0, Math.min(x.dayLimit - x.day, x.monthLimit - x.month)) : 1; }
  const hasKey = () => /^[\w-]{20,80}$/.test(cfg().googleKey || "");
  const limitErr = (k) => fail("limit", reached(k) === "month"
    ? `이번 달 ${NAME[k]} 한도에 도달해 사용을 멈췄어요. 저장한 목록은 그대로 쓸 수 있어요.`
    : `오늘의 ${NAME[k]} 한도에 도달했어요. 내일 오전 0시부터 다시 이용할 수 있어요.`);
  const queue = {};
  async function reserve(k) {
    await waitReady();
    if (blocked[k]) throw blocked[k];
    if (!api) throw fail("usage", UNKNOWN);
    if (reached(k)) throw limitErr(k);
    return new Promise((ok, no) => {
      const q = queue[k] || (queue[k] = []);
      q.push({ ok, no });
      if (q.length === 1) setTimeout(flush, 0, k);
    });
  }
  async function flush(k) {
    const q = queue[k].splice(0, 40);
    if (queue[k].length) setTimeout(flush, 0, k);
    try {
      const r = await api("gmapsUse", { kind: k, n: q.length });
      if (!(r.granted >= 0) || !r.usage) throw new Error("usage");
      setU(r.usage);
      q.forEach((x, i) => (i < r.granted ? x.ok() : x.no(limitErr(k))));
    } catch (e) {
      uErr = UNKNOWN; U = null;
      emit();
      q.forEach((x) => x.no(fail("usage", UNKNOWN)));
    }
  }
  // 경고 팝업을 이 사람에게 처음 보이는지 (서버가 기억)
  const warn = async (kind, period) => !!(await api("gmapsWarn", { kind, period })).first;
  function wrap(k, e) {
    if (e && ["nokey", "auth", "network", "limit", "denied", "usage"].includes(e.code)) return e;
    const t = `${(e && e.code) || ""} ${(e && e.message) || e}`;
    if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|OVER_DAILY_LIMIT|quota|429/i.test(t)) return (blocked[k] = fail("limit", `Google 쪽 ${NAME[k]} 한도에 도달했어요. 저장한 목록은 그대로 쓸 수 있어요.`));
    if (/PERMISSION_DENIED|REQUEST_DENIED|API_KEY|not been used|403/i.test(t)) return (blocked[k] = fail("denied", `${NAME[k]}에 필요한 Google API 가 허용되지 않았어요. 키의 API 제한 · 웹사이트 제한을 확인해 주세요.`));
    return fail("server", "Google 에서 정보를 받지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  const lib = async (name) => { const G = await JJ.maps.load("google"); return G.importLibrary(name); };

  /* ---------- 장소 ---------- */
  const FIELDS = ["id", "displayName", "formattedAddress", "shortFormattedAddress", "location", "primaryType", "types", "primaryTypeDisplayName", "googleMapsURI", "businessStatus", "rating", "userRatingCount", "priceLevel", "editorialSummary"];
  const PRICE = { FREE: "무료", INEXPENSIVE: "저렴한 편", MODERATE: "보통", EXPENSIVE: "비싼 편", VERY_EXPENSIVE: "매우 비싼 편" };
  const cache = new Map(); // placeId → 정보 (메모리에만)
  // 대표 유형으로 맛집 · 카페를 나눔 (대표 유형이 없을 때만 나머지 유형). cafeteria 는 식사
  function category(type, types) {
    const t = String(type || (types || []).join(" ")).replace(/cafeteria/g, "");
    if (/bakery|bagel/.test(t)) return "bakery";
    if (/dessert|ice_cream|gelato|confectionery|candy|chocolate|pastry|cake|donut|acai/.test(t) && !/pancake/.test(t)) return "dessert";
    if (/cafe|coffee|tea_house|tea_store|tea_shop|juice|bubble_tea/.test(t) && !/internet_cafe/.test(t)) return "cafe";
    if (/(^|_)(bar|pub|brewery)($|_)|wine_bar|beer/.test(t) && !/bar_and_grill|snack_bar|juice/.test(t)) return "bar";
    return "food";
  }
  function keep(p) {
    const loc = p.location;
    const v = {
      placeId: p.id, name: p.displayName || "", address: p.formattedAddress || "", area: p.shortFormattedAddress || p.formattedAddress || "",
      lat: loc ? loc.lat() : null, lng: loc ? loc.lng() : null, category: category(p.primaryType, p.types), ptype: p.primaryType || "", type: p.primaryTypeDisplayName || "", uri: p.googleMapsURI || "",
      rating: typeof p.rating === "number" ? p.rating : null, count: typeof p.userRatingCount === "number" ? p.userRatingCount : null,
      price: PRICE[p.priceLevel] || "",
      closed: p.businessStatus === "CLOSED_PERMANENTLY" ? "폐업" : p.businessStatus === "CLOSED_TEMPORARILY" ? "임시 휴업" : "",
      intro: p.editorialSummary || "",
    };
    cache.set(p.id, v);
    return v;
  }
  const results = new Map(); // 같은 검색은 다시 묻지 않음
  // o = { q, bounds: { s, w, n, e } | null, region: "JP" }
  async function search(o) {
    const key = JSON.stringify([o.q, o.bounds && Object.values(o.bounds).map((x) => x.toFixed(3)), o.region]);
    if (results.has(key)) return results.get(key).map((id) => cache.get(id));
    if (!hasKey()) throw fail("nokey", "Google Maps 키가 아직 등록되지 않아 검색할 수 없어요.");
    try {
      await reserve("search"); // 한도 확인이 먼저 — 안 되면 Google 스크립트도 불러오지 않음
      const { Place } = await lib("places");
      const req = { textQuery: o.q, fields: FIELDS, language: "ko", maxResultCount: MAX };
      if (o.region) req.region = o.region.toLowerCase();
      if (o.bounds) req.locationRestriction = { south: o.bounds.s, west: o.bounds.w, north: o.bounds.n, east: o.bounds.e };
      const { places } = await Place.searchByText(req);
      const out = (places || []).map((p) => keep(p)).filter((v) => v.name);
      results.set(key, out.map((v) => v.placeId));
      return out;
    } catch (e) { throw wrap("search", e); }
  }
  /* ---------- 위치 찾기 (좌표는 30일까지만 보관) ---------- */
  const GEO_KEY = "jj.gmaps.geo";
  let geo = null;
  function geoAll() {
    if (geo) return geo;
    try { geo = JSON.parse(localStorage.getItem(GEO_KEY) || "{}"); } catch (e) { geo = {}; }
    Object.keys(geo).forEach((k) => { if (!geo[k] || Date.now() - geo[k].t > DAY30) delete geo[k]; });
    try { localStorage.setItem(GEO_KEY, JSON.stringify(geo)); } catch (e) {}
    return geo;
  }
  const geoKey = (q, cc) => `${q}|${cc || ""}`;
  // undefined = 아직 안 찾음, null = 찾지 못함
  function geoHit(q, cc) { const h = geoAll()[geoKey(q, cc)]; return h && Date.now() - h.t <= DAY30 ? h.v : undefined; }
  const geoDoing = new Map();
  function geocode(q, cc) {
    const k = geoKey(q, cc);
    if (!geoDoing.has(k)) geoDoing.set(k, geocodeNow(q, cc).finally(() => geoDoing.delete(k)));
    return geoDoing.get(k);
  }
  async function geocodeNow(q, cc) {
    const hit = geoHit(q, cc);
    if (hit !== undefined) return hit;
    if (!hasKey()) throw fail("nokey", "Google Maps 키가 아직 등록되지 않아 위치를 찾을 수 없어요.");
    let v = null;
    try {
      await reserve("geo");
      const { Geocoder } = await lib("geocoding");
      const req = { address: q, language: "ko" };
      if (cc) req.componentRestrictions = { country: cc };
      const r = ((await new Geocoder().geocode(req)).results || [])[0];
      if (r) {
        const l = r.geometry.location, b = r.geometry.viewport;
        const s = b && b.getSouthWest(), n = b && b.getNorthEast();
        v = { at: [l.lat(), l.lng()], bounds: b ? { s: s.lat(), w: s.lng(), n: n.lat(), e: n.lng() } : null };
      }
    } catch (e) { if (!/ZERO_RESULTS/.test(`${e.code} ${e.message}`)) throw wrap("geo", e); }
    geoAll()[geoKey(q, cc)] = { t: Date.now(), v };
    try { localStorage.setItem(GEO_KEY, JSON.stringify(geo)); } catch (e) {}
    return v;
  }

  return { NAME, hasKey, left, usage, reached, reserve, refresh, warn, attachCloud, usageError: () => uErr, usageKnown: () => !!U, search, info: (id) => cache.get(id) || null, geoHit, geocode, DAY30 };
})();
