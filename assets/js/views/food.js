/**
 * 여행 계획 › 맛집탐방 — 여행 도시의 맛집 · 카페를 Google Maps 에서 찾아 가고 싶은 곳에 모으고 일정 · 예산과 연결
 * ---------------------------------------------------------
 * 하위 메뉴(2026-11-29): 장소 검색 | 가고 싶은 맛집 | 가고 싶은 카페. 두 목록은 저장된 값만 보여 주고 지도 · Google API 를 부르지 않음(별점 · 사진은 이미 받아 둔 것만). 직접 등록도 API 없음
 *   맛집/카페 구분은 category (cafe · dessert · bakery 가 카페, 나머지는 맛집). 방문 예정은 저장하지 않고 일정(foodId)에서 계산
 * 장소 검색 화면: 도시 탭 · 검색 한 줄(음식 종류 빠른 검색) · 왼쪽 45% 가고 싶은 곳(목록 / 지도 / 갤러리) · 오른쪽 55% Google Maps
 *       검색 결과와 매장 상세는 왼쪽 열 위에 겹쳐 떠서 오른쪽 지도를 가리지 않음. 등록 · 수정은 <dialog>
 * 데이터 (JJ.travel, 여행마다 따로)
 *   food      : 맛집 · 카페 한 곳 { id, cityId, placeId, name, category, cuisine, image, lat, lng, geoAt, geoQ, addedAt, status, priceEach, currency, menus[], reserve{}, visit{}, altIds[], ... }
 *               placeId(Google Place ID)만 저장하고 별점 · 리뷰 수 · 사진 · 소개 · 주소 · 영업시간은 gplaces.js 가 그때그때 조회(저장하지 않음)
 *               name 은 일정 · 경비에서 쓰는 이름표(사용자가 고칠 수 있음). Google 에서 온 좌표는 geoAt 부터 30일까지만
 *               status: none 방문 미정 · planned 방문 예정 · reserved 예약 완료 · visited 방문 완료 (예전 값 candidate · review · hold · confirmed 는 statusOf 가 옮겨 읽음)
 *   foodVotes : 사람마다 한 건 { id: 맛집id--p0|p1, foodId, person, pref, memo } — 두 사람이 동시에 골라도 덮어쓰지 않음
 *   일정(schedule) · 경비(budget) 에는 foodId 로만 연결 → 매장 정보를 두 번 적지 않고, 같은 비용을 두 번 세지 않음
 * 관광지 · 숙소 표식: 여행장소 · 일정 · 경비에 이미 있는 이름으로 위치만 찾아 보여 줌 (따로 입력하지 않음)
 */
window.JJ = window.JJ || {};

