/**
 * Google 장소 (Places API New · Geocoding) — 여행 계획 › 맛집탐방
 * ---------------------------------------------------------
 * 무료 운영 원칙: 사용자가 누르거나 화면에 보일 때만 요청, 같은 페이지 안에서는 다시 묻지 않음(메모리)
 *   모든 요청은 먼저 서버(gmapsUse)에서 자리를 예약 — 하루(한국 시간) · 한 달(태평양 시간) 한도, 두 사람 합산. 새 Google 호출을 추가하면 반드시 reserve 를 거칠 것
 *   search  텍스트 검색 (Text Search Enterprise + Atmosphere · 월 1,000건 무료) — 검색 한 번 = 1건, 최대 12곳
 *   detail  저장한 매장의 별점 등 (Place Details Enterprise · 월 1,000건 무료) / 소개(Enterprise + Atmosphere · 월 1,000건)
 *   photo   (maps-config 의 googlePhotos 가 켜졌을 때만) 사진 한 장 (Place Details Photos · 월 1,000건 무료) / geo 주소 → 좌표 (Geocoding · 월 10,000건) / load 지도 열기 (Dynamic Maps · 월 10,000건)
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
  const NAME = { load: "지도 로딩", search: "맛집 검색", detail: "매장 상세 정보 조회", photo: "매장 사진 조회", geo: "위치 찾기" };
  const UNKNOWN = "API 사용량을 확인하지 못해 요청을 멈췄어요. 저장한 목록과 직접 등록은 그대로 쓸 수 있어요.";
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
    ? `이번 달 ${NAME[k]} 한도에 도달해 사용을 멈췄어요. 저장한 목록과 직접 등록은 그대로 쓸 수 있어요.`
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
      if (q.length === 1) setTimeout(flush, k === "detail" || k === "photo" ? 80 : 0, k); // 목록의 여러 건은 한 번에 예약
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
    if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|OVER_DAILY_LIMIT|quota|429/i.test(t)) return (blocked[k] = fail("limit", `Google 쪽 ${NAME[k]} 한도에 도달했어요. 저장한 목록과 직접 등록은 그대로 쓸 수 있어요.`));
    if (/PERMISSION_DENIED|REQUEST_DENIED|API_KEY|not been used|403/i.test(t)) return (blocked[k] = fail("denied", `${NAME[k]}에 필요한 Google API 가 허용되지 않았어요. 키의 API 제한 · 웹사이트 제한을 확인해 주세요.`));
    return fail("server", "Google 에서 정보를 받지 못했어요. 잠시 후 다시 시도해 주세요.");
  }
  const lib = async (name) => { const G = await JJ.maps.load("google"); return G.importLibrary(name); };

  /* ---------- 장소 ---------- */
  const photosOn = () => !!cfg().googlePhotos;
  const BASE = ["id", "displayName", "formattedAddress", "shortFormattedAddress", "location", ...(photosOn() ? ["photos"] : []), "primaryType", "primaryTypeDisplayName", "googleMapsURI", "businessStatus", "rating", "userRatingCount", "priceLevel", "regularOpeningHours", "websiteURI"];
  const FULL = [...BASE, "editorialSummary"];
  const PRICE = { FREE: "무료", INEXPENSIVE: "저렴한 편", MODERATE: "보통", EXPENSIVE: "비싼 편", VERY_EXPENSIVE: "매우 비싼 편" };
  const cache = new Map(); // placeId → 정보 (메모리에만)
  const raw = new Map(); // placeId → Place (사진 주소를 만들 때)
  const local = new Map(); // placeId → 현지어 이름 (한 번 확인한 것)
  const doing = new Map();
  function category(type) {
    const t = String(type || "");
    if (/bakery/.test(t)) return "bakery";
    if (/dessert|ice_cream|confectionery|candy|chocolate|pastry|cake|donut/.test(t)) return "dessert";
    if (/cafe|coffee|tea_house|tea_store/.test(t)) return "cafe";
    if (/(^|_)(bar|pub|brewery)($|_)|wine_bar|beer/.test(t) && !/bar_and_grill|snack_bar|juice/.test(t)) return "bar";
    return "food";
  }
  function keep(p, full) {
    const loc = p.location;
    const old = cache.get(p.id) || {};
    const v = {
      placeId: p.id, name: p.displayName || "", lang: p.displayNameLanguageCode || "", address: p.formattedAddress || "", area: p.shortFormattedAddress || p.formattedAddress || "",
      lat: loc ? loc.lat() : null, lng: loc ? loc.lng() : null, category: category(p.primaryType), type: p.primaryTypeDisplayName || "", uri: p.googleMapsURI || "", site: p.websiteURI || "",
      rating: typeof p.rating === "number" ? p.rating : null, count: typeof p.userRatingCount === "number" ? p.userRatingCount : null,
      price: PRICE[p.priceLevel] || "", hours: (p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions) || [],
      closed: p.businessStatus === "CLOSED_PERMANENTLY" ? "폐업" : p.businessStatus === "CLOSED_TEMPORARILY" ? "임시 휴업" : "",
      hasPhoto: !!(p.photos && p.photos.length), full: !!full || !!old.full, intro: full ? p.editorialSummary || "" : old.intro || "",
    };
    cache.set(p.id, v);
    raw.set(p.id, p);
    return v;
  }
  const results = new Map(); // 같은 검색은 다시 묻지 않음
  // o = { q, bounds: { s, w, n, e } | null, region: "JP" }
  async function search(o) {
    const key = JSON.stringify([o.q, o.bounds && Object.values(o.bounds).map((x) => x.toFixed(3)), o.region]);
    if (results.has(key)) return results.get(key).map((id) => cache.get(id));
    if (!hasKey()) throw fail("nokey", "Google Maps 키가 아직 등록되지 않아 검색할 수 없어요. 「맛집 추가」로 직접 등록해 주세요.");
    try {
      const { Place } = await lib("places");
      await reserve("search");
      const req = { textQuery: o.q, fields: FULL, language: "ko", maxResultCount: MAX };
      if (o.region) req.region = o.region.toLowerCase();
      if (o.bounds) req.locationRestriction = { south: o.bounds.s, west: o.bounds.w, north: o.bounds.n, east: o.bounds.e };
      const { places } = await Place.searchByText(req);
      const out = (places || []).map((p) => keep(p, true)).filter((v) => v.name);
      results.set(key, out.map((v) => v.placeId));
      return out;
    } catch (e) { throw wrap("search", e); }
  }
  // 저장한 매장의 최신 정보. full 이면 소개까지 (상세 창을 열 때만)
  async function detail(id, full) {
    const hit = cache.get(id);
    if (hit && (hit.full || !full)) return hit;
    const dk = id + (full ? "+" : "");
    if (doing.has(dk)) return doing.get(dk);
    const job = (async () => {
      try {
        if (!hasKey()) throw fail("nokey", "");
        const { Place } = await lib("places");
        await reserve("detail");
        const p = raw.get(id) || new Place({ id, requestedLanguage: "ko" });
        await p.fetchFields({ fields: hit ? ["editorialSummary"] : full ? FULL : BASE });
        return keep(p, full);
      } catch (e) { throw wrap("detail", e); } finally { doing.delete(dk); }
    })();
    doing.set(dk, job);
    return job;
  }
  // 현지어 매장명: 상세 창을 열 때 한 번 (Place Details Pro · 월 5,000건). 한국어 이름과 같으면 빈 값
  async function localName(id, lang) {
    if (local.has(id)) return local.get(id);
    const v = cache.get(id);
    if (!v || !lang || lang === "ko" || v.lang === lang) return "";
    try {
      const { Place } = await lib("places");
      await reserve("detail");
      const p = new Place({ id, requestedLanguage: lang });
      await p.fetchFields({ fields: ["displayName"] });
      const n = p.displayName && p.displayName !== v.name ? p.displayName : "";
      local.set(id, n);
      return n;
    } catch (e) { wrap("detail", e); return ""; }
  }
  // 사진 한 장: { src, link, by: [{ name, uri }] }. 크기를 하나로 통일해 같은 사진을 두 번 요청하지 않음
  const photos = new Map();
  async function photo(id) {
    if (photos.has(id)) return photos.get(id);
    const p = raw.get(id), ph = p && p.photos && p.photos[0];
    if (!photosOn() || !ph) return null;
    photos.set(id, null); // 같은 사진을 두 번 예약하지 않음
    try {
      await reserve("photo");
      const src = ph.getURI({ maxWidth: 640, maxHeight: 640 });
      if (src) photos.set(id, { src, link: ph.googleMapsURI || cache.get(id).uri || "", by: (ph.authorAttributions || []).map((a) => ({ name: a.displayName || "", uri: a.uri || "" })).filter((a) => a.name) });
    } catch (e) {}
    return photos.get(id);
  }
  const photoNow = (id) => photos.get(id) || null; // 이미 불러온 사진만
  const photoFail = (id) => photos.set(id, null); // 불러오지 못한 사진은 다시 요청하지 않음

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
      const { Geocoder } = await lib("geocoding");
      await reserve("geo");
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

  return { NAME, hasKey, photosOn, left, usage, reached, reserve, refresh, warn, attachCloud, usageError: () => uErr, usageKnown: () => !!U, search, detail, localName, localHit: (id) => local.get(id) || "", info: (id) => cache.get(id) || null, photo, photoNow, photoFail, geoHit, geocode, DAY30 };
})();
