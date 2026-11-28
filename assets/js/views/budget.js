/**
 * 여행 계획 › 신혼여행 › 예산관리 (1차 · 2026-11-29)
 * 위: 전체 여행 예산 + 예산 현황 막대(결제 완료 · 결제 예정 · 예산 여유/초과)
 * 아래: 왼쪽 33% 항목별 예산(도넛 · 목록) | 오른쪽 67% 여행 경비 목록(필터 · 추가 · 수정)
 *
 * 데이터 (원본은 travel 의 budget 한 곳 — 차트 · 목록 · 개요가 같은 값을 씀)
 *   budget 항목: { category, title, phase("pre"|"local"), estimate(원화 전체 금액), actual(원화 결제한 금액),
 *                  currency, foreignAmount, fxRate(1 외화 = ? 원), status("planned"|"partial"|"paid", 옛 "unknown" = 예정),
 *                  payer("groom"|"bride"|"both"), paidAt(결제일 · 결제 예정일), detail(메모), note(옛 비고 — 그대로 둠) }
 *   - 결제 완료: 결제 금액 = actual(없으면 estimate), 남은 예정 0
 *   - 부분 결제: 결제 금액 = actual, 남은 예정 = estimate − actual
 *   - 결제 예정: 남은 예정 = estimate
 *   - 외화는 환율을 사람이 적음. 환율이 없으면 원화 금액도 비워 두고(합계 0) 「원화 미정」으로 표시 — 임의 환율을 쓰지 않음
 *   - 저장된 환율 · 원화 금액은 자동으로 바꾸지 않음 (결제한 금액이 나중 환율로 바뀌지 않게)
 * 다른 메뉴 연결 (중복 집계 없음)
 *   - 일정 · 교통의 budgetId → 금액은 여기 경비 한 건에서만 집계, 목록에 「일정 연결」 표시
 *   - 장바구니: 「여행 경비에 포함」(inBudget)을 켠 상품만 「여행 준비물」로 합산 (cart:상품id, 장바구니 자체 집계는 그대로)
 *   - 맛집탐방(views/food.js): 「예산에 반영」을 누른 곳만 경비 한 건(foodId)으로 만듦 → 여기서는 일반 경비처럼 집계, 목록에 「맛집탐방 연결」
 */
