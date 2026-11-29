/**
 * 여행 계획 › 신혼여행 › 예산관리 (2차 · 2026-11-29)
 * 하위 페이지 두 개 (주소 sub=overview | plan, 기본 개요)
 *   - 개요: 경비 계획을 자동 집계 · 시각화만 (입력 없음, 예산 설정만)
 *       위 전체 여행 예산(예산 · 예상 지출 · 막대 · 결제 완료/예정/여유) | 아래 35% 항목별 도넛 · 65% 분류별 예상 경비 표
 *   - 경비 계획: 원본 데이터 작성
 *       왼쪽 30% 전체 예상 경비 · 분류 목록(선택 · 추가 · 이름 · 색 · 삭제 · 끌어서 순서) | 오른쪽 70% 선택한 분류의 세부항목 표(칸을 눌러 바로 입력)
 *
 * 데이터 (원본은 travel 의 budget 한 곳 — 개요 · 경비 계획 · 여행 개요가 같은 calc 를 씀)
 *   대분류: 여행 info.budgetCats = [{ id, name, color, order }]
 *     - 아직 저장된 적이 없으면 기본 분류 + 기존 경비의 분류 이름으로 보여 주기만 함 (화면을 여는 것만으로는 저장하지 않음)
 *     - 분류를 처음 고치는(추가 · 이름 · 색 · 순서 · 삭제) 순간 그 목록을 저장. 기본 분류 id 는 "cat:이름" 으로 고정
 *   세부항목: budget 항목 { catId, category(분류 이름 — 다른 메뉴 · 옛 자료 호환), title, estimate(예상 · 원), actual(실제 결제 · 원),
 *              status("planned"|"partial"|"paid", 옛 "unknown" = 예정), currency, foreignAmount, fxRate, payer, paidAt, phase, detail, order,
 *              foodId(맛집탐방) … }
 *     - 분류 찾기: catId → 분류 이름(옛 이름 맞춤) → "cat:이름" → 기타
 *     - 예상 금액과 실제 결제 금액은 따로 — 실제 금액을 적어도 예상 금액은 그대로
 *     - 예상 금액이 비어 있음(null, 「—」)과 0원을 구분
 *   계산
 *     - 예상 경비 = 예상 금액(없으면 실제 금액) 합 → 분류별 표 · 도넛 · 왼쪽 목록
 *     - 결제 금액: 완료 = 실제(없으면 예상) · 부분 = 실제 · 예정 = 0 / 남은 결제: 완료 0 · 부분 예상−실제 · 예정 예상
 *     - 전체 예상 지출 = 결제 금액 + 남은 결제, 예산 여유 = 예산 − 전체 예상 지출
 *     - 외화인데 원화 금액이 없으면(환율 미정) 합계에서 빼고 따로 안내 — 임의 환율을 쓰지 않음
 * 다른 메뉴 연결 (같은 비용을 두 번 세지 않음)
 *   - 일정 · 교통의 budgetId, 맛집탐방의 foodId → 경비 한 건에서만 집계, 표에 「연결」 표시
 *   - 장바구니 「여행 경비에 포함」(inBudget) 상품만 「여행 준비물」 분류에 읽기 전용 줄로 (수정은 준비물 메뉴에서)
 */
