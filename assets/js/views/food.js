/**
 * 여행 계획 › 맛집탐방 — 여행 도시의 맛집 · 카페를 Google Maps 에서 찾아 가고 싶은 곳에 모으고 일정 · 예산과 연결
 * ---------------------------------------------------------
 * 탭(2026-11-29): 개요 | 맛집 검색 | 가고 싶은 맛집 | 가고 싶은 카페. 들어오면 항상 개요. 네 화면은 같은 food 자료를 걸러 보여 줄 뿐 따로 저장하지 않음
 *   맛집 검색(PC): 조금 내리면 자동 정렬(docked) — 메뉴를 지나 한 줄 도구 + 목록 60% · 지도 40%(최대 600px)가 화면에 맞고 목록만 스크롤, 위로 올리면 처음 화면으로. 값은 tune() 이 화면 높이에서 계산
 *   스크롤(PC, 다른 탭): 여행 메뉴 · 탭은 내리면 흘러가고 올리면 다시 나타남(mode free / up). 검색 줄이 지나가면 한 줄 도구(.fd-slim)만 고정 — 겹쳐 뜨는 층이라 본문 높이는 바뀌지 않음
 *   개요      : 나라 · 도시 카드(여행장소의 사진) → 고른 도시의 「가고 싶은 맛집 | 가고 싶은 카페」. 저장된 자체 데이터만 — Google 을 전혀 부르지 않음
 *   가고 싶은 맛집 · 카페 : 저장 목록 관리(필터 · 정렬 · 상세 · 수정 · 삭제 · 방문 상태). 자체 데이터만
 *   맛집 검색 : 위 줄(도시 · 검색 55 | API 사용량 45) + 왼쪽 60% 목록 · 오른쪽 40% 지도. Google 요청은 검색을 실행할 때만(버튼 · Enter · 이 지역에서 검색)
 *               지도도 첫 검색 때 만들고 다시 씀. 결과 선택 · 저장 · 상세는 그 검색에서 받은 정보만. 새 Google 호출을 다른 곳에 넣지 말 것
 *   맛집/카페 구분은 category (cafe · dessert · bakery 가 카페, 나머지는 맛집). 저장할 때 Google 매장 유형으로 나누고 사용자가 바꿀 수 있음
 *   방문 예정은 저장하지 않고 일정(foodId)에서 계산. 검색 결과 · 매장 상세는 목록 위에 겹쳐 뜸, 수정은 <dialog>
 *   그림  : 저장한 매장은 사진 대신 대표 메뉴 일러스트(menu-art.js). art 는 사용자가 고른 것, artAuto 는 저장할 때 정한 것. 사용자가 올린 사진(image)은 상세의 「내 사진」에만
 * 데이터 (JJ.travel, 여행마다 따로)
 *   food      : 맛집 · 카페 한 곳 { id, cityId, placeId, name, category, cuisine, image, lat, lng, geoAt, geoQ, addedAt, status, priceEach, currency, menus[], reserve{}, visit{}, altIds[], ... }
 *               placeId(Google Place ID)만 저장하고 별점 · 리뷰 수 · 소개 · 주소는 저장하지 않음(검색한 화면의 메모리에만)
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
  const TABS = [["over", "개요", "개요"], ["search", "맛집 검색", "검색"], ["food", "가고 싶은 맛집", "맛집"], ["cafe", "가고 싶은 카페", "카페"]]; // 셋째는 휴대폰의 짧은 이름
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
      tab: "over", city: "", view: ["list", "map", "gallery"].includes(saved.view) ? saved.view : "list", q: "",
      results: [], resCity: "", resState: "idle", resMsg: "", panel: false, linkFor: "", sel: null, sheet: null, edit: null,
      filters: { status: "", cuisine: "" }, sort: SORTS.some(([k]) => k === saved.sort) ? saved.sort : "recent",
      leave: 0, layers: { food: true, cafe: true, sight: true, stay: true }, openSecs: {}, full: false, lastItem: null, note: "",
    };
    return S[ctx.trip];
  }
  const keepUi = () => { const s = st(); try { localStorage.setItem(UI_KEY + ctx.trip, JSON.stringify({ view: s.view, sort: s.sort })); } catch (e) {} };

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
    const g = live() && info(x);
    if (g && g.lat != null) return [g.lat, g.lng];
    return x.lat != null && fresh(x) ? [x.lat, x.lng] : null;
  }
  // 음식 · 매장 종류: 개요는 저장한 값만
  const kindText = (x) => x.cuisine || (live() && (info(x) || {}).type) || catLabel(x.category);
  const live = () => st().tab === "search"; // Google 에서 받은 정보(메모리)를 쓰는 화면
  // 도시가 정해지지 않은(여행장소에서 지운) 매장 — 개요에서만 「도시 미정」으로
  const strays = () => foods().filter((x) => !cityOf(x.cityId));
  const listTab = () => { const t = st().tab; return t === "food" || t === "cafe" ? t : ""; }; // 저장 목록 화면
  const inTab = (x) => { const t = listTab(); return !t || isCafe(x.category) === (t === "cafe"); };
  // 지금 고른 도시 (없으면 여행 순서의 첫 도시, 목록 화면은 전체)
  function cur() {
    const s = st(), some = !live() && strays().length > 0;
    if (cityOf(s.city) || (s.city === "none" && some)) return s.city;
    return listTab() ? "all" : cities().length ? cities()[0].id : some ? "none" : "";
  }
  const inCity = (id) => (id === "all" ? foods() : id === "none" ? strays() : foods().filter((x) => x.cityId === id));
  const scope = () => inCity(cur()).filter(inTab);
  const searchCity = () => cityOf(cur());

  // 필터 · 정렬 (별점이 없는 곳은 임의로 채우지 않고 맨 뒤로)
  function visible() {
    const s = st(), f = s.filters;
    let xs = scope();
    if (f.status) xs = xs.filter((x) => statusOf(x) === f.status);
    if (f.cuisine) xs = xs.filter((x) => kindText(x) === f.cuisine);
    const recent = (a, b) => (b.order || 0) - (a.order || 0);
    const num = (k) => (a, b) => { const x = (info(a) || {})[k], y = (info(b) || {})[k]; return x == null && y == null ? 0 : x == null ? 1 : y == null ? -1 : y - x; };
    const by = { rating: num("rating"), count: num("count"), name: (a, b) => String(a.name).localeCompare(String(b.name), "ko") }[live() || s.sort === "name" ? s.sort : "recent"] || recent;
    return xs.slice().sort((a, b) => by(a, b) || recent(a, b));
  }

  /* ---------- 이미지 ---------- */
  const imgTag = (im, alt, cls) => {
    if (!im) return "";
    return im.driveId
      ? `<img class="photo__drive ${cls || ""}" data-drive-id="${esc(im.driveId)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="${cls || ""}" src="${esc(im.src || "")}" alt="${esc(alt)}" loading="lazy">`;
  };
  // 저장한 매장의 그림: 사진 대신 대표 메뉴 일러스트
  const A = JJ.menuArt;
  const art = (x, cls) => A.tile(A.of(x), cls);
  // 대표 메뉴 고르기: 자동 추천이 맨 위, 매장의 쪽(맛집 · 카페)을 먼저
  function artOpts(x) {
    const gs = isCafe(x.category) ? [["cafe", "카페"], ["food", "맛집"]] : [["food", "맛집"], ["cafe", "카페"]];
    return `<option value="">자동 추천: ${esc(A.label(A.auto(x)))}</option>${gs.map(([g, l]) => `<optgroup label="${l}">${A.list(g).map(([k, n]) => `<option value="${k}"${x.art === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</optgroup>`).join("")}`;
  }
  const shrink = (file, max) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.8)); }; im.onerror = no; im.src = r.result; }; r.onerror = no; r.readAsDataURL(file); });
  async function upload(file, max) {
    if (JJ.cloud.enabled) { const ph = await JJ.cloud.uploadPhoto(file); return { driveId: ph.thumb || ph.id, fullId: ph.id, source: "upload", title: file.name }; }
    return { src: await shrink(file, max), source: "upload", title: file.name }; // 미리보기: 이 브라우저에만
  }
  // ★ 4.7 (856) — 이번에 검색한 매장만 (저장 · 조회하지 않음)
  function rate(pid) {
    const g = live() && pid && P.info(pid);
    if (!g) return "";
    return `<span class="fd-rate">${g.rating == null ? "<small>별점 없음</small>" : `<i aria-hidden="true">★</i><b>${g.rating.toFixed(1)}</b>${g.count != null ? `<small>(${g.count.toLocaleString("ko-KR")})</small>` : ""}`}${g.closed ? `<em>${g.closed}</em>` : ""}</span>`;
  }
  const GM = `<span class="fd-gm" translate="no">Google Maps</span>`; // 출처 표시 (번역 · 변경하지 않음)

  /* ---------- 지도 링크 (API 호출 없음) ---------- */
  const gmaps = (x) => {
    if (x.uri) return x.uri; // 검색 결과 (저장한 매장은 Place ID 로 만든 주소)
    const u = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.nameLocal || x.name, x.placeId ? "" : x.address, x.placeId ? "" : (cityOf(x.cityId) || {}).name].filter(Boolean).join(" "))}`;
    return x.placeId ? `${u}&query_place_id=${encodeURIComponent(x.placeId)}` : x.mapLink || u;
  };
  const directions = (x) => {
    const p = x.placeId ? null : posOf(x);
    const u = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p ? p.join(",") : [x.nameLocal || x.name, x.address].filter(Boolean).join(" "))}`;
    return x.placeId ? `${u}&destination_place_id=${encodeURIComponent(x.placeId)}` : u;
  };
  const cityKey = (c) => [c.region && c.region !== c.name ? `${c.region} ${c.name}` : c.en || c.name, c.country].filter(Boolean).join(", ");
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
    return T().collSync && T().collSync("food") === "unsupported" ? `<p class="fd-note">서버 업데이트 전이라 맛집 자료는 이 기기에만 저장돼요. 업데이트되면 자동으로 드라이브에 올라가요.</p>` : "";
  }
  function tabsHtml() {
    const s = st();
    return TABS.map(([k, l, s2]) => `<button class="fd-tab${s.tab === k ? " is-active" : ""}" type="button" role="tab" aria-selected="${s.tab === k}" data-fd-tab="${k}">${l === s2 ? l : `<span class="tl-l">${l}</span><span class="tl-s">${s2}</span>`}</button>`).join("");
  }
  const flag = (cc) => (cc && JJ.geo ? JJ.geo.flag(cc) : "");
  const countryName = (cc) => { const c = cc && JJ.geo && JJ.geo.country(cc); return c ? c.ko : cc || ""; };

  /* ---------- 개요 (자체 데이터만) ---------- */
  const split = (id) => { const xs = inCity(id); return { food: xs.filter((x) => !isCafe(x.category)), cafe: xs.filter((x) => isCafe(x.category)) }; };
  function citiesHtml() {
    const groups = [], now = cur();
    cities().forEach((c) => { const g = groups.find((y) => y.cc === c.country && y.region === (c.region || "")); if (g) g.list.push(c); else groups.push({ cc: c.country, region: c.region || "", list: [c] }); });
    if (strays().length) groups.push({ cc: "", list: [{ id: "none", name: "도시 미정" }] });
    return `
      <div class="fd-box__h"><h3>여행 도시</h3><span>${cities().length}개 도시</span></div>
      <div class="fd-ctrys">${groups.map((g) => `
        <section class="fd-ctry${g.list.length > 1 ? " fd-ctry--wide" : ""}">
          <h4 class="fd-ctry__h">${g.region ? "" : flag(g.cc)}<span>${esc(g.region ? g.region : g.cc ? countryName(g.cc) : g.list[0].id === "none" ? "기타" : "국가 미정")}</span></h4>
          <ul class="fd-ccs" role="list">${g.list.map((c) => {
            const n = split(c.id), on = c.id === now;
            return `<li><button class="fd-cc${on ? " is-active" : ""}" type="button" data-fd-city-tab="${esc(c.id)}" aria-pressed="${on}">${c.id === "none" ? '<span class="fd-cc__img geo-noimg" aria-hidden="true"></span>' : ctx.cityImg(c.id, "fd-cc__img")}<span class="fd-cc__row"><span class="fd-cc__txt"><b>${esc(c.name)}</b><span class="fd-cc__n">맛집 ${n.food.length} · 카페 ${n.cafe.length}</span></span><i class="fd-cc__on" aria-hidden="true"></i></span></button></li>`;
          }).join("")}</ul>
        </section>`).join("")}</div>`;
  }
  // 고른 도시의 제목 + 저장한 장소 수 (맛집 + 카페)
  function overheadHtml() {
    const id = cur(), c = cityOf(id);
    return `<div class="fd-over__h"><div><h3>${c && !c.region ? flag(c.country) : ""}<span>${esc(c ? c.name : "도시 미정")}</span></h3><p>가고 싶은 장소</p></div><p class="fd-over__n"><span>저장한 장소</span><b>${inCity(id).length}</b></p></div>`;
  }
  // 빈 목록 표시 (식기 · 커피잔)
  const NONE_ICON = {
    food: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v5a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21v-7M17 14c-1.7 0-2.5-1.6-2.5-5s1-6 2.5-6z"/></svg>',
    cafe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v2.5M12.5 3v2.5"/></svg>',
  };
  function overHtml() {
    const s = st(), id = cur(), n = split(id), where = (cityOf(id) || { name: "도시 미정" }).name;
    const card = (x) => `
      <li class="fd-item${s.sheet === x.id ? " is-sel" : ""}" data-fd-item="${esc(x.id)}">
        <button class="fd-item__open" type="button" data-fd-open="${esc(x.id)}">
          ${art(x, "fd-item__cover")}
          <span class="fd-item__body">
            <span class="fd-item__name">${esc(x.name)}</span>
            <span class="fd-item__sub">${esc([kindText(x), where].join(" · "))}</span>
          </span>
        </button>
        <div class="fd-item__side">${visitsHtml(x)}${stBtn(x)}<button class="fd-mini" type="button" data-fd-open="${esc(x.id)}" aria-label="${esc(x.name)} 상세보기">상세보기</button></div>
      </li>`;
    const col = (k, title) => {
      const xs = n[k].slice().sort((a, b) => (b.order || 0) - (a.order || 0));
      const body = xs.length ? `<ul class="fd-list" role="list">${xs.map(card).join("")}</ul>` : `<div class="fd-col__none">${NONE_ICON[k]}<p>아직 저장한 ${k === "cafe" ? "카페가" : "맛집이"} 없어요.<br>맛집 검색에서 장소를 찾아보세요.</p></div>`;
      return `<section class="fd-col fd-col--${k}" aria-label="${title}"><h4 class="fd-col__h"><span>${title}</span><b>${xs.length}</b></h4><div class="fd-col__b">${body}</div></section>`;
    };
    return col("food", "가고 싶은 맛집") + col("cafe", "가고 싶은 카페");
  }

  /* ---------- 맛집 검색 ---------- */
  // 고를 수 있는 도시: 검색은 여행 도시만, 목록 화면은 전체 · 도시 미정까지
  function cityOpts() {
    const n = (id) => inCity(id).filter(inTab).length;
    return [...(listTab() ? [{ id: "all", name: "전체" }] : []), ...cities(), ...(listTab() && strays().some(inTab) ? [{ id: "none", name: "도시 미정" }] : [])].map((c) => ({ id: c.id, name: c.name, flag: flag(c.country), n: n(c.id) }));
  }
  function pickHtml() {
    const now = cur();
    return cityOpts().map((c) => `<button class="fd-city${c.id === now ? " is-active" : ""}" type="button" data-fd-city-tab="${esc(c.id)}" aria-pressed="${c.id === now}">${c.flag}<span>${esc(c.name)}</span><b>${c.n}</b></button>`).join("");
  }
  const askText = () => { const c = searchCity(); return c ? `${c.name}에서 매장명 · 음식 검색` : "여행장소에서 도시를 먼저 등록해 주세요"; };
  // 스크롤했을 때의 한 줄 도구: 도시 + (검색 | 필터)
  function slimHtml() {
    const s = st(), now = cityOpts().find((c) => c.id === cur()) || { name: "도시", flag: "" };
    const city = `<button class="fd-slim__city" type="button" data-fd-citymenu aria-haspopup="listbox" aria-expanded="false" aria-label="도시 선택">${now.flag}<span>${esc(now.name)}</span></button>`;
    if (listTab()) return `${city}<div class="fd-slim__flt">${filtersHtml()}</div><span class="fd-slim__n">${visible().length}곳</span>`;
    return `${city}
      <form class="fd-search" data-fd-search role="search">
        <label class="visually-hidden" for="fd-q2">매장명 · 음식 검색</label>
        <input class="fd-input" id="fd-q2" name="q" type="search" value="${esc(s.typed != null ? s.typed : s.q)}" maxlength="80" placeholder="${esc(askText())}" autocomplete="off" enterkeyhint="search">
        <button class="fd-btn fd-btn--navy" type="submit">검색</button>
      </form>`;
  }
  function slimUseHtml() {
    const s = st(), x = P.usage("search");
    const one = (l, v, max) => `<span class="fd-meter${lvl(v, max)}">${l} <span class="fd-meter__n"><b>${v.toLocaleString("ko-KR")}</b><small>/${max.toLocaleString("ko-KR")}</small></span></span>`;
    const text = x ? one("오늘", x.day, x.dayLimit) + one("월간", x.month, x.monthLimit) : `<span>${P.usageError() ? "사용량 확인 실패" : "사용량 확인 중"}</span>`;
    return `<button class="fd-slim__use" type="button" data-fd-usepop aria-expanded="${!!s.usePop}" aria-label="API 사용량 전체 보기">${text}</button><div class="fd-usepop"${s.usePop ? "" : " hidden"}>${usageHtml()}</div>`;
  }
  function findHtml() {
    const s = st(), target = s.linkFor && food(s.linkFor);
    return `
      <form class="fd-search" data-fd-search role="search">
        <label class="visually-hidden" for="fd-q">매장명 · 음식 검색</label>
        <input class="fd-input" id="fd-q" name="q" type="search" value="${esc(s.typed != null ? s.typed : s.q)}" maxlength="80" placeholder="${esc(askText())}" autocomplete="off" enterkeyhint="search">
        <button class="fd-btn fd-btn--navy" type="submit">검색</button>
      </form>
      ${target ? `<p class="fd-linkfor">「${esc(target.name)}」에 연결할 매장을 검색하세요. <button class="fd-link" type="button" data-fd-link-cancel>연결 취소</button></p>` : ""}`;
  }

  // API 사용량: 항목마다 오늘 · 이번 달을 늘 보여 줌
  const pctOf = (n, max) => (max ? Math.min(100, (n / max) * 100) : 0);
  const lvl = (n, max) => { const p = pctOf(n, max); return p >= 100 ? " is-full" : p >= 90 ? " is-90" : p >= 80 ? " is-80" : ""; };
  function usageHtml() {
    if (!P.usage("search")) return `<p class="fd-usage__t">API 사용량</p><p class="fd-usage__msg">${P.usageError() ? '확인하지 못해 검색을 멈췄어요. <button class="fd-link" type="button" data-fd-usage-retry>다시 확인</button>' : "확인 중…"}</p>`;
    const n = (v) => v.toLocaleString("ko-KR");
    const cell = (lab, v, max) => `<td class="fd-meter${lvl(v, max)}"><span class="fd-meter__n"><b>${n(v)}</b><small>/ ${n(max)}</small></span><span class="fd-meter__bar" role="progressbar" aria-label="${lab}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${v}"><i style="width:${pctOf(v, max)}%"></i></span></td>`;
    return `<table class="fd-utable"><caption class="visually-hidden">Google Maps API 사용량 (두 사람 합산)</caption><thead><tr><th scope="col">API 사용량</th><th scope="col">오늘</th><th scope="col">이번 달</th></tr></thead><tbody>${["load", "search", "detail", "photo", "geo"].map((k) => { const u = P.usage(k); return u ? `<tr data-fd-u="${k}"><th scope="row">${P.NAME[k]}${P.reached(k) === "month" ? '<em class="fd-usage__stop">사용 중단</em>' : ""}</th>${cell(P.NAME[k] + " 오늘", u.day, u.dayLimit)}${cell(P.NAME[k] + " 이번 달", u.month, u.monthLimit)}</tr>` : ""; }).join("")}</tbody></table>`;
  }

  // 저장: Google 매장 유형으로 맛집 · 카페를 정함 → 저장한 뒤 바로 바꿀 수 있음
  const kindSeg = (x) => `<span class="fd-kind" role="group" aria-label="${esc(x.name)} 분류">${[["food", "맛집"], ["cafe", "카페"]].map(([k, l]) => { const on = isCafe(x.category) === (k === "cafe"); return `<button class="${on ? "is-on" : ""}" type="button" data-fd-kind="${k}" data-id="${esc(x.id)}" aria-pressed="${on}">${l}</button>`; }).join("")}</span>`;
  const saveBtn = (pid, r) => `<button class="fd-btn fd-btn--sm fd-btn--butter" type="button" data-fd-save-res="${esc(pid)}">+ 가고 싶은 ${isCafe(r.category) ? "카페" : "맛집"}</button>`;
  // 검색 결과 (왼쪽 열 위에 겹쳐 뜸)
  function resultsHtml() {
    const s = st();
    if (!s.panel) return "";
    const c = cityOf(s.resCity), target = s.linkFor && food(s.linkFor);
    const head = `<div class="fd-pane__head"><h3>${target ? `「${esc(target.name)}」 연결할 매장` : `${c ? `${esc(c.name)} · ` : ""}${esc(s.q)}`}${s.resState === "done" && s.results.length ? ` <b>${s.results.length}</b>` : ""}</h3><button class="fd-btn fd-btn--sm" type="button" data-fd-panel-close>닫기</button></div>`;
    const msg = (t, warn) => `${head}<div class="fd-pane__body"><p class="fd-empty${warn ? " fd-empty--warn" : ""}">${esc(t)}</p></div>`;
    if (s.resState === "busy") return msg("Google Maps에서 찾는 중…");
    if (s.resState === "error") return msg(s.resMsg, true);
    if (!s.results.length) return msg("찾은 매장이 없어요. 다른 검색어로 찾아 보세요.");
    return `${head}<div class="fd-pane__body"><ul class="fd-res" role="list">${s.results.map((pid, i) => {
      const r = P.info(pid);
      if (!r) return "";
      const saved = dupOf({ ...r, cityId: s.resCity });
      const on = s.sel && s.sel.type === "res" && s.sel.id === pid;
      const act = target ? `<button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-link-res="${esc(pid)}">이 매장으로 연결</button>`
        : saved ? `<button class="fd-btn fd-btn--sm is-done" type="button" disabled>저장 완료</button>${kindSeg(saved)}` : saveBtn(pid, r);
      return `<li class="fd-card fd-card--text${on ? " is-sel" : ""}" data-fd-res-row="${esc(pid)}">
        <button class="fd-card__img" type="button" data-fd-pick-res="${esc(pid)}" aria-label="${esc(r.name)} 지도에서 보기"><i class="fd-card__no">${i + 1}</i></button>
        <div class="fd-card__body">
          <button class="fd-card__name" type="button" data-fd-pick-res="${esc(pid)}">${esc(r.name)}</button>
          <p class="fd-card__line">${rate(pid)}<span>${esc(r.type || catLabel(r.category))}</span></p>
          ${r.intro ? `<p class="fd-card__intro">${esc(r.intro)}</p>` : ""}
          ${r.area ? `<p class="fd-card__sub">${esc(r.area)}</p>` : ""}
          <div class="fd-card__acts">${act}<a class="fd-btn fd-btn--sm" href="${esc(gmaps(r))}" target="_blank" rel="noopener">Google Maps에서 열기</a></div>
        </div>
      </li>`;
    }).join("")}</ul><p class="fd-src">${GM}</p></div>`;
  }
  const vw = () => (listTab() && st().view === "map" ? "list" : st().view); // 목록 화면에는 지도가 없음
  function filtersHtml() {
    const s = st(), f = s.filters, all = scope();
    const sorts = SORTS.filter(([k]) => k === "recent" || k === "name" || (live() && (k === s.sort || all.some((x) => info(x))))); // 별점순은 이번에 검색해 별점을 아는 곳이 있을 때만
    const kinds = [...new Set(all.map(kindText).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
    if (f.cuisine && !kinds.includes(f.cuisine)) kinds.push(f.cuisine);
    const opts = (xs, v) => xs.map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("");
    return `<select class="fd-input fd-input--sm" data-fd-sort aria-label="정렬">${opts(sorts, s.sort)}</select>
        <select class="fd-input fd-input--sm" data-fd-filter="status" aria-label="방문 상태">${opts([["", "상태 전체"], ...STATUS], f.status)}</select>
        <select class="fd-input fd-input--sm" data-fd-filter="cuisine" aria-label="음식 종류">${opts([["", "종류 전체"], ...kinds.map((k) => [k, k])], f.cuisine)}</select>`;
  }
  function headHtml() {
    const s = st(), views = [["list", "목록"], ...(live() ? [["map", "지도"]] : []), ["gallery", "갤러리"]];
    return `
      <div class="fd-head">
        <h3 class="fd-head__h">${listTab() ? TABS.find(([k]) => k === s.tab)[1] : "가고 싶은 곳"} <b>${visible().length}</b></h3>
        <div class="fd-views" role="tablist" aria-label="보기 방식">${views.map(([k, l]) => `<button class="fd-view${vw() === k ? " is-on" : ""}" type="button" role="tab" aria-selected="${vw() === k}" data-fd-view="${k}">${l}</button>`).join("")}</div>
      </div>
      <div class="fd-filters">${filtersHtml()}</div>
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
    if (!foods().some(inTab)) return `<p class="fd-empty fd-empty--big">아직 저장한 ${s.tab === "cafe" ? "카페가" : s.tab === "food" ? "맛집이" : "곳이"} 없어요.${listTab() ? " 맛집 검색에서 찾아 저장해 보세요." : ""}</p>`;
    if (!xs.length) return `<p class="fd-empty fd-empty--big">${s.filters.status || s.filters.cuisine ? "조건에 맞는 곳이 없어요." : "이 도시에 저장한 곳이 없어요."}</p>`;
    const sel = (x) => (s.sel && s.sel.type === "food" && s.sel.id === x.id ? " is-sel" : "");
    const anyG = live() && xs.some((x) => info(x)) ? `<p class="fd-src">${GM}</p>` : "";
    const line = (x) => [kindText(x), cur() === "all" ? (cityOf(x.cityId) || {}).name || "도시 미정" : ""].filter(Boolean).join(" · ");
    const area = (x) => (live() && (info(x) || {}).area) || x.address || "";
    if (vw() === "gallery") return `<ul class="fd-gal" role="list">${xs.map((x) => `
      <li class="fd-gal__item${sel(x)}" data-fd-item="${esc(x.id)}"><button class="fd-gal__btn" type="button" data-fd-open="${esc(x.id)}">
        ${art(x, "fd-gal__img")}
        <span class="fd-gal__body"><b>${esc(x.name)}</b>${rate(x.placeId)}<span class="fd-gal__line">${esc(line(x))}</span>${stInner(statusOf(x))}</span>
      </button>${visitsHtml(x)}</li>`).join("")}</ul>${anyG}`;
    return `<ul class="fd-list" role="list">${xs.map((x) => `
      <li class="fd-item${sel(x)}" data-fd-item="${esc(x.id)}">
        <button class="fd-item__open" type="button" data-fd-open="${esc(x.id)}">
          ${art(x, "fd-item__cover")}
          <span class="fd-item__body">
            <span class="fd-item__name">${esc(x.name)}</span>
            ${rate(x.placeId)}
            <span class="fd-item__sub" data-fd-line="${esc(x.id)}">${esc([line(x), area(x)].filter(Boolean).join(" · "))}</span>
            ${listTab() && x.memo ? `<span class="fd-item__sub">${esc(x.memo)}</span>` : ""}
          </span>
        </button>
        ${visitsHtml(x)}<div class="fd-item__side">${stBtn(x)}<span class="fd-item__acts"><button class="fd-mini" type="button" data-fd-edit="${esc(x.id)}">수정</button><button class="fd-mini" type="button" data-fd-del="${esc(x.id)}">삭제</button></span></div>
      </li>`).join("")}</ul>${anyG}`;
  }
  const md = (iso) => { if (!iso) return ""; const [, m, d] = iso.split("-").map(Number); return `${m}.\u00a0${d}.`; }; // 날짜 가운데서 줄이 바뀌지 않게

  function layersHtml() {
    const s = st(), known = new Set(anchors().filter((a) => a.pos).map((a) => a.kind)); // 관광지 · 숙소는 위치를 이미 아는 것이 있을 때만 (새로 찾지 않음)
    return [["food", "맛집"], ["cafe", "카페"], ["sight", "관광지"], ["stay", "숙소"]].filter(([k]) => k === "food" || k === "cafe" || known.has(k)).map(([k, l]) => `<label class="fd-layer"><input type="checkbox" data-fd-layer="${k}"${s.layers[k] ? " checked" : ""}><i class="fd-dot fd-dot--${k}" aria-hidden="true"></i>${l}</label>`).join("");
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
      return `<div class="fd-peek__card fd-peek__card--text">${x9}<div><p class="fd-peek__name">${esc(r.name)}</p>${rate(r.placeId)}<p class="fd-peek__sub">${esc(r.type)}</p>
        <div class="fd-peek__acts">${s.linkFor ? `<button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-link-res="${esc(r.placeId)}">이 매장으로 연결</button>` : saved ? `<button class="fd-btn fd-btn--sm" type="button" data-fd-open="${esc(saved.id)}">저장 완료 · 상세</button>` : saveBtn(r.placeId, r)}<a class="fd-btn fd-btn--sm" href="${esc(gmaps(r))}" target="_blank" rel="noopener">Google Maps에서 열기</a></div></div></div>`;
    }
    if (s.sel.type === "food") {
      const x = food(s.sel.id);
      if (!x) return "";
      return `<div class="fd-peek__card">${x9}${art(x, "fd-peek__img")}<div><p class="fd-peek__name">${esc(x.name)}</p>${rate(x.placeId)}<p class="fd-peek__sub">${esc(kindText(x))} ${stInner(statusOf(x))}</p>
        <div class="fd-peek__acts"><button class="fd-btn fd-btn--sm fd-btn--navy" type="button" data-fd-open="${esc(x.id)}">상세 보기</button><a class="fd-btn fd-btn--sm" href="${esc(gmaps(x))}" target="_blank" rel="noopener">Google Maps에서 열기</a><a class="fd-btn fd-btn--sm" href="${esc(directions(x))}" target="_blank" rel="noopener">길찾기</a></div></div></div>`;
    }
    const a = anchors().find((y) => y.key === s.sel.id);
    if (!a) return "";
    return `<div class="fd-peek__card fd-peek__card--text">${x9}<div><p class="fd-peek__sub">${a.kind === "stay" ? "숙소" : "관광지"}</p><p class="fd-peek__name">${esc(a.name)}</p><div class="fd-peek__acts"><a class="fd-btn fd-btn--sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.q)}" target="_blank" rel="noopener">Google Maps에서 열기</a></div></div></div>`;
  }

  // 관광지(여행장소) · 숙소(일정의 숙소 유형, 경비의 숙소) — 예전에 찾아 둔 위치(30일)만 보여 주고 새로 찾지 않음
  let oldGeo = null; // 예전에 찾아 둔 위치 (이 기기, 읽기만)
  function anchorPos(q, cc) {
    const h = P.geoHit(q, cc);
    if (h !== undefined) return h ? h.at : null;
    if (!oldGeo) { try { oldGeo = JSON.parse(localStorage.getItem("jj.food.geo") || "{}") || {}; } catch (e) { oldGeo = {}; } }
    const o = oldGeo[`${q}|${cc || ""}`];
    return o && o.length === 2 ? o : undefined;
  }
  function anchors() {
    const cs = cities(), out = [], seen = new Set();
    const add = (key, kind, name, extra, cid) => {
      const c = cityOf(cid) || (cs.length === 1 ? cs[0] : null);
      if (!name || !c || c.id !== cur()) return;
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
    const city = cityOf(x.cityId), g = live() ? info(x) : null; // 개요에서는 저장한 값만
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
    const names = [...new Set([x.nameLocal, x.nameEn].filter((n) => n && n !== x.name))];
    const price = [g && g.price, x.priceEach != null && x.priceEach !== "" ? `1인 예상 ${fmt(x.priceEach, x.currency)}` : ""].filter(Boolean).join(" · ");
    const hours = esc(x.hours);
    const linkHtml = [...links.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(parseLink(u).kind)}</a>`), ...(x.mapLink ? [`<a href="${esc(x.mapLink)}" target="_blank" rel="noopener">저장한 지도 링크</a>`] : [])].join(" · ");
    return `
      <div class="fd-pane__head"><h3>매장 상세</h3><span class="fd-sheet__acts"><button class="fd-mini" type="button" data-fd-edit="${esc(x.id)}">수정</button><button class="fd-mini" type="button" data-fd-del="${esc(x.id)}">삭제</button><button class="fd-btn fd-btn--sm" type="button" data-fd-close>닫기</button></span></div>
      <div class="fd-pane__body" data-fd-scroll>
      <div class="fd-sheet__top">
        ${art(x, "fd-sheet__img")}
        <div class="fd-sheet__id">
          <h3 class="fd-sheet__name">${esc(x.name)}</h3>
          ${names.length ? `<p class="fd-sheet__sub">${esc(names.join(" · "))}</p>` : ""}
          ${rate(x.placeId)}
          <p class="fd-sheet__meta">${esc([city ? city.name : "도시 미정", kindText(x)].filter(Boolean).join(" · "))}</p>
          <div class="fd-sheet__state">${stBtn(x)}${kindSeg(x)}</div>
          <label class="fd-sheet__art"><span>대표 메뉴</span><select class="fd-input fd-input--sm" data-fd-art="${esc(x.id)}" aria-label="대표 메뉴">${artOpts(x)}</select></label>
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
      <details class="fd-sec" data-fd-sec="photo"${open("photo")}><summary class="fd-sec__h">내 사진</summary>
        ${x.image ? `<span class="fd-myphoto">${imgTag(x.image, x.name)}</span>` : ""}
        <div class="fd-boards"><label class="fd-btn fd-btn--sm">${x.image ? "사진 바꾸기" : "사진 올리기"}<input type="file" accept="image/*" data-fd-upload="image" data-id="${esc(x.id)}" hidden></label></div>
      </details>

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
        <div class="fd-dlg__head"><h3>${n9} 수정</h3><button class="fd-btn fd-btn--sm" type="button" data-fd-edit-cancel>취소</button></div>
        <div class="fd-edit__grid">
          ${inp("name", "매장명 *", x.name, "text", 'maxlength="80" required')}
          ${sel("cityId", "도시 *", cityOpts, x.cityId)}
          ${sel("category", "분류", CATS, x.category || "food")}
          ${inp("cuisine", isCafe(x.category) ? "매장 종류" : "음식 종류", x.cuisine, "text", 'maxlength="40" list="fd-kinds"')}<datalist id="fd-kinds">${kinds.map((k) => `<option value="${esc(k)}"></option>`).join("")}</datalist>
          <div class="fd-f fd-f--wide fd-edit__art">${art(x, "fd-edit__artimg")}<label class="fd-f"><span>대표 메뉴</span><select class="fd-input fd-input--sm" name="art">${artOpts(x)}</select></label></div>
          ${inp("address", "주소", x.address, "text", 'maxlength="200"')}
          <div class="fd-f fd-f--wide"><span>내 사진 (상세에서만 보여요)</span><label class="fd-drop${pic ? " has-pic" : ""}" data-fd-drop>${pic || ""}<span>${pic ? "사진 바꾸기" : "사진을 끌어 놓거나 눌러서 고르기"}</span><input type="file" accept="image/*" data-fd-pic hidden></label>${ed.preview || x.image ? `<button class="fd-link" type="button" data-fd-pic-del>사진 빼기</button>` : ""}</div>
          ${area("links", "참고 링크", x.links)}
          ${area("memo", "메모", x.memo)}
        </div>
        ${x.id ? `<details class="fd-more"${open("more")}><summary>추가 정보</summary><div class="fd-edit__grid">
          ${sel("status", "방문 상태", STATUS, statusOf(x))}
          ${inp("nameEn", "영문 매장명", x.nameEn)}${inp("nameLocal", "현지어 매장명", x.nameLocal)}
          ${x.placeId ? "" : `<div class="fd-f fd-f--wide fd-edit__loc"><span>위치</span><span class="fd-hint">${x.lat != null ? `좌표 ${Number(x.lat).toFixed(5)}, ${Number(x.lng).toFixed(5)}` : "위치 없음 · 좌표가 든 지도 링크를 참고 링크에 적으면 표시돼요"}</span>${x.lat != null ? `<button class="fd-link" type="button" data-fd-geo-clear>위치 지우기</button>` : ""}</div>`}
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
    let docked = false, typedAt = 0; // 맛집 검색의 자동 정렬 상태 · 마지막으로 검색어를 적은 때
    let alive = true, map = null, pins = [], pinJob = 0, token = 0;
    clearTimeout(s.leave);
    const part = (n) => root.querySelector(`[data-fd-part="${n}"]`);
    const panes = { sheet: sheetHtml, results: resultsHtml };
    const paint = (...names) => {
      names.forEach((n) => {
        const el = part(n);
        if (!el) return;
        if (n === "sheet") { // 상세(.fd-dock 째로 옮김): 개요에서는 누른 매장의 반대쪽 열, 검색은 왼쪽 목록 위, 목록 화면은 오른쪽
          const x = s.sheet && food(s.sheet), over = s.tab === "over", home = root.querySelector(over ? ".fd-over" : ".fd-left");
          if (el.parentElement.parentElement !== home) home.append(el.parentElement);
          home.dataset.side = over && x ? (isCafe(x.category) ? "left" : "right") : "";
        }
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
        } else if (n === "slim" || n === "slimuse") {
          if (n === "slim" && typing(el)) return; // 입력 중에는 다시 그리지 않음
          el.innerHTML = n === "slim" ? slimHtml() : live() ? slimUseHtml() : "";
        } else JJ.motion.swap(el, () => { el.innerHTML = { tabs: tabsHtml, top: topHtml, cities: citiesHtml, overhead: overheadHtml, over: overHtml, pick: pickHtml, find: findHtml, usage: usageHtml, head: headHtml, saved: savedHtml, peek: peekHtml, layers: layersHtml }[n](); });
        JJ.cloud.hydrate(el);
      });
      const fd0 = root.querySelector("[data-fd]");
      fdAreas(fd0, s.tab);
      fd0.dataset.view = s.tab === "over" ? "list" : vw(); fd0.dataset.tab = s.tab; fd0.dataset.sheet = s.sheet ? "1" : ""; fd0.dataset.panel = live() && s.panel ? "1" : "";
      applyLimits();
    };
    const lists = () => (s.tab === "over" ? ["cities", "overhead", "over"] : ["pick", "head", "saved", "slim"]); // 보이는 화면만
    const all = () => { paint("tabs", "top", ...lists(), "slimuse", ...(live() ? ["find", "usage", "layers"] : []), "results", "peek", "sheet"); drawPins(); };

    const typing = (box) => { const ae = document.activeElement; return !!(ae && box && box.contains(ae) && ae.matches("input:not([type=checkbox]), textarea, select")); };

    /* API 사용량: 한도에 닿은 기능의 버튼 잠그기 · 경고 팝업 · 자동 복구 */
    function applyLimits() {
      const off = (sel, k) => { const no = P.left(k) <= 0, why = P.reached(k) === "month" ? "이번 달 사용 한도에 도달했어요" : P.reached(k) === "day" ? "오늘 사용 한도에 도달했어요" : "API 사용량을 확인하지 못했어요"; root.querySelectorAll(sel).forEach((b) => { if (no) { b.disabled = true; b.title = why; b.dataset.fdLimited = ""; } else if ("fdLimited" in b.dataset) { b.disabled = false; b.removeAttribute("title"); delete b.dataset.fdLimited; } }); };
      off("[data-fd-search] [type=submit], [data-fd-here]", "search");
    }
    const asked = new Set();
    let warnOpen = null;
    async function checkWarn() {
      for (const k of ["search", "load", "geo"]) {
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
      if (!alive || !live()) return;
      paint("usage", "slimuse");
      checkWarn();
    };
    // 우리 서버의 사용량(Google 아님): 검색 화면에서만, 한국 시간 자정 · 30분마다 · 탭으로 돌아올 때 다시 확인
    let tick = 0, lastCheck = 0;
    function schedule() {
      clearTimeout(tick);
      const kst = new Date(Date.now() + 9 * 3600000), toMidnight = 86400000 - (kst.getTime() % 86400000);
      tick = setTimeout(async () => { await recheck(); if (alive) schedule(); }, Math.min(toMidnight + 1500, 1800000));
    }
    async function recheck() {
      lastCheck = Date.now();
      if (live()) await P.refresh();
    }
    const onVisible = () => { if (!document.hidden && live() && Date.now() - lastCheck > 60000) recheck(); };
    const openSheet = (id) => {
      const x = food(id);
      if (!x) return;
      s.sheet = id;
      if (s.tab !== "over") { select({ type: "food", id }, true); paint("sheet", "saved"); } else paint("over", "sheet");
      const b = part("sheet").querySelector("[data-fd-close]");
      if (b) b.focus({ preventScroll: true });
    };
    const closeSheet = () => { s.sheet = null; paint(...(s.tab === "over" ? ["over"] : []), "sheet"); };
    const closePanel = () => { s.panel = false; s.results = []; s.resState = "idle"; s.linkFor = ""; token++; if (s.sel && s.sel.type === "res") s.sel = null; paint("results", "find", "peek"); drawPins(); };
    const startEdit = (ed) => { s.edit = ed; paint("edit"); const f = part("edit").querySelector("input[name=name]"); if (f && !ed.item.name) f.focus(); };
    const dropPreview = () => { if (s.edit && s.edit.preview) URL.revokeObjectURL(s.edit.preview); };
    const closeEdit = () => { dropPreview(); s.edit = null; paint("edit"); };
    const formMsg = (f, t) => { const e = f && f.querySelector("[data-fd-error]"); if (e) e.textContent = t; else JJ.toast(t); };

    // 일정에서 「맛집 정보」로 들어온 경우 (#trips---sec-food---item-…)
    const q = (ctx.params && ctx.params.query) || {};
    let arrive = "";
    if (q.item && q.item !== s.lastItem) { s.lastItem = q.item; const it = food(q.item); if (it) { arrive = it.id; s.tab = "over"; s.city = cityOf(it.cityId) ? it.cityId : "none"; } }
    // 다시 들어오면 검색 결과는 비우고 지도는 다음 검색 때 (Google 을 부르지 않음)
    Object.assign(s, { panel: false, results: [], resState: "idle", linkFor: "", sel: null, sheet: null });
    s.edit = null;
    s.full = false;
    // Google 에서 온 지 30일이 지난 좌표는 지움 (다음 검색 결과에 나오면 다시 채움)
    const old = foods().filter((x) => x.geoAt && x.lat != null && !fresh(x));
    if (old.length) T().bulk(ctx.trip, old.map((x) => ({ coll: "food", item: { ...x, lat: null, lng: null, geoAt: "" } })));
    all();

    /* 지도 */
    const mapEl = root.querySelector("[data-fd-map]");
    const pin = (kind, on, no) => `<span class="fd-pin fd-pin--${kind}${on ? " is-sel" : ""}">${no ? `<b>${no}</b>` : ""}</span>`;

    function drawPins() { cancelAnimationFrame(pinJob); pinJob = requestAnimationFrame(drawNow); }
    function drawNow() {
      if (!map || !alive || !live()) return;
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
      if (map && live() && p && (pan || !map.has(p))) map.view(p, Math.max(map.zoom() || 0, pan ? 15 : 13), true);
    }
    // 고른 매장이 보이도록: 목록은 페이지와 함께 스크롤되고, 지도 보기의 결과 창만 안에서 스크롤
    function scrollIn(el) {
      const box = el.closest(live() ? ".fd-pane__body, .fd-saved" : ".fd-pane__body"), a = el.getBoundingClientRect();
      if (box && /auto|scroll|hidden/.test(getComputedStyle(box).overflowY)) {
        const b = box.getBoundingClientRect();
        if (a.top < b.top) box.scrollTop -= b.top - a.top + 8; else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8;
        return;
      }
      if (!a.height) return;
      const top = edge() + 64, gap = a.top < top ? a.top - top : a.bottom > innerHeight - 12 ? Math.min(a.bottom - innerHeight + 12, a.top - top) : 0;
      if (Math.abs(gap) > 1) glide(scrollY + gap);
    }
    // 도쿄처럼 행정구역이 주변 현까지 넓게 오는 도시는 중심에서 약 25km 안으로 좁힘 (작은 도시는 그대로)
    function clip(v) {
      const y = 25 / 111, x = y / Math.max(0.2, Math.cos((v.at[0] * Math.PI) / 180)), b = v.bounds;
      return { s: Math.max(b.s, v.at[0] - y), w: Math.max(b.w, v.at[1] - x), n: Math.min(b.n, v.at[0] + y), e: Math.min(b.e, v.at[1] + x) };
    }
    // 이미 아는 위치로만 옮김 (도시 범위를 새로 찾지 않음)
    function centerCity() {
      if (!map) return;
      const c = searchCity(), v = c && P.geoHit(cityKey(c), c.country), pts = visible().map(posOf).filter(Boolean);
      if (v && v.bounds) map.fitBounds(clip(v)); else if (pts.length) map.fit(pts, { max: 15 });
    }
    function showMapError(msg) { if (mapEl) { const w = root.querySelector("[data-fd-mapwait]"); if (w) w.hidden = true; const e = root.querySelector("[data-fd-maperr]"); if (e) { e.hidden = false; e.textContent = msg; } } }
    const onMapFail = (e) => { if (e.detail.provider === "google") showMapError(e.detail.error.message); };
    document.addEventListener("jj:maps-fail", onMapFail);
    let opening = null;
    // 지도: 검색을 실행할 때만. 페이지를 여는 동안 하나를 다시 씀
    function openMap() {
      if (map || !mapEl) return Promise.resolve();
      if (!opening) opening = (async () => {
        try {
          const m = await JJ.maps.create(mapEl, { provider: "google", center: [35.68, 139.76], zoom: 5 });
          if (!alive) return m.destroy();
          map = m;
        } catch (e) { if (alive && e.code !== "gone") showMapError(e.message || "지도를 불러오지 못했어요."); return; } finally { opening = null; }
        root.querySelectorAll("[data-fd-maperr], [data-fd-mapwait]").forEach((el) => { el.hidden = true; });
        map.resize();
        map.wheel(s.full || docked);
        map.onDrag(() => { const h = root.querySelector("[data-fd-here]"); if (h && searchCity() && s.q) h.hidden = false; }); // 사용자가 옮겼을 때만 (자동 검색하지 않음)
        centerCity();
        drawPins();
      })();
      return opening;
    }
    const fixMap = () => { if (map) setTimeout(() => map && map.resize(), 60); };

    /* 검색 — 검색 버튼 · Enter · 「이 지역에서 검색」을 눌렀을 때만 */
    async function search(opts) {
      const o = opts || {};
      const c2 = searchCity();
      if (!c2) { JJ.toast("여행장소에서 도시를 먼저 등록해 주세요."); return; }
      const text = (s.q || "").trim();
      if (!text) return JJ.toast("매장명이나 음식 종류를 적어 주세요.");
      const t = ++token;
      alignTop();
      s.panel = true; s.sheet = null; s.resCity = c2.id; s.resState = "busy"; s.results = [];
      if (s.sel && s.sel.type === "res") s.sel = null;
      if (s.view === "gallery") { s.view = "list"; keepUi(); paint("head", "saved"); fixMap(); }
      paint("sheet", "results", "peek");
      const h = root.querySelector("[data-fd-here]");
      try {
        if (!P.hasKey()) throw new Error("Google Maps 키가 아직 등록되지 않아 검색할 수 없어요.");
        const mapJob = openMap();
        let b = o.here && map ? map.bounds() : null, v = null;
        if (!b) {
          try { v = await P.geocode(cityKey(c2), c2.country); } catch (e) {} // 도시 범위를 못 찾으면 도시 이름을 붙여 검색
          if (v && v.bounds) { const z = clip(v), y = (z.n - z.s) * 0.1, x = (z.e - z.w) * 0.1; b = { s: z.s - y, w: z.w - x, n: z.n + y, e: z.e + x }; }
          if (!alive || t !== token) return;
        }
        const out = await P.search({ q: b ? text : `${text} ${cityKey(c2)}`, bounds: b, region: c2.country });
        if (!alive || t !== token) return;
        s.results = out.map((r) => r.placeId);
        s.resState = "done";
        if (h) h.hidden = true;
        const pts = out.filter((r) => r.lat != null).map((r) => [r.lat, r.lng]);
        refreshGeo(out);
        if (!o.here) mapJob.then(() => { if (alive && t === token && map && pts.length) map.fit(pts, { max: 16 }); });
      } catch (e) {
        if (!alive || t !== token) return;
        s.resState = "error"; s.resMsg = e.message || "검색하지 못했어요.";
      }
      paint("head", "saved", "results");
      drawPins();
    }
    // 검색 결과에 저장한 매장이 나오면 30일이 지난 좌표만 새로 (추가 요청 없음)
    function refreshGeo(out) {
      const ch = out.filter((r) => r.lat != null).flatMap((r) => foods().filter((x) => x.placeId === r.placeId && (x.lat == null || !fresh(x))).map((x) => ({ coll: "food", item: { ...x, lat: r.lat, lng: r.lng, geoAt: new Date().toISOString() } })));
      if (ch.length) T().bulk(ctx.trip, ch);
    }
    function saveRes(pid) {
      const r = P.info(pid);
      if (!r) return;
      const cityId = s.resCity;
      const dup = dupOf({ ...r, cityId });
      if (dup) { JJ.toast("이미 저장한 곳이에요."); return paint("results"); }
      const who = me();
      const cafe = isCafe(r.category), kw = KINDS[cafe ? "cafe" : "food"].find((k) => s.q.includes(k)) || ""; // 음식 종류: 내가 검색한 말에 있을 때만
      T().put(ctx.trip, "food", { cityId, placeId: pid, name: r.name, category: r.category, cuisine: kw, artAuto: A.guess(r.category, s.q, r.ptype), lat: r.lat, lng: r.lng, geoAt: r.lat != null ? new Date().toISOString() : "", currency: curOf(cityId), status: "none", by: who == null ? "" : who, menus: [], addedAt: new Date().toISOString() });
      JJ.toast(cafe ? "가고 싶은 카페에 저장했어요." : "가고 싶은 맛집에 저장했어요.");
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
      Object.assign(s, { tab: k, sheet: null, panel: false, results: [], resState: "idle", linkFor: "", sel: null, filters: { status: "", cuisine: "" } });
      token++;
      s.usePop = false;
      hideHere();
      home();
      JJ.motion.swap(root.querySelector("[data-fd]"), () => { const fd = root.querySelector("[data-fd]"); fdAreas(fd, k); fd.dataset.tab = k; all(); });
      if (root.querySelector("[data-fd-deck]") && JJ.router.toTop) JJ.router.toTop(); // 다른 탭: 첫 영역에서 시작
      tune();
      if (live()) { recheck(); if (map) { fixMap(); centerCity(); } }
    }
    const hideHere = () => { const h = root.querySelector("[data-fd-here]"); if (h) h.hidden = true; };
    // 분류 바꾸기: 카페 쪽 안의 종류(디저트 · 베이커리)는 그대로 둠
    function setKind(id, k) { const x = food(id); if (!x || isCafe(x.category) === (k === "cafe")) return; upd(id, { category: k }); JJ.toast(k === "cafe" ? "카페로 옮겼어요." : "맛집으로 옮겼어요."); }
    function setCity(id) {
      Object.assign(s, { city: id, results: [], resState: "idle", panel: false, linkFor: "", sel: null, sheet: null });
      token++;
      hideHere();
      if (s.tab === "over") { // 도시 카드는 선택 표시만 바꾸고 아래 영역만 다시 그림
        root.querySelectorAll(".fd-cc").forEach((b) => { const on = b.dataset.fdCityTab === id; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on); });
        return paint("overhead", "over", "sheet");
      }
      alignTop();
      paint("pick", "head", "saved", "slim", ...(live() ? ["find", "layers"] : []), "results", "peek", "sheet");
      drawPins();
      if (live()) centerCity();
    }

    const onClick = (e) => {
      const el = e.target.closest("button, a[data-fd-x]");
      if (!el || !root.contains(el) || !el.closest("[data-fd]")) return;
      const d = el.dataset;
      if (d.fdTab) return setTab(d.fdTab);
      if ("fdPicDel" in d) { const f = el.closest("form"); dropPreview(); s.edit = { ...s.edit, file: null, preview: "", dirty: true, item: { ...s.edit.item, ...readEdit(f, true), image: null } }; return paint("edit"); }
      if (d.fdCityTab != null) return setCity(d.fdCityTab);
      if ("fdCitymenu" in d) { const now = cur(); return JJ.overlay.menu(el, { items: cityOpts().map((c) => ({ value: c.id, html: `<span class="fd-ddc">${c.flag}<span>${esc(c.name)}</span><b>${c.n}</b></span>`, on: c.id === now })), onPick: (v) => { if (v !== now) setCity(v); } }); }
      if ("fdUsepop" in d) { s.usePop = !s.usePop; return paint("slimuse"); }
      if (d.fdKind) return setKind(d.id, d.fdKind);
      if ("fdLinkCancel" in d) { s.linkFor = ""; return paint("find", "results", "peek"); }
      if ("fdUsageRetry" in d) { el.disabled = true; return recheck(); }
      if ("fdHere" in d) return search({ here: true });
      if ("fdPanelClose" in d) return closePanel();
      if (d.fdPickRes) return select({ type: "res", id: d.fdPickRes }, true);
      if (d.fdSaveRes) return saveRes(d.fdSaveRes);
      if (d.fdLinkRes) return linkRes(d.fdLinkRes);
      if (d.fdLink) { // 검색어만 채워 두고, 검색은 사용자가 누를 때
        const x = food(d.fdLink);
        if (!x) return;
        if (!cityOf(x.cityId)) return JJ.toast("도시를 먼저 정해 주세요. (수정)");
        if (!live()) setTab("search");
        Object.assign(s, { city: x.cityId, q: x.nameLocal || x.name, typed: null, linkFor: x.id, sheet: null, panel: false, results: [] });
        all();
        const inp = root.querySelector("#fd-q");
        return inp && inp.focus();
      }
      if (d.fdGoto) { const b = part("sheet").querySelector(`[data-fd-sec="${d.fdGoto}"]`); if (b) { b.open = true; s.openSecs[d.fdGoto] = true; const box = part("sheet").querySelector("[data-fd-scroll]"); requestAnimationFrame(() => { box.scrollTop += b.getBoundingClientRect().top - box.getBoundingClientRect().top - 8; }); } return; }
      if (d.fdStmenu) { const x = food(d.fdStmenu); if (!x) return; const cur = statusOf(x); return JJ.overlay.menu(el, { items: STATUS.map(([k]) => ({ value: k, html: `${stInner(k)}<em></em>`, cls: "dd__item--st", on: k === cur })), onPick: (v) => setStatus(x.id, v) }); }
      if ("fdPeekClose" in d) { s.sel = null; paint("peek"); root.querySelectorAll(".is-sel").forEach((x) => x.classList.remove("is-sel")); return drawPins(); }
      if (d.fdView) { s.view = d.fdView; keepUi(); if (s.view !== "list") { s.sheet = null; s.panel = false; s.results = []; } paint("head", "saved", "sheet", "results"); drawPins(); return fixMap(); }
      if (d.fdOpen) return openSheet(d.fdOpen);
      if ("fdClose" in d) return closeSheet();
      if ("fdFull" in d) { s.full = !s.full; root.querySelector("[data-fd-mapwrap]").classList.toggle("is-full", s.full); el.textContent = s.full ? "기본 보기" : "크게 보기"; document.documentElement.classList.toggle("fd-noscroll", s.full); if (map) map.wheel(s.full || docked); return fixMap(); }
      if (d.fdEdit) { const x = food(d.fdEdit); if (x) startEdit({ item: x, part: d.part || "" }); return; }
      if ("fdEditCancel" in d) return closeEdit();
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
      if (d.fdArt) { const x = food(d.fdArt); if (x) upd(x.id, { art: t.value }); return; }
      if (t.closest("[data-fd-editform]") && ["art", "category", "cuisine", "recMenu", "name"].includes(t.name)) artPreview(t.closest("form"), t.name !== "art");
      if ("fdMe" in d) { try { localStorage.setItem("jj.food.me", t.value); } catch (ex) {} paint("sheet"); return; }
      if (d.fdFilter) { s.filters[d.fdFilter] = t.value; paint("head", "saved", "slim"); return drawPins(); }
      if ("fdSort" in d) { s.sort = t.value; keepUi(); return paint("head", "saved", "slim"); }
      if (d.fdLayer) { s.layers[d.fdLayer] = t.checked; return drawPins(); }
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

    // 수정 창의 대표 메뉴 미리보기: 종류 · 분류를 바꾸면 자동 추천도 따라 바뀜
    function artPreview(f, opts) {
      const x = { ...s.edit.item, ...readEdit(f, true) }, sel = f.elements.art;
      if (opts) { sel.innerHTML = artOpts(x); sel.value = x.art || ""; }
      f.querySelector(".fd-edit__artimg").outerHTML = art(x, "fd-edit__artimg");
    }
    // 양식 읽기 (등록 · 수정)
    function readEdit(f, loose) {
      const el = (n) => f.elements[n], out = {};
      ["cityId", "name", "nameEn", "nameLocal", "category", "cuisine", "art", "address", "currency", "recMenu", "slot", "priority", "status", "mapLink", "links", "memo", "hours", "closed", "breakTime", "waiting"].forEach((n) => { if (el(n)) out[n] = el(n).value.trim(); });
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
    const onInput = (e) => { if (e.target.name === "q" && e.target.closest("[data-fd-search]")) { typedAt = performance.now(); s.typed = e.target.value; root.querySelectorAll("[data-fd-search] [name=q]").forEach((i) => { if (i !== e.target) i.value = e.target.value; }); } if (e.target.closest && e.target.closest("[data-fd-editform]")) { s.edit.dirty = true; s.edit.warned = false; } };
    const onToggle = (e) => { const k = e.target.dataset && e.target.dataset.fdSec; if (k) s.openSecs[k] = e.target.open; };

    const onSubmit = (e) => {
      const f = e.target;
      if (!f.closest || !f.closest("[data-fd]")) return;
      e.preventDefault();
      const d = f.dataset;
      if ("fdSearch" in d) { s.q = f.elements.q.value.trim(); s.typed = null; if (P.left("search") <= 0) return; return search(); }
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
          closeEdit();
          JJ.toast("저장했어요.");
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
      if (s.usePop) { s.usePop = false; return paint("slimuse"); }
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
      paint("top", ...lists(), ...(live() ? ["layers"] : []), "peek");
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
    document.addEventListener("keydown", onKey);
    document.addEventListener("jj:travel", onData);
    document.addEventListener("jj:travel-sync", onSync);
    document.addEventListener("jj:gmaps-usage", onUsage);
    document.addEventListener("visibilitychange", onVisible);
    /* 스크롤 반응형 상단 (PC): 메뉴는 흘러가고(free) 올리면 다시 나타남(up). 본문 높이를 바꾸지 않아 흔들리지 않음.
       페이지 스크롤만 봄 — 지도 안의 확대 · 드래그, 상세 창 안의 스크롤은 상관없음. Google 요청 없음 */
    const wide = matchMedia("(min-width: 881px)"), docEl = document.documentElement, header = document.querySelector(".site-header");
    const nav = document.querySelector(".hm-nav"), fd = root.querySelector("[data-fd]"), tabsBar = root.querySelector(".fd-tabsbar"), bar = root.querySelector(".fd-bar"), slim = root.querySelector(".fd-slim"), slimBox = slim && slim.firstElementChild, grid = root.querySelector(".fd-grid");
    const UP = 28, DOWN = 20; // 이만큼 이어서 움직여야 바뀜 (작은 흔들림 무시)
    let mode = JJ.tripNav.on() && !live() ? "up" : "free", lastY = scrollY, acc = 0, hold = 0, anims = [];
    const headH = () => (header ? header.offsetHeight : 0);
    const menuH = () => JJ.tripNav.H + 8 + tabsBar.offsetHeight; // 한 줄 메뉴(trip-nav.js) + 맛집 탭
    const edge = () => headH() + (mode === "up" ? menuH() : 0); // 고정된 메뉴의 아래끝
    function setMode(m, still) {
      if (mode === m) return;
      const els = [nav, tabsBar, slimBox, root.querySelector(".fd-mapcol"), root.querySelector(".fd-dock > .fd-pane"), root.querySelector('.fd[data-panel="1"]:not([data-view="map"]) [data-fd-part="results"] > .fd-pane__head')].filter(Boolean);
      const top = (el) => el.getBoundingClientRect().top, was = els.map(top);
      anims.forEach((a) => a.cancel());
      anims = [];
      mode = m;
      sticky();
      const ms = JJ.motion.ms("popup"), lim = menuH() + 24;
      if (still || !ms || document.hidden) return;
      els.forEach((el, i) => {
        const gap = was[i] - top(el);
        if (Math.abs(gap) < 1 || !el.offsetHeight) return;
        const from = gap > 0 ? gap : Math.max(gap, -lim), to = gap > 0 ? Math.max(0, gap - lim) : 0;
        anims.push(el.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: ms, easing: getComputedStyle(docEl).getPropertyValue("--motion-ease") || "ease-out" }));
      });
    }
    function sticky() {
      const on = wide.matches;
      if (on) docEl.dataset.fdNav = mode; else delete docEl.dataset.fdNav;
      fd.style.setProperty("--fd-navh", `${JJ.tripNav.H}px`);
      JJ.tripNav.set(on && mode === "up");
      fd.style.setProperty("--fd-edge", `${edge()}px`);
    }
    // 한 줄 도구: 원래 줄이 메뉴 아래로 지나간 뒤에만. 입력 중이면 같은 자리에서 이어 쓰도록 초점을 옮김
    function showSlim() {
      const was = slim.classList.contains("is-on");
      const on = wide.matches && s.tab !== "over" && !s.full && (docked || (listTab() ? part("head") : bar).getBoundingClientRect().bottom < edge() + slimBox.offsetHeight + (was ? 16 : 4)); // 원래 검색 줄이 닿는 자리에서 바뀜
      if (on === was) return;
      const from = document.activeElement, a = root.querySelector("#fd-q"), b = root.querySelector("#fd-q2");
      if (performance.now() < hold) { slimBox.style.transition = "none"; setTimeout(() => { slimBox.style.transition = ""; }, 60); } // 코드가 옮긴 스크롤: 잔상 없이 바로
      slim.classList.toggle("is-on", on);
      slimBox.inert = !on;
      if (!on && s.usePop) { s.usePop = false; paint("slimuse"); }
      const to = on && from === a ? b : !on && from === b ? a : null;
      if (to) { const p = [from.selectionStart, from.selectionEnd]; to.value = from.value; to.focus({ preventScroll: true }); to.setSelectionRange(p[0], p[1]); }
    }
    const busy = () => typing(bar) || typing(slim) || s.usePop || JJ.overlay.isOpen();
    /* 맛집 검색: 자동 정렬 — 60px 남짓 내리면 목록 · 지도가 한 줄 도구 바로 아래에 오도록 한 번 옮기고(dock), 그 뒤로는 목록만 스크롤.
       정렬된 자리보다 위로 올리거나 목록 맨 위에서 더 올리면 처음 화면으로(undock). 옮기는 동안의 휠은 무시해 되풀이하지 않음 */
    const GO = 64, GAP = 12, FOOT = 20;
    let moving = 0, lock = 0, far = false, listAcc = 0, listAt = 0;
    const alignY = () => Math.round(grid.getBoundingClientRect().top + scrollY - headH() - slimBox.offsetHeight - GAP);
    const held = () => performance.now() - typedAt < 1500 || s.usePop || s.edit || JJ.overlay.isOpen() || !!document.querySelector("dialog[open]");
    function moveTo(y) {
      const ms = JJ.motion.ms("popup"), from = scrollY, to = Math.max(0, y), t0 = performance.now(), id = ++moving;
      const put = (v) => { scrollTo({ top: v, behavior: "instant" }); lastY = scrollY; };
      lock = t0 + ms + 160;
      if (!ms || document.hidden || Math.abs(to - from) < 2) { put(to); return showSlim(); }
      const step = (now) => {
        if (id !== moving || !alive) return;
        const k = Math.min(1, Math.max(0, (now - t0) / ms));
        put(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => { if (id === moving && alive) { moving++; put(to); showSlim(); } }, ms + 60);
    }
    function setDock(on) {
      docked = on; far = false; listAcc = 0;
      fd.dataset.dock = on ? "1" : "";
      sizes();
      if (map) map.wheel(s.full || on); // 정렬된 뒤에는 지도 위 휠이 페이지를 움직이지 않음
      showSlim();
    }
    function dock() { if (docked) return; setDock(true); moveTo(alignY()); }
    function undock() { if (!docked) return; setDock(false); moveTo(0); }
    function dockScroll(y, dy) {
      if (performance.now() < lock) return;
      const goal = alignY();
      if (!docked) { if (dy > 0 && y >= GO && !held()) { if (y > goal + 40) { setDock(true); far = true; } else dock(); } else showSlim(); return; }
      if (y > goal + 30) far = true;
      else if (far && y < goal) { far = false; moveTo(goal); } // 아래(푸터)에서 올라올 때는 정렬된 자리에서 한 번 멈춤
      else if (!far && y < goal - 24 && dy < 0 && !held()) undock();
    }
    function onWheel(e) {
      if (!alive || !live() || !wide.matches || s.full || e.ctrlKey || !e.deltaY) return;
      if (performance.now() < lock) { if (e.cancelable) e.preventDefault(); return; }
      const box = docked && e.target.closest && e.target.closest(".fd-saved, [data-fd-part=\"results\"] .fd-pane__body");
      if (!box) return;
      const now = performance.now();
      if (e.deltaY > 0 || box.scrollTop > 0) { listAcc = 0; listAt = box.scrollTop > 0 ? now : listAt; return; }
      if (now - listAt < 260) { listAt = now; return; } // 위로 훑다가 맨 위에 막 닿은 것은 세지 않음
      listAcc -= e.deltaY;
      if (listAcc >= GO && !held()) undock();
    }
    // 화면 높이에서 목록 · 지도 높이를 정함 (지도 480~560, 정렬되면 남는 만큼 600 까지)
    function sizes() {
      if (!grid || !wide.matches) return;
      const room = innerHeight - headH() - slimBox.offsetHeight - GAP - FOOT, list = Math.max(320, Math.round(room)), big = Math.min(600, list);
      const first = innerHeight - (grid.getBoundingClientRect().top + scrollY) - FOOT;
      fd.style.setProperty("--fd-lh", `${list}px`);
      fd.style.setProperty("--fd-mh", `${docked ? big : Math.min(big, Math.max(480, Math.min(560, Math.round(first))))}px`);
    }
    let sized = "";
    const onResize = () => { tune(); const k = `${innerWidth}|${innerHeight}`; if (k !== sized && docked && !far && live() && !s.full) moveTo(alignY()); sized = k; if (map) fixMap(); };
    function onScroll() {
      if (!alive || !wide.matches || s.full) return;
      const y = Math.max(0, scrollY), dy = y - lastY;
      lastY = y;
      if (live()) return dockScroll(y, dy);
      const start = Math.ceil(nav.getBoundingClientRect().bottom + y - headH() - JJ.tripNav.H) - 1; // 세 줄 메뉴가 다 지나가는 자리
      if (performance.now() < hold) acc = 0;
      else {
        if (dy * acc < 0) acc = 0;
        acc += dy;
        if (mode === "free" && acc <= -UP && y > start + 4) { setMode("up"); acc = 0; }
        else if (mode === "up" && acc >= DOWN && !busy()) { setMode("free"); acc = 0; }
      }
      if (mode === "up" && y < start) setMode("free", true); // 맨 위: 원래 자리와 같음
      showSlim();
    }
    // 코드가 옮긴 스크롤은 방향으로 보지 않음
    function glide(y) { hold = performance.now() + 300; scrollTo({ top: Math.max(0, y), behavior: "instant" }); lastY = scrollY; acc = 0; onScroll(); }
    // 새 검색 · 도시 변경: 목록을 지나쳐 내려와 있을 때만 목록 머리로
    function alignTop() {
      if (!wide.matches || s.full) return;
      if (live()) { root.querySelectorAll(".fd-saved, [data-fd-part=\"results\"] .fd-pane__body").forEach((b) => { b.scrollTop = 0; }); if (docked && far) { far = false; moveTo(alignY()); } return; }
      const y = grid.getBoundingClientRect().top + scrollY - headH() - 66;
      if (scrollY > y) { setMode("free", true); glide(y); }
    }
    function home() { if (docked) { moving++; setDock(false); } setMode("free", true); if (scrollY > 0) glide(0); } // 탭을 바꾸면 처음부터
    function tune() { sticky(); sizes(); showSlim(); }
    const onWide = () => { mode = "free"; if (docked) setDock(false); tune(); onScroll(); };
    const onAway = (e) => { if (s.usePop && !e.target.closest('[data-fd-part="slimuse"]')) { s.usePop = false; paint("slimuse"); } };
    const ro = nav && fd && slim && new ResizeObserver(tune);
    if (ro) {
      s.usePop = false;
      slimBox.inert = true;
      ro.observe(nav); ro.observe(fd); // 목록 길이가 바뀌면 다시 판단
      tune();
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("wheel", onWheel, { passive: false });
      addEventListener("resize", onResize);
      sized = `${innerWidth}|${innerHeight}`;
      wide.addEventListener("change", onWide);
      document.addEventListener("pointerdown", onAway);
    }
    recheck();
    schedule();
    if (arrive) openSheet(arrive);
    return () => {
      alive = false;
      s.leave = setTimeout(() => { s.tab = "over"; }, 400); // 다른 메뉴로 나갔다 오면 개요부터 (같은 화면을 다시 그릴 때는 유지)
      clearTimeout(tick);
      if (ro) { ro.disconnect(); removeEventListener("scroll", onScroll); removeEventListener("wheel", onWheel); removeEventListener("resize", onResize); moving++; wide.removeEventListener("change", onWide); document.removeEventListener("pointerdown", onAway); }
      anims.forEach((a) => a.cancel());
      delete docEl.dataset.fdNav;
      document.removeEventListener("jj:gmaps-usage", onUsage);
      document.removeEventListener("visibilitychange", onVisible);
      cancelAnimationFrame(pinJob);
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      root.removeEventListener("input", onInput);
      root.removeEventListener("submit", onSubmit);
      root.removeEventListener("dragover", onDragOver);
      root.removeEventListener("dragleave", onDragLeave);
      root.removeEventListener("drop", onDrop);
      root.removeEventListener("toggle", onToggle, true);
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

  /* ---------- 영역별 화면 (휴대폰 · 태블릿, v3.20) ---------- */
  // k: cities | saved | find — 그 탭에서 보이는 영역의 이름 (안 보이면 "")
  function fdAreaName(k, tab) {
    if (tab === "over") return k === "cities" ? "여행 도시" : k === "saved" ? "가고 싶은 장소" : "";
    return k === "find" ? (TABS.find(([t]) => t === tab) || ["", "맛집탐방"])[1] : "";
  }
  function fdAreas(fd, tab) {
    if (!fd || !fd.hasAttribute("data-fd-deck")) return;
    fd.querySelectorAll("[data-fd-pg]").forEach((el) => {
      const n = fdAreaName(el.dataset.fdPg, tab);
      el.classList.toggle("pg-sec", !!n);
      if (n) { if (el.dataset.pgSec !== n) el.dataset.pgSec = n; } else if (el.hasAttribute("data-pg-sec")) el.removeAttribute("data-pg-sec");
    });
  }

  /* ---------- render (honeymoon.js 의 본문 자리) ---------- */
  function render(c) {
    ctx = c;
    const s = st();
    if (!cities().length && !foods().length) {
      return `<div class="fd" data-fd data-view="list"><p class="fd-empty fd-empty--big">여행장소에서 여행할 도시를 먼저 등록해 주세요. 도시를 기준으로 맛집을 찾아요.</p><p><a class="fd-btn" href="${esc(ctx.link("places"))}">여행장소로 가기</a></p></div>`;
    }
    // 영역별 화면(page-deck.js, v3.20) — 휴대폰 · 태블릿만: 개요 = 여행 도시 · 가고 싶은 장소, 다른 탭 = 영역 하나(검색 줄 + 목록 · 지도).
    // PC 의 검색 · 목록 탭은 지도와 목록이 이미 한 화면에 맞춰 움직이는 화면이라 그대로(카페 찾기와 같음). 보이는 탭의 영역에만 data-pg-sec(fdAreas)
    const deck = !!(window.matchMedia && window.matchMedia("(max-width: 880px)").matches);
    const pgA = (k) => { const n = deck && fdAreaName(k, s.tab); return n ? ` data-pg-sec="${esc(n)}"` : ""; };
    const pgC = (k) => (deck && fdAreaName(k, s.tab) ? " pg-sec" : "");
    return `
      <div class="fd" data-fd data-view="${esc(vw())}" data-tab="${s.tab}"${deck ? " data-fd-deck" : ""}>
        <div class="fd-tabsbar" data-pg-tabs><div class="fd-tabs l3" role="tablist" aria-label="맛집탐방 메뉴" data-fd-part="tabs"></div></div>
        <div class="fd-slim"><div class="fd-slim__box"><div class="fd-slim__main" data-fd-part="slim"></div><div class="fd-slim__side" data-fd-part="slimuse"></div></div></div>
        <div class="fd-top" data-fd-part="top"></div>
        <section class="fd-box${pgC("cities")}" aria-label="여행 도시" data-fd-part="cities" data-fd-pg="cities"${pgA("cities")}></section>
        <section class="fd-box${pgC("saved")}" aria-label="저장한 장소" data-fd-pg="saved"${pgA("saved")}><div data-fd-part="overhead"></div><div class="fd-over"><div class="fd-cols" data-fd-part="over"></div></div></section>
        <div class="fd-pg${pgC("find")}" data-fd-pg="find"${pgA("find")}>
        <div class="fd-bar">
          <div class="fd-find"><div class="fd-cities" role="group" aria-label="도시 선택" data-fd-part="pick"></div><div data-fd-part="find"></div></div>
          <aside class="fd-usage" data-fd-part="usage" aria-label="Google Maps API 사용량"></aside>
        </div>
        <div class="fd-grid">
          <section class="fd-left" aria-label="가고 싶은 곳">
            <div class="fd-main__head" data-fd-part="head"></div>
            <div class="fd-saved" data-fd-part="saved"></div>
            <section class="fd-pane" data-fd-part="results" aria-label="검색 결과" hidden></section>
            <div class="fd-dock"><section class="fd-pane" data-fd-part="sheet" aria-label="매장 상세" hidden></section></div>
          </section>
          <section class="fd-mapcol" aria-label="지도">
            <div class="fd-mapwrap" data-fd-mapwrap>
              <div class="fd-mapbar"><div class="fd-layers" data-fd-part="layers">${layersHtml()}</div><button class="fd-btn fd-btn--sm" type="button" data-fd-full>크게 보기</button></div>
              <div class="fd-map jj-map" data-fd-map role="region" aria-label="맛집 지도"></div>
              <p class="fd-maperr" data-fd-mapwait>검색하면 지도가 열려요.</p>
              <p class="fd-maperr" data-fd-maperr hidden></p>
              <button class="fd-btn fd-btn--sm fd-btn--navy fd-here" type="button" data-fd-here hidden>이 지역에서 검색</button>
              <div class="fd-peek" data-fd-part="peek" aria-live="polite"></div>
            </div>
          </section>
        </div>
        </div>
        <dialog class="fd-dlg" data-fd-part="edit" aria-label="맛집 수정"></dialog>
      </div>`;
  }

  // 일정관리에서 연결된 맛집을 바로 보여 줄 때 (매장 정보는 맛집 데이터 하나를 참조)
  function brief(tripId, id) {
    const x = T().get(tripId, "food", id);
    if (!x) return null;
    const r = x.reserve || {};
    const total = menuTotal(x);
    return {
      name: x.name, address: x.address || "", image: x.image,
      reserve: r.status === "done" ? ["예약 완료", r.time, r.number ? `번호 ${r.number}` : ""].filter(Boolean).join(" ") : r.need === "yes" ? "예약 필요" : "",
      menus: (x.menus || []).filter((m) => m.want).map((m) => m.name).slice(0, 4).join(", "),
      total: total ? fmt(total, x.currency) : "",
      directions: directions(x),
    };
  }

  return { render, mount, brief, CURS };
})();
