/**
 * 카페탐방 › 카페 찾기 — 검색 연동 (2026-11-30, 자유 검색 2026-12-01)
 * ---------------------------------------------------------
 * JJ.cafeSearch.mode()                       → "naver" | "osm"
 * JJ.cafeSearch.find({ sido, sigungu, q })   → [{ ext, name, address, jibun, sido, sigungu, lat, lng, category, types, link, src }]
 *   지역 · 검색어는 모두 선택 사항 (둘 중 하나만 있으면 됨). 전국이면 검색어에 지역명을 끼워 넣지 않음
 *   naver : 네이버 검색 API(지역) — 서버(Apps Script cafeSearch)가 대신 부름. 서버에 키(스크립트 속성)가 등록됐을 때만
 *           한 번에 최대 10곳(API 가 5곳까지라 정렬을 바꿔 두 번). 그 이상은 없음 — 검색어 · 지역을 바꿔 더 찾음
 *           좌표는 서버가 WGS84 도(°)로 바꿔 줌. 사용량은 서버가 세고(하루 · 한 달) 80% 부터 알림
 *   osm   : 키가 없을 때의 무료 대안 — OpenStreetMap Nominatim (© OpenStreetMap 기여자, ODbL). 키 · 결제 없음
 *           지도에 올라온 카페만 이름으로 찾을 수 있어 결과가 적음 (분위기 · 특징 검색은 안 됨)
 * 오류는 { code, message } — nokey(키 없음) · auth(인증 실패) · usage(한도) · network(연결) · search(그 밖) 로 나눠 알림. 결과 없음은 빈 배열
 * 검색 버튼 · Enter 를 눌렀을 때만 부름. 같은 검색은 이 화면을 여는 동안 다시 묻지 않음(진행 중인 같은 검색도 하나로). 결과는 저장하지 않음
 * 유형(types)은 분류 글자에 분명히 적힌 것만 — 검색어만으로 「오션뷰」 같은 특징을 정하지 않음
 */
window.JJ = window.JJ || {};

JJ.cafeSearch = (function () {
  const Q = () => JJ.cafeQuest;
  const fail = (code, message) => Object.assign(new Error(message), { code });
  const cache = new Map(); // 검색 → 결과(또는 진행 중인 약속)
  let usage = null, lastOsm = 0;
  const mode = () => (JJ.cloud.enabled && JJ.cafes.searchReady() ? "naver" : "osm");
  const CAFE = /카페|커피|디저트|베이커리|제과|찻집|전통차|아이스크림|도넛|빙수/;
  const key = (name, address) => JJ.cafes.norm(name) + "|" + JJ.cafes.norm(address);

  async function naver(o) {
    const q = [o.sido, o.sigungu, o.q || "카페"].filter(Boolean).join(" "); // 전국이면 지역명 없이 검색어만
    let res;
    try { res = await JJ.cloud.api("cafeSearch", { q }); }
    catch (e) { throw fail(["nokey", "auth", "usage", "network"].includes(e.code) ? e.code : "search", e.message || "검색하지 못했어요."); }
    usage = res.usage || null;
    return (res.items || []).filter((x) => CAFE.test(x.category || "")).map((x) => {
      const c = { address: x.address };
      return { ext: "nv:" + key(x.name, x.address), name: x.name, address: x.address, jibun: x.jibun || "", sido: Q().sidoFrom(x.address), sigungu: Q().sigunguOf(c), lat: x.lat, lng: x.lng, category: x.category, types: Q().typesFromCategory(x.category), link: x.link || "", src: "naver" };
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
      throw e.code ? e : fail("network", "검색 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.");
    }
    return list.filter((x) => x.name && x.name !== "카페" && (x.type === "cafe" || x.type === "bakery" || x.type === "ice_cream" || x.type === "tea")).map((x) => {
      const address = osmAddress(x.address || {}), c = { address };
      return { ext: `osm:${String(x.osm_type || "n")[0]}${x.osm_id}`, name: x.name, address, jibun: "", sido: Q().sidoFrom(address), sigungu: Q().sigunguOf(c), lat: Number(x.lat), lng: Number(x.lon), category: x.type === "bakery" ? "베이커리" : "카페", types: x.type === "bakery" ? ["bakery"] : [], link: "", src: "osm" };
    });
  }

  function find(o) {
    const m = mode(), k = [m, o.sido, o.sigungu, o.q].join("|");
    if (cache.has(k)) return Promise.resolve(cache.get(k));
    const job = (m === "naver" ? naver(o) : osm(o)).then((list) => {
      const out = list.filter((x) => !o.sido || !x.sido || x.sido === o.sido);
      cache.set(k, out);
      return out;
    }, (e) => { cache.delete(k); throw e; }); // 실패는 기억하지 않음 (다시 시도할 수 있게)
    cache.set(k, job);
    return job;
  }

  return { mode, find, usage: () => usage };
})();
