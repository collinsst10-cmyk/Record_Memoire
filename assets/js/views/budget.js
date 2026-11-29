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
  const S = { trip: "", cat: "", qcat: "", adding: false, renaming: false, colors: false, over: {}, down: false, later: false, saving: false, pending: false };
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
  function line(x, ov) {
    const o = ov && ov[x.id] ? { ...x, ...ov[x.id] } : x;
    const est = num(o.estimate), act = num(o.actual);
    const st = o.status === "paid" ? "paid" : o.status === "partial" ? "partial" : "planned";
    const paid = st === "paid" ? (act != null ? act : est || 0) : st === "partial" ? act || 0 : 0;
    const remain = st === "paid" ? 0 : Math.max(0, (est || 0) - paid);
    const foreign = !!o.currency && o.currency !== "KRW";
    return { x: o, id: o.id, est, act, st, paid, remain, plan: st === "paid" && act != null ? act : est != null ? est : act || 0, foreign, noKrw: foreign && est == null && act == null };
  }
  function cartLine(c) {
    const est = num(c.estimate), act = c.bought ? num(c.actual) : null;
    const st = c.bought ? "paid" : "planned";
    const paid = c.bought ? (act != null ? act : est || 0) : 0;
    return { x: c, id: "cart:" + c.id, cartId: c.id, cart: true, est, act, st, paid, remain: c.bought ? 0 : est || 0, plan: est != null ? est : act || 0, foreign: false, noKrw: false };
  }
  function calc(ctx, ov) {
    const cats = catList(ctx);
    const prepCat = cats.find((c) => c.id === "cat:여행 준비물") || cats.find((c) => c.name === "여행 준비물") || resolve(cats, { category: "기타" });
    const lines = ctx.list("budget").map((x) => ({ ...line(x, ov), cat: resolve(cats, x).id }))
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
    if (S.trip !== ctx.trip) { Object.assign(S, { trip: ctx.trip, cat: "", qcat: "", adding: false, renaming: false, colors: false, over: {} }); prev = { bar: null, donut: {} }; }
    if (q.cat && q.cat !== S.qcat) { S.cat = q.cat; S.qcat = q.cat; } // 개요 표에서 고른 분류
    const m = calc(ctx, null);
    const tabs = `<nav class="bd-subnav" aria-label="예산관리 메뉴">${[["overview", "개요"], ["plan", "경비 계획"]].map(([k, l]) => `<a class="bd-subtab${k === sub ? " is-on" : ""}" href="${ctx.link("budget", `&sub=${k}`)}"${k === sub ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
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
      <details class="bp-catwrap"${wide || S.adding ? " open" : ""}>
        <summary class="bp-catsum"><span>분류</span><b><i style="background:${cur.color}" aria-hidden="true"></i>${esc(cur.name)}</b></summary>
        <ol class="bp-cats" role="list" data-bp-list="cats">${cats.map((c) => `<li class="bp-cat${c.id === cur.id ? " is-on" : ""}" data-row="${esc(c.id)}">
          <button class="bp-handle" type="button" data-bp-drag aria-label="${esc(c.name)} 순서 옮기기 (끌거나 위 · 아래 화살표)"></button>
          <button class="bp-cat__btn" type="button" data-bp-cat="${esc(c.id)}" aria-pressed="${c.id === cur.id}"><i style="background:${c.color}" aria-hidden="true"></i><span>${esc(c.name)}</span><b data-live="cat:${esc(c.id)}">${won(c.plan)}</b></button>
        </li>`).join("")}</ol>
        ${S.adding ? `<div class="bp-newcat"><label class="visually-hidden" for="bp-newcat">새 분류 이름</label><input class="bp-newcat__in" id="bp-newcat" type="text" maxlength="20" placeholder="새 분류 이름" autocomplete="off" data-bp-newcat><button class="bd-btn bd-btn--sm" type="button" data-bp-newcat-save>추가</button><button class="bd-btn bd-btn--sm bd-btn--ghost" type="button" data-bp-newcat-cancel>취소</button></div>`
          : `<div class="bp-cat-actions"><button class="bd-btn bp-addcat" type="button" data-bp-cat-add>+ 분류 추가</button><button class="bd-btn bp-delcat" type="button" data-bp-cat-del${cur && cats.length > 1 ? "" : " disabled"}>− 분류 삭제</button></div>`}
        <dialog class="bp-cat-dialog" data-bp-delete-dialog aria-labelledby="bp-delete-title"></dialog>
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
        <thead><tr><th scope="col" class="bp-c-name">세부항목</th>${extraTh}${kind === "air" ? '<th scope="col" class="bp-c-flight">구분</th>' : ""}<th scope="col" class="bp-c-amount">금액(원)</th><th scope="col" class="bp-c-st">상태</th></tr></thead>
        <tbody data-bp-list="items">${lines.map((l) => rowHtml(l, uses, kind)).join("")}</tbody>
        ${linked.length ? `<tbody class="bp-linked">${linked.map((l) => cartRow(l, kind)).join("")}</tbody>` : ""}
      </table>
      ${lines.length || linked.length ? "" : `<p class="bd-empty bp-empty">아직 세부항목이 없어요. 아래에서 바로 적어 보세요.</p>`}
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
  const statusSelect = (st, label) => `<select class="bp-st bp-st--${st}" data-f="status" aria-label="${esc(label)} 결제 상태">${PAY.map(([k, l]) => `<option value="${k}"${k === st ? " selected" : ""}>${l}</option>`).join("")}</select>`;
  /* ----- 항공권 · 숙소 전용 칸 ----- */
  const STAY = [["hotel", "호텔"], ["resort", "리조트"], ["airbnb", "에어비앤비"], ["other", "기타"]];
  const kindOf = (c) => (!c ? "" : c.id === "cat:항공권" ? "air" : c.id === "cat:숙소" || c.name === "숙소" ? "stay" : "");
  const stayLabel = (x) => (x.stayType === "other" ? x.stayTypeEtc || "기타" : (STAY.find(([k]) => k === x.stayType) || ["", ""])[1]);
  // 항공사 로고 (못 불러오면 mount 에서 코드 글자로 바꿈)
  const logoHtml = (code) => `<span class="bp-logo" data-logo>${code ? `<img src="${esc(JJ.airlines.logo(code))}" alt="" loading="lazy" data-code="${esc(code)}">` : ""}</span>`;
  function extraCell(kind, x) {
    if (kind === "air") {
      const code = x.airlineCode || "";
      return `<td class="bp-c-extra" data-label="항공사"><div class="bp-air">${logoHtml(code)}<input class="bp-in bp-in--air" type="text" data-f="airline" data-code="${esc(code)}" value="${esc(x.airline || "")}" maxlength="40" placeholder="항공사" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-label="${esc(x.title || "새 항목")} 항공사" autocomplete="off"><ul class="bp-sugg" role="listbox" hidden></ul></div></td>`;
    }
    if (kind === "stay") {
      const t = x.stayType || "";
      return `<td class="bp-c-extra" data-label="숙소 유형"><div class="bp-stay"><select class="bp-sel" data-f="stayType" aria-label="${esc(x.title || "새 항목")} 숙소 유형"><option value="">선택</option>${STAY.map(([k, l]) => `<option value="${k}"${k === t ? " selected" : ""}>${l}</option>`).join("")}</select><input class="bp-in bp-in--etc" type="text" data-f="stayTypeEtc" value="${esc(x.stayTypeEtc || "")}" maxlength="30" placeholder="직접 입력" aria-label="숙소 유형 직접 입력" autocomplete="off"${t === "other" ? "" : " hidden"}></div></td>`;
    }
    return "";
  }
  const FLIGHT_TYPES = [["", "미선택"], ["round", "왕복"], ["oneway", "편도"], ["multi", "다구간"]];
  function flightSelect(item, attr) {
    return `<select class="bp-sel bp-flight" ${attr} aria-label="항공권 여정 구분">${FLIGHT_TYPES.map(([key,name])=>`<option value="${key}"${key===item.flightType?" selected":""}>${name}</option>`).join("")}</select>`;
  }
  function rowHtml(l, uses, kind) {
    const x = l.x || {};
    const title = x.title || "";
    const meta = [
      l.foreign && x.foreignAmount != null ? `${fmt(x.foreignAmount)} ${x.currency}${x.fxRate ? ` · 환율 ${fmt(x.fxRate)}` : " · 환율 미정"}` : "",
      uses && uses[x.id] ? `${[...uses[x.id]].join(" · ")} 연결` : "",
      x.foodId ? "맛집탐방 연결" : "",
    ].filter(Boolean).join(" · ");
    return `<tr class="bp-row" data-row="${esc(x.id || "")}"${x.id ? ` data-bud-row tabindex="0" aria-label="${esc(title)} 항목 편집"` : " data-new"}>
      <td class="bp-c-name"><button class="bp-handle" type="button" data-bp-drag aria-label="${esc(title || "새 항목")} 순서 옮기기 (끌거나 위 · 아래 화살표)"${x.id ? "" : " hidden"}></button>
        <span class="bp-name"><input class="bp-in" type="text" data-f="title" value="${esc(title)}" maxlength="80" placeholder="세부항목 이름" aria-label="세부항목명" autocomplete="off">${meta ? `<span class="bp-meta">${esc(meta)}</span>` : ""}</span></td>
      ${extraCell(kind, x)}
      ${kind === "air" ? `<td class="bp-c-flight" data-label="구분">${flightSelect(x,'data-f="flightType"')}</td>` : ""}
      <td class="bp-c-amount" data-label="금액(원)"><input class="bp-in bp-in--num" type="text" inputmode="numeric" data-f="${l.st==="paid"?"actual":"estimate"}" value="${fmt0(l.st==="paid"?l.act:l.est)}" placeholder="${l.noKrw?"환율 미정":"—"}" aria-label="${esc(title)} 금액(원)" autocomplete="off"></td>
      <td class="bp-c-st">${statusSelect(l.st || "planned", title)}</td>
    </tr>`;
  }
  // 장바구니에서 「경비에 포함」한 상품 (읽기 전용 — 준비물 메뉴에서 수정)
  function cartRow(l, kind) {
    const x = l.x;
    return `<tr class="bp-row bp-row--linked" data-row="${esc(l.id)}">
      <td class="bp-c-name"><span class="bp-handle bp-handle--none" aria-hidden="true"></span><span class="bp-name"><button class="bp-linked-name" type="button" data-edit="cart" data-id="${esc(l.cartId)}">${esc(x.name)}</button><span class="bp-meta">준비물 · 장바구니 연결</span></span></td>
      ${kind ? `<td class="bp-c-extra"></td>` : ""}
      ${kind==="air"?'<td class="bp-c-flight"></td>':""}
      <td class="bp-c-amount" data-label="금액(원)">${fmt0(l.st==="paid"?(l.act ?? l.est):l.est) || "—"}</td>
      <td class="bp-c-st"><span class="bp-chip bp-st--${l.st}">${payLabel(l.st)}</span></td>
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
  // 실제 금액을 적으면 상태를 맞춰 줌 (예정 → 부분/완료). 사용자가 고른 상태는 그 뒤로 그대로
  function autoStatus(item) {
    const est = num(item.estimate), act = num(item.actual);
    if ((item.status || "planned") !== "paid" && item.status !== "partial" && act != null && act > 0) item.status = est != null && act < est ? "partial" : "paid";
    return item;
  }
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

  /* ---------- 표 안에서 바로 입력 ---------- */
  const TEXT_F = ["title", "airline", "stayTypeEtc"], PICK_F = ["status", "stayType", "flightType"];
  const cellVal = (el) => (TEXT_F.includes(el.dataset.f) ? el.value.trim() : PICK_F.includes(el.dataset.f) ? el.value : num(el.value));
  // 항공사: 고른 추천(또는 이름이 목록과 같으면) 코드도 함께 — 직접 적은 이름은 코드 없이
  function airlineCode(el) {
    const name = el.value.trim();
    const picked = el.dataset.code && JJ.airlines.byCode(el.dataset.code);
    if (picked && picked.ko === name) return picked.code;
    const hit = JJ.airlines.find(name);
    return hit ? hit.code : "";
  }
  function saveCell(ctx, el) {
    const tr = el.closest("tr[data-row]");
    if (!tr || tr.classList.contains("bp-row--linked")) return;
    const f = el.dataset.f, v = cellVal(el);
    if ((f === "estimate" || f === "actual") && v != null && v < 0) { JJ.toast("금액을 확인해 주세요."); el.value = el.defaultValue; return; }
    const id = tr.dataset.row;
    const cur = id ? ctx.list("budget").find((x) => x.id === id) : null;
    if (!cur) {
      // 새 줄: 이름이 생기면 그 줄의 값으로 한 건 저장
      if (f === "status") { syncStatus(tr, "planned"); JJ.toast("세부항목 이름을 먼저 저장해 주세요."); return; }
      if (f !== "title" || !v) return;
      const cats = catList(ctx);
      const cat = cats.find((c) => c.id === S.cat) || cats[0];
      const get = (k) => { const e = tr.querySelector(`[data-f="${k}"]`); return e ? cellVal(e) : null; };
      const item = autoStatus({ catId: cat.id, category: cat.name, title: v, estimate: get("estimate"), actual: get("actual"), status: get("status") || "planned",
        currency: "KRW", phase: PRE.has(cat.name) ? "pre" : "local", payer: "", paidAt: "", detail: "" });
      const air = tr.querySelector('[data-f="airline"]');
      if (air && air.value.trim()) { item.airline = air.value.trim(); item.airlineCode = airlineCode(air); }
      if (get("flightType")) item.flightType = get("flightType");
      if (get("stayType")) { item.stayType = get("stayType"); item.stayTypeEtc = get("stayTypeEtc") || ""; }
      const saved = ctx.put(item);
      tr.dataset.row = saved.id; tr.removeAttribute("data-new");
      tr.setAttribute("data-bud-row", ""); tr.tabIndex = 0; tr.setAttribute("aria-label", v + " 항목 편집");
      tr.querySelectorAll("[data-bp-drag][hidden], [data-bud-edit][hidden]").forEach((h) => { h.hidden = false; });
      const more = tr.querySelector("[data-bud-edit]"); if (more) more.dataset.budEdit = saved.id;
      syncStatus(tr, saved.status);
      return;
    }
    if (f === "status" && (v === "paid" || v === "partial") && v !== cur.status) {
      syncStatus(tr, line(cur).st);
      ctx.open(formHtml(ctx,cur,v), {bud:true,item:cur});
      return;
    }
    if (f === "actual" && cur.status === "paid" && v == null) {
      el.value = fmt0(cur.actual);
      JJ.toast("결제 완료 금액을 입력해 주세요.");
      return;
    }
    if (f === "title" && !v) { el.value = cur.title || ""; JJ.toast("세부항목명은 비워 둘 수 없어요."); return; }
    const code = f === "airline" ? airlineCode(el) : null;
    if ((cur[f] === v || ((cur[f] == null || cur[f] === "") && (v == null || v === ""))) && (f !== "airline" || (cur.airlineCode || "") === code)) return;
    const next = { ...cur, [f]: v };
    if (f === "airline") next.airlineCode = code;
    if (next.source === "sheet") next.source = "sheet-edited";
    if (f === "actual") autoStatus(next);
    delete S.over[id];
    ctx.put(next);
    syncStatus(tr, next.status);
    el.defaultValue = el.value;
  }
  function syncStatus(tr, st) {
    const s = tr.querySelector("select[data-f=status]");
    if (!s) return;
    s.value = st || "planned";
    s.className = `bp-st bp-st--${s.value}`;
  }
  function addRow(root, focusField) {
    const tb = root.querySelector("[data-bp-list=items]");
    if (!tb) return;
    let tr = tb.querySelector("tr[data-new]");
    if (!tr) {
      tb.insertAdjacentHTML("beforeend", rowHtml({ x: {}, est: null, act: null, st: "planned" }, null, S.kind));
      tr = tb.lastElementChild;
      const empty = root.querySelector(".bp-empty"); if (empty) empty.hidden = true;
    }
    const inp = tr.querySelector(`[data-f="${focusField || "title"}"]`);
    if (inp) inp.focus();
  }
  // 저장하지 않고 합계만 미리 바꿈 (입력 중)
  function patch(root) {
    if (!C) return;
    const m = calc(C, S.over);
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
    if ("bpCatAdd" in d) { S.adding = true; JJ.router.render(); focusLater(ctx.root, "[data-bp-newcat]"); return; }
    if ("bpNewcatCancel" in d) { S.adding = false; JJ.router.render(); return; }
    if ("bpNewcatSave" in d) { addCat(ctx, ctx.root.querySelector("[data-bp-newcat]")); return; }
    if ("bpCatRename" in d) { S.renaming = true; JJ.router.render(); focusLater(ctx.root, "[data-bp-rename]", true); return; }
    if ("bpCatColor" in d) { S.colors = !S.colors; JJ.router.render(); return; }
    if (d.bpColor) { saveCats(ctx, cats.map((c) => (c.id === cur.id ? { ...c, color: d.bpColor } : c))); S.colors = false; return; }
    if ("bpCatDel" in d) {
      if (cats.length <= 1 || !cur) return;
      const current = calc(ctx).cats.find(c => c.id === cur.id);
      const items = current.lines.filter(line => !line.cart);
      const linked = current.lines.filter(line => line.cart);
      const dialog = ctx.root.querySelector("[data-bp-delete-dialog]");
      dialog.innerHTML = `<h3 id="bp-delete-title">「${esc(cur.name)}」 분류를 삭제할까요?</h3>
        <p>${items.length ? `세부항목 ${items.length}개도 함께 삭제됩니다.` : "함께 삭제할 세부항목은 없습니다."}</p>
        ${linked.length ? `<p>준비물 ${linked.length}개는 경비에서만 제외되고 원본은 남습니다.</p>` : ""}
        <form method="dialog"><button class="bd-btn" value="cancel" autofocus>취소</button><button class="bd-btn" value="delete">삭제</button></form>`;
      dialog.returnValue = "";
      dialog.addEventListener("close", () => {
        if (dialog.returnValue !== "delete" || !dialog.isConnected) return;
        const refreshed = calc(ctx).cats;
        const index = refreshed.findIndex(c => c.id === cur.id);
        const target = refreshed[index];
        if (!target || refreshed.length <= 1) return;
        const ids = x => x.lines.map(line=>line.id).sort().join("|");
        if (ids(target) !== ids(current) || target.name !== current.name) {
          JJ.toast("분류 내용이 바뀌었어요. 삭제 대상을 다시 확인해 주세요.");
          JJ.router.render();
          return;
        }
        const rest = refreshed.filter(c=>c.id!==cur.id);
        S.cat = rest[Math.min(index,rest.length-1)].id;
        ctx.bulk(target.lines.map(line => line.cart ? {coll:"cart",item:{...line.x,inBudget:false}} : {coll:"budget",del:true,id:line.id}));
        saveCats(ctx,rest);
        JJ.router.render();
      }, {once:true});
      dialog.showModal();
    }
  }
  function focusLater(root, sel, select) { setTimeout(() => { const e = root.querySelector(sel); if (e) { e.focus(); if (select) e.select(); } }, 30); }
  function addCat(ctx, inp) {
    const name = inp ? inp.value.trim() : "";
    if (!name) { JJ.toast("분류 이름을 적어 주세요."); return; }
    const cats = catList(ctx);
    if (cats.some((c) => c.name === name)) { JJ.toast("같은 이름의 분류가 있어요."); return; }
    const used = new Set(cats.map((c) => c.color));
    const c = { id: JJ.travel.newId("bc"), name, color: PALETTE.find((p) => !used.has(p)) || PALETTE[cats.length % PALETTE.length] };
    S.adding = false; S.cat = c.id;
    saveCats(ctx, [...cats, c]);
    JJ.router.render();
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
      const cats = catList(ctx);
      saveCats(ctx, ids.map((id) => cats.find((c) => c.id === id)).filter(Boolean));
      return;
    }
    const items = ctx.list("budget");
    const ops = ids.map((id, i) => { const x = items.find((y) => y.id === id); return x && x.order !== i + 1 ? { coll: "budget", item: { ...x, order: i + 1 } } : null; }).filter(Boolean);
    if (ops.length) ctx.bulk(ops);
  }
  let categorySettling = false;
  function dragCategory(ctx, event, handle, row, list) {
    const rows = [...list.children];
    const from = rows.indexOf(row);
    if (rows.length < 2 || categorySettling) return;
    categorySettling = true;
    event.preventDefault();
    const top = rows.map(el=>el.offsetTop);
    const anchor = event.clientY;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target=from;
    handle.setPointerCapture(event.pointerId);
    list.classList.add("is-sorting");
    row.classList.add("is-lifted");
    function placements() {
      const ordered=rows.slice();
      ordered.splice(target,0,...ordered.splice(from,1));
      return ordered;
    }
    function paint(ordered, floating) {
      ordered.forEach((el,index)=>{
        if (el===row && floating) return;
        el.style.transform=`translateY(${top[index]-top[rows.indexOf(el)]}px)`;
      });
    }
    function move(e) {
      const delta=e.clientY-anchor;
      const center=top[from]+row.offsetHeight/2+delta;
      target=rows.reduce((nearest,el,i)=>Math.abs(top[i]+el.offsetHeight/2-center)<Math.abs(top[nearest]+rows[nearest].offsetHeight/2-center)?i:nearest,from);
      row.style.transform=`translateY(${delta}px)`;
      paint(placements(),true);
      rows.forEach((el,i)=>el.classList.toggle("is-insertion",i===target && i!==from));
    }
    function finish(save) {
      handle.removeEventListener("pointermove",move);
      handle.removeEventListener("pointerup",up);
      handle.removeEventListener("pointercancel",cancel);
      handle.removeEventListener("lostpointercapture",cancel);
      document.removeEventListener("keydown",escape);
      const order=save?placements():rows;
      S.down=true;
      row.classList.remove("is-lifted");
      paint(order,false);
      setTimeout(()=>{
        categorySettling=false;
        if(!list.isConnected){S.down=false;return;}
        if(save && target!==from) order.forEach(el=>list.append(el));
        rows.forEach(el=>{el.style.transform="";el.classList.remove("is-insertion");});
        list.classList.remove("is-sorting");
        S.down=false;
        const refresh=S.later;
        S.later=false;
        if(save && target!==from) saveOrder(ctx,list);
        else if(refresh) JJ.router.render();
      },reduce?0:210);
    }
    const up=()=>finish(true),cancel=()=>finish(false);
    const escape=e=>{if(e.key==="Escape"){e.preventDefault();cancel();}};
    handle.addEventListener("pointermove",move);
    handle.addEventListener("pointerup",up);
    handle.addEventListener("pointercancel",cancel);
    handle.addEventListener("lostpointercapture",cancel);
    document.addEventListener("keydown",escape);
  }
  function dragStart(ctx, e, handle) {
    const row = handle.closest("[data-row]"), list = handle.closest("[data-bp-list]");
    if (!row || !list || !row.dataset.row) return;
    if (list.dataset.bpList === "cats") return dragCategory(ctx,e,handle,row,list);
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
    const el = e.target.closest("[data-bud-edit], [data-bud-limit], [data-bud-del], [data-bp-cat], [data-bp-cat-add], [data-bp-newcat-save], [data-bp-newcat-cancel], [data-bp-cat-rename], [data-bp-cat-color], [data-bp-color], [data-bp-cat-del], [data-bp-item-add], tr[data-go]");
    if (!el || !ctx.root.contains(el)) return false;
    const d = el.dataset;
    if (d.go) { if (!e.target.closest("a")) JJ.router.go(d.go.replace(/^#/, "")); return !e.target.closest("a"); }
    if (d.budEdit) { const item = ctx.list("budget").find((x) => x.id === d.budEdit); if (item) ctx.open(formHtml(ctx, item), { bud: true, item }); return true; }
    if ("budLimit" in d) { ctx.open(limitHtml(ctx.info), { bud: true, budLimit: true }); return true; }
    if (d.budDel) {
      if (!el.classList.contains("is-armed")) { el.classList.add("is-armed"); el.textContent = "한 번 더 누르면 삭제"; setTimeout(() => { el.classList.remove("is-armed"); el.textContent = "삭제"; }, 4000); return true; }
      ctx.remove(d.budDel); ctx.close(); JJ.router.render(); JJ.toast("세부항목을 삭제했어요.");
      return true;
    }
    if ("bpItemAdd" in d) { addRow(ctx.root); return true; }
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
    if (S.down || categorySettling || root.querySelector("[data-bp-delete-dialog][open]")) { S.later = true; return; } // 누르는 중(다른 분류 클릭 등)이면 클릭이 끝난 뒤에 다시 그림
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
      const t = e.target;
      if (t.matches(".bp-in--air")) { suggest(t); return; }
      if (t.matches(".bp-in--num")) {
        money(t, false);
        const tr = t.closest("tr[data-row]");
        if (tr && tr.dataset.row) { S.over[tr.dataset.row] = { ...(S.over[tr.dataset.row] || {}), [t.dataset.f]: num(t.value) }; patch(root); }
      }
    };
    const onChange = (e) => {
      const t = e.target;
      if (!t.matches(".bp-table [data-f]")) return;
      if (t.dataset.f === "status") syncStatus(t.closest("tr"), t.value);
      if (t.dataset.f === "stayType") { // 기타 → 직접 입력 칸
        const etc = t.closest("td").querySelector('[data-f="stayTypeEtc"]');
        if (etc) { etc.hidden = t.value !== "other"; if (t.value === "other") setTimeout(() => etc.focus(), 0); }
      }
      S.saving = true;
      try { saveCell(ctx, t); } finally { setTimeout(() => { S.saving = false; if (S.pending) { S.pending = false; onData(root); } }, 0); }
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
      if (t.matches("[data-bp-newcat]") && e.key === "Enter") { e.preventDefault(); addCat(ctx, t); return; }
      if (t.matches("[data-bp-newcat]") && e.key === "Escape") { S.adding = false; JJ.router.render(); return; }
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
      if (!t.matches(".bp-in")) return;
      if (e.key === "Escape") { t.value = t.defaultValue; const tr = t.closest("tr"); if (tr && tr.dataset.row) { delete S.over[tr.dataset.row]; patch(root); } t.blur(); return; }
      if (e.key !== "Enter") return;
      // Enter: 아래 줄 같은 칸으로 (마지막 줄이면 새 줄)
      e.preventDefault();
      const tr = t.closest("tr");
      const next = tr.nextElementSibling;
      if (next && next.querySelector(`[data-f="${t.dataset.f}"]`)) { const n = next.querySelector(`[data-f="${t.dataset.f}"]`); n.focus(); if (n.select) n.select(); return; }
      if (tr.hasAttribute("data-new") && !tr.querySelector('[data-f="title"]').value.trim()) { tr.querySelector('[data-f="title"]').focus(); return; }
      t.blur(); // 지금 칸 저장
      addRow(root, "title");
    };
    const onFocusOut = (e) => { if (e.target.matches("[data-bp-rename]") && S.renaming) renameCat(ctx, e.target); };
    const onFocusIn = (e) => { if (e.target.matches(".bp-in")) { e.target.defaultValue = e.target.value; } };
    const onDown = (e) => { S.down = true; const h = e.target.closest("[data-bp-drag]"); if (h && e.button === 0) dragStart(ctx, e, h); };
    const onUp = () => { if (categorySettling) return; S.down = false; if (S.later) setTimeout(() => { if (S.later && !S.down) { S.later = false; if (!busy(root)) JJ.router.render(); else patch(root); } }, 0); };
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
      S.saving = true;
      try { saveCell(ctx, t); } finally { setTimeout(() => { S.saving = false; if (S.pending) { S.pending = false; onData(root); } }, 0); }
    };
    const onSuggDown = (e) => { const li = e.target.closest(".bp-sugg li"); if (!li) return; e.preventDefault(); pickAirline(li.closest(".bp-air").querySelector(".bp-in--air"), li.dataset.code); };
    const onAirBlur = (e) => { if (e.target.matches(".bp-in--air")) setTimeout(() => closeSugg(e.target), 120); };
    // 로고를 못 불러오면 코드 글자로
    const onImgErr = (e) => { const img = e.target; if (img.tagName === "IMG" && img.closest(".bp-logo")) { const sp = img.closest(".bp-logo"); sp.textContent = img.dataset.code || ""; sp.classList.add("is-text"); } };
    box.addEventListener("pointerdown", onSuggDown);
    box.addEventListener("focusout", onAirBlur);
    box.addEventListener("error", onImgErr, true);
    box.addEventListener("input", onInput);
    box.addEventListener("change", onChange);
    box.addEventListener("keydown", onKey);
    box.addEventListener("focusout", onFocusOut);
    box.addEventListener("focusin", onFocusIn);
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
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", closeColors);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      if (C === ctx) C = null;
    };
  }

  return { render, mount, click, input, submit, calc, onData, busy, formHtml };
})();
