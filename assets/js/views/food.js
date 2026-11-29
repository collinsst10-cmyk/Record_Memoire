/**
 * 여행 계획 › 맛집탐방 — 여행지 맛집 · 카페를 함께 조사하고, 갈 곳 · 먹고 싶은 메뉴를 정해 일정 · 예산과 연결
 * ---------------------------------------------------------
 * 화면: 위 도시 탭(여행장소의 도시, 방문 순서대로) · 왼쪽 「맛집 찾기」 검색 패널 · 오른쪽 지도 + 가고 싶은 곳(목록 / 지도 / 갤러리)
 *       장소를 누르면 상세 패널(PC 오른쪽, 폰 아래에서 올라옴)
 * 데이터 (JJ.travel, 여행마다 따로)
 *   food      : 맛집 · 카페 한 곳 { id, cityId, name, category, cuisine, image, lat, lng, osmId, priceEach, currency, menus[], reserve{}, visit{}, altIds[], ... }
 *   foodVotes : 사람마다 한 건 { id: 맛집id--p0|p1, foodId, person, pref, memo } — 두 사람이 동시에 골라도 덮어쓰지 않음
 *   일정(schedule) · 경비(budget) 에는 foodId 로만 연결 → 매장 정보를 두 번 적지 않고, 같은 비용을 두 번 세지 않음
 * 외부 서비스 (모두 무료 · 키 없음, 누를 때만 호출 · 결과는 캐시)
 *   지도: Leaflet 1.9.4(cdnjs) + OpenStreetMap 타일 · 검색: Overpass API(OSM 공개 POI) · 위치 찾기: Nominatim(1초에 1번 이하)
 *   평점 · 리뷰 · 사진은 OSM 에 없으므로 만들지 않음. 사진은 사용자가 직접 올림
 */
window.JJ = window.JJ || {};

