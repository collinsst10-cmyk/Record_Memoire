/**
 * 카페탐방 › 카페 찾기 — 검색 연동 (2026-11-30)
 * ---------------------------------------------------------
 * JJ.cafeSearch.mode()                       → "naver" | "osm"
 * JJ.cafeSearch.find({ sido, sigungu, q })   → [{ ext, name, address, sido, sigungu, lat, lng, category, types, src }]
 *   naver : 네이버 검색 API(지역) — 서버(Apps Script cafeSearch)가 대신 부름. 서버에 키(스크립트 속성)가 등록됐을 때만
 *           한 번에 최대 10곳, 키워드(오션뷰 카페 등) 검색 가능. 하루 사용량은 서버가 세고 80% 부터 알림
 *   osm   : 키가 없을 때의 무료 대안 — OpenStreetMap Nominatim (© OpenStreetMap 기여자, ODbL). 키 · 결제 없음
 *           지도에 올라온 카페만 이름으로 찾을 수 있어 결과가 적음 (키워드 검색은 안 됨)
 * 검색 버튼을 눌렀을 때만 부름(글자를 칠 때는 부르지 않음). 같은 검색은 이 화면을 여는 동안 다시 묻지 않음. 결과는 저장하지 않음
 * 유형(types)은 분류 글자에 분명히 적힌 것만 — 검색어만으로 「오션뷰」 같은 특징을 정하지 않음
 */
window.JJ = window.JJ || {};

JJ.cafeSearch = (function () {
  const Q = () => JJ.cafeQuest;
  const fail = (code, message) => Object.assign(new Error(message), { code });
  const cache = new Map();
  let usage = null, lastOsm = 0;
  const mode = () => (JJ.cloud.enabled && JJ.cafes.searchReady() ? "naver" : "osm");
  const CAFE = /카페|커피|디저트|베이커리|제과|찻집|전통차|아이스크림|도넛|빙수/;
  const key = (name, address) => JJ.cafes.norm(name) + "|" + JJ.cafes.norm(address);

  async function naver(o) {
    const word = o.q || "카페";
    const q = [o.sido, o.sigungu, /카페|커피|다방|찻집|베이커리/.test(word) || o.name ? word : word + " 카페"].filter(Boolean).join(" ");
    const res = await JJ.cloud.api("cafeSearch", { q });
    usage = res.usage || null;
    return (res.items || []).filter((x) => CAFE.test(x.category || "")).map((x) => {
      const c = { name: x.name, address: x.address };
      return { ext: "nv:" + key(x.name, x.address), name: x.name, address: x.address, sido: Q().sidoFrom(x.address), sigungu: Q().sigunguOf(c), lat: x.lat, lng: x.lng, category: x.category, types: Q().typesFromCategory(x.category), src: "naver" };
    });
  }

  // 주소 조각 → "경상남도 창원시 성산구 곰절길 12"
  function osmAddress(a) {
    const top = a.province || a.state || (/(특별시|광역시|특별자치시)$/.test(a.city || "") ? a.city : "");
    const city = a.city && a.city !== top ? a.city : a.county || "";
    return [top, city, a.borough || a.city_district || "", a.road || a.quarter || a.suburb || a.village || "", a.road ? a.house_number || "" : ""].filter(Boolean).join(" ");
  }
  async function osm(o) {
    const wait = 1100 - (Date.now() - lastOsm); // 이용 규칙: 1초에 한 번
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastOsm = Date.now();
    const q = [o.q || "카페", o.sigungu, o.sido && Q().FULL[o.sido]].filter(Boolean).join(" ");
    let list;
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ q, format: "jsonv2", countrycodes: "kr", limit: "40", addressdetails: "1", "accept-language": "ko" }));
      if (r.status === 429) throw fail("usage", "검색 요청이 많아 잠시 막혔어요. 조금 뒤에 다시 검색해 주세요.");
      if (!r.ok) throw fail("search", "검색 서버에서 응답을 받지 못했어요.");
      list = await r.json();
    } catch (e) {
      throw e.code ? e : fail("network", "검색하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    return list.filter((x) => x.name && x.name !== "카페" && (x.type === "cafe" || x.type === "bakery" || x.type === "ice_cream" || x.type === "tea")).map((x) => {
      const address = osmAddress(x.address || {}), c = { address };
      return { ext: `osm:${String(x.osm_type || "n")[0]}${x.osm_id}`, name: x.name, address, sido: Q().sidoFrom(address), sigungu: Q().sigunguOf(c), lat: Number(x.lat), lng: Number(x.lon), category: x.type === "bakery" ? "베이커리" : "카페", types: x.type === "bakery" ? ["bakery"] : [], src: "osm" };
    });
  }

  async function find(o) {
    const m = mode(), k = [m, o.sido, o.sigungu, o.q].join("|");
    if (cache.has(k)) return cache.get(k);
    const out = (await (m === "naver" ? naver(o) : osm(o))).filter((x) => !o.sido || !x.sido || x.sido === o.sido);
    cache.set(k, out);
    return out;
  }

  return { mode, find, usage: () => usage };
})();
