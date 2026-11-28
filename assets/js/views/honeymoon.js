/**
 * 여행 계획 › 신혼여행 — 개요 · 일정 · 장소 · 교통 · 예약 · 경비 · 준비 · 노트
 * 주소: #trips---sec-schedule---day-2027-05-16 처럼 (sec: 기능 탭, sub: 준비의 하위 탭, day: 일정의 날짜)
 * 데이터는 JJ.travel (travel.js), 최초 자료는 시트에서 옮긴 travel-seed.js
 * 1단계: 개요 · 일정 · 교통 · 경비 · 준비(출국 준비 · 준비물 · 장바구니). 장소 · 예약 · 노트는 2단계.
 */
JJ.honeymoon = (function () {
  const TRIP = "honeymoon";
  const T = () => JJ.travel;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const SECS = [["overview", "개요"], ["schedule", "일정"], ["places", "장소"], ["transport", "교통"], ["bookings", "예약"], ["budget", "경비"], ["prep", "준비"], ["notes", "노트"]];
  const SUBS = [["tasks", "출국 준비"], ["packing", "준비물"], ["cart", "장바구니"]];
  const OWNERS = [["", "미정"], ["groom", "신랑"], ["bride", "신부"], ["both", "공동"]];
  const ownerLabel = (v) => (OWNERS.find(([k]) => k === v) || ["", ""])[1];
  const BUDGET_CATS = ["항공권", "교통", "숙소", "관광 및 티켓", "식비", "쇼핑", "준비물", "예비비", "기타"];
  const PAY = [["unknown", "미확인"], ["planned", "결제 예정"], ["paid", "결제 완료"]];
  const KINDS = [["flight", "항공"], ["train", "기차"], ["pass", "교통권"], ["local", "현지 교통"], ["route", "이동 방법"]];
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  // 일정 유형 (아이콘 없이 글자 + 은은한 배경)
  const TYPES = [["sight", "관광"], ["meal", "식사"], ["cafe", "카페"], ["transit", "교통"], ["stay", "숙소"], ["shop", "쇼핑"], ["rest", "휴식"], ["etc", "기타"]];
  const typeLabel = (k) => (TYPES.find(([t]) => t === k) || ["", ""])[1];
  const MOVES = ["도보", "지하철 · 버스", "기차", "택시 · 우버", "항공", "기타"];
  const PLACE_CATS = ["관광지", "맛집", "카페", "쇼핑", "기타"];
  const PLACE_STATUS = [["review", "검토 중"], ["confirmed", "방문 확정"], ["hold", "방문 보류"], ["visited", "방문 완료"]];

  /* ---------- 작은 도우미 ---------- */
  const dnum = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  const md = (iso) => { if (!iso) return ""; const [, m, d] = iso.split("-").map(Number); return `${m}. ${d}.`; };
  const wday = (iso) => WD[new Date(dnum(iso) * 86400000).getUTCDay()];
  const won = (n) => (n == null || n === "" || !isFinite(n) ? "—" : `${Math.round(n).toLocaleString("ko-KR")}원`);
  const today = () => JJ.anniv.todayISO();
  const link = (sec, extra) => `#/trips?sec=${sec}${extra || ""}`;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const bar = (p) => `<span class="hm-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></span>`;
  const info = () => (T().trip(TRIP) || {}).info || {};
  const list = (coll) => T().items(TRIP, coll);
  const multiline = (s) => (s ? `<p class="hm-pre">${esc(s)}</p>` : "");
  const actions = (coll, id, opt) => `<span class="hm-acts">${opt && opt.move ? `<button class="hm-act" type="button" data-move="-1" data-coll="${coll}" data-id="${esc(id)}" aria-label="위로">위</button><button class="hm-act" type="button" data-move="1" data-coll="${coll}" data-id="${esc(id)}" aria-label="아래로">아래</button>` : ""}<button class="hm-act" type="button" data-edit="${coll}" data-id="${esc(id)}">수정</button><button class="hm-act hm-act--del" type="button" data-del="${coll}" data-id="${esc(id)}">삭제</button></span>`;

  /* ---------- 경비 계산 (원본은 budget 하나) ---------- */
  function money() {
    const b = list("budget");
    const expected = b.reduce((s, x) => s + (Number(x.estimate) || 0), 0);
    const paid = b.filter((x) => x.status === "paid").reduce((s, x) => s + (Number(x.actual != null ? x.actual : x.estimate) || 0), 0);
    const unpaid = b.filter((x) => x.status !== "paid").reduce((s, x) => s + (Number(x.estimate) || 0), 0);
    const limit = Number(info().budgetLimit) || 0;
    return { expected, paid, unpaid, limit, left: limit ? limit - expected : null, used: limit ? pct(paid, limit) : null };
  }
  function prep() {
    const t = list("tasks"), p = list("packing"), c = list("cart");
    return {
      tasks: [t.filter((x) => x.done).length, t.length],
      packing: [p.filter((x) => x.packed).length, p.length],
      cart: [c.filter((x) => x.bought).length, c.length],
    };
  }

  /* ---------- 입력 양식 (항목 종류별 필드 목록으로 한 번에) ---------- */
  function fieldsFor(coll) {
    const sel = (k, label, opts) => ({ k, label, type: "select", opts });
    const txt = (k, label, req) => ({ k, label, type: "text", req });
    switch (coll) {
      // 일정: 일정명 · 날짜만 필수, 나머지는 선택 (기존 자료에 없는 값은 비워 둠)
      case "schedule": return [
        { k: "date", label: "날짜", type: "date", req: true }, txt("title", "일정명", true),
        sel("type", "일정 유형", [["", "선택 안 함"], ...TYPES]),
        sel("fixed", "고정 · 유동", [["", "유동 일정"], ["1", "고정 일정"]]),
        { k: "tbd", label: "시간 미정", type: "check" },
        { k: "start", label: "시작 시간", type: "time" }, { k: "end", label: "종료 시간", type: "time" },
        { k: "endNextDay", label: "다음 날 종료", type: "check" },
        { k: "stayMin", label: "예상 체류 시간(분)", type: "number" },
        sel("placeId", "장소 메뉴에서 선택", [["", "직접 입력"], ...list("places").map((x) => [x.id, `${x.city ? x.city + " · " : ""}${x.name || x.title || ""}`])]),
        txt("place", "장소 (직접 입력)"),
        sel("bookingId", "관련 예약", [["", "없음"], ...list("bookings").map((x) => [x.id, x.title || x.name || x.id])]),
        sel("transportId", "관련 교통편", [["", "없음"], ...list("transport").filter((x) => x.kind === "flight" || x.kind === "train").map((x) => [x.id, `${md(x.date)} ${x.title} ${x.from} → ${x.to}`])]),
        { k: "cost", label: "예상 비용(원)", type: "number" },
        sel("budgetId", "관련 경비 (금액은 경비에서 집계)", [["", "연결 안 함"], ...list("budget").map((x) => [x.id, `${x.category} · ${x.title}`])]),
        sel("priority", "방문 우선순위", [["", "없음"], ["high", "높음"], ["mid", "보통"], ["low", "낮음"]]),
        { k: "link", label: "참고 링크", type: "url" },
        { k: "memo", label: "상세 메모", type: "textarea" }];
      case "days": return [{ k: "memo", label: "당일 여행 메모", type: "textarea" }];
      case "places": return [
        txt("name", "장소명", true),
        sel("city", "도시", [["", "선택 안 함"], ...(info().cities || []).map((c) => [c.name, c.name])]),
        sel("category", "분류", PLACE_CATS.map((c) => [c, c])),
        sel("status", "방문 상태", PLACE_STATUS),
        sel("priority", "방문 우선순위", [["", "없음"], ["high", "높음"], ["mid", "보통"], ["low", "낮음"]]),
        txt("address", "주소"), { k: "link", label: "지도 · 참고 링크", type: "url" },
        txt("hours", "운영시간"), txt("closed", "휴무일"), txt("fee", "입장료"),
        { k: "reason", label: "추천 이유", type: "textarea" }, { k: "memo", label: "상세 메모 · 상대방 의견", type: "textarea" }];
      case "city": return [txt("name", "도시", true), { k: "start", label: "도착일", type: "date", req: true }, { k: "end", label: "출발일", type: "date", req: true }];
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
        sel("currency", "외화", [["KRW", "원화만"], ["EUR", "유로(EUR)"], ["USD", "달러(USD)"]]),
        { k: "foreignAmount", label: "외화 금액", type: "number", step: "0.01" }, { k: "fxRate", label: "적용 환율", type: "number", step: "0.01" },
        sel("payer", "결제자", OWNERS), sel("status", "결제 상태", PAY), { k: "paidAt", label: "결제일", type: "date" },
        { k: "detail", label: "세부 내용", type: "textarea" }, txt("note", "비고")];
      case "tasks": return [txt("title", "할 일", true), sel("owner", "담당", OWNERS), { k: "due", label: "마감일", type: "date" }, { k: "done", label: "완료", type: "check" }, { k: "memo", label: "메모", type: "textarea" }];
      case "packing": return [sel("category", "분류", (info().packCategories || ["기타"]).map((c) => [c, c])), txt("name", "준비물", true), txt("qty", "수량"), sel("owner", "담당", OWNERS), { k: "packed", label: "준비 완료", type: "check" }, txt("memo", "메모")];
      case "cart": return [txt("name", "상품명", true), { k: "estimate", label: "예상 가격(원)", type: "number" }, { k: "actual", label: "실제 구매 가격(원)", type: "number" }, { k: "link", label: "상품 · 구매 링크", type: "url" }, sel("owner", "구매 담당", OWNERS), { k: "bought", label: "구매 완료", type: "check" }, { k: "memo", label: "메모", type: "textarea" }, { k: "detail", label: "상세 상품 정보", type: "textarea" }];
      default: return [];
    }
  }
  const TITLES = { schedule: "일정", days: "당일 메모", move: "이동 정보", places: "장소", city: "도시 · 체류 기간", transport: "교통", budget: "경비 항목", tasks: "할 일", packing: "준비물", cart: "장바구니 상품" };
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
    if (coll === "schedule") {
      out.fixed = out.fixed === "1" || out.fixed === true;
      if (out.tbd) { out.start = ""; out.end = ""; }
      // 시작 · 종료 · 체류 시간이 서로 맞도록: 둘이 있으면 나머지를 계산 (종료 시간이 기준)
      const s = tmin(out.start), e0 = tmin(out.end);
      const stay = out.stayMin != null && out.stayMin !== "" ? Number(out.stayMin) : null;
      if (stay != null && stay < 0) throw Object.assign(new Error("체류 시간을 확인해 주세요."), { field: "stayMin" });
      if (s != null && e0 != null) {
        const e = e0 + (out.endNextDay ? 1440 : 0);
        if (e < s) throw Object.assign(new Error("종료 시간이 시작 시간보다 빨라요. 다음 날 끝나면 「다음 날 종료」를 켜 주세요."), { field: "end" });
        out.stayMin = e - s;
      } else if (s != null && stay != null) {
        out.end = hhmm(s + stay);
        out.endNextDay = s + stay >= 1440;
      } else if (e0 != null && stay != null) {
        out.start = hhmm(e0 - stay);
      }
    }
    return out;
  }

  /* ---------- 화면: 개요 ---------- */
  function overview() {
    const i = info();
    const t = today();
    const nights = i.start && i.end ? dnum(i.end) - dnum(i.start) : 0;
    const until = i.start ? dnum(i.start) - dnum(t) : null;
    const dday = until == null ? "" : until > 0 ? `D-${until}` : dnum(t) <= dnum(i.end) ? `여행 ${1 - until}일째` : "다녀온 여행";
    const m = money();
    const p = prep();
    const upTasks = list("tasks").filter((x) => !x.done && x.due && x.due >= t).sort((a, b) => (a.due < b.due ? -1 : 1)).slice(0, 4);
    const tickets = list("transport").filter((x) => (x.kind === "flight" || x.kind === "train") && x.date >= t).sort((a, b) => (a.date + a.depTime < b.date + b.depTime ? -1 : 1)).slice(0, 3);
    return `
      <section class="hm-ov">
        <div class="hm-ov__head">
          <p class="hm-ov__period">${i.start ? `${i.start.slice(0, 4)}. ${md(i.start)} – ${md(i.end)}` : "기간 미정"} <span>${nights}박 ${nights + 1}일</span></p>
          <p class="hm-ov__dday">${esc(dday)}</p>
          <button class="hm-act" type="button" data-edit-info>여행 정보 수정</button>
        </div>
        ${sheetBlock()}
        <ol class="hm-route" aria-label="여행 경로">${(i.route || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ol>
        <ul class="hm-cities" role="list">${(i.cities || []).map((c) => `
          <li class="hm-city">
            <span class="hm-city__photo" aria-hidden="true"></span>
            <strong>${esc(c.name)}</strong>
            <span>${md(c.start)} – ${md(c.end)} · ${c.start && c.end ? dnum(c.end) - dnum(c.start) : c.nights || 0}박</span>
          </li>`).join("")}</ul>
        <div class="hm-ov__grid">
          <a class="hm-stat" href="${link("budget")}"><span>예상 경비</span><strong>${won(m.expected)}</strong><em>결제 완료 ${won(m.paid)} · 미결제 ${won(m.unpaid)}</em></a>
          <a class="hm-stat" href="${link("prep")}"><span>여행 준비</span><strong>${pct(p.tasks[0] + p.packing[0] + p.cart[0], p.tasks[1] + p.packing[1] + p.cart[1])}%</strong>
            <em>출국 준비 ${p.tasks[0]}/${p.tasks[1]} · 준비물 ${p.packing[0]}/${p.packing[1]} · 장바구니 ${p.cart[0]}/${p.cart[1]}</em>
            ${bar(pct(p.tasks[0] + p.packing[0] + p.cart[0], p.tasks[1] + p.packing[1] + p.cart[1]))}</a>
        </div>
        <div class="hm-ov__lists">
          <div><h3 class="hm-h">다가오는 교통편</h3>${tickets.length ? `<ul class="hm-mini" role="list">${tickets.map((x) => `<li><span>${md(x.date)} ${esc(x.depTime || "")}</span>${esc(x.title)} · ${esc(x.from)} → ${esc(x.to)}</li>`).join("")}</ul>` : `<p class="hm-empty">없음</p>`}</div>
          <div><h3 class="hm-h">다가오는 할 일</h3>${upTasks.length ? `<ul class="hm-mini" role="list">${upTasks.map((x) => `<li><span>${md(x.due)}</span>${esc(x.title)}${x.owner ? ` · ${ownerLabel(x.owner)}` : ""}</li>`).join("")}</ul>` : `<p class="hm-empty">마감일이 있는 할 일이 없어요</p>`}</div>
        </div>
      </section>`;
  }
  function infoForm() {
    const i = info();
    const cities = (i.cities || []).concat([{ id: "", name: "", start: "", end: "" }]);
    return `<div class="hm-form__head"><strong>여행 정보 수정</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid">
        <div class="field"><label class="field__label" for="hmi-start">시작일</label><input class="input" id="hmi-start" name="start" type="date" value="${esc(i.start)}"></div>
        <div class="field"><label class="field__label" for="hmi-end">종료일</label><input class="input" id="hmi-end" name="end" type="date" value="${esc(i.end)}"></div>
        <div class="field"><label class="field__label" for="hmi-dest">여행지</label><input class="input" id="hmi-dest" name="destination" value="${esc(i.destination)}"></div>
        <div class="field"><label class="field__label" for="hmi-limit">전체 여행 예산(원)</label><input class="input" id="hmi-limit" name="budgetLimit" type="number" value="${esc(i.budgetLimit)}"></div>
        <div class="field hm-form__wide"><label class="field__label" for="hmi-route">경로 (→ 로 구분)</label><input class="input" id="hmi-route" name="route" value="${esc((i.route || []).join(" → "))}"></div>
      </div>
      <p class="hm-h">도시별 체류 (이름을 비우면 삭제)</p>
      ${cities.map((c, n) => `<div class="hm-form__grid hm-form__city" data-city="${esc(c.id)}">
        <div class="field"><label class="field__label" for="hmc-n${n}">도시</label><input class="input" id="hmc-n${n}" name="cname" value="${esc(c.name)}"></div>
        <div class="field"><label class="field__label" for="hmc-s${n}">도착</label><input class="input" id="hmc-s${n}" name="cstart" type="date" value="${esc(c.start)}"></div>
        <div class="field"><label class="field__label" for="hmc-e${n}">출발</label><input class="input" id="hmc-e${n}" name="cend" type="date" value="${esc(c.end)}"></div>
      </div>`).join("")}
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot"><button class="btn btn--primary btn--sm" type="submit">저장</button></div>`;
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
    const cities = (info().cities || []).filter((c) => c.start && c.end);
    const first = cities.length ? cities.map((c) => c.start).sort()[0] : "";
    const groups = [];
    days.forEach((d) => {
      const c = cities.find((x) => d.date >= x.start && d.date < x.end);
      const key = c ? `c-${c.id}` : !cities.length ? "trip" : d.date < first ? "out" : "back";
      const label = c ? c.name : key === "trip" ? "여행 일정" : key === "out" ? "출국 여정" : "귀국 여정";
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.days.push(d);
      else groups.push({ key, label, days: [d], tone: c ? cities.indexOf(c) % 4 : "trip" });
      d.cityLabel = label;
    });
    return groups;
  }
  function pickDay(days, q) {
    const t = today();
    if (days.some((d) => d.date === q.day)) return q.day;
    if (days.length && t >= days[0].date && t <= days[days.length - 1].date) return t; // 여행 중이면 오늘
    try { const last = localStorage.getItem(LAST_DAY); if (days.some((d) => d.date === last)) return last; } catch (e) {}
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
  function dayWarnings(items) {
    const w = [];
    items.forEach((x, i) => {
      if (span(x).bad) w.push(`「${x.title}」 종료 시간이 시작보다 빨라요`);
      if (i) gapInfo(items[i - 1], x).warn.forEach((m) => w.push(`「${items[i - 1].title}」 → 「${x.title}」 ${m}`));
    });
    return w;
  }

  function dateStrip(days, cur) {
    const groups = cityGroups(days);
    return `<div class="hm-cities-strip" role="tablist" aria-label="날짜">${groups.map((g) => `
      <div class="hm-cg hm-cg--${g.tone}" style="--n:${g.days.length}">
        <p class="hm-cg__name">${esc(g.label)} <span>${md(g.days[0].date)}${g.days.length > 1 ? `–${md(g.days[g.days.length - 1].date)}` : ""}</span></p>
        <div class="hm-cg__days">${g.days.map((d) => `<a class="hm-day${d.date === cur ? " is-active" : ""}" href="${link("schedule", `&day=${d.date}`)}" role="tab" aria-selected="${d.date === cur}" aria-label="${md(d.date)} ${wday(d.date)}요일 ${esc(g.label)}"><b>${Number(d.date.slice(8))}</b><span>${wday(d.date)}</span></a>`).join("")}</div>
      </div>`).join("")}</div>`;
  }

  function itemHtml(x, idx, items, days) {
    const tr = x.transportId && T().get(TRIP, "transport", x.transportId);
    const sp = span(x);
    const type = x.type || (tr ? "transit" : "");
    const book = x.bookingId && T().get(TRIP, "bookings", x.bookingId);
    const place = (x.placeId && T().get(TRIP, "places", x.placeId)) || null;
    const time = sp.s != null ? `<b>${hhmm(sp.s)}</b>${sp.e != null ? `<span>${hhmm(sp.e)}${sp.e >= 1440 ? " +1" : ""}</span>` : ""}` : `<span>시간 미정</span>`;
    const meta = [
      x.fixed ? "고정" : "",
      x.stayMin ? `체류 ${dur(Number(x.stayMin))}` : x.duration ? `약 ${x.duration}` : "",
      book ? `예약 ${(book.status && { planned: "예정", waiting: "대기", done: "완료", canceled: "취소" }[book.status]) || "미확인"}` : "",
      x.priority ? `우선 ${({ high: "높음", mid: "보통", low: "낮음" })[x.priority]}` : "",
    ].filter(Boolean).join(" · ");
    const moveSel = editMode ? `<label class="hm-movesel"><span class="visually-hidden">다른 날짜로 이동</span><select data-move-date="${esc(x.id)}">${days.map((d) => `<option value="${d.date}"${d.date === x.date ? " selected" : ""}>${md(d.date)} ${esc(d.cityLabel || "")}</option>`).join("")}</select></label>` : "";
    return `<li class="hm-ev${x.fixed ? " is-fixed" : ""}${editMode ? " is-editing" : ""}" data-ev="${esc(x.id)}"${editMode ? ' draggable="true"' : ""}>
      <div class="hm-ev__time">${time}</div>
      <div class="hm-ev__body">
        <p class="hm-ev__title">${type ? `<span class="hm-type hm-type--${esc(type)}">${typeLabel(type)}</span>` : ""}${esc(x.title)}</p>
        ${tr ? `<p class="hm-ev__route"><span>${esc(tr.from)}</span><i>${esc(tr.depTime || "")} → ${esc(tr.arrTime || "")}${tr.duration ? ` · ${esc(tr.duration)}` : ""}</i><span>${esc(tr.to)}</span></p>` : ""}
        ${place || x.place ? `<p class="hm-meta">${esc(place ? place.name || place.title : x.place)}</p>` : ""}
        ${meta ? `<p class="hm-meta">${esc(meta)}</p>` : ""}
        ${x.memo ? (x.memo.length > 60 ? `<details class="hm-more"><summary>${esc(x.memo.slice(0, 40))}…</summary>${multiline(x.memo)}</details>` : multiline(x.memo)) : ""}
        ${x.link ? `<a class="hm-link" href="${esc(x.link)}" target="_blank" rel="noopener">참고 링크</a>` : ""}
        ${editMode ? `<div class="hm-ev__tools">
          <span class="hm-drag" aria-hidden="true">끌어서 순서 변경</span>
          <button class="hm-act" type="button" data-move="-1" data-coll="schedule" data-id="${esc(x.id)}"${idx ? "" : " disabled"}>위</button>
          <button class="hm-act" type="button" data-move="1" data-coll="schedule" data-id="${esc(x.id)}"${idx < items.length - 1 ? "" : " disabled"}>아래</button>
          ${moveSel}
          <button class="hm-act" type="button" data-dup="${esc(x.id)}">복제</button>
          <button class="hm-act" type="button" data-edit="schedule" data-id="${esc(x.id)}">수정</button>
          <button class="hm-act hm-act--del" type="button" data-del="schedule" data-id="${esc(x.id)}">삭제</button>
        </div>` : ""}
      </div>
    </li>`;
  }
  function gapHtml(prev, next) {
    const g = gapInfo(prev, next);
    const mv = g.mv;
    const bits = [mv.mode, g.mins != null ? `이동 ${dur(g.mins)}` : "", mv.route].filter(Boolean);
    const timeBit = g.gap == null ? "" : g.gap < 0 ? "" : g.free != null ? (g.free < 0 ? "" : `여유 ${dur(g.free)}`) : `간격 ${dur(g.gap)}${bits.length ? "" : " · 이동시간 미입력"}`;
    if (!bits.length && !timeBit && !g.warn.length && !editMode) return "";
    return `<li class="hm-gap${g.warn.length ? " is-warn" : ""}">
      <span class="hm-gap__line" aria-hidden="true"></span>
      <div>
        ${bits.length || timeBit ? `<p>${esc([...bits, timeBit].filter(Boolean).join(" · "))}</p>` : ""}
        ${g.warn.map((w) => `<p class="hm-warn">${esc(w)}</p>`).join("")}
        ${mv.detail ? `<details class="hm-more"><summary>이동 방법</summary>${multiline(mv.detail)}</details>` : ""}
        ${mv.link ? `<a class="hm-link" href="${esc(mv.link)}" target="_blank" rel="noopener">경로 링크</a>` : ""}
        ${editMode ? `<button class="hm-act" type="button" data-edit-move="${esc(next.id)}">이동 정보 ${bits.length ? "수정" : "추가"}</button>` : ""}
      </div>
    </li>`;
  }
  function dayAside(day, items) {
    const w = dayWarnings(items);
    const booked = items.filter((x) => x.bookingId || x.transportId || x.fixed);
    const needCheck = items.filter((x) => {
      const b = x.bookingId && T().get(TRIP, "bookings", x.bookingId);
      return (b && (!b.status || b.status === "planned" || b.status === "waiting")) || (x.fixed && span(x).s == null);
    });
    const cost = items.reduce((s, x) => s + (Number(x.cost) || 0), 0);
    const places = [...new Set(items.map((x) => { const p = x.placeId && T().get(TRIP, "places", x.placeId); return p ? p.name || p.title : x.place; }).filter(Boolean))];
    const mapUrl = places.length >= 2 ? `https://www.google.com/maps/dir/${places.map((p) => encodeURIComponent(p)).join("/")}` : "";
    const block = (title, html) => `<div class="hm-side__b"><h3 class="hm-h">${title}</h3>${html}</div>`;
    return `
      <p class="hm-side__count">일정 ${items.length}개${cost ? ` · 예상 비용 ${won(cost)}` : ""}</p>
      ${w.length ? block("확인 필요", w.map((m) => `<p class="hm-warn">${esc(m)}</p>`).join("")) : ""}
      ${booked.length ? block("예약 · 고정 일정", `<ul class="hm-mini" role="list">${booked.map((x) => { const sp = span(x); return `<li><span>${sp.s != null ? hhmm(sp.s) : "미정"}</span>${esc(x.title)}</li>`; }).join("")}</ul>`) : ""}
      ${needCheck.length ? block("예약 확인", `<ul class="hm-mini" role="list">${needCheck.map((x) => `<li>${esc(x.title)}</li>`).join("")}</ul>`) : ""}
      ${places.length ? block("방문 장소", `<p class="hm-pre">${esc(places.join(" → "))}</p>${mapUrl ? `<a class="hm-link" href="${esc(mapUrl)}" target="_blank" rel="noopener">구글 지도에서 경로 보기</a>` : ""}`) : ""}
      ${block("당일 메모", `${day.memo ? multiline(day.memo) : ""}<button class="hm-act" type="button" data-edit-day="${esc(day.date)}">${day.memo ? "메모 수정" : "메모 추가"}</button>${day.source ? `<details class="hm-more"><summary>시트 원문</summary>${multiline(day.source)}</details>` : ""}`)}`;
  }

  // 그날 일정의 순서를 1, 2, 3… 으로 다시 매김 (ids 를 주면 그 순서대로). 바뀐 것만 저장, 시간은 건드리지 않음
  function renumber(date, ids) {
    const xs = list("schedule").filter((x) => x.date === date);
    const ordered = ids ? ids.map((id) => xs.find((x) => x.id === id)).filter(Boolean) : xs;
    ordered.forEach((x, i) => { if (x.order !== i + 1) T().put(TRIP, "schedule", { ...x, order: i + 1 }); });
  }

  function schedule(params) {
    const q = params.query || {};
    const view = q.view === "all" ? "all" : "day";
    const days = tripDays();
    if (!days.length) return `<p class="hm-empty">여행 날짜가 없어요. 개요에서 여행 기간을 입력해 주세요.</p>`;
    const cur = pickDay(days, q);
    try { localStorage.setItem(LAST_DAY, cur); } catch (e) {}
    cityGroups(days); // 각 날짜에 도시 이름 붙이기
    const all = list("schedule");
    const bar2 = `<div class="hm-bar-row hm-sched-bar">
      <div class="hm-viewtabs" role="tablist" aria-label="보기"><a class="${view === "day" ? "is-active" : ""}" href="${link("schedule", `&day=${cur}`)}" role="tab" aria-selected="${view === "day"}">일별 일정</a><a class="${view === "all" ? "is-active" : ""}" href="${link("schedule", `&view=all&day=${cur}`)}" role="tab" aria-selected="${view === "all"}">전체 일정</a></div>
      <span class="hm-bar-row__end"><button class="hm-act hm-act--line" type="button" data-edit-toggle aria-pressed="${editMode}">${editMode ? "편집 완료" : "일정 편집"}</button><button class="btn btn--secondary btn--sm" type="button" data-add="schedule" data-date="${cur}">일정 추가</button></span>
    </div>`;

    if (view === "all") {
      return `${bar2}${cityGroups(days).map((g) => `
        <section class="hm-all hm-cg--${g.tone}">
          <h3 class="hm-all__city">${esc(g.label)}</h3>
          ${g.days.map((d) => { const xs = all.filter((x) => x.date === d.date); const w = dayWarnings(xs); return `
            <div class="hm-all__day">
              <a class="hm-all__date" href="${link("schedule", `&day=${d.date}`)}"><b>${md(d.date)} ${wday(d.date)}</b><span>${d.dayN}일째</span></a>
              <div class="hm-all__items">${xs.length ? `<ol role="list">${xs.map((x) => { const sp = span(x); return `<li${x.fixed ? ' class="is-fixed"' : ""}><span>${sp.s != null ? hhmm(sp.s) : ""}</span>${esc(x.title)}${editMode ? `<select data-move-date="${esc(x.id)}" aria-label="${esc(x.title)} 날짜 이동">${days.map((o) => `<option value="${o.date}"${o.date === x.date ? " selected" : ""}>${md(o.date)}</option>`).join("")}</select>` : ""}</li>`; }).join("")}</ol>` : `<p class="hm-empty">일정 없음</p>`}
              ${w.length ? `<p class="hm-warn">확인 필요 ${w.length}건</p>` : ""}</div>
            </div>`; }).join("")}
        </section>`).join("")}`;
    }

    const day = days.find((d) => d.date === cur);
    const items = all.filter((x) => x.date === cur);
    const wide = window.matchMedia && window.matchMedia("(min-width: 900px)").matches;
    return `
      ${dateStrip(days, cur)}
      ${bar2}
      <div class="hm-dayview">
        <div class="hm-dayview__main">
          <p class="hm-dayhead">${md(cur)} ${wday(cur)}요일 <span>${day.dayN}일째 · ${esc(day.cityLabel)}</span></p>
          ${items.length ? `<ol class="hm-flow" role="list" data-flow="${cur}">${items.map((x, i) => (i ? gapHtml(items[i - 1], x) : "") + itemHtml(x, i, items, days)).join("")}</ol>` : `<p class="hm-empty">이 날의 일정이 없어요.</p>`}
        </div>
        <details class="hm-side"${wide ? " open" : ""}><summary>이 날의 여행 정보</summary>${dayAside(day, items)}</details>
      </div>`;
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

  /* ---------- 화면: 경비 ---------- */
  function budget() {
    const b = list("budget");
    const m = money();
    const st = info().sheetTotals;
    const byCat = BUDGET_CATS.map((c) => [c, b.filter((x) => x.category === c)]).filter(([, xs]) => xs.length);
    const cart = list("cart");
    const cartEst = cart.reduce((s, x) => s + (Number(x.estimate) || 0), 0), cartAct = cart.filter((x) => x.bought).reduce((s, x) => s + (Number(x.actual != null ? x.actual : x.estimate) || 0), 0);
    return `
      <dl class="hm-sum">
        <div><dt>전체 예산</dt><dd>${m.limit ? won(m.limit) : `<button class="hm-act" type="button" data-edit-info>입력</button>`}</dd></div>
        <div><dt>예상 경비</dt><dd>${won(m.expected)}</dd></div>
        <div><dt>결제 완료</dt><dd>${won(m.paid)}</dd></div>
        <div><dt>미결제 예정</dt><dd>${won(m.unpaid)}</dd></div>
        <div><dt>남은 예산</dt><dd>${m.left == null ? "—" : won(m.left)}</dd></div>
        <div><dt>예산 사용률</dt><dd>${m.used == null ? "—" : `${m.used}%`}</dd></div>
      </dl>
      ${st ? `<p class="hm-meta">${m.expected === st.total ? `시트 총계 ${won(st.total)}와 일치` : `시트 총계 ${won(st.total)}와 ${won(Math.abs(m.expected - st.total))} 차이`}</p>` : ""}
      <ul class="hm-dist" role="list" aria-label="항목별 경비">${byCat.map(([c, xs]) => { const s = xs.reduce((a, x) => a + (Number(x.estimate) || 0), 0); return `<li><span>${esc(c)}</span>${bar(pct(s, m.expected))}<b>${won(s)}</b></li>`; }).join("")}</ul>
      <div class="hm-bar-row"><span class="hm-meta">장바구니(경비와 별도 집계) 예상 ${won(cartEst)} · 구매 ${won(cartAct)}</span><button class="btn btn--secondary btn--sm" type="button" data-add="budget">항목 추가</button></div>
      ${byCat.map(([c, xs]) => `<h3 class="hm-h">${esc(c)}</h3><ul class="hm-rows" role="list">${xs.map((x) => `
        <li class="hm-row">
          <div>
            <p class="hm-row__title">${esc(x.title)} <span class="hm-chip hm-chip--${esc(x.status || "unknown")}">${esc((PAY.find(([k]) => k === x.status) || PAY[0])[1])}</span></p>
            <p class="hm-meta">예상 ${won(x.estimate)}${x.actual != null ? ` · 실제 ${won(x.actual)}` : ""}${x.foreignAmount != null ? ` · ${esc(x.foreignAmount)} ${esc(x.currency)} × ${esc(x.fxRate)}` : ""}${x.payer ? ` · ${ownerLabel(x.payer)}` : ""}${x.paidAt ? ` · ${md(x.paidAt)} 결제` : ""}</p>
            ${x.detail ? `<details class="hm-more"><summary>세부 내용</summary>${multiline(x.detail)}</details>` : ""}${x.note ? `<p class="hm-meta">비고 · ${esc(x.note)}</p>` : ""}
          </div>${actions("budget", x.id)}
        </li>`).join("")}</ul>`).join("")}`;
  }

  /* ---------- 화면: 준비 ---------- */
  function prepSec(params) {
    const sub = SUBS.some(([k]) => k === (params.query || {}).sub) ? params.query.sub : "tasks";
    const p = prep();
    const tabs = `<div class="hm-subtabs" role="tablist">${SUBS.map(([k, l]) => `<a class="hm-subtab${k === sub ? " is-active" : ""}" href="${link("prep", `&sub=${k}`)}" role="tab" aria-selected="${k === sub}">${l} <span>${p[k][0]}/${p[k][1]}</span></a>`).join("")}</div>`;
    const check = (coll, x, key) => `<label class="hm-checkwrap"><input class="hm-check" type="checkbox" data-toggle="${coll}" data-key="${key}" data-id="${esc(x.id)}"${x[key] ? " checked" : ""} aria-label="${esc(x.title || x.name)} ${key === "bought" ? "구매" : "완료"}"></label>`;
    if (sub === "tasks") {
      const xs = list("tasks");
      return `${tabs}<div class="hm-bar-row">${bar(pct(p.tasks[0], p.tasks[1]))}<button class="btn btn--secondary btn--sm" type="button" data-add="tasks">할 일 추가</button></div>
        ${xs.length ? `<ul class="hm-rows" role="list">${xs.map((x) => `<li class="hm-row hm-row--check${x.done ? " is-done" : ""}">${check("tasks", x, "done")}<div><p class="hm-row__title">${esc(x.title)}</p><p class="hm-meta">${esc([ownerLabel(x.owner), x.due && `${md(x.due)}까지`].filter(Boolean).join(" · "))}</p>${multiline(x.memo)}</div>${actions("tasks", x.id)}</li>`).join("")}</ul>` : `<p class="hm-empty">시트에 출국 준비 항목이 없어 비어 있어요.</p>`}`;
    }
    if (sub === "packing") {
      const cats = info().packCategories || [];
      const xs = list("packing");
      return `${tabs}<div class="hm-bar-row">${bar(pct(p.packing[0], p.packing[1]))}<button class="btn btn--secondary btn--sm" type="button" data-add="packing">준비물 추가</button></div>
        ${cats.map((c) => { const g = xs.filter((x) => x.category === c); return `<h3 class="hm-h">${esc(c)} <span class="hm-meta">${g.filter((x) => x.packed).length}/${g.length}</span></h3>
          <ul class="hm-rows hm-rows--tight" role="list">${g.map((x) => `<li class="hm-row hm-row--check${x.packed ? " is-done" : ""}">${check("packing", x, "packed")}<div><p class="hm-row__title">${esc(x.name)}${x.qty ? ` <span class="hm-meta">${esc(x.qty)}</span>` : ""}</p>${x.owner || x.memo ? `<p class="hm-meta">${esc([ownerLabel(x.owner), x.memo].filter(Boolean).join(" · "))}</p>` : ""}</div>${actions("packing", x.id)}</li>`).join("")}</ul>`; }).join("")}`;
    }
    const xs = list("cart");
    const est = xs.reduce((s, x) => s + (Number(x.estimate) || 0), 0), act = xs.filter((x) => x.bought).reduce((s, x) => s + (Number(x.actual != null ? x.actual : x.estimate) || 0), 0);
    return `${tabs}<div class="hm-bar-row"><span class="hm-meta">예상 ${won(est)} · 구매 ${won(act)}</span><button class="btn btn--secondary btn--sm" type="button" data-add="cart">상품 추가</button></div>
      <ul class="hm-rows" role="list">${xs.map((x) => `<li class="hm-row hm-row--check${x.bought ? " is-done" : ""}">${check("cart", x, "bought")}<div>
        <p class="hm-row__title">${esc(x.name)} <span class="hm-meta">${x.estimate != null ? won(x.estimate) : "가격 미정"}${x.actual != null ? ` · 실제 ${won(x.actual)}` : ""}</span></p>
        ${x.owner ? `<p class="hm-meta">${ownerLabel(x.owner)}</p>` : ""}${multiline(x.memo)}${x.detail ? `<details class="hm-more"><summary>상세 정보</summary>${multiline(x.detail)}</details>` : ""}
        <p class="hm-meta">${x.link ? `<a class="hm-link" href="${esc(x.link)}" target="_blank" rel="noopener">상품 링크</a> ` : ""}${x.packingId ? "준비물에 있음" : `<button class="hm-act" type="button" data-to-packing="${esc(x.id)}">준비물에 추가</button>`}</p>
      </div>${actions("cart", x.id)}</li>`).join("")}</ul>`;
  }

  /* ---------- 구글 시트 자료: 적용 · 해제 (처음에는 빈 여행) ----------
     - 적용: 시트 자료 중 아직 없는 항목만 추가, 개요 정보는 비어 있는 칸만 채움 (사용자가 입력한 값은 그대로)
     - 해제: 시트에서 온 뒤 고치지 않은 항목만 지움 (고친 항목 · 직접 추가한 항목 · 메모는 남김) */
  const isSheet = (coll, x, seedIds) => x.source === "sheet" || (coll === "days" && seedIds.has(x.id) && !x.memo);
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
    const i = { ...info() }, s = seed.info;
    ["start", "end", "destination"].forEach((k) => { if (!i[k]) i[k] = s[k]; });
    if (!(i.route || []).length) i.route = s.route;
    if (!(i.cities || []).length) i.cities = s.cities;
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
    const i = { ...info() }, s = seed.info;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    ["start", "end", "destination"].forEach((k) => { if (i[k] === s[k]) i[k] = ""; });
    if (same(i.route, s.route)) i.route = [];
    const seedCity = new Map(s.cities.map((c) => [c.id, c]));
    i.cities = (i.cities || []).filter((c) => { const o = seedCity.get(c.id); return !(o && o.name === c.name && o.start === c.start && o.end === c.end); });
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

  /* ---------- 화면: 장소 (도시 · 체류 기간 + 장소 목록) ----------
     - 도시 · 체류 기간 → 일정의 날짜 띠 묶음 · 개요에 그대로 쓰임 (info.cities)
     - 장소 → 일정 양식의 「장소 메뉴에서 선택」 (schedule.placeId) */
  function places(params) {
    const q = params.query || {};
    const cities = (info().cities || []).slice().sort((a, b) => (a.start < b.start ? -1 : 1));
    const xs = list("places");
    const fCity = q.city || "", fStat = q.st || "";
    const shown = xs.filter((x) => (!fCity || x.city === fCity) && (!fStat || x.status === fStat));
    const chip = (key, val, label) => {
      const on = (key === "city" ? fCity : fStat) === val;
      const nextCity = key === "city" ? (on ? "" : val) : fCity, nextSt = key === "st" ? (on ? "" : val) : fStat;
      return `<a class="hm-filter${on ? " is-active" : ""}" href="${link("places", `${nextCity ? `&city=${encodeURIComponent(nextCity)}` : ""}${nextSt ? `&st=${nextSt}` : ""}`)}">${esc(label)}</a>`;
    };
    const stLabel = (k) => (PLACE_STATUS.find(([s]) => s === k) || PLACE_STATUS[0])[1];
    const mapUrl = (x) => x.link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([x.name, x.address, x.city].filter(Boolean).join(" "))}`;
    return `
      <div class="hm-bar-row"><h3 class="hm-h hm-h--flush">도시 · 체류 기간</h3><button class="btn btn--secondary btn--sm" type="button" data-city-add>도시 추가</button></div>
      ${cities.length ? `<ul class="hm-rows" role="list">${cities.map((c) => `<li class="hm-row"><div><p class="hm-row__title">${esc(c.name)} <span class="hm-meta">${md(c.start)} 도착 – ${md(c.end)} 출발 · ${c.start && c.end ? dnum(c.end) - dnum(c.start) : 0}박</span></p></div>
        <span class="hm-acts"><button class="hm-act" type="button" data-city-edit="${esc(c.id)}">수정</button><button class="hm-act hm-act--del" type="button" data-city-del="${esc(c.id)}">삭제</button></span></li>`).join("")}</ul>`
        : `<p class="hm-empty">도시를 추가하면 일정의 날짜가 도시별로 묶여요.</p>`}
      <div class="hm-bar-row"><h3 class="hm-h hm-h--flush">장소</h3><button class="btn btn--secondary btn--sm" type="button" data-add="places">장소 추가</button></div>
      ${xs.length ? `<div class="hm-filters">${chip("city", "", "전체 도시").replace(/is-active/, fCity ? "" : "is-active")}${cities.map((c) => chip("city", c.name, c.name)).join("")}<span class="hm-filters__gap"></span>${PLACE_STATUS.map(([k, l]) => chip("st", k, l)).join("")}</div>` : ""}
      ${shown.length ? `<ul class="hm-rows" role="list">${shown.map((x) => `
        <li class="hm-row"><div>
          <p class="hm-row__title">${esc(x.name)} <span class="hm-chip hm-chip--${x.status === "confirmed" ? "paid" : x.status === "hold" ? "planned" : "unknown"}">${stLabel(x.status)}</span></p>
          <p class="hm-meta">${esc([x.category, x.city, x.priority && `우선 ${({ high: "높음", mid: "보통", low: "낮음" })[x.priority]}`].filter(Boolean).join(" · "))}</p>
          ${x.address || x.hours || x.closed || x.fee ? `<p class="hm-meta">${esc([x.address, x.hours && `운영 ${x.hours}`, x.closed && `휴무 ${x.closed}`, x.fee && `입장료 ${x.fee}`].filter(Boolean).join(" · "))}</p>` : ""}
          ${x.reason ? multiline(x.reason) : ""}${x.memo ? `<details class="hm-more"><summary>메모 · 의견</summary>${multiline(x.memo)}</details>` : ""}
          <p class="hm-meta"><a class="hm-link" href="${esc(mapUrl(x))}" target="_blank" rel="noopener">지도</a>${x.status === "confirmed" ? ` <button class="hm-act" type="button" data-place-plan="${esc(x.id)}">일정에 추가</button>` : ""}</p>
        </div>${actions("places", x.id)}</li>`).join("")}</ul>`
        : `<p class="hm-empty">${xs.length ? "조건에 맞는 장소가 없어요." : "가고 싶은 장소를 추가해 보세요. 일정에서 불러올 수 있어요."}</p>`}`;
  }

  /* ---------- 공통 틀 ---------- */
  const SYNC = { drive: "드라이브에 저장됨", saving: "저장 중…", error: "저장하지 못함 · 이 기기에 보관 중", unsupported: "서버 업데이트 전 · 이 기기에만 저장", local: "미리보기 · 이 브라우저에만 저장" };
  function secOf(params) { const s = (params.query || {}).sec; return SECS.some(([k]) => k === s) ? s : "overview"; }
  function render(params, tabsHtml) {
    const sec = secOf(params);
    const body = { overview, schedule, places, transport, budget, prep: prepSec }[sec];
    return `
      <div class="hm-nav">
        ${tabsHtml}
        <nav class="hm-secs" aria-label="신혼여행 메뉴"><div class="hm-secs__inner">${SECS.map(([k, l]) => `<a class="hm-sec${k === sec ? " is-active" : ""}" href="${link(k)}"${k === sec ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</div></nav>
      </div>
      <div class="container hm" data-sec="${sec}">
        <p class="hm-sync" data-hm-sync>${SYNC[T().syncState()] || ""}</p>
        <form class="hm-form" data-hm-form novalidate hidden></form>
        ${body ? body(params) : `<p class="hm-empty">다음 단계에서 열려요.</p>`}
      </div>`;
  }

  function mount(root, params) {
    const form = root.querySelector("[data-hm-form]");
    let editing = null; // { coll, item } | { info: true }
    const open = (html, state) => {
      editing = state;
      form.innerHTML = html;
      form.hidden = false;
      form.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const first = form.querySelector("input, select, textarea");
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 200);
    };
    const close = () => { form.hidden = true; form.innerHTML = ""; editing = null; };
    // 선택된 탭이 보이도록 (모바일 가로 스크롤)
    root.querySelectorAll(".hm-sec.is-active, .hm-day.is-active, .trip-tabs__item.is-active").forEach((a) => a.scrollIntoView({ block: "nearest", inline: "center" }));

    const onClick = (e) => {
      const el = e.target.closest("button, [data-toggle]");
      if (!el || !root.contains(el)) return;
      const d = el.dataset;
      if ("formClose" in d) return close();
      if ("editInfo" in d) return open(infoForm(), { info: true });
      if (d.add) return open(formHtml(d.add, d.date ? { date: d.date } : (d.add === "transport" ? { kind: "train" } : d.add === "budget" ? { category: "기타", currency: "KRW", status: "unknown" } : null)), { coll: d.add, item: d.date ? { date: d.date } : {} });
      if (d.edit) { const item = T().get(TRIP, d.edit, d.id); if (item) open(formHtml(d.edit, item), { coll: d.edit, item }); return; }
      if ("editToggle" in d) { editMode = !editMode; return JJ.router.render(); }
      if (d.sheet === "on") { const n = applySheet(); JJ.router.render(); return JJ.toast(`시트 자료 ${n}건을 적용했어요.`); }
      if (d.sheet === "off") {
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더 누르면 해제"; JJ.toast("시트에서 온 뒤 고치지 않은 항목만 지워요."); setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "적용 해제"; }, 4000); return; }
        const n = removeSheet(); JJ.router.render(); return JJ.toast(`시트 자료 ${n}건을 지웠어요.`);
      }
      if ("cityAdd" in d) return open(formHtml("city", {}), { coll: "city", item: {} });
      if (d.cityEdit) { const c = (info().cities || []).find((x) => x.id === d.cityEdit); if (c) open(formHtml("city", c), { coll: "city", item: c }); return; }
      if (d.cityDel) {
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더"; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return; }
        T().setInfo(TRIP, { ...info(), cities: (info().cities || []).filter((c) => c.id !== d.cityDel) });
        return JJ.toast("도시를 지웠어요. 일정은 그대로예요.");
      }
      if (d.placePlan) {
        const p = T().get(TRIP, "places", d.placePlan);
        const c = (info().cities || []).find((x) => x.name === p.city);
        const date = (c && c.start) || info().start || "";
        return open(formHtml("schedule", { date, title: p.name, placeId: p.id, type: p.category === "맛집" ? "meal" : p.category === "카페" ? "cafe" : p.category === "쇼핑" ? "shop" : p.category === "관광지" ? "sight" : "" }), { coll: "schedule", item: { placeId: p.id } });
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
        return T().move(TRIP, d.coll, d.id, Number(d.move), (x) => x.date === item.date);
      }
      if (d.del) {
        if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더"; JJ.toast("한 번 더 누르면 삭제돼요."); setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return; }
        T().remove(TRIP, d.del, d.id);
        return JJ.toast("삭제했어요.");
      }
      if (d.toPacking) {
        const c = T().get(TRIP, "cart", d.toPacking);
        const pk = T().put(TRIP, "packing", { category: (info().packCategories || ["기타"]).includes("기타") ? "기타" : (info().packCategories || ["기타"])[0], name: c.name, qty: "", owner: c.owner || "", packed: false, memo: "장바구니에서 추가", cartId: c.id });
        T().put(TRIP, "cart", { ...c, packingId: pk.id });
        return JJ.toast("준비물에 추가했어요. 짐에 챙긴 여부는 준비물에서 따로 체크해요.");
      }
    };
    const onChange = (e) => {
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
      const err = form.querySelector("[data-form-error]");
      try {
        if (editing && editing.info) {
          const i = { ...info() };
          i.start = form.elements.start.value; i.end = form.elements.end.value;
          i.destination = form.elements.destination.value.trim();
          i.budgetLimit = form.elements.budgetLimit.value === "" ? null : Number(form.elements.budgetLimit.value);
          i.route = form.elements.route.value.split(/→|->/).map((s) => s.trim()).filter(Boolean);
          const old = i.cities || [];
          i.cities = [...form.querySelectorAll("[data-city]")].map((row) => {
            const name = row.querySelector("[name=cname]").value.trim();
            if (!name) return null;
            const start = row.querySelector("[name=cstart]").value, end = row.querySelector("[name=cend]").value;
            const prev = old.find((c) => c.id === row.dataset.city) || {};
            return { ...prev, id: prev.id || T().newId("city"), name, start, end, nights: start && end ? dnum(end) - dnum(start) : 0 };
          }).filter(Boolean);
          if (i.start && i.end && i.end < i.start) throw new Error("종료일이 시작일보다 빨라요.");
          T().setInfo(TRIP, i);
        } else if (editing && editing.coll === "move") {
          // 이동 정보는 「다음 일정」의 moveBefore 에 저장
          const next = T().get(TRIP, "schedule", editing.item.id);
          const mv = readForm(form, "move", {});
          T().put(TRIP, "schedule", { ...next, moveBefore: mv });
        } else if (editing && editing.coll === "city") {
          const c = readForm(form, "city", editing.item);
          if (c.end < c.start) throw Object.assign(new Error("출발일이 도착일보다 빨라요."), { field: "end" });
          c.id = c.id || T().newId("city");
          c.nights = dnum(c.end) - dnum(c.start);
          const rest = (info().cities || []).filter((x) => x.id !== c.id);
          T().setInfo(TRIP, { ...info(), cities: [...rest, c].sort((a, b) => (a.start < b.start ? -1 : 1)) });
        } else if (editing && editing.coll === "days") {
          const base = list("days").find((d) => d.date === editing.item.date) || { id: `d-${editing.item.date.slice(5).replace("-", "")}`, date: editing.item.date };
          T().put(TRIP, "days", readForm(form, "days", base));
        } else if (editing) {
          const next = readForm(form, editing.coll, editing.item);
          // 고정 일정의 날짜 · 시간을 바꾸면 한 번 더 확인
          const o = editing.item;
          if (editing.coll === "schedule" && o.id && o.fixed && (o.date !== next.date || (o.start || "") !== next.start || (o.end || "") !== next.end) && !editing.confirmed) {
            editing.confirmed = true;
            throw new Error("고정 일정의 날짜나 시간이 바뀌어요. 맞으면 「저장」을 한 번 더 눌러 주세요.");
          }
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
    const onData = () => { if (form.hidden) JJ.router.render(); };
    const onSync = (e) => { const s = root.querySelector("[data-hm-sync]"); if (s) s.textContent = SYNC[e.detail.state] || ""; };
    // 편집 모드: 끌어서 놓아 순서 변경 (마우스). 터치 기기는 위 · 아래 버튼
    let dragId = null;
    const onDragStart = (e) => { const li = e.target.closest("[data-ev][draggable]"); if (!li) return; dragId = li.dataset.ev; li.classList.add("is-dragging"); e.dataTransfer.effectAllowed = "move"; };
    const onDragOver = (e) => { if (dragId && e.target.closest(".hm-flow [data-ev]")) e.preventDefault(); };
    const onDrop = (e) => {
      const li = e.target.closest(".hm-flow [data-ev]");
      if (!dragId || !li) return;
      e.preventDefault();
      const flow = li.closest(".hm-flow");
      const ids = [...flow.querySelectorAll("[data-ev]")].map((x) => x.dataset.ev).filter((id) => id !== dragId);
      const r = li.getBoundingClientRect();
      const at = ids.indexOf(li.dataset.ev) + (e.clientY > r.top + r.height / 2 ? 1 : 0);
      ids.splice(li.dataset.ev === dragId ? ids.length : at, 0, dragId);
      dragId = null;
      renumber(flow.dataset.flow, ids);
    };
    const onDragEnd = () => { dragId = null; root.querySelectorAll(".is-dragging").forEach((x) => x.classList.remove("is-dragging")); };
    root.addEventListener("dragstart", onDragStart);
    root.addEventListener("dragover", onDragOver);
    root.addEventListener("drop", onDrop);
    root.addEventListener("dragend", onDragEnd);
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    form.addEventListener("submit", onSubmit);
    document.addEventListener("jj:travel", onData);
    document.addEventListener("jj:travel-sync", onSync);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      root.removeEventListener("dragstart", onDragStart);
      root.removeEventListener("dragover", onDragOver);
      root.removeEventListener("drop", onDrop);
      root.removeEventListener("dragend", onDragEnd);
      document.removeEventListener("jj:travel", onData);
      document.removeEventListener("jj:travel-sync", onSync);
    };
  }

  return { render, mount };
})();
