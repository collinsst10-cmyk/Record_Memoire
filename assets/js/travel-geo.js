/**
 * 여행지 데이터 도우미 — 국가 · 도시 검색, 국기, 도시 대표 관광지 이미지
 * ---------------------------------------------------------
 * 국가: ISO 3166-1 alpha-2 코드 목록 + 브라우저 내장 Intl.DisplayNames(한국어 · 영어 국가명). 외부 호출 없음.
 * 국기: flagcdn.com 의 SVG (운영체제와 무관하게 같은 그림, 무료 · 키 없음)
 * 도시: Wikidata(CC0) — 고른 국가 안에서만, 입력할 때마다 조금씩(지연 로딩). 유료 API 없음.
 * 이미지: Wikidata 의 관광지(도시 안에 위치) · 도시 대표 이미지(P18) → Wikimedia Commons 썸네일 + 저작자 · 라이선스 · 원본 링크
 *   - 관광지: 도시(하위 행정구역 포함) 안에 있고 좌표 · 이미지가 있는 대상, 순서는 Wikidata 의 「위키백과 언어판 수(sitelinks)」 — 임의 순위를 만들지 않고 공개된 수치를 그대로 사용
 *   - 지도 · 국기 · 문장 · 로고 파일은 제외, 라이선스 정보를 못 받은 이미지는 제외
 *   - 결과는 도시 데이터에 저장(캐싱)해 화면을 열 때마다 다시 부르지 않음
 */
window.JJ = window.JJ || {};

