/**
 * 여행 계획 › 신혼여행 · 해외여행 · 국내여행이 함께 쓰는 화면 (KIND 로 구분, 여행 자료는 여행마다 따로) — 개요 · 일정 · 장소 · 맛집탐방(views/food.js) · 교통 · 예약 · 경비 · 준비 · 노트
 * 신혼여행은 여러 개 가능 (예: 5월 일본 · 8월 프랑스-스위스). 여행마다 장소 · 일정 · 경비 · 준비를 따로 저장
 * 주소: #trips---sec-schedule---trip-honeymoon---day-2027-05-16 처럼 (sec: 기능 탭, trip: 여행 id, sub: 준비의 하위 탭, day: 일정의 날짜)
 * 데이터는 JJ.travel (travel.js), 최초 자료는 시트에서 옮긴 travel-seed.js
 * 1단계: 개요 · 일정 · 교통 · 경비 · 준비물(체크리스트만 — 출국 준비 · 장바구니 화면은 사용자 요청으로 뺌 2026-11-29, 저장 데이터는 보존). 장소 · 예약 · 노트는 2단계.
 */
JJ.honeymoon = (function () {
  // 지금 보고 있는 여행 id. 첫 여행은 "honeymoon"(기존 자료), 새로 만든 여행은 "honeymoon-xxxx"
  // 정하는 순서: 주소의 trip= → 이 기기에서 마지막으로 본 여행 → 시작일이 가장 빠른 여행 (render · mount 에서 pickTrip)
  let TRIP = "honeymoon";
  // 여행 종류: 신혼여행(id "honeymoon…") · 해외여행("abroad-…") · 국내여행("domestic-…"). 예전 여행 목록에서 가져온 여행은 "trip-예전id" + info.tripKind
  // 국내여행만 다른 점: 국가 대신 시 · 도 → 시 · 군 · 구(kr-regions.js), 당일 여행, 출발 · 귀가, 경비 분류
  const KINDS_ = {
    honeymoon: { label: "신혼여행", ex: "예: 프랑스 · 스위스", last: "jj.hm.trip" },
    abroad: { label: "해외여행", ex: "예: 대만 타이베이", last: "jj.hm.trip.abroad" },
    domestic: { label: "국내여행", ex: "예: 강릉 · 속초", last: "jj.hm.trip.domestic" },
  };
  let KIND = "honeymoon";
  let lastPage = null; // 마지막으로 그린 여행 화면(종류 · 여행 · 하위 메뉴 · 하위 탭) — 바뀌면 첫 영역으로
  const K = () => KINDS_[KIND];
  const isKR = () => KIND === "domestic";
  function kindOf(id) {
    const s = String(id || "");
    if (s === "honeymoon" || /^honeymoon-[a-z0-9]+$/.test(s)) return "honeymoon";
    const m = /^(abroad|domestic)-[a-z0-9]+$/.exec(s);
    if (m) return m[1];
    const k = /^trip-/.test(s) && ((JJ.travel.trip(s) || {}).info || {}).tripKind;
    return k === "abroad" || k === "domestic" ? k : "";
  }
  const tabQ = () => (KIND === "honeymoon" ? "" : `tab=${KIND}&`);
  const LAST_TRIP = () => K().last;
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const SECS = [["overview", "전체개요"], ["schedule", "일정"], ["places", "장소"], ["food", "맛집탐방"], ["transport", "교통"], ["bookings", "예약"], ["budget", "경비"], ["prep", "준비"], ["notes", "노트"]];
  // 하위 메뉴에 보이는 항목 (사용자 요청 2026-11-29: 개요 + 4개). 교통 · 예약 · 노트는 주소로만 열림 — 전체 구조가 정해지면 다시 넣음
  // 하위 메뉴 (사용자 요청 2026-11-29): 전체개요 · 여행장소 · 일정관리 · 예산관리 · 맛집탐방(views/food.js) · 준비물. 주소의 sec 값은 그대로
  const MENU = [["overview", "전체개요"], ["places", "여행장소"], ["schedule", "일정관리"], ["budget", "예산관리"], ["food", "맛집탐방"], ["prep", "준비물"]];
  // 휴대폰의 짧은 이름 — 여섯 메뉴가 밀지 않아도 한 줄에 다 보이게 (한 줄 메뉴에서만, trip-mobile.css 의 .tl-l · .tl-s)
  const SHORT = { overview: "개요", places: "장소", schedule: "일정", budget: "예산", food: "맛집", prep: "준비물" };
  const twoNames = (long, short) => (long === short ? long : `<span class="tl-l">${long}</span><span class="tl-s">${short}</span>`);
  const OWNERS = [["", "미정"], ["groom", "신랑"], ["bride", "신부"], ["both", "공동"]];
  const ownerLabel = (v) => (OWNERS.find(([k]) => k === v) || ["", ""])[1];
  const BUDGET_CATS = ["항공권", "교통", "숙소", "관광 및 티켓", "식비", "쇼핑", "준비물", "예비비", "기타"];
  const PAY = [["unknown", "미확인"], ["planned", "결제 예정"], ["paid", "결제 완료"]];
  const KINDS = [["flight", "항공"], ["train", "기차"], ["pass", "교통권"], ["local", "현지 교통"], ["route", "이동 방법"]];
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  // 일정 유형 (아이콘 없이 글자 + 은은한 배경)
  const TYPES = [["sight", "관광"], ["meal", "식사"], ["cafe", "카페"], ["transit", "이동"], ["stay", "숙소"], ["shop", "쇼핑"], ["rest", "휴식"], ["etc", "기타"]]; // 숙소 · 쇼핑은 예전 일정에만 (고르는 유형은 sched-modal.js 의 MAIN_TYPES)
  const typeLabel = (k) => (TYPES.find(([t]) => t === k) || ["", ""])[1];
  const MOVES = ["도보", "지하철 · 버스", "기차", "택시 · 우버", "항공", "기타"];
  const PLACE_CATS = ["관광지", "맛집", "카페", "쇼핑", "기타"];
  const PLACE_STATUS = [["review", "검토 중"], ["confirmed", "방문 확정"], ["hold", "방문 보류"], ["visited", "방문 완료"]];

  /* ---------- 작은 도우미 ---------- */
  const dnum = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  const md = (iso) => { if (!iso) return ""; const [, m, d] = iso.split("-").map(Number); return `${m}.\u00a0${d}.`; }; // 날짜 가운데서 줄이 바뀌지 않게
  const wday = (iso) => WD[new Date(dnum(iso) * 86400000).getUTCDay()];
  const won = (n) => (n == null || n === "" || !isFinite(n) ? "—" : `${Math.round(n).toLocaleString("ko-KR")}원`);
  const today = () => JJ.anniv.todayISO();
  const link = (sec, extra) => `#/trips?${tabQ()}sec=${sec}&trip=${TRIP}${extra || ""}`;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const bar = (p) => `<span class="hm-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></span>`;
  const info = () => (T().trip(TRIP) || {}).info || {};
  // 영역별 화면(page-deck.js, v3.20) — 영역 하나. 이름은 PC 오른쪽 점 메뉴의 글자
  const pg = (name, html, cls) => `<div class="pg-sec hm-pg${cls ? ` ${cls}` : ""}" data-pg-sec="${esc(name)}">${html}</div>`;
  const list = (coll) => T().items(TRIP, coll);

  /* ---------- 같은 종류의 여행 여러 개 ---------- */
  const isHmTrip = (t) => !!t && kindOf(t.id) === KIND && !(t.info || {}).archived;
  const tripTitle = (t) => ((t && t.info && t.info.title) || K().label);
  function hmTrips() {
    const xs = T().trips().filter(isHmTrip);
    if (KIND === "honeymoon") {
      if (!T().trip("honeymoon")) xs.push({ id: "honeymoon", info: { title: "신혼여행" } }); // 서버에 아직 첫 여행이 없을 때
      const key = (t) => ((t.info || {}).start || "9999") + "|" + (t.id === "honeymoon" ? "0" : t.id);
      return xs.sort((a, b) => (key(a) < key(b) ? -1 : 1));
    }
    // 해외 · 국내: 다가오는 여행(가까운 순 · 날짜 미정은 뒤) → 다녀온 여행(최근 순)
    const st = (t) => (t.info || {}).start || "9999", past = (t) => isPast(t);
    return xs.sort((a, b) => (past(a) !== past(b) ? (past(a) ? 1 : -1) : (st(a) < st(b) ? -1 : st(a) > st(b) ? 1 : a.id < b.id ? -1 : 1) * (past(a) ? -1 : 1)));
  }
  const isPast = (t) => { const i = (t && t.info) || {}; return !!i.start && (i.end || i.start) < today(); };
  function pickTrip(params, kind) {
    if (kind && KINDS_[kind]) KIND = kind;
    const xs = hmTrips(), ok = (id) => xs.some((t) => t.id === id);
    let id = ((params && params.query) || {}).trip;
    if (!ok(id)) { try { id = localStorage.getItem(LAST_TRIP()); } catch (e) { id = null; } }
    if (!ok(id)) id = xs.length ? xs[0].id : KIND === "honeymoon" ? "honeymoon" : ""; // 해외 · 국내는 아직 여행이 없을 수 있음
    if (id !== TRIP) { cal = null; geoPick = { country: "" }; } // 다른 여행으로 바뀌면 열려 있던 달력 · 국가 선택 닫기
    TRIP = id;
    if (id) try { localStorage.setItem(LAST_TRIP(), id); } catch (e) {}
    return id;
  }
  const period = (i) => (i.start ? `${md(i.start)}${i.end && i.end !== i.start ? ` – ${md(i.end)}` : ""}` : "기간 미정");
  // 스크롤했을 때의 한 줄 메뉴 (trip-nav.js)
  function slimBar(sec) {
    const now = KIND, cur = T().trip(TRIP) || { id: TRIP, info: {} };
    const groups = ["honeymoon", "domestic", "abroad"].map((k) => {
      KIND = k;
      const tq = tabQ(), trips = hmTrips().map((t) => ({ href: `#/trips?${tq}sec=${sec}&trip=${t.id}`, name: esc(tripTitle(t)), period: esc(period(t.info || {})), on: k === now && t.id === TRIP }));
      return { label: K().label, href: k === "honeymoon" ? "#/trips" : `#/trips?tab=${k}`, on: k === now, trips };
    });
    KIND = now;
    return JJ.tripNav.html({ deck: deckOn(sec), kind: K().label, name: esc(tripTitle(cur)), period: esc(period(cur.info || {})), info: KIND !== "honeymoon", groups, menu: MENU.map(([k, l]) => [link(k), twoNames(l, SHORT[k]), k === sec]) });
  }
  function tripBar(sec) {
    return `<div class="hm-trips" role="group" aria-label="${K().label} 선택"><div class="hm-trips__list">${hmTrips().map((t) => {
      const on = t.id === TRIP;
      return `<a class="hm-trip${on ? " is-active" : ""}${KIND !== "honeymoon" && isPast(t) ? " is-past" : ""}" href="#/trips?${tabQ()}sec=${sec === "none" ? "overview" : sec}&trip=${t.id}"${on ? ' aria-current="true"' : ""}><strong>${esc(tripTitle(t))}</strong><span>${esc(period(t.info || {}))}</span></a>`;
    }).join("")}<button class="hm-trip hm-trip--add" type="button" data-trip-add>+ 여행 추가</button>${KIND !== "honeymoon" && TRIP ? `<button class="hm-trip hm-trip--info" type="button" data-edit-info>여행 정보</button>` : ""}</div></div>`;
  }
  function tripForm() {
    return `<div class="hm-form__head"><strong>새 ${K().label}</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid">
        <div class="field"><label class="field__label" for="hmt-title">여행 이름</label><input class="input" id="hmt-title" name="title" type="text" maxlength="30" placeholder="${K().ex}" autocomplete="off"></div>
        <div class="field"><label class="field__label" for="hmt-start">시작일</label><input class="input" id="hmt-start" name="start" type="date"></div>
        <div class="field"><label class="field__label" for="hmt-end">종료일</label><input class="input" id="hmt-end" name="end" type="date"></div>
      </div>
      <p class="hm-meta">여행마다 장소 · 일정 · 예산 · 준비물을 따로 관리해요. 기간은 나중에 정해도 돼요.${isKR() ? " 당일 여행은 시작일과 종료일을 같게 적어요." : ""}</p>
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot"><button class="btn btn--primary btn--sm" type="submit">여행 만들기</button></div>`;
  }
  const multiline = (s) => (s ? `<p class="hm-pre">${esc(s)}</p>` : "");
  const actions = (coll, id, opt) => `<span class="hm-acts">${opt && opt.move ? `<button class="hm-act" type="button" data-move="-1" data-coll="${coll}" data-id="${esc(id)}" aria-label="위로">위</button><button class="hm-act" type="button" data-move="1" data-coll="${coll}" data-id="${esc(id)}" aria-label="아래로">아래</button>` : ""}<button class="hm-act" type="button" data-edit="${coll}" data-id="${esc(id)}">수정</button><button class="hm-act hm-act--del" type="button" data-del="${coll}" data-id="${esc(id)}">삭제</button></span>`;

  /* ---------- 경비 계산 (원본은 budget 하나 — 예산관리 · 개요가 같은 계산을 씀: budget.js 의 calc) ---------- */
  // 전체 경비 = 결제 완료 + 미결제 가 항상 맞도록: 결제가 끝난 항목은 실제 결제액, 나머지는 예상 금액(이미 낸 돈이 더 많으면 낸 돈)
  function money() {
    const c = JJ.hmBudget.calc({ list, info });
    const total = c.lines.reduce((s, l) => s + (l.st === "paid" ? l.paid : Math.max(l.plan || 0, l.paid)), 0);
    return { total, paid: c.paid, unpaid: Math.max(0, total - c.paid), noKrw: c.noKrw };
  }

  /* ---------- 입력 양식 (항목 종류별 필드 목록으로 한 번에) ---------- */
  function fieldsFor(coll) {
    const sel = (k, label, opts) => ({ k, label, type: "select", opts });
    const txt = (k, label, req) => ({ k, label, type: "text", req });
    switch (coll) {
      // 일정은 모달(sched-modal.js)에서
      case "days": return [{ k: "memo", label: "당일 여행 메모", type: "textarea" }];
      case "places": return [
        txt("name", "장소명", true),
        { k: "site", label: "참고 사이트", type: "url" },
        sel("cityId", "도시", [["", "선택 안 함"], ...activeCities().map((c) => [c.id, cityName(c)])]),
        sel("category", "분류", PLACE_CATS.map((c) => [c, c])),
        sel("status", "방문 상태", PLACE_STATUS),
        sel("priority", "방문 우선순위", [["", "없음"], ["high", "높음"], ["mid", "보통"], ["low", "낮음"]]),
        txt("address", "주소"), { k: "link", label: "지도 · 참고 링크", type: "url" },
        txt("hours", "운영시간"), txt("closed", "휴무일"), txt("fee", "입장료"),
        { k: "reason", label: "추천 이유", type: "textarea" }, { k: "memo", label: "상세 메모 · 상대방 의견", type: "textarea" }];
      case "stay": return [
        sel("cityId", "도시", (geoInfo().cityList || []).map((c) => [c.id, cityName(c)])),
        sel("type", "방문 유형", STAY_TYPES),
        { k: "start", label: "도착일", type: "date", req: true }, { k: "end", label: "출발일", type: "date" },
        { k: "arrTime", label: "도착 시간", type: "time" }, { k: "depTime", label: "출발 시간", type: "time" },
        sel("baseStayId", "당일 방문의 출발 거점", [["", "없음"], ...stayList().filter((s) => s.type === "stay").map((s) => [s.id, `${s.name} ${md(s.start)}–${md(s.end)}`])]),
        { k: "fixed", label: "날짜 확정 (예약 등 — 순서를 바꿔도 날짜 유지)", type: "check" },
        { k: "memo", label: "상세 메모", type: "textarea" }];
      case "citymemo": return [{ k: "memo", label: "도시 메모", type: "textarea" }];
      case "move": return [
        sel("mode", "이동수단", [["", "미정"], ...MOVES.map((m) => [m, m])]),
        { k: "minutes", label: "예상 이동시간(분)", type: "number" }, txt("route", "이동 경로"),
        { k: "detail", label: "상세 이동 방법", type: "textarea" }, { k: "link", label: "참고 링크", type: "url" }];
      case "transport": return [
        sel("kind", "종류", KINDS), txt("title", "이름"), txt("from", "출발지"), txt("to", "목적지"),
        { k: "date", label: "출발 날짜", type: "date" }, { k: "depTime", label: "출발 시간", type: "time" },
        { k: "arrDate", label: "도착 날짜", type: "date" }, { k: "arrTime", label: "도착 시간", type: "time" },
        txt("carrier", "운송사"), txt("duration", "소요 시간"), txt("seat", "좌석 · 등급"), txt("city", "도시"),
        sel("budgetId", "경비 항목 (금액은 경비에서)", [["", "연결 안 함"], ...list("budget").map((x) => [x.id, `${x.category} · ${x.title}`])]),
        { k: "detail", label: "환승 방법 · 상세 경로", type: "textarea" }, { k: "caution", label: "주의사항", type: "textarea" },
        { k: "link", label: "참고 링크", type: "url" }];
      case "budget": return [
        sel("category", "분류", BUDGET_CATS.map((c) => [c, c])), txt("title", "항목", true),
        { k: "estimate", label: "예상 금액(원)", type: "number" }, { k: "actual", label: "실제 결제 금액(원)", type: "number" },
        sel("currency", "외화", [["KRW", "원화만"], ["EUR", "유로(EUR)"], ["USD", "달러(USD)"], ["JPY", "엔(JPY)"], ["CHF", "스위스 프랑(CHF)"], ["GBP", "파운드(GBP)"], ["CNY", "위안(CNY)"], ["TWD", "대만 달러(TWD)"], ["HKD", "홍콩 달러(HKD)"], ["THB", "바트(THB)"], ["VND", "동(VND)"], ["SGD", "싱가포르 달러(SGD)"], ["AUD", "호주 달러(AUD)"]]),
        { k: "foreignAmount", label: "외화 금액", type: "number", step: "0.01" }, { k: "fxRate", label: "적용 환율", type: "number", step: "0.01" },
        sel("payer", "결제자", OWNERS), sel("status", "결제 상태", PAY), { k: "paidAt", label: "결제일", type: "date" },
        { k: "detail", label: "세부 내용", type: "textarea" }, txt("note", "비고")];
      // 장바구니 화면은 뺐지만 예산관리에 포함된 상품(inBudget)은 거기서 이 양식으로 고침
      case "cart": return [txt("name", "상품명", true), { k: "estimate", label: "예상 가격(원)", type: "number" }, { k: "actual", label: "실제 구매 가격(원)", type: "number" }, { k: "link", label: "상품 · 구매 링크", type: "url" }, sel("owner", "구매 담당", OWNERS), { k: "bought", label: "구매 완료", type: "check" }, { k: "inBudget", label: "여행 경비에 포함 (예산관리에 반영)", type: "check" }, { k: "memo", label: "메모", type: "textarea" }, { k: "detail", label: "상세 상품 정보", type: "textarea" }];
      default: return [];
    }
  }
  const TITLES = { days: "당일 메모", move: "이동 정보", places: "장소", stay: "방문 기간", citymemo: "도시 메모", transport: "교통", budget: "경비 항목", cart: "장바구니 상품" };
  function formHtml(coll, item) {
    const v = item || {};
    const f = fieldsFor(coll).map((x) => {
      const id = `hmf-${x.k}`;
      const val = x.k === "fixed" ? (v.fixed ? "1" : "") : v[x.k] == null ? "" : v[x.k];
      const req = x.req ? ' required aria-required="true"' : "";
      if (x.type === "check") return `<label class="switch hm-form__check"><input type="checkbox" name="${x.k}" role="switch"${val ? " checked" : ""}><span class="switch__track" aria-hidden="true"></span><span>${x.label}</span></label>`;
      const label = `<label class="field__label" for="${id}">${x.label}${x.req ? '<span class="req" aria-hidden="true">*</span>' : ""}</label>`;
      if (x.type === "select") return `<div class="field">${label}<select class="input" id="${id}" name="${x.k}">${x.opts.map(([k, l]) => `<option value="${esc(k)}"${String(val) === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div>`;
      if (x.type === "textarea") return `<div class="field hm-form__wide">${label}<textarea class="textarea textarea--sm" id="${id}" name="${x.k}" maxlength="4000">${esc(val)}</textarea></div>`;
      return `<div class="field">${label}<input class="input" id="${id}" name="${x.k}" type="${x.type}"${x.step ? ` step="${x.step}"` : ""} value="${esc(val)}"${req} autocomplete="off"></div>`;
    }).join("");
    return `<div class="hm-form__head"><strong>${item && item.id ? "수정" : "추가"} · ${TITLES[coll]}</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid">${f}</div>
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot"><button class="btn btn--primary btn--sm" type="submit">저장</button></div>`;
  }
  function readForm(form, coll, base) {
    const out = { ...(base || {}) };
    if (out.source === "sheet") out.source = "sheet-edited"; // 시트에서 온 항목을 사용자가 고치면 「시트 자료 해제」 때 지우지 않음
    for (const x of fieldsFor(coll)) {
      const el = form.elements[x.k];
      if (!el) continue;
      if (x.type === "check") out[x.k] = el.checked;
      else if (x.type === "number") out[x.k] = el.value === "" ? null : Number(el.value);
      else out[x.k] = el.value.trim();
      if (x.req && !out[x.k]) throw Object.assign(new Error(`${x.label}을(를) 입력해 주세요.`), { field: x.k });
    }
    if (coll === "budget" && out.estimate == null && out.foreignAmount != null && out.fxRate != null) out.estimate = Math.round(out.foreignAmount * out.fxRate);
    if (coll === "budget" && out.currency === "KRW") { out.foreignAmount = null; out.fxRate = null; }
    return out;
  }

  /* ---------- 화면: 전체개요 — 여행장소 · 일정관리 · 예산관리의 정보를 모아 보여 주는 대시보드 (여기서 입력 · 수정하지 않음) ----------
     여행 기본 정보(제목 · 기간 · D-day · 도시 카드) → 여행 일정(도시 띠 + 날짜 카드) → 여행 예산(도넛 + 금액). 모양은 overview.css */
  // 받침에 따라 「와/과」 (한글이 아니면 「와」)
  const andKo = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? "과" : "와"; };
  const joinKo = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join("·")}${andKo(xs[xs.length - 2])} ${xs[xs.length - 1]}`);
  const mdw = (iso) => `${md(iso)}(${wday(iso)})`;
  function ovTitle(i, stays) {
    const main = stays.filter((s) => s.type !== "transit");
    const src = main.length ? main : stays;
    const codes = [...new Set(src.map((s) => s.country).filter(Boolean))];
    const all = codes.length ? codes : (i.countries || []).map((c) => c.code);
    const names = [...new Set(src.map((s) => shortKo(s.name)).filter(Boolean))];
    const country = all.map((c) => `<span>${JJ.geo.flag(c)}${esc((JJ.geo.country(c) || { ko: c }).ko)}</span>`).join("");
    if (isKR()) {
      const regs = [...new Set(src.map((s) => (cityOf(s.cityId) || {}).admin).filter(Boolean))].filter((r) => !names.includes(r));
      return `<h1 class="ov-title">${regs.length ? `<span class="ov-title__country"><span>${esc(regs.join("·"))}</span></span>` : ""}<span class="ov-title__city">${esc(joinKo(names) || tripTitle(T().trip(TRIP)))}</span></h1>`;
    }
    const city = joinKo(names) || (all.length ? "" : tripTitle(T().trip(TRIP)));
    return `<h1 class="ov-title">${country ? `<span class="ov-title__country">${country}</span>` : ""}${city ? `<span class="ov-title__city">${esc(city)}</span>` : ""}</h1>`;
  }
  // 도시별 카드: 같은 도시를 여러 번 방문하면 한 장에 (숙박 일수 합계 · 기간 나열)
  function ovCities(stays) {
    const ids = [...new Set(stays.map((s) => s.cityId))].filter((id) => cityOf(id));
    if (!ids.length) return "";
    const cols = ids.length <= 4 ? ids.length : ids.length === 5 || ids.length % 3 === 0 ? 3 : 4;
    return `<ul class="ov-cities" role="list" style="--cols:${cols}" data-n="${ids.length}">${ids.map((id) => {
      const xs = stays.filter((s) => s.cityId === id), c = cityOf(id);
      const n = xs.reduce((a, s) => a + (s.type === "stay" ? nightsOf(s) : 0), 0);
      const when = xs.filter((s) => s.start).map((s) => `${mdw(s.start)}${s.end && s.end !== s.start ? ` ~ ${mdw(s.end)}` : ""}`).join(", ") || "기간 미정";
      const badge = n ? `${n}박` : xs.some((s) => s.type === "stay") ? "" : stayLabel(xs[0].type);
      return `<li class="ov-city">${cityImg(c, "ov-city__img")}
        <p class="ov-city__row"><span class="ov-city__main"><strong>${esc(shortKo(cityName(c)))}</strong><span class="ov-city__when">${when}</span></span>${badge ? `<span class="ov-city__n">${badge}</span>` : ""}</p></li>`;
    }).join("")}</ul>`;
  }
  // 도시 띠: 일정관리와 같은 기준(도착일 ≤ 날짜 < 출발일, 마지막 도시는 종료일까지)으로 하루 단위 — 4박이면 카드 4장 길이
  function ovBands(days, stays) {
    const groups = cityGroups(days);
    if (groups.every((g) => g.key === "trip")) return "";
    // 색: 여행장소의 도시 색을 쓰되 서로 겹치면 아직 안 쓴 색으로
    const color = {}, used = new Set();
    const cityIdOf = (g) => (stays.find((s) => `c-${s.id}` === g.key) || {}).cityId;
    groups.forEach((g) => {
      const id = cityIdOf(g);
      if (!id || color[id]) return;
      const own = colorOf(cityOf(id));
      color[id] = used.has(own) ? CITY_COLORS.find((c) => !used.has(c)) || own : own;
      used.add(color[id]);
    });
    return `<div class="ov-bands">${groups.map((g) => { const id = cityIdOf(g); return `<span class="ov-band${id ? "" : " ov-band--gap"}" style="grid-column:span ${g.days.length}"><span${id ? ` style="background:${color[id]}" title="${esc(g.label)}"` : ""}>${id ? esc(g.label) : ""}</span></span>`; }).join("")}</div>`;
  }
  function ovSchedule(i, stays) {
    const days = i.start && i.end && i.end >= i.start ? tripDays() : [];
    const cnt = {};
    list("schedule").forEach((x) => { cnt[x.date] = (cnt[x.date] || 0) + 1; });
    const t = today();
    const body = days.length ? `<div class="ov-days" tabindex="0" role="region" aria-label="날짜별 일정 (좌우로 넘겨 보기)"><div class="ov-track" style="--n:${days.length}">
        ${ovBands(days, stays)}
        <ol class="ov-daylist" role="list">${days.map((d) => { const n = cnt[d.date] || 0; return `<li><button type="button" class="ov-day${n ? "" : " is-empty"}${d.date === t ? " is-today" : ""}" data-ov-day="${d.date}" aria-haspopup="dialog"${d.date === t ? ' aria-current="date"' : ""}>
          <span class="ov-day__n">DAY ${d.dayN}</span><strong>${md(d.date)}</strong><span class="ov-day__w">${wday(d.date)}</span><span class="ov-day__c">${n ? `일정 ${n}개` : "일정 없음"}</span></button></li>`; }).join("")}</ol>
      </div></div>` : `<p class="hm-empty">여행장소에서 여행 기간을 정하면 날짜별 일정이 보여요.</p>`;
    return `<section class="ov-sec" aria-labelledby="ov-sched-t"><div class="ov-sec__head"><h2 id="ov-sched-t">여행 일정</h2><a href="${link("schedule")}">전체 일정 보기</a></div>${body}</section>`;
  }
  function ovBudget() {
    const m = money();
    let p = m.total ? Math.min(100, Math.round((m.paid / m.total) * 100)) : 0;
    if (p === 100 && m.unpaid > 0) p = 99; // 조금이라도 남으면 100% 로 올려 쓰지 않음
    const len = 2 * Math.PI * 45, on = m.total ? Math.min(1, m.paid / m.total) * len : 0;
    const sum = (l, v) => `<div><dt>${l}</dt><dd>${won(v)}</dd></div>`;
    return `<section class="ov-sec" aria-labelledby="ov-bud-t"><div class="ov-sec__head"><h2 id="ov-bud-t">여행 예산</h2><a href="${link("budget")}">예산관리 보기</a></div>
      <div class="ov-budget">
        <div class="ov-donut" role="img" aria-label="결제 완료 ${p}%">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ov-donut__bg" cx="50" cy="50" r="45"/>${on > 0 ? `<circle class="ov-donut__on" cx="50" cy="50" r="45" stroke-dasharray="${on.toFixed(2)} ${len.toFixed(2)}" transform="rotate(-90 50 50)"/>` : ""}</svg>
          <span><b>${p}%</b><em>결제 완료</em></span>
        </div>
        <dl class="ov-sums">${sum("전체 경비", m.total)}${sum("결제 완료", m.paid)}${sum("미결제 금액", m.unpaid)}</dl>
      </div>
      ${m.noKrw ? `<p class="ov-note">환율이 정해지지 않은 외화 경비 ${m.noKrw}건은 합계에서 빠져 있어요.</p>` : ""}
    </section>`;
  }
  function overview() {
    const i = geoInfo(), t = today(), stays = stayList();
    const ok = i.start && i.end && i.end >= i.start;
    const nights = ok ? dnum(i.end) - dnum(i.start) : 0;
    const until = i.start ? dnum(i.start) - dnum(t) : null;
    const dday = until == null ? null : until > 0 ? ["여행까지", `D-${until}`] : until === 0 ? ["여행까지", "D-DAY"] : ok && t <= i.end ? ["여행 중", `DAY ${1 - until}`] : ["여행 종료", `D+${dnum(t) - dnum(ok ? i.end : i.start)}`];
    const year = (d) => `${d.slice(0, 4)}. `;
    return `<div class="ov">
      ${pg("여행 정보", `<section class="ov-sec ov-intro" aria-label="여행 기본 정보">
        <div class="ov-head">
          <div class="ov-head__main">
            ${ovTitle(i, stays)}
            <p class="ov-period">${ok ? `<span>${year(i.start)}${mdw(i.start)}${nights ? ` – ${i.end.slice(0, 4) !== i.start.slice(0, 4) ? year(i.end) : ""}${mdw(i.end)}` : ""}</span><span>${nights ? `${nights}박 ${nights + 1}일` : "당일"}</span>` : `<a class="hm-link" href="${link("places")}">여행장소에서 여행 기간을 정해 주세요</a>`}</p>
          </div>
          ${dday ? `<p class="ov-dday"><span>${dday[0]}</span><strong>${dday[1]}</strong></p>` : ""}
        </div>
        ${ovCities(stays) || `${JJ.ui.scene("trip")}<p class="hm-empty">여행장소에서 ${isKR() ? "지역을" : "도시를"} 추가하면 사진이 보여요.</p>`}
      </section>`, "hm-pg--intro")}
      ${pg("일정 · 예산", `${ovSchedule(i, stays)}${ovBudget()}`, "hm-pg--ovrest")}
      <dialog class="hm-event-dialog ov-dialog" data-travel-detail data-dismiss-backdrop aria-labelledby="hm-detail-title"></dialog>
    </div>`;
  }
  // 날짜 카드의 창: 그날 일정의 세부 내용 (보기만 — 고치기는 일정관리에서)
  function ovDayDetail(date) {
    const day = tripDays().find((d) => d.date === date) || {}, xs = dayItems(date);
    const names = staysOn(date).map((s) => shortKo(s.name)).filter((x, k, a) => x && x !== a[k - 1]);
    return `<div class="hm-evd ov-dd">
      <header class="hm-evd__head"><div><p class="hm-evd__date">${[day.dayN ? `DAY ${day.dayN}` : "", esc(names.join(" → "))].filter(Boolean).join(" · ")}</p><h2 id="hm-detail-title">${mdw(date)}</h2></div><button class="hm-act" type="button" data-travel-close>닫기</button></header>
      ${day.memo ? `<p class="ov-dd__memo">${esc(day.memo)}</p>` : ""}
      ${xs.length ? `<ol class="ov-dd__list" role="list">${xs.map((x) => { const sp = span(x); return `<li>
        <p class="ov-dd__time">${sp.s == null ? "시간 미정" : `${hhmm(sp.s)}${sp.e != null ? ` ~ ${hhmm(sp.e)}${sp.e >= 1440 ? " (다음 날)" : ""}` : ""}`}</p>
        <div class="ov-dd__body"><h3>${esc(x.title)}</h3>${`<dl>${eventRows(x, true).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`}</div></li>`; }).join("")}</ol>` : '<p class="hm-empty">이 날은 등록된 일정이 없어요.</p>'}
    </div>`;
  }
  // 전체개요에서 「여행 정보 수정」 버튼을 뺌(사용자 요청 2026-11-29) — 여행 이름 바꾸기 · 여행 삭제를 다른 곳에 둘 때 다시 씀
  function infoForm() {
    const i = geoInfo();
    return `<div class="hm-form__head"><strong>여행 정보</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid">
        <div class="field"><label class="field__label" for="hmi-title">여행 이름</label><input class="input" id="hmi-title" name="title" type="text" maxlength="30" value="${esc(tripTitle(T().trip(TRIP)))}" autocomplete="off"></div>
        <div class="field"><label class="field__label" for="hmi-start">시작일</label><input class="input" id="hmi-start" name="start" type="date" value="${esc(i.start)}"></div>
        <div class="field"><label class="field__label" for="hmi-end">종료일</label><input class="input" id="hmi-end" name="end" type="date" value="${esc(i.end)}"></div>
        <div class="field"><label class="field__label" for="hmi-limit">전체 여행 예산(원)</label><input class="input" id="hmi-limit" name="budgetLimit" type="number" value="${esc(i.budgetLimit)}"></div>
      </div>
      <p class="hm-meta">${isKR() ? "지역과 지역별" : "국가 · 도시 · 도시별"} 방문 기간은 「여행장소」에서 정해요.</p>
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot">${hmTrips().length > 1 || KIND !== "honeymoon" ? `<button class="hm-act hm-act--del" type="button" data-trip-del>이 여행 삭제</button>` : ""}<button class="btn btn--primary btn--sm" type="submit">저장</button></div>`;
  }

  /* ---------- 여행지 구조: 국가 → 도시(정보) → 방문 구간(체류) ----------
     info.countries: [{ code }]                         — ISO 3166-1 alpha-2
     info.cityList:  [{ id, qid, country, ko, en, local, admin, tz, image, imageTried, memo }]  — 도시 자체 정보(중복 등록 안 함)
     info.stays:     [{ id, cityId, type: stay|day|transit, start, end, arrTime, depTime, baseStayId, order, memo }] — 실제 방문 구간(같은 도시 여러 번 가능)
     예전 info.cities(이름 · 기간만)는 처음 고칠 때 새 구조로 옮김 (KNOWN 의 국가만 채우고 나머지는 국가 미정) */
  const KNOWN = { 파리: "FR", 바르셀로나: "ES", 세비야: "ES" };
  const STAY_TYPES = [["stay", "숙박"], ["day", "당일 방문"], ["transit", "경유"]];
  const stayLabel = (k) => (STAY_TYPES.find(([t]) => t === k) || STAY_TYPES[0])[1];
  function migrated(i0) {
    const i = { ...i0 };
    if (Array.isArray(i.stays)) return i;
    const cityList = [], stays = [], codes = new Set((i.countries || []).map((c) => c.code));
    (i.cities || []).forEach((c, n) => {
      let city = cityList.find((x) => x.ko === c.name);
      if (!city) { city = { id: c.id || `city-${n}`, qid: "", country: KNOWN[c.name] || "", ko: c.name, en: "", local: "", admin: "", tz: "", image: c.photo || null }; cityList.push(city); }
      if (city.country) codes.add(city.country);
      stays.push({ id: `st-${c.id || n}`, cityId: city.id, type: "stay", start: c.start || "", end: c.end || "", arrTime: "", depTime: "", baseStayId: "", order: n + 1, memo: "" });
    });
    i.countries = [...codes].map((code) => ({ code }));
    i.cityList = cityList;
    i.stays = stays;
    delete i.cities;
    return i;
  }
  const geoInfo = () => migrated(info());
  const cityOf = (id) => (geoInfo().cityList || []).find((c) => c.id === id) || null;
  // 선택한 도시 = 방문 구간이 있는 도시. 마지막 방문을 지우면 선택에서도 빠짐(방문이 없는 도시는 화면에 보이지 않음)
  const visited = (id) => (geoInfo().stays || []).some((s) => s.cityId === id);
  const visitedCities = () => (geoInfo().cityList || []).filter((c) => visited(c.id));
  const cityLinked = (id) => list("places").some((x) => x.cityId === id) || list("food").some((x) => x.cityId === id);
  // 장소 양식 · 맛집탐방에서 고를 도시: 선택한 도시 + 이미 장소 · 맛집이 연결된 도시
  const activeCities = () => (geoInfo().cityList || []).filter((c) => visited(c.id) || cityLinked(c.id));
  // 방문 구간 하나 삭제. 그 도시의 마지막 방문이면 도시도 선택에서 삭제
  // (연결된 장소 · 맛집, 도시 메모, 직접 고른 이미지가 있으면 그 자료를 위해 도시 정보는 보관 — 다시 추가하면 그대로 이어짐)
  function dropStay(id) {
    const i = geoInfo(), s0 = (i.stays || []).find((s) => s.id === id);
    if (!s0) return false;
    const stays = i.stays.filter((s) => s.id !== id).map((s) => (s.baseStayId === id ? { ...s, baseStayId: "" } : s));
    const last = !stays.some((s) => s.cityId === s0.cityId), c = cityOf(s0.cityId);
    const keep = !last || !c || cityLinked(c.id) || c.memo || (c.image && c.image.source !== "auto");
    saveStays(stays, keep ? null : { cityList: i.cityList.filter((x) => x.id !== s0.cityId) });
    return last;
  }
  const cityName = (c) => (c ? c.ko || c.en || c.local : "");
  const nightsOf = (s) => (s.start && s.end ? Math.max(0, dnum(s.end) - dnum(s.start)) : 0);
  // 날짜 순 방문 구간 (+ 도시 이름 · 이미지). 일정 날짜 띠 · 개요 · 장소가 모두 이것을 씀
  function stayList() {
    const i = geoInfo();
    return (i.stays || []).map((s) => { const c = cityOf(s.cityId) || {}; return { ...s, name: cityName(c), image: c.image, country: c.country }; })
      .sort((a, b) => (a.order || 0) - (b.order || 0) || ((a.start || "9") < (b.start || "9") ? -1 : 1)); // 방문 순서(order) 기준
  }
  function saveGeo(patch) { T().setInfo(TRIP, { ...geoInfo(), ...patch }); }

  const imgCands = {}; // 도시별 후보 (이 화면에서만)
  // Wikimedia Commons 파일 검색 (다른 이미지 찾기) — 라이선스 정보가 있는 것만
  async function commonsSearch(q) {
    const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=" + encodeURIComponent(q + " filetype:bitmap") + "&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800";
    const res = await fetch(url);
    const pages = Object.values((await res.json()).query?.pages || {});
    const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").trim().slice(0, 120);
    return pages.map((p) => { const ii = (p.imageinfo || [])[0] || {}; const m = ii.extmetadata || {}; return { thumb: ii.thumburl, page: ii.descriptionurl, file: p.title.replace(/^File:/, ""), title: p.title.replace(/^File:/, "").replace(/.[a-z]+$/i, ""), author: strip(m.Artist && m.Artist.value), license: strip(m.LicenseShortName && m.LicenseShortName.value), licenseUrl: (m.LicenseUrl && m.LicenseUrl.value) || "" }; })
      .filter((x) => x.thumb && x.license && !/map|flag|coat of arms|logo/i.test(x.file)).slice(0, 6);
  }

  /* ---------- 대표 이미지: 자동 조회(관광지 → 도시) · 캐싱 · 사용자 선택은 덮어쓰지 않음 ---------- */
  const imgBusy = new Set();
  async function autoImage(cityId, force) {
    const c = cityOf(cityId);
    if (!c || imgBusy.has(cityId) || !JJ.geo) return;
    if (!force && (c.image || c.imageTried)) return;
    if (c.image && c.image.source !== "auto" && !force) return;
    imgBusy.add(cityId);
    try {
      let qid = c.qid;
      if (!qid && isKR() && c.ko) qid = await JJ.geo.findKR(c.ko, JJ.krRegions.full(c.admin || ""));
      else if (!qid && c.country && c.ko) { const r = await JJ.geo.searchCities(c.country, c.ko); const hit = r.find((x) => x.ko === c.ko) || r[0]; qid = hit ? hit.id : ""; }
      const cands = qid ? await JJ.geo.imageCandidates(qid) : [];
      const cur = cityOf(cityId);
      const next = { ...cur, qid: qid || cur.qid, imageTried: true };
      if (cands.length && (!cur.image || cur.image.source === "auto")) next.image = { ...cands[0], source: "auto", focus: "50% 50%" };
      saveGeo({ cityList: geoInfo().cityList.map((x) => (x.id === cityId ? next : x)) });
    } catch (e) {
      // 조회 실패해도 도시 등록은 그대로 — 나중에 「다시 조회」 가능
    } finally { imgBusy.delete(cityId); }
  }
  const cityImg = (c, cls) => {
    const im = c && c.image;
    if (!im) return `<span class="${cls} geo-noimg" aria-hidden="true"></span>`;
    const src = im.driveId ? "" : im.thumb || im.src || "";
    return im.driveId
      ? `<span class="${cls}"><img class="photo__drive" data-drive-id="${esc(im.driveId)}" alt="${esc(cityName(c))}" loading="lazy" style="object-position:${esc(im.focus || "50% 50%")}"></span>`
      : `<span class="${cls}"><img src="${esc(src)}" alt="${esc(im.title || cityName(c))}" loading="lazy" style="object-position:${esc(im.focus || "50% 50%")}"></span>`;
  };
  const credit = (im) => im && im.source !== "upload" && im.author !== undefined && im.license
    ? `<a class="geo-credit" href="${esc(im.page || "#")}" target="_blank" rel="noopener">${esc(im.title ? im.title + " · " : "")}${esc(im.author || "작자 미상")} · ${esc(im.license)}</a>` : "";

  /* ---------- 계획 단계 (실제 저장된 데이터로 자동 판단 + 사용자 검토 완료 / 해당 없음) ---------- */
  const STEPS = [
    ["s1", "여행지 설정", "places", "국가와 방문 도시를 등록해요"],
    ["s2", "체류 기간 설정", "places", "여행 기간과 도시별 방문 기간을 정해요"],
    ["s3", "교통·숙소 설정", "transport", "도시 사이 이동과 숙소 계획을 정리해요"],
    ["s4", "방문 장소 등록", "places", "가고 싶은 곳을 모으고 검토해요"],
    ["s5", "세부 일정 작성", "schedule", "날짜별 일정을 채우거나 자유 일정으로 둬요"],
    ["s6", "예약·경비 관리", "budget", "예약할 것과 예상 경비를 정리해요"],
    ["s7", "출국 준비", "prep", "출국 전 할 일과 준비물을 마무리해요"],
  ];
  function steps() {
    const i = geoInfo(), man = i.steps || {};
    const st = i.stays || [], places = list("places"), days = tripDays(), sched = list("schedule");
    const tasks = list("tasks"), pack = list("packing"), tr = list("transport"), bud = list("budget"), bk = list("bookings");
    const auto = {
      s1: (i.countries || []).length && (i.cityList || []).length ? "done" : (i.countries || []).length || (i.cityList || []).length ? "doing" : "todo",
      s2: i.start && i.end && st.length && st.every((s) => s.start && s.end) ? "done" : i.start || st.length ? "doing" : "todo",
      s3: tr.length ? "doing" : "todo",
      s4: places.length && places.every((p) => p.status && p.status !== "review") ? "done" : places.length ? "doing" : "todo",
      s5: days.length && days.every((d) => d.free || sched.some((x) => x.date === d.date)) ? "done" : sched.length ? "doing" : "todo",
      s6: bud.length || bk.length ? "doing" : "todo",
      s7: tasks.length + pack.length && tasks.every((x) => x.done) && pack.every((x) => x.packed) ? "done" : tasks.length + pack.length ? "doing" : "todo",
    };
    const out = STEPS.map(([key, label, sec, hint], n) => ({ key, n: n + 1, label, sec, hint, auto: auto[key], state: man[key] === "na" ? "na" : man[key] === "done" || auto[key] === "done" ? "done" : auto[key], manual: man[key] || "" }));
    const next = out.find((s) => s.state !== "done" && s.state !== "na");
    if (next) next.current = true;
    return { list: out, done: out.filter((s) => s.state === "done" || s.state === "na").length, next };
  }
  /* ---------- 화면: 일정 ----------
     - 날짜 띠: 도시별 체류 기간(info.cities: 도착일 ≤ 날짜 < 출발일)으로 묶음, 도시에 속하지 않는 날은 출국/귀국 여정
     - 보기: 일별(타임라인 + 오른쪽 그날 정보) | 전체(날짜별 요약)
     - 편집 모드에서만 수정 · 삭제 · 순서 변경(끌어서 놓기 / 위·아래) · 날짜 이동 · 복제 */
  let editMode = false;
  const LAST_DAY = "jj.hm.lastDay";
  const tmin = (t) => { if (!/^\d{2}:\d{2}$/.test(t || "")) return null; const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const hhmm = (n) => `${String(Math.floor(((n % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(((n % 60) + 60) % 60).padStart(2, "0")}`;
  const dur = (n) => (n == null ? "" : n >= 60 ? `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ""}` : `${n}분`);

  // 여행 기간의 날짜들 (info 기간 기준 → 기간 · 도시를 바꾸면 자동 반영). 시트에서 온 날짜별 원문은 days 에서
  function tripDays() {
    const i = info();
    if (!i.start || !i.end || i.end < i.start) return list("days");
    const src = new Map(list("days").map((d) => [d.date, d]));
    const out = [];
    for (let n = dnum(i.start), k = 1; n <= dnum(i.end); n++, k++) {
      const date = new Date(n * 86400000).toISOString().slice(0, 10);
      out.push({ ...(src.get(date) || { id: `d-${date.slice(5).replace("-", "")}`, date }), date, dayN: k });
    }
    return out;
  }
  // 날짜 → 도시 묶음 [{ key, label, tone, days: [...] }]
  function cityGroups(days) {
    // 숙박 · 경유 구간 기준 (당일 방문은 거점 도시 안에 포함). 도착일 ≤ 날짜 < 출발일, 같은 날 경유는 그날 하루
    const dated = stayList().filter((c) => c.start && c.end), sleeps = dated.filter((c) => c.type !== "day");
    const cities = sleeps.length ? sleeps : dated;
    const finalStay = cities.reduce((last, stay) => !last || stay.end >= last.end ? stay : last, null);
    const cityIds = [...new Set(cities.map((c) => c.cityId))];
    const groups = [];
    days.forEach((d) => {
      const c = cities.find((x) => (x.start === x.end ? d.date === x.start : d.date >= x.start && d.date < x.end)) || (finalStay?.end === d.date ? finalStay : null);
      const key = c ? `c-${c.id}` : "trip";
      const label = !c ? "여행 일정" : sleeps.length ? shortKo(c.name) : cities.filter((x) => x.start === d.date).map((x) => shortKo(x.name)).join(" · ") || shortKo(c.name); // 당일 여행은 그날 들르는 곳 모두
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.days.push(d);
      else groups.push({ key, label, days: [d], tone: c ? cityIds.indexOf(c.cityId) % 4 : "trip" });
      d.cityLabel = label;
    });
    return groups;
  }
  function pickDay(days, q) {
    const t = today();
    if (days.some((d) => d.date === q.day)) return q.day;
    if (days.length && t >= days[0].date && t <= days[days.length - 1].date) return t; // 여행 중이면 오늘
    try { const last = localStorage.getItem(LAST_DAY + "." + TRIP); if (days.some((d) => d.date === last)) return last; } catch (e) {}
    return days.length ? days[0].date : "";
  }

  // 일정 한 건의 시작 · 종료(분, 다음 날이면 +1440). 교통편이 연결돼 있으면 교통편 시간
  function span(x) {
    const tr = x.transportId && T().get(TRIP, "transport", x.transportId);
    let s = tmin(x.start), e = tmin(x.end), next = !!x.endNextDay;
    if (tr && s == null) { s = tmin(tr.depTime); e = tmin(tr.arrTime); next = !!(tr.arrDate && tr.date && tr.arrDate > tr.date); }
    if (s != null && e == null && Number(x.stayMin) > 0) e = s + Number(x.stayMin);
    if (s != null && e != null && next && e <= s + 1440) e += 1440 * Math.max(1, tr && tr.arrDate ? dnum(tr.arrDate) - dnum(tr.date) : 1);
    return { s, e, bad: s != null && e != null && e < s };
  }
  // 이웃한 두 일정 사이: 이동 정보 · 여유시간 · 경고
  function gapInfo(prev, next) {
    const a = span(prev), b = span(next);
    const mv = next.moveBefore || {};
    const mins = mv.minutes != null && mv.minutes !== "" ? Number(mv.minutes) : null;
    const out = { mv, mins, warn: [], free: null, gap: null };
    if (a.e != null && b.s != null) {
      out.gap = b.s - a.e;
      if (out.gap < 0) out.warn.push(prev.fixed && next.fixed ? "고정 일정끼리 시간이 겹쳐요" : "일정 시간이 겹쳐요");
      else if (mins != null) { out.free = out.gap - mins; if (out.free < 0) out.warn.push(`이동시간이 ${-out.free}분 부족해요`); }
    }
    return out;
  }
  function dateStrip(days, cur, view) {
    const groups = cityGroups(days);
    return `<div class="hm-cities-strip" role="tablist" aria-label="날짜">${groups.map((g) => `
      <div class="hm-cg hm-cg--${g.tone}" style="--n:${g.days.length}">
        <p class="hm-cg__name">${esc(g.label)} <span>${md(g.days[0].date)}${g.days.length > 1 ? `–${md(g.days[g.days.length - 1].date)}` : ""}</span></p>
        <div class="hm-cg__days">${g.days.map((d) => `<a class="hm-day${d.date === cur ? " is-active" : ""}" href="${link("schedule", `&day=${d.date}${view === "route" ? "&view=route" : ""}`)}" role="tab" aria-selected="${d.date === cur}" aria-label="${md(d.date)} ${wday(d.date)}요일 ${esc(g.label)}"><b>${Number(d.date.slice(8))}</b><span>${wday(d.date)}</span></a>`).join("")}</div>
      </div>`).join("")}</div>`;
  }

  const isPC = () => !window.matchMedia || window.matchMedia("(min-width: 881px)").matches;
  const PIN = '<svg class="hm-pin" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  // 그날의 일정. PC 는 시작 시간 순(교통편이 연결되면 그 시간), 시간 미정은 뒤에 저장된 순서대로. 모바일은 저장된 순서 그대로
  function dayItems(date) {
    const xs = list("schedule").filter((x) => x.date === date);
    if (!isPC()) return xs;
    const at = new Map(xs.map((x, i) => [x.id, [span(x).s, i]]));
    return xs.sort((a, b) => { const [p, i] = at.get(a.id), [q, j] = at.get(b.id); return (p == null ? 1e6 : p) - (q == null ? 1e6 : q) || i - j; });
  }
  // 「2027. 5. 14.(금) · 1일차 · 오사카」 — 도시는 여행장소의 방문 구간 (이동일이면 「오사카 → 교토」)
  const staysOn = (date) => stayList().filter((s) => s.start && date >= s.start && date <= (s.end || s.start));
  // 날짜 제목의 도시 (이동일이면 「오사카 → 교토」)
  const dayCities = (day) => staysOn(day.date).map((s) => shortKo(s.name)).filter((x, k, a) => x && x !== a[k - 1]).join(" → ") || day.cityLabel || "";
  function dayLabel(date) {
    const day = tripDays().find((x) => x.date === date);
    const names = staysOn(date).map((s) => shortKo(s.name)).filter((x, k, a) => x && x !== a[k - 1]);
    return [`${date.slice(0, 4)}. ${md(date)}(${wday(date)})`, day && day.dayN ? `${day.dayN}일차` : "", names.join(" → ")].filter(Boolean).join(" · ");
  }
  // 일정 상세 팝업: 등록된 정보만 줄로. 아래에 「일정 편집」 「일정 삭제」
  // 일정 한 건의 소요시간(분) — 시작 · 종료 시간이 기준. 없으면 예전에 적어 둔 소요시간(분) → 문구
  function eventMinutes(x) {
    const t = span(x);
    if (t.s != null && t.e != null && t.e > t.s) return t.e - t.s;
    const m = Number(x.stayMin);
    if (Number.isFinite(m) && m > 0) return m;
    const hit = String(x.duration || "").match(/(?:(\d+(?:\.\d+)?)\s*시간)?\s*(?:(\d+)\s*분)?/);
    return hit ? Math.round((Number(hit[1]) || 0) * 60 + (Number(hit[2]) || 0)) : 0;
  }
  // 여행 전체 일정 통계 (이동경로는 일정과 같은 시간이라 더하지 않음). 유형이 없으면 교통편이 있을 때 이동, 아니면 기타
  function statsHtml() {
    const rows = list("schedule").map((x) => {
      const type = x.type || (x.transportId ? "transit" : "etc");
      return { type, label: typeLabel(type) || type, min: eventMinutes(x) };
    });
    nights().forEach((n) => rows.push({ type: "sleep", label: "수면", min: n.min }));
    return JJ.schedStats.render({ trip: TRIP, sleep: true, title: tripTitle(T().trip(TRIP)), rows });
  }
  /* ---------- 수면시간 ----------
     기본값은 여행 정보(info.sleep { wake, bed }), 날짜별로 바꾼 값만 days 항목(wake · bed)에. 바꾸지 않은 쪽은 늘 지금의 기본값을 따름 */
  const sleepBase = () => info().sleep || {};
  const dayRow = (date) => list("days").find((d) => d.date === date) || null;
  function sleepOn(date) {
    const own = dayRow(date) || {}, base = sleepBase();
    return { wake: own.wake || base.wake || "", bed: own.bed || base.bed || "", ownWake: !!own.wake, ownBed: !!own.bed };
  }
  const LATE = 720; // 낮 12시 전의 취침 시각은 그 여행일의 밤이 이어진 다음 날로 봄
  const sleepLen = (bed, wake) => { const b = tmin(bed), w = tmin(wake); return b == null || w == null ? null : w + 1440 - (b < LATE ? b + 1440 : b); };
  // 여행 안의 밤(그날 취침 → 다음 날 기상)마다 { date, s, e, min, hits }. s · e 는 여행 첫날 0시부터의 분
  // 다른 일정과 겹친 시간은 그 일정에만 세고 수면에서는 뺌
  function nights() {
    const days = tripDays();
    if (!days.length || !days[0].date) return [];
    const d0 = dnum(days[0].date);
    const evs = list("schedule").map((x) => { const t = span(x), at = x.date ? (dnum(x.date) - d0) * 1440 : NaN; return { x, s: at + t.s, e: at + t.e, ok: x.date && t.s != null && t.e != null && t.e > t.s }; }).filter((v) => v.ok);
    const out = [];
    for (let i = 0; i + 1 < days.length; i++) {
      if (dnum(days[i + 1].date) - dnum(days[i].date) !== 1) continue;
      const a = sleepOn(days[i].date), b = sleepOn(days[i + 1].date), len = sleepLen(a.bed, b.wake);
      if (len == null || len <= 0) { if (len != null) out.push({ date: days[i].date, next: days[i + 1].date, min: 0, bad: true, hits: [] }); continue; }
      const bed = tmin(a.bed), s = (dnum(days[i].date) - d0) * 1440 + (bed < LATE ? bed + 1440 : bed), e = s + len;
      const hits = evs.filter((v) => v.s < e && v.e > s).sort((p, q) => p.s - q.s);
      let busy = 0, upto = s;
      hits.forEach((v) => { const from = Math.max(v.s, upto), to = Math.min(v.e, e); if (to > from) { busy += to - from; upto = to; } });
      out.push({ date: days[i].date, next: days[i + 1].date, min: len - busy, hits: hits.map((v) => v.x) });
    }
    return out;
  }
  const hm = (n) => (n == null || n <= 0 ? '<b>—</b>' : `<b>${Math.floor(n / 60)}</b><i>h</i><b>${String(n % 60).padStart(2, "0")}</b><i>min</i>`);
  // 일별 일정 날짜 줄의 오른쪽: 기상 │ 취침
  function sleepBar(date) {
    const v = sleepOn(date);
    const one = (k, name, icon, val, own) => `<span class="sl-one">${JJ.tripIcon(icon, 24)}<label><span>${name}</span><input class="sl-in" data-sleep="${k}" data-date="${date}" value="${esc(val)}" inputmode="numeric" maxlength="5" placeholder="--:--" autocomplete="off" aria-label="${name} 시간 (24시간제)"></label>${k === "bed" && val && tmin(val) < LATE ? "<sup>+1일</sup>" : ""}${own ? `<button class="sl-back" type="button" data-sleep-reset="${k}" data-date="${date}" aria-label="${name} 시간 기본값 복원">${twoNames("기본값 복원", "복원")}</button>` : ""}</span>`;
    return `<div class="sl-bar" role="group" aria-label="기상 · 취침 시간">${one("wake", "기상", "wake", v.wake, v.ownWake)}<i class="sl-sep" aria-hidden="true"></i>${one("bed", "취침", "bed", v.bed, v.ownBed)}</div>`;
  }
  // 이 날의 밤 · 아침과 겹치는 일정 경고
  function sleepWarn(date) {
    const ns = nights().filter((n) => n.date === date || n.next === date);
    const names = [...new Map(ns.flatMap((n) => n.hits).map((x) => [x.id, x])).values()];
    return (ns.some((n) => n.bad) ? '<p class="hm-warn sl-warn">기상 시간이 취침 시간보다 빨라요.</p>' : "")
      + (names.length ? `<p class="hm-warn sl-warn">수면시간과 겹치는 일정이 있어요 · ${names.map((x) => { const t = span(x); return `${esc(x.title)} (${hhmm(t.s)} ~ ${hhmm(t.e)})`; }).join(", ")}</p>` : "");
  }
  // 하위 메뉴 「수면시간 설정」
  function sleepView() {
    const b = sleepBase();
    const side = (icon, name, val) => `<div class="sl-cell">${JJ.tripIcon(icon, 56)}<p class="sl-cell__l">${name}</p><p class="sl-cell__t${val ? "" : " is-none"}">${val ? esc(val) : "미설정"}</p></div>`;
    return `<section class="sl-card" data-sleep-card="1" aria-label="기본 수면시간">
      <div class="sl-cells">${side("wake", "기본 기상 시간", b.wake)}
        <div class="sl-cell"><p class="sl-cell__l">기본 수면시간</p><p class="sl-cell__n">${hm(sleepLen(b.bed, b.wake))}</p></div>
        ${side("bed", "기본 취침 시간", b.bed)}</div>
      <footer class="sl-foot"><button class="hm-schedule-action" type="button" data-sleep-edit>기본값 변경</button></footer>
    </section>`;
  }
  // 기본값 창 (일정 모달과 같은 껍데기)
  function openSleep(back) {
    const kit = JJ.schedModal.kit;
    if (kit.busy()) return;
    const b = sleepBase(), dlg = document.createElement("dialog");
    dlg.className = "sm sm--sleep";
    dlg.setAttribute("aria-labelledby", "sl-t");
    const fld = (k, l) => `<label class="sm-f"><span class="sm-lab">${l}</span><input class="sm-in sl-time" name="${k}" value="${esc(b[k])}" inputmode="numeric" maxlength="5" placeholder="--:--" autocomplete="off"></label>`;
    dlg.innerHTML = `<form class="sm-box" novalidate><header class="sm-head"><div><h2 class="sm-title" id="sl-t">기본 수면시간</h2><p class="sm-date">${esc(tripTitle(T().trip(TRIP)))}</p></div><button class="sm-x" type="button" data-sm-close>닫기</button></header>
      <div class="sm-body"><div class="rm-two">${fld("wake", "기본 기상 시간")}${fld("bed", "기본 취침 시간")}</div></div>${kit.foot}</form>`;
    document.body.appendChild(dlg);
    const form = dlg.querySelector("form"), el = form.elements, trip = TRIP;
    const sh = kit.shell(dlg, { dirty: () => el.wake.value !== (b.wake || "") || el.bed.value !== (b.bed || ""), back, focus: () => el.wake });
    const tidy = { wake: kit.bindTime(el.wake, "기상", sh, () => {}), bed: kit.bindTime(el.bed, "취침", sh, () => {}) };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!sh.canSave()) return;
      const wake = tidy.wake(), bed = tidy.bed();
      if (wake === null) return el.wake.focus();
      if (bed === null) return el.bed.focus();
      if (wake && bed && sleepLen(bed, wake) <= 0) return sh.say("기상 시간이 취침 시간보다 빨라요.", true);
      T().setInfo(trip, { ...((T().trip(trip) || {}).info || {}), sleep: { wake, bed } });
      JJ.toast("기본 수면시간을 저장했어요.");
      sh.shut();
    });
    sh.show();
    el.wake.focus();
  }
  function eventDuration(x, time) {
    if (time.s != null && time.e > time.s) return dur(time.e - time.s);
    const minutes = Number(x.stayMin);
    if (Number.isFinite(minutes) && minutes > 0) return dur(minutes);
    return x.duration ? String(x.duration) : "";
  }

  // 일정 한 건의 등록된 정보 줄 [이름, HTML]. brief: 전체개요의 창 — 시간 줄 · 다른 메뉴로 가는 링크 없이
  function eventRows(x, brief) {
    const get = (coll, id) => (id && T().get(TRIP, coll, id)) || null;
    const tr = get("transport", x.transportId), book = get("bookings", x.bookingId), place = get("places", x.placeId), bud = get("budget", x.budgetId);
    const fd = x.foodId && JJ.food ? JJ.food.brief(TRIP, x.foodId) : null;
    const sp = span(x), mv = x.moveBefore || {};
    const ext = (url, t) => (/^https?:\/\//i.test(url || "") ? `<a class="hm-link" href="${esc(url)}" target="_blank" rel="noopener">${t}</a>` : "");
    const name = (fd && fd.name) || (place && (place.name || place.title)) || x.place || "", ends = endsText(x);
    return [
      ["시간", brief ? "" : sp.s == null ? "시간 미정" : `${hhmm(sp.s)}${sp.e != null ? ` ~ ${hhmm(sp.e)}${sp.e >= 1440 ? " (다음 날)" : ""}` : ""}`],
      ["장소", ends ? esc(ends) : name ? `${esc(name)}${(fd && fd.address) || (place && place.address) ? `<small>${esc((fd && fd.address) || place.address)}</small>` : ""}${fd ? `${brief ? "" : `<a class="hm-link" href="${link("food", `&item=${x.foodId}`)}">맛집 정보</a> `}${ext(fd.directions, "길찾기")}` : ext(place && place.link, "지도")}` : ""],
      ["유형", esc([typeLabel(x.type || (tr ? "transit" : "")), x.fixed ? "고정 일정" : ""].filter(Boolean).join(" · "))],
      ["소요시간", esc(eventDuration(x, sp))],
      ["메뉴", fd ? esc([fd.menus, fd.total ? `예상 ${fd.total}` : ""].filter(Boolean).join(" · ")) : ""],
      ["교통", tr ? esc([tr.title, [tr.from, tr.to].filter(Boolean).join(" → "), [tr.depTime, tr.arrTime].filter(Boolean).join(" ~ "), tr.duration].filter(Boolean).join(" · ")) : ""],
      ["예약", esc([book ? [book.title || book.name, { planned: "예정", waiting: "대기", done: "완료", canceled: "취소" }[book.status] || "미확인"].filter(Boolean).join(" · ") : "", fd && fd.reserve].filter(Boolean).join(" · "))],
      ["비용", x.cost ? won(x.cost) : ""],
      ["경비", bud ? esc([bud.title, bud.estimate != null ? won(bud.estimate) : ""].filter(Boolean).join(" · ")) : ""],
      ["우선순위", { high: "높음", mid: "보통", low: "낮음" }[x.priority] || ""],
      ["이동", esc([mv.mode, mv.minutes ? `${mv.minutes}분` : "", mv.route, mv.detail].filter(Boolean).join(" · ")) + ext(mv.link, " 참고 링크")],
      ["이동경로", brief ? "" : routesOf(x.id).map((r) => { const v = routeView(r); return `<a class="hm-link" href="${link("schedule", `&view=route&day=${x.date}`)}">${esc([`${v.from || "출발지 미정"} → ${v.to || "도착지 미정"}`, v.mode].filter(Boolean).join(" · "))}</a>`; }).join("")],
      ["메모", x.memo ? `<span class="hm-evd__memo">${esc(x.memo)}</span>` : ""],
      ["링크", ext(x.link, "참고 링크")],
    ].filter(([, v]) => v);
  }
  // 일정 상세 팝업: 등록된 정보만 줄로. 아래에 「일정 편집」 「일정 삭제」
  /* ---------- 이동경로 (transport 의 kind "move") — 연결된 일정이 있으면 날짜 · 시간 · 장소는 그 일정을 읽음 ---------- */
  const routesOf = (schedId) => list("transport").filter((t) => t.kind === "move" && t.scheduleId && t.scheduleId === schedId);
  const schedPlace = (x) => { const p = x.placeId && T().get(TRIP, "places", x.placeId), f = x.foodId && T().get(TRIP, "food", x.foodId); return (p && (p.name || p.title)) || (f && f.name) || x.place || ""; };
  // 이동 일정의 출발지 · 도착지: 일정에 저장된 값(from · to), 없으면 연결된 이동경로(예전 자료) → 교통편
  const ownEnds = (ev) => !!ev && ev.type === "transit" && (ev.from != null || ev.to != null);
  function endsOf(x) {
    if (x.type !== "transit") return { from: x.from || "", to: x.to || "" };
    if (ownEnds(x)) return { from: x.from || "", to: x.to || "" };
    const r = routesOf(x.id)[0];
    if (r) { const v = routeView(r); return { from: v.from, to: v.to }; }
    const tr = (x.transportId && T().get(TRIP, "transport", x.transportId)) || {};
    return { from: tr.from || "", to: tr.to || "" };
  }
  const endsText = (x) => { const n = endsOf(x); return x.type === "transit" && (n.from || n.to) ? `${n.from || "출발지 미정"} → ${n.to || "도착지 미정"}` : ""; };
  // 일정에서 떼어 낸 이동경로: 일정에서 읽던 날짜 · 시간 · 장소를 옮겨 적음
  function looseRoute(r) {
    const v = routeView(r);
    return { ...r, scheduleId: "", placeAt: "", date: v.date, from: v.from, to: v.to, depTime: v.s == null ? "" : hhmm(v.s), arrTime: v.e == null ? "" : hhmm(v.e) };
  }
  function routeView(r) {
    const ev = (r.scheduleId && T().get(TRIP, "schedule", r.scheduleId)) || null;
    let s, e;
    if (ev) ({ s, e } = span(ev));
    else { s = tmin(r.depTime); e = tmin(r.arrTime); if (s != null && e != null && e < s) e += 1440; }
    const place = ev ? schedPlace(ev) : "", own = ownEnds(ev);
    return { ev, s, e, date: ev ? ev.date : r.date, from: own ? ev.from || "" : ev && r.placeAt === "from" ? place : r.from || "", to: own ? ev.to || "" : ev && r.placeAt === "to" ? place : r.to || "",
      mode: JJ.routeModal.modeLabel(r), dur: s != null && e != null && e > s ? dur(e - s) : ev ? eventDuration(ev, { s, e }) : "" };
  }
  // 출발 시간 순, 시간 미정은 뒤에
  function dayRoutes(date) {
    const xs = list("transport").filter((t) => t.kind === "move").map((r, i) => ({ r, i, v: routeView(r) })).filter((x) => x.v.date === date);
    return xs.sort((a, b) => (a.v.s == null ? 1e6 : a.v.s) - (b.v.s == null ? 1e6 : b.v.s) || a.i - b.i);
  }
  // 이동수단 선 아이콘 (24×24 · 굵기 1.5 로 통일)
  const RT_ICON = {
    walk: '<circle cx="13" cy="4.5" r="1.7"/><path d="M9 21l2.2-6.2L9 12.5l1-5 3.2 1 2 2.6 2.6.9M11.2 14.8L14.5 17l1 4M10 7.5L7 9.3 6.2 12"/>',
    car: '<path d="M4 15.5v-3l2-5h12l2 5v3zM4 12.5h16M6 15.5V18M18 15.5V18M7.500 14h.01M16.500 14h.01"/>',
    taxi: '<path d="M4 16v-3l2-4.500h12l2 4.500v3zM4 13h16M6 16v2.500M18 16v2.500M10 8.500v-3h4v3M7.500 14.500h.01M16.500 14.500h.01"/>',
    bus: '<rect x="5" y="4" width="14" height="14" rx="2"/><path d="M5 11h14M12 4v7M7.500 18v2M16.500 18v2M8 14.800h.01M16 14.800h.01"/>',
    metro: '<rect x="6" y="3.500" width="12" height="13" rx="3.500"/><path d="M6 10.500h12M9 16.500L6.500 20.500M15 16.500l2.500 4M9.300 13.500h.01M14.700 13.500h.01"/>',
    train: '<path d="M7 4h7c3.300 0 5 5.500 5 9v1.500a2 2 0 0 1-2 2H5M5 4h2M5 10.500h13.400M12 4v6.500M4 20h16"/>',
    flight: '<path transform="rotate(90 12 12)" d="M12 3c.9 0 1.400 1 1.400 2.400V10l7.100 4.200v1.800l-7.100-2v4l2.100 1.600V21L12 20l-3.500 1v-1.400l2.100-1.600v-4l-7.100 2v-1.800L10.600 10V5.400C10.600 4 11.100 3 12 3z"/>',
    ship: '<path d="M4 13.500l8-2.500 8 2.500-2 5H6zM7 12.500v-5h10v5M12 7.500v-3M3.500 21c1.500 0 1.500-1 3-1s1.500 1 3 1 1.500-1 3-1 1.500 1 3 1 1.500-1 3-1 1.500 1 2.500 1"/>',
    etc: '<circle cx="6" cy="12" r="2.200"/><circle cx="18" cy="12" r="2.200"/><path d="M8.200 12h7.600"/>',
  };
  const rtIcon = (m) => (RT_ICON[m] ? `<svg class="rt-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RT_ICON[m]}</svg>` : "");
  // 티켓 가운데: 출발 | 아이콘 · 화살표 · 소요시간 | 도착 (카드와 상세가 같은 배치)
  function routeTrip(r, v, full) {
    const end = (t, place, name, next) => `<span class="rt-end"><b class="rt-time${t == null ? " is-none" : ""}">${t == null ? "미정" : hhmm(t)}${next ? '<sup>+1일</sup>' : ""}</b><span class="rt-place">${esc(place || `${name}지 미정`)}</span><span class="${full ? "rt-cap" : "visually-hidden"}">${name}</span></span>`;
    const arr = v.e != null && v.e !== v.s ? v.e : null;
    return `<span class="rt-mid">${end(v.s, v.from, "출발", false)}<span class="rt-way">${rtIcon(r.mode)}<i class="rt-arrow" aria-hidden="true"></i><span class="rt-dur">${esc(v.dur)}</span></span>${end(arr, v.to, "도착", arr != null && arr >= 1440)}</span>`;
  }
  const rtCost = (r) => (r.cost != null && r.cost !== "" ? won(r.cost) : "");
  function routeHtml({ r, v }, n) {
    return `<li data-rt="${esc(r.id)}"><button type="button" class="rt-card" data-route-detail="${esc(r.id)}" aria-haspopup="dialog">
      <span class="rt-top"><span class="rt-no">이동 ${String(n + 1).padStart(2, "0")}${v.ev && v.ev.title ? ` · ${esc(v.ev.title)}` : ""}</span><span class="rt-mode${v.mode ? "" : " is-none"}">${esc(v.mode || "수단 미정")}</span></span>
      ${routeTrip(r, v, false)}
      <span class="rt-foot"><span>${rtCost(r) ? `이동 비용 <b>${rtCost(r)}</b>` : ""}</span><span>상세 정보 <span aria-hidden="true">›</span></span></span>
    </button></li>`;
  }
  // 상세 팝업: 네이비 티켓(요약) + 등록된 상세 정보만
  function routeDetail(r) {
    const v = routeView(r);
    const rows = [
      ["이동 비용", rtCost(r)],
      ["일정명", v.ev ? esc(v.ev.title) : ""],
      ["이동 방법", r.detail ? `<span class="rt-box">${esc(r.detail)}</span>` : ""],
      ["노선 및 환승 정보", esc(r.line)],
      ["참고 링크", /^https?:\/\//i.test(r.link || "") ? `<a class="hm-link" href="${esc(r.link)}" target="_blank" rel="noopener">링크 열기</a>` : ""],
      ["메모", r.memo ? `<span class="hm-evd__memo">${esc(r.memo)}</span>` : ""],
    ].filter(([, t]) => t);
    return `<div class="hm-evd rt-evd">
      <header class="hm-evd__head"><div><p class="hm-evd__date">${esc(v.date ? dayLabel(v.date) : "")}</p><h2 class="visually-hidden" id="hm-detail-title">${esc(v.from || "출발지 미정")}에서 ${esc(v.to || "도착지 미정")} 이동경로</h2></div><button class="hm-act" type="button" data-travel-close>닫기</button></header>
      <div class="rt-hero"><span class="rt-mode${v.mode ? "" : " is-none"}">${esc(v.mode || "수단 미정")}</span>${routeTrip(r, v, true)}</div>
      ${rows.length ? `<dl class="rt-rows">${rows.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join("")}</dl>` : ""}
      <footer class="hm-evd__foot">
        <p class="hm-evd__ask" data-ev-ask hidden>이 이동경로를 삭제할까요?${v.ev ? " 연결된 일정은 그대로 남아요." : ""}</p>
        <span data-ev-acts><button class="hm-evd__btn hm-evd__btn--main" type="button" data-rt-edit="${esc(r.id)}">이동경로 편집</button><button class="hm-evd__btn" type="button" data-ev-del>이동경로 삭제</button></span>
        <span data-ev-confirm hidden><button class="hm-evd__btn" type="button" data-ev-del-no>취소</button><button class="hm-evd__btn hm-evd__btn--del" type="button" data-rt-del-yes="${esc(r.id)}">삭제</button></span>
      </footer>
    </div>`;
  }
  function eventDetail(x) {
    const rows = eventRows(x);
    const sp = span(x), items = dayItems(x.date), prev = items[items.findIndex((y) => y.id === x.id) - 1], g = prev ? gapInfo(prev, x) : null;
    const rts = routesOf(x.id); // 연결된 이동경로 — 일정을 지울 때 함께 지울지 물음
    return `<div class="hm-evd">
      <header class="hm-evd__head"><div><p class="hm-evd__date">${esc(dayLabel(x.date))}</p><h2 id="hm-detail-title">${esc(x.title)}</h2></div><button class="hm-act" type="button" data-travel-close>닫기</button></header>
      <dl class="hm-evd__rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      ${sp.bad ? '<p class="hm-warn">종료 시간이 시작보다 빨라요</p>' : ""}${g ? g.warn.map((w) => `<p class="hm-warn">${esc(w)}</p>`).join("") : ""}
      <footer class="hm-evd__foot">
        <p class="hm-evd__ask" data-ev-ask hidden>이 일정을 삭제할까요? 연결된 예약 · 경비 · 맛집은 그대로 남아요.${rts.length ? " 이 일정에 연결된 이동경로는 어떻게 할까요?" : ""}</p>
        <span data-ev-acts><button class="hm-evd__btn hm-evd__btn--main" type="button" data-edit="schedule" data-id="${esc(x.id)}">일정 편집</button><button class="hm-evd__btn" type="button" data-ev-del>일정 삭제</button></span>
        <span data-ev-confirm hidden><button class="hm-evd__btn" type="button" data-ev-del-no>취소</button>${rts.length ? `<button class="hm-evd__btn" type="button" data-ev-del-yes="${esc(x.id)}">이동경로는 남기기</button><button class="hm-evd__btn hm-evd__btn--del" type="button" data-ev-del-yes="${esc(x.id)}" data-with-route="1">모두 삭제</button>` : `<button class="hm-evd__btn hm-evd__btn--del" type="button" data-ev-del-yes="${esc(x.id)}">삭제</button>`}</span>
      </footer>
    </div>`;
  }
  // 카드 아래 장소 (PC): 일반 일정은 핀 + 장소(2줄까지), 이동은 출발 ○ ┊ 도착 핀 두 줄. 출발 · 도착 중 하나라도 없으면 저장된 장소를 보여 줌
  // 장소가 없어도 칸은 두어 구분선 위치를 맞춤. data-tip: 마우스를 올리면 전체 이름
  function tilePlace(x, name) {
    const n = endsOf(x), tip = (t) => ` data-tip="${esc(t)}"`;
    if (x.type === "transit" && n.from && n.to) return `<span class="hm-tile__info"><span class="hm-tile__route"><span class="hm-tile__stop"${tip(n.from)}><i class="hm-ring" aria-hidden="true"></i><span class="hm-tile__name">${esc(n.from)}</span></span><span class="visually-hidden"> → </span><span class="hm-tile__stop"${tip(n.to)}>${PIN}<span class="hm-tile__name">${esc(n.to)}</span></span></span></span>`;
    return `<span class="hm-tile__info">${name ? `<span class="hm-tile__place"${tip(name)}>${PIN}<span class="hm-tile__name">${esc(name)}</span></span>` : ""}</span>`;
  }
  // 목록의 카드 한 장 (상세는 eventDetail 팝업)
  function itemHtml(x, idx, items) {
    const tr = x.transportId && T().get(TRIP, "transport", x.transportId);
    const sp = span(x);
    const place = (x.placeId && T().get(TRIP, "places", x.placeId)) || null;
    const fd = x.foodId && JJ.food ? JJ.food.brief(TRIP, x.foodId) : null; // 맛집탐방과 연결된 일정 — 매장 정보는 맛집 데이터 하나를 참조
    const own = place?.name || place?.title || fd?.name || x.place || "", pc = isPC();
    const placeName = endsText(x) || own;
    const end = tmin(x.end) !== null || tr?.arrTime ? sp.e : null;
    const label = sp.s === null ? "시간 미정" : hhmm(sp.s) + (end === null ? "" : " ~ " + hhmm(end) + (end >= 1440 ? " (+1일)" : ""));
    const duration = pc ? eventDuration(x, sp) : "";
    if (pc) return `<li class="hm-tile" data-ev="${esc(x.id)}" data-kind="${esc(x.type || (tr ? "transit" : "etc"))}">
        <button type="button" class="hm-tile__card" data-event-detail="${esc(x.id)}" aria-haspopup="dialog">
          <span class="hm-tile__time">${esc(label).replace(" (+1일)", " <small>(+1일)</small>")}</span>
          <span class="hm-tile__main"><strong>${esc(x.title)}</strong>${duration ? `<span class="hm-tile__duration">소요시간 ${esc(duration)}</span>` : ""}</span>
          ${tilePlace(x, own || placeName)}
        </button>
      </li>`;
    // 휴대폰: 왼쪽 시간(시작 · 끝 두 줄) | 이름 · 장소 | 편집 중에는 오른쪽에 순서 단추
    const time = sp.s === null ? '<i>미정</i>' : `<b>${hhmm(sp.s)}</b>${end === null ? "" : `<i>~ ${hhmm(end)}${end >= 1440 ? " +1일" : ""}</i>`}`;
    return `<li class="hm-tile" data-ev="${esc(x.id)}">
        <button type="button" class="hm-tile__card" data-event-detail="${esc(x.id)}" aria-haspopup="dialog">
          <span class="hm-tile__time"><span class="visually-hidden">시간 </span>${time}</span><strong>${esc(x.title)}</strong>${placeName ? `<span class="hm-tile__info">
            <span class="hm-tile__place">${PIN}<span>${esc(placeName)}</span></span>
          </span>` : ""}
        </button>
        ${editMode ? `<div class="hm-tile__tools">
          <button type="button" data-sort-event aria-label="일정 끌어서 정렬"><i class="hm-grab" aria-hidden="true"></i></button>
          <button type="button" data-move="-1" data-coll="schedule" data-id="${esc(x.id)}" aria-label="위로"${idx ? "" : " disabled"}>${icon("up")}</button>
          <button type="button" data-move="1" data-coll="schedule" data-id="${esc(x.id)}" aria-label="아래로"${idx < items.length-1 ? "" : " disabled"}>${icon("down")}</button>
        </div>` : ""}
      </li>`;
  }
  // 그날 일정의 순서를 1, 2, 3… 으로 다시 매김 (ids 를 주면 그 순서대로). 바뀐 것만 저장, 시간은 건드리지 않음
  function renumber(date, ids) {
    const xs = list("schedule").filter((x) => x.date === date);
    const ordered = ids ? ids.map((id) => xs.find((x) => x.id === id)).filter(Boolean) : xs;
    if (ids && (new Set(ids).size !== xs.length || ordered.length !== xs.length)) return;
    const timed = ordered.map(x => span(x).s).filter(n => n !== null);
    if (timed.some((n,i) => i && n < timed[i-1])) return JJ.toast("시간이 정해진 일정은 시간순으로 배치해 주세요.");
    ordered.forEach((x, i) => { if (x.order !== i + 1) T().put(TRIP, "schedule", { ...x, order: i + 1 }); });
  }

  function schedule(params) {
    const q = params.query || {};
    const view = q.view === "route" || q.view === "sleep" ? q.view : "day"; // 일별 일정 | 이동경로 및 방법 | 수면시간 설정 (옛 「전체 일정」 주소는 일별 일정으로)
    const days = tripDays();
    if (!days.length) return `<p class="hm-empty">여행 날짜가 없어요. 여행장소에서 여행 기간을 입력해 주세요.</p>`;
    const cur = pickDay(days, q);
    try { localStorage.setItem(LAST_DAY + "." + TRIP, cur); } catch (e) {}
    cityGroups(days); // 각 날짜에 도시 이름 붙이기
    const pc = isPC(); // PC: 시간순 카드 · 편집은 카드를 눌러 상세 팝업에서 (모바일은 당분간 기존 「일정 편집」 방식)
    const bar2 = `<div class="hm-bar-row hm-sched-bar">
      <div class="hm-viewtabs l3" role="tablist" aria-label="보기"><a class="${view === "day" ? "is-active" : ""}" href="${link("schedule", `&day=${cur}`)}" role="tab" aria-selected="${view === "day"}">${twoNames("일별 일정", "일정")}</a><a class="${view === "route" ? "is-active" : ""}" href="${link("schedule", `&view=route&day=${cur}`)}" role="tab" aria-selected="${view === "route"}">${twoNames("이동경로 및 방법", "이동경로")}</a><a class="${view === "sleep" ? "is-active" : ""}" href="${link("schedule", `&view=sleep&day=${cur}`)}" role="tab" aria-selected="${view === "sleep"}">${twoNames("수면시간 설정", "수면시간")}</a></div>
      <span class="hm-bar-row__end">${view === "sleep" ? "" : view === "route" ? `<button class="hm-schedule-action" type="button" data-rt-add="${cur}">${twoNames("+ 이동경로 추가", "+ 추가")}</button>` : `<button class="hm-schedule-action" type="button" data-add="schedule" data-date="${cur}">${twoNames("+ 일정 추가", "+ 추가")}</button>`}</span>
    </div>`;

    if (view === "sleep") return pg("수면시간 설정", `${bar2}${sleepView()}`);
    if (view === "route") {
      const day = days.find((d) => d.date === cur), rs = dayRoutes(cur);
      return `${pg("이동경로", `${dateStrip(days, cur, view)}${bar2}
        <section class="hm-timeline-day">
          <div class="hm-timeline-head"><h3 class="hm-dayhead">${md(cur)} ${wday(cur)}요일 <span>${day.dayN}일째 · ${esc(day.cityLabel)}</span></h3></div>
          ${rs.length ? `<ol class="rt-list" role="list">${rs.map(routeHtml).join("")}</ol>` : '<p class="hm-empty">이 날의 이동경로가 없어요.</p>'}
        </section>`)}
        <dialog class="hm-event-dialog" data-travel-detail data-dismiss-backdrop aria-labelledby="hm-detail-title"></dialog>`;
    }
    const renderDay = day => {
      const items = dayItems(day.date);
      return `<section class="hm-timeline-day">
        <div class="hm-timeline-head"><h3 class="hm-dayhead">${md(day.date)} ${wday(day.date)}요일 <span>${day.dayN}일째 · ${esc(dayCities(day))}</span></h3>
          ${sleepBar(day.date)}${pc ? "" : `<span class="hm-dayacts"><button class="hm-act${day.memo ? " has-memo" : ""}" type="button" data-day-detail="${day.date}">메모</button>${items.length > 1 ? `<button class="hm-act" type="button" data-edit-toggle aria-pressed="${editMode}">${editMode ? "완료" : "순서"}</button>` : ""}</span>`}</div>
        ${sleepWarn(day.date)}
        ${items.length ? `<ol class="hm-flow hm-horizontal" data-flow="${day.date}">${items.map((item,i)=>itemHtml(item,i,items)).join("")}</ol>` : '<p class="hm-empty">이 날의 일정이 없어요.</p>'}
      </section>`;
    };
    return `${pg("일별 일정", `${dateStrip(days,cur,view)}${bar2}
      ${days.filter(day=>day.date===cur).map(renderDay).join("")}`)}
      ${pg("일정 통계", statsHtml(), "hm-pg--stats")}
      <dialog class="hm-event-dialog" data-travel-detail data-dismiss-backdrop aria-labelledby="hm-detail-title"></dialog>`;
  }

  /* ---------- 화면: 교통 ---------- */
  function transport() {
    const all = list("transport");
    const amount = (x) => { const b = x.budgetId && T().get(TRIP, "budget", x.budgetId); return b ? `<span class="hm-meta">경비 · ${esc(b.title)} ${won(b.estimate)}</span>` : ""; };
    const tickets = all.filter((x) => x.kind === "flight" || x.kind === "train").sort((a, b) => ((a.date || "") + (a.depTime || "") < (b.date || "") + (b.depTime || "") ? -1 : 1));
    const passes = all.filter((x) => x.kind === "pass" || x.kind === "local");
    const routes = all.filter((x) => x.kind === "route");
    return `
      <div class="hm-bar-row"><span></span><button class="btn btn--secondary btn--sm" type="button" data-add="transport">교통 추가</button></div>
      <h3 class="hm-h">항공 · 기차</h3>
      <ul class="hm-tickets" role="list">${tickets.map((x) => `
        <li class="hm-ticket">
          <div class="hm-ticket__top"><span>${md(x.date)} ${x.date ? wday(x.date) : ""}</span><strong>${esc(x.title)}</strong><span>${esc([x.carrier !== x.title ? x.carrier : "", x.seat].filter(Boolean).join(" · "))}</span></div>
          <div class="hm-ticket__main">
            <div><b>${esc(x.depTime || "--:--")}</b><span>${esc(x.from)}</span></div>
            <div class="hm-ticket__line"><span>${esc(x.duration || "")}</span></div>
            <div class="hm-ticket__arr"><b>${esc(x.arrTime || "--:--")}</b><span>${esc(x.to)}${x.arrDate && x.arrDate !== x.date ? ` · ${md(x.arrDate)}` : ""}</span></div>
          </div>
          ${multiline(x.detail)}${x.caution ? `<p class="hm-caution">${esc(x.caution)}</p>` : ""}
          <div class="hm-ticket__foot">${amount(x)}${x.link ? `<a class="hm-link" href="${esc(x.link)}" target="_blank" rel="noopener">링크</a>` : ""}${actions("transport", x.id)}</div>
        </li>`).join("")}</ul>
      <h3 class="hm-h">교통권 · 현지 교통</h3>
      <ul class="hm-rows" role="list">${passes.map((x) => `<li class="hm-row"><div><p class="hm-row__title">${esc(x.title)}${x.city ? ` <span class="hm-meta">${esc(x.city)}</span>` : ""}</p>${multiline(x.detail)}${amount(x)}</div>${actions("transport", x.id)}</li>`).join("")}</ul>
      <h3 class="hm-h">이동 방법</h3>
      <ul class="hm-rows" role="list">${routes.map((x) => `<li class="hm-row"><div><p class="hm-row__title">${esc(x.from)} → ${esc(x.to)}${x.duration ? ` <span class="hm-meta">${esc(x.duration)}</span>` : ""}</p>${multiline(x.detail) || `<p class="hm-empty">방법 미입력</p>`}${amount(x)}</div>${actions("transport", x.id)}</li>`).join("")}</ul>`;
  }

  /* ---------- 화면: 예산관리 (budget.js) ---------- */
  const budCtx = (params) => ({ trip: TRIP, list, info, link, params: params || {} });
  function budget(params) { return JJ.hmBudget.render(budCtx(params)); }

  /* ---------- 화면: 준비 ---------- */
  // 준비물(views/packing.js): 개요(기본) · 준비물 설정(sub=set). 예전 주소의 sub=tasks · sub=cart 는 개요로
  const packCtx = (params) => ({ trip: TRIP, info, sub: (params.query || {}).sub === "set" ? "set" : "overview", link: (sub) => link("prep", sub === "set" ? "&sub=set" : "") });
  const prepSec = (params) => JJ.hmPack.render(packCtx(params));

  /* ---------- 구글 시트 자료: 적용 · 해제 (처음에는 빈 여행) ----------
     - 적용: 시트 자료 중 아직 없는 항목만 추가. 국가 · 도시 · 방문 구간도 없는 것만 (프랑스 파리, 스페인 바르셀로나 · 세비야, 5.28 바르셀로나 경유)
     - 해제: 시트에서 온 뒤 고치지 않은 항목만 지움 (고친 항목 · 직접 추가한 항목 · 메모는 남김) */
  const isSheet = (coll, x, seedIds) => !(coll === "days" && (x.wake || x.bed)) && (x.source === "sheet" || (coll === "days" && seedIds.has(x.id) && !x.memo));
  function seedGeo() {
    const g = migrated(JJ.travelSeed.honeymoon().info);
    g.stays.push({ id: "st-barcelona-back", cityId: "barcelona", type: "transit", start: "2027-05-28", end: "2027-05-28", arrTime: "", depTime: "", baseStayId: "", order: 9, memo: "귀국 여정 (시트: 세비야 → 바르셀로나, 바르셀로나 공항)" });
    return g;
  }
  function sheetState() {
    const seed = JJ.travelSeed.honeymoon();
    const ids = new Set(seed.items.days.map((d) => d.id));
    let n = 0;
    T().COLLS.forEach((c) => { n += list(c).filter((x) => isSheet(c, x, ids)).length; });
    return { applied: n > 0 || !!info().seedApplied, count: n };
  }
  function applySheet() {
    const seed = JJ.travelSeed.honeymoon();
    const ops = [];
    Object.entries(seed.items).forEach(([coll, xs]) => {
      const have = new Set(list(coll).map((x) => x.id));
      xs.forEach((x) => { if (!have.has(x.id)) ops.push({ coll, item: x }); });
    });
    T().bulk(TRIP, ops);
    const i = geoInfo(), s = seed.info, g = seedGeo();
    ["start", "end", "destination"].forEach((k) => { if (!i[k]) i[k] = s[k]; });
    if (!(i.route || []).length) i.route = s.route;
    const codes = new Set((i.countries || []).map((c) => c.code));
    i.countries = [...(i.countries || []), ...g.countries.filter((c) => !codes.has(c.code))];
    // 같은 이름 · 국가의 도시가 이미 있으면 그 도시를 씀 (중복 등록 안 함)
    const remap = {};
    const keep = [];
    g.cityList.forEach((c) => {
      const same = (i.cityList || []).find((x) => x.id === c.id || (x.ko === c.ko && x.country === c.country));
      if (same) remap[c.id] = same.id; else keep.push(c);
    });
    i.cityList = [...(i.cityList || []), ...keep];
    // 시트의 방문 구간은 기존 구간과 날짜가 겹치지 않는 것만 추가
    const overlap = (a, b) => a.start <= (b.end || b.start) && b.start <= (a.end || a.start) && !(a.end === b.start || b.end === a.start);
    const have = (i.stays || []);
    const add = g.stays.map((s) => ({ ...s, cityId: remap[s.cityId] || s.cityId })).filter((s) => !have.some((h) => h.id === s.id || overlap(h, s)));
    i.stays = [...have, ...add];
    if (!(i.packCategories || []).length) i.packCategories = s.packCategories;
    i.sheetTotals = s.sheetTotals;
    i.seed = s.seed;
    i.seedApplied = true;
    T().setInfo(TRIP, i);
    return ops.length;
  }
  function removeSheet() {
    const seed = JJ.travelSeed.honeymoon();
    const ids = new Set(seed.items.days.map((d) => d.id));
    const ops = [];
    T().COLLS.forEach((coll) => list(coll).forEach((x) => { if (isSheet(coll, x, ids)) ops.push({ coll, id: x.id, del: true }); }));
    T().bulk(TRIP, ops);
    const i = geoInfo(), s = seed.info, g = seedGeo();
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    ["start", "end", "destination"].forEach((k) => { if (i[k] === s[k]) i[k] = ""; });
    if (same(i.route, s.route)) i.route = [];
    const seedStay = new Map(g.stays.map((x) => [x.id, x]));
    i.stays = (i.stays || []).filter((x) => { const o = seedStay.get(x.id); return !(o && o.start === x.start && o.end === x.end && o.type === x.type && !x.memo === !o.memo); }); // 시트 그대로인 구간만 (도시는 기존 도시로 바뀌었을 수 있음)
    const used = new Set(i.stays.map((x) => x.cityId).concat(list("places").map((p) => p.cityId)));
    const seedCity = new Set(g.cityList.map((c) => c.id));
    i.cityList = (i.cityList || []).filter((c) => !(seedCity.has(c.id) && !used.has(c.id) && (!c.image || c.image.source === "auto") && !c.memo));
    const usedCodes = new Set(i.cityList.map((c) => c.country));
    const seedCodes = new Set(g.countries.map((c) => c.code));
    i.countries = (i.countries || []).filter((c) => !(seedCodes.has(c.code) && !usedCodes.has(c.code)));
    delete i.sheetTotals; delete i.seed;
    i.seedApplied = false;
    T().setInfo(TRIP, i);
    return ops.length;
  }
  function sheetBlock() {
    const st = sheetState();
    return `<div class="hm-sheet">
      <p><span>구글 시트 자료</span> ${st.applied ? `적용됨 · ${st.count}건` : "적용 안 함"}</p>
      ${st.applied
        ? `<button class="hm-act hm-act--line" type="button" data-sheet="off">적용 해제</button>`
        : `<button class="hm-act hm-act--line" type="button" data-sheet="on">시트 자료 적용</button>`}
    </div>`;
  }

  /* ---------- 화면: 장소 — ① 국가 → ② 도시 · 체류 기간 → ③ 방문 장소 ---------- */
  /* ---------- 화면: 장소 (2026-11-28 개편) ----------
     ┌ 전체 여행 기간 + 도시별 체류 막대(경계 드래그로 1박씩 조정) ┐
     ├ 여행지 찾기 (33%, 파우더 블루) │ 선택한 여행지 (67%, 방문 순서 · 핸들 드래그) ┤
     └ 방문 장소 ┘
     방문 순서 = stays.order. 「날짜 확정」(fixed)이 아닌 숙박 구간은 순서 · 숙박 일수로 날짜를 다시 계산(relayout) */
  let geoPick = { country: "" };      // 도시를 찾을 국가
  let cal = null;                      // 기간 설정 달력 { month: "YYYY-MM", a, b }
  // 도시마다 서로 다른 색 (하늘 · 노랑 · 세이지 · 라벤더 · 살구 · 청록 · 모래 · 슬레이트) — 네이비 글자가 잘 읽히는 밝기
  const CITY_COLORS = ["#D7E5F2", "#EDE2C2", "#DCE8DC", "#ECDDD9", "#E4DFED", "#D9EAE7", "#EFE5D6", "#E1E6EF"]; // 사용자 지정 5색 + 같은 채도 · 명도의 파스텔
  const addD = (d, n) => new Date((dnum(d) + n) * 86400000).toISOString().slice(0, 10);
  // 도시 색은 도시마다 한 번 정하면 순서가 바뀌어도 그대로 (colorIdx)
  const colorOf = (c) => CITY_COLORS[((c && c.colorIdx != null ? c.colorIdx : (geoInfo().cityList || []).findIndex((x) => x.id === (c && c.id))) % CITY_COLORS.length + CITY_COLORS.length) % CITY_COLORS.length];
  // 막대에서 도시끼리 색이 겹치지 않게 (예전에 만든 도시는 저장된 색 번호가 같을 수 있음) — 도시 id → 색
  function distinctColors(ids) {
    const out = {}, used = new Set();
    ids.forEach((id) => {
      if (out[id]) return;
      const own = colorOf(cityOf(id));
      out[id] = used.has(own) ? CITY_COLORS.find((c) => !used.has(c)) || own : own;
      used.add(out[id]);
    });
    return out;
  }
  // 방문 순서대로 미확정 숙박 구간의 날짜를 다시 계산: 여행 시작일부터 숙박 일수만큼 이어 붙임 (당일 방문은 그대로, 경유는 그 시점 하루)
  function relayout(stays, start) {
    if (!start) return stays;
    let cur = start;
    return stays.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map((s) => {
      if (s.type === "day") return s;
      if (s.fixed && s.start) { cur = s.end || s.start; return s; }
      const n = s.type === "transit" ? 0 : Math.max(1, Number(s.nights) || nightsOf(s) || 1);
      const out = { ...s, start: cur, end: addD(cur, n), nights: n };
      cur = out.end;
      return out;
    });
  }
  // 국내 당일 여행(시작일 = 종료일): 숙박 구간을 당일 방문으로, 기간이 다시 늘어나면 1박으로 되돌림
  function fitDay(stays, a, b) {
    if (!isKR() || !a) return stays;
    return stays.map((s) => (a === b && (s.type === "stay" || s.autoDay) && !s.fixed ? { ...s, type: "day", start: a, end: a, nights: 0, autoDay: true }
      : a !== b && s.autoDay ? { ...s, type: "stay", nights: 1, autoDay: false } : s));
  }
  function saveStays(stays, extra) {
    const i = geoInfo();
    const st = relayout(stays.map((s, n) => ({ ...s, order: s.order != null ? s.order : n + 1 })), (extra && extra.start) || i.start);
    saveGeo({ ...(extra || {}), stays: st });
  }
  // 도시를 맨 뒤에 1박으로 추가. 남은 박이 없으면 뒤쪽 도시(2박 이상 · 미확정)에서 1박을 옮겨 여행 기간 안에 맞춤 → 옮겨 온 도시 이름
  function addStay(cityId) {
    const i = geoInfo(), sleep = stayList().filter((s) => s.type === "stay");
    const dayTrip = isKR() && i.start && i.start === i.end;
    const nights = i.start && i.end ? dnum(i.end) - dnum(i.start) : 0;
    let from = null;
    if (nights && sleep.reduce((a, s) => a + barNights(s), 0) === nights) {
      for (let n = sleep.length - 1; n >= 0 && !sleep[n].fixed && !from; n--) if (barNights(sleep[n]) > 1) from = sleep[n];
    }
    const stays = (i.stays || []).map((s) => (from && s.id === from.id ? { ...s, nights: barNights(s) - 1 } : s));
    const order = stays.reduce((m, s) => Math.max(m, s.order || 0), 0) + 1;
    saveStays([...stays, { id: T().newId("st"), cityId, type: dayTrip ? "day" : "stay", ...(dayTrip ? { autoDay: true } : {}), start: dayTrip ? i.start : "", end: dayTrip ? i.start : "", nights: dayTrip ? 0 : 1, arrTime: "", depTime: "", baseStayId: "", order, memo: "" }]);
    return from ? shortKo(from.name) : "";
  }
  // 경고: 전체 기간 초과 · 확정 구간끼리 겹침
  function stayWarnings(i, stays) {
    const w = [];
    const sleep = stays.filter((s) => s.type === "stay");
    const total = i.start && i.end ? dnum(i.end) - dnum(i.start) : 0;
    const used = sleep.reduce((a, s) => a + nightsOf(s), 0);
    if (total && used > total) w.push(`배정한 숙박 ${used}박이 전체 기간 ${total}박을 넘어요`);
    if (i.end && sleep.some((s) => s.end && s.end > i.end)) w.push("여행 기간 밖으로 나간 방문 구간이 있어요");
    sleep.forEach((s, n) => { const p = sleep[n - 1]; if (p && p.end && s.start && s.start < p.end) w.push(`${p.name} · ${s.name} 날짜가 겹쳐요`); });
    return w;
  }

  const barNights = (s) => nightsOf(s) || Number(s.nights) || 1; // 여행 기간이 아직 없으면 정해 둔 숙박 일수
  const tailLabel = (n) => (n > 0 ? `미배정 ${n}박` : "");
  function periodBlock(i, stays) {
    const nights = i.start && i.end ? dnum(i.end) - dnum(i.start) : 0;
    const sleep = stays.filter((s) => s.type === "stay");
    const used = sleep.reduce((a, s) => a + barNights(s), 0);
    const total = Math.max(nights, used) || 1;
    // 맨 뒤 칸: 미배정(rest > 0)이면 남은 박 수, 꽉 찼거나 초과(rest <= 0)면 0 — 마지막 도시의 뒤쪽 손잡이로 채우거나 줄임
    // room = 마지막 도시가 여행 종료일을 넘지 않고 더 가져갈 수 있는 박 수 (앞쪽에 날짜 확정 도시 때문에 빈 날이 있을 수 있음)
    const rest = nights - used;
    const tail = nights > 0; // 숙박 일수는 이 막대에서만 정하므로 꽉 찼을 때도 마지막 도시 뒤 손잡이를 둠
    const lastEnd = sleep.length ? sleep[sleep.length - 1].end : "";
    const room = Math.max(0, Math.min(rest, lastEnd && i.end ? dnum(i.end) - dnum(lastEnd) : rest));
    const colors = distinctColors(sleep.map((s) => s.cityId));
    const others = stays.filter((s) => s.type !== "stay");
    const w = stayWarnings(i, stays);
    // 입국 · 출국일: 항공편이 2개 이상이면 첫 항공편 도착일 / 마지막 항공편 출발일, 아니면 여행 기간의 시작 · 종료일(예정)
    const flights = (isKR() ? [] : list("transport")).filter((x) => x.kind === "flight" && x.date).sort((a, b) => (a.date < b.date ? -1 : 1));
    const inDate = flights.length >= 2 ? flights[0].arrDate || flights[0].date : i.start;
    const outDate = flights.length >= 2 ? flights[flights.length - 1].date : i.end;
    const fmt = (d, year) => `${year ? `${d.slice(0, 4)}. ` : ""}${md(d)}(${wday(d)})`;
    return `<section class="pl-period" aria-label="여행 기간">
      <div class="pl-period__head">
        <p class="pl-period__dates">${i.start ? `${fmt(i.start, true)}${!i.end ? "" : i.end === i.start ? " 당일" : ` ~ ${fmt(i.end, i.end.slice(0, 4) !== i.start.slice(0, 4))}`}` : "여행 기간 미정"}</p>
        ${nights ? `<p class="pl-period__len">${nights}박 ${nights + 1}일</p>` : ""}
        <button class="pl-btn pl-btn--cream" type="button" data-cal-toggle aria-expanded="${!!cal}">기간 설정</button>
      </div>
      ${cal ? calHtml() : ""}
      ${sleep.length ? `${i.start ? `<div class="pl-days${total > 31 ? " is-tight" : total > 16 ? " is-dense" : ""}" aria-hidden="true">${inDate ? '<span class="pl-days__pad"></span>' : ""}<ol style="--days:${total}">${Array.from({ length: total }, (_, k) => { const d = addD(i.start, k), first = !k || d.slice(8) === "01"; return `<li${first ? ' class="is-first"' : ""}>${first ? md(d) : +d.slice(8)}<i>${wday(d)}</i></li>`; }).join("")}</ol>${outDate ? '<span class="pl-days__pad"></span>' : ""}</div>` : ""}<div class="pl-barwrap">
        ${inDate ? `<div class="pl-end"><span>${isKR() ? "출발" : "입국"}</span><b>${md(inDate)}</b></div>` : ""}
        <div class="pl-bar" data-bar data-total="${total}" data-tail="${Math.max(0, rest)}" data-room="${room}" data-over="${Math.max(0, -rest)}">
        ${sleep.map((s, n) => `<div class="pl-seg${spotSel.stay === s.id ? " has-sel" : ""}" data-seg="${esc(s.id)}" style="flex-grow:${barNights(s)};background:${colors[s.cityId]}">
            <button class="pl-seg__pick" type="button" data-seg-pick="${esc(s.id)}" aria-label="${esc(s.name)} ${barNights(s)}박 · 추천 관광지 보기"><b>${esc(shortKo(s.name))}</b> <em data-seg-n>${barNights(s)}박</em></button>
            ${n < sleep.length - 1 || tail ? `<button class="pl-grip" type="button" data-grip="${esc(s.id)}" aria-label="${esc(s.name)} · ${esc(n < sleep.length - 1 ? sleep[n + 1].name : "미배정")} 경계 (왼쪽 · 오른쪽 화살표로 1박씩)"><i aria-hidden="true"></i></button>` : ""}
          </div>`).join("")}
        ${tail ? `<div class="pl-seg pl-seg--empty" data-seg-empty style="flex-grow:${Math.max(0, rest)}"><span class="pl-seg__in"><em data-seg-n>${tailLabel(rest)}</em></span></div>` : ""}
        </div>
        ${outDate ? `<div class="pl-end"><span>${isKR() ? "귀가" : "출국"}</span><b>${md(outDate)}</b></div>` : ""}
      </div>` : stays.length ? "" : `<p class="hm-meta">${isKR() ? "지역을" : "도시를"} 추가하면 체류 기간이 막대로 보여요.</p>`}
      ${others.length ? `<p class="pl-others">${others.map((s) => `<span style="background:${colorOf(cityOf(s.cityId))}">${esc(shortKo(s.name))} · ${stayLabel(s.type)} ${md(s.start)}</span>`).join("")}</p>` : ""}
      ${w.map((m) => `<p class="hm-warn">${esc(m)}</p>`).join("")}
    </section>`;
  }
  // 목록 · 막대용 간결한 도시명 (원본 데이터는 그대로): 「교토시」→「교토」, 영문은 현지어 없이
  const shortKo = (s) => { const t = String(s || ""); return t.length >= 3 && /시$/.test(t) && !/도시$/.test(t) ? t.slice(0, -1) : t; };
  // 날짜 범위 달력 (시작일 → 종료일 순서로 누름, 고르면 자동으로 닫힘)
  function calHtml() {
    const [y, m] = cal.month.split("-").map(Number);
    const first = `${cal.month}-01`;
    const lead = new Date(dnum(first) * 86400000).getUTCDay();
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = Array.from({ length: lead }, () => "<span></span>").concat(Array.from({ length: days }, (_, k) => {
      const d = `${cal.month}-${String(k + 1).padStart(2, "0")}`;
      const on = cal.a && (d === cal.a || d === cal.b || (cal.b && d > cal.a && d < cal.b));
      return `<button type="button" class="pl-cal__d${on ? " is-on" : ""}${d === cal.a || d === cal.b ? " is-edge" : ""}" data-cal-day="${d}">${k + 1}</button>`;
    }));
    const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
    const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
    return `<div class="pl-cal" role="dialog" aria-label="여행 기간 고르기">
      <div class="pl-cal__head"><button type="button" class="pl-btn" data-cal-month="${prev}" aria-label="이전 달">이전</button><b>${y}년 ${m}월</b><button type="button" class="pl-btn" data-cal-month="${next}" aria-label="다음 달">다음</button></div>
      <p class="hm-meta">${cal.a && !cal.b ? `${md(cal.a)} 출발 — ${isKR() ? "돌아오는 날을 골라 주세요 (당일이면 같은 날)" : "귀국일을 골라 주세요"}` : "출발일을 골라 주세요"}</p>
      <div class="pl-cal__grid">${WD.map((d) => `<i>${d}</i>`).join("")}${cells.join("")}</div>
    </div>`;
  }

  // 방문 기간 표시 「5. 14.(금) ~ 5. 16.(일)」 (PC 기간 글자)
  const dot = (iso) => `${md(iso)}(${wday(iso)})`;
  const stayWhen = (s) => (s.start ? `${dot(s.start)}${s.end && s.end !== s.start ? ` ~ ${dot(s.end)}` : ""}` : "기간 미정");
  const termDay = (iso) => `<b>${md(iso).replace(/\s+/g, "")}</b><i>(${wday(iso)})</i>`;
  const termHtml = (s) => (s.start ? `${termDay(s.start)}${s.end && s.end !== s.start ? `<em>–</em>${termDay(s.end)}` : ""}` : "<b>기간 미정</b>");
  // 도시 삭제의 영향 범위 — 일정 · 예약 · 맛집 · 경비는 지우지 않고 알려 주기만 함
  function stayImpact(s) {
    const inStay = (d) => !!(d && s.start && (d === s.start || (d > s.start && d < (s.end || s.start))));
    const sched = list("schedule").filter((x) => inStay(x.date));
    const trans = list("transport").filter((x) => inStay(x.date));
    const bookIds = new Set(sched.map((x) => x.bookingId).filter(Boolean));
    const foodIds = new Set(list("food").filter((x) => x.cityId === s.cityId).map((x) => x.id));
    const budIds = new Set([...sched, ...trans].map((x) => x.budgetId).filter(Boolean));
    const bud = list("budget").filter((x) => budIds.has(x.id) || (x.foodId && foodIds.has(x.foodId)));
    const lodging = sched.filter((x) => x.type === "stay").length;
    const spots = list("places").filter((x) => x.cityId === s.cityId).length;
    return [["일정", sched.length - lodging], ["숙소", lodging], ["교통", trans.length], ["예약", bookIds.size], ["장소", spots], ["맛집", foodIds.size], ["경비", bud.length]]
      .filter(([, n]) => n).map(([l, n]) => `${l} ${n}건`);
  }
  const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
  function stayAskHtml(s) {
    const name = shortKo(s.name), xs = wishes(s.cityId), last = !(geoInfo().stays || []).some((x) => x.cityId === s.cityId && x.id !== s.id);
    const im = stayImpact(s).filter((t) => !/^장소/.test(t));
    const linked = last ? list("schedule").filter((x) => x.placeId && xs.some((w) => w.id === x.placeId)).length : 0;
    return `<div class="pl-dlg__in"><h2>${esc(name)}${josa(name, "을", "를")} 여행지에서 삭제할까요?</h2>
      ${last ? (xs.length ? `<p>가고 싶은 관광지 ${xs.length}곳도 함께 제거됩니다. 추천 관광지 자료는 그대로 남아요.</p>` : "") : `<p>${esc(stayWhen(s))} 방문만 삭제돼요. 가고 싶은 관광지는 남은 ${esc(name)} 방문에 그대로 있어요.</p>`}
      ${im.length || linked ? `<p class="is-note">${im.length ? `이 기간 · 도시와 관련된 ${esc(im.join(" · "))}은 삭제되지 않아요. ` : ""}${linked ? `관광지와 연결된 일정 ${linked}건도 장소 이름과 함께 남아요. ` : ""}일정관리에서 확인해 주세요.</p>` : ""}
      <p>뒤 여행지의 날짜는 순서와 숙박 일수로 다시 계산돼요. 날짜를 확정한 방문은 바뀌지 않아요.</p>
      <div class="pl-dlg__foot"><button class="pl-btn" type="button" data-dlg-close>취소</button><button class="pl-btn pl-dlg__yes" type="button" data-dlg-yes>삭제</button></div></div>`;
  }

  /* ---------- 여행장소: 추천 관광지(spots.js) · 도시별 「가고 싶은 관광지」 ----------
     등록한 관광지 = places 한 건 { id: sp-도시id-관광지id, spotId, cityId, name, category, image, intro, time, lat, lng, source: "spot" }
     - id 가 도시 · 관광지로 정해져 두 사람이 동시에 눌러도 한 건. 방문 순서 · 숙박 일수와 무관하게 도시(cityId)에 붙음
     - 일정에는 넣지 않음. 일정관리에서는 schedule.placeId 로 연결 */
  const SPOT_PAGE = 12;
  const spotNone = () => ({ stay: "", kind: "", theme: "", q: "", n: SPOT_PAGE, res: null, msg: "", busy: "" });
  let spotSel = spotNone(); // 선택한 도시 줄 · 유형 · 테마 · 검색어 · 보이는 개수 · 공개 데이터 검색 결과
  const spotItemId = (cityId, spotId) => `sp-${cityId}-${spotId}`.replace(/[^\w-]/g, "").slice(0, 60);
  const wishes = (cityId) => list("places").filter((x) => x.spotId && x.cityId === cityId);
  const albumCols = () => (window.innerWidth >= 1180 ? 5 : window.innerWidth >= 881 ? 4 : 3); // places.css 의 --al-n 과 같은 기준
  const albumPer = () => albumCols() * 2;
  let fixArm = ""; // 「날짜 확정」을 풀지 한 번 더 묻는 중인 방문
  let albumPage = {}; // 방문 id → 앨범 쪽 (저장하지 않음)
  const ICON = { up: "M8 13V3.5M4 7.2l4-3.9 4 3.9", down: "M8 3v9.5M4 8.8l4 3.9 4-3.9", prev: "M10 4L6 8l4 4", next: "M6 4l4 4-4 4" };
  const icon = (k) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
  function wishCard(x, key, extra) {
    const im = x.image && x.image.thumb;
    const src = im && im.includes("/960px-") ? im.replace("/960px-", "/330px-") : im;
    const by = x.image && x.image.author ? ` — 사진 ${x.image.author} · ${x.image.license}` : "";
    return `<li class="pl-ph" data-wish="${esc(key)}${esc(x.id)}" title="${esc(x.name + by)}"${extra ? ` draggable="true" data-dlg-card="${esc(x.id)}"` : ""}>
      <span class="pl-ph__pic${im ? "" : " is-none"}">${im ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.parentNode.classList.add('is-none')">` : ""}</span>
      <span class="pl-ph__name">${esc(x.name)}</span>
      <button class="pl-ph__x" type="button" ${extra ? "data-dlg-del" : "data-spot-del"}="${esc(x.id)}" aria-label="${esc(x.name)} 삭제">×</button>${extra || ""}</li>`;
  }
  function albumHtml(s) {
    const xs = wishes(s.cityId), per = albumPer(), pages = Math.max(1, Math.ceil(xs.length / per));
    const p = Math.min(albumPage[s.id] || 0, pages - 1);
    const nm = esc(shortKo(s.name));
    return `<div class="pl-album" data-album="${esc(s.id)}">
      <div class="pl-al__head"><h3 class="pl-al__t">가고 싶은 관광지${xs.length ? ` <span>· ${xs.length}곳</span>` : ""}</h3>
        <div class="pl-al__tools"><button class="pl-al__btn" type="button" data-album-find="${esc(s.id)}" aria-label="${nm} 관광지 더 찾기">+ 관광지 더 찾기</button>${xs.length ? `<button class="pl-al__btn" type="button" data-album-all="${esc(s.id)}" aria-label="${nm} 관광지 전체 보기">전체 보기</button>
          <button class="pl-ic" type="button" data-album-go="-1" data-id="${esc(s.id)}" aria-label="${nm} 관광지 이전 쪽"${p <= 0 ? " disabled" : ""}>${icon("prev")}</button><span class="pl-al__page">${p + 1}/${pages}</span><button class="pl-ic" type="button" data-album-go="1" data-id="${esc(s.id)}" aria-label="${nm} 관광지 다음 쪽"${p >= pages - 1 ? " disabled" : ""}>${icon("next")}</button>` : ""}</div></div>
      <div class="pl-al__clip">${xs.length ? `<ul class="pl-al__grid" role="list">${xs.slice(p * per, p * per + per).map((x) => wishCard(x, s.id + " ")).join("")}</ul>` : '<p class="pl-al__none">아직 추가한 관광지가 없어요.</p>'}</div>
    </div>`;
  }
  // 전체 보기 팝업: 끌거나 ‹ › 로 순서 변경, × 로 삭제
  function albumDlgHtml(s) {
    const xs = wishes(s.cityId);
    return `<div class="pl-dlg__in"><div class="pl-dlg__head"><h2>${esc(shortKo(s.name))} 가고 싶은 관광지 <span>· ${xs.length}곳</span></h2><button class="pl-btn pl-btn--cream" type="button" data-dlg-close>닫기</button></div>
      ${xs.length ? `<p class="pl-dlg__hint">사진을 끌거나 화살표로 순서를 바꿀 수 있어요.</p><ul class="pl-al__grid" role="list">${xs.map((x, n) => wishCard(x, "", `<span class="pl-ph__bar"><button class="pl-ic" type="button" data-dlg-move="-1" data-id="${esc(x.id)}" aria-label="${esc(x.name)} 앞으로"${n ? "" : " disabled"}>${icon("prev")}</button>${x.image && x.image.page ? `<a href="${esc(x.image.page)}" target="_blank" rel="noopener">${esc(x.image.author)} · ${esc(x.image.license)}</a>` : ""}<button class="pl-ic" type="button" data-dlg-move="1" data-id="${esc(x.id)}" aria-label="${esc(x.name)} 뒤로"${n < xs.length - 1 ? "" : " disabled"}>${icon("next")}</button></span>`)).join("")}</ul>` : '<p class="pl-al__none">아직 추가한 관광지가 없어요.</p>'}</div>`;
  }
  function orderWishes(cityId, ids) {
    const xs = wishes(cityId);
    T().bulk(TRIP, ids.map((id, n) => ({ x: xs.find((y) => y.id === id), n: n + 1 })).filter((y) => y.x && y.x.order !== y.n).map(({ x, n }) => ({ coll: "places", item: { ...x, order: n } })));
  }
  const spotCity = (stays) => { const s = stays.find((x) => x.id === spotSel.stay); return s ? cityOf(s.cityId) : null; };
  function spotCard(x, have) {
    const on = have.has(x.id), im = x.image;
    return `<li class="pl-card" data-spot-card="${esc(x.id)}">
        <div class="pl-card__pic${im ? "" : " is-none"}">${im ? `<img src="${esc(im.thumb)}" srcset="${esc(im.thumb.includes("/960px-") ? `${im.thumb.replace("/960px-", "/500px-")} 500w, ${im.thumb} 960w` : im.thumb)}" sizes="400px" alt="${esc(x.name)}" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('is-none')"><a class="pl-card__credit" href="${esc(im.page)}" target="_blank" rel="noopener" title="사진 출처: Wikimedia Commons">${esc(im.author)} · ${esc(im.license)}</a>` : ""}<span class="pl-card__none" aria-hidden="true">${esc(x.name)}<em>사진이 아직 없어요</em></span></div>
        <div class="pl-card__body">
          <p class="pl-card__kind">${esc(x.kindName)}${spotSel.theme === "season" && x.seasons.length ? ` · ${esc(x.seasons.join(" "))}` : ""}</p>
          <h3 class="pl-card__name">${esc(x.name)}</h3>
          <p class="pl-card__desc">${esc(x.desc)}</p>
          <div class="pl-card__foot">${x.time ? `<span>권장 관람 ${esc(x.time)}</span>` : `<a href="${esc(x.sourceUrl)}" target="_blank" rel="noopener">${esc(x.source)}에서 보기</a>`}
            <button type="button" class="pl-add${on ? " is-added" : ""}" data-spot-add="${esc(x.id)}"${on ? ' aria-disabled="true"' : ""} aria-label="${esc(x.name)} ${on ? "추가됨" : "추가"}">${on ? "✓ 추가됨" : "+ 추가"}</button></div>
        </div></li>`;
  }
  // 검색창 아래 (글자를 칠 때는 이 부분만 다시 그림)
  function spotBody(c, name) {
    const S = JJ.spots, all = S.of(c), st = S.state(c), q = spotSel.q.trim();
    const have = new Set(wishes(c.id).map((x) => x.spotId));
    const msg = (t, btn) => `<p class="pl-spots__msg">${t}${btn || ""}</p>`;
    if (!all.length && (st === "loading" || st === "idle")) return msg("추천 관광지를 불러오고 있어요.");
    const hit = S.filter(all, q);
    const inKind = (x) => !spotSel.kind || x.kinds.includes(spotSel.kind), inTheme = (x) => !spotSel.theme || x.themes.includes(spotSel.theme);
    const xs = hit.filter((x) => inKind(x) && inTheme(x));
    const kinds = Object.entries(S.KINDS).map(([k]) => [k, S.kindName(k, c.country), hit.filter((x) => inTheme(x) && x.kinds.includes(k)).length]).filter(([k, , n]) => n || k === spotSel.kind);
    const themes = Object.entries(S.THEMES).map(([k, f]) => [k, f(name), hit.filter((x) => inKind(x) && x.themes.includes(k)).length]).filter(([k, , n]) => n || k === spotSel.theme);
    const chip = (attr, k, l, n, on) => `<button type="button" class="pl-kind${on ? " is-on" : ""}" data-${attr}="${k || "all"}" aria-pressed="${on}">${esc(l)} <span>${n}</span></button>`;
    const bundles = S.BUNDLES.map(([k, f]) => [k, f(name), all.filter((x) => x.themes.includes(k))]).filter(([, , v]) => v.length);
    const left = xs.length - spotSel.n, canX = S.canExplore(c), pub = spotSel.res;
    const err = st === "error" ? msg("추천 관광지 자료를 불러오지 못했어요. ", '<button type="button" class="pl-btn pl-btn--cream" data-spot-reload>다시 불러오기</button>') : "";
    return `${err}
      ${all.length && !q && bundles.length > 1 ? `<ul class="pl-bundles" role="list">${bundles.map(([k, l, v]) => `<li><button type="button" class="pl-bundle${spotSel.theme === k ? " is-on" : ""}" data-spot-theme="${k}" aria-pressed="${spotSel.theme === k}"><b>${esc(l)}</b><span>${v.length}곳</span></button></li>`).join("")}</ul>` : ""}
      ${all.length ? `<div class="pl-kinds" role="group" aria-label="관광지 유형">${chip("spot-kind", "", "전체", hit.filter(inTheme).length, !spotSel.kind)}${kinds.map(([k, l, n]) => chip("spot-kind", k, l, n, k === spotSel.kind)).join("")}</div>
      ${themes.length ? `<div class="pl-kinds pl-kinds--theme" role="group" aria-label="여행 테마">${themes.map(([k, l, n]) => chip("spot-theme", k, l, n, k === spotSel.theme)).join("")}</div>` : ""}` : ""}
      ${xs.length ? `<ul class="pl-cards" role="list">${xs.slice(0, spotSel.n).map((x) => spotCard(x, have)).join("")}</ul>` : all.length ? msg(q ? `저장된 추천 관광지에 「${esc(q)}」 검색 결과가 없어요.` : "이 조건에 맞는 추천 관광지가 없어요.") : st === "error" ? "" : msg(`아직 ${esc(name)}의 추천 관광지 자료가 없어요.`)}
      ${left > 0 ? `<p class="pl-spots__more"><button type="button" class="pl-btn pl-btn--cream" data-spot-more>관광지 더 보기 · 남은 ${left}곳</button></p>` : ""}
      ${q && canX ? `<div class="pl-pub"><h3 class="pl-pub__h">「${esc(q)}」 공개 데이터에서 찾기</h3>
        ${pub && pub.q === q ? (pub.err ? msg(esc(pub.err), ' <button type="button" class="pl-btn pl-btn--cream" data-spot-find>다시 찾기</button>') : pub.xs.length ? `<ul class="pl-cards" role="list">${pub.xs.map((x) => spotCard(x, have)).join("")}</ul>` : msg("공개 데이터에서도 찾지 못했어요. 이름으로 바로 등록할 수 있어요. ", `<button type="button" class="pl-btn pl-btn--cream" data-spot-own>「${esc(q)}」 직접 등록</button>`))
          : `<p class="pl-spots__msg">저장된 목록에 없는 곳은 ${c.country === "KR" ? "이름" : `한글 · ${c.country === "JP" ? "일본어" : "현지어"} · 영문 이름`}으로 찾을 수 있어요. <button type="button" class="pl-btn pl-btn--cream" data-spot-find${spotSel.busy ? " disabled" : ""}>${spotSel.busy === "find" ? "찾는 중이에요" : "찾기"}</button></p>`}</div>` : ""}
      ${!q && canX ? `<div class="pl-pub"><h3 class="pl-pub__h">새로운 장소를 발견해 보세요.</h3>
        <p class="pl-spots__msg">${spotSel.msg ? esc(spotSel.msg) : S.exhausted(c) ? "공개 데이터에서 찾을 수 있는 곳을 모두 살펴봤어요." : `${esc(name)}의 다른 관광지를 공개 데이터(${c.country === "KR" ? "위키백과" : "Wikivoyage"} · Wikidata)에서 찾아 목록에 더해요.`}${S.exhausted(c) ? "" : ` <button type="button" class="pl-btn pl-btn--cream" data-spot-explore${spotSel.busy ? " disabled" : ""}>${spotSel.busy === "explore" ? "찾는 중이에요" : "추가 탐색"}</button>`}</p></div>` : ""}
      ${all.length ? `<p class="pl-src">장소 정보 Wikidata · ${c.country === "KR" ? "위키백과" : "Wikivoyage"} · © OpenStreetMap 기여자 / 사진 Wikimedia Commons (사진마다 저작자 · 라이선스 표시). 운영 시간 · 휴관일은 방문 전에 확인해 주세요.</p>` : ""}`;
  }
  const spotCount = (c) => { const n = JJ.spots.of(c).length; return n ? ` <span>· ${n}곳</span>` : ""; };
  function spotsHtml(stays) {
    const c = JJ.spots && spotCity(stays);
    // 휴대폰: 도시 고르기 줄 — 앞 영역으로 돌아가지 않고 도시를 바꿈
    const seen = new Set(), cs = stays.filter((s) => s.cityId && !seen.has(s.cityId) && seen.add(s.cityId));
    const chips = cs.length > 1 ? `<div class="pl-citychips" role="group" aria-label="도시 고르기">${cs.map((s) => `<button type="button" data-seg-pick="${esc(s.id)}" aria-pressed="${!!c && c.id === s.cityId}">${esc(shortKo(s.name))}</button>`).join("")}</div>` : "";
    const wrap = (title, body) => `<section class="pl-spots" id="pl-spots" aria-labelledby="pl-spots-t"><h2 class="pl-h" id="pl-spots-t">${title}</h2>${chips}${body}</section>`;
    if (!c) return wrap("추천 관광지", `<p class="pl-spots__msg">선택한 여행지에서 도시를 누르면 추천 관광지를 볼 수 있어요.</p>`);
    const name = shortKo(cityName(c)), any = JJ.spots.of(c).length || JJ.spots.canExplore(c) || JJ.spots.state(c) !== "ready";
    return wrap(`${esc(name)} 추천 관광지${spotCount(c)}`, `
      ${any ? `<div class="pl-search"><label class="visually-hidden" for="pl-spot-q">관광지 검색</label><input class="pl-input" id="pl-spot-q" type="search" autocomplete="off" placeholder="가고 싶은 관광지를 검색해 보세요." value="${esc(spotSel.q)}" data-spot-q></div>` : ""}
      <div data-spot-body>${spotBody(c, name)}</div>`);
  }
  function places(params) {
    const q = params.query || {};
    const i = geoInfo();
    const countries = i.countries || [];
    const cities = visitedCities();
    const nCountry = new Set(cities.map((c) => c.country).filter(Boolean)).size;
    const stays = stayList();
    if (!isPC() && stays.length && !stays.some((s) => s.id === spotSel.stay)) spotSel = { ...spotNone(), stay: stays[0].id }; // 휴대폰: 추천 관광지 영역이 비지 않게 첫 도시부터
    const xs = list("places");
    const fCity = q.cityId || "", fStat = q.st || "";
    const shown = xs.filter((x) => (!fCity || x.cityId === fCity || (!x.cityId && x.city === cityName(cityOf(fCity)))) && (!fStat || x.status === fStat));
    if (!geoPick.country || !countries.some((c) => c.code === geoPick.country)) geoPick.country = (countries[0] || {}).code || "";
    const pc = JJ.geo.country(geoPick.country);
    const stLabel = (k) => (PLACE_STATUS.find(([s]) => s === k) || PLACE_STATUS[0])[1];
    const mapUrl = (x) => x.link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.name, x.address, cityName(cityOf(x.cityId)) || x.city].filter(Boolean).join(" "))}`;
    const filterLink = (cityId, st) => link("places", `${cityId ? `&cityId=${encodeURIComponent(cityId)}` : ""}${st ? `&st=${st}` : ""}`);
    // 기간에는 날짜만 — 「날짜 확정」 · 거점은 영문 도시명 옆에 작게 (PC)
    const tag = (s) => [s.fixed ? "날짜 확정" : "", s.type === "day" && s.baseStayId ? `거점 ${shortKo((stays.find((b) => b.id === s.baseStayId) || {}).name || "")}` : ""].filter(Boolean).join(" · ");
    const row = (s, n) => { const c = cityOf(s.cityId) || {}; const g = JJ.geo.country(c.country);
      const on = spotSel.stay === s.id, nm = shortKo(s.name), sub = [c.en || c.local || "", s.type === "stay" ? "" : stayLabel(s.type), tag(s)].filter(Boolean).join(" · ");
      return `<li class="pl-stop${on ? " is-selected" : ""}" data-stay="${esc(s.id)}">
        <div class="pl-stop__info" data-stay-info="${esc(s.id)}">
          <div class="pl-stop__bar" data-drag-bar title="끌어서 순서 이동">
            <button class="pl-mv" type="button" data-drag="${esc(s.id)}" aria-label="${esc(s.name)} 순서 이동 (끌기 또는 위 · 아래 화살표)"><i aria-hidden="true"></i>순서 이동</button>
            <span class="pl-stop__no" data-no>${String(n + 1).padStart(2, "0")}</span>
            <span class="pl-stop__moves"><button class="pl-ic" type="button" data-move-stay="${esc(s.id)}" data-d="-1" aria-label="${esc(s.name)} 위로 이동"${n ? "" : " disabled"}>${icon("up")}</button><button class="pl-ic" type="button" data-move-stay="${esc(s.id)}" data-d="1" aria-label="${esc(s.name)} 아래로 이동"${n < stays.length - 1 ? "" : " disabled"}>${icon("down")}</button></span>
          </div>
          <div class="pl-stop__main">${cityImg(c, "pl-stop__pic")}
            <button class="pl-stop__pick${nm.length > 8 ? " is-xlong" : nm.length > 5 ? " is-long" : ""}" type="button" data-spot-stay="${esc(s.id)}" aria-expanded="${on}" aria-controls="pl-spots" aria-label="${esc(s.name)} ${esc(stayWhen(s))} 추천 관광지 ${on ? "닫기" : "보기"}">
              <span class="pl-stop__country">${isKR() ? esc(c.admin || "지역 미정") : `${JJ.geo.flag(c.country)}${esc(g ? g.ko : c.country ? c.country : "국가 미정")}`}</span>
              <b>${esc(nm)}</b>${sub ? `<span class="pl-stop__sub" title="${esc(sub)}">${esc(sub)}</span>` : ""}</button>
          </div>
          <div class="pl-stop__foot">
            <p class="pl-stop__term" data-term>${termHtml(s)}</p>
            <button class="pl-stop__del" type="button" data-stay-ask="${esc(s.id)}" aria-haspopup="dialog" aria-label="${esc(s.name)} ${esc(stayWhen(s))} 삭제">삭제</button>
          </div>
        </div>
        ${albumHtml(s)}
      </li>`; };
    return `${pg("여행지 · 기간", `
        <aside class="pl-find" aria-labelledby="pl-find-t">
          <details class="pl-find__wrap"${window.matchMedia && window.matchMedia("(max-width: 640px)").matches && stays.length ? "" : " open"}>
            <summary class="pl-h" id="pl-find-t">여행지 찾기</summary>
            <div class="pl-find__cols">${isKR() ? krFind(cities) : `<section class="pl-sec">
              <h3 class="pl-sec__h">01 · 국가 선택</h3>
              <div class="pl-sec__in">
                <div class="geo-search"><label class="visually-hidden" for="geo-country-q">국가 검색</label><input class="pl-input" id="geo-country-q" type="search" placeholder="국가 검색 (한글 · 영문)" autocomplete="off" data-geo-country><ul class="geo-sugg" role="listbox" data-geo-country-list hidden></ul></div>
                ${countries.length ? `<ul class="pl-countries" role="list">${countries.map((c) => { const g = JJ.geo.country(c.code) || { ko: c.code }; const n = cities.filter((x) => x.country === c.code).length;
                  return `<li><button type="button" class="pl-country${c.code === geoPick.country ? " is-on" : ""}" data-country-sel="${esc(c.code)}" aria-pressed="${c.code === geoPick.country}">${JJ.geo.flag(c.code)}<span>${esc(g.ko)}</span><em>${n}</em></button><button class="hm-act hm-act--del" type="button" data-country-del="${esc(c.code)}" aria-label="${esc(g.ko)} 삭제">삭제</button></li>`; }).join("")}</ul>` : ""}
              </div>
            </section>
            <section class="pl-sec">
              <h3 class="pl-sec__h">02 · 도시 선택</h3>
              <div class="pl-sec__in">
                ${pc ? `<p class="pl-cur">${JJ.geo.flag(pc.code)}${esc(pc.ko)}</p>
                <div class="geo-search"><label class="visually-hidden" for="geo-city-q">도시 검색</label><input class="pl-input" id="geo-city-q" type="search" placeholder="도시 검색 (한글 · 영문 · 현지어)" autocomplete="off" data-geo-city><ul class="geo-sugg" role="listbox" data-geo-city-list hidden></ul></div>`
                : `<p class="hm-meta">먼저 국가를 골라 주세요.</p>`}
              </div>
            </section>`}</div>
          </details>
        </aside>
        ${periodBlock(i, stays)}`, "hm-pg--find")}
        ${pg("선택한 여행지", `<section class="pl-list" aria-labelledby="pl-list-t">
          <h2 class="pl-h" id="pl-list-t">선택한 여행지 <span>${isKR() ? `${new Set(cities.map((c) => c.admin).filter(Boolean)).size}개 시·도 · ${cities.length}곳` : `${nCountry}개국 · ${cities.length}개 도시`}</span></h2>
          ${stays.length ? `<ol class="pl-cities" role="list" data-order>${stays.map(row).join("")}</ol>` : `<p class="hm-empty">위에서 ${isKR() ? "지역을" : "국가와 도시를"} 고르면 여기에 방문 순서대로 쌓여요.</p>`}
        </section>`, "hm-pg--list")}
      ${stays.length ? pg("추천 관광지", spotsHtml(stays), "hm-pg--spots") : ""}`;
  }
  // 국내여행의 여행지 찾기: 시 · 도 → 시 · 군 · 구 (목록은 kr-regions.js, 없는 곳은 직접 등록)
  function krFind(cities) {
    const R = JJ.krRegions.list;
    const reg = R.find((r) => r.name === geoPick.region);
    const has = (region, ko) => cities.some((c) => c.ko === ko && c.admin === region);
    return `<section class="pl-sec">
              <h3 class="pl-sec__h">01 · 시·도 선택</h3>
              <div class="pl-sec__in"><ul class="pl-krs" role="list">${R.map((r) => `<li><button type="button" class="pl-kr${reg === r ? " is-on" : ""}" data-region-sel="${r.name}" aria-pressed="${reg === r}">${r.name}</button></li>`).join("")}</ul></div>
            </section>
            <section class="pl-sec">
              <h3 class="pl-sec__h">02 · 시·군·구 선택</h3>
              <div class="pl-sec__in">
                <div class="geo-search"><label class="visually-hidden" for="geo-city-q">지역 검색</label><input class="pl-input" id="geo-city-q" type="search" placeholder="지역 검색 (예: 강릉, 해운대)" autocomplete="off" data-geo-city><ul class="geo-sugg" role="listbox" data-geo-city-list hidden></ul></div>
                ${reg ? `<ul class="pl-krs pl-krs--city" role="list">${reg.cities.map((ko) => { const on = has(reg.name, ko); return `<li><button type="button" class="pl-kr${on ? " is-added" : ""}" data-city-pick='${esc(JSON.stringify(krCity(reg.name, ko)))}'${on ? " disabled" : ""}>${esc(ko === reg.name ? `${ko} 전체` : ko)}</button></li>`; }).join("")}</ul>` : `<p class="hm-meta">시·도를 고르거나 바로 검색해 주세요.</p>`}
              </div>
            </section>`;
  }
  const krCity = (region, ko) => ({ id: "", ko, en: "", country: "KR", admin: region });
  // 「수정 · 방문 기간」 창은 사용자 요청으로 삭제(2026-11-29). 대표 이미지 · 도시 메모를 고치는 코드(imagePanel · citymemo)는 다른 곳에 둘 때 다시 씀
  // 대표 이미지 고르기 패널 (후보 최대 6 · 다른 이미지 검색 · 직접 올리기 · 위치 조정 · 자동으로 복원)
  function imagePanel(c, cands, note) {
    const im = c.image || {};
    const [fx, fy] = String(im.focus || "50% 50%").split(" ").map((v) => parseInt(v, 10));
    return `<div class="hm-form__head"><strong>${esc(cityName(c))} 대표 이미지</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      ${c.image ? `<div class="geo-imgedit">${cityImg(c, "geo-imgedit__pic")}<div>
        <label class="field__label" for="geo-fx">가로 위치</label><input id="geo-fx" type="range" min="0" max="100" value="${fx || 50}" data-focus="x">
        <label class="field__label" for="geo-fy">세로 위치</label><input id="geo-fy" type="range" min="0" max="100" value="${fy || 50}" data-focus="y">
        <button class="hm-act hm-act--line" type="button" data-focus-save="${esc(c.id)}">위치 저장</button>${credit(c.image)}</div></div>` : ""}
      <div class="geo-imgsearch"><label class="visually-hidden" for="geo-img-q">다른 이미지 검색</label><input class="input input--pill" id="geo-img-q" type="search" placeholder="관광지 이름으로 다른 이미지 검색" data-img-q="${esc(c.id)}"><button class="hm-act hm-act--line" type="button" data-img-search="${esc(c.id)}">검색</button></div>
      ${note ? `<p class="hm-meta">${esc(note)}</p>` : ""}
      ${cands && cands.length ? `<ul class="geo-cands" role="list">${cands.map((x, n) => `<li><button type="button" data-img-choose="${esc(c.id)}" data-n="${n}"><img src="${esc(x.thumb)}" alt="" loading="lazy"><span>${esc(x.title || x.file)}</span><em>${esc(x.author || "작자 미상")} · ${esc(x.license)}</em></button></li>`).join("")}</ul>` : ""}
      <div class="hm-form__foot geo-imgfoot">
        <label class="hm-act hm-act--line geo-upload">직접 올리기<input type="file" accept="image/*" data-img-upload="${esc(c.id)}" hidden></label>
        <button class="hm-act hm-act--line" type="button" data-img-auto="${esc(c.id)}">자동 이미지로 복원</button>
      </div>`;
  }

  /* ---------- 공통 틀 ---------- */
  const SYNC = { drive: "", saving: "", error: "저장하지 못함 · 이 기기에 보관 중", unsupported: "서버 업데이트 전 · 이 기기에만 저장", local: "미리보기 · 이 브라우저에만 저장" };
  // 맛집탐방(food.js)에 넘기는 도우미 — 도시는 방문 순서대로(여행장소의 순서를 바꾸면 탭도 따라 바뀜)
  function foodCtx(params) {
    return {
      trip: TRIP, params, link,
      cities: () => {
        const ids = [];
        stayList().forEach((s) => { if (!ids.includes(s.cityId)) ids.push(s.cityId); });
        activeCities().forEach((c) => { if (!ids.includes(c.id)) ids.push(c.id); });
        return ids.map(cityOf).filter(Boolean).map((c) => ({ id: c.id, name: cityName(c), en: c.en || "", local: c.local || "", country: c.country || "", region: isKR() ? c.admin || "" : "" }));
      },
      cityImg: (id, cls) => cityImg(cityOf(id), cls), // 여행장소에 등록된 대표 사진
      places: () => list("places"), schedule: () => list("schedule"), budget: () => list("budget"), days: () => tripDays(),
      cityOn: (date) => { const xs = date ? stayList().filter((v) => v.start && v.end && v.start <= date && date <= v.end) : []; const v = xs.find((y) => y.type !== "day" && date < y.end) || xs.find((y) => y.type !== "day") || xs[0]; return v ? v.cityId : ""; }, // 그날 머무는 도시
    };
  }
  function secOf(params) { if (!TRIP) return "none"; const s = (params.query || {}).sec; return SECS.some(([k]) => k === s) ? s : "overview"; }
  function render(params, tabsHtml, kind) {
    pickTrip(params, kind);
    const sec = secOf(params);
    const body = { overview, schedule, places, food: () => JJ.food.render(foodCtx(params)), transport, budget, prep: prepSec, none: noTrip }[sec];
    return `
      <div class="hm-nav${TRIP && deckOn(sec) ? " hm-nav--slim" : ""}"${TRIP ? "" : " data-pg-tabs"}>
        ${tabsHtml}
        <div class="hm-panel">
          ${tripBar(sec)}
          ${TRIP ? `<nav class="hm-secs" aria-label="${K().label} 메뉴"><div class="hm-secs__inner">${MENU.map(([k, l]) => `<a class="hm-sec${k === sec ? " is-active" : ""}" href="${link(k)}"${k === sec ? ' aria-current="page"' : ""}><span>${l}</span></a>`).join("")}</div></nav>` : ""}
        </div>
      </div>
      ${TRIP ? slimBar(sec) : ""}
      <div class="container hm" data-sec="${sec}">
        <p class="hm-sync" data-hm-sync>${SYNC[T().syncState()] || ""}</p>
        <form class="hm-form" data-hm-form novalidate hidden></form>
        ${areas(sec, body ? body(params) : `<p class="hm-empty">다음 단계에서 열려요.</p>`, sec === "overview" || sec === "none" ? oldTrips() : "")}
      </div>`;
  }
  // 영역별 화면(v3.20): 화면이 영역을 나누지 않았으면 통째로 영역 하나. 예전 여행 가져오기는 마지막 영역
  // 영역별 화면인지 — PC 맛집탐방(지도 · 목록 화면)만 아님. 영역 화면이면 세 줄 메뉴 대신 한 줄 메뉴가 위에 붙음(trip-nav.js)
  const deckOn = (sec) => sec !== "food" || !!(window.matchMedia && window.matchMedia("(max-width: 880px)").matches);
  const AREA = { overview: "전체개요", schedule: "일정관리", places: "여행장소", food: "맛집탐방", transport: "교통", budget: "예산관리", prep: "준비물", none: "여행" };
  function areas(sec, html, tail) {
    const own = html.includes("data-pg-sec");
    if (!own && sec === "food" && html.includes('data-fd data-view="')) return html; // PC 맛집탐방(검색 · 목록 탭)은 지도와 목록이 한 화면에 맞춰 움직이는 화면이라 그대로 (food.js)
    if (!own) return pg(AREA[sec] || "여행", `${html}${tail}`, `hm-pg--${sec}`);
    return `${html}${tail ? pg("예전 여행", tail, "hm-pg--old") : ""}`;
  }
  const noTrip = () => `<div class="hm-none"><p>아직 등록한 ${K().label}이 없어요.</p><button class="btn btn--primary btn--sm" type="button" data-trip-add>여행 추가</button></div>`;

  /* ---------- 예전 여행 목록(탑승권 카드, JJ.trips)에서 가져오기 — 원본은 지우지 않고 복사 ---------- */
  const oldId = (t) => "trip-" + t.id;
  const oldLeft = () => (KIND === "honeymoon" ? [] : JJ.trips.all().filter((t) => /^[a-z0-9-]{1,30}$/.test(t.id) && !((T().trip(oldId(t)) || {}).info || {}).tripKind));
  function oldTrips() {
    if (KIND === "honeymoon" || !JJ.trips.all().length) return "";
    const xs = oldLeft();
    return `<section class="hm-old" aria-labelledby="hm-old-t"><div class="hm-old__head"><h2 id="hm-old-t">예전에 적어 둔 여행</h2><a href="#/trips?tab=${KIND}&list=old">예전 목록 보기</a></div>
      ${xs.length ? `<p class="hm-meta">${K().label}이면 가져오세요. 동선 · 예산 · 준비물도 함께 옮겨지고, 예전 기록은 그대로 남아요.</p>
      <ul role="list">${xs.map((t) => `<li><span class="hm-old__txt"><strong>${esc(t.title)}</strong><span>${t.start.slice(0, 4)}. ${md(t.start)}${t.end && t.end !== t.start ? ` – ${md(t.end)}` : ""}${t.destination ? ` · ${esc(t.destination)}` : ""}${t.sample ? " · 예시" : ""}</span></span><button class="hm-act hm-act--line" type="button" data-old-in="${esc(t.id)}">${K().label}으로 가져오기</button></li>`).join("")}</ul>` : ""}
    </section>`;
  }
  function importOld(id) {
    const t = oldLeft().find((x) => x.id === id);
    if (!t) return null;
    const trip = oldId(t), base = (T().trip(trip) || {}).info || {}, p = t.plan || {}, end = t.end || t.start, total = dnum(end) - dnum(t.start);
    const ops = [], cats = (base.packCategories || []).slice();
    const CAT = { 숙박: "숙소", 티켓: "관광 및 체험" };
    const memo = [t.destination ? `장소: ${t.destination}` : "", t.memo || ""].filter(Boolean).join("\n");
    if (memo) ops.push({ coll: "days", item: { id: `d-${t.start.slice(5).replace("-", "")}`, date: t.start, memo } });
    (p.routes || []).forEach((r, n) => ops.push({ coll: "schedule", item: { id: `old-r${n + 1}`, date: addD(t.start, Math.min(total, Math.max(0, (Number(r.day) || 1) - 1))), title: r.route || "일정", memo: r.note || "", type: "etc", order: n + 1 } }));
    (p.budget || []).forEach((b, n) => ops.push({ coll: "budget", item: { id: `old-b${n + 1}`, category: CAT[b.category] || b.category || "기타", title: b.title || "경비", estimate: Number(b.amount) || 0, currency: "KRW", status: "planned", detail: b.note || "", order: n + 1 } }));
    const pack = (key, category, name, packed, n) => { if (!cats.includes(category)) cats.push(category); ops.push({ coll: "packing", item: { id: key, category, name, qty: "", owner: "both", packed, memo: "", order: 1000 + n } }); };
    (p.packing || []).forEach((x, n) => pack(`old-p${n + 1}`, x.category || "기타", x.text, false, n));
    (t.checklist || []).forEach((x, n) => pack(`old-c${n + 1}`, "준비물 · 할 일", x.text, !!x.done, 500 + n));
    T().bulk(trip, ops);
    T().setInfo(trip, { ...base, tripKind: KIND, title: t.title.slice(0, 30), start: t.start, end, ...(KIND === "domestic" ? { countries: [{ code: "KR" }] } : {}), ...(cats.length ? { packCategories: cats } : {}) });
    return trip;
  }

  function mount(root, params, kind) {
    pickTrip(params, kind);
    // 하위 메뉴 · 여행 · 하위 탭을 바꾸면 첫 영역에서 시작 (v3.20 — 주소의 경로가 같아 라우터는 올리지 않음)
    const q0 = params.query || {}, pageKey = [KIND, TRIP, secOf(params), q0.sub || "", q0.view || ""].join("|");
    if (lastPage !== null && lastPage !== pageKey && JJ.router.toTop) JJ.router.toTop();
    lastPage = pageKey;
    JJ.tripNav.attach(root, { deck: deckOn(secOf(params)), key: `${KIND}|${TRIP}|${secOf(params)}`, ext: secOf(params) === "food" }); // 맛집탐방은 food.js 가 나타남을 정함
    const goTrip = (id, sec) => { TRIP = id; try { localStorage.setItem(LAST_TRIP(), id); } catch (e) {} JJ.router.go(id ? `/trips?${tabQ()}sec=${sec || "overview"}&trip=${id}` : `/trips?tab=${KIND}`); };
    const form = root.querySelector("[data-hm-form]");
    let editing = null; // { coll, item } | { info: true }
    let sleepBusy = false, sleepStale = false; // 기상 · 취침 칸에 적는 동안에는 다시 그리지 않음
    const open = (html, state) => {
      editing = state;
      JJ.motion.resize(form.parentElement, () => {
        form.innerHTML = html;
        form.hidden = false;
        form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      const first = form.querySelector("input, select, textarea");
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 200);
    };
    const close = () => { JJ.motion.resize(form.parentElement, () => { form.hidden = true; form.innerHTML = ""; }); editing = null; };
    // 선택된 탭이 보이도록 (모바일 가로 스크롤)
    // 세로 스크롤은 건드리지 않음 — scrollIntoView 는 메뉴가 화면 밖에 있으면 페이지를 위로 끌어올림
    root.querySelectorAll(".hm-sec.is-active, .hm-day.is-active, .trip-tabs__item.is-active").forEach((a) => {
      let p = a.parentElement;
      while (p && p !== root && p.scrollWidth <= p.clientWidth + 1) p = p.parentElement;
      if (!p || p === root) return;
      const r = a.getBoundingClientRect(), q = p.getBoundingClientRect();
      p.scrollLeft += r.left + r.width / 2 - (q.left + q.width / 2);
    });

    // 예산관리(budget.js)에 넘기는 도구
    const bctx = { ...budCtx(params), root, open, close: () => close(),
      put: (x) => T().put(TRIP, "budget", x), remove: (id) => T().remove(TRIP, "budget", id), setInfo: (i) => T().setInfo(TRIP, i), bulk: (ops) => T().bulk(TRIP, ops) };
    const budUnmount = secOf(params) === "budget" ? JJ.hmBudget.mount(root, bctx) : null;
    // 일정 추가 · 수정 모달 (sched-modal.js). sel: 닫은 뒤 포커스를 돌려줄 버튼 (저장하면 화면이 다시 그려져서 다시 찾음)
    function openSched(p, sel) {
      const days = tripDays(), date = p.date || (days[0] || {}).date || "";
      if (!date) return JJ.toast("여행장소에서 여행 기간을 먼저 정해 주세요.");
      if (!form.hidden) close();
      const ids = [...new Set(staysOn(date).map((s) => s.cityId))];
      JJ.schedModal.open({
        trip: TRIP, list, md, types: TYPES, date, item: p.item, preset: p.preset, cityIds: ids,
        cities: visitedCities().map((c) => ({ id: c.id, name: cityName(c), en: c.en || "" })),
        label: dayLabel(date), ends: endsOf, routes: routesOf, loose: looseRoute,
        cityIdsOn: (dt) => [...new Set(staysOn(dt).map((s) => s.cityId))],
        days: [...days.map((d) => [d.date, mdw(d.date)]), ...(days.some((d) => d.date === date) ? [] : [[date, mdw(date)]])],
        back: () => root.querySelector(sel),
      });
    }
    // 이동경로 추가 · 수정 (route-modal.js). 연결 후보: 그날의 이동 일정 중 다른 이동경로와 연결되지 않은 것
    function openRoute(item, day, sel) {
      const date = (item ? routeView(item).date : day) || day;
      if (!form.hidden) close();
      const used = new Set(list("transport").filter((t) => t.kind === "move" && t.scheduleId && (!item || t.id !== item.id)).map((t) => t.scheduleId));
      const evs = dayItems(date).filter((x) => (x.type === "transit" || x.transportId || (item && x.id === item.scheduleId)) && !used.has(x.id)).map((x) => {
        const sp = span(x), tr = (x.transportId && T().get(TRIP, "transport", x.transportId)) || {};
        return { id: x.id, title: x.title, s: sp.s, e: sp.e, place: schedPlace(x), from: ownEnds(x) ? x.from || "" : tr.from || "", to: ownEnds(x) ? x.to || "" : tr.to || "", own: ownEnds(x), fixed: !!x.fixed };
      });
      JJ.routeModal.open({ trip: TRIP, item, date, label: dayLabel(date), evs, back: () => root.querySelector(sel) });
    }
    const detail = root.querySelector("[data-travel-detail]");
    let detailStale = false; // 상세가 열려 있는 동안 바뀐 자료 → 닫을 때 다시 그림
    function showDetail(button, title, content) {
      const evId = button.dataset.eventDetail, ovDay = button.dataset.ovDay, rtId = button.dataset.routeDetail;
      detail.innerHTML = title ? `<div class="hm-detail-wrap"><h2 id="hm-detail-title">${esc(title)}</h2>${content}<button class="hm-act" type="button" data-travel-close>닫기</button></div>` : content;
      detailStale = false;
      button.setAttribute("aria-expanded","true");
      detail.addEventListener("close", () => {
        button.removeAttribute("aria-expanded");
        if (detailStale) {
          detailStale = false;
          if (!form.hidden) return;
          JJ.router.render();
          const card = evId ? root.querySelector(`[data-event-detail="${CSS.escape(evId)}"]`) : rtId ? root.querySelector(`[data-route-detail="${CSS.escape(rtId)}"]`) : ovDay ? root.querySelector(`[data-ov-day="${ovDay}"]`) : null;
          if (card && !document.querySelector("dialog[open]")) card.focus({ preventScroll: true });
          return;
        }
        if (button.isConnected && !document.querySelector("dialog[open]")) button.focus({preventScroll:true});
      }, {once:true});
      detail.showModal();
    }
    /* 추천 관광지: 도시 선택 · 추가 (선택 상태는 저장하지 않음) */
    function spotRender(sel) {
      JJ.router.render();
      const f = sel && root.querySelector(sel);
      if (f) f.focus({ preventScroll: true });
    }
    function spotFocus(sel) {
      redrawSpots();
      const f = root.querySelector(sel);
      if (f) f.focus({ preventScroll: true });
    }
    const selCity = () => spotCity(stayList());
    // 자체 자료를 읽은 뒤 다시 그림. 자료가 적은 도시(국내 · 일본 · 프랑스 · 스위스)는 한 번만 공개 데이터에서 채움
    function loadSpots() {
      const c = selCity();
      if (!c || !JJ.spots) return;
      const key = spotSel.stay, wait = JJ.spots.state(c) !== "ready";
      JJ.spots.load(c).then(() => {
        if (spotSel.stay !== key || !root.querySelector("[data-spot-body]")) return;
        if (wait) redrawSpots();
        if (JJ.spots.state(c) === "ready" && JJ.spots.canExplore(c) && JJ.spots.of(c).length < (c.country === "KR" ? 3 : 10) && !JJ.spots.explored(c) && !spotSel.msg) exploreSpots();
      });
    }
    // 추천 관광지 영역만 다시 그림 (검색창의 글자 · 커서 유지)
    function redrawSpots() {
      const c = selCity(), box = root.querySelector("[data-spot-body]"), h = root.querySelector("#pl-spots-t");
      if (!c || !box) return;
      const name = shortKo(cityName(c));
      JJ.motion.swap(root.querySelector("#pl-spots"), () => { h.innerHTML = `${esc(name)} 추천 관광지${spotCount(c)}`; box.innerHTML = spotBody(c, name); });
    }
    function exploreSpots() {
      const c = selCity(), key = spotSel.stay;
      if (!c || spotSel.busy) return;
      spotSel.busy = "explore"; spotSel.msg = "";
      redrawSpots();
      JJ.spots.explore(TRIP, c).then((n) => (n ? `${n}곳을 새로 찾았어요.` : "새로 찾은 곳이 없어요."), (e) => `${e.message} 저장된 추천 관광지는 그대로 볼 수 있어요.`).then((m) => {
        if (spotSel.stay !== key) return;
        spotSel.busy = ""; spotSel.msg = m;
        redrawSpots();
      });
    }
    function findSpots() {
      const c = selCity(), key = spotSel.stay, q = spotSel.q.trim();
      if (!c || !q || spotSel.busy || !JJ.spots.canExplore(c)) return;
      if (spotSel.res && spotSel.res.q === q && !spotSel.res.err) return;
      spotSel.busy = "find"; spotSel.res = null;
      redrawSpots();
      JJ.spots.lookup(c, q).then((xs) => ({ q, xs }), (e) => ({ q, xs: [], err: e.message })).then((r) => {
        if (spotSel.stay !== key) return;
        spotSel.busy = ""; spotSel.res = r;
        redrawSpots();
      });
    }
    function pickSpotCity(id, keep) { // keep: 이미 골랐으면 그대로 (일정 바 · 더 찾기)
      if (sorting || ((keep || !isPC()) && spotSel.stay === id)) return;
      spotSel = { ...spotNone(), stay: spotSel.stay === id ? "" : id };
      const a = document.activeElement, seg = a && a.dataset && a.dataset.segPick;
      spotRender(seg ? `[data-seg-pick="${CSS.escape(id)}"]` : `[data-spot-stay="${CSS.escape(id)}"]`);
    }
    // 앨범 쪽 넘기기: 그 도시의 앨범만 다시 그리고 짧게 옆으로
    function turnAlbum(id, dir) {
      const s = stayList().find((x) => x.id === id), box = root.querySelector(`[data-album="${CSS.escape(id)}"]`);
      if (!s || !box) return;
      const pages = Math.max(1, Math.ceil(wishes(s.cityId).length / albumPer()));
      albumPage[id] = Math.max(0, Math.min(pages - 1, Math.min(albumPage[id] || 0, pages - 1) + dir));
      box.outerHTML = albumHtml(s);
      const now = root.querySelector(`[data-album="${CSS.escape(id)}"]`), grid = now.querySelector(".pl-al__grid"), ms = JJ.motion.ms("content");
      if (grid && ms && grid.animate) grid.animate([{ transform: `translateX(${dir * 48}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: ms, easing: "cubic-bezier(0.25, 1, 0.5, 1)" });
      const f = now.querySelector(`[data-album-go="${dir}"]:not([disabled])`) || now.querySelector("[data-album-go]:not([disabled])");
      if (f) f.focus({ preventScroll: true });
    }
    // 팝업은 화면을 다시 그려도 남도록 body 에 둠. 여행장소를 벗어나면 닫힘
    function openDlg(cls, html, onAct, back) {
      const dg = document.createElement("dialog");
      dg.className = `hm-event-dialog pl-dlg ${cls}`;
      const draw = () => { dg.innerHTML = html(); };
      const away = () => { if (!document.querySelector('.hm[data-sec="places"]')) dg.close(); };
      draw();
      dg.addEventListener("click", (e) => {
        if (e.target === dg) return dg.close();
        const b = e.target.closest("button");
        if (!b) return;
        if ("dlgClose" in b.dataset) return dg.close();
        onAct(b, dg, draw);
      });
      dg.addEventListener("close", () => {
        document.removeEventListener("jj:route", away);
        setTimeout(() => dg.remove(), JJ.motion.ms("popup") + 50);
        const f = root.querySelector(back);
        if (f) f.focus({ preventScroll: true });
      }, { once: true });
      document.addEventListener("jj:route", away);
      document.body.appendChild(dg);
      dg.showModal();
      return { dg, draw };
    }
    function openAlbum(id) {
      const find = () => stayList().find((x) => x.id === id);
      if (!find()) return;
      const order = () => wishes(find().cityId).map((x) => x.id);
      const { dg, draw } = openDlg("pl-dlg--album", () => albumDlgHtml(find()), (b, box, redraw) => {
        if (b.dataset.dlgDel) { T().remove(TRIP, "places", b.dataset.dlgDel); JJ.motion.swap(box, redraw); return; }
        if (b.dataset.dlgMove) {
          const ids = order(), a = ids.indexOf(b.dataset.id), z = a + Number(b.dataset.dlgMove);
          if (a < 0 || z < 0 || z >= ids.length) return;
          [ids[a], ids[z]] = [ids[z], ids[a]];
          orderWishes(find().cityId, ids);
          JJ.motion.swap(box, redraw);
          const f = box.querySelector(`[data-dlg-move="${b.dataset.dlgMove}"][data-id="${CSS.escape(b.dataset.id)}"]:not([disabled])`);
          if (f) f.focus({ preventScroll: true });
        }
      }, `[data-album-all="${CSS.escape(id)}"]`);
      let held = "";
      const card = (e) => e.target.closest && e.target.closest("[data-dlg-card]");
      const clear = () => dg.querySelectorAll(".is-over, .is-drag").forEach((x) => x.classList.remove("is-over", "is-drag"));
      dg.addEventListener("dragstart", (e) => { const c = card(e); if (!c) return; held = c.dataset.dlgCard; c.classList.add("is-drag"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", held); });
      dg.addEventListener("dragover", (e) => { const c = card(e); if (!held || !c) return; e.preventDefault(); dg.querySelectorAll(".is-over").forEach((x) => x !== c && x.classList.remove("is-over")); if (c.dataset.dlgCard !== held) c.classList.add("is-over"); });
      dg.addEventListener("drop", (e) => {
        const c = card(e);
        if (!held || !c) return;
        e.preventDefault();
        const ids = order(), a = ids.indexOf(held), z = ids.indexOf(c.dataset.dlgCard);
        if (a >= 0 && z >= 0 && a !== z) { ids.splice(z, 0, ids.splice(a, 1)[0]); orderWishes(find().cityId, ids); JJ.motion.swap(dg, draw); }
        held = ""; clear();
      });
      dg.addEventListener("dragend", () => { held = ""; clear(); });
      const sync = () => { if (!find()) return dg.close(); if (!held) draw(); };
      document.addEventListener("jj:travel", sync);
      dg.addEventListener("close", () => document.removeEventListener("jj:travel", sync), { once: true });
    }
    function askStay(id) {
      const s = stayList().find((x) => x.id === id);
      if (!s) return;
      openDlg("pl-dlg--ask", () => stayAskHtml(s), (b, dg) => {
        if (!("dlgYes" in b.dataset)) return;
        dg.close();
        const last = !(geoInfo().stays || []).some((x) => x.cityId === s.cityId && x.id !== s.id);
        // 마지막 방문이면 그 도시의 「가고 싶은 관광지」 연결도 함께. 일정 · 예약 · 맛집 · 경비 · 추천 자료는 그대로
        if (last) T().bulk(TRIP, wishes(s.cityId).map((x) => ({ coll: "places", id: x.id, del: true })));
        if (spotSel.stay === id) spotSel = spotNone();
        delete albumPage[id];
        dropStay(id);
        JJ.router.render();
        JJ.toast(last ? "여행지를 삭제했어요. 연결된 일정 · 예약 · 맛집 · 경비는 그대로예요." : "이 방문만 삭제했어요. 연결된 일정은 그대로예요.");
      }, `[data-stay-ask="${CSS.escape(id)}"]`);
    }
    function moveStay(id, dir, el) {
      const ids = stayList().map((x) => x.id), a = ids.indexOf(id), z = a + dir;
      if (sorting || a < 0 || z < 0 || z >= ids.length) return;
      [ids[a], ids[z]] = [ids[z], ids[a]];
      reorder(ids);
      const f = root.querySelector(`[data-move-stay="${CSS.escape(id)}"][data-d="${dir}"]:not([disabled])`) || root.querySelector(`[data-move-stay="${CSS.escape(id)}"]:not([disabled])`);
      if (f) f.focus({ preventScroll: true });
    }
    function addSpot(spotId) {
      const s = (geoInfo().stays || []).find((x) => x.id === spotSel.stay), c = s && cityOf(s.cityId);
      const x = c && (JJ.spots.of(c).find((y) => y.id === spotId) || (spotSel.res && spotSel.res.xs.find((y) => y.id === spotId)));
      if (!x || wishes(c.id).some((w) => w.spotId === x.id)) return; // 이미 등록됨
      stayList().filter((y) => y.cityId === c.id).forEach((y) => { albumPage[y.id] = Math.floor(wishes(c.id).length / albumPer()); }); // 새 관광지가 있는 쪽을 보여 줌
      JJ.spots.keep(TRIP, c, x); // 검색으로 찾은 곳은 자료에도 쌓음
      T().put(TRIP, "places", { id: spotItemId(c.id, x.id), spotId: x.id, cityId: c.id, city: cityName(c), name: x.name, nameJa: x.ja, nameEn: x.en, category: x.kindName, kinds: x.kinds, themes: x.themes, address: x.address, infoSource: x.source, checked: x.checked,
        intro: x.desc, time: x.time, image: x.image, lat: x.lat, lng: x.lng, status: "review", memo: "", source: "spot" });
      spotRender(`[data-spot-add="${CSS.escape(spotId)}"]`);
    }
    const onClick = (e) => {
      if (secOf(params) === "budget" && JJ.hmBudget.click(e, bctx)) return;
      const el = e.target.closest("button, [data-toggle]");
      if (!el || !root.contains(el)) { // 도시 정보 칸: 버튼이 아닌 곳을 눌러도 선택
        const box = e.target.closest("[data-drag-bar]") ? null : e.target.closest("[data-stay-info]"); // 순서 이동 바는 선택과 분리
        if (box && root.contains(box)) pickSpotCity(box.dataset.stayInfo);
        return;
      }
      const d = el.dataset;
      if (d.spotStay) return pickSpotCity(d.spotStay);
      if (d.segPick) {
        pickSpotCity(d.segPick, true);
        const t = !isPC() && root.querySelector(".hm-pg--spots"); // 휴대폰은 추천 관광지가 다른 영역이라 그리로 데려감
        if (t) t.scrollIntoView({ behavior: JJ.motion.ms("content") ? "smooth" : "auto", block: "start" });
        return;
      }
      if (d.albumGo) return turnAlbum(d.id, Number(d.albumGo));
      if (d.albumAll) return openAlbum(d.albumAll);
      if (d.albumFind) {
        pickSpotCity(d.albumFind, true);
        // 자료를 읽어 목록이 자리를 잡은 뒤 추천 관광지가 화면 위쪽에 오게
        const id = d.albumFind, c = selCity();
        const go = () => { const t = root.querySelector(isPC() ? "#pl-spots" : ".hm-pg--spots"); if (t && spotSel.stay === id) t.scrollIntoView({ behavior: JJ.motion.ms("content") ? "smooth" : "auto", block: "start" }); };
        Promise.resolve(c && JJ.spots ? JJ.spots.load(c) : null).then(() => setTimeout(go, JJ.motion.ms("height")));
        return;
      }
      if (d.moveStay) return moveStay(d.moveStay, Number(d.d), el);
      if (d.spotKind) { spotSel = { ...spotSel, kind: d.spotKind === "all" ? "" : d.spotKind, n: SPOT_PAGE }; return spotFocus(`[data-spot-kind="${d.spotKind}"]`); }
      if ("spotMore" in d) { const n = spotSel.n; spotSel = { ...spotSel, n: n + SPOT_PAGE }; return spotFocus(`.pl-card:nth-child(${n + 1}) .pl-add`); }
      if (d.spotTheme) { spotSel = { ...spotSel, theme: spotSel.theme === d.spotTheme ? "" : d.spotTheme, n: SPOT_PAGE }; return spotFocus(`.${el.classList[0]}[data-spot-theme="${d.spotTheme}"]`); }
      if ("spotExplore" in d) return exploreSpots();
      if ("spotFind" in d) return findSpots();
      if ("spotReload" in d) return loadSpots();
      if ("spotOwn" in d) {
        const c = selCity(), name = spotSel.q.trim();
        if (!c || !name) return;
        if (wishes(c.id).some((w) => w.name === name)) return JJ.toast("이미 등록된 관광지예요.");
        const id = `own-${Date.now().toString(36)}`;
        spotSel = { ...spotSel, q: "", res: null };
        T().put(TRIP, "places", { id: spotItemId(c.id, id), spotId: id, cityId: c.id, city: cityName(c), name, nameJa: "", nameEn: "", category: "직접 등록", kinds: [], themes: [], intro: "", time: "", image: null, address: "", lat: null, lng: null, infoSource: "직접 등록", status: "review", memo: "", source: "spot" });
        spotRender("[data-spot-q]");
        return JJ.toast(`${name} 등록`);
      }
      if (d.spotAdd) return addSpot(d.spotAdd);
      if (d.spotDel) {
        const x = T().get(TRIP, "places", d.spotDel);
        if (!x) return;
        const stay = el.closest(".pl-stop").dataset.stay;
        T().remove(TRIP, "places", x.id); // 일정에 연결돼 있어도 일정은 그대로 (장소 글자는 일정에 있음)
        return spotRender(`.pl-stop[data-stay="${CSS.escape(stay)}"] .pl-stop__pick`);
      }
      if ("travelClose" in d) return detail.close();
      if (d.eventDetail) {
        const item = T().get(TRIP,"schedule",d.eventDetail);
        if (!item) return;
        return showDetail(el, "", eventDetail(item));
      }
      if (d.routeDetail) { const rt = T().get(TRIP, "transport", d.routeDetail); return rt && showDetail(el, "", routeDetail(rt)); }
      if ("sleepEdit" in d) return openSleep(() => root.querySelector("[data-sleep-edit]"));
      if (d.sleepReset) { saveSleep(d.date, d.sleepReset, ""); return JJ.toast("기본값으로 되돌렸어요."); }
      if (d.rtAdd) return openRoute(null, d.rtAdd, "[data-rt-add]");
      if (d.rtEdit) { const rt = T().get(TRIP, "transport", d.rtEdit); detail.close(); if (rt) openRoute(rt, pickDay(tripDays(), params.query || {}), `[data-route-detail="${CSS.escape(rt.id)}"]`); return; }
      if (d.rtDelYes) {
        detail.close();
        const rt = T().get(TRIP, "transport", d.rtDelYes), ev = rt && rt.scheduleId && T().get(TRIP, "schedule", rt.scheduleId);
        // 이동경로만 지우면 출발지 · 도착지는 일정에 남기고, 그 일정을 다시 저장해도 되살리지 않음
        if (ev) { const v = routeView(rt); T().bulk(TRIP, [{ coll: "transport", id: rt.id, del: true }, { coll: "schedule", item: { ...ev, routeOff: true, ...(ev.type === "transit" && !ownEnds(ev) ? { from: v.from, to: v.to } : {}) } }]); } else T().remove(TRIP, "transport", d.rtDelYes); return JJ.toast("이동경로를 삭제했어요.");
      }
      if (d.ovDay) return showDetail(el, "", ovDayDetail(d.ovDay));
      if (d.dayDetail) {
        const day=tripDays().find(x=>x.date===d.dayDetail);
        if(day) return showDetail(el,"당일 메모",`${day.memo ? multiline(day.memo) : ""}<button class="hm-act" type="button" data-edit-day="${day.date}">${day.memo?"메모 수정":"메모 추가"}</button>`);
      }
      if ("evDel" in d || "evDelNo" in d) { // 삭제 확인
        const on = "evDel" in d;
        detail.querySelector("[data-ev-ask]").hidden = detail.querySelector("[data-ev-confirm]").hidden = !on;
        detail.querySelector("[data-ev-acts]").hidden = on;
        detail.querySelector(on ? "[data-ev-del-no]" : "[data-ev-del]").focus();
        return;
      }
      if (d.evDelYes) {
        detail.close();
        const rts = routesOf(d.evDelYes);
        if (rts.length) { // 이동경로를 남기면 일정에서 읽던 날짜 · 시간 · 장소를 이동경로로 옮겨 적음
          T().bulk(TRIP, [...rts.map((r) => {
            if (d.withRoute) return { coll: "transport", id: r.id, del: true };
            return { coll: "transport", item: looseRoute(r) };
          }), { coll: "schedule", id: d.evDelYes, del: true }]);
          return JJ.toast(d.withRoute ? "일정과 이동경로를 삭제했어요." : "일정을 삭제했어요. 이동경로는 남겨 두었어요.");
        }
        T().remove(TRIP, "schedule", d.evDelYes);
        return JJ.toast("일정을 삭제했어요.");
      }
      if (detail?.open && (d.edit || d.editDay || d.editMove || d.dup)) detail.close();
      if ("formClose" in d) return close();
      if ("editInfo" in d) return open(infoForm(), { info: true });
      if (d.oldIn) {
        const id = importOld(d.oldIn);
        if (id) { goTrip(id); JJ.toast(`${K().label}으로 가져왔어요. 예전 기록은 그대로 있어요.`); }
        return;
      }
      if ("tripAdd" in d) return open(tripForm(), { tripNew: true });
      if ("tripDel" in d) { // 두 번 눌러 삭제 — 목록에서만 빼고(archived) 드라이브의 자료는 남김
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더 누르면 삭제"; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "이 여행 삭제"; }, 4000); return; }
        const rest = hmTrips().filter((t) => t.id !== TRIP);
        if (!rest.length && KIND === "honeymoon") return;
        T().setInfo(TRIP, { ...info(), archived: true });
        close(); goTrip(rest.length ? rest[0].id : "");
        return JJ.toast("여행을 목록에서 지웠어요.");
      }
      if (d.add === "schedule") return openSched({ date: d.date }, '[data-add="schedule"]');
      if (d.add) return open(formHtml(d.add, d.date ? { date: d.date } : (d.add === "transport" ? { kind: "train" } : d.add === "budget" ? { category: "기타", currency: "KRW", status: "unknown" } : null)), { coll: d.add, item: d.date ? { date: d.date } : {} });
      if (d.edit === "schedule") { const it = T().get(TRIP, "schedule", d.id); if (it) openSched({ item: it, date: it.date }, `[data-event-detail="${CSS.escape(it.id)}"]`); return; }
      if (d.edit) { const item = T().get(TRIP, d.edit, d.id); if (item) open(formHtml(d.edit, item), { coll: d.edit, item }); return; }
      if ("editToggle" in d) { editMode = !editMode; return JJ.router.render(); }
      if (d.sheet === "on") { const n = applySheet(); JJ.router.render(); return JJ.toast(`시트 자료 ${n}건을 적용했어요.`); }
      if (d.sheet === "off") {
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더 누르면 해제"; JJ.toast("시트에서 온 뒤 고치지 않은 항목만 지워요."); setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "적용 해제"; }, 4000); return; }
        const n = removeSheet(); JJ.router.render(); return JJ.toast(`시트 자료 ${n}건을 지웠어요.`);
      }
      if (d.regionSel) { geoPick.region = geoPick.region === d.regionSel ? "" : d.regionSel; return JJ.router.render(); }
      if (d.countrySel) { geoPick.country = d.countrySel; return JJ.router.render(); }
      if ("calToggle" in d) { const gi = geoInfo(); cal = cal ? null : { month: (gi.start || today()).slice(0, 7), a: null, b: null }; return JJ.router.render(); }
      if (d.calMonth) { cal.month = d.calMonth; return JJ.router.render(); }
      if (d.calDay) {
        if (!cal.a || cal.b || d.calDay < cal.a) { cal.a = d.calDay; cal.b = null; return JJ.router.render(); }
        const a = cal.a, b = d.calDay;
        cal = null;
        saveStays(fitDay(geoInfo().stays || [], a, b), { start: a, end: b }); // 기간을 바꾸면 미확정 구간 날짜도 새 시작일부터 다시 계산
        JJ.router.render();
        return JJ.toast(a === b ? `${md(a)} 당일로 정했어요` : `${md(a)} – ${md(b)} · ${dnum(b) - dnum(a)}박으로 정했어요`);
      }
      if (d.step) { const st = { ...(geoInfo().steps || {}) }; if (d.stepSet) st[d.step] = d.stepSet; else delete st[d.step]; saveGeo({ steps: st }); return JJ.router.render(); }
      if (d.countryAdd) {
        const i = geoInfo();
        if ((i.countries || []).some((c) => c.code === d.countryAdd)) return JJ.toast("이미 등록된 국가예요.");
        saveGeo({ countries: [...(i.countries || []), { code: d.countryAdd }] });
        geoPick.country = d.countryAdd;
        JJ.router.render();
        return JJ.toast(`${(JJ.geo.country(d.countryAdd) || {}).ko} 등록`);
      }
      if (d.countryDel) {
        const linked = visitedCities().filter((c) => c.country === d.countryDel).length;
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더"; JJ.toast(linked ? `이 국가의 도시 ${linked}개는 「국가 미정」으로 남아요.` : "한 번 더 누르면 삭제돼요."); setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return; }
        saveGeo({ countries: (geoInfo().countries || []).filter((c) => c.code !== d.countryDel) });
        return JJ.router.render();
      }
      if (d.cityPick) {
        const r = JSON.parse(d.cityPick);
        const i = geoInfo();
        const dup = (i.cityList || []).find((c) => (r.id && c.qid === r.id) || (!r.id && c.ko === r.ko && c.country === r.country && (!isKR() || (c.admin || "") === (r.admin || ""))));
        if (dup && !visited(dup.id)) { // 예전에 지운 도시(보관 중) → 그 도시로 다시 선택
          const from = addStay(dup.id);
          JJ.router.render();
          return JJ.toast(`${cityName(dup)} 등록${from ? ` · ${from}에서 1박을 옮겼어요` : ""}`);
        }
        if (dup) return JJ.toast(`이미 등록된 ${isKR() ? "지역" : "도시"}이에요.`.replace("도시이에요", "도시예요"));
        const city = { id: T().newId("city"), qid: r.id || "", country: r.country, ko: r.ko || r.en, en: r.en || "", local: r.local || "", admin: r.admin || "", tz: r.tz || "", image: null, imageTried: false, memo: "", colorIdx: (i.cityList || []).reduce((m, c) => Math.max(m, c.colorIdx != null ? c.colorIdx : -1), -1) + 1 };
        // 도시를 고르면 오른쪽 목록 맨 뒤에 1박으로 바로 추가 (여행 기간이 있으면 날짜 자동)
        saveGeo({ cityList: [...(i.cityList || []), city] });
        const from = addStay(city.id);
        JJ.router.render();
        autoImage(city.id); // 대표 관광지 이미지 — 실패해도 등록은 그대로
        return JJ.toast(from ? `${city.ko} 등록 · ${from}에서 1박을 옮겼어요` : `${city.ko} 등록 · 대표 이미지를 찾는 중이에요`);
      }
      if (d.cityDel) {
        const linked = stayList().filter((s) => s.cityId === d.cityDel).length + list("places").filter((p) => p.cityId === d.cityDel).length;
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더"; JJ.toast(linked ? `연결된 방문 기간 · 장소 ${linked}건은 지우지 않아요. 방문 기간은 함께 지워져요.` : "한 번 더 누르면 삭제돼요."); setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return; }
        const i = geoInfo();
        saveGeo({ cityList: i.cityList.filter((c) => c.id !== d.cityDel) });
        saveStays((geoInfo().stays || []).filter((s) => s.cityId !== d.cityDel));
        close();
        return JJ.toast("도시를 지웠어요. 장소 · 일정은 그대로예요.");
      }
      if (d.stayAdd) return open(formHtml("stay", { cityId: d.stayAdd, type: "stay" }), { coll: "stay", item: { cityId: d.stayAdd } });
      if (d.stayAsk) return askStay(d.stayAsk);
      if (d.stayDel) {
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더"; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return; }
        dropStay(d.stayDel);
        close();
        return JJ.toast("방문 기간을 지웠어요. 일정은 그대로예요.");
      }
      if (d.cityMemo) { const c = cityOf(d.cityMemo); return open(formHtml("citymemo", c), { coll: "citymemo", item: c }); }
      if (d.imgPick || d.imgAuto) {
        const id = d.imgPick || d.imgAuto;
        if (d.imgAuto) { const c = cityOf(id); saveGeo({ cityList: geoInfo().cityList.map((x) => (x.id === id ? { ...x, image: null, imageTried: false } : x)) }); autoImage(id, true).then(() => { const c2 = cityOf(id); open(imagePanel(c2, imgCands[id] || [], c2.image ? "자동 이미지로 바꿨어요." : "자동 이미지를 찾지 못했어요.")); }); return; }
        const c = cityOf(id);
        open(imagePanel(c, imgCands[id] || [], "후보를 불러오는 중…"), { img: id });
        (async () => {
          let qid = c.qid;
          try {
            if (!qid && c.country) { const r = await JJ.geo.searchCities(c.country, c.ko || c.en); qid = (r.find((x) => x.ko === c.ko) || r[0] || {}).id || ""; }
            imgCands[id] = qid ? await JJ.geo.imageCandidates(qid) : [];
            if (editing && editing.img === id) open(imagePanel(cityOf(id), imgCands[id], imgCands[id].length ? "" : "후보 이미지를 찾지 못했어요. 다른 이미지를 검색하거나 직접 올려 주세요."), { img: id });
          } catch (ex) { if (editing && editing.img === id) open(imagePanel(cityOf(id), [], "이미지 검색에 실패했어요. 잠시 후 다시 시도하거나 직접 올려 주세요."), { img: id }); }
        })();
        return;
      }
      if (d.imgSearch) {
        const id = d.imgSearch, q2 = (form.querySelector("[data-img-q]") || {}).value || "";
        if (!q2.trim()) return;
        (async () => {
          try { imgCands[id] = await commonsSearch(q2); open(imagePanel(cityOf(id), imgCands[id], imgCands[id].length ? "" : "검색 결과가 없어요."), { img: id }); }
          catch (ex) { JJ.toast("이미지 검색에 실패했어요."); }
        })();
        return;
      }
      if (d.imgChoose) {
        const x = (imgCands[d.imgChoose] || [])[Number(d.n)];
        if (!x) return;
        saveGeo({ cityList: geoInfo().cityList.map((c) => (c.id === d.imgChoose ? { ...c, image: { ...x, source: "pick", focus: "50% 50%" }, imageTried: true } : c)) });
        open(imagePanel(cityOf(d.imgChoose), imgCands[d.imgChoose], "대표 이미지로 정했어요."), { img: d.imgChoose });
        return;
      }
      if (d.focusSave) {
        const fx = form.querySelector("[data-focus=x]").value, fy = form.querySelector("[data-focus=y]").value;
        saveGeo({ cityList: geoInfo().cityList.map((c) => (c.id === d.focusSave && c.image ? { ...c, image: { ...c.image, focus: `${fx}% ${fy}%` } } : c)) });
        return JJ.toast("위치를 저장했어요.");
      }
      if (d.placePlan) {
        const p = T().get(TRIP, "places", d.placePlan);
        const st = stayList().find((s) => s.cityId === p.cityId);
        const date = (st && st.start) || info().start || "";
        return openSched({ date, preset: { date, title: p.name, placeId: p.id, type: p.category === "맛집" ? "meal" : p.category === "카페" ? "cafe" : p.category === "쇼핑" ? "etc" : p.category === "관광지" ? "sight" : "" } }, `[data-place-plan="${CSS.escape(p.id)}"]`);
      }
      if (d.editMove) { const next = T().get(TRIP, "schedule", d.editMove); if (next) open(formHtml("move", next.moveBefore || {}), { coll: "move", item: next }); return; }
      if (d.editDay) { const day = list("days").find((x) => x.date === d.editDay) || { date: d.editDay }; return open(formHtml("days", day), { coll: "days", item: day }); }
      if (d.dup) {
        const x = T().get(TRIP, "schedule", d.dup);
        const copy = { ...x, id: undefined, order: (x.order || 0) + 0.5, title: x.title, source: "", createdBy: undefined, updatedAt: undefined, updatedBy: undefined };
        delete copy.id;
        T().put(TRIP, "schedule", copy);
        renumber(x.date);
        return JJ.toast("일정을 복제했어요.");
      }
      if (d.move) {
        const item = T().get(TRIP, d.coll, d.id);
        const ids=list("schedule").filter(x=>x.date===item.date).map(x=>x.id);
        const from=ids.indexOf(d.id), to=from+Number(d.move);
        if(from>=0 && to>=0 && to<ids.length) { [ids[from],ids[to]]=[ids[to],ids[from]]; renumber(item.date,ids); }
        return;
      }
      if (d.del) {
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더"; JJ.toast("한 번 더 누르면 삭제돼요."); setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return; }
        T().remove(TRIP, d.del, d.id);
        return JJ.toast("삭제했어요.");
      }
    };
    function saveSleep(date, k, v) {
      const base = dayRow(date) || { id: `d-${date.slice(5).replace("-", "")}`, date };
      T().put(TRIP, "days", { ...base, [k]: v });
    }
    const onChange = (e) => {
      const sl = e.target.closest("[data-sleep]");
      if (sl) { // 날짜별 기상 · 취침 — 비우면 기본값으로
        const k = sl.dataset.sleep, date = sl.dataset.date, v = JJ.schedModal.parseTime(sl.value);
        const own = (dayRow(date) || {})[k] || "", base = sleepBase()[k] || "";
        if (v === null) { JJ.toast("시간을 00:00 ~ 23:59 사이로 적어 주세요."); sl.value = sleepOn(date)[k]; return; }
        sl.value = v || base;
        sleepBusy = true; // 저장이 부르는 다시 그리기는 아래에서 한 번만
        if (v !== own && !(v === base && !own)) saveSleep(date, k, v);
        sleepBusy = false;
        const go = document.activeElement === sl ? null : document.activeElement;
        JJ.router.render();
        if (go && go.dataset && go.dataset.sleep) { const n = root.querySelector(`[data-sleep="${go.dataset.sleep}"]`); if (n) n.focus({ preventScroll: true }); }
        return;
      }
      // 편집 모드: 다른 날짜로 이동 (고정 일정은 한 번 더 확인, 시간은 그대로)
      const mvSel = e.target.closest("[data-move-date]");
      if (mvSel) {
        const x = T().get(TRIP, "schedule", mvSel.dataset.moveDate);
        if (!x || mvSel.value === x.date) return;
        if (x.fixed && mvSel.dataset.armed !== mvSel.value) {
          mvSel.dataset.armed = mvSel.value;
          JJ.toast("고정 일정이에요. 같은 날짜를 한 번 더 고르면 이동해요.");
          mvSel.value = x.date;
          return;
        }
        const last = list("schedule").filter((y) => y.date === mvSel.value).reduce((m, y) => Math.max(m, y.order || 0), 0);
        if (detail?.open) detail.close(); // 먼저 닫아야 목록이 바로 다시 그려짐
        T().put(TRIP, "schedule", { ...x, date: mvSel.value, order: last + 1 });
        return JJ.toast(`${md(mvSel.value)}로 옮겼어요. 시간은 그대로예요.`);
      }
      const el = e.target.closest("[data-toggle]");
      if (!el) return;
      const item = T().get(TRIP, el.dataset.toggle, el.dataset.id);
      if (item) T().put(TRIP, el.dataset.toggle, { ...item, [el.dataset.key]: el.checked, ...(item.source === "sheet" ? { source: "sheet-edited" } : {}) });
    };
    const onSubmit = (e) => {
      e.preventDefault();
      if (editing && editing.img) { const b = form.querySelector("[data-img-search]"); if (b) b.click(); return; } // 이미지 검색 칸에서 Enter
      const err = form.querySelector("[data-form-error]");
      try {
        if (editing && editing.tripNew) {
          const title = form.elements.title.value.trim(), start = form.elements.start.value, end = form.elements.end.value;
          if (!title) { const e2 = new Error("여행 이름을 적어 주세요."); e2.field = "title"; throw e2; }
          if (start && end && end < start) throw new Error("종료일이 시작일보다 빨라요.");
          const id = KIND + "-" + Date.now().toString(36);
          T().setInfo(id, { title, start, end: end || (isKR() ? start : ""), ...(KIND === "honeymoon" ? {} : { tripKind: KIND }), ...(isKR() ? { countries: [{ code: "KR" }] } : {}) });
          close(); goTrip(id, "places");
          return JJ.toast(`「${title}」 여행을 만들었어요.`);
        }
        if (editing && editing.bud) {
          JJ.hmBudget.submit(form, editing, bctx);
        } else if (editing && editing.info) {
          const i = geoInfo();
          i.title = form.elements.title.value.trim() || tripTitle(T().trip(TRIP));
          i.start = form.elements.start.value; i.end = form.elements.end.value;
          i.budgetLimit = form.elements.budgetLimit.value === "" ? null : Number(form.elements.budgetLimit.value);
          if (i.start && i.end && i.end < i.start) throw new Error("종료일이 시작일보다 빨라요.");
          if (KIND !== "honeymoon" && Array.isArray(i.stays)) i.stays = relayout(fitDay(i.stays, i.start, i.end), i.start);
          T().setInfo(TRIP, i);
        } else if (editing && editing.coll === "move") {
          // 이동 정보는 「다음 일정」의 moveBefore 에 저장
          const next = T().get(TRIP, "schedule", editing.item.id);
          const mv = readForm(form, "move", {});
          T().put(TRIP, "schedule", { ...next, moveBefore: mv });
        } else if (editing && editing.coll === "stay") {
          // 방문 구간: 도시 정보와 따로. 같은 도시를 여러 번 방문 가능
          const st = readForm(form, "stay", editing.item);
          if (!st.end) st.end = st.start;
          if (st.end < st.start) throw Object.assign(new Error("출발일이 도착일보다 빨라요."), { field: "end" });
          if (st.type === "stay" && st.end === st.start) throw Object.assign(new Error("숙박이면 출발일이 도착일보다 뒤여야 해요. 당일이면 「당일 방문」을 골라 주세요."), { field: "end" });
          if (st.type !== "day") st.baseStayId = "";
          st.id = st.id || T().newId("st");
          const rest = (geoInfo().stays || []).filter((x) => x.id !== st.id);
          st.nights = st.type === "stay" ? dnum(st.end) - dnum(st.start) : 0;
          if (st.order == null) st.order = (geoInfo().stays || []).reduce((m, x) => Math.max(m, x.order || 0), 0) + 1;
          // 전체 여행 기간이 비어 있으면 이 방문으로 채움. 「날짜 확정」이 아니면 순서 · 숙박 일수로 날짜를 다시 계산
          const gi = geoInfo();
          saveStays([...rest, st], gi.start ? null : { start: st.start, end: st.end });
        } else if (editing && editing.coll === "citymemo") {
          const m = readForm(form, "citymemo", {}).memo;
          saveGeo({ cityList: geoInfo().cityList.map((c) => (c.id === editing.item.id ? { ...c, memo: m } : c)) });
        } else if (editing && editing.coll === "days") {
          const base = list("days").find((d) => d.date === editing.item.date) || { id: `d-${editing.item.date.slice(5).replace("-", "")}`, date: editing.item.date };
          T().put(TRIP, "days", readForm(form, "days", base));
        } else if (editing) {
          const next = readForm(form, editing.coll, editing.item);
          T().put(TRIP, editing.coll, next);
        }
        close();
        JJ.router.render(); // 저장 중에는 양식이 열려 있어 자동 갱신을 건너뛰었으므로 여기서 다시 그림
        JJ.toast("저장했어요.");
      } catch (ex) {
        if (err) err.textContent = ex.message;
        if (ex.field && form.elements[ex.field]) form.elements[ex.field].focus();
      }
    };
    // 장소 이름 툴팁 (PC · 마우스): 카드 밖으로 나가도 잘리지 않게 body 에 하나
    let tipEl = null, tipFor = null;
    const hideTip = () => { tipFor = null; if (tipEl) { const t = tipEl; tipEl = null; t.classList.remove("is-in"); setTimeout(() => t.remove(), JJ.motion.ms("exit")); } };
    const onTip = (e) => {
      const n = e.pointerType !== "touch" && e.target.closest ? e.target.closest("[data-tip]") : null;
      if (n === tipFor) return;
      hideTip();
      if (!n || !root.contains(n) || document.querySelector("dialog[open]")) return;
      tipFor = n;
      tipEl = document.createElement("div");
      tipEl.className = "hm-tip";
      tipEl.setAttribute("aria-hidden", "true"); // 전체 이름은 카드 글자에 이미 있음
      tipEl.textContent = n.dataset.tip;
      document.body.appendChild(tipEl);
      const a = n.getBoundingClientRect(), b = tipEl.getBoundingClientRect();
      tipEl.style.left = `${Math.max(8, Math.min(a.left, document.documentElement.clientWidth - b.width - 8))}px`;
      tipEl.style.top = `${a.bottom + 8 + b.height > window.innerHeight ? a.top - b.height - 8 : a.bottom + 8}px`;
      void tipEl.offsetWidth;
      tipEl.classList.add("is-in");
    };
    document.addEventListener("pointerover", onTip);
    document.addEventListener("pointerdown", hideTip);
    document.documentElement.addEventListener("pointerleave", hideTip);
    window.addEventListener("scroll", hideTip, { passive: true });
    const isFood = secOf(params) === "food";
    const isPack = secOf(params) === "prep";
    // 맛집탐방은 지도를 유지하려고 food.js 가 직접 부분만 다시 그림. 예산관리는 표에 입력 중이면 합계만 고침(budget.js)
    const onSleepOut = (e) => { if (!(e.target.matches && e.target.matches("[data-sleep]")) || !sleepStale) return; sleepStale = false; setTimeout(() => { if (root.contains(e.target)) onData(); }, 0); };
    const onData = () => { if (sleepBusy) return; if (document.activeElement && document.activeElement.matches("[data-sleep]")) { sleepStale = true; return; } if (sorting) { sorting.stale = true; return; } if (detail?.open) { detailStale = true; return; } if (cancelEventSort || !form.hidden || isFood || isPack) return; /* 맛집탐방 · 준비물은 각자 필요한 부분만 다시 그림 */ if (secOf(params) === "budget") return JJ.hmBudget.onData(root);
      // 관광지를 검색하는 중이면 다시 그린 뒤 커서를 돌려놓음 (한글 조합 중이면 조합이 끝난 뒤)
      const sq = document.activeElement && document.activeElement.matches("[data-spot-q]") ? document.activeElement : null;
      if (sq && spotIme) { spotStale = true; return; }
      const at = sq && [sq.selectionStart, sq.selectionEnd];
      JJ.router.render();
      const nq = at && root.querySelector("[data-spot-q]");
      if (nq) { nq.focus({ preventScroll: true }); nq.setSelectionRange(at[0], at[1]); } };
    let spotIme = false, spotStale = false;
    const onIme = (e) => {
      if (!e.target.matches("[data-spot-q]")) return;
      spotIme = e.type === "compositionstart";
      if (!spotIme && spotStale) { spotStale = false; onData(); }
    };
    root.addEventListener("compositionstart", onIme);
    root.addEventListener("compositionend", onIme);
    const onSync = (e) => { const s = root.querySelector("[data-hm-sync]"); if (s) s.textContent = SYNC[e.detail.state] || ""; };
    let cancelEventSort;
    function startEventSort(handle,event) {
      const tile=handle.closest("[data-ev]"), flow=tile.parentElement;
      const tiles=[...flow.children], from=tiles.indexOf(tile);
      if(tiles.length<2 || event.button!==0 || cancelEventSort) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      // PC 는 가로 줄, 모바일(trip-mobile.css)은 세로 목록 — 카드가 놓인 방향으로 끎
      const yAxis=tiles[1].offsetLeft===tiles[0].offsetLeft;
      const step=yAxis ? tiles[1].offsetTop-tiles[0].offsetTop : tiles[1].offsetLeft-tiles[0].offsetLeft;
      if(!step) return;
      const pos=(e)=>yAxis ? e.clientY : e.clientX, at=()=>yAxis ? window.scrollY : flow.scrollLeft;
      const tr=(v)=>yAxis ? `translateY(${v}px)` : `translateX(${v}px)`;
      const start=pos(event), scroll=at();
      let to=from;
      tile.classList.add("is-lifted");
      function move(e) {
        const dx=pos(e)-start+at()-scroll;
        to=Math.max(0,Math.min(tiles.length-1,from+Math.round(dx/step)));
        tile.style.transform=tr(dx);
        tiles.forEach((el,k)=>{
          if(k===from) return;
          const shift=k>from && k<=to ? -step : k<from && k>=to ? step : 0;
          el.style.transform=tr(shift);
        });
      }
      function finish(save) {
        cancelEventSort=null;
        handle.removeEventListener("pointermove",move);
        handle.removeEventListener("pointerup",up);
        handle.removeEventListener("pointercancel",cancel);
        handle.removeEventListener("lostpointercapture",cancel);
        if(handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
        tile.classList.remove("is-lifted");
        tiles.forEach(el=>{el.style.transform="";});
        if(save && from!==to) {
          const ids=tiles.map(el=>el.dataset.ev);
          ids.splice(to,0,...ids.splice(from,1));
          renumber(flow.dataset.flow,ids);
        }
      }
      const up=()=>finish(true), cancel=()=>finish(false);
      cancelEventSort=cancel;
      handle.addEventListener("pointermove",move);
      handle.addEventListener("pointerup",up);
      handle.addEventListener("pointercancel",cancel);
      handle.addEventListener("lostpointercapture",cancel);
    }
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    // 국가 · 도시 검색 (입력하면 바로 추천, 도시는 잠깐 멈췄을 때 Wikidata 에 물어봄)
    let cityTimer = null, citySeq = 0;
    const sugg = (ul, html) => { ul.innerHTML = html; ul.hidden = !html; };
    const onInput = (e) => {
      if (e.target.matches("[data-spot-q]")) { spotSel = { ...spotSel, q: e.target.value, n: SPOT_PAGE }; return redrawSpots(); }
      if (editing && editing.bud && JJ.hmBudget.input(e, root)) return;
      const cq = e.target.closest("[data-geo-country]");
      if (cq) {
        const ul = root.querySelector("[data-geo-country-list]");
        const have = new Set((geoInfo().countries || []).map((c) => c.code));
        const r = JJ.geo.searchCountries(cq.value);
        return sugg(ul, cq.value.trim() ? (r.length ? r.map((c) => `<li role="option"><button type="button" data-country-add="${c.code}"${have.has(c.code) ? " disabled" : ""}>${JJ.geo.flag(c.code)}<b>${esc(c.ko)}</b><span>${esc(c.en)}</span>${have.has(c.code) ? "<em>등록됨</em>" : ""}</button></li>`).join("") : `<li class="geo-sugg__none">검색 결과가 없어요</li>`) : "");
      }
      const ci = e.target.closest("[data-geo-city]");
      if (ci) {
        const ul = root.querySelector("[data-geo-city-list]");
        const code = (root.querySelector("[data-geo-city-country]") || {}).value || geoPick.country;
        const text = ci.value.trim();
        clearTimeout(cityTimer);
        if (!text) return sugg(ul, "");
        if (isKR()) { // 국내: 목록에서 바로 (외부 호출 없음)
          const pick = (r, name) => `<li role="option"><button type="button" data-city-pick='${esc(JSON.stringify(r))}'>${name}</button></li>`;
          return sugg(ul, JJ.krRegions.search(text).slice(0, 8).map((x) => pick(krCity(x.region, x.ko), `<b>${esc(x.ko)}</b><span>${x.region}</span>`)).join("")
            + pick(krCity(geoPick.region || "", text), `<b>「${esc(text)}」 직접 등록</b><span>${geoPick.region ? `${geoPick.region} · ` : ""}목록에 없는 동네 · 섬</span>`));
        }
        const manual = `<li role="option"><button type="button" data-city-pick='${esc(JSON.stringify({ id: "", ko: text, en: "", country: code }))}'><b>「${esc(text)}」 직접 등록</b><span>검색되지 않는 작은 도시 · 마을</span></button></li>`;
        sugg(ul, `<li class="geo-sugg__none">찾는 중…</li>${manual}`);
        const seq = ++citySeq;
        cityTimer = setTimeout(async () => {
          let r = [];
          try { r = await JJ.geo.searchCities(code, text); } catch (ex) { if (seq === citySeq) sugg(ul, `<li class="geo-sugg__none">도시 검색에 연결하지 못했어요</li>${manual}`); return; }
          if (seq !== citySeq) return;
          sugg(ul, r.map((c) => `<li role="option"><button type="button" data-city-pick='${esc(JSON.stringify(c))}'>${JJ.geo.flag(code)}<b>${esc(c.ko || c.en)}</b><span>${esc([c.en !== c.ko ? c.en : "", c.local && c.local !== c.en ? c.local : "", c.admin].filter(Boolean).join(" · "))}</span></button></li>`).join("") + manual);
        }, 350);
      }
    };
    const onGeoChange = (e) => {
      const cc = e.target.closest("[data-geo-city-country]");
      if (cc) { geoPick.country = cc.value; const q = root.querySelector("[data-geo-city]"); if (q && q.value) q.dispatchEvent(new Event("input", { bubbles: true })); }
      const up = e.target.closest("[data-img-upload]");
      if (up && up.files && up.files[0]) {
        const id = up.dataset.imgUpload, file = up.files[0];
        (async () => {
          try {
            let image;
            if (JJ.cloud.enabled) { const ph = await JJ.cloud.uploadPhoto(file); image = { driveId: ph.thumb || ph.id, fullId: ph.id, source: "upload", title: file.name, focus: "50% 50%" }; }
            else image = { src: await shrink(file), source: "upload", title: file.name, focus: "50% 50%" }; // 미리보기: 이 브라우저에만
            saveGeo({ cityList: geoInfo().cityList.map((c) => (c.id === id ? { ...c, image, imageTried: true } : c)) });
            open(imagePanel(cityOf(id), imgCands[id] || [], "올린 사진으로 정했어요."), { img: id });
            JJ.cloud.hydrate(root);
          } catch (ex) { JJ.toast("사진을 올리지 못했어요."); }
        })();
      }
    };
    const shrink = (file) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 640 / im.width); const c = document.createElement("canvas"); c.width = im.width * s; c.height = im.height * s; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.8)); }; im.onerror = no; im.src = r.result; }; r.onerror = no; r.readAsDataURL(file); });
    /* 장소: 체류 막대 경계 드래그(1박 단위, 이웃 두 도시만 바뀌고 전체 기간 유지) · 도시 순서 드래그 (마우스 · 터치 공통, 핸들에서만 시작 → 일반 스크롤과 충돌 없음) */
    let sorting = null; // 여행지 순서를 끌고 있는 중 (그동안 상대방 저장 · 동기화로 화면을 다시 그리지 않음)
    const SORT_MS = 240; // travel.css 의 .is-sorting / .is-settling 과 같은 시간
    const reorder = (ids) => saveStays((geoInfo().stays || []).map((s) => ({ ...s, order: ids.indexOf(s.id) >= 0 ? ids.indexOf(s.id) + 1 : 999 })));
    // 체류 막대의 경계 하나: shift(d) = d 박만큼 옮겼을 때 각 칸의 박 수 (마지막 칸은 미배정)
    // 늘어나는 쪽은 손잡이 바로 옆 칸, 줄어드는 쪽은 가까운 칸부터 1박만 남기고 차례로 (미배정은 0까지). 날짜 확정 도시는 건드리지 않음
    let fixTimer = 0;
    function gripModel(grip) {
      const bar = grip.closest("[data-bar]");
      const segs = [...bar.querySelectorAll("[data-seg]")];
      const empty = bar.querySelector("[data-seg-empty]");
      const raw = new Map((geoInfo().stays || []).map((s) => [s.id, s]));
      const cells = segs.map((el) => { const s = raw.get(el.dataset.seg); return s && { el, id: s.id, n: barNights(s), min: 1, fixed: !!s.fixed }; });
      if (cells.includes(undefined)) return null;
      if (empty) cells.push({ el: empty, id: "", n: Number(bar.dataset.tail), min: Number(bar.dataset.tail) - Number(bar.dataset.room), fixed: false });
      const k = segs.indexOf(grip.closest("[data-seg]"));
      if (k < 0 || !cells[k + 1]) return null;
      const lock = [cells[k], cells[k + 1]].filter((c) => c.fixed).map((c) => c.id);
      if (lock.length) { // 날짜 확정: 한 번 더 잡으면 확정을 풀고, 그다음부터 조절
        const key = lock.join(), again = fixArm === key;
        clearTimeout(fixTimer);
        fixArm = again ? "" : key;
        if (!again) { fixTimer = setTimeout(() => { fixArm = ""; }, 4000); JJ.toast("날짜가 확정된 방문이에요. 한 번 더 누르면 확정을 풀어요."); return null; }
        saveStays((geoInfo().stays || []).map((s) => (lock.includes(s.id) ? { ...s, fixed: false } : s)));
        JJ.toast("날짜 확정을 풀었어요. 이제 막대로 조절할 수 있어요.");
        return null;
      }
      const shift = (d) => {
        const out = cells.map((c) => c.n);
        let left = Math.abs(d);
        const step = d > 0 ? 1 : -1;
        for (let j = d > 0 ? k + 1 : k; j >= 0 && j < cells.length && left > 0 && !cells[j].fixed; j += step) {
          const t = Math.min(left, Math.max(0, cells[j].n - cells[j].min));
          out[j] -= t; left -= t;
        }
        out[d > 0 ? k : k + 1] += Math.abs(d) - left;
        return out;
      };
      const paint = (v, label) => cells.forEach((c, j) => { c.el.style.flexGrow = v[j]; c.el.querySelector("[data-seg-n]").textContent = c.id ? `${label[j]}박` : tailLabel(label[j] - over); });
      const over = Math.max(0, Number(bar.dataset.over)); // 초과한 박 수: 그만큼 줄인 뒤부터 미배정으로 셈
      const save = (v) => {
        const n = new Map(cells.map((c, j) => [c.id, v[j]]));
        if (cells.some((c, j) => c.n !== v[j])) saveStays((geoInfo().stays || []).map((s) => (n.has(s.id) && !s.fixed ? { ...s, nights: n.get(s.id) } : s)));
      };
      return { bar, shift, paint, save };
    }
    const onPointerDown = (e) => {
      const eventHandle=e.target.closest("[data-sort-event]");
      if(eventHandle) return startEventSort(eventHandle,e);
      // 기간 설정 달력: 달력 밖을 누르면 닫힘
      if (cal && !e.target.closest(".pl-cal, [data-cal-toggle]")) { cal = null; JJ.router.render(); return; }
      const grip = e.target.closest("[data-grip]");
      if (grip) {
        // 드래그 중에는 화면만 바꿈(저장 · 재렌더 없음): 막대는 포인터를 연속으로 따라가고, 박수 · 날짜는 가장 가까운 1박으로 미리보기
        // 놓으면 가장 가까운 1박으로 180ms 동안 맞춘 뒤 저장. 취소(pointercancel)면 원래대로
        const m = gripModel(grip);
        if (!m) return;
        const bar = m.bar, px = bar.clientWidth / Number(bar.dataset.total || 1);
        e.preventDefault();
        grip.setPointerCapture(e.pointerId);
        grip.classList.add("is-grabbing");
        bar.classList.add("is-dragging");
        const x0 = e.clientX;
        let f = 0, raf = 0, lastX = x0;
        const paint = () => {
          raf = 0;
          f = (lastX - x0) / px; // 연속 값 (한계는 shift 가 맞춤)
          m.paint(m.shift(f), m.shift(Math.round(f)));
        };
        const move = (ev) => { lastX = ev.clientX; if (!raf) raf = requestAnimationFrame(paint); };
        const end = (cancel) => () => {
          cancelAnimationFrame(raf);
          grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", onUp); grip.removeEventListener("pointercancel", onCancel);
          grip.classList.remove("is-grabbing");
          if (!cancel) f = (lastX - x0) / px; // 마지막 프레임이 안 그려졌어도 놓은 위치 기준
          const v = m.shift(cancel ? 0 : Math.round(f));
          const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          bar.classList.remove("is-dragging");
          if (!reduce) bar.classList.add("is-snapping");
          m.paint(v, v);
          setTimeout(() => {
            bar.classList.remove("is-snapping");
            m.save(v);
          }, reduce ? 0 : 190);
        };
        const onUp = end(false), onCancel = end(true);
        grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", onUp); grip.addEventListener("pointercancel", onCancel);
        return;
      }
      const grab = e.target.closest("[data-move-stay]") ? null : e.target.closest("[data-drag-bar]");
      const h = grab && grab.querySelector("[data-drag]");
      if (!h || e.button || sorting) return;
      e.preventDefault();
      startSort(h, e);
    };
    /* 여행지 순서 끌기 (Animated Sortable List)
       - 잡은 줄은 포인터를 바로 따라감(transition 없음), 다른 줄은 transform 으로 자리를 비켜 줌 (포인터가 그 줄의 중앙을 지날 때)
       - 끄는 동안 순서 번호 · 방문 기간을 미리 보여 주기만 하고 저장하지 않음. 놓으면 제자리로 정착한 뒤 한 번 저장
       - Esc · 취소(pointercancel)면 원래 자리로 */
    function startSort(h, e) {
      const li = h.closest(".pl-stop"), ol = li.parentElement;
      const rows = [...ol.querySelectorAll(":scope > .pl-stop")];
      const from = rows.indexOf(li);
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const top0 = ol.getBoundingClientRect().top;
      const box = rows.map((x) => { const r = x.getBoundingClientRect(); return { top: r.top - top0, h: r.height, mid: r.top - top0 + r.height / 2 }; }); // 목록 안의 원래 자리 (스크롤과 무관)
      const texts = rows.map((x) => ({ no: x.querySelector("[data-no]"), term: x.querySelector("[data-term]"), when: null })).map((t) => ({ ...t, no0: t.no.textContent, term0: t.term.innerHTML, when0: t.when ? t.when.textContent : "" }));
      const stays0 = geoInfo().stays || [], start0 = geoInfo().start;
      const y0 = e.clientY - top0;
      let order = rows.map((_, n) => n), at = from, lastY = e.clientY, raf = 0, done = false;

      h.setPointerCapture(e.pointerId);
      ol.classList.add("is-sorting");
      li.classList.add("is-lifted");
      document.documentElement.classList.add("pl-grabbing");

      // order 대로 쌓았을 때 각 줄의 위치 (줄 높이가 서로 달라도 겹치지 않게)
      const gap = box.length > 1 ? box[1].top - box[0].top - box[0].h : 0;
      const slots = () => { const out = []; let y = box[0].top; order.forEach((n) => { out[n] = y; y += box[n].h + gap; }); return out; };
      // 놓일 자리 표시
      const slot = document.createElement("li");
      slot.className = "pl-slot";
      slot.setAttribute("role", "presentation");
      slot.style.height = `${box[from].h}px`;
      slot.style.top = `${box[from].top}px`;
      ol.insertBefore(slot, ol.firstChild);
      function preview() {
        const t = slots();
        slot.style.top = `${t[from]}px`;
        rows.forEach((x, n) => { if (n !== from) x.style.transform = `translateY(${t[n] - box[n].top}px)`; });
        const ids = order.map((n) => rows[n].dataset.stay);
        const sim = new Map(relayout(stays0.map((s) => ({ ...s, order: ids.indexOf(s.id) >= 0 ? ids.indexOf(s.id) + 1 : 999 })), start0).map((s) => [s.id, s]));
        order.forEach((n, i) => {
          texts[n].no.textContent = String(i + 1).padStart(2, "0");
          const s = sim.get(rows[n].dataset.stay);
          if (!s || !s.start) return;
          texts[n].term.innerHTML = termHtml(s);
          if (texts[n].when) texts[n].when.textContent = `${md(s.start)}${s.end && s.end !== s.start ? ` ~ ${md(s.end)}` : ""}${s.fixed ? " · 확정" : ""}`;
        });
      }
      function follow() {
        const y = lastY - ol.getBoundingClientRect().top; // 목록 안에서의 포인터 위치 (자동 스크롤해도 그대로 따라감)
        li.style.transform = `translateY(${y - y0}px)`;
        let to = from; // 포인터가 중앙을 지난 줄만큼 뒤로 · 앞으로
        while (to < rows.length - 1 && y > box[to + 1].mid) to++;
        if (to === from) while (to > 0 && y < box[to - 1].mid) to--;
        if (to === at) return;
        at = to;
        order = rows.map((_, n) => n).filter((n) => n !== from);
        order.splice(at, 0, from);
        preview();
      }
      // 화면 위(고정 메뉴 아래) · 아래 가장자리에서 자동 스크롤
      const nav = root.querySelector(".hm-nav");
      function autoscroll() {
        raf = requestAnimationFrame(autoscroll);
        const topEdge = Math.max(nav && getComputedStyle(nav).position === "sticky" ? nav.getBoundingClientRect().bottom : 60, JJ.tripNav.edge()) + 30;
        const dy = lastY < topEdge ? -10 : lastY > window.innerHeight - 70 ? 10 : 0;
        if (!dy) return;
        const before = window.scrollY;
        window.scrollBy({ top: dy, behavior: "instant" });
        if (window.scrollY !== before) follow();
      }
      const move = (ev) => { if (ev.pointerId !== e.pointerId) return; lastY = ev.clientY; follow(); };
      const up = (ev) => { if (ev.pointerId !== e.pointerId) return; lastY = ev.clientY; follow(); finish(false); };
      const cancel = (ev) => { if (ev.pointerId === e.pointerId) finish(true); };
      function unbind() {
        cancelAnimationFrame(raf);
        h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", cancel);
        document.documentElement.classList.remove("pl-grabbing");
        try { h.releasePointerCapture(e.pointerId); } catch (ex) {}
      }
      function finish(canceled) {
        if (done) return;
        done = true;
        unbind();
        if (canceled) {
          at = from; order = rows.map((_, n) => n);
          preview();
          texts.forEach((t) => { t.no.textContent = t.no0; t.term.innerHTML = t.term0; if (t.when) t.when.textContent = t.when0; });
        }
        // 새 자리로 부드럽게 정착 (그림자 · 배경도 함께 원래대로)
        li.classList.add("is-settling");
        li.classList.remove("is-lifted");
        li.style.transform = `translateY(${slots()[from] - box[from].top}px)`;
        sorting.timer = setTimeout(() => {
          const stale = sorting.stale, moved = at !== from;
          slot.remove();
          ol.classList.remove("is-sorting");
          li.classList.remove("is-settling");
          rows.forEach((x) => { x.style.transform = ""; });
          if (moved) order.forEach((n) => ol.appendChild(rows[n]));
          sorting = null;
          if (moved) {
            reorder(order.map((n) => rows[n].dataset.stay)); // 저장 → 날짜 · 체류 막대 · 개요 · 일정에 반영
            JJ.toast("방문 순서를 바꿨어요. 확정되지 않은 날짜는 다시 계산돼요.");
            const g = root.querySelector(`[data-drag="${CSS.escape(li.dataset.stay)}"]`);
            if (g) g.focus({ preventScroll: true });
          } else if (stale) onData();
        }, reduce ? 0 : SORT_MS + 10);
      }
      sorting = { finish, stale: false, timer: 0, abort: () => { done = true; unbind(); slot.remove(); clearTimeout(sorting && sorting.timer); sorting = null; } };
      h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", cancel);
      raf = requestAnimationFrame(autoscroll);
    }
    // 키보드: 경계는 ← →, 순서 핸들은 ↑ ↓
    const onKey = (e) => {
      if (e.key === "Enter" && !e.isComposing && e.target.matches("[data-spot-q]")) { e.preventDefault(); return findSpots(); }
      if (e.key === "Escape" && cancelEventSort) { e.preventDefault(); cancelEventSort(); return; }
      if (sorting && e.key === "Escape") { e.preventDefault(); sorting.finish(true); return; }
      if (cal && e.key === "Escape") { cal = null; JJ.router.render(); const t = root.querySelector("[data-cal-toggle]"); if (t) t.focus(); return; }
      const grip = e.target.closest("[data-grip]");
      if (grip && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        const m = gripModel(grip);
        if (m) { m.save(m.shift(e.key === "ArrowRight" ? 1 : -1)); requestAnimationFrame(() => { const g = root.querySelector(`[data-grip="${CSS.escape(grip.dataset.grip)}"]`); if (g) g.focus(); }); }
        return;
      }
      const h = e.target.closest("[data-drag]");
      if (h && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const ids = [...root.querySelectorAll(".pl-stop")].map((x) => x.dataset.stay);
        const i0 = ids.indexOf(h.dataset.drag), i1 = i0 + (e.key === "ArrowUp" ? -1 : 1);
        if (i1 < 0 || i1 >= ids.length) return;
        [ids[i0], ids[i1]] = [ids[i1], ids[i0]];
        reorder(ids);
        requestAnimationFrame(() => { const b = root.querySelector(`[data-drag="${CSS.escape(h.dataset.drag)}"]`); if (b) b.focus(); });
      }
    };
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("keydown", onKey);
    root.addEventListener("focusout", onSleepOut);
    root.addEventListener("input", onInput);
    root.addEventListener("change", onGeoChange);
    // 대표 이미지가 없는 도시는 한 번씩 자동 조회 (결과는 도시 데이터에 저장되어 다시 부르지 않음)
    visitedCities().filter((c) => !c.image && !c.imageTried && (c.qid || c.country)).slice(0, 3).forEach((c) => autoImage(c.id));
    JJ.cloud.hydrate(root);
    form.addEventListener("submit", onSubmit);
    const mq = secOf(params) === "schedule" && window.matchMedia ? window.matchMedia("(min-width: 881px)") : null;
    const onWidth = () => { if (form.hidden && !detail?.open) JJ.router.render(); };
    if (mq) mq.addEventListener("change", onWidth);
    const albumMq = secOf(params) === "places" ? ["(min-width: 1180px)", "(min-width: 881px)"].map((m) => window.matchMedia(m)) : [];
    const onAlbum = () => { if (!sorting && form.hidden) JJ.router.render(); };
    albumMq.forEach((m) => m.addEventListener("change", onAlbum));
    const statsCleanup = JJ.schedStats ? JJ.schedStats.mount(root) : null;
    const foodCleanup = isFood && JJ.food ? JJ.food.mount(root, foodCtx(params)) : null;
    const packCleanup = isPack ? JJ.hmPack.mount(root, packCtx(params)) : null;
    document.addEventListener("jj:travel", onData);
    if (secOf(params) === "places") loadSpots(); // 고른 도시의 자료를 읽음 (이미 읽었으면 그대로)
    document.addEventListener("jj:travel-sync", onSync);
    return () => {
      if (sorting) sorting.abort();
      if (budUnmount) budUnmount();
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      root.removeEventListener("input", onInput);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("focusout", onSleepOut);
      root.removeEventListener("change", onGeoChange);
      cancelEventSort?.();
      hideTip();
      document.removeEventListener("pointerover", onTip);
      document.removeEventListener("pointerdown", hideTip);
      document.documentElement.removeEventListener("pointerleave", hideTip);
      window.removeEventListener("scroll", hideTip);
      root.removeEventListener("compositionstart", onIme);
      root.removeEventListener("compositionend", onIme);
      document.removeEventListener("jj:travel", onData);
      document.removeEventListener("jj:travel-sync", onSync);
      if (mq) mq.removeEventListener("change", onWidth);
      albumMq.forEach((m) => m.removeEventListener("change", onAlbum));
      if (statsCleanup) statsCleanup();
      if (foodCleanup) foodCleanup();
      if (packCleanup) packCleanup();
    };
  }

  return { render, mount, kindOf, syncText: (state) => SYNC[state || T().syncState()] || "" };
})();