JJ.hmBudget = (function () {
  const DEFAULT_CATS = ["항공권", "교통", "숙소", "식비", "관광 및 체험", "쇼핑", "여행 준비물", "기타"];
  const ALIAS = { "관광 및 티켓": "관광 및 체험", "준비물": "여행 준비물" }; // 예전 분류 이름 → 새 이름 (보여 줄 때만)
  const COLOR = { "항공권": "#91ADC7", "숙소": "#E1C88D", "교통": "#A7C1AD", "식비": "#D2AFA8", "관광 및 체험": "#B9AFCD", "쇼핑": "#BFC5C9", "여행 준비물": "#CDBB9A", "여행자보험": "#A3BEC4", "기타": "#D5CDBF" };
  // 새 분류 · 색 바꾸기에 쓰는 저채도 파스텔
  const PALETTE = ["#91ADC7", "#E1C88D", "#A7C1AD", "#D2AFA8", "#B9AFCD", "#BFC5C9", "#CDBB9A", "#A3BEC4", "#D5CDBF", "#C4B5C9", "#B8C7B0", "#D9C2A7", "#AFB9CC", "#C9D3DC"];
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
  const fmt0 = (n) => (n == null ? "" : Math.round(n).toLocaleString("ko-KR"));
  const pctTxt = (p) => (p > 0 && p < 10 ? p.toFixed(1) : (Math.round(p * 10) / 10).toFixed(1).replace(/\.0$/, "")) + "%";
  const aliasName = (n) => ALIAS[n] || n || "기타";
  const payLabel = (k) => (PAY.find(([s]) => s === k) || PAY[0])[1];
  const fullNames = () => (JJ.config.peopleFull || ["김준호", "김조안"]);
  const payers = () => [["", "미정"], ["groom", fullNames()[0]], ["bride", fullNames()[1]], ["both", "공동"]];

  // 화면 상태 (이 기기에서만): 선택한 분류 · 분류 편집 상태 · 입력 중인 금액(합계 미리 반영)
  const S = { trip: "", cat: "", qcat: "", sideTop: 0, renaming: false, colors: false, edits: {}, drafts: {}, down: false, later: false, saving: false, pending: false };
  let prev = { bar: null, donut: {} };
  let C = null; // 지금 그려진 화면의 도구 (honeymoon.js 가 넘김)

  /* ---------- 분류 ---------- */
  function resolve(cats, x, strict) {
    if (x.catId) { const c = cats.find((k) => k.id === x.catId); if (c) return c; }
    const n = aliasName(x.category);
    return cats.find((k) => k.name === n) || cats.find((k) => k.id === "cat:" + n) || (strict ? null : cats.find((k) => k.name === "기타") || cats[0]);
  }
  function catList(ctx) {
    const saved = (ctx.info().budgetCats || []).filter((c) => c && c.id && c.name);
    const out = saved.length ? saved.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map((c) => ({ ...c }))
      : DEFAULT_CATS.map((n, i) => ({ id: "cat:" + n, name: n, order: i + 1 }));
    // 기존 경비의 분류가 목록에 없으면 덧붙임 (사용자 분류를 지우거나 숨기지 않음)
    ctx.list("budget").forEach((x) => {
      if (resolve(out, x, true)) return;
      const n = aliasName(x.category);
      out.push({ id: "cat:" + n, name: n, order: 1000 + out.length });
    });
    if (!saved.length && !out.some((c) => c.name === "기타")) out.push({ id: "cat:기타", name: "기타", order: 2000, auto: true });
    // 색: 저장된 색 → 기본 색 → 아직 안 쓴 파스텔 (순서 · 금액이 바뀌어도 그대로)
    const used = new Set(out.map((c) => c.color).filter(Boolean));
    out.forEach((c, i) => {
      if (c.color) return;
      const want = COLOR[c.name];
      c.color = want && !used.has(want) ? want : PALETTE.find((p) => !used.has(p)) || PALETTE[i % PALETTE.length];
      used.add(c.color);
    });
    return out;
  }
  const strip = (c, i) => ({ id: c.id, name: c.name, color: c.color, order: i + 1 });
  function saveCats(ctx, cats) { ctx.setInfo({ ...ctx.info(), budgetCats: cats.map(strip) }); }

  /* ---------- 계산 (개요 · 경비 계획 · 여행 개요 공통) ---------- */
  function line(o) {
    const est = num(o.estimate), act = num(o.actual);
    const st = o.status === "paid" ? "paid" : o.status === "partial" ? "partial" : "planned";
    const paid = st === "paid" ? (act != null ? act : est || 0) : st === "partial" ? act || 0 : 0;
    const plan = st === "paid" ? paid : Math.max(est != null ? est : act || 0, paid);
    const foreign = !!o.currency && o.currency !== "KRW";
    return { x: o, id: o.id, est, act, st, paid, plan, remain: plan - paid, foreign, noKrw: foreign && est == null && act == null };
  }
  function cartLine(c) {
    const est = num(c.estimate), act = c.bought ? num(c.actual) : null;
    const st = c.bought ? "paid" : "planned";
    const paid = c.bought ? (act != null ? act : est || 0) : 0;
    return { x: c, id: "cart:" + c.id, cartId: c.id, cart: true, est, act, st, paid, remain: c.bought ? 0 : est || 0, plan: c.bought ? paid : est || 0, foreign: false, noKrw: false };
  }
  function calc(ctx) {
    const cats = catList(ctx);
    const prepCat = cats.find((c) => c.id === "cat:여행 준비물") || cats.find((c) => c.name === "여행 준비물") || resolve(cats, { category: "기타" });
    const lines = ctx.list("budget").map((x) => ({ ...line(x), cat: resolve(cats, x).id }))
      .concat(ctx.list("cart").filter((c) => c.inBudget).map((c) => ({ ...cartLine(c), cat: prepCat.id })));
    const sum = (xs, k) => xs.reduce((s, l) => s + (l[k] || 0), 0);
    const per = cats.map((c) => { const xs = lines.filter((l) => l.cat === c.id); return { ...c, lines: xs, n: xs.length, plan: sum(xs, "plan"), paid: sum(xs, "paid"), remain: sum(xs, "remain") }; });
    const paid = sum(lines, "paid"), remain = sum(lines, "remain");
    const limit = num(ctx.info().budgetLimit) || 0;
    const spend = paid + remain;
    return { cats: per, lines, estTotal: sum(lines, "plan"), paid, remain, spend, limit, free: limit ? limit - spend : null, ratio: limit ? (spend / limit) * 100 : null,
      noKrw: lines.filter((l) => l.noKrw).length, nItems: lines.length };
  }

  /* ---------- 화면 ---------- */
  function render(ctx) {
    const q = ctx.params.query || {};
    const sub = q.sub === "plan" ? "plan" : "overview";
    if (S.trip !== ctx.trip) { Object.assign(S, { trip: ctx.trip, cat: "", qcat: "", sideTop: 0, renaming: false, colors: false, edits: {}, drafts: {} }); prev = { bar: null, donut: {} }; }
    if (q.cat && q.cat !== S.qcat) { S.cat = q.cat; S.qcat = q.cat; } // 개요 표에서 고른 분류
    const m = calc(ctx);
    const tabs = `<nav class="bd-subnav l3" aria-label="예산관리 메뉴">${[["overview", "개요"], ["plan", "경비 계획"]].map(([k, l]) => `<a class="bd-subtab${k === sub ? " is-on" : ""}" href="${ctx.link("budget", `&sub=${k}`)}"${k === sub ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
    return `<div class="bd" data-sub="${sub}">${tabs}${sub === "plan" ? plan(ctx, m) : overview(ctx, m)}</div>`;
  }

  /* ----- 개요 ----- */
  function overview(ctx, m) {
    const empty = !m.cats.some((c) => c.n || c.plan);
    return `${top(m)}<div class="bo-grid${empty ? " bo-grid--empty" : ""}">${donut(m)}${table(ctx, m)}</div>`;
  }
  function top(m) {
    const over = m.free != null && m.free < 0;
    const base = Math.max(m.limit, m.spend) || 1;
    const pct = (v) => (v / base) * 100;
    const segs = m.limit ? [["paid", "결제 완료", m.paid], ["plan", "결제 예정", m.remain], ...(over ? [] : [["free", "예산 여유", m.free]])] : [];
    const from = prev.bar || {};
    const bar = m.limit ? `<div class="bd-bar${over ? " is-over" : ""}" role="img" aria-label="결제 완료 ${won(m.paid)}, 결제 예정 ${won(m.remain)}, ${over ? `예산 초과 ${won(-m.free)}` : `예산 여유 ${won(m.free)}`}">
        <span class="bd-bar__track">${segs.map(([k, l, v]) => `<span class="bd-seg bd-seg--${k}" data-w="${pct(v).toFixed(3)}" style="width:${(from[k] != null ? from[k] : 0).toFixed(3)}%"><span class="bd-seg__in" data-fit>${l}</span></span>`).join("")}</span>
        ${over ? `<span class="bd-bar__over" style="left:${pct(m.limit).toFixed(3)}%"></span><span class="bd-bar__limit" style="left:${pct(m.limit).toFixed(3)}%"><em>예산</em></span>` : ""}
      </div>` : `<div class="bd-bar bd-bar--empty"><span>예산을 설정하면 사용 현황이 막대로 보여요</span></div>`;
    const stat = (k, label, v) => `<div class="bd-stat bd-stat--${k}"><dt><i aria-hidden="true"></i>${label}</dt><dd>${v}</dd></div>`;
    return `<section class="bd-top" aria-labelledby="bd-top-t">
      <div class="bd-top__l">
        <h2 class="bd-label" id="bd-top-t">전체 여행 예산</h2>
        <p class="bd-total">${m.limit ? won(m.limit) : `<span class="bd-total__none">미설정</span>`}</p>
      </div>
      <div class="bd-top__r">
        <div class="bd-top__head">
          <p class="bd-spend">전체 예상 지출 <b>${won(m.spend)}</b>${m.limit ? `<span class="bd-spend__sep" aria-hidden="true"></span>예산의 <b class="${over ? "is-over" : ""}">${pctTxt(m.ratio)}</b>` : ""}${m.noKrw ? `<span class="bd-spend__note">환율 미정 외화 ${m.noKrw}건 제외</span>` : ""}</p>
          <button class="bd-btn" type="button" data-bud-limit>예산 설정</button>
        </div>
        ${bar}
        <dl class="bd-stats">
          ${stat("paid", "결제 완료", won(m.paid))}
          ${stat("plan", "결제 예정", won(m.remain))}
          ${m.limit ? (over ? stat("over", "예산 초과", won(-m.free)) : stat("free", "예산 여유", won(m.free))) : stat("free", "예산 여유", "—")}
        </dl>
      </div>
    </section>`;
  }
  // 도넛: 둘레 100 짜리 원(r = 15.9155)에 stroke-dasharray 로 조각. 분류 이름 · 비중은 오른쪽 표에 있으니 반복하지 않음
  function donut(m) {
    const rows = m.cats.filter((c) => c.plan > 0);
    const total = rows.reduce((s, r) => s + r.plan, 0);
    let at = 0;
    const gap = rows.length > 1 ? 0.6 : 0;
    const segs = rows.map((r) => { const len = (r.plan / total) * 100; const s = { ...r, len: Math.max(0.01, len - gap), off: 25 - at, pct: len }; at += len; return s; });
    return `<aside class="bd-ana" aria-labelledby="bd-ana-t">
      <h2 class="bd-h" id="bd-ana-t">항목별 예산</h2>
      <div class="bd-donut${total ? "" : " bd-donut--empty"}" data-donut>
        <svg viewBox="0 0 42 42" aria-hidden="true"><circle class="bd-donut__bg" cx="21" cy="21" r="15.9155"></circle>
        ${segs.map((s) => { const p = prev.donut[s.id]; return `<circle class="bd-donut__seg" cx="21" cy="21" r="15.9155" stroke="${s.color}" data-bcat="${esc(s.id)}" data-name="${esc(s.name)}" data-sum="${won(s.plan)}" data-pct="${pctTxt(s.pct)}" data-da="${s.len.toFixed(3)}" data-do="${s.off.toFixed(3)}" stroke-dasharray="${p ? p.len : 0} 100" stroke-dashoffset="${p ? p.off : s.off.toFixed(3)}"></circle>`; }).join("")}</svg>
        <div class="bd-donut__mid" data-donut-mid aria-live="polite"><span>전체 예상 경비</span><b>${won(total)}</b><em></em></div>
      </div>
    </aside>`;
  }
  function table(ctx, m) {
    const rows = m.cats.filter((c) => c.n || c.plan);
    const href = (c) => ctx.link("budget", `&sub=plan&cat=${encodeURIComponent(c.id)}`);
    return `<section class="bo-sum" aria-labelledby="bo-sum-t">
      <h2 class="bd-h" id="bo-sum-t">분류별 예상 경비</h2>
      ${rows.length ? `<div class="bo-scroll" data-bo-scroll><table class="bo-table">
        <thead><tr><th scope="col">분류</th><th scope="col" class="num">예상 경비</th><th scope="col" class="num">비중</th></tr></thead>
        <tbody>${rows.map((c) => `<tr data-go="${esc(href(c))}" data-bcat="${esc(c.id)}" data-name="${esc(c.name)}" data-sum="${won(c.plan)}" data-pct="${m.estTotal ? pctTxt((c.plan / m.estTotal) * 100) : "0%"}">
          <th scope="row"><a href="${esc(href(c))}"><i style="background:${c.color}" aria-hidden="true"></i>${esc(c.name)}</a></th>
          <td class="num">${won(c.plan)}</td><td class="num">${m.estTotal ? pctTxt((c.plan / m.estTotal) * 100) : "0%"}</td></tr>`).join("")}</tbody>
        <tfoot><tr><th scope="row">합계</th><td class="num">${won(m.estTotal)}</td><td class="num">${m.estTotal ? "100%" : "0%"}</td></tr></tfoot>
      </table></div>` : `<div class="bo-empty"><p>아직 등록된 경비가 없어요.</p><a class="bd-btn bd-btn--blue" href="${ctx.link("budget", "&sub=plan")}">경비 계획 작성하기</a></div>`}
    </section>`;
  }

  /* ----- 경비 계획 ----- */
  function plan(ctx, m) {
    const cats = m.cats;
    if (!cats.some((c) => c.id === S.cat)) S.cat = cats[0].id;
    const cur = cats.find((c) => c.id === S.cat);
    const wide = !window.matchMedia || !window.matchMedia("(max-width: 1099px)").matches;
    const side = `<aside class="bp-side" aria-labelledby="bp-side-t"><div class="bp-side__in">
      <p class="bp-side__label" id="bp-side-t">전체 예상 경비</p>
      <p class="bp-side__total" data-live="est">${won(m.estTotal)}</p>
      <p class="bp-side__meta" data-live="count">${cats.length}개 분류 · ${m.nItems}개 항목</p>
      ${m.noKrw ? `<p class="bd-note">환율 미정 외화 ${m.noKrw}건은 합계에서 빠져 있어요.</p>` : ""}
      <details class="bp-catwrap"${wide ? " open" : ""}>
        <summary class="bp-catsum"><span>분류</span><b><i style="background:${cur.color}" aria-hidden="true"></i>${esc(cur.name)}</b></summary>
        <ol class="bp-cats" role="list" data-bp-list="cats">${cats.map((c) => `<li class="bp-cat${c.id === cur.id ? " is-on" : ""}" data-row="${esc(c.id)}">
          <button class="bp-handle" type="button" data-bp-drag aria-label="${esc(c.name)} 순서 옮기기 (끌거나 위 · 아래 화살표)"></button>
          <button class="bp-cat__btn" type="button" data-bp-cat="${esc(c.id)}" aria-pressed="${c.id === cur.id}"><i style="background:${c.color}" aria-hidden="true"></i><span>${esc(c.name)}</span><b data-live="cat:${esc(c.id)}">${won(c.plan)}</b></button>
        </li>`).join("")}</ol>
        <div class="bp-cat-actions"><button class="bd-btn bp-addcat" type="button" data-bp-cat-add>+ 분류 추가</button><button class="bd-btn bp-delcat" type="button" data-bp-cat-del${cats.length > 1 ? "" : " disabled"}>− 분류 삭제</button></div>
      </details>
    </div></aside>`;
    const lines = cur.lines.filter((l) => !l.cart);
    const linked = cur.lines.filter((l) => l.cart);
    const uses = usesMap(ctx);
    const kind = (S.kind = kindOf(cur)); // 항공권 → 항공사 칸, 숙소 → 숙소 유형 칸
    const extraTh = kind ? `<th scope="col" class="bp-c-extra">${kind === "air" ? "항공사" : "숙소 유형"}</th>` : "";
    const swatches = S.colors ? `<div class="bp-colors" role="group" aria-label="${esc(cur.name)} 색상">${PALETTE.map((p) => `<button type="button" class="bp-swatch${p === cur.color ? " is-on" : ""}" style="background:${p}" data-bp-color="${p}" aria-label="색 ${p}" aria-pressed="${p === cur.color}"></button>`).join("")}</div>` : "";
    const main = `<section class="bp-main" aria-labelledby="bp-title" style="--cat:${cur.color}">
      <div class="bp-head">
        ${S.renaming ? `<label class="visually-hidden" for="bp-rename">분류 이름</label><input class="bp-rename" id="bp-rename" type="text" maxlength="20" value="${esc(cur.name)}" data-bp-rename autocomplete="off">`
          : `<h2 class="bp-title" id="bp-title">${esc(cur.name)}</h2>`}
        <span class="bp-tools">
          <button class="bp-tool" type="button" data-bp-cat-rename>이름 변경</button>
          <button class="bp-tool" type="button" data-bp-cat-color aria-expanded="${S.colors}">색상 변경</button>
        </span>
      </div>
      ${swatches}
      <table class="bp-table bp-table--${kind || "basic"}${kind ? " bp-table--extra" : ""}">
        <thead><tr><th scope="col" class="bp-c-name">세부항목</th>${extraTh}${kind === "air" ? '<th scope="col" class="bp-c-flight">구분</th>' : ""}<th scope="col" class="bp-c-amount">금액(원)</th><th scope="col" class="bp-c-st">상태</th><th scope="col" class="bp-c-act">관리</th></tr></thead>
        <tbody data-bp-list="items">${lines.map((l) => rowHtml(l, uses, kind)).join("")}${S.drafts[cur.id] ? rowHtml(draftLine(S.drafts[cur.id]), null, kind, S.drafts[cur.id]) : ""}</tbody>
        ${linked.length ? `<tbody class="bp-linked">${linked.map((l) => cartRow(l, kind)).join("")}</tbody>` : ""}
      </table>
      ${lines.length || linked.length || S.drafts[cur.id] ? "" : `<p class="bd-empty bp-empty">아직 세부항목이 없어요. 아래에서 바로 적어 보세요.</p>`}
      <button class="bd-btn bp-additem" type="button" data-bp-item-add>+ 세부항목 추가</button>
      <div class="bp-subtotal">
        <span class="bp-subtotal__name">${esc(cur.name)} 소계</span>
        <span>합계 <b data-live="sub-plan">${won(cur.plan)}</b></span>
        <span>결제 <b data-live="sub-paid">${won(cur.paid)}</b></span>
        <span>남은 결제 <b data-live="sub-remain">${won(cur.remain)}</b></span>
      </div>
    </section>`;
    return `<div class="bp-grid">${side}${main}</div>`;
  }
  function usesMap(ctx) {
    const u = {};
    ctx.list("schedule").forEach((s) => { if (s.budgetId) (u[s.budgetId] = u[s.budgetId] || new Set()).add("일정"); });
    ctx.list("transport").forEach((t) => { if (t.budgetId) (u[t.budgetId] = u[t.budgetId] || new Set()).add("교통"); });
    return u;
  }
  /* ----- 항공권 · 숙소 전용 칸 ----- */
  const STAY = [["hotel", "호텔"], ["resort", "리조트"], ["airbnb", "에어비앤비"], ["other", "기타"]];
  // 유형 아이콘: 호텔 · 리조트는 검은 외곽선 + 노란 포인트, 에어비앤비는 공식 Bélo 심벌(airbnb.com · 코럴 #FF5A5F)
  const svg = (body) => `<svg class="stay-i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#1B1B1B" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const STAY_ICON = {
    hotel: svg('<path d="M3 5v14M3 16h18M21 19v-5.2a2.3 2.3 0 0 0-2.3-2.3H3"/><rect x="5.4" y="7.6" width="6.4" height="3.9" rx="1.5" fill="#F9CC46"/>'),
    resort: svg('<path d="M3.2 12.2a8.8 8.8 0 0 1 17.6 0z" fill="#FFFFFF"/><path d="M8.6 12.2c0-4 1.4-8.8 3.4-8.8s3.4 4.8 3.4 8.8z" fill="#F9CC46"/><path d="M12 12.2V20M7.5 20.5h9"/>'),
    airbnb: '<svg class="stay-i" viewBox="0 0 24 24" aria-hidden="true" fill="#FF5A5F"><path d="M12.001 18.275c-1.353-1.697-2.148-3.184-2.413-4.457-.263-1.027-.16-1.848.291-2.465.477-.71 1.188-1.056 2.121-1.056s1.643.345 2.12 1.063c.446.61.558 1.432.286 2.465-.291 1.298-1.085 2.785-2.412 4.458zm9.601 1.14c-.185 1.246-1.034 2.28-2.2 2.783-2.253.98-4.483-.583-6.392-2.704 3.157-3.951 3.74-7.028 2.385-9.018-.795-1.14-1.933-1.695-3.394-1.695-2.944 0-4.563 2.49-3.927 5.382.37 1.565 1.352 3.343 2.917 5.332-.98 1.085-1.91 1.856-2.732 2.333-.636.344-1.245.558-1.828.609-2.679.399-4.778-2.2-3.825-4.88.132-.345.395-.98.845-1.961l.025-.053c1.464-3.178 3.242-6.79 5.285-10.795l.053-.132.58-1.116c.45-.822.635-1.19 1.351-1.643.346-.21.77-.315 1.246-.315.954 0 1.698.558 2.016 1.007.158.239.345.557.582.953l.558 1.089.08.159c2.041 4.004 3.821 7.608 5.279 10.794l.026.025.533 1.22.318.764c.243.613.294 1.222.213 1.858zm1.22-2.39c-.186-.583-.505-1.271-.9-2.094v-.03c-1.889-4.006-3.642-7.608-5.307-10.844l-.111-.163C15.317 1.461 14.468 0 12.001 0c-2.44 0-3.476 1.695-4.535 3.898l-.081.16c-1.669 3.236-3.421 6.843-5.303 10.847v.053l-.559 1.22c-.21.504-.317.768-.345.847C-.172 20.74 2.611 24 5.98 24c.027 0 .132 0 .265-.027h.372c1.75-.213 3.554-1.325 5.384-3.317 1.829 1.989 3.635 3.104 5.382 3.317h.372c.133.027.239.027.265.027 3.37.003 6.152-3.261 4.802-6.975z"/></svg>',
  };
  const kindOf = (c) => (!c ? "" : c.id === "cat:항공권" ? "air" : c.id === "cat:숙소" || c.name === "숙소" ? "stay" : "");
  const stayLabel = (x) => (x.stayType === "other" ? x.stayTypeEtc || "기타" : (STAY.find(([k]) => k === x.stayType) || ["", ""])[1]);
  // 항공사 로고 (못 불러오면 mount 에서 코드 글자로 바꿈)
  const logoHtml = (code) => `<span class="bp-logo" data-logo>${code ? `<img src="${esc(JJ.airlines.logo(code))}" alt="" loading="lazy" data-code="${esc(code)}">` : ""}</span>`;
  /* ----- 세부항목 한 줄 (조회 ↔ 편집) -----
     조회 상태가 기본. 「수정」을 누른 줄만 S.edits[id], 새 줄은 S.drafts[분류 id] 에 입력 중인 값을 담아 두고 「저장」을 눌러야 저장 · 집계.
     (화면을 다시 그리거나 다른 분류에 다녀와도 입력 중인 값은 남음) */
  const FLIGHT_TYPES = [["", "미선택"], ["round", "왕복"], ["oneway", "편도"], ["multi", "다구간"]];
  const flightLabel = (k) => (FLIGHT_TYPES.find(([t]) => t === (k || "")) || FLIGHT_TYPES[0])[1];
  // 상세 양식용 (표에서는 선택 메뉴)
  function flightSelect(item, attr) {
    return `<select class="bp-sel bp-flight" ${attr} aria-label="항공권 여정 구분">${FLIGHT_TYPES.map(([key, name]) => `<option value="${key}"${key === (item.flightType || "") ? " selected" : ""}>${name}</option>`).join("")}</select>`;
  }
  const shownAmt = (l) => (l.st === "paid" ? (l.act != null ? l.act : l.est) : l.est);
  const valsOf = (x) => ({ title: x.title || "", amount: fmt0(shownAmt(line(x))), airline: x.airline || "", airlineCode: x.airlineCode || "", flightType: x.flightType || "", stayType: x.stayType || "", stayTypeEtc: x.stayTypeEtc || "" });
  const newVals = () => ({ title: "", amount: "", airline: "", airlineCode: "", flightType: "", stayType: "", stayTypeEtc: "", status: "planned", actual: null });
  // 줄의 키: 저장된 항목은 id, 새 줄은 "new"
  const valsFor = (key) => (key === "new" ? S.drafts[S.cat] : S.edits[key]);
  const draftLine = (v) => line({ status: v.status, estimate: num(v.amount), actual: v.status === "paid" ? num(v.amount) : v.actual });

  function ddButton(field, label, html, cls) {
    return `<button type="button" class="bp-dd ${cls || ""}" data-bp-dd="${field}" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)}">${html}<i class="bp-caret" aria-hidden="true"></i></button>`;
  }
  const stayHtml = (k, text) => `${STAY_ICON[k] || ""}<span>${esc(text)}</span>`;
  function extraCell(kind, x, v) {
    if (kind === "air") {
      const code = v ? v.airlineCode : x.airlineCode || "";
      return `<td class="bp-c-extra" data-label="항공사"><div class="bp-air">${logoHtml(code)}${v
        ? `<input class="bp-in bp-in--air" type="text" data-f="airline" data-code="${esc(code)}" value="${esc(v.airline)}" maxlength="40" placeholder="항공사" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-label="항공사" autocomplete="off"><ul class="bp-sugg" role="listbox" hidden></ul>`
        : `<span class="bp-val">${esc(x.airline) || "—"}</span>`}</div></td>`;
    }
    if (kind === "stay") {
      if (!v) return `<td class="bp-c-extra" data-label="숙소 유형"><span class="bp-stayv">${x.stayType ? stayHtml(x.stayType, stayLabel(x)) : "—"}</span></td>`;
      return `<td class="bp-c-extra" data-label="숙소 유형"><div class="bp-stay">${ddButton("stayType", "숙소 유형", v.stayType ? stayHtml(v.stayType, stayLabel({ stayType: v.stayType })) : "<span>선택</span>")}${v.stayType === "other" ? `<input class="bp-in bp-in--etc" type="text" data-f="stayTypeEtc" value="${esc(v.stayTypeEtc)}" maxlength="30" placeholder="직접 입력" aria-label="숙소 유형 직접 입력" autocomplete="off">` : ""}</div></td>`;
    }
    return "";
  }
  // 결제 상태: 저장된 줄에서도 바로 바꿈. 부분 결제면 아래에 누적 결제 금액
  function statusCell(l, label) {
    return `<td class="bp-c-st" data-label="상태"><button type="button" class="bp-st bp-st--${l.st}" data-bp-st aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)} 결제 상태 ${payLabel(l.st)}">${payLabel(l.st)}<i class="bp-caret" aria-hidden="true"></i></button>${l.st === "partial" ? `<small class="bp-paid">${won(l.paid)} 결제</small>` : ""}</td>`;
  }
  const acts = (first, label) => `<td class="bp-c-act"><span class="bp-acts">${first}<button type="button" class="bp-act bp-act--del" data-bp-row-del aria-label="${esc(label)} 삭제">삭제</button></span></td>`;
  function rowHtml(l, uses, kind, draft) {
    const x = l.x || {}, v = draft || S.edits[x.id] || null, title = x.title || "";
    const meta = draft ? "" : [
      l.foreign && x.foreignAmount != null ? `${fmt(x.foreignAmount)} ${x.currency}${x.fxRate ? ` · 환율 ${fmt(x.fxRate)}` : " · 환율 미정"}` : "",
      uses && uses[x.id] ? `${[...uses[x.id]].join(" · ")} 연결` : "",
      x.foodId ? "맛집탐방 연결" : "",
    ].filter(Boolean).join(" · ");
    const label = title || "새 항목";
    const amt = shownAmt(l);
    return `<tr class="bp-row${v ? " is-edit" : ""}" data-row="${esc(draft ? "" : x.id)}" data-key="${esc(draft ? "new" : x.id)}"${v ? "" : ` data-bud-row tabindex="0" aria-label="${esc(title)} 상세 보기"`}>
      <td class="bp-c-name"><button class="bp-handle" type="button" data-bp-drag aria-label="${esc(label)} 순서 옮기기 (끌거나 위 · 아래 화살표)"${draft ? " hidden" : ""}></button>
        <span class="bp-name">${v ? `<input class="bp-in" type="text" data-f="title" value="${esc(v.title)}" maxlength="80" placeholder="세부항목 이름" aria-label="세부항목명" autocomplete="off">` : `<span class="bp-val bp-val--t">${esc(title)}</span>`}${meta ? `<span class="bp-meta">${esc(meta)}</span>` : ""}</span></td>
      ${extraCell(kind, x, v)}
      ${kind === "air" ? `<td class="bp-c-flight" data-label="구분">${v ? ddButton("flightType", "항공권 여정 구분", `<span>${flightLabel(v.flightType)}</span>`) : `<span class="bp-val">${x.flightType ? flightLabel(x.flightType) : "—"}</span>`}</td>` : ""}
      <td class="bp-c-amount" data-label="금액(원)">${v ? `<input class="bp-in bp-in--num" type="text" inputmode="numeric" data-f="amount" value="${esc(v.amount)}" placeholder="금액" aria-label="금액(원)" autocomplete="off">` : `<span class="bp-val">${l.noKrw ? "환율 미정" : fmt0(amt) || "—"}</span>`}</td>
      ${statusCell(l, label)}
      ${acts(v ? `<button type="button" class="bp-act bp-act--save" data-bp-row-save aria-label="${esc(label)} 저장">저장</button>` : `<button type="button" class="bp-act" data-bp-row-edit aria-label="${esc(label)} 수정">수정</button>`, label)}
    </tr>`;
  }
  // 장바구니에서 「경비에 포함」한 상품 (내용 · 결제 여부는 준비물 메뉴에서 고침. 삭제는 경비에서만 빼고 원본은 남김)
  function cartRow(l, kind) {
    const x = l.x;
    return `<tr class="bp-row bp-row--linked" data-row="${esc(l.id)}" data-key="${esc(l.id)}">
      <td class="bp-c-name"><span class="bp-name"><button class="bp-linked-name" type="button" data-edit="cart" data-id="${esc(l.cartId)}">${esc(x.name)}</button><span class="bp-meta">준비물 · 장바구니 연결</span></span></td>
      ${kind ? `<td class="bp-c-extra"></td>` : ""}
      ${kind === "air" ? '<td class="bp-c-flight"></td>' : ""}
      <td class="bp-c-amount" data-label="금액(원)"><span class="bp-val">${fmt0(l.st === "paid" ? (l.act ?? l.est) : l.est) || "—"}</span></td>
      <td class="bp-c-st" data-label="상태"><span class="bp-st bp-st--${l.st} bp-st--fix">${payLabel(l.st)}</span></td>
      ${acts(`<button type="button" class="bp-act" data-edit="cart" data-id="${esc(l.cartId)}" aria-label="${esc(x.name)} 수정">수정</button>`, x.name)}
    </tr>`;
  }

  /* ---------- 상세 양식 (통화 · 결제자 · 메모 · 분류 이동 · 삭제) ---------- */
  function tripCurrencies(info) {
    const i = info();
    const codes = [...(i.countries || []).map((c) => c.code), ...(i.cityList || []).map((c) => c.country)].filter(Boolean);
    return [...new Set(codes.map((c) => CC[c]).filter((c) => c && c !== "KRW"))];
  }
  function currencyOptions(info, cur) {
    const trip = tripCurrencies(info);
    const main = ["KRW", ...trip, ...["JPY", "EUR", "USD"].filter((c) => !trip.includes(c))];
    const rest = Object.keys(CUR).filter((c) => !main.includes(c));
    if (cur && !CUR[cur] && !main.includes(cur)) main.push(cur);
    const opt = (c) => `<option value="${esc(c)}"${c === cur ? " selected" : ""}>${esc(c)} · ${esc(CUR[c] || c)}</option>`;
    return `${main.map(opt).join("")}<optgroup label="기타 통화">${rest.map(opt).join("")}</optgroup>`;
  }
  function formHtml(ctx, item, requestedStatus) {
    const x = item || {};
    const cats = catList(ctx);
    const cat = resolve(cats, x);
    const cur = x.currency || "KRW";
    const l = line(x);
    const phase = x.phase === "pre" || x.phase === "local" ? x.phase : PRE.has(cat.name) ? "pre" : "local";
    const amt = cur === "KRW" ? l.est : num(x.foreignAmount);
    const radios = (name, opts, val) => `<div class="bd-seg-in" role="radiogroup">${opts.map(([k, lb]) => `<label><input type="radio" name="${name}" value="${k}"${k === val ? " checked" : ""}><span>${lb}</span></label>`).join("")}</div>`;
    const uses = [...ctx.list("schedule").filter((s) => x.id && s.budgetId === x.id).map((s) => `일정 · ${s.title}`), ...ctx.list("transport").filter((t) => x.id && t.budgetId === x.id).map((t) => `교통 · ${t.title || ""}`), ...(x.foodId ? ["맛집탐방"] : [])];
    return `<div class="hm-form__head"><strong>${x.id ? "세부항목 상세" : "세부항목 추가"}</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid bd-form">
        <div class="field"><label class="field__label" for="bdf-cat">분류</label><select class="input" id="bdf-cat" name="catId">${cats.map((c) => `<option value="${esc(c.id)}"${c.id === cat.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
        <div class="field"><label class="field__label" for="bdf-title">세부항목명<span class="req" aria-hidden="true">*</span></label><input class="input" id="bdf-title" name="title" type="text" maxlength="80" value="${esc(x.title)}" required aria-required="true" autocomplete="off"></div>
        ${kindOf(cat) === "air" ? `<div class="field"><label class="field__label" for="bdf-air">항공사</label><input class="input" id="bdf-air" name="airline" type="text" maxlength="40" value="${esc(x.airline || "")}" list="bdf-air-list" autocomplete="off"><datalist id="bdf-air-list">${JJ.airlines.LIST.map((a) => `<option value="${esc(a.ko)}">${esc(a.en)} · ${a.code}</option>`).join("")}</datalist></div>` : ""}
        ${kindOf(cat) === "stay" ? `<div class="field"><label class="field__label" for="bdf-stay">숙소 유형</label><select class="input" id="bdf-stay" name="stayType"><option value="">선택 안 함</option>${STAY.map(([k, l]) => `<option value="${k}"${k === x.stayType ? " selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label class="field__label" for="bdf-stayetc">숙소 유형 직접 입력 (기타)</label><input class="input" id="bdf-stayetc" name="stayTypeEtc" type="text" maxlength="30" value="${esc(x.stayTypeEtc || "")}" autocomplete="off"></div>` : ""}
        <div class="field hm-form__wide"><span class="field__label">지출 성격</span>${radios("phase", PHASES, phase)}</div>
        ${kindOf(cat)==="air" ? `<div class="field"><label class="field__label">여정 구분</label>${flightSelect(x,'name="flightType"')}</div>` : ""}
        <div class="field"><label class="field__label" for="bdf-amt">예상 금액</label><input class="input bd-num" id="bdf-amt" name="amount" type="text" inputmode="${cur === "KRW" ? "numeric" : "decimal"}" value="${esc(fmt(amt, cur === "KRW" ? 0 : 2))}" autocomplete="off" data-bud-money></div>
        <div class="field"><label class="field__label" for="bdf-cur">통화</label><select class="input" id="bdf-cur" name="currency" data-bud-cur>${currencyOptions(ctx.info, cur)}</select></div>
        <div class="field" data-bud-fx${cur === "KRW" ? " hidden" : ""}><label class="field__label" for="bdf-fx">적용 환율 (1 <span data-bud-code>${esc(cur)}</span> = ? 원)</label><input class="input bd-num" id="bdf-fx" name="fxRate" type="text" inputmode="decimal" value="${esc(fmt(x.fxRate, 4))}" autocomplete="off" data-bud-money></div>
        <div class="field" data-bud-fx${cur === "KRW" ? " hidden" : ""}><label class="field__label" for="bdf-krw">원화 환산 예상 금액(원)</label><input class="input bd-num" id="bdf-krw" name="krw" type="text" inputmode="numeric" value="${cur === "KRW" ? "" : esc(fmt0(l.est))}" autocomplete="off" data-bud-money></div>
        <p class="hm-meta hm-form__wide" data-bud-fx${cur === "KRW" ? " hidden" : ""}>환율은 직접 적어요. 확인하지 못했으면 비워 두세요 — 원화 금액이 「환율 미정」으로 남고 합계에서 빠져요. 이미 저장된 환율은 자동으로 바뀌지 않아요.</p>
        <div class="field hm-form__wide"><span class="field__label">결제 상태</span>${radios("status", PAY, requestedStatus || l.st)}</div>
        <div class="field"><label class="field__label" for="bdf-act">실제 결제 금액(원)</label><input class="input bd-num" id="bdf-act" name="actual" type="text" inputmode="numeric" value="${esc(fmt0(l.act))}" autocomplete="off" data-bud-money></div>
        <div class="field"><label class="field__label" for="bdf-payer">결제자</label><select class="input" id="bdf-payer" name="payer">${payers().map(([k, lb]) => `<option value="${k}"${(x.payer || "") === k ? " selected" : ""}>${esc(lb)}</option>`).join("")}</select></div>
        <div class="field"><label class="field__label" for="bdf-date">결제일 · 결제 예정일</label><input class="input" id="bdf-date" name="paidAt" type="date" value="${esc(x.paidAt)}"></div>
        <div class="field hm-form__wide"><label class="field__label" for="bdf-memo">메모</label><textarea class="textarea textarea--sm" id="bdf-memo" name="detail" maxlength="4000">${esc(x.detail)}</textarea></div>
        ${x.note ? `<p class="hm-meta hm-form__wide">비고 · ${esc(x.note)}</p>` : ""}
        ${uses.length ? `<p class="hm-meta hm-form__wide">연결된 곳 · ${uses.map(esc).join(", ")} (금액은 이 항목에서 한 번만 집계)</p>` : ""}
      </div>
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot bd-form__foot">${x.id ? `<button class="hm-act hm-act--del" type="button" data-bud-del="${esc(x.id)}">삭제</button>` : ""}<button class="btn btn--primary btn--sm" type="submit">저장</button></div>`;
  }
  function limitHtml(info) {
    const v = num(info().budgetLimit);
    return `<div class="hm-form__head"><strong>예산 설정</strong><button class="hm-act" type="button" data-form-close>닫기</button></div>
      <div class="hm-form__grid"><div class="field"><label class="field__label" for="bdf-limit">전체 여행 예산(원)</label><input class="input bd-num" id="bdf-limit" name="limit" type="text" inputmode="numeric" value="${esc(fmt0(v))}" autocomplete="off" placeholder="예: 10,000,000" data-bud-money></div></div>
      <p class="hm-meta">비우고 저장하면 예산이 「미설정」으로 돌아가요.</p>
      <p class="field__error" data-form-error role="alert"></p>
      <div class="hm-form__foot"><button class="btn btn--primary btn--sm" type="submit">저장</button></div>`;
  }

  const err = (msg, field) => Object.assign(new Error(msg), { field });
  // 상세 양식 저장 (honeymoon 의 onSubmit 에서 부름 — 오류는 throw 하면 그쪽에서 표시)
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
    if (!out.title) throw err("세부항목명을 적어 주세요.", "title");
    const cats = catList(ctx);
    const cat = cats.find((c) => c.id === v("catId")) || resolve(cats, base);
    out.catId = cat.id; out.category = cat.name;
    out.phase = (form.querySelector('[name="phase"]:checked') || {}).value || (PRE.has(cat.name) ? "pre" : "local");
    const amt = num(v("amount"));
    if (v("amount").trim() && (amt == null || amt < 0)) throw err("예상 금액을 숫자로 적어 주세요.", "amount");
    out.currency = v("currency") || "KRW";
    if (out.currency === "KRW") { out.estimate = amt == null ? null : Math.round(amt); out.foreignAmount = null; out.fxRate = null; }
    else {
      out.foreignAmount = amt;
      out.fxRate = num(v("fxRate"));
      if (out.fxRate != null && out.fxRate <= 0) throw err("환율을 확인해 주세요.", "fxRate");
      let krw = num(v("krw"));
      if (krw == null && out.fxRate != null && amt != null) krw = amt * out.fxRate;
      out.estimate = krw == null ? null : Math.round(krw);
    }
    const act = num(v("actual"));
    if (v("actual").trim() && (act == null || act < 0)) throw err("실제 결제 금액을 숫자로 적어 주세요.", "actual");
    out.actual = act == null ? null : Math.round(act);
    out.status = (form.querySelector('[name="status"]:checked') || {}).value || "planned";
    if (out.status === "paid" && out.actual == null && base.status !== "paid") throw err("결제 완료로 바꾸려면 실제 결제 금액을 확인해 주세요.", "actual");
    if (out.status === "partial" && out.actual == null) throw err("부분 결제는 실제 결제한 금액을 적어 주세요.", "actual");
    out.payer = v("payer");
    out.paidAt = v("paidAt");
    out.detail = v("detail").trim();
    if (form.elements.airline) { out.airline = v("airline").trim(); const hit = JJ.airlines.find(out.airline); out.airlineCode = hit ? hit.code : ""; }
    if (form.elements.flightType) out.flightType = v("flightType");
    if (form.elements.stayType) { out.stayType = v("stayType"); out.stayTypeEtc = out.stayType === "other" ? v("stayTypeEtc").trim() : ""; }
    ctx.put(out);
    S.cat = cat.id;
  }

  /* ---------- 세부항목 저장 · 수정 · 삭제 ---------- */
  const itemOf = (ctx, id) => ctx.list("budget").find((x) => x.id === id) || null;
  const cellOf = (root, key, sel) => root.querySelector(`tr[data-key="${CSS.escape(key)}"] ${sel}`);
  function redraw(root, key, sel) {
    JJ.router.render();
    const e = sel && cellOf(root, key, sel);
    if (e) { e.focus({ preventScroll: true }); if (e.select) e.select(); }
  }
  // 저장하는 동안 동기화가 화면을 두 번 그리지 않게 묶고, 끝나면 한 번만
  function commit(ctx, fn, key, sel) {
    S.saving = true;
    try { fn(); } finally { S.saving = false; S.pending = false; }
    redraw(ctx.root, key, sel);
  }
  function bad(ctx, key, field, msg) {
    JJ.toast(msg);
    const e = cellOf(ctx.root, key, `[data-f="${field}"]`);
    if (e) { e.setAttribute("aria-invalid", "true"); e.focus(); }
  }
  function saveRow(ctx, key) {
    const v = valsFor(key);
    if (!v) return;
    const isNew = key === "new", base = isNew ? {} : itemOf(ctx, key);
    if (!base) { delete S.edits[key]; JJ.toast("이미 삭제된 항목이에요."); JJ.router.render(); return; }
    const title = v.title.trim(), amt = num(v.amount);
    if (!title) return bad(ctx, key, "title", "세부항목 이름을 적어 주세요.");
    if (v.amount.trim() && (amt == null || amt < 0)) return bad(ctx, key, "amount", "금액을 숫자로 적어 주세요.");
    const cats = catList(ctx), cat = cats.find((c) => c.id === S.cat) || cats[0], kind = kindOf(cat);
    const next = isNew ? { catId: cat.id, category: cat.name, currency: "KRW", phase: PRE.has(cat.name) ? "pre" : "local", payer: "", paidAt: "", detail: "", status: "planned", actual: null } : { ...base };
    next.title = title;
    if (kind === "air") { next.airline = v.airline.trim(); next.airlineCode = v.airlineCode || ""; next.flightType = v.flightType; }
    if (kind === "stay") { next.stayType = v.stayType; next.stayTypeEtc = v.stayType === "other" ? v.stayTypeEtc.trim() : ""; }
    const st = isNew ? v.status : line(base).st, paid = isNew ? v.actual || 0 : line(base).paid;
    if (st === "paid") { // 결제 완료: 적은 금액이 곧 결제 금액 (따로 적어 둔 예상 금액은 그대로)
      if (amt == null) return bad(ctx, key, "amount", "결제 완료 항목은 금액을 적어 주세요.");
      next.status = "paid"; next.actual = Math.round(amt);
      if (isNew || num(base.estimate) == null) next.estimate = Math.round(amt);
    } else if (st === "partial") {
      if (amt == null || amt < paid) return bad(ctx, key, "amount", `이미 결제한 ${won(paid)}보다 작게 적을 수 없어요.`);
      next.estimate = Math.round(amt); next.actual = paid; next.status = Math.round(amt) === paid ? "paid" : "partial";
    } else { next.status = "planned"; next.estimate = amt == null ? null : Math.round(amt); }
    if (next.source === "sheet") next.source = "sheet-edited";
    let id = key;
    commit(ctx, () => {
      const saved = ctx.put(next);
      id = saved.id;
      if (isNew) delete S.drafts[S.cat]; else delete S.edits[key];
    }, id, null);
    const b = isNew ? ctx.root.querySelector("[data-bp-item-add]") : cellOf(ctx.root, id, "[data-bp-row-edit]");
    if (b) b.focus({ preventScroll: true });
    JJ.toast("저장했어요.");
  }
  function cancelRow(ctx, key) {
    if (key === "new") { delete S.drafts[S.cat]; redraw(ctx.root); return; }
    delete S.edits[key];
    redraw(ctx.root, key, "[data-bp-row-edit]");
  }
  // 저장된 항목: 확인 후 삭제 + 실행 취소 (분류 삭제처럼 지우지 않고 trash 표시로 숨김)
  function deleteItem(trip, id) {
    const ctx = tripCtx(trip), cart = id.startsWith("cart:");
    const find = () => (cart ? ctx.list("cart").find((c) => "cart:" + c.id === id) : itemOf(ctx, id));
    const x = find();
    if (!x) return;
    const name = x.title || x.name || "이름 없는 항목";
    const dlg = JJ.overlay.dialog("bc bc--del", "bc-item-t", `<div class="bc-head"><h2 id="bc-item-t">세부항목 삭제</h2><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
      <p><b>‘${esc(name)}’</b> 항목을 ${cart ? "여행 경비에서 뺄까요?" : "삭제할까요?"}</p>${cart ? `<p class="bc-sub">준비물의 장바구니에는 그대로 남습니다.</p>` : ""}
      <div class="bc-foot"><button class="bd-btn" type="button" data-close autofocus>취소</button><button class="bd-btn bc-danger" type="button" data-go>삭제</button></div>`);
    dlg.querySelector("[data-go]").addEventListener("click", () => {
      dlg.close();
      const now = find();
      if (!now) return;
      delete S.edits[id];
      const put = (gone) => ctx.bulk([cart ? { coll: "cart", item: { ...(find() || now), inBudget: !gone } } : { coll: "budget", item: { ...now, trash: gone ? { item: true, at: new Date().toISOString() } : null } }]);
      put(true);
      JJ.router.render();
      undoToast(`‘${name}’ 항목이 삭제되었습니다.`, () => { put(false); JJ.router.render(); JJ.toast(`「${name}」 항목을 되돌렸어요.`); });
    });
  }

  /* ---------- 결제 상태 ---------- */
  // 항목 전체 금액 (결제 완료였다면 예상 금액, 없으면 결제한 금액)
  const totalOf = (l) => (l.est != null ? l.est : l.act);
  function statusMenu(ctx, btn) {
    const key = btn.closest("tr").dataset.key;
    const l = key === "new" ? draftLine(valsFor("new")) : line(itemOf(ctx, key));
    JJ.overlay.menu(btn, {
      items: PAY.map(([k, name]) => ({ value: k, on: k === l.st, cls: "dd__item--st", html: `<span class="bp-st bp-st--${k} bp-st--fix">${name}</span><em aria-hidden="true"></em>` })),
      onPick: (k) => setStatus(ctx, key, k),
    });
  }
  function setStatus(ctx, key, k) {
    const isNew = key === "new", v = isNew ? valsFor("new") : null, x = isNew ? null : itemOf(ctx, key);
    if (isNew ? !v : !x) return;
    const l = isNew ? draftLine(v) : line(x), total = totalOf(l);
    if (k === l.st && k !== "partial") return;
    if (k === "planned") return applyPay(ctx, key, { status: "planned", estimate: total, actual: null });
    if (total == null || total <= 0) return JJ.toast("금액을 먼저 저장해 주세요.");
    if (k === "paid") return applyPay(ctx, key, { status: "paid", estimate: total, actual: total });
    payDialog(ctx, key);
  }
  function applyPay(ctx, key, p) {
    if (key === "new") {
      const v = valsFor("new");
      if (!v) return;
      Object.assign(v, { status: p.status, actual: p.actual });
      return redraw(ctx.root, key, "[data-bp-st]");
    }
    const x = itemOf(ctx, key);
    if (!x) return;
    const next = { ...x, ...p };
    if (next.source === "sheet") next.source = "sheet-edited";
    commit(ctx, () => ctx.put(next), key, "[data-bp-st]");
  }
  // 부분 결제: 이번에 결제한 금액을 더함. 다 채우면 결제 완료
  function payDialog(ctx, key) {
    const read = () => {
      const v = key === "new" ? valsFor("new") : null, x = key === "new" ? null : itemOf(ctx, key);
      if (!v && !x) return null;
      const l = v ? draftLine(v) : line(x), total = totalOf(l) || 0, paid = l.st === "partial" ? l.paid : 0;
      return { name: (v ? v.title.trim() : x.title) || "새 항목", total, paid, left: total - paid };
    };
    let m = read();
    if (!m) return;
    if (m.left <= 0) return JJ.toast("남은 결제 금액이 없어요. 「결제 완료」를 선택해 주세요.");
    const info = () => `<div><dt>총 금액</dt><dd>${won(m.total)}</dd></div><div><dt>기존 결제 금액</dt><dd>${won(m.paid)}</dd></div><div><dt>남은 결제 금액</dt><dd>${won(m.left)}</dd></div>`;
    const dlg = JJ.overlay.dialog("bc bc--pay", "bc-pay-t", `<div class="bc-head"><div><h2 id="bc-pay-t">부분 결제</h2><p>${esc(m.name)}</p></div><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
      <dl class="bc-info" data-info>${info()}</dl>
      <label class="bc-lab" for="bc-pay">이번에 결제한 금액</label>
      <div class="bc-won"><input id="bc-pay" type="text" inputmode="numeric" autocomplete="off" placeholder="0" aria-describedby="bc-pay-e"><span aria-hidden="true">원</span></div>
      <p class="bc-err" id="bc-pay-e" role="alert" data-err></p>
      <p class="bc-after"><span>결제 후 남은 금액</span><b data-after>${won(m.left)}</b></p>
      <div class="bc-foot"><button class="bd-btn" type="button" data-close>취소</button><button class="bd-btn bc-go" type="button" data-go disabled>저장</button></div>`);
    const $ = (s) => dlg.querySelector(s), inp = $("#bc-pay");
    const check = () => {
      const n = num(inp.value) || 0, over = n > m.left;
      $("[data-after]").textContent = over ? "—" : won(m.left - n);
      $("[data-err]").textContent = over ? `남은 결제 금액 ${won(m.left)}을 넘을 수 없어요.` : inp.value && n <= 0 ? "0원보다 큰 금액을 적어 주세요." : "";
      $("[data-go]").disabled = over || n <= 0;
      return over || n <= 0 ? 0 : n;
    };
    const save = () => {
      const now = read();
      if (!now) { dlg.close(); JJ.toast("이미 삭제된 항목이에요."); return; }
      if (now.total !== m.total || now.paid !== m.paid) { m = now; $("[data-info]").innerHTML = info(); check(); JJ.toast("금액이 바뀌었어요. 다시 확인해 주세요."); return; }
      const n = check();
      if (!n) return;
      dlg.close();
      const paid = m.paid + n;
      applyPay(ctx, key, { status: paid === m.total ? "paid" : "partial", estimate: m.total, actual: paid });
      JJ.toast(paid === m.total ? "전액을 결제해 「결제 완료」로 바꿨어요." : `${won(n)} 결제를 저장했어요.`);
    };
    inp.addEventListener("input", () => { money(inp, false); check(); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); save(); } });
    $("[data-go]").addEventListener("click", save);
    inp.focus();
  }
  // 편집 중인 줄의 선택 메뉴 (숙소 유형 · 여정 구분)
  function fieldMenu(ctx, btn) {
    const key = btn.closest("tr").dataset.key, f = btn.dataset.bpDd, v = valsFor(key);
    if (!v) return;
    const list = f === "stayType" ? STAY.map(([k, n]) => [k, stayHtml(k, n)]) : FLIGHT_TYPES.map(([k, n]) => [k, `<span>${n}</span>`]);
    JJ.overlay.menu(btn, {
      items: list.map(([k, html]) => ({ value: k, on: v[f] === k, html: `${html}<em aria-hidden="true"></em>` })),
      onPick: (k) => { v[f] = k; redraw(ctx.root, key, k === "other" ? '[data-f="stayTypeEtc"]' : `[data-bp-dd="${f}"]`); },
    });
  }
  // 저장된 값으로 합계만 갱신 (입력 중인 값은 저장 전이라 넣지 않음)
  function patch(root) {
    if (!C) return;
    const m = calc(C);
    const set = (k, t) => root.querySelectorAll(`[data-live="${CSS.escape(k)}"]`).forEach((e) => { e.textContent = t; });
    set("est", won(m.estTotal));
    set("count", `${m.cats.length}개 분류 · ${m.nItems}개 항목`);
    m.cats.forEach((c) => set("cat:" + c.id, won(c.plan)));
    const cur = m.cats.find((c) => c.id === S.cat);
    if (cur) { set("sub-plan", won(cur.plan)); set("sub-paid", won(cur.paid)); set("sub-remain", won(cur.remain)); }
  }

  /* ---------- 분류 고치기 ---------- */
  function catAction(ctx, d, el) {
    const cats = catList(ctx);
    const cur = cats.find((c) => c.id === S.cat) || cats[0];
    if (d.bpCat) { S.cat = d.bpCat; S.renaming = S.colors = false; JJ.router.render(); return; }
    if ("bpCatAdd" in d) return addDialog(ctx.trip);
    if ("bpCatRename" in d) { S.renaming = true; JJ.router.render(); focusLater(ctx.root, "[data-bp-rename]", true); return; }
    if ("bpCatColor" in d) { S.colors = !S.colors; JJ.router.render(); return; }
    if (d.bpColor) { saveCats(ctx, cats.map((c) => (c.id === cur.id ? { ...c, color: d.bpColor } : c))); S.colors = false; return; }
    if ("bpCatDel" in d && cats.length > 1) return deleteDialog(ctx.trip, cur.id);
  }
  function focusLater(root, sel, select) { setTimeout(() => { const e = root.querySelector(sel); if (e) { e.focus(); if (select) e.select(); } }, 30); }
  /* ---------- 분류 추가(모달) · 삭제 · 실행 취소 · 복구 ----------
     지운 분류: 분류 정보는 여행 info.budgetTrash = [{ key, id, name, color, order, at, cart:[상품 id] }],
     세부항목은 budget 에 그대로 두고 trash:{ key, catId, name, color, order, at } 표시만 (travel.js 의 items 가 숨김).
     → 금액 · 상태 · 일정/맛집 연결(id)이 그대로라 새로고침 · 재접속 뒤에도 완전히 되돌릴 수 있음.
     (서버가 info 를 4단계 깊이까지만 저장해서 세부항목을 info 안에 넣으면 사라짐. 로컬 저장은 필드를 합치므로 되돌릴 때 trash 는 null 로) */
  const DEFAULT_COLOR = { "항공권": "#91AEC5", "교통": "#A4BDA9", "숙소": "#DFC78E", "식비": "#CEAAA2", "관광 및 체험": "#B5A8C6", "쇼핑": "#BBC2C6", "여행 준비물": "#C9B794", "기타": "#D3CCBD" };
  const flat = (s) => String(s || "").replace(/\s+/g, "").toLowerCase();
  const same = (a, b) => flat(a) === flat(b);
  // 모달 · 알림은 화면이 다시 그려져도 남으므로 여행 id 로만 읽고 씀
  const tripCtx = (trip) => ({ trip, info: () => (JJ.travel.trip(trip) || {}).info || {}, list: (c) => JJ.travel.items(trip, c), setInfo: (i) => JJ.travel.setInfo(trip, i), bulk: (o) => JJ.travel.bulk(trip, o) });
  function trashList(trip) {
    const kept = JJ.travel.trashed(trip);
    const out = (tripCtx(trip).info().budgetTrash || []).filter((t) => t && t.key).map((t) => ({ ...t }));
    // 두 사람이 동시에 저장해 분류 기록만 빠져도 세부항목의 표시로 되살림
    kept.forEach(({ trash: t }) => { if (!out.some((x) => x.key === t.key)) out.push({ key: t.key, id: t.catId, name: t.name, color: t.color, order: t.order, at: t.at, cart: [] }); });
    return out.map((t) => ({ ...t, items: kept.filter((x) => x.trash.key === t.key) })).sort((a, b) => (String(a.at) < String(b.at) ? 1 : -1));
  }
  const taken = (cats, t) => cats.some((c) => c.id === t.id || same(c.name, t.name));
  function trashCat(trip, id) {
    const ctx = tripCtx(trip), cats = calc(ctx).cats;
    const order = cats.findIndex((c) => c.id === id), target = cats[order];
    if (!target || cats.length <= 1) return null;
    const rest = cats.filter((c) => c.id !== id);
    const t = { key: JJ.travel.newId("bt"), id, name: target.name, color: target.color, order, at: new Date().toISOString() };
    S.cat = rest[Math.min(order, rest.length - 1)].id;
    S.renaming = S.colors = false;
    ctx.setInfo({ ...ctx.info(), budgetCats: rest.map(strip), budgetTrash: [{ ...t, cart: target.lines.filter((l) => l.cart).map((l) => l.cartId) }, ...(ctx.info().budgetTrash || [])].slice(0, 100) });
    ctx.bulk(target.lines.map((l) => (l.cart ? { coll: "cart", item: { ...l.x, inBudget: false } }
      : { coll: "budget", item: { ...l.x, trash: { key: t.key, catId: id, name: t.name, color: t.color, order, at: t.at } } })));
    return t;
  }
  function restoreCat(trip, key) {
    const ctx = tripCtx(trip), cats = catList(ctx);
    const t = trashList(trip).find((x) => x.key === key);
    if (!t) return false;
    if (taken(cats, t)) { JJ.toast(`「${t.name}」 분류가 이미 있어 복구하지 않았어요.`); return false; }
    // 지운 사이 같은 맛집을 다시 예산에 반영했다면 그 항목은 보관함에 남김 (같은 비용을 두 번 세지 않게)
    const live = new Set(ctx.list("budget").map((x) => x.foodId).filter(Boolean));
    const back = t.items.filter((x) => !x.foodId || !live.has(x.foodId));
    const held = t.items.length - back.length;
    const next = cats.slice();
    next.splice(Math.min(Number(t.order) || 0, next.length), 0, { id: t.id, name: t.name, color: t.color });
    S.cat = t.id;
    ctx.setInfo({ ...ctx.info(), budgetCats: next.map(strip), budgetTrash: (ctx.info().budgetTrash || []).filter((x) => x && (x.key !== key || held)) });
    ctx.bulk([...back.map((x) => ({ coll: "budget", item: { ...x, trash: null, catId: t.id } })),
      ...ctx.list("cart").filter((c) => (t.cart || []).includes(c.id) && !c.inBudget).map((c) => ({ coll: "cart", item: { ...c, inBudget: true } }))]);
    JJ.toast(held ? `「${t.name}」 분류를 복구했어요. 다시 반영된 맛집 ${held}건은 겹쳐서 빼 두었어요.` : `「${t.name}」 분류를 복구했어요.`);
    return true;
  }
  // 삭제 직후 알림 + 실행 취소 (마우스를 올리거나 포커스가 있으면 사라지지 않음)
  let undoBar = null;
  function undoToast(text, undo) {
    if (undoBar) undoBar.remove();
    const bar = (undoBar = document.createElement("div"));
    bar.className = "bp-undo";
    bar.setAttribute("role", "status");
    bar.innerHTML = `<span>${esc(text)}</span><button type="button">실행 취소</button>`;
    document.body.append(bar);
    let timer;
    const gone = () => { clearTimeout(timer); bar.remove(); if (undoBar === bar) undoBar = null; };
    const wait = () => { clearTimeout(timer); timer = setTimeout(gone, 8000); };
    bar.addEventListener("pointerenter", () => clearTimeout(timer));
    bar.addEventListener("pointerleave", wait);
    bar.addEventListener("focusin", () => clearTimeout(timer));
    bar.addEventListener("focusout", wait);
    bar.querySelector("button").addEventListener("click", () => { gone(); undo(); });
    wait();
  }
  const openModal = (cls, labelId, html) => JJ.overlay.dialog(`bc ${cls}`, labelId, html);
  function deleteDialog(trip, id) {
    const find = () => calc(tripCtx(trip)).cats.find((c) => c.id === id);
    const body = (c) => {
      const items = c.lines.filter((l) => !l.cart).length, linked = c.lines.length - items;
      return `<p>${items ? `세부항목 <b>${items}개</b>가 함께 삭제됩니다.` : "함께 삭제할 세부항목은 없습니다."}</p>${linked ? `<p>준비물 ${linked}개는 경비에서만 제외되고 원본은 남습니다.</p>` : ""}<p class="bc-sub">삭제 후에도 「분류 추가」의 최근 삭제한 분류에서 복구할 수 있습니다.</p>`;
    };
    const first = find();
    if (!first) return;
    let seen = body(first);
    const dlg = openModal("bc--del", "bc-del-t", `<div class="bc-head"><h2 id="bc-del-t">‘${esc(first.name)}’ 분류를 삭제할까요?</h2><button class="bc-x" type="button" data-close aria-label="닫기"></button></div><div data-body>${seen}</div>
      <div class="bc-foot"><button class="bd-btn" type="button" data-close autofocus>취소</button><button class="bd-btn bc-danger" type="button" data-go>분류 삭제</button></div>`);
    dlg.querySelector("[data-go]").addEventListener("click", () => {
      const now = find();
      if (!now) { dlg.close(); return; }
      // 확인하는 사이 상대방이 항목을 바꿨으면 다시 확인
      if (body(now) !== seen) { seen = body(now); dlg.querySelector("[data-body]").innerHTML = seen; JJ.toast("분류 내용이 바뀌었어요. 다시 확인해 주세요."); return; }
      dlg.close();
      const t = trashCat(trip, id);
      if (t) undoToast(`‘${t.name}’ 분류가 삭제되었습니다.`, () => restoreCat(trip, t.key));
    });
  }
  function addDialog(trip) {
    const ctx = tripCtx(trip);
    const picked = new Set();
    const st = { custom: false, color: PALETTE[9] };
    const dlg = openModal("bc--add", "bc-add-t", `
      <div class="bc-head"><div><h2 id="bc-add-t">분류 추가</h2><p>추가할 경비 분류를 선택해 주세요.</p></div><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
      <div class="bc-scroll">
        <div class="bc-grid" role="group" aria-label="기본 분류" data-grid></div>
        <button class="bc-opt bc-opt--custom" type="button" aria-pressed="false" aria-expanded="false" data-custom><span>직접 입력 (사용자 지정 분류)</span><em aria-hidden="true"></em></button>
        <div class="bc-custom" data-custom-box hidden>
          <label for="bc-name">분류명</label><input id="bc-name" type="text" maxlength="20" autocomplete="off" placeholder="예: 환전 수수료">
          <span class="bc-lab" id="bc-col">색상</span>
          <div class="bc-swatches" role="group" aria-labelledby="bc-col">${PALETTE.map((p) => `<button type="button" style="background:${p}" data-color="${p}" aria-label="색 ${p}" aria-pressed="${p === st.color}"></button>`).join("")}</div>
          <p class="bc-err" role="alert" data-err></p>
        </div>
        <section class="bc-trash" data-trash hidden></section>
      </div>
      <div class="bc-foot"><span data-count aria-live="polite"></span><button class="bd-btn" type="button" data-close>취소</button><button class="bd-btn bc-go" type="button" data-go>분류 추가</button></div>`);
    const $ = (s) => dlg.querySelector(s), name = $("#bc-name");
    // 이름을 바꿔 쓰는 기본 분류(id 가 같음)도 「추가됨」
    const used = (n, cats) => cats.some((c) => c.id === "cat:" + n || same(c.name, n));
    const nameErr = () => {
      const v = name.value.trim();
      if (!v) return " "; // 아직 안 적음 — 문구 없이 추가만 막음
      if (DEFAULT_CATS.some((n) => same(n, v))) return "기본 분류에 있는 이름이에요. 위에서 선택해 주세요.";
      return catList(ctx).some((c) => same(c.name, v)) ? "이미 등록된 분류명이에요." : "";
    };
    const sync = () => {
      const bad = st.custom ? nameErr() : "";
      const n = picked.size + (st.custom && !bad ? 1 : 0);
      $("[data-err]").textContent = bad.trim();
      $("[data-count]").textContent = `${n}개 선택`;
      $("[data-go]").disabled = !n || !!bad;
    };
    const draw = () => {
      const cats = catList(ctx);
      DEFAULT_CATS.forEach((n) => { if (used(n, cats)) picked.delete(n); });
      $("[data-grid]").innerHTML = DEFAULT_CATS.map((n) => {
        const off = used(n, cats);
        return `<button class="bc-opt" type="button" data-def="${esc(n)}" aria-pressed="${picked.has(n)}"${off ? " disabled" : ""}><i style="background:${DEFAULT_COLOR[n]}"></i><span>${esc(n)}</span>${off ? "<small>추가됨</small>" : `<em aria-hidden="true"></em>`}</button>`;
      }).join("");
      const bin = trashList(trip);
      $("[data-trash]").hidden = !bin.length;
      $("[data-trash]").innerHTML = `<h3>최근 삭제한 분류</h3><p class="bc-sub">복구하면 예전 세부항목과 금액이 함께 돌아옵니다. 위에서 새로 추가하면 빈 분류가 만들어집니다.</p><ul>${bin.map((t) => {
        const dup = taken(cats, t);
        return `<li><i style="background:${esc(t.color || "#D3CCBD")}"></i><span>${esc(t.name)}</span><small>${dup ? "같은 분류가 있어 복구할 수 없음" : `세부항목 ${t.items.length}개${(t.cart || []).length ? ` · 준비물 ${t.cart.length}개` : ""}`}</small><button class="bd-btn bd-btn--sm" type="button" data-restore="${esc(t.key)}"${dup ? " disabled" : ""} aria-label="${esc(t.name)} 복구">복구</button></li>`;
      }).join("")}</ul>`;
      sync();
    };
    const commit = () => {
      draw();
      if ($("[data-go]").disabled) return;
      const add = DEFAULT_CATS.filter((n) => picked.has(n)).map((n) => ({ id: "cat:" + n, name: n, color: DEFAULT_COLOR[n] }));
      if (st.custom) add.push({ id: JJ.travel.newId("bc"), name: name.value.trim(), color: st.color });
      S.cat = add[0].id;
      dlg.close();
      saveCats(ctx, [...catList(ctx), ...add]);
      JJ.toast(add.length === 1 ? `「${add[0].name}」 분류를 추가했어요.` : `분류 ${add.length}개를 추가했어요.`);
    };
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (d.def) { if (picked.has(d.def)) picked.delete(d.def); else picked.add(d.def); b.setAttribute("aria-pressed", picked.has(d.def)); sync(); }
      else if ("custom" in d) {
        st.custom = !st.custom;
        b.setAttribute("aria-pressed", st.custom); b.setAttribute("aria-expanded", st.custom);
        JJ.motion.resize($("[data-custom-box]").parentElement, () => { $("[data-custom-box]").hidden = !st.custom; });
        if (st.custom) name.focus();
        sync();
      }
      else if (d.color) { st.color = d.color; dlg.querySelectorAll("[data-color]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }
      else if (d.restore) restoreCat(trip, d.restore);
      else if ("go" in d) commit();
    });
    name.addEventListener("input", sync);
    name.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); commit(); } });
    document.addEventListener("jj:travel", draw);
    dlg.addEventListener("close", () => document.removeEventListener("jj:travel", draw));
    draw();
  }
  function renameCat(ctx, inp) {
    const cats = catList(ctx);
    const cur = cats.find((c) => c.id === S.cat);
    const name = inp.value.trim();
    S.renaming = false;
    if (!cur || !name || name === cur.name) { JJ.router.render(); return; }
    setTimeout(() => JJ.router.render(), 0); // 입력칸을 닫고 새 이름으로
    if (cats.some((c) => c.name === name)) { JJ.toast("같은 이름의 분류가 있어요."); JJ.router.render(); return; }
    // 이름으로 찾던 옛 항목도 이 분류에 붙도록 catId · 이름을 함께 적음
    const items = ctx.list("budget").filter((x) => resolve(cats, x).id === cur.id);
    if (items.length) ctx.bulk(items.map((x) => ({ coll: "budget", item: { ...x, catId: cur.id, category: name } })));
    saveCats(ctx, cats.map((c) => (c.id === cur.id ? { ...c, name } : c)));
  }

  /* ---------- 끌어서 순서 바꾸기 (분류 · 세부항목 — 마우스 · 터치, 키보드는 위 · 아래 화살표) ---------- */
  function saveOrder(ctx, list) {
    const ids = [...list.children].map((r) => r.dataset.row).filter(Boolean);
    if (list.dataset.bpList === "cats") {
      saveCatOrder(ctx, ids);
      return;
    }
    const items = ctx.list("budget");
    const ops = ids.map((id, i) => { const x = items.find((y) => y.id === id); return x && x.order !== i + 1 ? { coll: "budget", item: { ...x, order: i + 1 } } : null; }).filter(Boolean);
    if (ops.length) ctx.bulk(ops);
  }
  // 끄는 사이 상대방이 추가한 분류는 잃지 않고 뒤에
  function saveCatOrder(ctx, ids) {
    const cats = catList(ctx);
    saveCats(ctx, [...ids.map((id) => cats.find((c) => c.id === id)).filter(Boolean), ...cats.filter((c) => !ids.includes(c.id))]);
  }
  /* 분류 실시간 정렬: 잡은 줄은 포인터를 바로 따라가고, 다른 줄의 중간을 지나는 순간 그 줄이 200ms 동안 비켜 주며 빈자리를 만듦.
     놓으면 그 자리에 안착 + 바로 저장, Esc · 창 벗어남은 원래 자리로. 위치는 목록 기준이라 왼쪽 패널 · 페이지가 스크롤돼도 어긋나지 않음 */
  const SORT_MS = 200; // budget.css 의 .is-sorting 과 같은 시간
  let sort = null; // 끌고 있거나 안착하는 중
  function sortCategory(ctx, e0, handle, row, list) {
    if (sort) sort.flush(); // 앞 이동이 안착하는 중이면 바로 마무리하고 이어서
    const rows = [...list.children];
    if (rows.length < 2) return;
    e0.preventDefault();
    handle.focus({ preventScroll: true });
    const from = rows.indexOf(row);
    const tops = rows.map((el) => el.offsetTop), hs = rows.map((el) => el.offsetHeight);
    const last = tops[tops.length - 1] + hs[hs.length - 1] - hs[from];
    const grab = e0.clientY - row.getBoundingClientRect().top;
    const panel = list.closest(".bp-side__in");
    let at = from, y = e0.clientY, timer = 0, scroller = 0;
    const ordered = () => { const o = rows.slice(); o.splice(from, 1); o.splice(at, 0, row); return o; };
    // 지금 순서대로 놓았을 때 각 줄의 위치
    const slots = () => { let top = tops[0]; return new Map(ordered().map((el) => { const t = top; top += hs[rows.indexOf(el)]; return [el, t]; })); };
    const spread = () => { const s = slots(); rows.forEach((el, i) => { if (el !== row) el.style.transform = `translateY(${s.get(el) - tops[i]}px)`; }); };
    const follow = () => {
      const t = Math.max(tops[0] - 6, Math.min(last + 6, y - grab - list.getBoundingClientRect().top));
      row.style.transform = `translateY(${t - tops[from]}px) scale(1.015)`;
      let n = from;
      rows.forEach((el, i) => { const mid = tops[i] + hs[i] / 2; if (i < from && t < mid) n--; else if (i > from && t + hs[from] > mid) n++; });
      if (n !== at) { at = n; spread(); }
    };
    // 왼쪽 패널이 안에서 스크롤될 만큼 길면 가장자리에서 자동 스크롤
    const edge = () => {
      if (!panel || panel.scrollHeight <= panel.clientHeight) return 0;
      const b = panel.getBoundingClientRect();
      return y < b.top + 36 ? -8 : y > b.bottom - 36 ? 8 : 0;
    };
    const move = (e) => {
      if (e.pointerId !== e0.pointerId) return;
      y = e.clientY;
      follow();
      if (edge() && !scroller) scroller = setInterval(() => { const v = edge(); if (!v) { clearInterval(scroller); scroller = 0; return; } panel.scrollTop += v; follow(); }, 16);
    };
    const unbind = () => {
      clearInterval(scroller);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel); window.removeEventListener("scroll", follow, true); document.removeEventListener("keydown", onEsc, true);
      document.documentElement.classList.remove("bp-dragging");
    };
    const clear = () => {
      clearTimeout(timer);
      list.classList.remove("is-sorting");
      row.classList.remove("is-lifted", "is-settling");
      rows.forEach((el) => { el.style.transform = ""; });
      sort = null;
    };
    const land = () => { const o = ordered(); clear(); if (list.isConnected) o.forEach((el) => list.append(el)); };
    const drop = (save) => {
      unbind();
      if (!save) at = from;
      spread();
      row.classList.remove("is-lifted");
      row.classList.add("is-settling");
      row.style.transform = `translateY(${slots().get(row) - tops[from]}px)`;
      timer = setTimeout(() => {
        land();
        if (handle.isConnected) handle.focus({ preventScroll: true });
        if (S.later && !S.down) { S.later = false; JJ.router.render(); }
      }, SORT_MS + 20);
      if (save && at !== from) saveCatOrder(ctx, ordered().map((el) => el.dataset.row)); // 안착을 기다리지 않고 바로 저장 (화면 갱신은 안착 뒤)
    };
    const up = (e) => { if (e.pointerId === e0.pointerId) { y = e.clientY; follow(); drop(true); } };
    const cancel = () => drop(false);
    const onEsc = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); drop(false); } };
    sort = { flush: () => { unbind(); land(); }, abort: () => { unbind(); clear(); } };
    try { handle.setPointerCapture(e0.pointerId); } catch (x) { /* 합성 이벤트 */ }
    list.classList.add("is-sorting");
    row.classList.add("is-lifted");
    document.documentElement.classList.add("bp-dragging");
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel); window.addEventListener("scroll", follow, true); document.addEventListener("keydown", onEsc, true);
    follow();
  }
  function dragStart(ctx, e, handle) {
    const row = handle.closest("[data-row]"), list = handle.closest("[data-bp-list]");
    if (!row || !list || !row.dataset.row) return;
    if (list.dataset.bpList === "cats") return sortCategory(ctx, e, handle, row, list);
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    row.classList.add("is-drag");
    const before = [...list.children].map((r) => r.dataset.row).join();
    const move = (ev) => {
      const rows = [...list.children].filter((r) => r !== row && r.dataset.row);
      const after = rows.find((r) => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
      list.insertBefore(row, after || rows[rows.length - 1]?.nextSibling || null);
    };
    const up = () => {
      handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); handle.removeEventListener("pointercancel", up);
      row.classList.remove("is-drag");
      if ([...list.children].map((r) => r.dataset.row).join() !== before) saveOrder(ctx, list);
    };
    handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", up); handle.addEventListener("pointercancel", up);
  }

  /* ---------- 상호작용 (honeymoon 의 mount 에서 위임 + 이 화면 전용 이벤트) ---------- */
  // 처리했으면 true
  function click(e, ctx) {
    const row = e.target.closest("[data-bud-row]");
    if (row && ctx.root.contains(row) && !e.target.closest("input, select, button, a, [role=option]")) {
      const item = ctx.list("budget").find(x => x.id===row.dataset.row);
      if (item) ctx.open(formHtml(ctx,item), {bud:true,item});
      return true;
    }
    const el = e.target.closest("[data-bp-row-edit], [data-bp-row-save], [data-bp-row-del], [data-bp-st], [data-bp-dd], [data-bud-limit], [data-bud-del], [data-bp-cat], [data-bp-cat-add], [data-bp-cat-rename], [data-bp-cat-color], [data-bp-color], [data-bp-cat-del], [data-bp-item-add], tr[data-go]");
    if (!el || !ctx.root.contains(el)) return false;
    const d = el.dataset;
    if (d.go) { if (!e.target.closest("a")) JJ.router.go(d.go.replace(/^#/, "")); return !e.target.closest("a"); }
    const key = (el.closest("tr[data-key]") || { dataset: {} }).dataset.key;
    if ("bpRowEdit" in d) { const x = itemOf(ctx, key); if (x) { S.edits[key] = valsOf(x); redraw(ctx.root, key, '[data-f="title"]'); } return true; }
    if ("bpRowSave" in d) { saveRow(ctx, key); return true; }
    if ("bpRowDel" in d) { if (key === "new") cancelRow(ctx, key); else deleteItem(ctx.trip, key); return true; }
    if ("bpSt" in d) { statusMenu(ctx, el); return true; }
    if (d.bpDd) { fieldMenu(ctx, el); return true; }
    if ("budLimit" in d) { ctx.open(limitHtml(ctx.info), { bud: true, budLimit: true }); return true; }
    if (d.budDel) { deleteItem(ctx.trip, d.budDel); ctx.close(); return true; }
    if ("bpItemAdd" in d) { S.drafts[S.cat] = S.drafts[S.cat] || newVals(); redraw(ctx.root, "new", '[data-f="title"]'); return true; }
    catAction(ctx, d, el);
    return true;
  }
  // 상세 양식 입력 중: 천 단위 쉼표 · 통화에 따라 칸 보이기 · 원화 환산 (처리했으면 true)
  function input(e) {
    const t = e.target;
    const form = t.form;
    if (!form || !form.querySelector(".bd-form, [name='limit']")) return false;
    if (t.matches("[data-bud-money]")) money(t, t.inputMode === "decimal");
    if (t.name === "krw") t.dataset.manual = t.value ? "1" : "";
    if (t.name === "currency") {
      const foreign = t.value !== "KRW";
      form.querySelectorAll("[data-bud-fx]").forEach((x) => { x.hidden = !foreign; });
      const code = form.querySelector("[data-bud-code]"); if (code) code.textContent = t.value;
      if (form.elements.amount) form.elements.amount.inputMode = foreign ? "decimal" : "numeric";
    }
    if (t.name === "catId") {
      const name = (t.selectedOptions[0] || {}).textContent || "";
      const ph = form.querySelector(`[name="phase"][value="${PRE.has(name) ? "pre" : "local"}"]`);
      if (ph && !form.dataset.phaseTouched) ph.checked = true;
    }
    if (t.name === "phase") form.dataset.phaseTouched = "1";
    if ((t.name === "amount" || t.name === "fxRate" || t.name === "currency") && form.elements.krw && !form.elements.krw.dataset.manual) {
      const a = num(form.elements.amount.value), r = num(form.elements.fxRate.value);
      form.elements.krw.value = form.elements.currency.value !== "KRW" && a != null && r != null ? Math.round(a * r).toLocaleString("ko-KR") : "";
    }
    return true;
  }
  // 숫자 칸: 천 단위 쉼표 (커서가 끝에 있으면 끝에 유지)
  function money(t, dec) {
    const raw = t.value.replace(/[^0-9.]/g, "");
    const [i, ...rest] = raw.split(".");
    const intPart = i ? Number(i).toLocaleString("ko-KR") : "";
    const next = dec && rest.length ? `${intPart || "0"}.${rest.join("").slice(0, 4)}` : intPart;
    if (next !== t.value) { const atEnd = t.selectionStart === t.value.length; t.value = next; if (atEnd) t.setSelectionRange(next.length, next.length); }
  }
  // 표에 입력 중이면 화면을 통째로 다시 그리지 않음 (포커스 · 입력 유지) — honeymoon 의 onData 에서 부름
  function busy(root) {
    const a = document.activeElement;
    return !!(a && root.contains(a) && a.closest(".bp-table") && a.matches("input, select"));
  }
  function onData(root) {
    if (S.saving) { S.pending = true; return; } // 칸을 옮기는 중(Tab · Enter) — 포커스가 옮겨 간 뒤에 판단
    if (busy(root)) { patch(root); return; }
    if (S.down || sort || JJ.overlay.isOpen()) { S.later = true; return; } // 누르는 중(다른 분류 클릭 등)이면 클릭이 끝난 뒤에 다시 그림
    JJ.router.render();
  }

  // 그린 뒤: 막대 · 도넛 애니메이션, 마우스 올림, 표 입력 · 키보드 · 끌기
  function mount(root, ctx) {
    C = ctx;
    const box = root.querySelector(".bd");
    if (!box) return () => {};
    const nav = document.querySelector(".hm-nav");
    if (nav) box.style.setProperty("--bp-top", `calc(var(--header-h) + ${nav.offsetHeight + 16}px)`);
    const segs = [...box.querySelectorAll(".bd-seg")];
    const circles = [...box.querySelectorAll(".bd-donut__seg")];
    // 막대 안 글자는 자리가 있을 때만 (애니메이션이 끝난 뒤의 너비 기준)
    const fit = () => segs.forEach((s) => {
      const i = s.querySelector("[data-fit]");
      if (!i) return;
      i.classList.remove("is-hidden");
      i.classList.toggle("is-hidden", i.scrollWidth > (s.parentElement.clientWidth * Number(s.dataset.w)) / 100 - 8);
      i.classList.add("is-ready");
    });
    // 처음 그린 값(이전 값)이 화면에 잡힌 뒤 새 값으로 — 짧은 타이머 (rAF 는 숨은 탭에서 멈춤)
    const t0 = setTimeout(() => {
      segs.forEach((s) => { s.style.width = s.dataset.w + "%"; });
      circles.forEach((c) => { c.setAttribute("stroke-dasharray", `${c.dataset.da} 100`); c.setAttribute("stroke-dashoffset", c.dataset.do); });
      fit();
    }, 30);
    if (segs.length) { prev.bar = {}; segs.forEach((s) => { prev.bar[s.className.match(/bd-seg--(\w+)/)[1]] = Number(s.dataset.w); }); }
    if (circles.length || box.querySelector("[data-donut]")) { prev.donut = {}; circles.forEach((c) => { prev.donut[c.dataset.bcat] = { len: c.dataset.da, off: c.dataset.do }; }); }

    const mid = box.querySelector("[data-donut-mid]");
    const base = mid ? mid.innerHTML : "";
    const over = (e) => {
      const s = e.target.closest && e.target.closest("[data-bcat][data-sum]");
      if (!mid || !s || !box.contains(s)) return;
      mid.innerHTML = `<span>${esc(s.dataset.name)}</span><b>${esc(s.dataset.sum)}</b><em>${esc(s.dataset.pct)}</em>`;
      box.querySelectorAll(".bd-donut__seg").forEach((c) => { c.classList.toggle("is-hover", c.dataset.bcat === s.dataset.bcat); c.classList.toggle("is-dim", c.dataset.bcat !== s.dataset.bcat); });
      box.querySelectorAll("tr[data-bcat]").forEach((r) => r.classList.toggle("is-hover", r.dataset.bcat === s.dataset.bcat));
    };
    const out = (e) => {
      const s = e.target.closest && e.target.closest("[data-bcat][data-sum]");
      if (!mid || !s) return;
      mid.innerHTML = base;
      box.querySelectorAll(".is-hover, .is-dim").forEach((c) => c.classList.remove("is-hover", "is-dim"));
    };

    // 표 입력
    const onInput = (e) => {
      const t = e.target, tr = t.closest("tr[data-key]"), v = tr && t.dataset.f ? valsFor(tr.dataset.key) : null;
      if (!v) return;
      if (t.matches(".bp-in--num")) money(t, false);
      t.removeAttribute("aria-invalid");
      v[t.dataset.f] = t.value;
      if (t.matches(".bp-in--air")) { suggest(t); v.airlineCode = t.dataset.code; }
    };
    const onKey = (e) => {
      const t = e.target;
      if (t.matches("[data-bud-row]") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); click(e,ctx); return; }
      // 항공사 추천 목록: ↑ ↓ 로 고르고 Enter 로 넣기, Esc 로 닫기
      if (t.matches(".bp-in--air")) {
        const ul = t.parentElement.querySelector(".bp-sugg");
        const items = ul && !ul.hidden ? [...ul.children] : [];
        if (items.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          e.preventDefault();
          const i = items.findIndex((li) => li.classList.contains("is-active"));
          const n = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
          items.forEach((li, k) => { li.classList.toggle("is-active", k === n); li.setAttribute("aria-selected", k === n); });
          t.setAttribute("aria-activedescendant", items[n].id);
          return;
        }
        if (items.length && e.key === "Enter") {
          const act = items.find((li) => li.classList.contains("is-active")) || items[0]; // 고른 게 없으면 맨 위 추천
          if (act) { e.preventDefault(); pickAirline(t, act.dataset.code); return; }
        }
        if (items.length && e.key === "Escape") { e.preventDefault(); closeSugg(t); return; }
      }
      if (t.matches("[data-bp-rename]") && (e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); if (e.key === "Escape") t.value = ""; renameCat(ctx, t); return; }
      const h = t.closest("[data-bp-drag]");
      if (h && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const row = h.closest("[data-row]"), list = h.closest("[data-bp-list]");
        const sib = e.key === "ArrowUp" ? row.previousElementSibling : row.nextElementSibling;
        if (!sib || !sib.dataset.row) return;
        if (e.key === "ArrowUp") list.insertBefore(row, sib); else list.insertBefore(sib, row);
        const id = row.dataset.row;
        saveOrder(ctx, list);
        setTimeout(() => { const r = root.querySelector(`[data-row="${CSS.escape(id)}"] [data-bp-drag]`); if (r) r.focus(); }, 50);
        return;
      }
      // 편집 중인 줄: Enter 저장 · Esc 수정 취소
      const row = t.closest("tr.is-edit");
      if (!row) return;
      if (e.key === "Enter" && t.matches(".bp-in") && !e.isComposing) { e.preventDefault(); saveRow(ctx, row.dataset.key); }
      else if (e.key === "Escape" && row.dataset.key !== "new") { e.preventDefault(); e.stopPropagation(); cancelRow(ctx, row.dataset.key); }
    };
    // 포커스가 표 밖에 있어도 Esc 로 수정 취소 (모달 · 메뉴가 닫히는 Esc 는 제외)
    const onEscape = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog:modal")) return;
      if (S.colors) { S.colors = false; JJ.router.render(); return; }
      const keys = Object.keys(S.edits).filter((k) => cellOf(root, k, ""));
      if (keys.length && !e.target.matches("input, textarea, select")) cancelRow(ctx, keys[keys.length - 1]);
    };
    document.addEventListener("keydown", onEscape);
    const onFocusOut = (e) => { if (e.target.matches("[data-bp-rename]") && S.renaming) renameCat(ctx, e.target); };
    const onDown = (e) => { S.down = true; const h = e.target.closest("[data-bp-drag]"); if (h && e.button === 0) dragStart(ctx, e, h); };
    const onUp = () => { S.down = false; if (sort) return; if (S.later) setTimeout(() => { if (S.later && !S.down) { S.later = false; if (!busy(root)) JJ.router.render(); else patch(root); } }, 0); };
    // 왼쪽 패널 안 스크롤 위치는 다시 그려도 그대로
    const side = box.querySelector(".bp-side__in");
    if (side) { side.scrollTop = S.sideTop; side.addEventListener("scroll", () => { S.sideTop = side.scrollTop; }); }
    const closeColors = event => {
      if (S.colors && !event.target.closest?.(".bp-colors,[data-bp-cat-color]")) {
        S.colors=false;
        box.querySelector(".bp-colors")?.remove();
        box.querySelector("[data-bp-cat-color]")?.setAttribute("aria-expanded","false");
      }
    };
    document.addEventListener("pointerdown", closeColors);
    box.addEventListener("pointerover", over);
    box.addEventListener("pointerout", out);
    box.addEventListener("focusin", over);
    box.addEventListener("focusout", out);
    // 항공사 자동 추천
    const suggest = (t) => {
      const ul = t.parentElement.querySelector(".bp-sugg");
      const hits = JJ.airlines.search(t.value, 6);
      const exact = JJ.airlines.find(t.value);
      t.dataset.code = exact ? exact.code : "";
      setLogo(t, t.dataset.code);
      if (!hits.length) { closeSugg(t); return; }
      ul.innerHTML = hits.map((a, i) => `<li role="option" id="bp-air-${a.code}" data-code="${esc(a.code)}" aria-selected="false"><span class="bp-logo">${logoImg(a.code)}</span><b>${esc(a.ko)}</b><span>${esc(a.en)} · ${esc(a.code)}</span></li>`).join("");
      ul.hidden = false;
      t.setAttribute("aria-expanded", "true");
    };
    const logoImg = (code) => `<img src="${esc(JJ.airlines.logo(code))}" alt="" loading="lazy" data-code="${esc(code)}">`;
    const setLogo = (t, code) => { const box2 = t.parentElement.querySelector("[data-logo]"); if (box2) box2.innerHTML = code ? logoImg(code) : ""; };
    const closeSugg = (t) => { const ul = t.parentElement.querySelector(".bp-sugg"); if (ul) { ul.hidden = true; ul.innerHTML = ""; } t.setAttribute("aria-expanded", "false"); t.removeAttribute("aria-activedescendant"); };
    const pickAirline = (t, code) => {
      const a = JJ.airlines.byCode(code);
      if (!a) return;
      t.value = a.ko; t.dataset.code = a.code;
      setLogo(t, a.code); closeSugg(t);
      const v = valsFor(t.closest("tr[data-key]").dataset.key);
      if (v) { v.airline = a.ko; v.airlineCode = a.code; }
    };
    const onSuggDown = (e) => { const li = e.target.closest(".bp-sugg li"); if (!li) return; e.preventDefault(); pickAirline(li.closest(".bp-air").querySelector(".bp-in--air"), li.dataset.code); };
    const onAirBlur = (e) => { if (e.target.matches(".bp-in--air")) setTimeout(() => closeSugg(e.target), 120); };
    // 로고를 못 불러오면 코드 글자로
    const onImgErr = (e) => { const img = e.target; if (img.tagName === "IMG" && img.closest(".bp-logo")) { const sp = img.closest(".bp-logo"); sp.textContent = img.dataset.code || ""; sp.classList.add("is-text"); } };
    box.addEventListener("pointerdown", onSuggDown);
    box.addEventListener("focusout", onAirBlur);
    box.addEventListener("error", onImgErr, true);
    box.addEventListener("input", onInput);
    box.addEventListener("keydown", onKey);
    box.addEventListener("focusout", onFocusOut);
    box.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    // 개요 표: 넓은 화면에서는 브라우저 아래 끝까지만 — 분류가 많아 넘치면 표 안에서 스크롤(머리 · 합계는 고정). 너무 낮으면 페이지 스크롤
    const scroller = box.querySelector("[data-bo-scroll]");
    const fitTable = () => {
      if (!scroller) return;
      scroller.style.maxHeight = "";
      if (window.innerWidth < 900) return;
      const top = scroller.getBoundingClientRect().top + window.scrollY;
      const room = window.innerHeight - top - 32; // 패널 아래 여백 · 바닥 여백
      if (room >= 220 && scroller.scrollHeight > room) scroller.style.maxHeight = room + "px";
    };
    fitTable();
    const onResize = () => { fit(); fitTable(); };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t0);
      if (sort) sort.abort();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", closeColors);
      document.removeEventListener("keydown", onEscape);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      if (C === ctx) C = null;
    };
  }

  return { render, mount, click, input, submit, calc, onData, busy, formHtml };
})();
