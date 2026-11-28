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
      case "schedule": return [
        { k: "date", label: "날짜", type: "date", req: true }, txt("title", "활동", true),
        { k: "start", label: "시작", type: "time" }, { k: "end", label: "종료", type: "time" },
        txt("place", "장소"), txt("duration", "예상 소요 시간"),
        sel("transportId", "관련 교통편", [["", "없음"], ...list("transport").filter((x) => x.kind === "flight" || x.kind === "train").map((x) => [x.id, `${md(x.date)} ${x.title} ${x.from} → ${x.to}`])]),
        { k: "memo", label: "메모", type: "textarea" }];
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
  const TITLES = { schedule: "일정", transport: "교통", budget: "경비 항목", tasks: "할 일", packing: "준비물", cart: "장바구니 상품" };
  function formHtml(coll, item) {
    const v = item || {};
    const f = fieldsFor(coll).map((x) => {
      const id = `hmf-${x.k}`;
      const val = v[x.k] == null ? "" : v[x.k];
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

  /* ---------- 화면: 일정 ---------- */
  function schedule(params) {
    const days = list("days");
    const q = params.query || {};
    const t = today();
    const cur = days.find((d) => d.date === q.day) || days.find((d) => d.date === t) || days[0];
    if (!cur) return `<p class="hm-empty">여행 날짜가 없어요.</p>`;
    const items = list("schedule").filter((x) => x.date === cur.date);
    const tr = (id) => T().get(TRIP, "transport", id);
    return `
      <div class="hm-days" role="tablist" aria-label="날짜">${days.map((d) => `<a class="hm-day${d.date === cur.date ? " is-active" : ""}" href="${link("schedule", `&day=${d.date}`)}" role="tab" aria-selected="${d.date === cur.date}"><span>${md(d.date)} ${esc(d.weekday || wday(d.date))}</span><em>${esc(d.city)}</em></a>`).join("")}</div>
      <div class="hm-bar-row"><p class="hm-dayhead">${cur.dayN}일째 · ${esc(cur.city)}</p><button class="btn btn--secondary btn--sm" type="button" data-add="schedule" data-date="${cur.date}">일정 추가</button></div>
      ${items.length ? `<ol class="hm-tl" role="list">${items.map((x) => {
        const t2 = x.transportId && tr(x.transportId);
        return `<li class="hm-tl__item">
          <span class="hm-tl__time">${x.start ? esc(x.start + (x.end ? `–${x.end}` : "")) : "시간 미정"}</span>
          <div class="hm-tl__body">
            <p class="hm-tl__title">${esc(x.title)}</p>
            ${x.place || x.duration ? `<p class="hm-meta">${esc([x.place, x.duration && `약 ${x.duration}`].filter(Boolean).join(" · "))}</p>` : ""}
            ${t2 ? `<a class="hm-link" href="${link("transport")}">${esc(t2.title)} ${esc(t2.depTime || "")} ${esc(t2.from)} → ${esc(t2.to)} ${esc(t2.arrTime || "")}</a>` : ""}
            ${multiline(x.memo)}
          </div>
          ${actions("schedule", x.id, { move: true })}
        </li>`; }).join("")}</ol>` : `<p class="hm-empty">이 날의 일정이 없어요.</p>`}`;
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

  /* ---------- 공통 틀 ---------- */
  const SYNC = { drive: "드라이브에 저장됨", saving: "저장 중…", error: "저장하지 못함 · 이 기기에 보관 중", unsupported: "서버 업데이트 전 · 이 기기에만 저장", local: "미리보기 · 이 브라우저에만 저장" };
  function secOf(params) { const s = (params.query || {}).sec; return SECS.some(([k]) => k === s) ? s : "overview"; }
  function render(params, tabsHtml) {
    const sec = secOf(params);
    const body = { overview, schedule, transport, budget, prep: prepSec }[sec];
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
      const el = e.target.closest("[data-toggle]");
      if (!el) return;
      const item = T().get(TRIP, el.dataset.toggle, el.dataset.id);
      if (item) T().put(TRIP, el.dataset.toggle, { ...item, [el.dataset.key]: el.checked });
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
        } else if (editing) {
          T().put(TRIP, editing.coll, readForm(form, editing.coll, editing.item));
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
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    form.addEventListener("submit", onSubmit);
    document.addEventListener("jj:travel", onData);
    document.addEventListener("jj:travel-sync", onSync);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      document.removeEventListener("jj:travel", onData);
      document.removeEventListener("jj:travel-sync", onSync);
    };
  }

  return { render, mount };
})();