JJ.food = (function () {
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const CATS = [["food", "맛집"], ["cafe", "카페"], ["dessert", "디저트"], ["bakery", "베이커리"], ["bar", "주점"], ["etc", "기타"]];
  const STATUS = [["candidate", "방문 후보"], ["review", "검토 중"], ["confirmed", "방문 확정"], ["hold", "방문 보류"], ["visited", "방문 완료"]];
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
  const isCafe = (k) => k === "cafe" || k === "dessert" || k === "bakery";
  const people = () => JJ.config.peopleFull || JJ.config.people;
  const payerLabel = (k) => (k === "groom" ? people()[0] : k === "bride" ? people()[1] : label(PAYER, k));

  /* ---------- 음식 종류 · 검색어 ---------- */
  // 한글 검색어 → OSM 이름 · cuisine 값까지 함께 찾는 정규식 (현지어 포함). cat 이 있으면 분류로 검색
  const KW = {
    라멘: { re: "ramen|ラーメン|らーめん|拉麺|라멘" }, 스시: { re: "sushi|寿司|鮨|すし|스시|초밥" }, 초밥: { re: "sushi|寿司|鮨|すし|스시|초밥" },
    야키니쿠: { re: "yakiniku|焼肉|barbecue|bbq|야키니쿠" }, 브런치: { re: "brunch|breakfast|브런치" }, 말차: { re: "matcha|抹茶|green_tea|tea|말차" },
    디저트: { re: "dessert|ice_cream|cake|pastry|patisserie|pâtisserie|crepe|甘味|スイーツ|디저트" }, 카페: { cat: "cafe" }, 커피: { cat: "cafe" },
    빵: { cat: "bakery" }, 베이커리: { cat: "bakery" }, 주점: { cat: "bar" }, 이자카야: { re: "izakaya|居酒屋|이자카야" },
    우동: { re: "udon|うどん|우동" }, 소바: { re: "soba|そば|蕎麦|소바" }, 돈카츠: { re: "tonkatsu|とんかつ|豚カツ|katsu|돈카츠" },
    오코노미야키: { re: "okonomiyaki|お好み焼|오코노미야키" }, 타코야키: { re: "takoyaki|たこ焼|타코야키" }, 텐동: { re: "tempura|天ぷら|天丼|텐동|덴푸라" },
    장어: { re: "unagi|うなぎ|鰻|eel|장어" }, 규동: { re: "gyudon|牛丼|규동" }, 피자: { re: "pizza|피자" }, 파스타: { re: "pasta|italian|파스타" },
    크레페: { re: "crepe|crêpe|크레페" }, 와인: { re: "wine|vin|ワイン|와인" }, 맥주: { re: "beer|biergarten|ビール|맥주" }, 퐁뒤: { re: "fondue|퐁뒤" },
    쌀국수: { re: "pho|vietnamese|쌀국수" }, 딤섬: { re: "dim_sum|dimsum|點心|点心|딤섬" }, 해산물: { re: "seafood|海鮮|해산물" }, 스테이크: { re: "steak|스테이크" },
  };
  const QUICK = ["라멘", "스시", "야키니쿠", "브런치", "말차", "디저트", "카페"];
  const CUISINE_KO = { ramen: "라멘", sushi: "스시", japanese: "일식", italian: "이탈리안", french: "프렌치", chinese: "중식", korean: "한식", coffee_shop: "커피", udon: "우동", soba: "소바", yakiniku: "야키니쿠", burger: "버거", pizza: "피자", noodle: "면 요리", curry: "카레", tempura: "덴푸라", tonkatsu: "돈카츠", okonomiyaki: "오코노미야키", takoyaki: "타코야키", cake: "케이크", ice_cream: "아이스크림", dessert: "디저트", seafood: "해산물", steak_house: "스테이크", barbecue: "바비큐", crepe: "크레페", tea: "차", regional: "향토 요리", international: "다국적", vegetarian: "채식", vegan: "비건", thai: "태국", vietnamese: "베트남", indian: "인도", spanish: "스페인", tapas: "타파스", swiss: "스위스", fondue: "퐁뒤", german: "독일", sandwich: "샌드위치", breakfast: "아침 식사", brunch: "브런치", donut: "도넛", chicken: "치킨", kebab: "케밥", mexican: "멕시칸", american: "미국식", bagel: "베이글", pancake: "팬케이크", waffle: "와플", gyudon: "규동", unagi: "장어", izakaya: "이자카야", fish: "생선", fish_and_chips: "피시 앤 칩스", crepes: "크레페", bistro: "비스트로", wine: "와인", beer: "맥주", matcha: "말차", japanese_sweets: "화과자", chocolate: "초콜릿", pastry: "페이스트리" };
  const cuisineKo = (v) => String(v || "").split(";").map((x) => x.trim()).filter(Boolean).map((x) => CUISINE_KO[x] || x.replace(/_/g, " ")).slice(0, 3).join(" · ");

  /* ---------- 금액 ---------- */
  const fmt = (n, cur) => {
    if (n == null || n === "" || !isFinite(n)) return "";
    if (!cur || cur === "KRW") return `${Math.round(n).toLocaleString("ko-KR")}원`;
    try { return new Intl.NumberFormat("ko-KR", { style: "currency", currency: cur, currencyDisplay: "narrowSymbol" }).format(n); } catch (e) { return `${n} ${cur}`; }
  };
  const menuTotal = (f) => (f.menus || []).filter((m) => m.want && m.price != null && m.price !== "").reduce((s, m) => s + Number(m.price) * (Number(m.qty) || 1), 0);
  const menuMissing = (f) => (f.menus || []).filter((m) => m.want && (m.price == null || m.price === "")).length;

  /* ---------- 상태 (여행마다, 이 기기) ---------- */
  let ctx = null; // honeymoon.js 가 넘겨 줌 { trip, cities(), places(), schedule(), budget(), days(), link(sec, extra) }
  const S = {};
  const UI_KEY = "jj.food.ui.";
  function st() {
    if (S[ctx.trip]) return S[ctx.trip];
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(UI_KEY + ctx.trip) || "{}"); } catch (e) {}
    S[ctx.trip] = {
      city: saved.city || "all", view: saved.view || "list", cat: "all", q: "", near: "",
      results: [], resState: "idle", resMsg: "", sel: null, sheet: null, edit: null,
      filters: { cat: "", cuisine: "", by: "", status: "", slot: "", price: "" }, sort: saved.sort || "order", filterOpen: false,
      layers: { food: true, cafe: true, sight: true, stay: true, confirmed: true },
      center: null, zoom: null, full: false, lastItem: null,
      // 폰에서 이미 저장한 곳이 있으면 검색 패널은 접어 두고 지도 · 목록부터 (여행 중 빠르게 확인)
      findOpen: !(window.matchMedia && window.matchMedia("(max-width: 880px)").matches && T().items(ctx.trip, "food").length),
    };
    return S[ctx.trip];
  }
  const keepUi = () => { const s = st(); try { localStorage.setItem(UI_KEY + ctx.trip, JSON.stringify({ city: s.city, view: s.view, sort: s.sort })); } catch (e) {} };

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
  function dupOf(x) {
    return foods().find((f) => (x.osmId && f.osmId === x.osmId) || (norm(f.name) && norm(f.name) === norm(x.name) && (f.cityId || "") === (x.cityId || ""))) || null;
  }

  // 필터 · 정렬 (없는 값은 임의로 채우지 않고 맨 뒤로)
  function visible() {
    const s = st(), f = s.filters;
    let xs = foods().filter((x) => s.city === "all" || x.cityId === s.city);
    if (f.cat) xs = xs.filter((x) => (x.category || "etc") === f.cat);
    if (f.cuisine) xs = xs.filter((x) => norm(x.cuisine).includes(norm(f.cuisine)));
    if (f.by !== "") xs = xs.filter((x) => String(x.by) === f.by);
    if (f.status) xs = xs.filter((x) => (x.status || "candidate") === f.status);
    if (f.slot) xs = xs.filter((x) => x.slot === f.slot);
    if (f.price === "has") xs = xs.filter((x) => x.priceEach != null && x.priceEach !== "");
    if (f.price === "none") xs = xs.filter((x) => x.priceEach == null || x.priceEach === "");
    const last = (v) => (v == null ? Infinity : v);
    const P = { high: 0, mid: 1, low: 2 };
    const firstDate = (x) => { const l = linkedSched(x.id)[0]; return l && l.date ? l.date : null; };
    const by = {
      order: (a, b) => (a.order || 0) - (b.order || 0),
      priority: (a, b) => last(P[a.priority]) - last(P[b.priority]),
      joint: (a, b) => { const x = jointScore(a.id), y = jointScore(b.id); return x == null && y == null ? 0 : x == null ? 1 : y == null ? -1 : y - x; },
      price: (a, b) => last(a.priceEach === "" ? null : a.priceEach) - last(b.priceEach === "" ? null : b.priceEach),
      date: (a, b) => { const x = firstDate(a), y = firstDate(b); return x === y ? 0 : x == null ? 1 : y == null ? -1 : x < y ? -1 : 1; },
    }[s.sort] || ((a, b) => (a.order || 0) - (b.order || 0));
    return xs.slice().sort((a, b) => { const r = by(a, b); return isNaN(r) || r === 0 ? (a.order || 0) - (b.order || 0) : r; });
  }

  /* ---------- 이미지 ---------- */
  const imgTag = (im, alt, cls) => {
    if (!im) return "";
    return im.driveId
      ? `<img class="photo__drive ${cls || ""}" data-drive-id="${esc(im.driveId)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="${cls || ""}" src="${esc(im.src || "")}" alt="${esc(alt)}" loading="lazy">`;
  };
  const cover = (x, cls) => (x.image ? `<span class="${cls}">${imgTag(x.image, x.name)}</span>` : `<span class="${cls} fd-noimg fd-noimg--${esc(isCafe(x.category) ? "cafe" : "food")}"><span>${esc(catLabel(x.category))}</span></span>`);
  const shrink = (file, max) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.8)); }; im.onerror = no; im.src = r.result; }; r.onerror = no; r.readAsDataURL(file); });
  async function upload(file, max) {
    if (JJ.cloud.enabled) { const ph = await JJ.cloud.uploadPhoto(file); return { driveId: ph.thumb || ph.id, fullId: ph.id, source: "upload", title: file.name }; }
    return { src: await shrink(file, max), source: "upload", title: file.name }; // 미리보기: 이 브라우저에만
  }

  /* ---------- 외부 서비스: Nominatim (위치 찾기) · Overpass (맛집 검색) ---------- */
  const GEO_KEY = "jj.food.geo";
  let geoCache = null;
  const geoGet = (k) => { if (!geoCache) { try { geoCache = JSON.parse(localStorage.getItem(GEO_KEY) || "{}"); } catch (e) { geoCache = {}; } } return geoCache[k]; };
  const geoSet = (k, v) => { geoGet(k); geoCache[k] = v; try { localStorage.setItem(GEO_KEY, JSON.stringify(geoCache)); } catch (e) {} };
  let nomiLast = 0;
  async function geocode(q, cc) {
    const key = `${q}|${cc || ""}`;
    const hit = geoGet(key);
    if (hit !== undefined) return hit; // 못 찾은 것(0)도 캐시 → 같은 요청을 반복하지 않음
    const wait = nomiLast + 1100 - Date.now(); // Nominatim 이용 정책: 1초에 1번 이하
    nomiLast = Date.now() + Math.max(0, wait);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=ko&q=" + encodeURIComponent(q) + (cc ? "&countrycodes=" + cc.toLowerCase() : "");
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("위치 검색 서버에 연결하지 못했어요.");
    const r = (await res.json())[0];
    const v = r ? [Number(r.lat), Number(r.lon)] : 0;
    geoSet(key, v);
    return v;
  }
  const cityKey = (c) => [c.en || c.name, c.country].filter(Boolean).join(", ");
  // 「전체」에서 저장할 때: 위치를 아는 도시 중 가장 가까운 곳 (모르면 첫 도시)
  function nearestCity(lat, lng) {
    const cs = cities().map((c) => ({ c, p: geoGet(`${cityKey(c)}|${c.country || ""}`) })).filter((x) => x.p);
    if (lat != null && cs.length) return cs.sort((a, b) => km([lat, lng], a.p) - km([lat, lng], b.p))[0].c.id;
    return (cities()[0] || {}).id || "";
  }

  const SELS = {
    food: ['["amenity"~"^(restaurant|fast_food|food_court)$"]'],
    cafe: ['["amenity"="cafe"]', '["shop"~"^(coffee|tea)$"]'],
    dessert: ['["amenity"="ice_cream"]', '["shop"~"^(confectionery|pastry|chocolate)$"]', '["amenity"~"^(cafe|restaurant)$"]["cuisine"~"dessert|cake|ice_cream|crepe|pancake|waffle"]'],
    bakery: ['["shop"="bakery"]'],
    bar: ['["amenity"~"^(bar|pub|biergarten)$"]'],
  };
  const ALL_SELS = [...SELS.food, ...SELS.cafe, '["amenity"="ice_cream"]', '["shop"~"^(confectionery|pastry|chocolate|bakery)$"]', ...SELS.bar];
  function classify(t) {
    const a = t.amenity || "", sh = t.shop || "", cu = t.cuisine || "";
    if (sh === "bakery") return "bakery";
    if (a === "ice_cream" || /^(confectionery|pastry|chocolate)$/.test(sh) || /dessert|cake|ice_cream|crepe/.test(cu)) return "dessert";
    if (a === "cafe" || /^(coffee|tea)$/.test(sh)) return "cafe";
    if (/^(bar|pub|biergarten)$/.test(a)) return "bar";
    if (/^(restaurant|fast_food|food_court)$/.test(a)) return "food";
    return "etc";
  }
  const addrOf = (t) => t["addr:full"] || [t["addr:province"], t["addr:city"], t["addr:suburb"] || t["addr:quarter"], t["addr:neighbourhood"], t["addr:street"], t["addr:block_number"], t["addr:housenumber"]].filter(Boolean).join(" ");
  const resCache = new Map();
  let lastQuery = 0, inflight = false;
  // OSM 위키에 공개된 Overpass 인스턴스 (무료 · 키 없음). 앞 서버가 붐비면 다음 서버
  const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
  async function overpass(b, cat, text) {
    const kw = KW[text.trim()] || null;
    const c2 = kw && kw.cat ? kw.cat : cat;
    const clean = text.replace(/[.*+?^${}()|[\]\\"~]/g, " ").trim();
    const re = kw ? kw.re || "" : clean;
    const bb = `(${b.s.toFixed(4)},${b.w.toFixed(4)},${b.n.toFixed(4)},${b.e.toFixed(4)})`;
    const key = `${bb}|${c2}|${re}`;
    if (resCache.has(key)) return resCache.get(key);
    const tf = re ? `[~"^(name|name:ko|name:en|name:ja|name:zh|name:fr|cuisine|brand)$"~"${re}",i]` : "";
    const sels = c2 === "all" || c2 === "etc" || !SELS[c2] ? ALL_SELS : SELS[c2];
    const q = `[out:json][timeout:25];(${sels.map((s) => `nwr${s}["name"]${tf}${bb};`).join("")});out center tags 80;`;
    // 공개 Overpass 서버는 붐빌 때가 많아 같은 자료의 공개 미러를 차례로 (각 15초 제한, 한 번 검색에 최대 3곳)
    let res = null, busy = false;
    for (const ep of OVERPASS) {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 15000);
      try {
        res = await fetch(ep, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), signal: ac.signal });
        if (res.ok) break;
        busy = busy || [429, 502, 503, 504].includes(res.status);
        res = null;
      } catch (e) { res = null; } finally { clearTimeout(timer); }
    }
    if (!res) throw new Error(busy ? "검색 서버가 지금 붐벼요. 잠시 후 다시 시도하거나 직접 등록해 주세요." : "검색 서버에 연결하지 못했어요. 잠시 후 다시 시도하거나 직접 등록해 주세요.");
    const els = (await res.json()).elements || [];
    const out = els.map((e) => {
      const t = e.tags || {};
      const lat = e.lat != null ? e.lat : e.center && e.center.lat, lng = e.lon != null ? e.lon : e.center && e.center.lon;
      return { osmId: `${e.type}/${e.id}`, name: t["name:ko"] || t.name, nameLocal: t.name || "", nameEn: t["name:en"] || "", category: classify(t), cuisine: cuisineKo(t.cuisine), address: addrOf(t), hours: t.opening_hours || "", site: t.website || t["contact:website"] || "", lat, lng };
    }).filter((x) => x.name && x.lat != null);
    resCache.set(key, out);
    return out;
  }
  const gmaps = (x) => (x.lat != null ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x.nameLocal || x.name}`)}%20${x.lat},${x.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.nameLocal || x.name, x.address, (cityOf(x.cityId) || {}).name].filter(Boolean).join(" "))}`);
  const directions = (x) => (x.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lng}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([x.nameLocal || x.name, x.address].filter(Boolean).join(" "))}`);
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
    const s = st(), all = foods(), cs = cities();
    const n = (fn) => all.filter(fn).length;
    const tab = (id, name, flag) => { const on = s.city === id; return `<button class="fd-city${on ? " is-active" : ""}" type="button" data-fd-city-tab="${esc(id)}" aria-pressed="${on}">${flag || ""}<span>${esc(name)}</span><b>${n((x) => id === "all" || x.cityId === id)}</b></button>`; };
    const unsupported = T().collSync && T().collSync("food") === "unsupported";
    const who = me();
    const cloudName = JJ.cloud && JJ.cloud.user && JJ.cloud.user();
    const pickMe = !cloudName || who == null
      ? `<label class="fd-me"><span>나는</span><select data-fd-me aria-label="나는 누구"><option value="">선택</option>${people().map((p, i) => `<option value="${i}"${who === i ? " selected" : ""}>${esc(p)}</option>`).join("")}</select></label>` : "";
    return `
      <div class="fd-cities" role="group" aria-label="도시 선택">${tab("all", "전체")}${cs.map((c) => tab(c.id, c.name, c.country && JJ.geo ? JJ.geo.flag(c.country) : "")).join("")}</div>
      <div class="fd-top__end"><span class="fd-count">맛집 ${n((x) => !isCafe(x.category))} · 카페 ${n((x) => isCafe(x.category))}</span>${pickMe}</div>
      ${unsupported ? `<p class="fd-note">서버 업데이트 전이라 맛집 자료는 이 기기에만 저장돼요. 업데이트되면 자동으로 드라이브에 올라가요.</p>` : ""}`;
  }

  function nearOpts() {
    const s = st();
    const opts = anchors().map((a) => `<option value="${esc(a.key)}"${s.near === a.key ? " selected" : ""}${a.pos ? "" : " disabled"}>${esc(a.kind === "stay" ? "숙소" : "관광지")} · ${esc(a.name)}${a.pos ? "" : " (위치 미확인)"}</option>`).join("");
    return `<option value="">지금 보는 지도 영역</option>${opts}`;
  }
  function findHtml() {
    const s = st(), cs = cities();
    const unknown = anchors().filter((a) => a.pos === undefined).length;
    return `
      <button class="fd-find__toggle" type="button" data-fd-find-toggle aria-expanded="${s.findOpen}">${s.findOpen ? "검색 패널 접기" : "맛집 찾기 펼치기"}</button>
      <div class="fd-find__inner"${s.findOpen ? "" : " hidden"}>
        <section class="fd-box">
          <h3 class="fd-box__h">맛집 찾기</h3>
          <div class="fd-box__body">
            <label class="fd-lab" for="fd-city">도시</label>
            <select class="fd-input" id="fd-city" data-fd-city-sel><option value="all"${s.city === "all" ? " selected" : ""}>${cs.length ? "전체 도시" : "등록된 도시 없음"}</option>${cs.map((c) => `<option value="${esc(c.id)}"${s.city === c.id ? " selected" : ""}>${esc(c.name)}${c.country && JJ.geo && JJ.geo.country(c.country) ? ` · ${esc(JJ.geo.country(c.country).ko)}` : ""}</option>`).join("")}</select>
            <form class="fd-search" data-fd-search role="search">
              <label class="visually-hidden" for="fd-q">매장명 · 음식 검색</label>
              <input class="fd-input" id="fd-q" name="q" type="search" value="${esc(s.q)}" placeholder="매장명 · 음식 (한글 · 영문 · 현지어)" autocomplete="off" enterkeyhint="search">
              <button class="fd-btn fd-btn--navy" type="submit">검색</button>
            </form>
            <div class="fd-kw" role="group" aria-label="음식 종류로 찾기">${QUICK.map((k) => `<button class="fd-chip${s.q === k ? " is-on" : ""}" type="button" data-fd-kw="${esc(k)}">${esc(k)}</button>`).join("")}</div>
            <div class="fd-cats" role="group" aria-label="카테고리">${[["all", "전체"], ...CATS].map(([k, l]) => `<button class="fd-cat${s.cat === k ? " is-on" : ""}" type="button" data-fd-cat="${k}" aria-pressed="${s.cat === k}">${l}</button>`).join("")}</div>
            <label class="fd-lab" for="fd-near">검색 기준</label>
            <select class="fd-input" id="fd-near" data-fd-near>${nearOpts()}</select>
            ${unknown ? `<button class="fd-link" type="button" data-fd-geo-anchors>관광지 · 숙소 ${unknown}곳 위치 찾기</button>` : ""}
          </div>
        </section>
        <section class="fd-box">
          <h3 class="fd-box__h">검색 결과${s.results.length ? ` <b>${s.results.length}</b>` : ""}</h3>
          <div class="fd-box__body fd-box__body--list" data-fd-part="results">${resultsHtml()}</div>
        </section>
        <section class="fd-box">
          <h3 class="fd-box__h">직접 등록</h3>
          <div class="fd-box__body">
            <form class="fd-search" data-fd-linkform>
              <label class="visually-hidden" for="fd-url">링크로 등록</label>
              <input class="fd-input" id="fd-url" name="url" type="url" placeholder="지도 · 인스타그램 · 유튜브 · 블로그 링크" autocomplete="off">
              <button class="fd-btn" type="submit">링크 등록</button>
            </form>
            <button class="fd-btn fd-btn--wide" type="button" data-fd-manual>매장 직접 등록</button>
            <p class="fd-hint">매장명과 도시만 있어도 저장돼요. 나머지는 나중에 채워요.</p>
          </div>
        </section>
        <p class="fd-src">지도 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자 · 검색 Overpass API · 위치 Nominatim. 공개 지도 자료에는 평점 · 리뷰 · 사진이 없어 표시하지 않아요.</p>
      </div>`;
  }

  function resultsHtml() {
    const s = st();
    if (s.resState === "busy") return `<p class="fd-empty">지도 영역에서 찾는 중…</p>`;
    if (s.resState === "error") return `<p class="fd-empty fd-empty--warn">${esc(s.resMsg)}</p>`;
    if (!s.results.length) return `<p class="fd-empty">${esc(s.resMsg || "검색어를 넣거나 음식 종류를 골라 주세요. 지금 보이는 지도 영역 안에서 찾아요.")}</p>`;
    return `<ul class="fd-res" role="list">${s.results.map((r, i) => {
      const saved = dupOf({ ...r, cityId: s.city === "all" ? "" : s.city });
      const on = s.sel && s.sel.type === "res" && s.sel.id === i;
      return `<li class="fd-res__item${on ? " is-sel" : ""}" data-fd-res-row="${i}">
        <button class="fd-res__main" type="button" data-fd-pick-res="${i}">
          <b>${esc(r.name)}</b>
          <span class="fd-res__meta"><i class="fd-dot fd-dot--${isCafe(r.category) ? "cafe" : "food"}" aria-hidden="true"></i>${esc(catLabel(r.category))}${r.cuisine ? ` · ${esc(r.cuisine)}` : ""}</span>
          ${r.address ? `<span class="fd-res__sub">${esc(r.address)}</span>` : ""}
          ${r.hours ? `<span class="fd-res__sub">영업 ${esc(r.hours)}</span>` : ""}
        </button>
        ${saved ? `<button class="fd-btn fd-btn--sm is-done" type="button" data-fd-open="${esc(saved.id)}">저장됨</button>` : `<button class="fd-btn fd-btn--sm" type="button" data-fd-save-res="${i}">저장</button>`}
      </li>`;
    }).join("")}</ul>`;
  }

  function headHtml() {
    const s = st(), f = s.filters;
    const nOn = Object.values(f).filter(Boolean).length;
    const views = [["list", "목록 보기"], ["map", "지도 보기"], ["gallery", "갤러리 보기"]];
    const cuisines = [...new Set(foods().map((x) => (x.cuisine || "").split(/[·,]/)[0].trim()).filter(Boolean))].sort();
    const sel = (k, lab, opts) => `<label class="fd-flt"><span>${lab}</span><select class="fd-input fd-input--sm" data-fd-filter="${k}"><option value="">전체</option>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(f[k]) === String(v) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    return `
      <div class="fd-head">
        <h3 class="fd-head__h">가고 싶은 곳 <b>${visible().length}</b></h3>
        <div class="fd-views" role="tablist" aria-label="보기 방식">${views.map(([k, l]) => `<button class="fd-view${s.view === k ? " is-on" : ""}" type="button" role="tab" aria-selected="${s.view === k}" data-fd-view="${k}">${l}</button>`).join("")}</div>
        <button class="fd-btn fd-btn--sm" type="button" data-fd-filter-toggle aria-expanded="${s.filterOpen}">필터 · 정렬${nOn ? ` ${nOn}` : ""}</button>
      </div>
      <div class="fd-filters"${s.filterOpen ? "" : " hidden"}>
        ${sel("cat", "카테고리", CATS)}
        ${sel("cuisine", "음식 종류", cuisines.map((c) => [c, c]))}
        ${sel("by", "등록자", people().map((p, i) => [String(i), p]))}
        ${sel("status", "방문 상태", STATUS)}
        ${sel("slot", "방문 시간대", SLOTS.slice(1))}
        ${sel("price", "1인 예상 비용", [["has", "입력됨"], ["none", "미입력"]])}
        <label class="fd-flt"><span>정렬</span><select class="fd-input fd-input--sm" data-fd-sort>${[["order", "등록순"], ["priority", "방문 우선순위"], ["joint", "공동 선호도"], ["price", "예상 가격순"], ["date", "방문 예정일순"]].map(([k, l]) => `<option value="${k}"${s.sort === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        ${nOn ? `<button class="fd-link" type="button" data-fd-filter-reset>필터 초기화</button>` : ""}
      </div>`;
  }

  const statusChip = (x) => `<span class="fd-st fd-st--${esc(x.status || "candidate")}">${esc(label(STATUS, x.status || "candidate"))}</span>`;
  const jointChip = (x) => { const [k, l] = joint(x.id); return `<span class="fd-jt fd-jt--${k}">${l}</span>`; };
  function savedHtml() {
    const s = st(), xs = visible();
    if (!foods().length) return `<p class="fd-empty fd-empty--big">아직 저장한 곳이 없어요. 왼쪽에서 검색하거나 링크 · 직접 등록으로 추가해 주세요.</p>`;
    if (!xs.length) return `<p class="fd-empty">조건에 맞는 곳이 없어요.</p>`;
    const sel = (x) => (s.sel && s.sel.type === "food" && s.sel.id === x.id ? " is-sel" : "");
    if (s.view === "gallery") return `<ul class="fd-gal" role="list">${xs.map((x) => `
      <li class="fd-gal__item${sel(x)}"><button class="fd-gal__btn" type="button" data-fd-open="${esc(x.id)}">
        ${cover(x, "fd-gal__img")}
        <span class="fd-gal__body"><b>${esc(x.name)}</b><span>${esc([(cityOf(x.cityId) || {}).name, catLabel(x.category)].filter(Boolean).join(" · "))}</span>${statusChip(x)}</span>
      </button></li>`).join("")}</ul>`;
    return `<ul class="fd-list" role="list">${xs.map((x) => {
      const sc = linkedSched(x.id)[0];
      const memo = (x.memo || "").split("\n")[0];
      return `<li class="fd-item${sel(x)}" data-fd-item="${esc(x.id)}">
        <button class="fd-item__img" type="button" data-fd-open="${esc(x.id)}" tabindex="-1" aria-hidden="true">${cover(x, "fd-item__cover")}</button>
        <div class="fd-item__body">
          <p class="fd-item__meta">${esc([(cityOf(x.cityId) || {}).name || "도시 미정", catLabel(x.category)].join(" · "))}</p>
          <button class="fd-item__name" type="button" data-fd-open="${esc(x.id)}">${esc(x.name)}</button>
          <p class="fd-item__sub">${esc([x.cuisine, x.priceEach != null && x.priceEach !== "" ? `1인 ${fmt(x.priceEach, x.currency)}` : ""].filter(Boolean).join(" · "))}</p>
          <p class="fd-item__chips">${statusChip(x)}${jointChip(x)}${sc ? `<span class="fd-sc">${esc(md(sc.date))} 일정</span>` : ""}</p>
          ${memo ? `<p class="fd-item__memo">${esc(memo.slice(0, 60))}</p>` : ""}
        </div>
        <button class="fd-btn fd-btn--sm fd-item__map" type="button" data-fd-locate="${esc(x.id)}"${x.lat != null ? "" : " disabled"}>지도</button>
      </li>`;
    }).join("")}</ul>`;
  }
  const md = (iso) => { if (!iso) return ""; const [, m, d] = iso.split("-").map(Number); return `${m}. ${d}.`; };

  function layersHtml() {
    const s = st();
    const L = [["food", "맛집"], ["cafe", "카페"], ["sight", "관광지"], ["stay", "숙소"], ["confirmed", "방문 확정"]];
    return L.map(([k, l]) => `<label class="fd-layer"><input type="checkbox" data-fd-layer="${k}"${s.layers[k] ? " checked" : ""}><i class="fd-dot fd-dot--${k}" aria-hidden="true"></i>${l}</label>`).join("");
  }

  // 지도에서 고른 곳의 짧은 정보 (지도 아래 · 폰은 지도 위 카드)
  function peekHtml() {
    const s = st();
    if (!s.sel) return "";
    if (s.sel.type === "res") {
      const r = s.results[s.sel.id];
      if (!r) return "";
      const saved = dupOf({ ...r, cityId: s.city === "all" ? "" : s.city });
      return `<div class="fd-peek__card"><button class="fd-peek__x" type="button" data-fd-peek-close aria-label="닫기">닫기</button>
        <p class="fd-peek__meta">${esc(catLabel(r.category))}${r.cuisine ? ` · ${esc(r.cuisine)}` : ""}</p><p class="fd-peek__name">${esc(r.name)}</p>
        ${r.nameLocal && r.nameLocal !== r.name ? `<p class="fd-peek__sub">${esc(r.nameLocal)}</p>` : ""}
        ${r.address ? `<p class="fd-peek__sub">${esc(r.address)}</p>` : ""}${r.hours ? `<p class="fd-peek__sub">영업 ${esc(r.hours)}</p>` : ""}
        <div class="fd-peek__acts">${saved ? `<button class="fd-btn fd-btn--sm" type="button" data-fd-open="${esc(saved.id)}">저장한 곳 보기</button>` : `<button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-save-res="${s.sel.id}">가고 싶은 곳에 저장</button>`}
        <a class="fd-btn fd-btn--sm" href="${esc(gmaps(r))}" target="_blank" rel="noopener">Google 지도</a>${r.site ? `<a class="fd-btn fd-btn--sm" href="${esc(r.site)}" target="_blank" rel="noopener">웹사이트</a>` : ""}</div></div>`;
    }
    if (s.sel.type === "food") {
      const x = food(s.sel.id);
      if (!x) return "";
      return `<div class="fd-peek__card fd-peek__card--img"><button class="fd-peek__x" type="button" data-fd-peek-close aria-label="닫기">닫기</button>${cover(x, "fd-peek__img")}
        <div><p class="fd-peek__meta">${esc([(cityOf(x.cityId) || {}).name, catLabel(x.category), x.cuisine].filter(Boolean).join(" · "))}</p><p class="fd-peek__name">${esc(x.name)}</p>
        <p class="fd-item__chips">${statusChip(x)}${jointChip(x)}</p>
        <div class="fd-peek__acts"><button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-open="${esc(x.id)}">상세 보기</button><a class="fd-btn fd-btn--sm" href="${esc(directions(x))}" target="_blank" rel="noopener">길찾기</a></div></div></div>`;
    }
    const a = anchors().find((y) => y.key === s.sel.id);
    if (!a) return "";
    return `<div class="fd-peek__card"><button class="fd-peek__x" type="button" data-fd-peek-close aria-label="닫기">닫기</button><p class="fd-peek__meta">${a.kind === "stay" ? "숙소" : "관광지"}</p><p class="fd-peek__name">${esc(a.name)}</p>
      <div class="fd-peek__acts"><button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-near-go="${esc(a.key)}">주변 맛집 · 카페 찾기</button></div></div>`;
  }

  // 관광지(여행장소의 관광지) · 숙소(일정의 숙소 유형) — 위치는 Nominatim 으로 찾아 이 기기에 캐시
  function anchors() {
    const s = st();
    const inCity = (cid) => s.city === "all" || !cid || cid === s.city;
    const c = cityOf(s.city);
    const out = [];
    ctx.places().filter((p) => p.category === "관광지" && inCity(p.cityId)).forEach((p) => {
      const q = [p.name, p.address, (cityOf(p.cityId) || c || {}).name].filter(Boolean).join(" ");
      out.push({ key: "pl:" + p.id, kind: "sight", name: p.name, q, cc: (cityOf(p.cityId) || c || {}).country, pos: geoGet(`${q}|${(cityOf(p.cityId) || c || {}).country || ""}`) });
    });
    const seen = new Set();
    ctx.schedule().filter((x) => x.type === "stay").forEach((x) => {
      const nm = x.place || x.title;
      if (!nm || seen.has(nm)) return;
      seen.add(nm);
      const q = [nm, c && c.name].filter(Boolean).join(" ");
      out.push({ key: "st:" + x.id, kind: "stay", name: nm, q, cc: c && c.country, pos: geoGet(`${q}|${(c && c.country) || ""}`) });
    });
    return out.slice(0, 40);
  }

  /* ---------- 상세 패널 ---------- */
  const row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "");
  function sheetHtml() {
    const s = st();
    if (s.edit) return editHtml(s.edit);
    const x = s.sheet && food(s.sheet);
    if (!x) return "";
    const city = cityOf(x.cityId);
    const r = x.reserve || {}, v = x.visit || {};
    const who = me();
    const vs = votes(x.id);
    const [jk, jl] = joint(x.id);
    const total = menuTotal(x), miss = menuMissing(x);
    const sch = linkedSched(x.id), bud = linkedBudget(x.id);
    const links = String(x.links || "").split(/\s+/).filter((u) => /^https?:\/\//.test(u));
    const alts = (x.altIds || []).map(food).filter(Boolean);
    const altCands = foods().filter((y) => y.id !== x.id && (y.cityId || "") === (x.cityId || "") && !(x.altIds || []).includes(y.id));
    const near = x.lat != null ? anchors().filter((a) => a.pos).map((a) => ({ ...a, d: km([x.lat, x.lng], a.pos) })).sort((a, b) => a.d - b.d).slice(0, 3) : [];
    const days = ctx.days();
    const defDate = (sch[0] && sch[0].date) || (days[0] && days[0].date) || "";
    const fx = (bud && bud.fxRate) || (ctx.budget().find((b) => b.currency === x.currency && b.fxRate) || {}).fxRate || "";
    return `
      <div class="fd-sheet__head">
        <button class="fd-btn fd-btn--sm" type="button" data-fd-close>닫기</button>
        <span class="fd-sheet__acts"><button class="fd-btn fd-btn--sm" type="button" data-fd-edit="${esc(x.id)}">정보 수정</button><button class="fd-btn fd-btn--sm fd-btn--del" type="button" data-fd-del="${esc(x.id)}">삭제</button></span>
      </div>
      <div class="fd-sheet__cover">${cover(x, "fd-sheet__img")}<label class="fd-btn fd-btn--sm fd-sheet__up">${x.image ? "사진 바꾸기" : "사진 올리기"}<input type="file" accept="image/*" data-fd-upload="image" data-id="${esc(x.id)}" hidden></label></div>
      <p class="fd-sheet__meta">${esc([city ? city.name : "도시 미정", catLabel(x.category), x.cuisine].filter(Boolean).join(" · "))}</p>
      <h3 class="fd-sheet__name">${esc(x.name)}</h3>
      ${x.nameLocal || x.nameEn ? `<p class="fd-sheet__sub">${esc([x.nameLocal, x.nameEn].filter((n) => n && n !== x.name).join(" · "))}</p>` : ""}
      <div class="fd-sheet__status">
        <label class="fd-flt"><span>방문 상태</span><select class="fd-input fd-input--sm" data-fd-status="${esc(x.id)}">${STATUS.map(([k, l]) => `<option value="${k}"${(x.status || "candidate") === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <span class="fd-sheet__links">${x.lat != null ? `<button class="fd-btn fd-btn--sm" type="button" data-fd-locate="${esc(x.id)}">지도에서 보기</button>` : ""}<a class="fd-btn fd-btn--sm" href="${esc(x.mapLink || gmaps(x))}" target="_blank" rel="noopener">Google 지도</a><a class="fd-btn fd-btn--sm" href="${esc(directions(x))}" target="_blank" rel="noopener">길찾기</a></span>
      </div>
      <dl class="fd-dl">
        ${row("주소", esc(x.address))}
        ${row("1인 예상", x.priceEach != null && x.priceEach !== "" ? esc(fmt(x.priceEach, x.currency)) : "")}
        ${row("추천 메뉴", esc(x.recMenu))}
        ${row("추천 시간대", esc(label(SLOTS, x.slot)))}
        ${row("영업시간", esc(x.hours))}${row("휴무일", esc(x.closed))}${row("브레이크타임", esc(x.breakTime))}
        ${row("우선순위", esc(label(PRIOR, x.priority)))}
        ${row("등록자", esc(x.by != null && x.by !== "" ? people()[x.by] : ""))}
        ${row("참고 링크", links.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(parseLink(u).kind)}</a>`).join(" · "))}
      </dl>
      ${x.memo ? `<p class="fd-pre">${esc(x.memo)}</p>` : ""}
      ${near.length ? `<p class="fd-hint">가까운 곳 (직선 거리): ${near.map((a) => `${esc(a.name)} 약 ${a.d < 1 ? `${Math.round(a.d * 1000)}m` : `${a.d.toFixed(1)}km`}`).join(" · ")}</p>` : ""}

      <section class="fd-sec">
        <h4 class="fd-sec__h">두 사람의 선호도 <span class="fd-jt fd-jt--${jk}">${jl}</span></h4>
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
        ${who == null ? `<p class="fd-hint">위의 「나는」에서 이름을 고르면 선호도를 남길 수 있어요.</p>` : ""}
        <p class="fd-hint">공동 선호도는 참고용이에요. 방문 확정과 일정 등록은 직접 정해요.</p>
      </section>

      <section class="fd-sec">
        <h4 class="fd-sec__h">먹고 싶은 메뉴</h4>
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
      </section>

      <section class="fd-sec">
        <h4 class="fd-sec__h">예약 · 방문 정보</h4>
        <dl class="fd-dl">
          ${row("예약 필요", esc(label(NEED, r.need || "unknown")))}${row("예약 가능", esc(label(AVAIL, r.avail || "unknown")))}
          ${row("예약 상태", esc(label(RSTAT, r.status)))}${row("예약 일시", esc([md(r.date), r.time].filter(Boolean).join(" ")))}
          ${row("예약번호", esc(r.number))}${row("예약 링크", r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">열기</a>` : "")}
          ${row("취소 조건", esc(r.cancel))}${row("웨이팅", esc(x.waiting || "미확인"))}${row("주의사항", esc(r.notes))}
        </dl>
        ${r.status === "done" && r.date && !sch.some((y) => y.date === r.date) ? `<button class="fd-btn fd-btn--sm" type="button" data-fd-res-sched="${esc(x.id)}">예약 일시로 일정 등록</button>` : ""}
        <button class="fd-link" type="button" data-fd-edit="${esc(x.id)}" data-part="reserve">예약 정보 수정</button>
      </section>

      <section class="fd-sec">
        <h4 class="fd-sec__h">일정</h4>
        ${sch.length ? `<ul class="fd-links" role="list">${sch.map((y) => `<li><a href="${esc(ctx.link("schedule", `&day=${y.date}`))}">${esc(md(y.date))} ${esc(y.start || "시간 미정")} · ${esc(y.title)}</a>${alts.length ? `<select class="fd-input fd-input--sm" data-fd-swap="${esc(y.id)}" aria-label="대체 맛집으로 바꾸기"><option value="">대체 맛집으로 바꾸기</option>${alts.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("")}</select>` : ""}</li>`).join("")}</ul>` : `<p class="fd-empty">아직 일정에 없어요.${(x.status || "") === "confirmed" ? " 방문 확정 상태예요." : ""}</p>`}
        <form class="fd-menuform" data-fd-schedform="${esc(x.id)}">
          ${days.length ? `<select class="fd-input fd-input--sm" name="date" aria-label="방문 날짜">${days.map((d) => `<option value="${d.date}"${d.date === defDate ? " selected" : ""}>${esc(md(d.date))}${d.dayN ? ` · ${d.dayN}일째` : ""}</option>`).join("")}</select>` : `<input class="fd-input fd-input--sm" name="date" type="date" aria-label="방문 날짜" required>`}
          <input class="fd-input fd-input--sm" name="start" type="time" aria-label="방문 시간">
          <select class="fd-input fd-input--sm" name="type" aria-label="방문 유형"><option value="meal"${isCafe(x.category) ? "" : " selected"}>식사</option><option value="cafe"${isCafe(x.category) ? " selected" : ""}>카페</option></select>
          <input class="fd-input fd-input--sm" name="stayMin" type="number" min="0" step="10" placeholder="예상 체류(분)" aria-label="예상 체류 시간(분)">
          <input class="fd-input fd-input--sm fd-menuform__wide" name="memo" maxlength="300" placeholder="방문 메모" aria-label="방문 메모">
          <button class="fd-btn fd-btn--sm" type="submit">일정에 추가</button>
        </form>
      </section>

      <section class="fd-sec">
        <h4 class="fd-sec__h">예산</h4>
        ${bud ? `<p class="fd-bud">경비 「${esc(bud.title)}」 · 예상 ${esc(fmt(bud.estimate, "KRW"))}${bud.foreignAmount != null ? ` (${esc(fmt(bud.foreignAmount, bud.currency))})` : ""}${bud.actual != null ? ` · 실제 ${esc(fmt(bud.actual, "KRW"))}` : ""} · ${bud.status === "paid" ? "결제 완료" : bud.status === "partial" ? "부분 결제" : "결제 예정"} <a class="fd-link" href="${esc(ctx.link("budget"))}">예산관리에서 보기</a></p>` : `<p class="fd-hint">저장만 한 곳은 여행 예산에 더하지 않아요. 아래에서 직접 반영해요.</p>`}
        <form class="fd-menuform" data-fd-budform="${esc(x.id)}">
          <select class="fd-input fd-input--sm" name="basis" aria-label="예상 금액 기준"><option value="menu"${total ? " selected" : ""}${total ? "" : " disabled"}>선택 메뉴 합계${total ? ` ${esc(fmt(total, x.currency))}` : ""}</option><option value="each"${!total ? " selected" : ""}${x.priceEach != null && x.priceEach !== "" ? "" : " disabled"}>1인 예상 × 인원${x.priceEach != null && x.priceEach !== "" ? ` (${esc(fmt(x.priceEach, x.currency))})` : ""}</option></select>
          <input class="fd-input fd-input--sm" name="people" type="number" min="1" step="1" value="${esc((bud && bud.people) || 2)}" aria-label="방문 인원">
          ${x.currency && x.currency !== "KRW" ? `<input class="fd-input fd-input--sm" name="fxRate" type="number" min="0" step="0.0001" value="${esc(fx)}" placeholder="환율 (1 ${esc(x.currency)} = ?원)" aria-label="환율" required>` : ""}
          <button class="fd-btn fd-btn--sm" type="submit">${bud ? "예상 금액 다시 반영" : "예산에 반영"}</button>
        </form>
      </section>

      <section class="fd-sec">
        <h4 class="fd-sec__h">대체 맛집</h4>
        ${alts.length ? `<ul class="fd-links" role="list">${alts.map((a) => `<li><button class="fd-link" type="button" data-fd-open="${esc(a.id)}">${esc(a.name)}</button> <span class="fd-hint">${esc([catLabel(a.category), label(SLOTS, a.slot)].filter(Boolean).join(" · "))}</span> <button class="fd-link" type="button" data-fd-alt-del="${esc(a.id)}" data-id="${esc(x.id)}">빼기</button></li>`).join("")}</ul>` : `<p class="fd-empty">휴무 · 웨이팅에 대비해 같은 도시의 다른 곳을 골라 둘 수 있어요.</p>`}
        ${altCands.length ? `<select class="fd-input fd-input--sm" data-fd-alt-add="${esc(x.id)}" aria-label="대체 맛집 추가"><option value="">대체 맛집 추가</option>${altCands.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}${a.slot && a.slot === x.slot ? " · 같은 시간대" : ""}</option>`).join("")}</select>` : ""}
      </section>

      <section class="fd-sec">
        <h4 class="fd-sec__h">방문 기록</h4>
        <form class="fd-visit" data-fd-visitform="${esc(x.id)}">
          <label class="switch"><input type="checkbox" name="done" role="switch"${v.done || x.status === "visited" ? " checked" : ""}><span class="switch__track" aria-hidden="true"></span><span>방문 완료</span></label>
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
      </section>`;
  }

  // 등록 · 수정 양식 (매장명 · 도시만 필수)
  function editHtml(ed) {
    const x = ed.item || {};
    const r = x.reserve || {};
    const cs = cities();
    const sel = (n, lab, opts, val) => `<label class="fd-f"><span>${lab}</span><select class="fd-input fd-input--sm" name="${n}">${opts.map(([k, l]) => `<option value="${esc(k)}"${String(val == null ? "" : val) === String(k) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    const inp = (n, lab, val, type, extra) => `<label class="fd-f"><span>${lab}</span><input class="fd-input fd-input--sm" name="${n}" type="${type || "text"}" value="${esc(val == null ? "" : val)}" ${extra || ""} autocomplete="off"></label>`;
    const area = (n, lab, val) => `<label class="fd-f fd-f--wide"><span>${lab}</span><textarea class="textarea textarea--sm" name="${n}" maxlength="3000">${esc(val || "")}</textarea></label>`;
    const open = (k) => (ed.part === k ? " open" : "");
    return `
      <form class="fd-edit" data-fd-editform novalidate>
        <div class="fd-sheet__head"><strong>${x.id ? "정보 수정" : "가고 싶은 곳 등록"}${ed.linkKind ? ` · ${esc(ed.linkKind)}` : ""}</strong><button class="fd-btn fd-btn--sm" type="button" data-fd-edit-cancel>취소</button></div>
        ${ed.linkKind && ed.linkKind !== "지도 링크" ? `<p class="fd-hint">링크는 그대로 보관해요. 외부 페이지 내용은 자동으로 가져오지 않으니 매장 정보를 적어 주세요.</p>` : ""}
        <div class="fd-edit__grid">
          ${sel("cityId", "도시 *", cs.length ? cs.map((c) => [c.id, c.name]) : [["", "도시 없음"]], x.cityId)}
          ${inp("name", "매장명 *", x.name, "text", 'maxlength="80" required')}
          ${inp("nameEn", "영문 매장명", x.nameEn)}${inp("nameLocal", "현지어 매장명", x.nameLocal)}
          ${sel("category", "카테고리", CATS, x.category || "food")}${inp("cuisine", "음식 종류", x.cuisine, "text", 'placeholder="예: 라멘, 말차 디저트"')}
          ${inp("address", "주소", x.address)}
          <div class="fd-f fd-f--wide fd-edit__loc"><span>위치</span><span class="fd-hint">${x.lat != null ? `좌표 ${Number(x.lat).toFixed(5)}, ${Number(x.lng).toFixed(5)}` : "위치 없음 · 지도에 표시되지 않아요"}</span><button class="fd-btn fd-btn--sm" type="button" data-fd-geo-addr>주소 · 이름으로 위치 찾기</button>${x.lat != null ? `<button class="fd-link" type="button" data-fd-geo-clear>위치 지우기</button>` : ""}</div>
          ${inp("priceEach", "1인 예상 비용", x.priceEach, "number", 'min="0" step="0.01"')}
          ${sel("currency", "현지 통화", [["", "선택"], ...CURS.map((c) => [c, c])], x.currency || curOf(x.cityId))}
          ${inp("recMenu", "추천 메뉴", x.recMenu)}${sel("slot", "추천 방문 시간대", SLOTS, x.slot)}
          ${sel("priority", "방문 우선순위", PRIOR, x.priority)}${sel("status", "방문 상태", STATUS, x.status || "candidate")}
          ${inp("mapLink", "지도 링크", x.mapLink, "url")}
          ${area("links", "참고 링크 (인스타그램 · 유튜브 · 블로그 · 공식 사이트, 줄마다 하나)", x.links)}
          ${area("memo", "상세 메모", x.memo)}
        </div>
        <details class="fd-more"${open("hours")}><summary>영업 정보</summary><div class="fd-edit__grid">
          ${inp("hours", "영업시간", x.hours)}${inp("closed", "휴무일", x.closed)}${inp("breakTime", "브레이크타임", x.breakTime)}${inp("waiting", "웨이팅 정보", x.waiting, "text", 'placeholder="확인 전이면 비워 두세요"')}
        </div></details>
        <details class="fd-more"${open("reserve")}><summary>예약 정보</summary><div class="fd-edit__grid">
          ${sel("r_need", "예약 필요 여부", NEED, r.need || "unknown")}${sel("r_avail", "예약 가능 여부", AVAIL, r.avail || "unknown")}
          ${sel("r_status", "예약 상태", RSTAT, r.status)}${inp("r_date", "예약 날짜", r.date, "date")}${inp("r_time", "예약 시간", r.time, "time")}
          ${inp("r_number", "예약번호", r.number)}${inp("r_link", "예약 링크", r.link, "url")}${inp("r_cancel", "취소 조건", r.cancel)}
          ${area("r_notes", "방문 시 주의사항", r.notes)}
        </div></details>
        <p class="field__error" data-fd-error role="alert"></p>
        <div class="fd-edit__foot"><button class="fd-btn fd-btn--navy" type="submit">저장</button></div>
      </form>`;
  }

  /* ---------- 지도 (Leaflet) ---------- */
  const LEAF = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
  let leafP = null;
  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (leafP) return leafP;
    leafP = new Promise((ok, no) => {
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = LEAF + "leaflet.css"; document.head.appendChild(css);
      const sc = document.createElement("script"); sc.src = LEAF + "leaflet.js"; sc.onload = () => ok(window.L); sc.onerror = () => { leafP = null; no(new Error("지도를 불러오지 못했어요.")); };
      document.head.appendChild(sc);
    });
    return leafP;
  }

  /* ---------- mount ---------- */
  function mount(root, c) {
    ctx = c;
    const s = st();
    let alive = true, map = null, L = null, pins = null, prog = false;
    const part = (n) => root.querySelector(`[data-fd-part="${n}"]`);
    const paint = (...names) => {
      names.forEach((n) => {
        const el = part(n);
        if (!el) return;
        if (n === "sheet") {
          const h = sheetHtml();
          el.hidden = !h;
          root.querySelector("[data-fd]").classList.toggle("has-sheet", !!h);
          if (el.dataset.for !== String(s.edit ? "edit" : s.sheet)) el.scrollTop = 0;
          el.dataset.for = String(s.edit ? "edit" : s.sheet);
          el.innerHTML = h ? `<div class="fd-sheet__in">${h}</div>` : "";
        } else JJ.motion.swap(el, () => { el.innerHTML = { top: topHtml, find: findHtml, results: resultsHtml, head: headHtml, saved: savedHtml, peek: peekHtml, layers: layersHtml }[n](); });
        JJ.cloud.hydrate(el);
      });
      root.querySelector("[data-fd]").dataset.view = s.view;
    };
    const all = () => { paint("top", "find", "head", "saved", "peek", "sheet"); drawPins(); };
    const openSheet = (id) => { s.sheet = id; s.edit = null; s.sel = { type: "food", id }; paint("sheet", "saved", "peek"); drawPins(); const sh = part("sheet"); if (sh) setTimeout(() => { const b = sh.querySelector("[data-fd-close], [data-fd-edit-cancel]"); if (b) b.focus({ preventScroll: true }); }, 50); };
    const closeSheet = () => { s.sheet = null; s.edit = null; paint("sheet"); };
    const startEdit = (ed) => { s.edit = ed; paint("sheet"); const f = part("sheet").querySelector("input[name=name]"); if (f && !ed.item.name) setTimeout(() => f.focus(), 50); };

    // 일정에서 「맛집 정보」로 들어온 경우 (#trips---sec-food---item-…)
    const q = (ctx.params && ctx.params.query) || {};
    if (q.item && q.item !== s.lastItem) { s.lastItem = q.item; const it = food(q.item); if (it) { s.sheet = it.id; s.sel = { type: "food", id: it.id }; if (it.cityId && s.city !== "all" && s.city !== it.cityId) s.city = it.cityId; } }
    if (s.city !== "all" && !cityOf(s.city)) s.city = "all";
    all();

    /* 지도 */
    const mapEl = root.querySelector("[data-fd-map]");
    const icon = (kind, on) => L.divIcon({ className: "fd-pinwrap", html: `<span class="fd-pin fd-pin--${kind}${on ? " is-sel" : ""}"></span>`, iconSize: [26, 30], iconAnchor: [13, 30] });
    function drawPins() {
      if (!map || !L) return;
      pins.clearLayers();
      const sel = s.sel || {};
      const add = (lat, lng, kind, title, on, fn) => { if (lat == null || lng == null) return; L.marker([lat, lng], { icon: icon(kind, on), title, keyboard: true, zIndexOffset: on ? 1000 : kind === "res" ? 0 : 200 }).on("click", fn).addTo(pins); };
      anchors().forEach((a) => { if (a.pos && s.layers[a.kind]) add(a.pos[0], a.pos[1], a.kind, a.name, sel.type === "anchor" && sel.id === a.key, () => select({ type: "anchor", id: a.key })); });
      s.results.forEach((r, i) => { if (!dupOf({ ...r, cityId: s.city === "all" ? "" : s.city })) add(r.lat, r.lng, "res", r.name, sel.type === "res" && sel.id === i, () => select({ type: "res", id: i })); });
      visible().forEach((x) => {
        const ok = x.status === "confirmed" || x.status === "visited";
        const kind = ok && s.layers.confirmed ? "confirmed" : isCafe(x.category) ? "cafe" : "food";
        if (!s.layers[kind] && !(ok && s.layers.confirmed)) return;
        add(x.lat, x.lng, kind, x.name, sel.type === "food" && sel.id === x.id, () => select({ type: "food", id: x.id }));
      });
    }
    function select(sel, pan) {
      s.sel = sel;
      paint("peek");
      // 목록 쪽 강조 (다시 그리지 않고 클래스만)
      root.querySelectorAll(".fd-res__item.is-sel, .fd-item.is-sel, .fd-gal__item.is-sel").forEach((e) => e.classList.remove("is-sel"));
      const rowEl = sel.type === "res" ? root.querySelector(`[data-fd-res-row="${sel.id}"]`) : sel.type === "food" ? root.querySelector(`[data-fd-item="${CSS.escape(sel.id)}"]`) : null;
      if (rowEl) { rowEl.classList.add("is-sel"); rowEl.scrollIntoView({ block: "nearest" }); }
      drawPins();
      const pos = sel.type === "res" ? s.results[sel.id] : sel.type === "food" ? food(sel.id) : null;
      const p = pos && pos.lat != null ? [pos.lat, pos.lng] : sel.type === "anchor" ? (anchors().find((a) => a.key === sel.id) || {}).pos : null;
      if (map && p && (pan || !map.getBounds().pad(-0.1).contains(p))) { prog = true; map.setView(p, Math.max(map.getZoom(), 15)); }
    }
    async function centerCity() {
      if (!map) return;
      const xs = visible().filter((x) => x.lat != null);
      const cc = cityOf(s.city) || (s.city === "all" && !xs.length ? cities()[0] : null);
      if (!cc && xs.length) { prog = true; map.fitBounds(xs.map((x) => [x.lat, x.lng]), { padding: [30, 30], maxZoom: 15 }); return; }
      if (!cc) return;
      try {
        const p = await geocode(cityKey(cc), cc.country);
        if (!alive || !map) return;
        if (p) { prog = true; map.setView(p, 14); } else JJ.toast("도시 위치를 찾지 못했어요. 지도를 직접 옮겨 주세요.");
      } catch (e) { JJ.toast("위치 검색 서버에 연결하지 못했어요."); }
    }
    (async () => {
      if (!mapEl) return;
      try { L = await loadLeaflet(); } catch (e) { mapEl.innerHTML = `<p class="fd-empty fd-empty--warn">지도를 불러오지 못했어요. 목록 · 검색 · 직접 등록은 그대로 쓸 수 있어요.</p>`; return; }
      if (!alive) return;
      const touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      map = L.map(mapEl, { scrollWheelZoom: false, dragging: !touch || s.full, tap: false, zoomControl: true });
      map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자' }).addTo(map);
      pins = L.layerGroup().addTo(map);
      map.on("click", () => map.scrollWheelZoom.enable()); // 눌러야 휠 확대 (화면 스크롤과 충돌 방지)
      mapEl.addEventListener("mouseleave", () => map && map.scrollWheelZoom.disable());
      map.on("moveend", () => {
        const ce = map.getCenter();
        s.center = [ce.lat, ce.lng]; s.zoom = map.getZoom();
        const here = root.querySelector("[data-fd-here]");
        if (prog) { prog = false; return; }
        if (here) here.hidden = false; // 사용자가 옮겼을 때만 「이 지역에서 검색」 (자동 검색하지 않음)
      });
      prog = true;
      if (s.center) map.setView(s.center, s.zoom || 14); else { map.setView([20, 0], 2); centerCity(); }
      drawPins();
      if (s.sel) select(s.sel, true);
    })();
    const fixMap = () => { if (map) setTimeout(() => map.invalidateSize(), 60); };

    /* 검색 */
    async function search(opts) {
      const o = opts || {};
      if (!map) return JJ.toast("지도를 불러오는 중이에요. 잠시 후 다시 눌러 주세요.");
      if (inflight) return;
      if (Date.now() - lastQuery < 1500) return JJ.toast("잠시 후 다시 눌러 주세요.");
      if (map.getZoom() < 12) { s.resState = "idle"; s.results = []; s.resMsg = "지도가 너무 넓어요. 도시를 고르거나 더 확대한 뒤 검색해 주세요."; paint("results"); return; }
      const b = map.getBounds();
      s.resState = "busy"; s.sel = null; paint("results", "peek");
      inflight = true; lastQuery = Date.now();
      try {
        const out = await overpass({ s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() }, s.cat, s.q || "");
        if (!alive) return;
        const ce = map.getCenter();
        s.results = out.map((r) => ({ ...r, d: km([ce.lat, ce.lng], [r.lat, r.lng]) })).sort((a, b2) => a.d - b2.d).slice(0, 60);
        s.resState = "done";
        s.resMsg = s.results.length ? "" : "이 지역에서는 찾지 못했어요. 지도를 옮기거나 검색어를 바꿔 보고, 없으면 직접 등록해 주세요.";
        const here = root.querySelector("[data-fd-here]"); if (here) here.hidden = true;
      } catch (e) {
        s.results = []; s.resState = "error"; s.resMsg = e.message || "검색하지 못했어요. 직접 등록은 그대로 쓸 수 있어요.";
      } finally { inflight = false; }
      if (!alive) return;
      const box = part("find");
      if (box) { const h = box.querySelectorAll(".fd-box__h")[1]; if (h) h.innerHTML = `검색 결과${s.results.length ? ` <b>${s.results.length}</b>` : ""}`; }
      paint("results"); drawPins();
      if (o.fromKw && window.matchMedia("(max-width: 880px)").matches) { const r = part("results"); if (r) r.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    }

    function saveRes(i) {
      const r = s.results[i];
      if (!r) return;
      const cityId = s.city !== "all" ? s.city : nearestCity(r.lat, r.lng);
      const dup = dupOf({ ...r, cityId });
      if (dup) { JJ.toast("이미 저장한 곳이에요."); return openSheet(dup.id); }
      const who = me();
      const item = T().put(ctx.trip, "food", { cityId, name: r.name, nameLocal: r.nameLocal !== r.name ? r.nameLocal : "", nameEn: r.nameEn, category: r.category, cuisine: r.cuisine, address: r.address, hours: r.hours, lat: r.lat, lng: r.lng, osmId: r.osmId, links: r.site || "", currency: curOf(cityId), status: "candidate", by: who == null ? "" : who, menus: [] });
      JJ.toast("가고 싶은 곳에 저장했어요.");
      paint("top", "head", "saved", "results");
      openSheet(item.id);
    }
    const upd = (id, patch) => { const x = food(id); if (!x) return null; return T().put(ctx.trip, "food", { ...x, ...patch }); };
    const updMenu = (id, mid, fn) => { const x = food(id); if (!x) return; upd(id, { menus: (x.menus || []).map((m) => (m.id === mid ? fn({ ...m }) : m)).filter(Boolean) }); };
    const arm = (el, txt, back) => { if (el.classList.contains("is-armed")) return true; el.classList.add("is-armed"); el.textContent = txt; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = back; }, 4000); return false; };

    const onClick = (e) => {
      const el = e.target.closest("button, a[data-fd-x]");
      if (!el || !root.contains(el) || !el.closest("[data-fd]")) return;
      const d = el.dataset;
      if (d.fdCityTab != null) { s.city = d.fdCityTab; s.results = []; s.resState = "idle"; s.resMsg = ""; s.sel = null; s.near = ""; keepUi(); all(); return centerCity(); }
      if (d.fdKw) { s.q = d.fdKw; const inp = root.querySelector("#fd-q"); if (inp) inp.value = d.fdKw; root.querySelectorAll("[data-fd-kw]").forEach((b) => b.classList.toggle("is-on", b.dataset.fdKw === d.fdKw)); return search({ fromKw: true }); }
      if (d.fdCat) { s.cat = d.fdCat; root.querySelectorAll("[data-fd-cat]").forEach((b) => { b.classList.toggle("is-on", b.dataset.fdCat === s.cat); b.setAttribute("aria-pressed", b.dataset.fdCat === s.cat); }); if (s.q || s.results.length) search(); return; }
      if ("fdHere" in d) return search();
      if ("fdFindToggle" in d) { s.findOpen = !s.findOpen; paint("find"); return; }
      if (d.fdPickRes != null) return select({ type: "res", id: Number(d.fdPickRes) }, true);
      if (d.fdSaveRes != null) return saveRes(Number(d.fdSaveRes));
      if ("fdPeekClose" in d) { s.sel = null; paint("peek"); root.querySelectorAll(".is-sel").forEach((x) => x.classList.remove("is-sel")); return drawPins(); }
      if (d.fdNearGo) { s.near = d.fdNearGo; const a = anchors().find((y) => y.key === d.fdNearGo); if (a && a.pos && map) { prog = true; map.setView(a.pos, 16); setTimeout(search, 300); } return; }
      if ("fdGeoAnchors" in d) {
        const todo = anchors().filter((a) => a.pos === undefined).slice(0, 8);
        el.disabled = true; el.textContent = "위치 찾는 중…";
        (async () => { for (const a of todo) { try { await geocode(a.q, a.cc); } catch (ex) { break; } if (!alive) return; } if (!alive) return; paint("find"); drawPins(); JJ.toast("찾은 위치를 지도에 표시했어요."); })();
        return;
      }
      if (d.fdView) { s.view = d.fdView; keepUi(); paint("head", "saved"); fixMap(); return; }
      if ("fdFilterToggle" in d) { s.filterOpen = !s.filterOpen; return paint("head"); }
      if ("fdFilterReset" in d) { Object.keys(s.filters).forEach((k) => (s.filters[k] = "")); paint("head", "saved"); return drawPins(); }
      if (d.fdOpen) return openSheet(d.fdOpen);
      if (d.fdLocate) { const x = food(d.fdLocate); if (!x) return; if (s.view === "gallery") { s.view = "list"; paint("head", "saved"); fixMap(); } if (window.matchMedia("(max-width: 880px)").matches) { s.sheet = null; paint("sheet"); } select({ type: "food", id: x.id }, true); const w = root.querySelector("[data-fd-mapwrap]"); if (w) w.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
      if ("fdClose" in d) return closeSheet();
      if ("fdFull" in d) { s.full = !s.full; root.querySelector("[data-fd-mapwrap]").classList.toggle("is-full", s.full); el.textContent = s.full ? "지도 닫기" : "크게 보기"; document.documentElement.classList.toggle("fd-noscroll", s.full); if (map) { if (s.full) map.dragging.enable(); else if (window.matchMedia("(pointer: coarse)").matches) map.dragging.disable(); } return fixMap(); }
      if ("fdManual" in d) { const cid = s.city !== "all" ? s.city : (cities()[0] || {}).id || ""; return startEdit({ item: { cityId: cid, currency: curOf(cid), category: s.cat !== "all" ? s.cat : "food", status: "candidate" } }); }
      if (d.fdEdit) { const x = food(d.fdEdit); if (x) startEdit({ item: x, part: d.part || "" }); return; }
      if ("fdEditCancel" in d) { s.edit = null; return paint("sheet"); }
      if ("fdGeoAddr" in d) {
        const f = el.closest("form");
        const cc = cityOf(f.elements.cityId.value);
        const qq = [f.elements.nameLocal.value || f.elements.name.value, f.elements.address.value].filter(Boolean).join(" ");
        if (!qq.trim()) return JJ.toast("매장명이나 주소를 먼저 적어 주세요.");
        el.disabled = true; el.textContent = "찾는 중…";
        (async () => {
          let p = 0;
          try { p = await geocode([qq, cc && cc.name].filter(Boolean).join(" "), cc && cc.country); if (!p && f.elements.address.value) p = await geocode(f.elements.address.value, cc && cc.country); } catch (ex) { JJ.toast("위치 검색 서버에 연결하지 못했어요."); }
          if (!alive || !s.edit) return;
          if (!p) { el.disabled = false; el.textContent = "주소 · 이름으로 위치 찾기"; return JJ.toast("위치를 찾지 못했어요. 지도 링크를 넣거나 나중에 다시 시도해 주세요."); }
          s.edit.item = { ...s.edit.item, ...readEdit(f, true), lat: p[0], lng: p[1] };
          paint("sheet"); JJ.toast("위치를 찾았어요. 저장하면 지도에 표시돼요.");
        })();
        return;
      }
      if ("fdGeoClear" in d) { const f = el.closest("form"); s.edit.item = { ...s.edit.item, ...readEdit(f, true), lat: null, lng: null }; return paint("sheet"); }
      if (d.fdDel) {
        if (!arm(el, "한 번 더 누르면 삭제", "삭제")) { const n = linkedSched(d.fdDel).length + (linkedBudget(d.fdDel) ? 1 : 0); if (n) JJ.toast(`연결된 일정 · 경비 ${n}건은 지우지 않고 남겨 둬요.`); return; }
        const id = d.fdDel;
        T().items(ctx.trip, "foodVotes").filter((v) => v.foodId === id).forEach((v) => T().remove(ctx.trip, "foodVotes", v.id));
        foods().filter((y) => (y.altIds || []).includes(id)).forEach((y) => upd(y.id, { altIds: y.altIds.filter((a) => a !== id) }));
        T().remove(ctx.trip, "food", id);
        s.sheet = null; s.sel = null;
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
        T().put(ctx.trip, "schedule", { date: r.date, start: r.time || "", title: x.name, type: isCafe(x.category) ? "cafe" : "meal", place: x.name, foodId: x.id, memo: r.number ? `예약번호 ${r.number}` : "" });
        return JJ.toast("예약 일시로 일정에 넣었어요.");
      }
    };

    const onChange = (e) => {
      const t = e.target;
      if (!t.closest || !t.closest("[data-fd]")) return;
      const d = t.dataset;
      if ("fdCitySel" in d) { s.city = t.value; s.results = []; s.resState = "idle"; s.resMsg = ""; s.sel = null; s.near = ""; keepUi(); all(); return centerCity(); }
      if ("fdNear" in d) { s.near = t.value; if (!t.value) return; const a = anchors().find((y) => y.key === t.value); if (a && a.pos && map) { prog = true; map.setView(a.pos, 16); setTimeout(search, 300); } return; }
      if ("fdMe" in d) { try { localStorage.setItem("jj.food.me", t.value); } catch (ex) {} paint("top", "sheet"); return; }
      if (d.fdFilter) { s.filters[d.fdFilter] = t.value; paint("head", "saved"); return drawPins(); }
      if ("fdSort" in d) { s.sort = t.value; keepUi(); return paint("saved"); }
      if (d.fdLayer) { s.layers[d.fdLayer] = t.checked; return drawPins(); }
      if (d.fdStatus) { upd(d.fdStatus, { status: t.value }); if (t.value === "confirmed" && !linkedSched(d.fdStatus).length) JJ.toast("방문 확정했어요. 일정 등록은 아래 「일정」에서 따로 해요."); return; }
      if (d.fdMenuWant) return updMenu(d.id, d.fdMenuWant, (m) => ({ ...m, want: t.checked }));
      if (d.fdAltAdd) { if (!t.value) return; const x = food(d.fdAltAdd); return upd(x.id, { altIds: [...(x.altIds || []), t.value] }); }
      if (d.fdSwap) {
        const alt = food(t.value), y = T().get(ctx.trip, "schedule", d.fdSwap);
        if (!alt || !y) return;
        T().put(ctx.trip, "schedule", { ...y, foodId: alt.id, title: alt.name, place: alt.name, type: isCafe(alt.category) ? "cafe" : "meal" }); // 날짜 · 시간은 그대로
        return JJ.toast(`${md(y.date)} 일정을 「${alt.name}」(으)로 바꿨어요. 날짜 · 시간은 그대로예요.`);
      }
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

    // 양식 읽기 (등록 · 수정)
    function readEdit(f, loose) {
      const g = (n) => (f.elements[n] ? f.elements[n].value.trim() : "");
      const num = (n) => (g(n) === "" ? null : Number(g(n)));
      const out = {
        cityId: g("cityId"), name: g("name"), nameEn: g("nameEn"), nameLocal: g("nameLocal"), category: g("category"), cuisine: g("cuisine"),
        address: g("address"), priceEach: num("priceEach"), currency: g("currency"), recMenu: g("recMenu"), slot: g("slot"), priority: g("priority"),
        status: g("status"), mapLink: g("mapLink"), links: g("links"), memo: g("memo"), hours: g("hours"), closed: g("closed"), breakTime: g("breakTime"), waiting: g("waiting"),
        reserve: { need: g("r_need"), avail: g("r_avail"), status: g("r_status"), date: g("r_date"), time: g("r_time"), number: g("r_number"), link: g("r_link"), cancel: g("r_cancel"), notes: g("r_notes") },
      };
      if (!loose) {
        if (!out.name) throw Object.assign(new Error("매장명을 적어 주세요."), { field: "name" });
        if (cities().length && !out.cityId) throw Object.assign(new Error("도시를 골라 주세요."), { field: "cityId" });
        if (out.priceEach != null && (!isFinite(out.priceEach) || out.priceEach < 0)) throw Object.assign(new Error("1인 예상 비용을 확인해 주세요."), { field: "priceEach" });
      }
      return out;
    }

    const onSubmit = (e) => {
      const f = e.target;
      if (!f.closest || !f.closest("[data-fd]")) return;
      e.preventDefault();
      const d = f.dataset;
      if ("fdSearch" in d) { s.q = f.elements.q.value.trim(); root.querySelectorAll("[data-fd-kw]").forEach((b) => b.classList.toggle("is-on", b.dataset.fdKw === s.q)); if (!s.q && s.cat === "all") return JJ.toast("검색어를 넣거나 카테고리를 골라 주세요."); return search(); }
      if ("fdLinkform" in d) {
        const u = f.elements.url.value.trim();
        if (!/^https?:\/\//.test(u)) return JJ.toast("http 로 시작하는 링크를 붙여 넣어 주세요.");
        const p = parseLink(u);
        const cid = s.city !== "all" ? s.city : (cities()[0] || {}).id || "";
        f.reset();
        return startEdit({ linkKind: p.kind, item: { cityId: cid, currency: curOf(cid), category: "food", status: "candidate", name: p.name || "", lat: p.lat != null ? p.lat : null, lng: p.lng != null ? p.lng : null, mapLink: p.kind === "지도 링크" ? u : "", links: p.kind === "지도 링크" ? "" : u } });
      }
      if ("fdEditform" in d) {
        const err = f.querySelector("[data-fd-error]");
        try {
          const base = s.edit.item || {};
          const next = { ...base, ...readEdit(f) };
          if (!next.id) {
            const dup = dupOf(next);
            if (dup) { s.edit = null; JJ.toast("이미 저장한 곳이에요."); return openSheet(dup.id); }
            const who = me();
            next.by = who == null ? "" : who;
            next.menus = [];
          }
          const old = base.id ? food(base.id) : null;
          const saved = T().put(ctx.trip, "food", next);
          // 매장 이름이 바뀌면 연결된 일정의 제목도 따라감 (날짜 · 시간은 건드리지 않음)
          if (old && old.name !== saved.name) linkedSched(saved.id).filter((y) => y.title === old.name).forEach((y) => T().put(ctx.trip, "schedule", { ...y, title: saved.name, place: saved.name }));
          s.edit = null;
          JJ.toast("저장했어요.");
          paint("top", "head", "saved");
          return openSheet(saved.id);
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
        T().put(ctx.trip, "schedule", { date: g("date"), start: g("start"), end, endNextDay: false, stayMin: stay, title: x.name, type: g("type"), place: x.name, foodId: x.id, memo });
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
        upd(x.id, { visit: v, status: v.done ? "visited" : x.status === "visited" ? "confirmed" : x.status });
        const bud = linkedBudget(x.id);
        if (bud && v.spent != null) {
          const foreign = x.currency && x.currency !== "KRW";
          T().put(ctx.trip, "budget", { ...bud, actual: Math.round(foreign && bud.fxRate ? v.spent * bud.fxRate : v.spent), status: "paid", payer: v.payer || bud.payer || "" });
        }
        return JJ.toast("방문 기록을 저장했어요.");
      }
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (s.full) { const b = root.querySelector("[data-fd-full]"); if (b) b.click(); return; }
      if (s.sheet || s.edit) closeSheet();
    };
    // 데이터가 바뀌면 (내 저장 · 상대방 저장 · 동기화) 지도는 그대로 두고 목록 · 상세만 다시 그림
    const onData = () => {
      if (s.edit) { paint("top", "head", "saved"); drawPins(); return; } // 입력 중인 양식은 건드리지 않음
      const sh = part("sheet"), y = sh ? sh.scrollTop : 0;
      const ae = document.activeElement, keep = ae && sh && sh.contains(ae) && ae.matches("input:not([type=checkbox]), textarea, select") ? ae.name : null;
      if (keep) { paint("top", "head", "saved"); drawPins(); return; } // 상세 패널에서 입력 중이면 그 부분은 다음에
      paint("top", "head", "saved", "sheet", "peek"); drawPins();
      const sh2 = part("sheet"); if (sh2) sh2.scrollTop = y;
    };
    const onSync = () => paint("top");
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    root.addEventListener("submit", onSubmit);
    document.addEventListener("keydown", onKey);
    document.addEventListener("jj:travel", onData);
    document.addEventListener("jj:travel-sync", onSync);
    return () => {
      alive = false;
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      root.removeEventListener("submit", onSubmit);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("jj:travel", onData);
      document.removeEventListener("jj:travel-sync", onSync);
      document.documentElement.classList.remove("fd-noscroll");
      s.full = false;
      if (map) { map.remove(); map = null; }
    };
  }

  /* ---------- render (honeymoon.js 의 본문 자리) ---------- */
  function render(c) {
    ctx = c;
    const s = st();
    if (!cities().length && !foods().length) {
      return `<div class="fd" data-fd data-view="list"><p class="fd-empty fd-empty--big">여행장소에서 여행할 도시를 먼저 등록해 주세요. 도시를 기준으로 맛집을 찾아요.</p><p><a class="fd-btn" href="${esc(ctx.link("places"))}">여행장소으로 가기</a> <button class="fd-btn" type="button" data-fd-manual>매장 직접 등록</button></p><div class="fd-sheet" data-fd-part="sheet" hidden></div></div>`;
    }
    return `
      <div class="fd" data-fd data-view="${esc(s.view)}">
        <div class="fd-top" data-fd-part="top"></div>
        <div class="fd-grid">
          <aside class="fd-find" data-fd-part="find" aria-label="맛집 찾기"></aside>
          <section class="fd-main" aria-label="지도와 가고 싶은 곳">
            <div class="fd-main__head" data-fd-part="head"></div>
            <div class="fd-mapwrap" data-fd-mapwrap>
              <div class="fd-map" data-fd-map role="region" aria-label="맛집 지도"></div>
              <button class="fd-btn fd-btn--sm fd-btn--navy fd-here" type="button" data-fd-here hidden>이 지역에서 검색</button>
              <button class="fd-btn fd-btn--sm fd-fullbtn" type="button" data-fd-full>크게 보기</button>
              <div class="fd-layers" data-fd-part="layers">${layersHtml()}</div>
              <div class="fd-peek" data-fd-part="peek" aria-live="polite"></div>
            </div>
            <div class="fd-saved" data-fd-part="saved"></div>
          </section>
        </div>
        <div class="fd-sheet" data-fd-part="sheet" hidden role="dialog" aria-label="장소 상세"></div>
      </div>`;
  }

  // 일정관리에서 연결된 맛집을 바로 보여 줄 때 (매장 정보는 맛집 데이터 하나를 참조)
  function brief(tripId, id) {
    const x = T().get(tripId, "food", id);
    if (!x) return null;
    const r = x.reserve || {};
    const total = menuTotal(x);
    return {
      name: x.name, address: x.address, image: x.image,
      reserve: r.status === "done" ? ["예약 완료", r.time, r.number ? `번호 ${r.number}` : ""].filter(Boolean).join(" ") : r.need === "yes" ? "예약 필요" : "",
      menus: (x.menus || []).filter((m) => m.want).map((m) => m.name).slice(0, 4).join(", "),
      total: total ? fmt(total, x.currency) : "",
      directions: directions(x),
    };
  }

  return { render, mount, brief, CURS };
})();