JJ.geo = (function () {
  const CODES = ("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW").split(" ");
  let list = null;
  function countries() {
    if (list) return list;
    const ko = new Intl.DisplayNames(["ko"], { type: "region" }), en = new Intl.DisplayNames(["en"], { type: "region" });
    list = CODES.map((code) => ({ code, ko: ko.of(code) || code, en: en.of(code) || code }));
    return list;
  }
  const country = (code) => countries().find((c) => c.code === code) || null;
  const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
  function searchCountries(q) {
    const k = norm(q);
    if (!k) return [];
    return countries().filter((c) => norm(c.ko).includes(k) || norm(c.en).includes(k) || c.code.toLowerCase() === k)
      .sort((a, b) => (norm(a.ko).startsWith(k) || norm(a.en).startsWith(k) ? 0 : 1) - (norm(b.ko).startsWith(k) || norm(b.en).startsWith(k) ? 0 : 1)).slice(0, 8);
  }
  const flag = (code, alt) => code ? `<img class="geo-flag" src="https://flagcdn.com/${String(code).toLowerCase()}.svg" alt="${alt ? JJ.esc(alt) : ""}" width="20" height="15" loading="lazy">` : "";

  /* ---------- Wikidata ---------- */
  const SPARQL = "https://query.wikidata.org/sparql?format=json&query=";
  async function sparql(q) {
    const res = await fetch(SPARQL + encodeURIComponent(q), { headers: { Accept: "application/sparql-results+json" } });
    if (!res.ok) throw new Error("검색 서버에 연결하지 못했어요.");
    return (await res.json()).results.bindings;
  }
  const v = (b, k) => (b[k] ? b[k].value : "");
  const qid = (uri) => String(uri).split("/").pop();
  const esc = (s) => String(s).replace(/["\\]/g, "");

  // 고른 국가 안의 도시 · 마을 검색 (한글이면 ko, 아니면 en 으로 이름 검색). 동명 도시는 상위 행정구역으로 구분
  async function searchCities(code, text) {
    const t = String(text || "").trim();
    if (!t || !code) return [];
    const lang = /[가-힣]/.test(t) ? "ko" : "en";
    const rows = await sparql(`SELECT ?item ?num ?ko ?en ?local ?admin ?tz WHERE {
      SERVICE wikibase:mwapi { bd:serviceParam wikibase:endpoint "www.wikidata.org"; wikibase:api "EntitySearch"; mwapi:search "${esc(t)}"; mwapi:language "${lang}"; mwapi:limit "30". ?item wikibase:apiOutputItem mwapi:item. ?num wikibase:apiOrdinal true. }
      ?c wdt:P297 "${esc(code)}". ?item wdt:P17 ?c.
      ?item wdt:P31/wdt:P279* wd:Q486972.
      OPTIONAL { ?item rdfs:label ?ko FILTER(lang(?ko) = "ko") }
      OPTIONAL { ?item rdfs:label ?en FILTER(lang(?en) = "en") }
      OPTIONAL { ?item wdt:P1705 ?local }
      OPTIONAL { ?item wdt:P131 ?a. ?a rdfs:label ?admin FILTER(lang(?admin) = "${lang}") }
      OPTIONAL { ?item wdt:P421 ?z. ?z rdfs:label ?tz FILTER(lang(?tz) = "en") }
    } ORDER BY ?num LIMIT 60`);
    const seen = new Map();
    rows.forEach((b) => {
      const id = qid(v(b, "item"));
      if (!seen.has(id)) seen.set(id, { id, ko: v(b, "ko"), en: v(b, "en"), local: v(b, "local"), admin: v(b, "admin"), tz: v(b, "tz"), country: code });
    });
    // 검색 순서 유지 + 이름이 정확히 같은 도시를 맨 앞으로
    const exact = (c) => (c.ko === t || (c.en || "").toLowerCase() === t.toLowerCase() || (c.local || "").toLowerCase() === t.toLowerCase() ? 0 : 1);
    return [...seen.values()].sort((a, b) => exact(a) - exact(b)).slice(0, 8);
  }

  // 국내 시 · 군 · 구 → Wikidata 번호 (대표 이미지용). 이름이 같은 곳(고성군 · 중구)은 시 · 도로 구분, 확실하지 않으면 ""
  async function findKR(ko, region) {
    const rows = await sparql(`SELECT DISTINCT ?item ?num ?name ?up WHERE {
      SERVICE wikibase:mwapi { bd:serviceParam wikibase:endpoint "www.wikidata.org"; wikibase:api "EntitySearch"; mwapi:search "${esc(ko)}"; mwapi:language "ko"; mwapi:limit "30". ?item wikibase:apiOutputItem mwapi:item. ?num wikibase:apiOrdinal true. }
      ?item wdt:P17 wd:Q884. ?item wdt:P31/wdt:P279* wd:Q56061. ?item rdfs:label ?name FILTER(lang(?name) = "ko")
      OPTIONAL { ?item wdt:P131+ ?a. ?a rdfs:label ?up FILTER(lang(?up) = "ko") }
    } ORDER BY ?num LIMIT 200`);
    const hit = rows.find((b) => {
      const name = v(b, "name"), up = v(b, "up");
      if (ko === region) return /^(대한민국|)$/.test(up) && name.startsWith(ko); // 시 · 도 전체 (부산광역시)
      return name === ko && (!region || up.startsWith(region));
    });
    return hit ? qid(v(hit, "item")) : "";
  }

  // 도시 대표 이미지 후보 (최대 6개): 도시 안 관광지(언어판 수 순) → 도시 자체 이미지
  const BAD = /map|karte|flag|flagge|coat[_ ]of[_ ]arms|wappen|blason|escudo|logo|seal|locator|location/i;
  async function imageCandidates(cityQid) {
    if (!/^Q\d+$/.test(cityQid || "")) return [];
    // 도시 안(하위 행정구역 포함)에 있고 좌표 · 이미지가 있는 대상 중, 단체(본부 · 리그) · 행정구역(인구) · 사건(시점) · 인물은 제외
    const rows = await sparql(`SELECT ?s ?ko ?en ?img ?links WHERE {
      { ?s wdt:P131+ wd:${cityQid}. ?s wdt:P18 ?img. ?s wdt:P625 ?co. ?s wikibase:sitelinks ?links. FILTER(?links > 10)
        FILTER NOT EXISTS { ?s wdt:P159 ?h } FILTER NOT EXISTS { ?s wdt:P118 ?l } FILTER NOT EXISTS { ?s wdt:P1082 ?p }
        FILTER NOT EXISTS { ?s wdt:P585 ?t } FILTER NOT EXISTS { ?s wdt:P31 wd:Q5 } }
      UNION { BIND(wd:${cityQid} AS ?s) ?s wdt:P18 ?img. BIND(-1 AS ?links) }
      OPTIONAL { ?s rdfs:label ?ko FILTER(lang(?ko) = "ko") }
      OPTIONAL { ?s rdfs:label ?en FILTER(lang(?en) = "en") }
    } ORDER BY DESC(?links) LIMIT 12`);
    const files = [];
    rows.forEach((b) => {
      const file = decodeURIComponent(v(b, "img").split("/").pop());
      if (!file || BAD.test(file) || files.some((f) => f.file === file)) return;
      files.push({ file, title: v(b, "ko") || v(b, "en"), city: v(b, "links") === "-1" });
    });
    // 관광지 먼저, 도시 자체 이미지는 뒤로
    files.sort((a, b) => (a.city ? 1 : 0) - (b.city ? 1 : 0));
    const top = files.slice(0, 6);
    if (!top.length) return [];
    const meta = await commonsInfo(top.map((f) => f.file));
    return top.map((f) => ({ ...meta[f.file], title: f.title, kind: f.city ? "city" : "landmark" })).filter((x) => x && x.thumb && x.license);
  }
  // Wikimedia Commons: 썸네일 · 저작자 · 라이선스 · 원본 링크
  async function commonsInfo(files) {
    const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&titles=" + encodeURIComponent(files.map((f) => "File:" + f).join("|"));
    const res = await fetch(url);
    if (!res.ok) return {};
    const pages = Object.values((await res.json()).query?.pages || {});
    const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").trim().slice(0, 120);
    const out = {};
    pages.forEach((p) => {
      const ii = p.imageinfo && p.imageinfo[0];
      if (!ii) return;
      const m = ii.extmetadata || {};
      const name = p.title.replace(/^File:/, "");
      out[name.replace(/ /g, "_")] = out[name] = {
        thumb: ii.thumburl, page: ii.descriptionurl, file: name,
        author: strip(m.Artist && m.Artist.value), license: strip(m.LicenseShortName && m.LicenseShortName.value), licenseUrl: (m.LicenseUrl && m.LicenseUrl.value) || "",
      };
    });
    return out;
  }

  return { countries, country, searchCountries, flag, searchCities, findKR, imageCandidates };
})();