JJ.food = (function () {
  const T = () => JJ.travel;
  const P = JJ.gplaces;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const CATS = [["food", "맛집"], ["cafe", "카페"], ["dessert", "디저트"], ["bakery", "베이커리"], ["bar", "주점"], ["etc", "기타"]];
  const STATUS = [["none", "방문 미정"], ["planned", "방문 예정"], ["reserved", "예약 완료"], ["visited", "방문 완료"]];
  const SLOTS = [["", "미정"], ["breakfast", "아침"], ["brunch", "브런치"], ["lunch", "점심"], ["dinner", "저녁"], ["snack", "간식"]];
  const PREFS = [["must", "꼭 가고 싶어"], ["want", "가고 싶어"], ["meh", "보통"], ["pass", "패스"]];
  const PRIOR = [["", "없음"], ["high", "높음"], ["mid", "보통"], ["low", "낮음"]];
  const NEED = [["unknown", "미확인"], ["yes", "필요"], ["no", "필요 없음"]];
  const AVAIL = [["unknown", "미확인"], ["yes", "예약 가능"], ["no", "예약 불가"]];
  const RSTAT = [["", "없음"], ["planned", "예약 예정"], ["waiting", "대기"], ["done", "예약 완료"], ["canceled", "취소"]];
  const AGAIN = [["", "미정"], ["yes", "또 가고 싶어"], ["maybe", "글쎄"], ["no", "한 번이면 충분"]];
  const PAYER = [["", "미정"], ["groom", null], ["bride", null], ["both", "공동"]]; // 경비의 결제자 값(신랑 · 신부 · 공동)
  const CURS = ["KRW", "JPY", "EUR", "USD", "CHF", "GBP", "CNY", "TWD", "HKD", "THB", "VND", "SGD", "AUD"];
  const CUR_OF = { KR: "KRW", JP: "JPY", US: "USD", GB: "GBP", CH: "CHF", CN: "CNY", TW: "TWD", HK: "HKD", TH: "THB", VN: "VND", SG: "SGD", AU: "AUD" };
  const EURO = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MC MT NL PT SI SK SM VA".split(" ");
  const label = (arr, k) => (arr.find(([x]) => x === k) || ["", ""])[1];
  const catLabel = (k) => label(CATS, k) || "기타";
  const TABS = [["search", "장소 검색"], ["food", "가고 싶은 맛집"], ["cafe", "가고 싶은 카페"]];
  const KINDS = { food: ["라멘", "스시", "야키니쿠", "이자카야", "오코노미야키", "한식", "면 요리", "해산물", "브런치", "레스토랑"], cafe: ["커피", "디저트", "베이커리", "브런치", "말차", "젤라토"] };
  const isCafe = (k) => k === "cafe" || k === "dessert" || k === "bakery";
  const people = () => JJ.config.peopleFull || JJ.config.people;
  const payerLabel = (k) => (k === "groom" ? people()[0] : k === "bride" ? people()[1] : label(PAYER, k));

  // 예전 방문 상태(후보 · 검토 중 · 보류 · 확정)를 새 네 가지로 읽음. 저장된 값은 사용자가 바꿀 때만 바뀜
  function statusOf(x) {
    const k = x.status || "";
    if (STATUS.some(([s]) => s === k)) return k;
    if ((x.reserve || {}).status === "done") return "reserved";
    return k === "confirmed" ? "planned" : "none";
  }

  /* ---------- 빠른 검색 (나라 · 도시에 맞게) ---------- */
  const QUICK_BASE = ["라멘", "스시", "야키니쿠", "브런치", "카페", "디저트"];
  const QUICK_OF = {
    JP: ["라멘", "스시", "야키니쿠", "이자카야", "브런치", "카페", "디저트"], KR: ["한식", "고기구이", "해산물", "국수", "브런치", "카페", "디저트"],
    FR: ["비스트로", "프렌치", "크레페", "베이커리", "브런치", "카페", "디저트"], IT: ["파스타", "피자", "해산물", "젤라토", "브런치", "카페", "디저트"],
    CH: ["퐁뒤", "뢰스티", "스위스 요리", "브런치", "베이커리", "카페", "디저트"], ES: ["타파스", "파에야", "해산물", "추로스", "브런치", "카페", "디저트"],
    PT: ["해산물", "바칼라우", "나타", "브런치", "카페", "디저트"], DE: ["독일 요리", "학세", "맥주", "브런치", "카페", "디저트"], AT: ["슈니첼", "오스트리아 요리", "브런치", "카페", "디저트"],
    GB: ["피시 앤 칩스", "펍", "애프터눈 티", "브런치", "카페", "디저트"], US: ["스테이크", "버거", "피자", "해산물", "브런치", "카페", "디저트"], CZ: ["체코 요리", "맥주", "브런치", "카페", "디저트"],
    CN: ["훠궈", "딤섬", "베이징덕", "면 요리", "카페", "디저트"], TW: ["우육면", "딤섬", "훠궈", "버블티", "브런치", "카페", "디저트"], HK: ["딤섬", "완탕면", "차찬텡", "브런치", "카페", "디저트"],
    TH: ["팟타이", "쏨땀", "해산물", "브런치", "카페", "디저트"], VN: ["쌀국수", "반미", "분짜", "해산물", "카페", "디저트"], SG: ["칠리 크랩", "치킨라이스", "호커센터", "브런치", "카페", "디저트"],
    AU: ["스테이크", "해산물", "브런치", "카페", "디저트"], GR: ["그리스 요리", "해산물", "기로스", "브런치", "카페", "디저트"], NL: ["팬케이크", "더치 요리", "브런치", "카페", "디저트"],
  };
  const QUICK_CITY = { 오사카: ["오코노미야키", "타코야키"], 교토: ["말차", "가이세키"], 후쿠오카: ["모츠나베"], 삿포로: ["수프카레", "징기스칸"], 나고야: ["장어덮밥"], 히로시마: ["오코노미야키"], 오키나와: ["오키나와 소바"], 도쿄: ["몬자야키"], 나폴리: ["나폴리 피자"], 피렌체: ["티본스테이크"], 베네치아: ["치케티"] };
  function quick() {
    const c = searchCity(), ccs = [...new Set(cities().map((x) => x.country).filter(Boolean))];
    const base = (c && QUICK_OF[c.country]) || (c && c.country ? ["레스토랑", "현지 음식", "해산물", "브런치", "카페", "디저트"] : (ccs.length === 1 && QUICK_OF[ccs[0]]) || QUICK_BASE);
    const extra = (c && (Object.entries(QUICK_CITY).find(([k]) => c.name.includes(k)) || [])[1]) || [];
    return [...new Set([...base.slice(0, 4), ...extra, ...base.slice(4)])].slice(0, 9);
  }
  // 매장명의 현지어 확인에 쓰는 언어
  const LANG = { JP: "ja", CN: "zh-CN", TW: "zh-TW", HK: "zh-HK", FR: "fr", DE: "de", AT: "de", IT: "it", ES: "es", PT: "pt", TH: "th", VN: "vi", NL: "nl", CZ: "cs", GR: "el", TR: "tr", GB: "en", US: "en", AU: "en", SG: "en" };

  /* ---------- 금액 ---------- */
  const fmt = (n, cur) => {
    if (n == null || n === "" || !isFinite(n)) return "";
    if (!cur || cur === "KRW") return `${Math.round(n).toLocaleString("ko-KR")}원`;
    try { return new Intl.NumberFormat("ko-KR", { style: "currency", currency: cur, currencyDisplay: "narrowSymbol" }).format(n); } catch (e) { return `${n} ${cur}`; }
  };
  const menuTotal = (f) => (f.menus || []).filter((m) => m.want && m.price != null && m.price !== "").reduce((s, m) => s + Number(m.price) * (Number(m.qty) || 1), 0);
  const menuMissing = (f) => (f.menus || []).filter((m) => m.want && (m.price == null || m.price === "")).length;

  /* ---------- 상태 (여행마다, 이 기기) ---------- */
  let ctx = null; // honeymoon.js 가 넘겨 줌 { trip, cities(), places(), schedule(), budget(), days(), cityOn(날짜), link(sec, extra) }
  const S = {};
  const UI_KEY = "jj.food.ui.";
  const SORTS = [["recent", "최근 추가순"], ["rating", "별점 높은 순"], ["count", "리뷰 많은 순"], ["name", "매장명순"]];
  function st() {
    if (S[ctx.trip]) return S[ctx.trip];
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(UI_KEY + ctx.trip) || "{}"); } catch (e) {}
    S[ctx.trip] = {
      tab: TABS.some(([k]) => k === saved.tab) ? saved.tab : "search",
      city: saved.city || "all", view: ["list", "map", "gallery"].includes(saved.view) ? saved.view : "list", q: "",
      results: [], resCity: "", resState: "idle", resMsg: "", panel: false, linkFor: "", sel: null, sheet: null, edit: null,
      filters: { status: "", cuisine: "" }, sort: SORTS.some(([k]) => k === saved.sort) ? saved.sort : "recent",
      layers: { food: true, cafe: true, sight: true, stay: true }, openSecs: {}, full: false, lastItem: null, note: "",
    };
    return S[ctx.trip];
  }
  const keepUi = () => { const s = st(); try { localStorage.setItem(UI_KEY + ctx.trip, JSON.stringify({ tab: s.tab, city: s.city, view: s.view, sort: s.sort })); } catch (e) {} };

  /* ---------- 데이터 ---------- */
  const foods = () => T().items(ctx.trip, "food");
  const food = (id) => T().get(ctx.trip, "food", id);
  const cities = () => ctx.cities();
  const cityOf = (id) => cities().find((c) => c.id === id) || null;
  const curOf = (cityId) => { const c = cityOf(cityId); const cc = c && c.country; return !cc ? "" : CUR_OF[cc] || (EURO.includes(cc) ? "EUR" : ""); };
  function me() {
    const u = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    const [a, b] = JJ.config.people;
    if (u && u.name) { if (b && u.name.includes(b)) return 1; if (a && u.name.includes(a)) return 0; }
    try { const v = localStorage.getItem("jj.food.me"); return v === "0" ? 0 : v === "1" ? 1 : null; } catch (e) { return null; }
  }
  const votes = (fid) => { const vs = T().items(ctx.trip, "foodVotes").filter((v) => v.foodId === fid); return [0, 1].map((p) => vs.find((v) => v.person === p) || null); };
  function joint(fid) {
    const [a, b] = votes(fid).map((v) => v && v.pref);
    if (!a || !b) return ["none", "미검토"];
    const pos = (x) => x === "must" || x === "want";
    if (pos(a) && pos(b)) return ["both", "공동 방문 후보"];
    if (a === "pass" && b === "pass") return ["pass", "함께 패스"];
    if (a === b) return ["same", "둘 다 보통"];
    return ["talk", "상의 필요"];
  }
  const SCORE = { must: 3, want: 2, meh: 1, pass: 0 };
  const jointScore = (fid) => { const [a, b] = votes(fid).map((v) => v && v.pref); return a && b ? SCORE[a] + SCORE[b] : null; };
  const linkedSched = (fid) => ctx.schedule().filter((x) => x.foodId === fid).sort((a, b) => ((a.date || "") + (a.start || "") < (b.date || "") + (b.start || "") ? -1 : 1));
  const linkedBudget = (fid) => ctx.budget().find((x) => x.foodId === fid) || null;
  const norm = (s) => String(s || "").toLowerCase().replace(/[\s·・.,'"()-]/g, "");
  // 이미 저장한 곳인지: 같은 Place ID, 또는 같은 도시의 같은 이름(서로 다른 Place ID 면 다른 지점)
  function dupOf(x) {
    return foods().find((f) => (x.placeId && f.placeId === x.placeId) || (norm(f.name) && norm(f.name) === norm(x.name) && (f.cityId || "") === (x.cityId || "") && !(x.placeId && f.placeId))) || null;
  }
  const info = (x) => (x && x.placeId ? P.info(x.placeId) : null);
  const fresh = (x) => !x.geoAt || Date.now() - Date.parse(x.geoAt) < P.DAY30; // Google 에서 온 좌표는 30일까지만
  function posOf(x) {
    const g = info(x);
    if (g && g.lat != null) return [g.lat, g.lng];
    return x.lat != null && fresh(x) ? [x.lat, x.lng] : null;
  }
  const kindText = (x) => x.cuisine || (info(x) || {}).type || catLabel(x.category);
  // 지금 하위 메뉴에 속하는 곳인지 (장소 검색은 전부)
  const inTab = (x) => { const t = st().tab; return t === "search" || isCafe(x.category) === (t === "cafe"); };
  const live = () => st().tab === "search"; // 지도 · Google 조회를 쓰는 화면
  const searchCity = () => { const s = st(), cs = cities(); return cityOf(s.city) || (cs.length === 1 ? cs[0] : null); };

  // 필터 · 정렬 (별점이 없는 곳은 임의로 채우지 않고 맨 뒤로)
  function visible() {
    const s = st(), f = s.filters;
    let xs = foods().filter((x) => inTab(x) && (s.city === "all" || x.cityId === s.city));
    if (f.status) xs = xs.filter((x) => statusOf(x) === f.status);
    if (f.cuisine) xs = xs.filter((x) => kindText(x) === f.cuisine);
    const recent = (a, b) => (b.order || 0) - (a.order || 0);
    const num = (k) => (a, b) => { const x = (info(a) || {})[k], y = (info(b) || {})[k]; return x == null && y == null ? 0 : x == null ? 1 : y == null ? -1 : y - x; };
    const by = { rating: num("rating"), count: num("count"), name: (a, b) => String(a.name).localeCompare(String(b.name), "ko") }[live() ? s.sort : s.sort === "name" ? "name" : "recent"] || recent;
    return xs.slice().sort((a, b) => by(a, b) || recent(a, b));
  }

  /* ---------- 이미지 ---------- */
  const imgTag = (im, alt, cls) => {
    if (!im) return "";
    return im.driveId
      ? `<img class="photo__drive ${cls || ""}" data-drive-id="${esc(im.driveId)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="${cls || ""}" src="${esc(im.src || "")}" alt="${esc(alt)}" loading="lazy">`;
  };
  const gImg = (pid, alt) => { const ph = P.photoNow(pid); return ph ? `<img src="${esc(ph.src)}" alt="${esc(alt)}" referrerpolicy="strict-origin-when-cross-origin" data-fd-gimg="${esc(pid)}">` : ""; };
  // 대표 사진: 직접 올린 사진 → Google 사진(화면에 보일 때 불러옴) → 종류 이름
  const gCover = (pid, alt, cat, cls) => `<span class="${cls} fd-noimg fd-noimg--${isCafe(cat) ? "cafe" : "food"}" ${live() ? `data-fd-photo="${esc(pid)}"` : ""} data-alt="${esc(alt)}"><span>${esc(catLabel(cat))}</span>${gImg(pid, alt)}</span>`;
  const cover = (x, cls) => (x.image ? `<span class="${cls}">${imgTag(x.image, x.name)}</span>` : x.placeId ? gCover(x.placeId, x.name, x.category, cls) : `<span class="${cls} fd-noimg fd-noimg--${isCafe(x.category) ? "cafe" : "food"}"><span>${esc(catLabel(x.category))}</span></span>`);
  const shrink = (file, max) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.8)); }; im.onerror = no; im.src = r.result; }; r.onerror = no; r.readAsDataURL(file); });
  async function upload(file, max) {
    if (JJ.cloud.enabled) { const ph = await JJ.cloud.uploadPhoto(file); return { driveId: ph.thumb || ph.id, fullId: ph.id, source: "upload", title: file.name }; }
    return { src: await shrink(file, max), source: "upload", title: file.name }; // 미리보기: 이 브라우저에만
  }
  // 목록 · 지도 카드: 보여 줄 사진이 없으면 사진 칸을 두지 않음 (갤러리 · 상세는 종류 이름)
  const thumb = (x, cls) => (x.image || (x.placeId && P.photosOn() && (live() || P.photoNow(x.placeId))) ? cover(x, cls) : "");
  // ★ 4.7 (856) — 없으면 없다고 표시
  function rateInner(pid) {
    const g = P.info(pid);
    if (!g) return P.hasKey() ? `<small>별점 ${P.left("detail") > 0 ? "확인 중" : P.reached("detail") ? "조회 한도" : "확인 불가"}</small>` : `<small>별점 미연결</small>`;
    if (g.rating == null) return `<small>별점 없음</small>`;
    return `<i aria-hidden="true">★</i><b>${g.rating.toFixed(1)}</b>${g.count != null ? `<small>(${g.count.toLocaleString("ko-KR")})</small>` : ""}${g.closed ? `<em>${g.closed}</em>` : ""}`;
  }
  const rate = (pid) => (pid && (live() || P.info(pid)) ? `<span class="fd-rate" data-fd-rate="${esc(pid)}">${rateInner(pid)}</span>` : "");
  const GM = `<span class="fd-gm" translate="no">Google Maps</span>`; // 출처 표시 (번역 · 변경하지 않음)

  /* ---------- 지도 링크 (API 호출 없음) ---------- */
  const gmaps = (x) => {
    const g = info(x) || (x.placeId ? x : null);
    if (g && g.uri) return g.uri;
    const u = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.nameLocal || x.name, x.placeId ? "" : x.address, x.placeId ? "" : (cityOf(x.cityId) || {}).name].filter(Boolean).join(" "))}`;
    return x.placeId ? `${u}&query_place_id=${encodeURIComponent(x.placeId)}` : x.mapLink || u;
  };
  const directions = (x) => {
    const p = x.placeId ? null : posOf(x);
    const u = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p ? p.join(",") : [x.nameLocal || x.name, x.address].filter(Boolean).join(" "))}`;
    return x.placeId ? `${u}&destination_place_id=${encodeURIComponent(x.placeId)}` : u;
  };
  const cityKey = (c) => [c.en || c.name, c.country].filter(Boolean).join(", ");
  const km = (a, b) => { const R = 6371, r = (d) => (d * Math.PI) / 180; const dl = r(b[0] - a[0]), dn = r(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

  // 붙여넣은 링크에서 알 수 있는 것만 (외부 페이지는 열어 보지 않음 — 접근 제한 · 저작권 우회 금지)
  function parseLink(url) {
    const u = String(url || "").trim();
    const out = { url: u, kind: "링크" };
    let m;
    if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/.test(u)) {
      out.kind = "지도 링크";
      if ((m = u.match(/\/place\/([^/@?]+)/))) out.name = decodeURIComponent(m[1].replace(/\+/g, " "));
      if ((m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)) || (m = u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/))) { out.lat = Number(m[1]); out.lng = Number(m[2]); }
    } else if (/openstreetmap\.org/.test(u)) {
      out.kind = "지도 링크";
      if ((m = u.match(/mlat=(-?\d+\.\d+)&mlon=(-?\d+\.\d+)/)) || (m = u.match(/#map=\d+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/))) { out.lat = Number(m[1]); out.lng = Number(m[2]); }
    } else if (/instagram\.com/.test(u)) out.kind = "인스타그램";
    else if (/youtube\.com|youtu\.be/.test(u)) out.kind = "유튜브";
    else if (/blog\.|naver\.com|tistory|brunch\.co\.kr|medium\.com/.test(u)) out.kind = "블로그";
    else if (/tabelog|tablecheck|opentable|thefork|resy|hotpepper|gurunavi|catchtable/.test(u)) out.kind = "예약 · 정보 사이트";
    return out;
  }

  /* ---------- 화면 조각 ---------- */
  function topHtml() {
    const s = st(), all = foods().filter(inTab), n9 = s.tab === "cafe" ? "카페" : "맛집";
    const tab = (id, name, flag) => { const on = s.city === id; return `<button class="fd-city${on ? " is-active" : ""}" type="button" data-fd-city-tab="${esc(id)}" aria-pressed="${on}">${flag || ""}<span>${esc(name)}</span><b>${all.filter((x) => id === "all" || x.cityId === id).length}</b></button>`; };
    const unsupported = T().collSync && T().collSync("food") === "unsupported";
    return `
      <div class="fd-cities" role="group" aria-label="도시 선택">${tab("all", "전체")}${cities().map((c) => tab(c.id, c.name, c.country && JJ.geo ? JJ.geo.flag(c.country) : "")).join("")}</div>
      ${live() ? "" : `<button class="fd-btn fd-btn--navy fd-add" type="button" data-fd-manual>+ ${n9} 추가</button>`}
      ${unsupported ? `<p class="fd-note">서버 업데이트 전이라 맛집 자료는 이 기기에만 저장돼요. 업데이트되면 자동으로 드라이브에 올라가요.</p>` : ""}`;
  }
  function tabsHtml() {
    const s = st();
    return TABS.map(([k, l]) => `<button class="fd-tab${s.tab === k ? " is-active" : ""}" type="button" role="tab" aria-selected="${s.tab === k}" data-fd-tab="${k}">${l}</button>`).join("");
  }
  function findHtml() {
    const s = st(), c = searchCity();
    return `
      <form class="fd-search" data-fd-search role="search">
        <label class="visually-hidden" for="fd-q">매장명 · 음식 검색</label>
        <input class="fd-input" id="fd-q" name="q" type="search" value="${esc(s.typed != null ? s.typed : s.q)}" maxlength="80" placeholder="${c ? `${esc(c.name)}에서 매장명 · 음식 검색` : "도시를 고르고 매장명 · 음식 검색"}" autocomplete="off" enterkeyhint="search">
        <button class="fd-btn fd-btn--navy" type="submit">검색</button>
      </form>
      <div class="fd-kw" role="group" aria-label="음식 종류 빠른 검색">${quick().map((k) => `<button class="fd-chip${s.q === k ? " is-on" : ""}" type="button" data-fd-kw="${esc(k)}" aria-pressed="${s.q === k}">${esc(k)}</button>`).join("")}</div>`;
  }

  // API 사용량 (오른쪽 25%): 평소에는 맛집 검색만, 펼치면 항목별
  const pctOf = (n, max) => (max ? Math.min(100, (n / max) * 100) : 0);
  const lvl = (n, max) => { const p = pctOf(n, max); return p >= 100 ? " is-full" : p >= 90 ? " is-90" : p >= 80 ? " is-80" : ""; };
  const meter = (lab, n, max) => `<div class="fd-meter${lvl(n, max)}"><span class="fd-meter__lab">${lab}</span><span class="fd-meter__n"><b>${n.toLocaleString("ko-KR")}</b><small>/ ${max.toLocaleString("ko-KR")}</small></span><span class="fd-meter__bar" role="progressbar" aria-label="${lab} 사용량" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${n}"><i style="width:${pctOf(n, max)}%"></i></span></div>`;
  function usageHtml() {
    const s = st(), x = P.usage("search"), bad = P.usageError();
    const head = `<div class="fd-usage__head"><span class="fd-usage__t">API 사용량</span>${P.reached("search") === "month" ? '<em class="fd-usage__stop">사용 중단</em>' : ""}<button class="fd-usage__more" type="button" data-fd-usage aria-expanded="${!!s.usageOpen}" aria-label="세부 사용량"${x ? "" : " disabled"}></button></div>`;
    if (!x) return `${head}<p class="fd-usage__msg">${bad ? '확인하지 못해 요청을 멈췄어요. <button class="fd-link" type="button" data-fd-usage-retry>다시 확인</button>' : "확인 중…"}</p>`;
    const row = (k) => { const u = P.usage(k), off = k === "photo" && !P.photosOn(); return `<li class="fd-urow"><p class="fd-urow__t">${P.NAME[k]}${off ? "<small>꺼 둠</small>" : P.reached(k) === "month" ? '<em class="fd-usage__stop">사용 중단</em>' : ""}</p>${meter("오늘", u.day, u.dayLimit)}${meter("이번 달", u.month, u.monthLimit)}</li>`; };
    return `${head}${meter("오늘", x.day, x.dayLimit)}${meter("이번 달", x.month, x.monthLimit)}
      <div class="fd-usage__pop"${s.usageOpen ? "" : " hidden"}><ul role="list">${["load", "search", "detail", "photo", "geo"].map(row).join("")}</ul><p class="fd-usage__foot">두 사람의 요청을 합친 앱 자체 집계예요. Google Cloud 공식 집계와 다를 수 있어요. 월간 제한은 무료 한도의 95%입니다.</p></div>`;
  }

  // 맛집 · 카페로 나눠 저장 (Google 분류와 같은 쪽을 앞에)
  const saveBtns = (pid, r) => { const c = isCafe(r.category); return [c ? "cafe" : "food", c ? "food" : "cafe"].map((k, i) => `<button class="fd-btn fd-btn--sm${i ? "" : " fd-btn--butter"}" type="button" data-fd-save-res="${esc(pid)}" data-kind="${k}">+ ${k === "cafe" ? "카페" : "맛집"}</button>`).join(""); };
  // 검색 결과 (왼쪽 열 위에 겹쳐 뜸)
  function resultsHtml() {
    const s = st();
    if (!s.panel) return "";
    const c = cityOf(s.resCity), target = s.linkFor && food(s.linkFor);
    const head = `<div class="fd-pane__head"><h3>${target ? `「${esc(target.name)}」 연결할 매장` : `${c ? `${esc(c.name)} · ` : ""}${esc(s.q)}`}${s.resState === "done" && s.results.length ? ` <b>${s.results.length}</b>` : ""}</h3><button class="fd-btn fd-btn--sm" type="button" data-fd-panel-close>닫기</button></div>`;
    const msg = (t, warn) => `${head}<div class="fd-pane__body"><p class="fd-empty${warn ? " fd-empty--warn" : ""}">${esc(t)}</p></div>`;
    if (s.resState === "busy") return msg("Google Maps에서 찾는 중…");
    if (s.resState === "error") return msg(s.resMsg, true);
    if (!s.results.length) return msg("찾은 매장이 없어요. 다른 검색어로 찾거나 「가고 싶은 맛집 · 카페」에서 직접 등록해 주세요.");
    return `${head}<div class="fd-pane__body"><ul class="fd-res" role="list">${s.results.map((pid, i) => {
      const r = P.info(pid);
      if (!r) return "";
      const saved = dupOf({ ...r, cityId: s.resCity });
      const on = s.sel && s.sel.type === "res" && s.sel.id === pid;
      const act = target ? `<button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-link-res="${esc(pid)}">이 매장으로 연결</button>`
        : saved ? `<button class="fd-btn fd-btn--sm is-done" type="button" disabled>저장 완료</button>` : saveBtns(pid, r);
      return `<li class="fd-card${P.photosOn() ? "" : " fd-card--text"}${on ? " is-sel" : ""}" data-fd-res-row="${esc(pid)}">
        <button class="fd-card__img" type="button" data-fd-pick-res="${esc(pid)}" aria-label="${esc(r.name)} 지도에서 보기">${P.photosOn() ? gCover(pid, r.name, r.category, "fd-card__pic") : ""}<i class="fd-card__no">${i + 1}</i></button>
        <div class="fd-card__body">
          <button class="fd-card__name" type="button" data-fd-pick-res="${esc(pid)}">${esc(r.name)}</button>
          ${P.localHit(pid) ? `<p class="fd-card__sub">${esc(P.localHit(pid))}</p>` : ""}
          <p class="fd-card__line">${rate(pid)}<span>${esc(r.type || catLabel(r.category))}</span></p>
          ${r.intro ? `<p class="fd-card__intro">${esc(r.intro)}</p>` : ""}
          ${r.area ? `<p class="fd-card__sub">${esc(r.area)}</p>` : ""}
          <div class="fd-card__acts">${act}<a class="fd-btn fd-btn--sm" href="${esc(gmaps(r))}" target="_blank" rel="noopener">Google Maps에서 열기</a><span class="fd-by" data-fd-by="${esc(pid)}">${byHtml(pid)}</span></div>
        </div>
      </li>`;
    }).join("")}</ul><p class="fd-src">${GM}</p></div>`;
  }
  // 사진 저작자
  function byHtml(pid) {
    const ph = P.photoNow(pid);
    if (!ph || !ph.by.length) return "";
    return `사진 ${ph.by.map((a) => (a.uri ? `<a href="${esc(a.uri.replace(/^\/\//, "https://"))}" target="_blank" rel="noopener">${esc(a.name)}</a>` : esc(a.name))).join(", ")}`;
  }

  const vw = () => (!live() && st().view === "map" ? "list" : st().view); // 목록 화면에는 지도가 없음
  function headHtml() {
    const s = st(), f = s.filters;
    const views = [["list", "목록"], ...(live() ? [["map", "지도"]] : []), ["gallery", "갤러리"]], sorts = live() ? SORTS : SORTS.filter(([k]) => k === "recent" || k === "name");
    const kinds = [...new Set(foods().filter((x) => inTab(x) && (s.city === "all" || x.cityId === s.city)).map(kindText).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
    if (f.cuisine && !kinds.includes(f.cuisine)) kinds.push(f.cuisine);
    const opts = (xs, v) => xs.map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("");
    return `
      <div class="fd-head">
        <h3 class="fd-head__h">${live() ? "가고 싶은 곳" : TABS.find(([k]) => k === s.tab)[1]} <b>${visible().length}</b></h3>
        <div class="fd-views" role="tablist" aria-label="보기 방식">${views.map(([k, l]) => `<button class="fd-view${vw() === k ? " is-on" : ""}" type="button" role="tab" aria-selected="${vw() === k}" data-fd-view="${k}">${l}</button>`).join("")}</div>
      </div>
      <div class="fd-filters">
        <select class="fd-input fd-input--sm" data-fd-sort aria-label="정렬">${opts(sorts, s.sort)}</select>
        <select class="fd-input fd-input--sm" data-fd-filter="status" aria-label="방문 상태">${opts([["", "방문 상태 전체"], ...STATUS], f.status)}</select>
        <select class="fd-input fd-input--sm" data-fd-filter="cuisine" aria-label="음식 종류">${opts([["", "음식 종류 전체"], ...kinds.map((k) => [k, k])], f.cuisine)}</select>
      </div>
      ${s.note ? `<p class="fd-note">${esc(s.note)}</p>` : ""}`;
  }

  const stInner = (k) => `<span class="fd-st fd-st--${esc(k)}">${esc(label(STATUS, k))}</span>`;
  // 방문 예정 (일정에서 계산) — 여러 번이면 모두
  const wd = (iso) => "일월화수목금토"[new Date(iso + "T00:00:00Z").getUTCDay()];
  const visitsHtml = (x) => { const ys = linkedSched(x.id).filter((y) => y.date); return ys.length ? `<span class="fd-visits"><span class="visually-hidden">방문 예정</span>${ys.map((y) => `<a class="fd-visit-d" href="${esc(ctx.link("schedule", `&day=${y.date}`))}">${esc(`${md(y.date)}(${wd(y.date)}) ${y.start || "시간 미정"}`)}</a>`).join("")}</span>` : ""; };
  const jointChip = (x) => { const [k, l] = joint(x.id); return k === "none" ? "" : `<span class="fd-jt fd-jt--${k}">${l}</span>`; };
  const stBtn = (x) => `<button class="fd-stbtn" type="button" data-fd-stmenu="${esc(x.id)}" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(x.name)} 방문 상태">${stInner(statusOf(x))}</button>`;
  function savedHtml() {
    const s = st(), xs = visible();
    if (!foods().some(inTab)) return `<p class="fd-empty fd-empty--big">아직 저장한 ${s.tab === "cafe" ? "카페가" : s.tab === "food" ? "맛집이" : "곳이"} 없어요.</p>`;
    if (!xs.length) return `<p class="fd-empty fd-empty--big">${s.filters.status || s.filters.cuisine ? "조건에 맞는 곳이 없어요." : "이 도시에 저장한 곳이 없어요."}</p>`;
    const sel = (x) => (s.sel && s.sel.type === "food" && s.sel.id === x.id ? " is-sel" : "");
    const need = (x) => (x.placeId && live() ? ` data-fd-need="${esc(x.placeId)}"` : "");
    const anyG = xs.some((x) => info(x)) ? `<p class="fd-src">${GM}</p>` : "";
    const line = (x) => [kindText(x), s.city === "all" ? (cityOf(x.cityId) || {}).name || "도시 미정" : ""].filter(Boolean).join(" · ");
    const area = (x) => (info(x) || {}).area || x.address || "";
    if (vw() === "gallery") return `<ul class="fd-gal" role="list">${xs.map((x) => `
      <li class="fd-gal__item${sel(x)}" data-fd-item="${esc(x.id)}"${need(x)}><button class="fd-gal__btn" type="button" data-fd-open="${esc(x.id)}">
        ${cover(x, "fd-gal__img")}
        <span class="fd-gal__body"><b>${esc(x.name)}</b>${rate(x.placeId)}<span class="fd-gal__line">${esc(line(x))}</span>${stInner(statusOf(x))}</span>
      </button>${visitsHtml(x)}</li>`).join("")}</ul>${anyG}`;
    return `<ul class="fd-list" role="list">${xs.map((x) => `
      <li class="fd-item${sel(x)}" data-fd-item="${esc(x.id)}"${need(x)}>
        <button class="fd-item__open" type="button" data-fd-open="${esc(x.id)}">
          ${thumb(x, "fd-item__cover")}
          <span class="fd-item__body">
            <span class="fd-item__name">${esc(x.name)}</span>
            ${x.placeId ? rate(x.placeId) : live() ? `<span class="fd-rate"><small>별점 정보 없음</small></span>` : ""}
            <span class="fd-item__sub" data-fd-line="${esc(x.id)}">${esc([line(x), area(x)].filter(Boolean).join(" · "))}</span>
          </span>
        </button>
        ${visitsHtml(x)}<div class="fd-item__side">${stBtn(x)}<span class="fd-item__acts"><button class="fd-mini" type="button" data-fd-edit="${esc(x.id)}">수정</button><button class="fd-mini" type="button" data-fd-del="${esc(x.id)}">삭제</button></span></div>
      </li>`).join("")}</ul>${anyG}`;
  }
  const md = (iso) => { if (!iso) return ""; const [, m, d] = iso.split("-").map(Number); return `${m}. ${d}.`; };

  function layersHtml() {
    const s = st();
    return [["food", "맛집"], ["cafe", "카페"], ["sight", "관광지"], ["stay", "숙소"]].map(([k, l]) => `<label class="fd-layer"><input type="checkbox" data-fd-layer="${k}"${s.layers[k] ? " checked" : ""}><i class="fd-dot fd-dot--${k}" aria-hidden="true"></i>${l}</label>`).join("");
  }

  // 지도에서 고른 곳의 짧은 정보 (지도 왼쪽 아래)
  function peekHtml() {
    const s = st();
    if (!s.sel) return "";
    const x9 = `<button class="fd-peek__x" type="button" data-fd-peek-close aria-label="닫기"></button>`;
    if (s.sel.type === "res") {
      const r = P.info(s.sel.id);
      if (!r || !s.results.includes(s.sel.id)) return "";
      const saved = dupOf({ ...r, cityId: s.resCity });
      return `<div class="fd-peek__card${P.photosOn() ? "" : " fd-peek__card--text"}">${x9}${P.photosOn() ? gCover(r.placeId, r.name, r.category, "fd-peek__img") : ""}<div><p class="fd-peek__name">${esc(r.name)}</p>${rate(r.placeId)}<p class="fd-peek__sub">${esc(r.type)}</p>
        <div class="fd-peek__acts">${s.linkFor ? `<button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-link-res="${esc(r.placeId)}">이 매장으로 연결</button>` : saved ? `<button class="fd-btn fd-btn--sm" type="button" data-fd-open="${esc(saved.id)}">저장 완료 · 상세</button>` : saveBtns(r.placeId, r)}<a class="fd-btn fd-btn--sm" href="${esc(gmaps(r))}" target="_blank" rel="noopener">Google Maps에서 열기</a></div></div></div>`;
    }
    if (s.sel.type === "food") {
      const x = food(s.sel.id);
      if (!x) return "";
      return `<div class="fd-peek__card${thumb(x, "") ? "" : " fd-peek__card--text"}"${x.placeId ? ` data-fd-need="${esc(x.placeId)}"` : ""}>${x9}${thumb(x, "fd-peek__img")}<div><p class="fd-peek__name">${esc(x.name)}</p>${rate(x.placeId)}<p class="fd-peek__sub">${esc(kindText(x))} ${stInner(statusOf(x))}</p>
        <div class="fd-peek__acts"><button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-open="${esc(x.id)}">상세 보기</button><a class="fd-btn fd-btn--sm" href="${esc(gmaps(x))}" target="_blank" rel="noopener">Google Maps에서 열기</a><a class="fd-btn fd-btn--sm" href="${esc(directions(x))}" target="_blank" rel="noopener">길찾기</a></div></div></div>`;
    }
    const a = anchors().find((y) => y.key === s.sel.id);
    if (!a) return "";
    return `<div class="fd-peek__card fd-peek__card--text">${x9}<div><p class="fd-peek__sub">${a.kind === "stay" ? "숙소" : "관광지"}</p><p class="fd-peek__name">${esc(a.name)}</p><div class="fd-peek__acts"><a class="fd-btn fd-btn--sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.q)}" target="_blank" rel="noopener">Google Maps에서 열기</a></div></div></div>`;
  }

  // 관광지(여행장소) · 숙소(일정의 숙소 유형, 경비의 숙소) — 이름으로 위치만 찾음(30일 보관). 도시를 모르는 것은 섞이지 않게 「전체」에서만
  let oldGeo = null; // 예전에 찾아 둔 위치 (이 기기, 읽기만)
  function anchorPos(q, cc) {
    const h = P.geoHit(q, cc);
    if (h !== undefined) return h ? h.at : null;
    if (!oldGeo) { try { oldGeo = JSON.parse(localStorage.getItem("jj.food.geo") || "{}") || {}; } catch (e) { oldGeo = {}; } }
    const o = oldGeo[`${q}|${cc || ""}`];
    return o && o.length === 2 ? o : undefined;
  }
  function anchors() {
    const s = st(), cs = cities(), out = [], seen = new Set();
    const add = (key, kind, name, extra, cid) => {
      const c = cityOf(cid) || (cs.length === 1 ? cs[0] : null);
      if (!name || !c || (s.city !== "all" && c.id !== s.city)) return;
      const dk = kind + norm(name) + c.id;
      if (seen.has(dk)) return;
      seen.add(dk);
      const q = [name, extra, c.name].filter(Boolean).join(" ");
      out.push({ key, kind, name, q, cc: c.country, pos: anchorPos(q, c.country) });
    };
    const byName = (n) => (cs.find((c) => n && c.name === n) || {}).id;
    ctx.places().filter((p) => p.category === "관광지").forEach((p) => add("pl:" + p.id, "sight", p.name || p.title, p.address, p.cityId || byName(p.city)));
    ctx.schedule().filter((x) => x.type === "stay").forEach((x) => add("st:" + x.id, "stay", x.place || x.title, "", ctx.cityOn(x.date)));
    ctx.budget().filter((x) => x.category === "숙소" || x.catId === "cat:숙소").forEach((x) => {
      const sc = ctx.schedule().find((y) => y.budgetId === x.id);
      if (!/^(숙소|호텔|숙박)(비|료)?$/.test(String(x.title || "").trim())) add("bd:" + x.id, "stay", x.title, "", x.cityId || (sc && ctx.cityOn(sc.date)));
    });
    return out.slice(0, 60);
  }

  /* ---------- 상세 (왼쪽 열 위에 겹쳐 뜸) ---------- */
  function pickMe() {
    const who = me(), u = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    return u && who != null ? "" : `<label class="fd-me"><span>나는</span><select data-fd-me aria-label="나는 누구"><option value="">선택</option>${people().map((p, i) => `<option value="${i}"${who === i ? " selected" : ""}>${esc(p)}</option>`).join("")}</select></label>`;
  }
  const row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "");
  function sheetHtml() {
    const s = st();
    const x = s.sheet && food(s.sheet);
    if (!x) return "";
    const city = cityOf(x.cityId), g = info(x);
    const r = x.reserve || {}, v = x.visit || {};
    const who = me();
    const vs = votes(x.id);
    const [jk, jl] = joint(x.id);
    const total = menuTotal(x), miss = menuMissing(x);
    const sch = linkedSched(x.id), bud = linkedBudget(x.id);
    const links = String(x.links || "").split(/\s+/).filter((u) => /^https?:\/\//.test(u));
    const alts = (x.altIds || []).map(food).filter(Boolean);
    const altCands = foods().filter((y) => y.id !== x.id && (y.cityId || "") === (x.cityId || "") && !(x.altIds || []).includes(y.id));
    const pos = posOf(x);
    const near = pos ? anchors().filter((a) => a.pos).map((a) => ({ ...a, d: km(pos, a.pos) })).sort((a, b) => a.d - b.d).slice(0, 3) : [];
    const days = ctx.days();
    const defDate = (sch[0] && sch[0].date) || (days.find((d) => d.date && ctx.cityOn(d.date) === x.cityId) || days[0] || {}).date || "";
    const fx = (bud && bud.fxRate) || (ctx.budget().find((b) => b.currency === x.currency && b.fxRate) || {}).fxRate || "";
    const open = (k) => (s.openSecs[k] ? " open" : "");
    const names = [...new Set([x.placeId ? P.localHit(x.placeId) : "", x.nameLocal, x.nameEn].filter((n) => n && n !== x.name))];
    const price = [g && g.price, x.priceEach != null && x.priceEach !== "" ? `1인 예상 ${fmt(x.priceEach, x.currency)}` : ""].filter(Boolean).join(" · ");
    const hours = x.hours ? esc(x.hours) : g && g.hours.length ? g.hours.map(esc).join("<br>") : "";
    const site = g && /^https?:\/\//.test(g.site) ? g.site : "";
    const linkHtml = [...links.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(parseLink(u).kind)}</a>`), ...(site && !links.includes(site) ? [`<a href="${esc(site)}" target="_blank" rel="noopener">공식 사이트</a>`] : []), ...(x.mapLink ? [`<a href="${esc(x.mapLink)}" target="_blank" rel="noopener">저장한 지도 링크</a>`] : [])].join(" · ");
    return `
      <div class="fd-pane__head"><h3>매장 상세</h3><span class="fd-sheet__acts"><button class="fd-mini" type="button" data-fd-edit="${esc(x.id)}">수정</button><button class="fd-mini" type="button" data-fd-del="${esc(x.id)}">삭제</button><button class="fd-btn fd-btn--sm" type="button" data-fd-close>닫기</button></span></div>
      <div class="fd-pane__body" data-fd-scroll>
      <div class="fd-sheet__top">
        <div class="fd-sheet__cover">${cover(x, "fd-sheet__img")}<label class="fd-btn fd-btn--sm fd-sheet__up">${x.image ? "사진 바꾸기" : "사진 올리기"}<input type="file" accept="image/*" data-fd-upload="image" data-id="${esc(x.id)}" hidden></label></div>
        <div class="fd-sheet__id">
          <h3 class="fd-sheet__name">${esc(x.name)}</h3>
          ${names.length ? `<p class="fd-sheet__sub">${esc(names.join(" · "))}</p>` : ""}
          ${x.placeId ? rate(x.placeId) : `<span class="fd-rate"><small>별점 정보 없음</small></span>`}
          <p class="fd-sheet__meta">${esc([city ? city.name : "도시 미정", kindText(x)].filter(Boolean).join(" · "))}</p>
          <div>${stBtn(x)}</div>
          ${!x.image && x.placeId ? `<p class="fd-by" data-fd-by="${esc(x.placeId)}">${byHtml(x.placeId)}</p>` : ""}
        </div>
      </div>
      <div class="fd-sheet__links"><a class="fd-btn fd-btn--sm fd-btn--navy" href="${esc(gmaps(x))}" target="_blank" rel="noopener">Google Maps에서 열기</a><a class="fd-btn fd-btn--sm" href="${esc(directions(x))}" target="_blank" rel="noopener">길찾기</a><button class="fd-btn fd-btn--sm" type="button" data-fd-goto="sched">일정에 추가</button>${x.placeId ? "" : `<button class="fd-btn fd-btn--sm" type="button" data-fd-link="${esc(x.id)}">Google 매장 연결</button>`}</div>
      ${g && g.intro ? `<p class="fd-pre">${esc(g.intro)}</p>` : ""}
      <dl class="fd-dl">
        ${row("주소", esc(x.address || (g && g.address)))}
        ${row("영업시간", hours)}${row("휴무일", esc(x.closed))}${row("브레이크타임", esc(x.breakTime))}
        ${row("가격대", esc(price))}
        ${row("음식 종류", esc(kindText(x)))}
        ${row("추천 메뉴", esc(x.recMenu))}${row("추천 시간대", x.slot ? esc(label(SLOTS, x.slot)) : "")}${row("우선순위", x.priority ? esc(label(PRIOR, x.priority)) : "")}
        ${row("등록자", esc(x.by != null && x.by !== "" ? people()[x.by] : ""))}
        ${row("참고 링크", linkHtml)}
        ${row("개인 메모", x.memo ? `<span class="fd-pre">${esc(x.memo)}</span>` : "")}
        ${row("가까운 곳", near.map((a) => `${esc(a.name)} 약 ${a.d < 1 ? `${Math.round(a.d * 1000)}m` : `${a.d.toFixed(1)}km`}`).join(" · "))}
      </dl>
      ${g ? `<p class="fd-src">${GM}</p>` : ""}
      <details class="fd-sec" data-fd-sec="pref"${open("pref")}><summary class="fd-sec__h">두 사람의 선호도 <span class="fd-jt fd-jt--${jk}">${jl}</span></summary>
        ${[0, 1].map((p) => {
          const mine = who === p, vv = vs[p] || {};
          return `<div class="fd-vote${mine ? " is-me" : ""}">
            <p class="fd-vote__who">${esc(people()[p])}${mine ? " (나)" : ""}</p>
            <div class="fd-vote__opts" role="group" aria-label="${esc(people()[p])}의 선호도">${PREFS.map(([k, l]) => mine
              ? `<button class="fd-pref${vv.pref === k ? " is-on" : ""}" type="button" data-fd-pref="${k}" data-id="${esc(x.id)}" aria-pressed="${vv.pref === k}">${l}</button>`
              : `<span class="fd-pref is-ro${vv.pref === k ? " is-on" : ""}">${l}</span>`).join("")}</div>
            ${mine ? `<form class="fd-vote__memo" data-fd-votememo="${esc(x.id)}"><label class="visually-hidden" for="fd-vm">추천 이유 · 의견</label><input class="fd-input fd-input--sm" id="fd-vm" name="memo" maxlength="300" value="${esc(vv.memo || "")}" placeholder="추천 이유 · 의견"><button class="fd-btn fd-btn--sm" type="submit">남기기</button></form>`
              : vv.memo ? `<p class="fd-vote__said">${esc(vv.memo)}</p>` : ""}
          </div>`;
        }).join("")}
        ${pickMe()}
        <p class="fd-hint">공동 선호도는 참고용이에요. 방문 확정과 일정 등록은 직접 정해요.</p>
      </details>

      <details class="fd-sec" data-fd-sec="menu"${open("menu")}><summary class="fd-sec__h">먹고 싶은 메뉴</summary>
        ${(x.menus || []).length ? `<ul class="fd-menus" role="list">${x.menus.map((m) => `
          <li class="fd-menu${m.want ? " is-want" : ""}">
            <label class="fd-menu__check"><input type="checkbox" data-fd-menu-want="${esc(m.id)}" data-id="${esc(x.id)}"${m.want ? " checked" : ""}><span class="visually-hidden">주문 희망</span></label>
            <label class="fd-menu__img">${m.photo ? imgTag(m.photo, m.name) : `<span>사진</span>`}<input type="file" accept="image/*" data-fd-upload="menu" data-id="${esc(x.id)}" data-menu="${esc(m.id)}" hidden></label>
            <div class="fd-menu__body"><b>${esc(m.name)}</b>${m.local ? `<span>${esc(m.local)}</span>` : ""}${m.who !== "" && m.who != null ? `<span>${esc(m.who === "both" ? "둘 다" : people()[m.who] || "")}</span>` : ""}${m.memo ? `<span>${esc(m.memo)}</span>` : ""}</div>
            <div class="fd-menu__price">${m.price != null && m.price !== "" ? esc(fmt(m.price, x.currency)) : `<span class="fd-hint">가격 미입력</span>`}
              <span class="fd-qty"><button type="button" data-fd-qty="-1" data-menu="${esc(m.id)}" data-id="${esc(x.id)}" aria-label="수량 줄이기">−</button><b>${Number(m.qty) || 1}</b><button type="button" data-fd-qty="1" data-menu="${esc(m.id)}" data-id="${esc(x.id)}" aria-label="수량 늘리기">+</button></span>
              <button class="fd-link" type="button" data-fd-menu-del="${esc(m.id)}" data-id="${esc(x.id)}">삭제</button></div>
          </li>`).join("")}</ul>
          <p class="fd-total">주문 희망 예상 금액 <b>${total ? esc(fmt(total, x.currency)) : "—"}</b>${miss ? `<span class="fd-hint"> · 가격 미입력 ${miss}개 제외</span>` : ""}</p>` : `<p class="fd-empty">아직 메뉴가 없어요.</p>`}
        <form class="fd-menuform" data-fd-menuform="${esc(x.id)}">
          <input class="fd-input fd-input--sm" name="name" maxlength="60" placeholder="메뉴명" aria-label="메뉴명" required>
          <input class="fd-input fd-input--sm" name="local" maxlength="60" placeholder="현지어 메뉴명" aria-label="현지어 메뉴명">
          <input class="fd-input fd-input--sm" name="price" type="number" min="0" step="0.01" placeholder="가격${x.currency ? ` (${esc(x.currency)})` : ""}" aria-label="가격">
          <select class="fd-input fd-input--sm" name="who" aria-label="희망 사용자"><option value="">희망 사용자</option><option value="0">${esc(people()[0])}</option><option value="1">${esc(people()[1])}</option><option value="both">둘 다</option></select>
          <input class="fd-input fd-input--sm fd-menuform__wide" name="memo" maxlength="200" placeholder="메모" aria-label="메뉴 메모">
          <button class="fd-btn fd-btn--sm" type="submit">메뉴 추가</button>
        </form>
        <div class="fd-boards">${(x.menuBoards || []).map((b, i) => `<span class="fd-board">${imgTag(b, "메뉴판 사진")}<button class="fd-link" type="button" data-fd-board-del="${i}" data-id="${esc(x.id)}">삭제</button></span>`).join("")}
          <label class="fd-btn fd-btn--sm">메뉴판 사진 올리기<input type="file" accept="image/*" data-fd-upload="board" data-id="${esc(x.id)}" hidden></label></div>
      </details>

      <details class="fd-sec" data-fd-sec="reserve"${open("reserve")}><summary class="fd-sec__h">예약 · 방문 정보</summary>
        <dl class="fd-dl">
          ${row("예약 필요", esc(label(NEED, r.need || "unknown")))}${row("예약 가능", esc(label(AVAIL, r.avail || "unknown")))}
          ${row("예약 상태", esc(label(RSTAT, r.status)))}${row("예약 일시", esc([md(r.date), r.time].filter(Boolean).join(" ")))}
          ${row("예약번호", esc(r.number))}${row("예약 링크", r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">열기</a>` : "")}
          ${row("취소 조건", esc(r.cancel))}${row("웨이팅", esc(x.waiting || "미확인"))}${row("주의사항", esc(r.notes))}
        </dl>
        ${r.status === "done" && r.date && !sch.some((y) => y.date === r.date) ? `<button class="fd-btn fd-btn--sm" type="button" data-fd-res-sched="${esc(x.id)}">예약 일시로 일정 등록</button>` : ""}
        <button class="fd-link" type="button" data-fd-edit="${esc(x.id)}" data-part="reserve">예약 정보 수정</button>
      </details>

      <details class="fd-sec" data-fd-sec="sched"${open("sched")}><summary class="fd-sec__h">일정</summary>
        ${sch.length ? `<ul class="fd-links" role="list">${sch.map((y) => `<li><a href="${esc(ctx.link("schedule", `&day=${y.date}`))}">${esc(md(y.date))} ${esc(y.start || "시간 미정")} · ${esc(y.title)}</a>${alts.length ? `<select class="fd-input fd-input--sm" data-fd-swap="${esc(y.id)}" aria-label="대체 맛집으로 바꾸기"><option value="">대체 맛집으로 바꾸기</option>${alts.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("")}</select>` : ""}</li>`).join("")}</ul>` : `<p class="fd-empty">아직 일정에 없어요.${statusOf(x) === "planned" ? " 방문 예정 상태예요." : ""}</p>`}
        <form class="fd-menuform" data-fd-schedform="${esc(x.id)}">
          ${days.length ? `<select class="fd-input fd-input--sm" name="date" aria-label="방문 날짜">${days.map((d) => `<option value="${d.date}"${d.date === defDate ? " selected" : ""}>${esc(md(d.date))}${d.dayN ? ` · ${d.dayN}일째` : ""}</option>`).join("")}</select>` : `<input class="fd-input fd-input--sm" name="date" type="date" aria-label="방문 날짜" required>`}
          <input class="fd-input fd-input--sm" name="start" type="time" aria-label="방문 시간">
          <select class="fd-input fd-input--sm" name="type" aria-label="방문 유형"><option value="meal"${isCafe(x.category) ? "" : " selected"}>식사</option><option value="cafe"${isCafe(x.category) ? " selected" : ""}>카페</option></select>
          <input class="fd-input fd-input--sm" name="stayMin" type="number" min="0" step="10" placeholder="예상 체류(분)" aria-label="예상 체류 시간(분)">
          <input class="fd-input fd-input--sm fd-menuform__wide" name="memo" maxlength="300" placeholder="방문 메모" aria-label="방문 메모">
          <button class="fd-btn fd-btn--sm" type="submit">일정에 추가</button>
        </form>
      </details>

      <details class="fd-sec" data-fd-sec="budget"${open("budget")}><summary class="fd-sec__h">예산</summary>
        ${bud ? `<p class="fd-bud">경비 「${esc(bud.title)}」 · 예상 ${esc(fmt(bud.estimate, "KRW"))}${bud.foreignAmount != null ? ` (${esc(fmt(bud.foreignAmount, bud.currency))})` : ""}${bud.actual != null ? ` · 실제 ${esc(fmt(bud.actual, "KRW"))}` : ""} · ${bud.status === "paid" ? "결제 완료" : bud.status === "partial" ? "부분 결제" : "결제 예정"} <a class="fd-link" href="${esc(ctx.link("budget"))}">예산관리에서 보기</a></p>` : `<p class="fd-hint">저장만 한 곳은 여행 예산에 더하지 않아요. 아래에서 직접 반영해요.</p>`}
        <form class="fd-menuform" data-fd-budform="${esc(x.id)}">
          <select class="fd-input fd-input--sm" name="basis" aria-label="예상 금액 기준"><option value="menu"${total ? " selected" : ""}${total ? "" : " disabled"}>선택 메뉴 합계${total ? ` ${esc(fmt(total, x.currency))}` : ""}</option><option value="each"${!total ? " selected" : ""}${x.priceEach != null && x.priceEach !== "" ? "" : " disabled"}>1인 예상 × 인원${x.priceEach != null && x.priceEach !== "" ? ` (${esc(fmt(x.priceEach, x.currency))})` : ""}</option></select>
          <input class="fd-input fd-input--sm" name="people" type="number" min="1" step="1" value="${esc((bud && bud.people) || 2)}" aria-label="방문 인원">
          ${x.currency && x.currency !== "KRW" ? `<input class="fd-input fd-input--sm" name="fxRate" type="number" min="0" step="0.0001" value="${esc(fx)}" placeholder="환율 (1 ${esc(x.currency)} = ?원)" aria-label="환율" required>` : ""}
          <button class="fd-btn fd-btn--sm" type="submit">${bud ? "예상 금액 다시 반영" : "예산에 반영"}</button>
        </form>
      </details>

      <details class="fd-sec" data-fd-sec="alt"${open("alt")}><summary class="fd-sec__h">대체 맛집</summary>
        ${alts.length ? `<ul class="fd-links" role="list">${alts.map((a) => `<li><button class="fd-link" type="button" data-fd-open="${esc(a.id)}">${esc(a.name)}</button> <span class="fd-hint">${esc([catLabel(a.category), label(SLOTS, a.slot)].filter(Boolean).join(" · "))}</span> <button class="fd-link" type="button" data-fd-alt-del="${esc(a.id)}" data-id="${esc(x.id)}">빼기</button></li>`).join("")}</ul>` : `<p class="fd-empty">휴무 · 웨이팅에 대비해 같은 도시의 다른 곳을 골라 둘 수 있어요.</p>`}
        ${altCands.length ? `<select class="fd-input fd-input--sm" data-fd-alt-add="${esc(x.id)}" aria-label="대체 맛집 추가"><option value="">대체 맛집 추가</option>${altCands.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}${a.slot && a.slot === x.slot ? " · 같은 시간대" : ""}</option>`).join("")}</select>` : ""}
      </details>

      <details class="fd-sec" data-fd-sec="visit"${open("visit")}><summary class="fd-sec__h">방문 기록</summary>
        <form class="fd-visit" data-fd-visitform="${esc(x.id)}">
          <label class="switch"><input type="checkbox" name="done" role="switch"${v.done || statusOf(x) === "visited" ? " checked" : ""}><span class="switch__track" aria-hidden="true"></span><span>방문 완료</span></label>
          <input class="fd-input fd-input--sm" name="ordered" maxlength="300" value="${esc(v.ordered || "")}" placeholder="실제 주문 메뉴" aria-label="실제 주문 메뉴">
          <input class="fd-input fd-input--sm" name="spent" type="number" min="0" step="0.01" value="${esc(v.spent != null ? v.spent : "")}" placeholder="실제 지출${x.currency ? ` (${esc(x.currency)})` : ""}" aria-label="실제 지출">
          <select class="fd-input fd-input--sm" name="payer" aria-label="결제자">${PAYER.map(([k]) => `<option value="${k}"${(v.payer || "") === k ? " selected" : ""}>${k ? esc(payerLabel(k)) : "결제자"}</option>`).join("")}</select>
          <select class="fd-input fd-input--sm" name="again" aria-label="다시 가고 싶은지">${AGAIN.map(([k, l]) => `<option value="${k}"${(v.again || "") === k ? " selected" : ""}>${k ? l : "다시 가고 싶은지"}</option>`).join("")}</select>
          <textarea class="textarea textarea--sm fd-menuform__wide" name="review" maxlength="2000" placeholder="방문 후기" aria-label="방문 후기">${esc(v.review || "")}</textarea>
          <button class="fd-btn fd-btn--sm" type="submit">기록 저장</button>
        </form>
        ${bud && v.spent != null && v.spent !== "" ? `<p class="fd-hint">기록을 저장하면 연결된 경비의 실제 결제 금액도 함께 바뀌어요.</p>` : ""}
        <div class="fd-boards">${(v.photos || []).map((b, i) => `<span class="fd-board">${imgTag(b, "방문 사진")}<button class="fd-link" type="button" data-fd-vphoto-del="${i}" data-id="${esc(x.id)}">삭제</button></span>`).join("")}
          <label class="fd-btn fd-btn--sm">방문 사진 올리기<input type="file" accept="image/*" data-fd-upload="visit" data-id="${esc(x.id)}" hidden></label>
          ${v.done ? `<a class="fd-btn fd-btn--sm" href="#/record">추억으로 기록하기</a>` : ""}</div>
      </details>
      </div>`;
  }

  // 등록 · 수정 양식 (매장명 · 도시만 필수). 새로 등록할 때는 기본 칸만, 고칠 때는 나머지를 접어 둠
  function editHtml(ed) {
    const x = ed.item || {};
    const r = x.reserve || {};
    const cs = cities(), n9 = isCafe(x.category) ? "카페" : "맛집";
    const sel = (n, lab, opts, val) => `<label class="fd-f"><span>${lab}</span><select class="fd-input fd-input--sm" name="${n}">${opts.map(([k, l]) => `<option value="${esc(k)}"${String(val == null ? "" : val) === String(k) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    const inp = (n, lab, val, type, extra) => `<label class="fd-f"><span>${lab}</span><input class="fd-input fd-input--sm" name="${n}" type="${type || "text"}" value="${esc(val == null ? "" : val)}" ${extra || ""} autocomplete="off"></label>`;
    const area = (n, lab, val) => `<label class="fd-f fd-f--wide"><span>${lab}</span><textarea class="textarea textarea--sm" name="${n}" maxlength="3000">${esc(val || "")}</textarea></label>`;
    const open = (k) => (ed.part === k ? " open" : "");
    const kinds = [...new Set([...foods().filter((y) => isCafe(y.category) === isCafe(x.category)).map((y) => y.cuisine).filter(Boolean), ...KINDS[isCafe(x.category) ? "cafe" : "food"]])];
    const pic = ed.preview ? `<img src="${esc(ed.preview)}" alt="고른 사진">` : x.image ? imgTag(x.image, x.name || "사진") : "";
    const cityOpts = [...(cs.length && cs.some((c) => c.id === x.cityId) ? [] : [["", cs.length ? "도시 선택" : "도시 없음"]]), ...cs.map((c) => [c.id, c.name])];
    return `
      <form class="fd-edit" data-fd-editform novalidate>
        <div class="fd-dlg__head"><h3>${n9} ${x.id ? "수정" : "추가"}</h3><button class="fd-btn fd-btn--sm" type="button" data-fd-edit-cancel>취소</button></div>
        ${x.placeId ? `<p class="fd-hint">별점 · 소개 · 주소 · 영업시간은 Google Maps에서 가져와 보여 줘요. 주소 · 영업시간을 적으면 적은 내용이 먼저 보여요.</p>` : ""}
        <div class="fd-edit__grid">
          ${inp("name", "매장명 *", x.name, "text", 'maxlength="80" required')}
          ${sel("cityId", "도시 *", cityOpts, x.cityId)}
          ${inp("cuisine", isCafe(x.category) ? "매장 종류" : "음식 종류", x.cuisine, "text", 'maxlength="40" list="fd-kinds"')}<datalist id="fd-kinds">${kinds.map((k) => `<option value="${esc(k)}"></option>`).join("")}</datalist>
          ${inp("address", "주소", x.address, "text", 'maxlength="200"')}
          <div class="fd-f fd-f--wide"><span>사진</span><label class="fd-drop${pic ? " has-pic" : ""}" data-fd-drop>${pic || ""}<span>${pic ? "사진 바꾸기" : "사진을 끌어 놓거나 눌러서 고르기"}</span><input type="file" accept="image/*" data-fd-pic hidden></label>${ed.preview || x.image ? `<button class="fd-link" type="button" data-fd-pic-del>사진 빼기</button>` : ""}</div>
          ${area("links", "참고 링크", x.links)}
          ${area("memo", "메모", x.memo)}
        </div>
        ${x.id ? `<details class="fd-more"${open("more")}><summary>추가 정보</summary><div class="fd-edit__grid">
          ${sel("category", "분류", CATS, x.category || "food")}${sel("status", "방문 상태", STATUS, statusOf(x))}
          ${inp("nameEn", "영문 매장명", x.nameEn)}${inp("nameLocal", "현지어 매장명", x.nameLocal)}
          ${x.placeId ? "" : `<div class="fd-f fd-f--wide fd-edit__loc"><span>위치</span><span class="fd-hint">${x.lat != null ? `좌표 ${Number(x.lat).toFixed(5)}, ${Number(x.lng).toFixed(5)}` : "위치 없음 · 지도에 표시되지 않아요"}</span><button class="fd-btn fd-btn--sm" type="button" data-fd-geo-addr>주소 · 이름으로 위치 찾기</button>${x.lat != null ? `<button class="fd-link" type="button" data-fd-geo-clear>위치 지우기</button>` : ""}</div>`}
          ${inp("priceEach", "1인 예상 비용", x.priceEach, "number", 'min="0" step="0.01"')}
          ${sel("currency", "현지 통화", [["", "선택"], ...CURS.map((c) => [c, c])], x.currency || curOf(x.cityId))}
          ${inp("recMenu", "추천 메뉴", x.recMenu)}${sel("slot", "추천 방문 시간대", SLOTS, x.slot)}
          ${sel("priority", "방문 우선순위", PRIOR, x.priority)}${inp("mapLink", "지도 링크", x.mapLink, "url")}
        </div></details>
        <details class="fd-more"${open("hours")}><summary>영업 정보</summary><div class="fd-edit__grid">
          ${inp("hours", "영업시간", x.hours)}${inp("closed", "휴무일", x.closed)}${inp("breakTime", "브레이크타임", x.breakTime)}${inp("waiting", "웨이팅 정보", x.waiting, "text", 'placeholder="확인 전이면 비워 두세요"')}
        </div></details>
        <details class="fd-more"${open("reserve")}><summary>예약 정보</summary><div class="fd-edit__grid">
          ${sel("r_need", "예약 필요 여부", NEED, r.need || "unknown")}${sel("r_avail", "예약 가능 여부", AVAIL, r.avail || "unknown")}
          ${sel("r_status", "예약 상태", RSTAT, r.status)}${inp("r_date", "예약 날짜", r.date, "date")}${inp("r_time", "예약 시간", r.time, "time")}
          ${inp("r_number", "예약번호", r.number)}${inp("r_link", "예약 링크", r.link, "url")}${inp("r_cancel", "취소 조건", r.cancel)}
          ${area("r_notes", "방문 시 주의사항", r.notes)}
        </div></details>` : ""}
        <p class="field__error" data-fd-error role="alert"></p>
        <div class="fd-edit__foot"><button class="fd-btn" type="button" data-fd-edit-cancel>취소</button><button class="fd-btn fd-btn--navy" type="submit">저장</button></div>
      </form>`;
  }

  /* ---------- mount ---------- */
  function mount(root, c) {
    ctx = c;
    const s = st();
    let alive = true, map = null, pins = [], pinJob = 0, token = 0;
    const limited = new Set(); // 한도 때문에 조회하지 못한 매장 (한도가 풀리면 다시)
    const tried = new Set(); // 이번에 조회에 실패한 매장 (다시 열 때까지 되풀이하지 않음)
    const part = (n) => root.querySelector(`[data-fd-part="${n}"]`);
    const panes = { sheet: sheetHtml, results: resultsHtml };
    const paint = (...names) => {
      names.forEach((n) => {
        const el = part(n);
        if (!el) return;
        if (panes[n]) {
          const h = panes[n]();
          const sc = el.querySelector("[data-fd-scroll], .fd-pane__body"), top = sc && el.dataset.for === String(n === "sheet" ? s.sheet : s.q) ? sc.scrollTop : 0;
          JJ.motion.swap(el.parentElement, () => { el.hidden = !h; el.innerHTML = h; root.querySelector("[data-fd]").dataset.sheet = s.sheet ? "1" : ""; });
          el.dataset.for = String(n === "sheet" ? s.sheet : s.q);
          const sc2 = el.querySelector("[data-fd-scroll], .fd-pane__body");
          if (sc2) sc2.scrollTop = top;
        } else if (n === "edit") {
          const h = s.edit ? editHtml(s.edit) : "";
          if (h) { el.innerHTML = h; if (!el.open) el.showModal(); } else if (el.open) el.close();
        } else JJ.motion.swap(el, () => { el.innerHTML = { tabs: tabsHtml, top: topHtml, find: findHtml, usage: usageHtml, head: headHtml, saved: savedHtml, peek: peekHtml, layers: layersHtml }[n](); });
        JJ.cloud.hydrate(el);
      });
      const fd0 = root.querySelector("[data-fd]");
      fd0.dataset.view = vw(); fd0.dataset.tab = s.tab; fd0.dataset.sheet = s.sheet ? "1" : "";
      applyLimits();
      watch();
    };
    const all = () => { paint("tabs", "top", "find", "usage", "head", "saved", "results", "peek", "sheet"); drawPins(); };

    /* Google 정보: 화면에 보이는 매장만 조회 */
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const d = e.target.dataset;
      if (d.fdNeed) load(d.fdNeed);
      if (d.fdPhoto) showPhoto(d.fdPhoto);
    }), { rootMargin: "40px" });
    function watch() {
      if (!P.hasKey() || !live()) return;
      root.querySelectorAll("[data-fd-need], [data-fd-photo]").forEach((el) => {
        const d = el.dataset;
        if ((d.fdNeed && !P.info(d.fdNeed) && !tried.has(d.fdNeed) && !limited.has(d.fdNeed)) || (d.fdPhoto && P.photosOn() && P.info(d.fdPhoto) && !P.photoNow(d.fdPhoto))) io.observe(el);
      });
    }
    async function load(pid, full) {
      try {
        await P.detail(pid, full);
        if (!alive) return;
        patch(pid);
      } catch (e) {
        (e.code === "limit" ? limited : tried).add(pid);
        if (alive && (e.code === "limit" || e.code === "denied") && s.note !== e.message) { s.note = e.message; s.noteLimit = e.code === "limit"; paint("head"); }
        if (alive) patch(pid);
      }
    }
    let sortTimer = 0;
    function patch(pid) {
      const id = CSS.escape(pid), g = P.info(pid);
      root.querySelectorAll(`[data-fd-rate="${id}"]`).forEach((el) => { el.innerHTML = g || !tried.has(pid) ? rateInner(pid) : "<small>별점을 불러오지 못했어요</small>"; });
      if (!g) return;
      const xs = foods().filter((x) => x.placeId === pid);
      xs.forEach((x) => {
        // 좌표는 30일까지만 보관 → 없거나 오래됐으면 새로 받은 값으로 (그 밖의 Google 정보는 저장하지 않음)
        if (g.lat != null && (x.lat == null || !fresh(x))) { T().put(ctx.trip, "food", { ...x, lat: g.lat, lng: g.lng, geoAt: new Date().toISOString() }); }
      });
      clearTimeout(sortTimer);
      sortTimer = setTimeout(() => { if (!alive) return; if (typing(part("head"))) paint("saved"); else paint("head", "saved"); drawPins(); }, 250);
      if (s.sheet && xs.some((x) => x.id === s.sheet)) { const sh = part("sheet"); if (!typing(sh)) paint("sheet"); }
      watch();
    }
    async function showPhoto(pid) {
      const ph = await P.photo(pid);
      if (!ph || !alive) return;
      root.querySelectorAll(`[data-fd-photo="${CSS.escape(pid)}"]`).forEach((el) => {
        if (el.querySelector("img")) return;
        el.insertAdjacentHTML("beforeend", gImg(pid, el.dataset.alt || ""));
      });
      root.querySelectorAll(`[data-fd-by="${CSS.escape(pid)}"]`).forEach((el) => { el.innerHTML = byHtml(pid); });
    }
    const onImgError = (e) => { const t = e.target; if (t.dataset && t.dataset.fdGimg) { const pid = t.dataset.fdGimg; P.photoFail(pid); root.querySelectorAll(`[data-fd-gimg="${CSS.escape(pid)}"]`).forEach((im) => im.remove()); root.querySelectorAll(`[data-fd-by="${CSS.escape(pid)}"]`).forEach((el) => { el.innerHTML = ""; }); } };
    // 별점 · 리뷰순은 보이는 곳 전체의 별점이 필요 (한 번에 최대 40곳)
    function loadForSort() {
      if (!live() || !["rating", "count"].includes(s.sort) || !P.hasKey()) return;
      visible().filter((x) => x.placeId && !info(x) && !tried.has(x.placeId) && !limited.has(x.placeId)).slice(0, 40).forEach((x) => load(x.placeId));
    }
    const typing = (box) => { const ae = document.activeElement; return !!(ae && box && box.contains(ae) && ae.matches("input:not([type=checkbox]), textarea, select")); };

    /* API 사용량: 한도에 닿은 기능의 버튼 잠그기 · 경고 팝업 · 자동 복구 */
    function applyLimits() {
      const off = (sel, k) => { const no = P.left(k) <= 0, why = P.reached(k) === "month" ? "이번 달 사용 한도에 도달했어요" : P.reached(k) === "day" ? "오늘 사용 한도에 도달했어요" : "API 사용량을 확인하지 못했어요"; root.querySelectorAll(sel).forEach((b) => { if (no) { b.disabled = true; b.title = why; b.dataset.fdLimited = ""; } else if ("fdLimited" in b.dataset) { b.disabled = false; b.removeAttribute("title"); delete b.dataset.fdLimited; } }); };
      off("[data-fd-search] [type=submit], [data-fd-kw], [data-fd-here], [data-fd-link]", "search");
      off("[data-fd-geo-addr]", "geo");
    }
    const asked = new Set();
    let warnOpen = null;
    async function checkWarn() {
      for (const k of ["search", "detail", "load", "geo", ...(P.photosOn() ? ["photo"] : [])]) {
        const period = P.reached(k), x = P.usage(k);
        if (!period) continue;
        const key = [k, period, new Date().toDateString()].join("|");
        if (asked.has(key)) continue;
        asked.add(key);
        let first = false;
        try { first = await P.warn(k, period); } catch (e) { asked.delete(key); continue; }
        if (!first) continue;
        while (warnOpen) await warnOpen;
        if (!alive) return;
        showWarn(k, period, x);
      }
    }
    function showWarn(k, period, x) {
      const n = (v) => v.toLocaleString("ko-KR");
      const body = period === "month"
        ? `<h2 id="fd-warn-t">이번 달 사용 한도에 도달했어요.</h2><p>추가 비용 발생을 방지하기 위해 해당 Google Maps API 기능을 중단합니다. 다음 월간 사용량 초기화 이후 다시 이용할 수 있어요.</p><ul role="list"><li>${P.NAME[k]}: ${n(x.month)} / ${n(x.monthLimit)}회</li></ul>`
        : `<h2 id="fd-warn-t">일일 사용 한도에 도달했어요.</h2><p>무료 운영을 위해 오늘의 추가 API 사용이 제한됩니다.</p><ul role="list"><li>${P.NAME[k]}</li><li>오늘 사용량: ${n(x.day)} / ${n(x.dayLimit)}회</li><li>이번 달 사용량: ${n(x.month)} / ${n(x.monthLimit)}회</li></ul><p>내일 오전 0시부터 다시 이용할 수 있어요.</p>`;
      const d = JJ.overlay.dialog("fd-warn", "fd-warn-t", `${body}<div><button class="fd-btn fd-btn--navy" type="button" data-close autofocus>확인</button></div>`);
      warnOpen = new Promise((ok) => d.addEventListener("close", () => { warnOpen = null; ok(); }, { once: true }));
    }
    const onUsage = () => {
      if (!alive) return;
      if (limited.size && P.left("detail") > 0) limited.clear();
      if (s.noteLimit && P.left("detail") > 0) { s.note = ""; s.noteLimit = false; paint("head"); }
      paint("usage");
      checkWarn();
    };
    // 한국 시간 자정 · 30분마다(월간 초기화 · 상대방 사용량) · 탭으로 돌아올 때 다시 확인
    let tick = 0, lastCheck = 0;
    function schedule() {
      clearTimeout(tick);
      const kst = new Date(Date.now() + 9 * 3600000), toMidnight = 86400000 - (kst.getTime() % 86400000);
      tick = setTimeout(async () => { await recheck(); if (alive) schedule(); }, Math.min(toMidnight + 1500, 1800000));
    }
    async function recheck() {
      lastCheck = Date.now();
      const off = P.left("load") <= 0;
      await P.refresh();
      if (!alive) return;
      if (live() && !map && off && P.left("load") > 0) openMap(); // 한도가 풀리면 지도도 다시
      loadForSort();
    }
    const onVisible = () => { if (!document.hidden && Date.now() - lastCheck > 60000) recheck(); };
    const onOutside = (e) => { if (s.usageOpen && !e.target.closest(".fd-usage")) { s.usageOpen = false; paint("usage"); } };

    const openSheet = (id) => {
      const x = food(id);
      if (!x) return;
      s.sheet = id;
      select({ type: "food", id }, true);
      paint("sheet", "saved");
      const b = part("sheet").querySelector("[data-fd-close]");
      if (b) b.focus({ preventScroll: true });
      if (x.placeId && P.hasKey()) (async () => {
        await load(x.placeId, true);
        const cc = (cityOf(x.cityId) || {}).country;
        if (alive && s.sheet === id && info(x) && /[가-힣]/.test(info(x).name) && !P.localHit(x.placeId) && (await P.localName(x.placeId, LANG[cc])) && alive && s.sheet === id && !typing(part("sheet"))) paint("sheet");
      })();
    };
    const closeSheet = () => { s.sheet = null; paint("sheet"); };
    const closePanel = () => { s.panel = false; s.results = []; s.resState = "idle"; s.linkFor = ""; token++; if (s.sel && s.sel.type === "res") s.sel = null; paint("results", "find", "peek"); drawPins(); };
    const startEdit = (ed) => { s.edit = ed; paint("edit"); const f = part("edit").querySelector("input[name=name]"); if (f && !ed.item.name) f.focus(); };
    const dropPreview = () => { if (s.edit && s.edit.preview) URL.revokeObjectURL(s.edit.preview); };
    const closeEdit = () => { dropPreview(); s.edit = null; paint("edit"); };
    const formMsg = (f, t) => { const e = f && f.querySelector("[data-fd-error]"); if (e) e.textContent = t; else JJ.toast(t); };

    // 일정에서 「맛집 정보」로 들어온 경우 (#trips---sec-food---item-…)
    const q = (ctx.params && ctx.params.query) || {};
    let arrive = "";
    if (q.item && q.item !== s.lastItem) { s.lastItem = q.item; const it = food(q.item); if (it) { arrive = it.id; s.panel = false; s.tab = isCafe(it.category) ? "cafe" : "food"; if (it.cityId && s.city !== "all" && s.city !== it.cityId) s.city = it.cityId; } }
    if (s.city !== "all" && !cityOf(s.city)) s.city = "all";
    s.edit = null;
    s.full = false;
    // Google 에서 온 지 30일이 지난 좌표는 지움 (다음에 매장을 볼 때 다시 받음)
    const old = foods().filter((x) => x.geoAt && x.lat != null && !fresh(x));
    if (old.length) T().bulk(ctx.trip, old.map((x) => ({ coll: "food", item: { ...x, lat: null, lng: null, geoAt: "" } })));
    all();
    if (arrive) openSheet(arrive);

    /* 지도 */
    const mapEl = root.querySelector("[data-fd-map]");
    const pin = (kind, on, no) => `<span class="fd-pin fd-pin--${kind}${on ? " is-sel" : ""}">${no ? `<b>${no}</b>` : ""}</span>`;

    function drawPins() { cancelAnimationFrame(pinJob); pinJob = requestAnimationFrame(drawNow); }
    function drawNow() {
      if (!map || !alive) return;
      pins.forEach((p) => p.remove());
      pins = [];
      const sel = s.sel || {};
      const add = (at, kind, title, on, fn, no) => { if (at) pins.push(map.marker({ at, html: pin(kind, on, no), size: [28, 34], title, z: on ? 1000 : kind === "res" ? 300 : kind === "food" || kind === "cafe" ? 200 : 100, onClick: fn })); };
      anchors().forEach((a) => { if (s.layers[a.kind]) add(a.pos, a.kind, a.name, sel.type === "anchor" && sel.id === a.key, () => select({ type: "anchor", id: a.key })); });
      visible().forEach((x) => { const k = isCafe(x.category) ? "cafe" : "food"; if (s.layers[k]) add(posOf(x), k, x.name, sel.type === "food" && sel.id === x.id, () => select({ type: "food", id: x.id })); });
      if (s.panel) s.results.forEach((pid, i) => { const r = P.info(pid); if (r && r.lat != null && !dupOf({ ...r, cityId: s.resCity })) add([r.lat, r.lng], "res", r.name, sel.type === "res" && sel.id === pid, () => select({ type: "res", id: pid }), i + 1); });
    }
    function select(sel, pan) {
      s.sel = sel;
      paint("peek");
      // 목록 쪽 강조 (다시 그리지 않고 클래스만)
      root.querySelectorAll(".fd-card.is-sel, .fd-item.is-sel, .fd-gal__item.is-sel").forEach((e) => e.classList.remove("is-sel"));
      const el = sel.type === "res" ? root.querySelector(`[data-fd-res-row="${CSS.escape(sel.id)}"]`) : sel.type === "food" ? root.querySelector(`[data-fd-item="${CSS.escape(sel.id)}"]`) : null;
      if (el) { el.classList.add("is-sel"); scrollIn(el); }
      drawPins();
      const r = sel.type === "res" ? P.info(sel.id) : null, x = sel.type === "food" ? food(sel.id) : null;
      const p = r && r.lat != null ? [r.lat, r.lng] : x ? posOf(x) : sel.type === "anchor" ? (anchors().find((a) => a.key === sel.id) || {}).pos : null;
      if (map && p && (pan || !map.has(p))) map.view(p, Math.max(map.zoom() || 0, pan ? 15 : 13), true);
    }
    // 목록 안에서만 스크롤 (화면 전체를 옮기지 않음)
    function scrollIn(el) {
      const box = el.closest(".fd-saved, .fd-pane__body");
      if (!box) return;
      const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (a.top < b.top) box.scrollTop -= b.top - a.top + 8; else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8;
    }
    async function cityBounds(c) {
      if (!c) return null;
      const v = await P.geocode(cityKey(c), c.country);
      if (!v || !v.bounds) return v;
      // 도쿄처럼 행정구역이 주변 현까지 넓게 오는 도시는 중심에서 약 25km 안으로 좁힘 (작은 도시는 그대로)
      const y = 25 / 111, x = y / Math.max(0.2, Math.cos((v.at[0] * Math.PI) / 180)), b = v.bounds;
      return { ...v, bounds: { s: Math.max(b.s, v.at[0] - y), w: Math.max(b.w, v.at[1] - x), n: Math.min(b.n, v.at[0] + y), e: Math.min(b.e, v.at[1] + x) } };
    }
    async function centerCity() {
      if (!map || !live()) return;
      const c = cityOf(s.city), cs = cities();
      const pts = visible().map(posOf).filter(Boolean);
      if (!c && pts.length) return map.fit(pts, { max: 15 });
      const t = ++token;
      try {
        const v = await cityBounds(c || cs[0]);
        if (!alive || t !== token || !map || !v) return;
        if (v.bounds) map.fitBounds(v.bounds); else map.view(v.at, 13);
      } catch (e) { if (pts.length) map.fit(pts, { max: 15 }); if (e.code !== "nokey" && s.note !== e.message) { s.note = e.message; paint("head"); } }
    }
    // 관광지 · 숙소 위치: 지금 고른 도시에서 아직 모르는 곳만, 켜 둔 종류만, 차례로
    let locating = false;
    async function locate() {
      if (!live() || locating || !P.hasKey()) return;
      locating = true;
      const todo = anchors().filter((a) => a.pos === undefined && s.layers[a.kind]).slice(0, 15).map((a) => [a.q, a.cc]);
      foods().filter((x) => x.geoQ && x.lat == null && !x.placeId && (s.city === "all" || x.cityId === s.city)).slice(0, 5).forEach((x) => todo.push([x.geoQ, (cityOf(x.cityId) || {}).country, x.id]));
      for (const [aq, cc, fid] of todo) {
        try {
          const v = await P.geocode(aq, cc);
          if (!alive) return;
          const x = fid && food(fid);
          if (x && v) T().put(ctx.trip, "food", { ...x, lat: v.at[0], lng: v.at[1], geoAt: new Date().toISOString() });
        } catch (e) { break; }
        drawPins();
      }
      locating = false;
    }
    function showMapError(msg) { if (mapEl) { const e = root.querySelector("[data-fd-maperr]"); if (e) { e.hidden = false; e.textContent = msg; } } }
    const onMapFail = (e) => { if (e.detail.provider === "google") showMapError(e.detail.error.message); };
    document.addEventListener("jj:maps-fail", onMapFail);
    let opening = false;
    async function openMap() {
      if (!live() || !mapEl || map || opening) return; // 목록 화면에서는 지도를 부르지 않음
      opening = true;
      try { map = await JJ.maps.create(mapEl, { provider: "google", center: [35.68, 139.76], zoom: 5 }); } catch (e) { if (alive && e.code !== "gone") showMapError(e.message || "지도를 불러오지 못했어요."); return; } finally { opening = false; }
      if (!alive) { map.destroy(); map = null; return; }
      const me0 = root.querySelector("[data-fd-maperr]");
      if (me0) me0.hidden = true;
      map.resize();
      map.onDrag(() => { const h = root.querySelector("[data-fd-here]"); if (h && searchCity() && s.q) h.hidden = false; }); // 사용자가 옮겼을 때만 (자동 검색하지 않음)
      drawPins();
      if (s.sel) select(s.sel, true); else centerCity();
      locate();
    }
    openMap();
    const fixMap = () => { if (map) setTimeout(() => map && map.resize(), 60); };

    /* 검색 — 버튼 · Enter · 빠른 검색을 눌렀을 때만 */
    async function search(opts) {
      const o = opts || {};
      const c2 = o.cityId ? cityOf(o.cityId) : searchCity();
      if (!c2) { JJ.toast(cities().length ? "먼저 위에서 도시를 골라 주세요." : "여행장소에서 도시를 먼저 등록해 주세요."); return; }
      const text = (s.q || "").trim();
      s.typed = null;
      if (!text) return JJ.toast("매장명이나 음식 종류를 적어 주세요.");
      const t = ++token;
      s.panel = true; s.sheet = null; s.resCity = c2.id; s.resState = "busy"; s.results = [];
      if (s.sel && s.sel.type === "res") s.sel = null;
      if (s.view === "gallery") { s.view = "list"; keepUi(); paint("head", "saved"); fixMap(); }
      paint("sheet", "results", "peek");
      const h = root.querySelector("[data-fd-here]");
      try {
        if (!P.hasKey()) throw new Error("Google Maps 키가 아직 등록되지 않아 검색할 수 없어요. 「가고 싶은 맛집 · 카페」에서 직접 등록해 주세요.");
        let b = o.here && map ? map.bounds() : null, v = null;
        if (!b) {
          try { v = await cityBounds(c2); } catch (e) {} // 도시 범위를 못 찾으면 도시 이름을 붙여 검색
          if (v && v.bounds) { const y = (v.bounds.n - v.bounds.s) * 0.1, x = (v.bounds.e - v.bounds.w) * 0.1; b = { s: v.bounds.s - y, w: v.bounds.w - x, n: v.bounds.n + y, e: v.bounds.e + x }; }
          if (!alive || t !== token) return;
        }
        const out = await P.search({ q: b ? text : `${text} ${cityKey(c2)}`, bounds: b, region: c2.country });
        if (!alive || t !== token) return;
        s.results = out.map((r) => r.placeId);
        s.resState = "done";
        if (h) h.hidden = true;
        const pts = out.filter((r) => r.lat != null).map((r) => [r.lat, r.lng]);
        if (map && pts.length && !o.here) map.fit(pts, { max: 16 });
      } catch (e) {
        if (!alive || t !== token) return;
        s.resState = "error"; s.resMsg = e.message || "검색하지 못했어요.";
      }
      paint("results");
      drawPins();
    }
    function saveRes(pid, kind) {
      const r = P.info(pid);
      if (!r) return;
      const cityId = s.resCity || s.city;
      const dup = dupOf({ ...r, cityId });
      if (dup) { JJ.toast("이미 저장한 곳이에요."); return paint("results"); }
      const who = me();
      const kw = r.category === "food" && quick().includes(s.q) && !["카페", "디저트", "브런치", "레스토랑", "현지 음식"].includes(s.q) ? s.q : "";
      T().put(ctx.trip, "food", { cityId, placeId: pid, name: r.name, category: kind === "cafe" ? (isCafe(r.category) ? r.category : "cafe") : kind === "food" ? (isCafe(r.category) ? "food" : r.category) : r.category, cuisine: kw, lat: r.lat, lng: r.lng, geoAt: r.lat != null ? new Date().toISOString() : "", currency: curOf(cityId), status: "none", by: who == null ? "" : who, menus: [], addedAt: new Date().toISOString() });
      JJ.toast(kind === "cafe" ? "가고 싶은 카페에 저장했어요." : "가고 싶은 맛집에 저장했어요.");
      paint("results", "peek");
    }
    function linkRes(pid) {
      const x = food(s.linkFor), r = P.info(pid);
      if (!x || !r) return;
      const dup = foods().find((f) => f.placeId === pid && f.id !== x.id);
      if (dup) return JJ.toast(`이미 「${dup.name}」에 연결된 매장이에요.`);
      upd(x.id, { placeId: pid, lat: r.lat, lng: r.lng, geoAt: new Date().toISOString() });
      closePanel();
      openSheet(x.id);
      JJ.toast("Google 매장과 연결했어요.");
    }
    const upd = (id, patch) => { const x = food(id); if (!x) return null; return T().put(ctx.trip, "food", { ...x, ...patch }); };
    const updMenu = (id, mid, fn) => { const x = food(id); if (!x) return; upd(id, { menus: (x.menus || []).map((m) => (m.id === mid ? fn({ ...m }) : m)).filter(Boolean) }); };
    const arm = (el, txt, back) => { if (el.classList.contains("is-armed")) return true; el.classList.add("is-armed"); el.textContent = txt; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = back; }, 4000); return false; };
    function setStatus(id, v) { upd(id, { status: v }); if (v === "planned" && !linkedSched(id).length) JJ.toast("방문 예정으로 바꿨어요. 날짜는 상세의 「일정에 추가」에서 정해요."); }
    function setTab(k) {
      if (s.tab === k) return;
      s.tab = k; s.sheet = null; s.panel = false; s.linkFor = ""; s.sel = null; s.filters = { status: "", cuisine: "" }; token++;
      keepUi();
      JJ.motion.swap(root.querySelector("[data-fd]"), () => { root.querySelector("[data-fd]").dataset.tab = k; all(); });
      if (live()) { if (map) { fixMap(); centerCity(); locate(); } else openMap(); loadForSort(); }
    }
    function setCity(id) { s.city = id; s.results = []; s.resState = "idle"; s.panel = false; s.linkFor = ""; s.sel = null; s.sheet = null; token++; const h = root.querySelector("[data-fd-here]"); if (h) h.hidden = true; keepUi(); all(); centerCity(); locate(); loadForSort(); }

    const onClick = (e) => {
      const el = e.target.closest("button, a[data-fd-x]");
      if (!el || !root.contains(el) || !el.closest("[data-fd]")) return;
      const d = el.dataset;
      if (d.fdTab) return setTab(d.fdTab);
      if ("fdPicDel" in d) { const f = el.closest("form"); dropPreview(); s.edit = { ...s.edit, file: null, preview: "", dirty: true, item: { ...s.edit.item, ...readEdit(f, true), image: null } }; return paint("edit"); }
      if (d.fdCityTab != null) return setCity(d.fdCityTab);
      if (d.fdKw) { s.q = d.fdKw; s.typed = null; s.linkFor = ""; paint("find"); return search(); }
      if ("fdUsage" in d) { s.usageOpen = !s.usageOpen; return paint("usage"); }
      if ("fdUsageRetry" in d) { el.disabled = true; return recheck(); }
      if ("fdHere" in d) return search({ here: true });
      if ("fdPanelClose" in d) return closePanel();
      if (d.fdPickRes) return select({ type: "res", id: d.fdPickRes }, true);
      if (d.fdSaveRes) return saveRes(d.fdSaveRes, d.kind);
      if (d.fdLinkRes) return linkRes(d.fdLinkRes);
      if (d.fdLink) { if (!live()) setTab("search"); const x = food(d.fdLink); if (!x) return; s.q = x.nameLocal || x.name; s.typed = null; s.linkFor = x.id; paint("find"); if (!cityOf(x.cityId) && !searchCity()) { s.linkFor = ""; return JJ.toast("도시를 먼저 정해 주세요. (수정)"); } return search({ cityId: x.cityId }); }
      if (d.fdGoto) { const b = part("sheet").querySelector(`[data-fd-sec="${d.fdGoto}"]`); if (b) { b.open = true; s.openSecs[d.fdGoto] = true; const box = part("sheet").querySelector("[data-fd-scroll]"); requestAnimationFrame(() => { box.scrollTop += b.getBoundingClientRect().top - box.getBoundingClientRect().top - 8; }); } return; }
      if (d.fdStmenu) { const x = food(d.fdStmenu); if (!x) return; const cur = statusOf(x); return JJ.overlay.menu(el, { items: STATUS.map(([k]) => ({ value: k, html: `${stInner(k)}<em></em>`, cls: "dd__item--st", on: k === cur })), onPick: (v) => setStatus(x.id, v) }); }
      if ("fdPeekClose" in d) { s.sel = null; paint("peek"); root.querySelectorAll(".is-sel").forEach((x) => x.classList.remove("is-sel")); return drawPins(); }
      if (d.fdView) { s.view = d.fdView; keepUi(); if (s.view !== "list") { s.sheet = null; s.panel = false; s.results = []; } paint("head", "saved", "sheet", "results"); drawPins(); return fixMap(); }
      if (d.fdOpen) return openSheet(d.fdOpen);
      if ("fdClose" in d) return closeSheet();
      if ("fdFull" in d) { s.full = !s.full; root.querySelector("[data-fd-mapwrap]").classList.toggle("is-full", s.full); el.textContent = s.full ? "지도 닫기" : "크게 보기"; document.documentElement.classList.toggle("fd-noscroll", s.full); if (map) map.wheel(s.full); return fixMap(); }
      if ("fdManual" in d) { const cid = s.city !== "all" ? s.city : cities().length === 1 ? cities()[0].id : ""; return startEdit({ item: { cityId: cid, currency: curOf(cid), category: s.tab === "cafe" ? "cafe" : "food", status: "none" } }); }
      if (d.fdEdit) { const x = food(d.fdEdit); if (x) startEdit({ item: x, part: d.part || "" }); return; }
      if ("fdEditCancel" in d) return closeEdit();
      if ("fdGeoAddr" in d) {
        const f = el.closest("form");
        const cc = cityOf(f.elements.cityId.value);
        const name = f.elements.nameLocal.value || f.elements.name.value, addr = f.elements.address.value;
        if (!`${name}${addr}`.trim()) return formMsg(f, "매장명이나 주소를 먼저 적어 주세요.");
        el.disabled = true;
        (async () => {
          let v = null, used = "";
          try { for (const qq of [...new Set([addr, [name, addr, cc && cc.name].filter(Boolean).join(" ")])].filter(Boolean)) { v = await P.geocode(qq, cc && cc.country); used = qq; if (v) break; } } catch (ex) { el.disabled = false; return formMsg(f, ex.message); }
          if (!alive || !s.edit) return;
          if (!v) { el.disabled = false; return formMsg(f, "위치를 찾지 못했어요. 지도 링크를 넣거나 나중에 다시 시도해 주세요."); }
          s.edit.item = { ...s.edit.item, ...readEdit(f, true), lat: v.at[0], lng: v.at[1], geoAt: new Date().toISOString(), geoQ: used };
          paint("edit");
        })();
        return;
      }
      if ("fdGeoClear" in d) { const f = el.closest("form"); s.edit.item = { ...s.edit.item, ...readEdit(f, true), lat: null, lng: null, geoAt: "", geoQ: "" }; return paint("edit"); }
      if (d.fdDel) {
        if (!arm(el, "한 번 더", "삭제")) { const n = linkedSched(d.fdDel).length + (linkedBudget(d.fdDel) ? 1 : 0); if (n) JJ.toast(`연결된 일정 · 경비 ${n}건은 지우지 않고 남겨 둬요.`); return; }
        const id = d.fdDel;
        T().items(ctx.trip, "foodVotes").filter((v) => v.foodId === id).forEach((v) => T().remove(ctx.trip, "foodVotes", v.id));
        foods().filter((y) => (y.altIds || []).includes(id)).forEach((y) => upd(y.id, { altIds: y.altIds.filter((a) => a !== id) }));
        const gone = food(id), ys = linkedSched(id);
        if (ys.length) T().bulk(ctx.trip, ys.map((y) => ({ coll: "schedule", item: { ...y, place: (gone && gone.name) || y.place || "", foodId: "" } })));
        T().remove(ctx.trip, "food", id);
        if (s.sheet === id) s.sheet = null;
        if (s.sel && s.sel.id === id) s.sel = null;
        all();
        return JJ.toast("삭제했어요. 연결된 일정 · 경비는 그대로예요.");
      }
      if (d.fdPref) {
        const who = me();
        if (who == null) return JJ.toast("먼저 「나는」에서 이름을 골라 주세요.");
        const vid = `${d.id}--p${who}`;
        const cur = T().get(ctx.trip, "foodVotes", vid) || { id: vid, foodId: d.id, person: who, memo: "" };
        T().put(ctx.trip, "foodVotes", { ...cur, pref: cur.pref === d.fdPref ? "" : d.fdPref });
        return;
      }
      if (d.fdQty) return updMenu(d.id, d.menu, (m) => ({ ...m, qty: Math.max(1, (Number(m.qty) || 1) + Number(d.fdQty)) }));
      if (d.fdMenuDel) { if (!arm(el, "한 번 더", "삭제")) return; return updMenu(d.id, d.fdMenuDel, () => null); }
      if (d.fdBoardDel != null) { if (!arm(el, "한 번 더", "삭제")) return; const x = food(d.id); return upd(d.id, { menuBoards: (x.menuBoards || []).filter((_, i) => i !== Number(d.fdBoardDel)) }); }
      if (d.fdVphotoDel != null) { if (!arm(el, "한 번 더", "삭제")) return; const x = food(d.id); const v = x.visit || {}; return upd(d.id, { visit: { ...v, photos: (v.photos || []).filter((_, i) => i !== Number(d.fdVphotoDel)) } }); }
      if (d.fdAltDel) { const x = food(d.id); return upd(d.id, { altIds: (x.altIds || []).filter((a) => a !== d.fdAltDel) }); }
      if (d.fdResSched) {
        const x = food(d.fdResSched), r = x.reserve || {};
        T().put(ctx.trip, "schedule", { date: r.date, start: r.time || "", title: x.name, type: isCafe(x.category) ? "cafe" : "meal", place: x.name, foodId: x.id, link: gmaps(x), memo: r.number ? `예약번호 ${r.number}` : "" });
        return JJ.toast("예약 일시로 일정에 넣었어요.");
      }
    };

    const onChange = (e) => {
      const t = e.target;
      if (!t.closest || !t.closest("[data-fd]")) return;
      const d = t.dataset;
      if ("fdMe" in d) { try { localStorage.setItem("jj.food.me", t.value); } catch (ex) {} paint("sheet"); return; }
      if (d.fdFilter) { s.filters[d.fdFilter] = t.value; paint("head", "saved"); return drawPins(); }
      if ("fdSort" in d) { s.sort = t.value; keepUi(); paint("saved"); return loadForSort(); }
      if (d.fdLayer) { s.layers[d.fdLayer] = t.checked; drawPins(); return locate(); }
      if (d.fdMenuWant) return updMenu(d.id, d.fdMenuWant, (m) => ({ ...m, want: t.checked }));
      if (d.fdAltAdd) { if (!t.value) return; const x = food(d.fdAltAdd); return upd(x.id, { altIds: [...(x.altIds || []), t.value] }); }
      if (d.fdSwap) {
        const alt = food(t.value), y = T().get(ctx.trip, "schedule", d.fdSwap);
        if (!alt || !y) return;
        T().put(ctx.trip, "schedule", { ...y, foodId: alt.id, title: alt.name, place: alt.name, link: gmaps(alt), type: isCafe(alt.category) ? "cafe" : "meal" }); // 날짜 · 시간은 그대로
        return JJ.toast(`${md(y.date)} 일정을 「${alt.name}」(으)로 바꿨어요. 날짜 · 시간은 그대로예요.`);
      }
      if ("fdPic" in d) { if (t.files && t.files[0]) setPic(t.files[0], t.closest("form")); return; }
      if (d.fdUpload && t.files && t.files[0]) {
        const file = t.files[0], id = d.id, kind = d.fdUpload;
        JJ.toast("사진을 올리는 중…");
        (async () => {
          try {
            const im = await upload(file, kind === "menu" ? 400 : 900);
            const x = food(id);
            if (!x) return;
            if (kind === "image") upd(id, { image: im });
            else if (kind === "menu") updMenu(id, d.menu, (m) => ({ ...m, photo: im }));
            else if (kind === "board") upd(id, { menuBoards: [...(x.menuBoards || []), im].slice(-12) });
            else if (kind === "visit") { const v = x.visit || {}; upd(id, { visit: { ...v, photos: [...(v.photos || []), im].slice(-20) } }); }
            JJ.toast("사진을 저장했어요.");
          } catch (ex) { JJ.toast("사진을 올리지 못했어요."); }
        })();
      }
    };

    // 등록 창의 사진: 고르면 미리 보여 주고, 저장할 때 올림
    function setPic(file, f) {
      if (!/^image\//.test(file.type)) return formMsg(f, "사진 파일만 넣을 수 있어요.");
      dropPreview();
      s.edit = { ...s.edit, file, preview: URL.createObjectURL(file), dirty: true, item: { ...s.edit.item, ...readEdit(f, true) } };
      paint("edit");
    }
    const zone = (e) => e.target.closest && e.target.closest("[data-fd-editform]");
    const onDragOver = (e) => { const f = zone(e); if (!f) return; e.preventDefault(); const z = f.querySelector("[data-fd-drop]"); if (z) z.classList.add("is-over"); };
    const onDragLeave = (e) => { const f = zone(e); if (f && !f.contains(e.relatedTarget)) f.querySelector("[data-fd-drop]").classList.remove("is-over"); };
    const onDrop = (e) => { const f = zone(e); if (!f) return; e.preventDefault(); const z = f.querySelector("[data-fd-drop]"); if (z) z.classList.remove("is-over"); const file = e.dataTransfer && [...e.dataTransfer.files].find((y) => /^image\//.test(y.type)); if (file) setPic(file, f); else formMsg(f, "사진 파일을 끌어 놓아 주세요."); };

    // 양식 읽기 (등록 · 수정)
    function readEdit(f, loose) {
      const el = (n) => f.elements[n], out = {};
      ["cityId", "name", "nameEn", "nameLocal", "category", "cuisine", "address", "currency", "recMenu", "slot", "priority", "status", "mapLink", "links", "memo", "hours", "closed", "breakTime", "waiting"].forEach((n) => { if (el(n)) out[n] = el(n).value.trim(); });
      if (el("priceEach")) out.priceEach = el("priceEach").value.trim() === "" ? null : Number(el("priceEach").value);
      const rs = {};
      ["need", "avail", "status", "date", "time", "number", "link", "cancel", "notes"].forEach((n) => { if (el("r_" + n)) rs[n] = el("r_" + n).value.trim(); });
      if (Object.keys(rs).length) out.reserve = rs;
      if (!loose) {
        if (!out.name) throw Object.assign(new Error("매장명을 적어 주세요."), { field: "name" });
        if (cities().length && !out.cityId) throw Object.assign(new Error("도시를 골라 주세요."), { field: "cityId" });
        if (out.priceEach != null && (!isFinite(out.priceEach) || out.priceEach < 0)) throw Object.assign(new Error("1인 예상 비용을 확인해 주세요."), { field: "priceEach" });
      }
      return out;
    }
    const onInput = (e) => { if (e.target.id === "fd-q") s.typed = e.target.value; if (e.target.closest && e.target.closest("[data-fd-editform]")) { s.edit.dirty = true; s.edit.warned = false; } };
    const onToggle = (e) => { const k = e.target.dataset && e.target.dataset.fdSec; if (k) s.openSecs[k] = e.target.open; };

    const onSubmit = (e) => {
      const f = e.target;
      if (!f.closest || !f.closest("[data-fd]")) return;
      e.preventDefault();
      const d = f.dataset;
      if ("fdSearch" in d) { s.q = f.elements.q.value.trim(); s.linkFor = ""; if (P.left("search") <= 0) return; root.querySelectorAll("[data-fd-kw]").forEach((b) => { b.classList.toggle("is-on", b.dataset.fdKw === s.q); b.setAttribute("aria-pressed", b.dataset.fdKw === s.q); }); return search(); }
      if ("fdEditform" in d) {
        const err = f.querySelector("[data-fd-error]");
        try {
          const base = s.edit.item || {};
          const cur = base.id ? food(base.id) || base : base;
          if (s.edit.busy) return;
          const next = { ...cur, ...readEdit(f), image: base.image || null, ...(cur.placeId ? {} : { lat: base.lat == null ? null : base.lat, lng: base.lng == null ? null : base.lng, geoAt: base.geoAt || "", geoQ: base.geoQ || "" }) };
          next.reserve = { ...(cur.reserve || {}), ...(next.reserve || {}) };
          const gl = !next.placeId && next.lat == null && String(next.links || "").split(/\s+/).map(parseLink).find((p) => p.lat != null); // 붙여 둔 지도 링크에 좌표가 있으면 (외부 조회 없음)
          if (gl) { next.lat = gl.lat; next.lng = gl.lng; next.geoAt = ""; next.mapLink = next.mapLink || gl.url; }
          if (!next.id) {
            const dup = dupOf(next);
            if (dup) { closeEdit(); if (!live()) setTab(isCafe(dup.category) ? "cafe" : "food"); JJ.toast("이미 저장한 곳이에요."); return openSheet(dup.id); }
            const who = me();
            next.by = who == null ? "" : who;
            next.menus = [];
            next.currency = next.currency || curOf(next.cityId);
            next.addedAt = new Date().toISOString();
          }
          if (s.edit.file) { // 사진을 먼저 올리고 이어서 저장
            const ed = s.edit, btn = f.querySelector("[type=submit]");
            ed.busy = true; btn.disabled = true; btn.textContent = "사진 올리는 중…";
            upload(ed.file, 900).then((im) => { if (!alive || s.edit !== ed) return; ed.file = null; ed.item = { ...ed.item, image: im }; ed.busy = false; btn.disabled = false; f.requestSubmit(); }, () => { if (!alive || s.edit !== ed) return; ed.busy = false; btn.disabled = false; btn.textContent = "저장"; formMsg(f, "사진을 올리지 못했어요. 다시 저장하거나 사진을 빼 주세요."); });
            return;
          }
          const old2 = base.id ? food(base.id) : null;
          const saved = T().put(ctx.trip, "food", next);
          // 매장 이름이 바뀌면 연결된 일정의 제목도 따라감 (날짜 · 시간은 건드리지 않음)
          if (old2 && old2.name !== saved.name) linkedSched(saved.id).filter((y) => y.title === old2.name).forEach((y) => T().put(ctx.trip, "schedule", { ...y, title: saved.name, place: saved.name }));
          const isNew = !base.id;
          closeEdit();
          JJ.toast("저장했어요.");
          paint("top", "head", "saved");
          return isNew ? undefined : openSheet(saved.id);
        } catch (ex) {
          if (err) err.textContent = ex.message;
          if (ex.field && f.elements[ex.field]) f.elements[ex.field].focus();
        }
        return;
      }
      if (d.fdVotememo) {
        const who = me();
        if (who == null) return JJ.toast("먼저 「나는」에서 이름을 골라 주세요.");
        const vid = `${d.fdVotememo}--p${who}`;
        const cur = T().get(ctx.trip, "foodVotes", vid) || { id: vid, foodId: d.fdVotememo, person: who, pref: "" };
        T().put(ctx.trip, "foodVotes", { ...cur, memo: f.elements.memo.value.trim() });
        return JJ.toast("의견을 남겼어요.");
      }
      if (d.fdMenuform) {
        const g = (n) => f.elements[n].value.trim();
        if (!g("name")) return JJ.toast("메뉴명을 적어 주세요.");
        const x = food(d.fdMenuform);
        const m = { id: T().newId("mn"), name: g("name"), local: g("local"), price: g("price") === "" ? null : Number(g("price")), want: true, qty: 1, who: g("who") === "" ? "" : g("who") === "both" ? "both" : Number(g("who")), memo: g("memo") };
        upd(x.id, { menus: [...(x.menus || []), m] });
        return JJ.toast("메뉴를 추가했어요.");
      }
      if (d.fdSchedform) {
        const x = food(d.fdSchedform);
        const g = (n) => f.elements[n].value.trim();
        if (!g("date")) return JJ.toast("방문 날짜를 골라 주세요.");
        const stay = g("stayMin") === "" ? null : Number(g("stayMin"));
        let end = "";
        if (/^\d{2}:\d{2}$/.test(g("start")) && stay) { const [h, mi] = g("start").split(":").map(Number); const t2 = h * 60 + mi + stay; end = `${String(Math.floor((t2 % 1440) / 60)).padStart(2, "0")}:${String(t2 % 60).padStart(2, "0")}`; }
        const total = menuTotal(x);
        const memo = [g("memo"), total ? `예상 주문 ${fmt(total, x.currency)}` : ""].filter(Boolean).join(" · ");
        T().put(ctx.trip, "schedule", { date: g("date"), start: g("start"), end, endNextDay: false, stayMin: stay, title: x.name, type: g("type"), place: x.name, foodId: x.id, link: gmaps(x), memo });
        return JJ.toast(`${md(g("date"))} 일정에 넣었어요. 방문 상태는 그대로예요.`);
      }
      if (d.fdBudform) {
        const x = food(d.fdBudform);
        const basis = f.elements.basis.value, ppl = Math.max(1, Number(f.elements.people.value) || 1);
        const amt = basis === "menu" ? menuTotal(x) : x.priceEach != null && x.priceEach !== "" ? Number(x.priceEach) * ppl : null;
        if (!amt) return JJ.toast("예상 금액이 없어요. 메뉴 가격이나 1인 예상 비용을 먼저 넣어 주세요.");
        const foreign = x.currency && x.currency !== "KRW";
        const fxr = foreign ? Number(f.elements.fxRate.value) : null;
        if (foreign && !(fxr > 0)) return JJ.toast("환율을 넣어 주세요. (1 " + x.currency + " = ?원)");
        const cur = linkedBudget(x.id);
        const detail = basis === "menu" ? `맛집탐방 · 선택 메뉴 합계 기준` : `맛집탐방 · 1인 예상 × ${ppl}명 기준`;
        T().put(ctx.trip, "budget", { ...(cur || { category: "식비", status: "planned", phase: "local", payer: "" }), title: x.name, estimate: Math.round(foreign ? amt * fxr : amt), currency: x.currency || "KRW", foreignAmount: foreign ? Math.round(amt * 100) / 100 : null, fxRate: fxr, people: ppl, detail, foodId: x.id });
        return JJ.toast(cur ? "예산의 예상 금액을 다시 반영했어요." : "예산관리 › 식비에 넣었어요.");
      }
      if (d.fdVisitform) {
        const x = food(d.fdVisitform);
        const g = (n) => f.elements[n].value.trim();
        const v = { ...(x.visit || {}), done: f.elements.done.checked, ordered: g("ordered"), spent: g("spent") === "" ? null : Number(g("spent")), payer: g("payer"), again: g("again"), review: g("review") };
        upd(x.id, { visit: v, status: v.done ? "visited" : x.status === "visited" ? "planned" : x.status || "none" });
        const bud = linkedBudget(x.id);
        if (bud && v.spent != null) {
          const foreign = x.currency && x.currency !== "KRW";
          T().put(ctx.trip, "budget", { ...bud, actual: Math.round(foreign && bud.fxRate ? v.spent * bud.fxRate : v.spent), status: "paid", payer: v.payer || bud.payer || "" });
        }
        return JJ.toast("방문 기록을 저장했어요.");
      }
    };
    const onKey = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented || s.edit || JJ.overlay.isOpen()) return;
      if (s.usageOpen) { s.usageOpen = false; return paint("usage"); }
      if (s.full) { const b = root.querySelector("[data-fd-full]"); if (b) b.click(); return; }
      if (s.sheet) closeSheet(); else if (s.panel) closePanel();
    };
    // 등록 · 수정 창: 적던 내용이 있으면 한 번 되묻고 닫음
    const dlg = part("edit");
    const onCancel = (e) => {
      if (s.edit && s.edit.dirty && !s.edit.warned) { e.preventDefault(); s.edit.warned = true; return formMsg(dlg.querySelector("form"), "저장하지 않은 내용이 있어요. 한 번 더 누르면 닫혀요."); }
    };
    const onDlgClose = () => { dropPreview(); s.edit = null; };
    if (dlg) { dlg.addEventListener("cancel", onCancel); dlg.addEventListener("close", onDlgClose); }
    // 데이터가 바뀌면 (내 저장 · 상대방 저장 · 동기화) 지도는 그대로 두고 목록 · 상세만 다시 그림
    const onData = () => {
      if (s.sheet && !food(s.sheet)) s.sheet = null;
      paint("tabs", "top", "head", "saved", "peek");
      if (!typing(part("sheet"))) paint("sheet"); // 상세에서 입력 중이면 그 부분은 다음에
      if (s.panel && s.resState === "done") paint("results");
      drawPins();
    };
    const onSync = () => paint("top");
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    root.addEventListener("input", onInput);
    root.addEventListener("submit", onSubmit);
    root.addEventListener("dragover", onDragOver);
    root.addEventListener("dragleave", onDragLeave);
    root.addEventListener("drop", onDrop);
    root.addEventListener("toggle", onToggle, true);
    root.addEventListener("error", onImgError, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("jj:travel", onData);
    document.addEventListener("jj:travel-sync", onSync);
    document.addEventListener("jj:gmaps-usage", onUsage);
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("pointerdown", onOutside);
    // 검색 · 사용량 줄을 여행계획 고정 메뉴 바로 아래에 (메뉴의 실제 높이를 따라감)
    const nav = document.querySelector(".hm-nav"), bar = root.querySelector(".fd-bar");
    const fitBar = () => { if (nav && bar) bar.style.setProperty("--fd-top", `${getComputedStyle(nav).position === "sticky" ? (parseFloat(getComputedStyle(nav).top) || 0) + nav.offsetHeight : 0}px`); };
    const barRo = nav && bar && new ResizeObserver(fitBar);
    if (barRo) barRo.observe(nav);
    fitBar();
    recheck();
    schedule();
    loadForSort();
    return () => {
      alive = false;
      io.disconnect();
      clearTimeout(sortTimer);
      clearTimeout(tick);
      if (barRo) barRo.disconnect();
      s.usageOpen = false;
      document.removeEventListener("jj:gmaps-usage", onUsage);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("pointerdown", onOutside);
      cancelAnimationFrame(pinJob);
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      root.removeEventListener("input", onInput);
      root.removeEventListener("submit", onSubmit);
      root.removeEventListener("dragover", onDragOver);
      root.removeEventListener("dragleave", onDragLeave);
      root.removeEventListener("drop", onDrop);
      root.removeEventListener("toggle", onToggle, true);
      root.removeEventListener("error", onImgError, true);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("jj:travel", onData);
      document.removeEventListener("jj:travel-sync", onSync);
      document.removeEventListener("jj:maps-fail", onMapFail);
      document.documentElement.classList.remove("fd-noscroll");
      s.full = false;
      s.edit = null;
      if (map) { map.destroy(); map = null; }
    };
  }

  /* ---------- render (honeymoon.js 의 본문 자리) ---------- */
  function render(c) {
    ctx = c;
    const s = st();
    if (!cities().length && !foods().length) {
      return `<div class="fd" data-fd data-view="list"><p class="fd-empty fd-empty--big">여행장소에서 여행할 도시를 먼저 등록해 주세요. 도시를 기준으로 맛집을 찾아요.</p><p><a class="fd-btn" href="${esc(ctx.link("places"))}">여행장소로 가기</a> <button class="fd-btn" type="button" data-fd-manual>매장 직접 등록</button></p><dialog class="fd-dlg" data-fd-part="edit" aria-label="맛집 등록"></dialog></div>`;
    }
    return `
      <div class="fd" data-fd data-view="${esc(vw())}" data-tab="${s.tab}">
        <div class="fd-tabs l3" role="tablist" aria-label="맛집탐방 메뉴" data-fd-part="tabs"></div>
        <div class="fd-top" data-fd-part="top"></div>
        <div class="fd-bar">
          <div class="fd-find" data-fd-part="find"></div>
          <aside class="fd-usage" data-fd-part="usage" aria-label="API 사용량"></aside>
        </div>
        <div class="fd-grid">
          <section class="fd-left" aria-label="가고 싶은 곳">
            <div class="fd-main__head" data-fd-part="head"></div>
            <div class="fd-saved" data-fd-part="saved"></div>
            <section class="fd-pane" data-fd-part="results" aria-label="검색 결과" hidden></section>
            <section class="fd-pane" data-fd-part="sheet" aria-label="매장 상세" hidden></section>
          </section>
          <section class="fd-mapcol" aria-label="지도">
            <div class="fd-mapwrap" data-fd-mapwrap>
              <div class="fd-mapbar"><div class="fd-layers" data-fd-part="layers">${layersHtml()}</div><button class="fd-btn fd-btn--sm" type="button" data-fd-full>크게 보기</button></div>
              <div class="fd-map jj-map" data-fd-map role="region" aria-label="맛집 지도"></div>
              <p class="fd-maperr" data-fd-maperr hidden></p>
              <button class="fd-btn fd-btn--sm fd-btn--navy fd-here" type="button" data-fd-here hidden>이 지역에서 검색</button>
              <div class="fd-peek" data-fd-part="peek" aria-live="polite"></div>
            </div>
          </section>
        </div>
        <dialog class="fd-dlg" data-fd-part="edit" aria-label="맛집 등록 · 수정"></dialog>
      </div>`;
  }

  // 일정관리에서 연결된 맛집을 바로 보여 줄 때 (매장 정보는 맛집 데이터 하나를 참조)
  function brief(tripId, id) {
    const x = T().get(tripId, "food", id);
    if (!x) return null;
    const r = x.reserve || {};
    const total = menuTotal(x);
    return {
      name: x.name, address: x.address || (info(x) || {}).address || "", image: x.image,
      reserve: r.status === "done" ? ["예약 완료", r.time, r.number ? `번호 ${r.number}` : ""].filter(Boolean).join(" ") : r.need === "yes" ? "예약 필요" : "",
      menus: (x.menus || []).filter((m) => m.want).map((m) => m.name).slice(0, 4).join(", "),
      total: total ? fmt(total, x.currency) : "",
      directions: directions(x),
    };
  }

  return { render, mount, brief, CURS };
})();