JJ.hmBudget = (function () {
  const CATS = ["항공권", "숙소", "교통", "식비", "관광 및 체험", "쇼핑", "여행 준비물", "여행자보험", "기타"];
  // 예전 분류 이름 → 새 이름 (데이터는 고치지 않고 보여 줄 때만 맞춤)
  const ALIAS = { "관광 및 티켓": "관광 및 체험", "준비물": "여행 준비물" };
  // 분류 색은 고정 (정렬 · 금액이 바뀌어도 그대로)
  const COLOR = { "항공권": "#91ADC7", "숙소": "#E1C88D", "교통": "#A7C1AD", "식비": "#D2AFA8", "관광 및 체험": "#B9AFCD", "쇼핑": "#BFC5C9", "여행 준비물": "#CDBB9A", "여행자보험": "#A3BEC4", "기타": "#D5CDBF" };
  const EXTRA = ["#C4B5C9", "#B8C7B0", "#D9C2A7", "#AFB9CC"];
  const PRE = new Set(["항공권", "숙소", "교통", "여행자보험", "여행 준비물"]); // 지출 성격 기본값 (사용자가 바꿀 수 있음)
  const PHASES = [["pre", "사전 경비"], ["local", "현지 경비"]];
  const PAY = [["planned", "결제 예정"], ["partial", "부분 결제"], ["paid", "결제 완료"]];
  const CUR = { KRW: "원", JPY: "엔", EUR: "유로", USD: "달러", CHF: "스위스 프랑", GBP: "영국 파운드", CNY: "위안", TWD: "대만 달러", HKD: "홍콩 달러", MOP: "마카오 파타카", THB: "태국 바트", VND: "베트남 동", SGD: "싱가포르 달러", MYR: "말레이시아 링깃", IDR: "인도네시아 루피아", PHP: "필리핀 페소", AUD: "호주 달러", NZD: "뉴질랜드 달러", CAD: "캐나다 달러", CZK: "체코 코루나", HUF: "헝가리 포린트", PLN: "폴란드 즐로티", DKK: "덴마크 크로네", NOK: "노르웨이 크로네", SEK: "스웨덴 크로나", ISK: "아이슬란드 크로나", TRY: "튀르키예 리라", AED: "아랍에미리트 디르함", MXN: "멕시코 페소" };
  const EURO = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK MC SM VA AD ME".split(" ");
  const CC = { JP: "JPY", US: "USD", GU: "USD", MP: "USD", PR: "USD", CH: "CHF", LI: "CHF", GB: "GBP", CN: "CNY", TW: "TWD", HK: "HKD", MO: "MOP", TH: "THB", VN: "VND", SG: "SGD", MY: "MYR", ID: "IDR", PH: "PHP", AU: "AUD", NZ: "NZD", CA: "CAD", CZ: "CZK", HU: "HUF", PL: "PLN", DK: "DKK", NO: "NOK", SE: "SEK", IS: "ISK", TR: "TRY", AE: "AED", MX: "MXN", KR: "KRW" };
  EURO.forEach((c) => { CC[c] = "EUR"; });

  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const num = (v) => { if (v == null || v === "") return null; const n = Number(String(v).replace(/,/g, "")); return isFinite(n) ? n : null; };
  const won = (n) => `${Math.round(n || 0).toLocaleString("ko-KR")}원`;
  const fmt = (n, d) => (n == null ? "" : Number(n).toLocaleString("ko-KR", { maximumFractionDigits: d == null ? 2 : d }));
  const md = (iso) => { if (!iso) return ""; const [, m, d] = iso.split("-").map(Number); return `${m}. ${d}.`; };
  const catOf = (x) => ALIAS[x.category] || x.category || "기타";
  const colorOf = (c, extras) => COLOR[c] || EXTRA[(extras.indexOf(c) + EXTRA.length) % EXTRA.length];
  const payLabel = (k) => (PAY.find(([s]) => s === k) || PAY[0])[1];
  const fullNames = () => (JJ.config.peopleFull || ["김준호", "김조안"]);
  const payers = () => [["", "미정"], ["groom", fullNames()[0]], ["bride", fullNames()[1]], ["both", "공동"]];
  const payerLabel = (k) => (payers().find(([s]) => s === k) || ["", ""])[1];

  // 필터 · 애니메이션 이전 값 (이 기기 · 이 화면에서만)
  const F = { st: "", ph: "", cat: "", trip: "" };
  let prev = { bar: null, donut: {} };

  /* ---------- 계산 ---------- */
  function line(x) {
    const est = num(x.estimate), act = num(x.actual);
    const st = x.status === "paid" ? "paid" : x.status === "partial" ? "partial" : "planned";
    let paid = 0, remain = 0;
    if (st === "paid") paid = act != null ? act : est || 0;
    else if (st === "partial") { paid = act || 0; remain = Math.max(0, (est || 0) - paid); }
    else remain = est || 0;
    const cat = catOf(x);
    const foreign = x.currency && x.currency !== "KRW";
    return { x, id: x.id, cat, title: x.title || "", phase: x.phase === "local" || x.phase === "pre" ? x.phase : PRE.has(cat) ? "pre" : "local",
      st, paid, remain, total: paid + remain, foreign, noKrw: foreign && est == null && act == null };
  }
  // 다른 메뉴에서 「경비에 포함」한 항목 (읽기 전용 — 수정은 원래 메뉴에서)
  function linked(list) {
    return list("cart").filter((c) => c.inBudget).map((c) => {
      const est = num(c.estimate), act = num(c.actual);
      const paid = c.bought ? (act != null ? act : est || 0) : 0;
      return { x: c, id: "cart:" + c.id, cartId: c.id, cat: "여행 준비물", title: c.name || "", phase: "pre", st: c.bought ? "paid" : "planned",
        paid, remain: c.bought ? 0 : est || 0, total: paid + (c.bought ? 0 : est || 0), from: "체크리스트 · 장바구니", payerKey: c.owner };
    });
  }
  function calc(list, info) {
    const lines = list("budget").map(line).concat(linked(list));
    const paid = lines.reduce((s, l) => s + l.paid, 0), plan = lines.reduce((s, l) => s + l.remain, 0);
    const expected = paid + plan;
    const limit = num(info().budgetLimit) || 0;
    return { lines, paid, plan, expected, limit, free: limit ? limit - expected : null, ratio: limit ? (expected / limit) * 100 : null };
  }
  function byCat(lines) {
    const extras = [...new Set(lines.map((l) => l.cat).filter((c) => !COLOR[c]))];
    const order = [...CATS, ...extras];
    return { extras, rows: order.map((c) => ({ cat: c, sum: lines.filter((l) => l.cat === c).reduce((s, l) => s + l.total, 0), n: lines.filter((l) => l.cat === c).length, color: colorOf(c, extras) })).filter((r) => r.sum > 0) };
  }
  function tripCurrencies(info) {
    const i = info();
    const codes = [...(i.countries || []).map((c) => c.code), ...(i.cityList || []).map((c) => c.country)].filter(Boolean);
    return [...new Set(codes.map((c) => CC[c]).filter((c) => c && c !== "KRW"))];
  }

  /* ---------- 화면 ---------- */
  function render(ctx) {
    const { list, info } = ctx;
    const m = calc(list, info);
    const { rows, extras } = byCat(m.lines);
    if (F.trip !== ctx.trip) { F.st = F.ph = F.cat = ""; F.trip = ctx.trip; prev = { bar: null, donut: {} }; }
    if (F.cat && !m.lines.some((l) => l.cat === F.cat)) F.cat = "";
    return `<div class="bd">${top(m)}
      <button class="bd-btn bd-btn--add bd-quick" type="button" data-bud-add>경비 추가</button>
      <div class="bd-grid">${analysis(m, rows)}${expenses(m, extras, ctx)}</div></div>`;
  }

  function top(m) {
    const pct = (v) => (v / Math.max(m.limit, m.expected)) * 100;
    const over = m.free != null && m.free < 0;
    // 막대: 예산이 있을 때만. 초과면 전체 = 예상 지출, 예산 위치에 표시선
    const segs = m.limit ? [
      ["paid", "결제 완료", m.paid, pct(m.paid)],
      ["plan", "결제 예정", m.plan, pct(m.plan)],
      ...(over ? [] : [["free", "예산 여유", m.free, pct(m.free)]]),
    ] : [];
    const from = prev.bar || {};
    const bar = m.limit ? `<div class="bd-bar${over ? " is-over" : ""}" role="img" aria-label="결제 완료 ${won(m.paid)}, 결제 예정 ${won(m.plan)}, ${over ? `예산 초과 ${won(-m.free)}` : `예산 여유 ${won(m.free)}`}">
        <span class="bd-bar__track">${segs.map(([k, l, v, w]) => `<span class="bd-seg bd-seg--${k}" data-w="${w.toFixed(3)}" style="width:${(from[k] != null ? from[k] : 0).toFixed(3)}%"><span class="bd-seg__in" data-fit><span>${l}</span> <b>${won(v)}</b></span></span>`).join("")}</span>
        ${over ? `<span class="bd-bar__over" style="left:${pct(m.limit).toFixed(3)}%"></span><span class="bd-bar__limit" style="left:${pct(m.limit).toFixed(3)}%"><em>예산</em></span>` : ""}
      </div>` : `<div class="bd-bar bd-bar--empty"><span>예산을 설정하면 결제 완료 · 결제 예정 · 예산 여유가 막대로 보여요.</span></div>`;
    const stat = (k, label, v, note) => `<div class="bd-stat bd-stat--${k}"><dt><i aria-hidden="true"></i>${label}</dt><dd>${v}</dd>${note ? `<p>${note}</p>` : ""}</div>`;
    return `<section class="bd-top" aria-labelledby="bd-top-t">
      <div class="bd-top__head">
        <div><h2 class="bd-label" id="bd-top-t">전체 여행 예산</h2>
          <p class="bd-total">${m.limit ? won(m.limit) : `<span class="bd-total__none">아직 정하지 않았어요</span>`}</p></div>
        <button class="bd-btn" type="button" data-bud-limit>예산 설정</button>
      </div>
      ${bar}
      <dl class="bd-stats">
        ${stat("paid", "결제 완료", won(m.paid))}
        ${stat("plan", "결제 예정", won(m.plan))}
        ${m.limit ? (over ? stat("over", "예산 초과", won(-m.free)) : stat("free", "예산 여유", won(m.free))) : stat("free", "예산 여유", "—", "예산을 설정해 주세요")}
      </dl>
      <p class="bd-foot"><span>전체 예상 지출 <b>${won(m.expected)}</b></span>${m.limit ? `<span>예산 대비 <b class="${over ? "is-over" : ""}">${m.ratio < 10 && m.ratio > 0 ? m.ratio.toFixed(1) : Math.round(m.ratio)}%</b></span>` : ""}</p>
    </section>`;
  }

  // 도넛: 둘레 100 짜리 원(r = 15.9155)에 stroke-dasharray 로 조각
  function analysis(m, rows) {
    const total = rows.reduce((s, r) => s + r.sum, 0);
    let at = 0;
    const gap = rows.length > 1 ? 0.6 : 0;
    const segs = rows.map((r) => { const len = (r.sum / total) * 100; const s = { ...r, len: Math.max(0.01, len - gap), off: 25 - at, pct: len }; at += len; return s; });
    const pctTxt = (p) => (p < 1 ? p.toFixed(1) : Math.round(p)) + "%";
    const donut = total ? `<div class="bd-donut" data-donut>
        <svg viewBox="0 0 42 42" aria-hidden="true"><circle class="bd-donut__bg" cx="21" cy="21" r="15.9155"></circle>
        ${segs.map((s) => { const p = prev.donut[s.cat]; return `<circle class="bd-donut__seg${F.cat === s.cat ? " is-on" : ""}${F.cat && F.cat !== s.cat ? " is-dim" : ""}" cx="21" cy="21" r="15.9155" stroke="${s.color}" data-bcat="${esc(s.cat)}" data-sum="${won(s.sum)}" data-pct="${pctTxt(s.pct)}" data-da="${s.len.toFixed(3)}" data-do="${s.off.toFixed(3)}" stroke-dasharray="${p ? p.len : 0} 100" stroke-dashoffset="${p ? p.off : s.off.toFixed(3)}"></circle>`; }).join("")}</svg>
        <div class="bd-donut__mid" data-donut-mid aria-live="polite"><span data-mid-l>${F.cat ? esc(F.cat) : "예상 경비"}</span><b data-mid-v>${won(F.cat ? (rows.find((r) => r.cat === F.cat) || {}).sum : total)}</b><em data-mid-p>${F.cat ? pctTxt(((rows.find((r) => r.cat === F.cat) || {}).sum / total) * 100) : ""}</em></div>
      </div>` : `<div class="bd-donut bd-donut--empty"><svg viewBox="0 0 42 42" aria-hidden="true"><circle class="bd-donut__bg" cx="21" cy="21" r="15.9155"></circle></svg><div class="bd-donut__mid"><span>예상 경비</span><b>0원</b></div></div>`;
    return `<aside class="bd-ana" aria-labelledby="bd-ana-t">
      <details class="bd-ana__wrap" open>
        <summary class="bd-h" id="bd-ana-t">항목별 예산</summary>
        ${donut}
        ${rows.length ? `<ul class="bd-legend" role="list">${segs.map((s) => `<li><button type="button" class="bd-leg${F.cat === s.cat ? " is-on" : ""}" data-bcat="${esc(s.cat)}" data-sum="${won(s.sum)}" data-pct="${pctTxt(s.pct)}" aria-pressed="${F.cat === s.cat}"><i style="background:${s.color}"></i><span>${esc(s.cat)}</span><b>${won(s.sum)}</b></button></li>`).join("")}</ul>`
          : `<p class="bd-empty">경비를 추가하면 항목별 비중이 보여요.</p>`}
      </details>
    </aside>`;
  }

  function expenses(m, extras, ctx) {
    const { list } = ctx;
    const shown = m.lines.filter((l) => (!F.st || (F.st === "paid" ? l.st === "paid" : l.st !== "paid")) && (!F.ph || l.phase === F.ph) && (!F.cat || l.cat === F.cat))
      .sort((a, b) => (CATS.indexOf(a.cat) + 1 || 99) - (CATS.indexOf(b.cat) + 1 || 99) || ((a.x.paidAt || "9") < (b.x.paidAt || "9") ? -1 : 1));
    // 일정 · 교통에서 이 경비를 쓰는 곳 (금액은 경비에서만 집계)
    const uses = {};
    list("schedule").forEach((s) => { if (s.budgetId) (uses[s.budgetId] = uses[s.budgetId] || []).push("일정"); });
    list("transport").forEach((t) => { if (t.budgetId) (uses[t.budgetId] = uses[t.budgetId] || []).push("교통"); });
    const tab = (key, v, label) => `<button type="button" class="bd-tab${F[key] === v ? " is-on" : ""}" data-bf="${key}" data-v="${v}" aria-pressed="${F[key] === v}">${label}</button>`;
    const row = (l) => {
      const x = l.x;
      const sub = [
        l.phase === "pre" ? "사전 경비" : "현지 경비",
        l.from || "",
        (l.payerKey != null ? payerLabel(l.payerKey) : payerLabel(x.payer)) || "",
        x.paidAt ? `${md(x.paidAt)} ${l.st === "paid" ? "결제" : "예정"}` : "",
        l.foreign && x.foreignAmount != null ? `${fmt(x.foreignAmount)} ${CUR[x.currency] || x.currency}${x.fxRate ? ` · 환율 ${fmt(x.fxRate)}` : ""}` : "",
        l.st === "partial" ? `결제 ${won(l.paid)} · 남은 ${won(l.remain)}` : "",
        uses[x.id] ? `${[...new Set(uses[x.id])].join(" · ")} 연결` : "",
        x.foodId ? "맛집탐방 연결" : "", // 맛집탐방 「예산에 반영」으로 만든 경비 (금액은 이 한 건에서만 집계)
      ].filter(Boolean);
      const attr = l.cartId ? `data-edit="cart" data-id="${esc(l.cartId)}"` : `data-bud-edit="${esc(x.id)}"`;
      return `<li><button type="button" class="bd-row" ${attr} aria-label="${esc(l.title)} 상세 보기 · 수정">
        <span class="bd-row__main"><span class="bd-row__cat"><i style="background:${colorOf(l.cat, extras)}"></i>${esc(l.cat)}</span>
          <span class="bd-row__title">${esc(l.title)}</span>
          ${sub.length ? `<span class="bd-row__sub">${sub.map(esc).join(" · ")}</span>` : ""}</span>
        <span class="bd-row__side"><b class="bd-row__amt">${l.noKrw ? "원화 미정" : won(l.total)}</b><span class="bd-chip bd-chip--${l.st}">${payLabel(l.st)}</span></span>
      </button></li>`;
    };
    const n = m.lines.length;
    return `<section class="bd-list" aria-labelledby="bd-list-t">
      <div class="bd-list__head"><h2 class="bd-h" id="bd-list-t">여행 경비 <span>${shown.length === n ? `${n}건` : `${shown.length} / ${n}건`}</span></h2>
        <button class="bd-btn bd-btn--add" type="button" data-bud-add>항목 추가</button></div>
      <div class="bd-filters">
        <div class="bd-tabs" role="group" aria-label="결제 상태">${tab("st", "", "전체")}${tab("st", "paid", "결제 완료")}${tab("st", "plan", "결제 예정")}</div>
        <div class="bd-tabs" role="group" aria-label="지출 성격">${tab("ph", "", "전체")}${tab("ph", "pre", "사전 경비")}${tab("ph", "local", "현지 경비")}</div>
        ${F.cat ? `<button type="button" class="bd-catf" data-bcat="${esc(F.cat)}" aria-label="${esc(F.cat)} 분류 필터 해제"><i style="background:${colorOf(F.cat, extras)}"></i>${esc(F.cat)}<span aria-hidden="true">×</span></button>` : ""}
      </div>
      ${shown.length ? `<ul class="bd-rows" role="list">${shown.map(row).join("")}</ul>`
        : `<p class="bd-empty">${n ? "조건에 맞는 경비가 없어요." : "아직 등록된 경비가 없어요. 「항목 추가」로 첫 경비를 적어 보세요."}</p>`}
    </section>`;
  }

  /* ---------- 입력 양식 ---------- */
  function currencyOptions(info, cur) {
    const trip = tripCurrencies(info);
    const main = ["KRW", ...trip, ...["JPY", "EUR", "USD"].filter((c) => !trip.includes(c))];
    const rest = Object.keys(CUR).filter((c) => !main.includes(c));
    if (cur && !CUR[cur] && !main.includes(cur)) main.push(cur);
    const opt = (c) => `<option value="${esc(c)}"${c === cur ? " selected" : ""}>${esc(c)} · ${esc(CUR[c] || c)}</option>`;
    return `${main.map(opt).join("")}<optgroup label="기타 통화">${rest.map(opt).join("")}</optgroup>`;
  }
  function formHtml(ctx, item) {
    const x = item || {};
    const l = x.id ? line(x) : null;
    const cat = x.id ? catOf(x) : x.category || "기타";
    const cats = CATS.includes(cat) ? CATS : [...CATS, cat];
    const cur = x.currency || "KRW";
    const st = l ? l.st : "planned";
    const phase = l ? l.phase : PRE.has(cat) ? "pre" : "local";
    const krw = st === "paid" ? (num(x.actual) != null ? num(x.actual) : num(x.estimate)) : num(x.estimate);
    const amt = cur === "KRW" ? krw : num(x.foreignAmount);
    const radios = (name, opts, val) => `<div class="bd-seg-in" role="radiogroup">${opts.map(([k, lb]) => `<label><input type="radio" name="${name}" value="${k}"${k === val ? " checked" : ""}><span>${lb}</span></label>`).join("")}</div>`;
    const uses = [...ctx.list("schedule").filter((s) => x.id && s.budgetId === x.id).map((s) => `일정 · ${s.title}`), ...ctx.list("transport").filter((t) => x.id && t.budgetId === x.id).map((t) => `교통 · ${t.title || ""}`)];
    return `<div class="hm-form__head"><strong>${x.id ? "경비 수정" : "경비 추가"}</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid bd-form">
        <div class="field"><label class="field__label" for="bdf-cat">경비 분류</label><select class="input" id="bdf-cat" name="category" data-bud-cat>${cats.map((c) => `<option${c === cat ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
        <div class="field"><label class="field__label" for="bdf-title">경비 항목명<span class="req" aria-hidden="true">*</span></label><input class="input" id="bdf-title" name="title" type="text" maxlength="80" value="${esc(x.title)}" required aria-required="true" autocomplete="off" placeholder="예: 인천 – 파리 항공권"></div>
        <div class="field hm-form__wide"><span class="field__label">지출 성격</span>${radios("phase", PHASES, phase)}</div>
        <div class="field"><label class="field__label" for="bdf-amt">금액<span class="req" aria-hidden="true">*</span></label><input class="input bd-num" id="bdf-amt" name="amount" type="text" inputmode="${cur === "KRW" ? "numeric" : "decimal"}" value="${esc(fmt(amt, cur === "KRW" ? 0 : 2))}" required aria-required="true" autocomplete="off" data-bud-money></div>
        <div class="field"><label class="field__label" for="bdf-cur">통화</label><select class="input" id="bdf-cur" name="currency" data-bud-cur>${currencyOptions(ctx.info, cur)}</select></div>
        <div class="field" data-bud-fx${cur === "KRW" ? " hidden" : ""}><label class="field__label" for="bdf-fx">적용 환율 (1 <span data-bud-code>${esc(cur)}</span> = ? 원)</label><input class="input bd-num" id="bdf-fx" name="fxRate" type="text" inputmode="decimal" value="${esc(fmt(x.fxRate, 4))}" autocomplete="off" data-bud-money></div>
        <div class="field" data-bud-fx${cur === "KRW" ? " hidden" : ""}><label class="field__label" for="bdf-krw">원화 환산 금액(원)</label><input class="input bd-num" id="bdf-krw" name="krw" type="text" inputmode="numeric" value="${cur === "KRW" ? "" : esc(fmt(krw, 0))}" autocomplete="off" data-bud-money></div>
        <p class="hm-meta hm-form__wide" data-bud-fx${cur === "KRW" ? " hidden" : ""}>환율은 직접 적어요. 확인하지 못했으면 비워 두세요 — 원화 금액이 「미정」으로 남고 합계에는 들어가지 않아요.</p>
        <div class="field hm-form__wide"><span class="field__label">결제 상태</span>${radios("status", PAY, st)}</div>
        <div class="field" data-bud-part${st === "partial" ? "" : " hidden"}><label class="field__label" for="bdf-part">이미 결제한 금액(원)</label><input class="input bd-num" id="bdf-part" name="paidPart" type="text" inputmode="numeric" value="${st === "partial" ? esc(fmt(x.actual, 0)) : ""}" autocomplete="off" data-bud-money></div>
        <div class="field"><label class="field__label" for="bdf-payer">결제자</label><select class="input" id="bdf-payer" name="payer">${payers().map(([k, lb]) => `<option value="${k}"${(x.payer || "") === k ? " selected" : ""}>${esc(lb)}</option>`).join("")}</select></div>
        <div class="field"><label class="field__label" for="bdf-date">결제일 · 결제 예정일</label><input class="input" id="bdf-date" name="paidAt" type="date" value="${esc(x.paidAt)}"></div>
        <div class="field hm-form__wide"><label class="field__label" for="bdf-memo">메모</label><textarea class="textarea textarea--sm" id="bdf-memo" name="detail" maxlength="4000">${esc(x.detail)}</textarea></div>
        ${x.note ? `<p class="hm-meta hm-form__wide">비고 · ${esc(x.note)}</p>` : ""}
        ${uses.length ? `<p class="hm-meta hm-form__wide">연결된 곳 · ${uses.map(esc).join(", ")} (금액은 이 경비에서 한 번만 집계)</p>` : ""}
      </div>
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot bd-form__foot">${x.id ? `<button class="hm-act hm-act--del" type="button" data-bud-del="${esc(x.id)}">삭제</button>` : ""}<button class="btn btn--primary btn--sm" type="submit">저장</button></div>`;
  }
  function limitHtml(info) {
    const v = num(info().budgetLimit);
    return `<div class="hm-form__head"><strong>예산 설정</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid"><div class="field"><label class="field__label" for="bdf-limit">전체 여행 예산(원)</label><input class="input bd-num" id="bdf-limit" name="limit" type="text" inputmode="numeric" value="${esc(fmt(v, 0))}" autocomplete="off" placeholder="예: 10,000,000" data-bud-money></div></div>
      <p class="hm-meta">비우고 저장하면 예산이 「미설정」으로 돌아가요.</p>
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot"><button class="btn btn--primary btn--sm" type="submit">저장</button></div>`;
  }

  const err = (msg, field) => Object.assign(new Error(msg), { field });
  // 저장 (honeymoon 의 onSubmit 에서 부름 — 오류는 throw 하면 그쪽에서 표시)
  function submit(form, editing, ctx) {
    const v = (k) => (form.elements[k] ? form.elements[k].value : "");
    if (editing.budLimit) {
      const n = num(v("limit"));
      if (v("limit").trim() && (n == null || n < 0)) throw err("예산 금액을 숫자로 적어 주세요.", "limit");
      ctx.setInfo({ ...ctx.info(), budgetLimit: n || null });
      return;
    }
    const base = editing.item || {};
    const out = { ...base };
    if (out.source === "sheet") out.source = "sheet-edited";
    out.title = v("title").trim();
    if (!out.title) throw err("경비 항목명을 적어 주세요.", "title");
    out.category = v("category") || "기타";
    out.phase = (form.querySelector('[name="phase"]:checked') || {}).value || (PRE.has(out.category) ? "pre" : "local");
    const amt = num(v("amount"));
    if (amt == null || amt < 0) throw err("금액을 숫자로 적어 주세요.", "amount");
    out.currency = v("currency") || "KRW";
    let krw;
    if (out.currency === "KRW") { krw = Math.round(amt); out.foreignAmount = null; out.fxRate = null; }
    else {
      out.foreignAmount = amt;
      out.fxRate = num(v("fxRate"));
      if (out.fxRate != null && out.fxRate <= 0) throw err("환율을 확인해 주세요.", "fxRate");
      krw = num(v("krw"));
      if (krw == null && out.fxRate != null) krw = Math.round(amt * out.fxRate);
      if (krw != null) krw = Math.round(krw);
    }
    out.status = (form.querySelector('[name="status"]:checked') || {}).value || "planned";
    if (out.status === "paid") {
      out.actual = krw;
      // 예전에 「예상」과 「실제」를 따로 적어 둔 결제 완료 항목은 예상값을 그대로 둠
      out.estimate = base.status === "paid" && num(base.actual) != null && num(base.estimate) != null ? base.estimate : krw;
    } else if (out.status === "partial") {
      const part = num(v("paidPart"));
      if (part == null || part < 0) throw err("이미 결제한 금액을 적어 주세요.", "paidPart");
      if (krw != null && part > krw) throw err("결제한 금액이 전체 금액보다 커요.", "paidPart");
      out.estimate = krw; out.actual = Math.round(part);
    } else { out.estimate = krw; out.actual = null; }
    out.payer = v("payer");
    out.paidAt = v("paidAt");
    out.detail = v("detail").trim();
    ctx.put(out);
  }

  /* ---------- 상호작용 (honeymoon 의 mount 에서 위임) ---------- */
  // 처리했으면 true
  function click(e, ctx) {
    const el = e.target.closest("[data-bf], [data-bcat], [data-bud-add], [data-bud-edit], [data-bud-limit], [data-bud-del]");
    if (!el || !ctx.root.contains(el)) return false;
    const d = el.dataset;
    if (d.bf) { F[d.bf] = F[d.bf] === d.v ? "" : d.v; JJ.router.render(); return true; }
    if (d.bcat) { F.cat = F.cat === d.bcat ? "" : d.bcat; JJ.router.render(); return true; }
    if ("budAdd" in d) { ctx.open(formHtml(ctx, { category: F.cat || "기타" }), { bud: true, item: {} }); return true; }
    if (d.budEdit) { const item = ctx.list("budget").find((x) => x.id === d.budEdit); if (item) ctx.open(formHtml(ctx, item), { bud: true, item }); return true; }
    if ("budLimit" in d) { ctx.open(limitHtml(ctx.info), { bud: true, budLimit: true }); return true; }
    if (d.budDel) {
      if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더 누르면 삭제"; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return true; }
      ctx.remove(d.budDel); ctx.close(); JJ.router.render(); JJ.toast("경비를 삭제했어요.");
      return true;
    }
    return false;
  }
  // 입력 중: 천 단위 쉼표 · 통화/상태에 따라 칸 보이기 · 원화 환산 (처리했으면 true)
  function input(e, root) {
    const t = e.target;
    const form = t.form;
    if (!form || !form.querySelector(".bd-form, [name='limit']")) return false;
    if (t.matches("[data-bud-money]")) {
      const dec = t.inputMode === "decimal";
      const raw = t.value.replace(/[^0-9.]/g, "");
      const [i, ...rest] = raw.split(".");
      const intPart = i ? Number(i).toLocaleString("ko-KR") : "";
      const next = dec && rest.length ? `${intPart || "0"}.${rest.join("").slice(0, 4)}` : intPart;
      if (next !== t.value) { const atEnd = t.selectionStart === t.value.length; t.value = next; if (atEnd) t.setSelectionRange(next.length, next.length); }
      if (t.name === "krw") t.dataset.manual = t.value ? "1" : "";
    }
    if (t.name === "currency") {
      const foreign = t.value !== "KRW";
      form.querySelectorAll("[data-bud-fx]").forEach((x) => { x.hidden = !foreign; });
      const code = form.querySelector("[data-bud-code]"); if (code) code.textContent = t.value;
      const amt = form.elements.amount;
      if (amt) amt.inputMode = foreign ? "decimal" : "numeric";
    }
    if (t.name === "status") { const p = form.querySelector("[data-bud-part]"); if (p) p.hidden = t.value !== "partial"; }
    if (t.name === "category") {
      // 분류를 바꾸면 지출 성격 기본값도 따라감 (사용자가 직접 고르면 그대로)
      const ph = form.querySelector(`[name="phase"][value="${PRE.has(t.value) ? "pre" : "local"}"]`);
      if (ph && !form.dataset.phaseTouched) ph.checked = true;
    }
    if (t.name === "phase") form.dataset.phaseTouched = "1";
    if ((t.name === "amount" || t.name === "fxRate" || t.name === "currency") && form.elements.krw && !form.elements.krw.dataset.manual) {
      const a = num(form.elements.amount.value), r = num(form.elements.fxRate.value);
      form.elements.krw.value = form.elements.currency.value !== "KRW" && a != null && r != null ? Math.round(a * r).toLocaleString("ko-KR") : "";
    }
    return true;
  }
  // 그린 뒤: 막대 · 도넛을 이전 값에서 새 값으로 부드럽게, 도넛 마우스 올림
  function mount(root) {
    const box = root.querySelector(".bd");
    if (!box) return () => {};
    const segs = [...box.querySelectorAll(".bd-seg")];
    const circles = [...box.querySelectorAll(".bd-donut__seg")];
    // 처음 그린 값(이전 값)이 화면에 잡힌 뒤 새 값으로 — 짧은 타이머 (rAF 는 숨은 탭에서 멈춤)
    const t0 = setTimeout(() => {
      segs.forEach((s) => { s.style.width = s.dataset.w + "%"; });
      circles.forEach((c) => { c.setAttribute("stroke-dasharray", `${c.dataset.da} 100`); c.setAttribute("stroke-dashoffset", c.dataset.do); });
      fit();
    }, 30);
    // 막대 안 글자는 공간이 충분할 때만
    const fit = () => segs.forEach((s) => {
      const i = s.querySelector("[data-fit]");
      if (!i) return;
      i.classList.remove("is-short", "is-hidden");
      const room = (s.parentElement.clientWidth * Number(s.dataset.w)) / 100 - 4; // 애니메이션이 끝난 뒤의 너비 기준
      if (i.scrollWidth > room) i.classList.add("is-short"); // 금액 빼고 이름만
      if (i.scrollWidth > room) i.classList.add("is-hidden"); // 그래도 좁으면 글자 없이
      i.classList.add("is-ready");
    });
    prev.bar = {}; segs.forEach((s) => { prev.bar[s.className.match(/bd-seg--(\w+)/)[1]] = Number(s.dataset.w); });
    prev.donut = {}; circles.forEach((c) => { prev.donut[c.dataset.bcat] = { len: c.dataset.da, off: c.dataset.do }; });
    const mid = box.querySelector("[data-donut-mid]");
    const base = mid ? mid.innerHTML : "";
    const over = (e) => {
      const s = e.target.closest && e.target.closest("[data-bcat][data-sum]");
      if (!mid || !s || !box.contains(s)) return;
      mid.innerHTML = `<span>${esc(s.dataset.bcat)}</span><b>${esc(s.dataset.sum)}</b><em>${esc(s.dataset.pct)}</em>`;
      box.querySelectorAll(".bd-donut__seg").forEach((c) => c.classList.toggle("is-hover", c.dataset.bcat === s.dataset.bcat));
    };
    const out = (e) => {
      const s = e.target.closest && e.target.closest("[data-bcat][data-sum]");
      if (!mid || !s) return;
      mid.innerHTML = base;
      box.querySelectorAll(".bd-donut__seg.is-hover").forEach((c) => c.classList.remove("is-hover"));
    };
    box.addEventListener("pointerover", over);
    box.addEventListener("pointerout", out);
    box.addEventListener("focusin", over);
    box.addEventListener("focusout", out);
    window.addEventListener("resize", fit);
    return () => { clearTimeout(t0); window.removeEventListener("resize", fit); };
  }

  return { render, mount, click, input, submit, calc, formHtml };
})();
