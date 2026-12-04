/**
 * 여행 계획 › 예산관리 › 공동 잔액 (2026-12-04, 사용자 요청)
 * 환불금을 서로에게 돌려주지 않고 여행 공동자금으로 모아 두었다가 다음 결제에 씀.
 *
 * 저장: 여행의 fund 항목 (서버 travelVersion 5 — 그 전 서버면 이 기기에만 두었다가 서버가 업데이트되면 보냄, travel.js)
 *   기록 한 건 = 거래 한 건. 고유 id 가 있어 같은 거래가 두 번 쌓이지 않고, 잔액 숫자 자체는 저장하지 않음(아래에서 계산).
 *   - refund : { type, budgetId(환불 원본 경비), amount(원), done(환불 완료 · false 면 환불 예정), date, receiver(실제 환불받은 사람),
 *               holder(지금 보관하는 사람), mode("fund" 공동 잔액 | "personal" 개인별 환급), memo, currency · foreignAmount · fxRate(외화일 때) }
 *   - use    : { type, budgetId(결제한 경비), amount(원), holder(누가 보관하던 돈을 썼는지), date, memo }
 *   - move   : { type, amount, from, to, date, memo }  보관자 변경 — 총액 · 정산은 그대로
 *   - adjust : { type, amount(+/−), holder, attr(+ 일 때 정산상 귀속), date, memo }  기타 조정
 *   사람 값은 경비의 결제자(payer)와 같은 groom(config.people[0]) · bride([1]) · both(공동) · ""(미정).
 *
 * 계산 (입력한 순서 = order 대로 한 번 훑음)
 *   - 경비 한 건의 지출 = 결제한 금액 − 완료된 환불(두 방식 모두). 환불은 수입이 아님. 공동 잔액 사용분도 지출에 그대로 포함.
 *   - 결제 재원 = 결제자의 현금(결제 금액 − 공동 잔액 사용) + 공동 잔액 사용분(그 돈의 귀속을 그대로 가져옴)
 *   - 환불을 공동 잔액에 넣으면 「돈 덩어리(lot)」 하나: 보관자 + 정산상 귀속(원본 결제의 재원 비율 그대로 — 50:50 이나 보관자 전액으로 가정하지 않음)
 *   - 사용 · 보관자 변경 · 차감 조정은 그 보관자의 덩어리를 먼저 들어온 것부터 꺼냄 → 귀속 비율이 유지됨
 *   - 결제자별 정산: 지출 부담(남은 지출의 재원 귀속) + 공동 잔액 몫(남은 덩어리의 귀속) = 여행에 낸 돈
 *   - 결제자가 「미정」이거나 근거가 없는 금액은 「미정」으로 두고 임의로 나누지 않음
 *   - 삭제(보관)한 경비에 묶인 사용 기록은 계산에서 빠짐(돈이 잔액으로 돌아감). 환불은 실제로 받은 돈이라 남김.
 */
window.JJ = window.JJ || {};

JJ.hmFund = (function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const num = (v) => { if (v == null || v === "") return null; const n = Number(String(v).replace(/,/g, "")); return isFinite(n) ? n : null; };
  const won = (n) => `${Math.round(n || 0).toLocaleString("ko-KR")}원`;
  const sgn = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(Math.round(n || 0)).toLocaleString("ko-KR");
  const fmt0 = (n) => (n == null ? "" : Math.round(n).toLocaleString("ko-KR"));
  const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  const shortDate = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? `${d.slice(5, 7)}.${d.slice(8, 10)}` : "—");
  const amt = (r) => Math.max(0, Math.round(num(r.amount) || 0));
  const names = () => (JJ.config && JJ.config.people) || ["준호", "조안"];
  const who = (k) => (k === "groom" ? names()[0] : k === "bride" ? names()[1] : k === "both" ? "공동" : "미정");
  const holderName = (k) => (k === "both" ? "공동 계좌" : who(k));
  const PEOPLE = () => [["groom", names()[0]], ["bride", names()[1]]];
  const HOLDERS = () => [...PEOPLE(), ["both", "공동 계좌"]];
  const PAYERS = () => [...PEOPLE(), ["both", "공동"], ["", "미정"]];
  const BUCKETS = ["groom", "bride", "both", ""];
  const TYPE = { refund: "환불 적립", pending: "환불 예정", personal: "개인 환급", use: "결제 사용", move: "보관자 변경", adjust: "기타 조정" };

  /* ---------- 계산 ---------- */
  const add = (v, k, n) => { if (n) v[k || ""] = (v[k || ""] || 0) + n; return v; };
  const addVec = (a, b, f) => { Object.keys(b).forEach((k) => add(a, k, b[k] * (f == null ? 1 : f))); return a; };
  const vsum = (v) => Object.values(v).reduce((s, n) => s + n, 0);
  const gross = (x) => JJ.hmBudget.line(x).paid; // 환불 전 결제 금액

  // ctx: { list(coll), trip? } · recs 를 주면 그 기록으로 계산 (지우거나 고치기 전에 미리 확인할 때)
  function compute(ctx, recs) {
    recs = recs || ctx.list("fund");
    const live = ctx.list("budget");
    const dead = ctx.trip && JJ.travel.trashed ? JJ.travel.trashed(ctx.trip) : [];
    const items = new Map([...dead, ...live].map((x) => [x.id, x]));
    const liveIds = new Set(live.map((x) => x.id));
    const per = {};
    const P = (id) => per[id] || (per[id] = { refunded: 0, fundIn: 0, pending: 0, used: 0, refunds: [], uses: [], useAttr: {}, usedSoFar: 0 });
    const lots = [];
    const short = [];
    let deposited = 0, used = 0, adjusted = 0;
    // 보관자의 덩어리를 먼저 들어온 것부터 꺼냄 → [{ attr, amt }]. 모자라면 귀속 「미정」으로 채우고 기록
    const take = (holder, n, rec) => {
      const out = [];
      let need = n;
      for (const lot of lots) {
        if (need <= 0) break;
        if (lot.holder !== holder || lot.amt <= 0) continue;
        const k = Math.min(lot.amt, need), f = k / lot.amt;
        const piece = addVec({}, lot.attr, f);
        addVec(lot.attr, piece, -1);
        lot.amt -= k; need -= k;
        out.push({ attr: piece, amt: k });
      }
      if (need > 0.5) { short.push({ rec, holder, amt: need }); out.push({ attr: { "": need }, amt: need }); }
      return out;
    };
    // 그 순간까지의 결제 재원 (현금은 결제자, 공동 잔액 사용분은 그 귀속)
    const funding = (x) => {
      const g = gross(x), p = P(x.id);
      return add(addVec({}, p.useAttr), x.payer || "", Math.max(0, g - p.usedSoFar));
    };
    recs.slice().sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.id).localeCompare(String(b.id))).forEach((r) => {
      const n = amt(r);
      if (r.type === "refund") {
        const p = P(r.budgetId);
        p.refunds.push(r);
        if (!r.done) { p.pending += n; return; }
        p.refunded += n;
        if (r.mode !== "fund") return;
        p.fundIn += n;
        deposited += n;
        const x = items.get(r.budgetId), g = x ? gross(x) : 0;
        const vec = g > 0 ? addVec({}, funding(x), Math.min(n, g) / g) : {};
        if (n > g) add(vec, "", n - g);
        lots.push({ holder: r.holder || r.receiver || "", attr: vec, amt: n, src: r.id });
      } else if (r.type === "use") {
        if (!liveIds.has(r.budgetId)) return;
        const p = P(r.budgetId);
        p.uses.push(r);
        p.used += n; p.usedSoFar += n;
        used += n;
        take(r.holder || "", n, r).forEach((pc) => addVec(p.useAttr, pc.attr));
      } else if (r.type === "move") {
        take(r.from || "", n, r).forEach((pc) => lots.push({ holder: r.to || "", attr: pc.attr, amt: pc.amt, src: r.id }));
      } else if (r.type === "adjust") {
        const s = Math.round(num(r.amount) || 0);
        adjusted += s;
        if (s > 0) lots.push({ holder: r.holder || "", attr: { [r.attr || ""]: s }, amt: s, src: r.id });
        else if (s < 0) take(r.holder || "", -s, r);
      }
    });
    const byHolder = {}, share = {};
    lots.forEach((l) => { if (l.amt > 0.5) { add(byHolder, l.holder, l.amt); addVec(share, l.attr); } });
    // 결제자별 지출 부담: 남은 지출(결제 − 환불)을 재원 비율대로
    const spent = {};
    live.forEach((x) => {
      const g = gross(x);
      if (g <= 0) return;
      const p = per[x.id];
      const net = Math.max(0, g - (p ? Math.min(p.refunded, g) : 0));
      const f = funding(x);
      addVec(spent, f, net / g);
    });
    const balance = vsum(byHolder);
    return { per, byHolder, share, spent, balance, deposited, used, adjusted, short, recs, items, liveIds };
  }
  // 경비 한 건의 환불 · 사용 요약 (budget.js 의 calc 가 씀)
  const itemOf = (F, id) => (F && F.per[id]) || { refunded: 0, fundIn: 0, pending: 0, used: 0, refunds: [], uses: [] };

  /* ---------- 대시보드 (개요) · 작은 요약 (경비 계획 왼쪽) ---------- */
  function holdersText(F) {
    const hs = HOLDERS().filter(([k]) => (F.byHolder[k] || 0) > 0.5).map(([k, n]) => `${esc(n)} <b>${won(F.byHolder[k])}</b>`);
    const odd = (F.byHolder[""] || 0) > 0.5 ? [`보관자 미정 <b>${won(F.byHolder[""])}</b>`] : [];
    return [...hs, ...odd].join('<span class="bf-dot" aria-hidden="true"></span>') || "보관 중인 돈 없음";
  }
  function strip(ctx, F) {
    const empty = !F.recs.length;
    return `<section class="bf${empty ? " bf--empty" : ""}" aria-labelledby="bf-t">
      <button class="bf__open" type="button" data-fund-open aria-describedby="bf-d">
        <span class="bf__l"><span class="bd-label" id="bf-t">공동 잔액</span><b class="bf__total">${won(F.balance)}</b></span>
        <span class="bf__r" id="bf-d">${empty
          ? `<span class="bf__hint">결제를 환불받으면 서로 돌려주지 않고 여기에 모아 다음 결제에 쓸 수 있어요.</span>`
          : `<span class="bf__stats"><span>누적 환불 적립 <b>${won(F.deposited)}</b></span><span>누적 사용 <b>${won(F.used)}</b></span>${F.adjusted ? `<span>조정 <b>${sgn(F.adjusted)}원</b></span>` : ""}</span>
             <span class="bf__holders">${holdersText(F)}</span>`}</span>
        <span class="bf__go">내역 · 정산</span>
      </button>
      ${F.short.length ? `<p class="bd-note">공동 잔액보다 많이 쓴 기록이 있어요. 내역에서 확인해 주세요.</p>` : ""}
    </section>`;
  }
  function mini(F) {
    return `<button class="bf-mini" type="button" data-fund-open><span>공동 잔액</span><b>${won(F.balance)}</b></button>`;
  }

  /* ---------- 경비 한 줄에 붙는 글 · 상태 ---------- */
  function meta(F, x) {
    const p = itemOf(F, x.id);
    return [
      p.refunded ? `환불 ${won(p.refunded)}` : "",
      p.pending ? `환불 예정 ${won(p.pending)}` : "",
      p.used ? `공동 잔액 사용 ${won(p.used)}` : "",
      x.payer && (num(x.actual) || x.status === "paid") ? `결제 ${who(x.payer)}` : "",
    ].filter(Boolean);
  }

  /* ---------- 공통: 모달 · 선택 칸 ---------- */
  const tripCtx = (trip) => ({ trip, list: (c) => JJ.travel.items(trip, c), info: () => (JJ.travel.trip(trip) || {}).info || {} });
  const syncNote = () => (JJ.travel.collSync && JJ.travel.collSync("fund") === "unsupported"
    ? `<p class="bf-sync">서버가 아직 공동 잔액을 받지 않아 이 기록은 이 기기에만 저장돼요. 서버가 업데이트되면 자동으로 드라이브에 올라가요.</p>` : "");
  const radios = (name, list, cur, label) => `<div class="bf-seg" role="radiogroup" aria-label="${esc(label)}">${list.map(([k, n]) =>
    `<label><input type="radio" name="${name}" value="${esc(k)}"${k === cur ? " checked" : ""}><span>${esc(n)}</span></label>`).join("")}</div>`;
  const money = (inp) => {
    const raw = inp.value.replace(/[^0-9]/g, "");
    const next = raw ? Number(raw).toLocaleString("ko-KR") : "";
    if (next !== inp.value) inp.value = next;
  };
  const put = (trip, item) => JJ.travel.put(trip, "fund", item);
  const remove = (trip, id) => JJ.travel.remove(trip, "fund", id);
  const titleOf = (F, id) => { const x = F.items.get(id); return x ? x.title || "이름 없는 항목" : "삭제된 항목"; };
  // 두 번 눌러 삭제 (브라우저 확인창 대신)
  function twice(btn, go) {
    if (btn.dataset.armed) { go(); return; }
    btn.dataset.armed = "1";
    const was = btn.textContent;
    btn.textContent = "한 번 더";
    btn.classList.add("is-armed");
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = was; btn.classList.remove("is-armed"); } }, 3000);
  }
  // 이 기록을 바꾸면 잔액이 모자라게 되는지 (다른 사람이 이미 쓴 돈을 지우는 것 막기)
  const breaks = (trip, recs) => compute(tripCtx(trip), recs).short.length > compute(tripCtx(trip)).short.length;
  // 화면 밖 모달: 데이터가 바뀌면 다시 그림
  function live(dlg, draw) {
    const on = () => { if (dlg.open) draw(); };
    document.addEventListener("jj:travel", on);
    dlg.addEventListener("close", () => document.removeEventListener("jj:travel", on));
  }

  /* ---------- 환불 처리 ---------- */
  function refund(trip, budgetId) {
    const ctx = tripCtx(trip);
    const base = ctx.list("budget").find((x) => x.id === budgetId);
    if (!base) return;
    const foreign = !!base.currency && base.currency !== "KRW";
    const dlg = JJ.overlay.dialog("bc bf-dlg", "bf-rf-t", `<div class="bc-head"><div><h2 id="bf-rf-t">환불 처리</h2><p>${esc(base.title || "이름 없는 항목")}</p></div><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
      <div class="bc-scroll">
        <dl class="bc-info" data-info></dl>
        <div data-list></div>
        <form class="bf-form" data-form novalidate>
          <h3 class="bf-h">새 환불</h3>
          <div class="bf-row"><span class="bc-lab">환불 상태</span>${radios("done", [["1", "환불 완료"], ["0", "환불 예정"]], "1", "환불 상태")}</div>
          ${foreign ? `<div class="bf-two"><label class="bf-field"><span class="bc-lab">외화 환불 금액(${esc(base.currency)})</span><input class="bf-in" name="fa" type="text" inputmode="decimal" autocomplete="off"></label>
            <label class="bf-field"><span class="bc-lab">적용 환율</span><input class="bf-in" name="fx" type="text" inputmode="decimal" autocomplete="off" value="${esc(base.fxRate || "")}"></label></div>` : ""}
          <label class="bf-field"><span class="bc-lab">환불 금액(원)</span><span class="bf-won"><input class="bf-in" name="amount" type="text" inputmode="numeric" autocomplete="off" placeholder="0"><button class="bd-btn bd-btn--sm" type="button" data-all>전액</button></span></label>
          <label class="bf-field" data-datebox><span class="bc-lab">환불 완료일</span><input class="bf-in" name="date" type="date" value="${today()}"></label>
          <div class="bf-row"><span class="bc-lab">실제 환불받은 사람</span>${radios("receiver", HOLDERS(), base.payer && base.payer !== "both" ? base.payer : "", "실제 환불받은 사람")}</div>
          <div class="bf-row"><span class="bc-lab">처리 방식</span>${radios("mode", [["fund", "공동 잔액으로 보관"], ["personal", "개인별 환급"]], "fund", "처리 방식")}</div>
          <div class="bf-row" data-holderbox><span class="bc-lab">지금 보관하는 사람</span>${radios("holder", HOLDERS(), base.payer && base.payer !== "both" ? base.payer : "", "보관하는 사람")}</div>
          <label class="bf-field"><span class="bc-lab">메모</span><input class="bf-in" name="memo" type="text" maxlength="100" autocomplete="off" placeholder="예: 숙소 예약 취소"></label>
          <p class="bc-err" role="alert" data-err></p>
          ${syncNote()}
        </form>
      </div>
      <div class="bc-foot"><button class="bd-btn" type="button" data-close>닫기</button><button class="bd-btn bc-go" type="button" data-go>환불 저장</button></div>`);
    const $ = (s) => dlg.querySelector(s), form = $("[data-form]"), el = form.elements;
    const read = () => {
      const x = ctx.list("budget").find((y) => y.id === budgetId);
      if (!x) return null;
      const F = compute(ctx), p = itemOf(F, budgetId), g = gross(x);
      return { x, F, p, g, left: Math.max(0, g - p.refunded - p.pending) };
    };
    const draw = () => {
      const m = read();
      if (!m) { dlg.close(); JJ.toast("이미 삭제된 항목이에요."); return; }
      $("[data-info]").innerHTML = `<div><dt>결제한 금액</dt><dd>${won(m.g)}</dd></div><div><dt>환불 누계</dt><dd>${won(m.p.refunded)}${m.p.pending ? ` <small>· 예정 ${won(m.p.pending)}</small>` : ""}</dd></div><div><dt>더 환불받을 수 있는 금액</dt><dd>${won(m.left)}</dd></div>`;
      $("[data-list]").innerHTML = m.p.refunds.length ? `<h3 class="bf-h">환불 기록</h3><ul class="bf-list">${m.p.refunds.map((r) => `<li>
          <span class="bf-list__d">${shortDate(r.date)}</span>
          <span class="bf-list__t">${r.done ? (r.mode === "fund" ? `공동 잔액 · ${esc(holderName(r.holder))} 보관` : `개인 환급 · ${esc(who(r.receiver))}`) : "환불 예정"}${r.currency && r.foreignAmount != null ? ` <small>${esc(r.foreignAmount)} ${esc(r.currency)} × ${esc(r.fxRate)}</small>` : ""}${r.memo ? ` <small>${esc(r.memo)}</small>` : ""}</span>
          <b class="bf-list__a">${won(amt(r))}</b>
          <span class="bf-list__b">${r.done ? "" : `<button class="bd-btn bd-btn--sm" type="button" data-done="${esc(r.id)}">환불 완료로</button>`}<button class="bd-btn bd-btn--sm bf-del" type="button" data-del="${esc(r.id)}">삭제</button></span>
        </li>`).join("")}</ul>` : "";
      $("[data-go]").disabled = m.left <= 0;
      if (m.left <= 0 && !$("[data-err]").textContent) $("[data-err]").textContent = m.g > 0 ? "더 환불받을 금액이 없어요." : "결제한 금액이 없어 환불할 수 없어요.";
    };
    const sync = () => {
      const done = el.done.value === "1", fund = el.mode.value === "fund";
      $("[data-datebox] .bc-lab").textContent = done ? "환불 완료일" : "환불 예정일";
      JJ.motion.resize(form, () => { $("[data-holderbox]").hidden = !fund; });
    };
    const fxCalc = () => {
      if (!foreign) return;
      const fa = num(el.fa.value), fx = num(el.fx.value);
      if (fa != null && fx != null) el.amount.value = fmt0(fa * fx);
    };
    form.addEventListener("input", (e) => {
      if (e.target.name === "amount") money(e.target);
      if (e.target.name === "fa" || e.target.name === "fx") fxCalc();
      if (e.target.name === "receiver" && !form.dataset.holderTouched) { const h = form.querySelector(`[name="holder"][value="${CSS.escape(e.target.value)}"]`); if (h) h.checked = true; }
      if (e.target.name === "holder") form.dataset.holderTouched = "1";
      $("[data-err]").textContent = "";
      sync();
    });
    form.addEventListener("submit", (e) => e.preventDefault());
    const save = () => {
      const m = read();
      if (!m) return;
      const n = Math.round(num(el.amount.value) || 0), done = el.done.value === "1", mode = el.mode.value;
      const err = (t) => { $("[data-err]").textContent = t; };
      if (n <= 0) return err("환불 금액을 적어 주세요.");
      if (n > m.left) return err(`더 환불받을 수 있는 금액 ${won(m.left)}을 넘을 수 없어요.`);
      if (done && !el.date.value) return err("환불 완료일을 적어 주세요.");
      if (!el.receiver.value) return err("실제 환불받은 사람을 골라 주세요.");
      if (done && mode === "fund" && !el.holder.value) return err("지금 보관하는 사람을 골라 주세요.");
      const rec = { type: "refund", budgetId, amount: n, done, date: el.date.value || "", receiver: el.receiver.value, holder: mode === "fund" ? el.holder.value : "", mode, memo: el.memo.value.trim() };
      if (foreign) Object.assign(rec, { currency: base.currency, foreignAmount: num(el.fa.value), fxRate: num(el.fx.value) });
      put(trip, rec);
      JJ.toast(!done ? `환불 예정 ${won(n)}을 기록했어요.` : mode === "fund" ? `${won(n)}을 공동 잔액에 적립했어요.` : `${won(n)}을 개인별 환급으로 기록했어요.`);
      form.reset();
      el.date.value = today();
      delete form.dataset.holderTouched;
      sync();
      draw();
    };
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if ("go" in b.dataset) save();
      else if ("all" in b.dataset) { const m = read(); if (m) { el.amount.value = fmt0(m.left); $("[data-err]").textContent = ""; } }
      else if (b.dataset.done) {
        const r = ctx.list("fund").find((y) => y.id === b.dataset.done);
        if (r) { put(trip, { ...r, done: true, date: r.date || today(), holder: r.mode === "fund" ? r.holder || r.receiver || "" : "" }); JJ.toast(r.mode === "fund" ? `${won(amt(r))}을 공동 잔액에 적립했어요.` : "환불 완료로 바꿨어요."); }
      } else if (b.dataset.del) {
        const id = b.dataset.del;
        twice(b, () => {
          const rest = ctx.list("fund").filter((y) => y.id !== id);
          if (breaks(trip, rest)) { JJ.toast("이 환불금은 이미 결제에 쓰여서 지울 수 없어요. 먼저 그 사용 기록을 지워 주세요."); return; }
          remove(trip, id);
          JJ.toast("환불 기록을 지웠어요.");
        });
      }
    });
    live(dlg, draw);
    sync();
    draw();
    el.amount.focus();
  }

  /* ---------- 결제 (+ 공동 잔액 사용) · 결제 정보 ----------
     mode: "partial" 이번 결제 금액을 더함 · "paid" 남은 금액을 모두 결제 · "info" 이미 결제한 금액의 결제자 · 공동 잔액 사용만 고침
     onPay(status, actual, payer) 는 budget.js 가 경비를 저장 */
  function pay(ctx0, key, mode, onPay) {
    const trip = ctx0.trip, ctx = tripCtx(trip);
    const read = () => {
      const x = ctx.list("budget").find((y) => y.id === key);
      if (!x) return null;
      const l = JJ.hmBudget.line(x), total = l.est != null ? l.est : l.act || 0, paid = l.st === "paid" ? l.paid : l.st === "partial" ? l.paid : 0;
      const F = compute(ctx), p = itemOf(F, key);
      return { x, total, paid, left: Math.max(0, total - paid), F, p };
    };
    let m = read();
    if (!m) return;
    if (mode !== "info" && m.left <= 0) return JJ.toast("남은 결제 금액이 없어요.");
    const T = { partial: "부분 결제", paid: "결제 완료", info: "결제 정보 · 공동 잔액" }[mode];
    const dlg = JJ.overlay.dialog("bc bf-dlg", "bf-pay-t", `<div class="bc-head"><div><h2 id="bf-pay-t">${T}</h2><p>${esc(m.x.title || "이름 없는 항목")}</p></div><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
      <div class="bc-scroll">
        <dl class="bc-info" data-info></dl>
        <form class="bf-form" data-form novalidate>
          ${mode === "info" ? "" : `<label class="bf-field"><span class="bc-lab">${mode === "paid" ? "이번 결제 금액(남은 금액 전부)" : "이번에 결제한 금액"}</span><span class="bf-won"><input class="bf-in" name="pay" type="text" inputmode="numeric" autocomplete="off" placeholder="0"${mode === "paid" ? ` readonly value="${fmt0(m.left)}"` : ""}><span aria-hidden="true">원</span></span></label>`}
          <label class="bf-check"><input type="checkbox" name="use"${mode === "info" && m.F.balance > 0 ? " checked" : ""}${m.F.balance > 0 ? "" : " disabled"}><span>공동 잔액 사용</span><small data-avail></small></label>
          <div class="bf-use" data-usebox hidden>
            <div class="bf-row" data-hbox><span class="bc-lab">누가 보관하던 돈을 쓸까요</span><div data-holders></div></div>
            <label class="bf-field"><span class="bc-lab">이번 결제에 사용할 공동 잔액</span><span class="bf-won"><input class="bf-in" name="fund" type="text" inputmode="numeric" autocomplete="off" placeholder="0"><button class="bd-btn bd-btn--sm" type="button" data-max>전액 사용</button></span></label>
          </div>
          <p class="bf-calc" data-calc></p>
          <div class="bf-row"><span class="bc-lab">실제 결제자${mode === "info" ? "" : " (추가로 낸 돈)"}</span>${radios("payer", PAYERS(), m.x.payer || "", "실제 결제자")}</div>
          <p class="bc-err" role="alert" data-err></p>
          <div data-uses></div>
          ${syncNote()}
        </form>
      </div>
      <div class="bc-foot"><button class="bd-btn" type="button" data-close>취소</button><button class="bd-btn bc-go" type="button" data-go>저장</button></div>`);
    const $ = (s) => dlg.querySelector(s), form = $("[data-form]"), el = form.elements;
    const holdersWith = () => HOLDERS().concat([["", "보관자 미정"]]).filter(([k]) => (m.F.byHolder[k] || 0) > 0.5);
    const holder = () => { const r = form.querySelector('[name="h"]:checked'); return r ? r.value : (holdersWith()[0] || [""])[0]; };
    const draw = () => {
      $("[data-info]").innerHTML = `<div><dt>총 금액</dt><dd>${won(m.total)}</dd></div><div><dt>결제한 금액</dt><dd>${won(m.paid)}${m.p.used ? ` <small>· 공동 잔액 ${won(m.p.used)}</small>` : ""}</dd></div><div><dt>${mode === "info" ? "공동 잔액" : "남은 결제 금액"}</dt><dd>${won(mode === "info" ? m.F.balance : m.left)}</dd></div>`;
      const hs = holdersWith(), cur = holder();
      $("[data-holders]").innerHTML = radios("h", hs.map(([k, n]) => [k, `${n} ${won(m.F.byHolder[k])}`]), hs.some(([k]) => k === cur) ? cur : (hs[0] || [""])[0], "보관자");
      $("[data-hbox]").hidden = hs.length < 2;
      $("[data-avail]").textContent = m.F.balance > 0 ? `사용 가능 ${won(m.F.balance)}` : "사용할 수 있는 공동 잔액이 없어요";
      $("[data-uses]").innerHTML = m.p.uses.length ? `<h3 class="bf-h">이 항목에 쓴 공동 잔액</h3><ul class="bf-list">${m.p.uses.map((u) => `<li><span class="bf-list__d">${shortDate(u.date)}</span><span class="bf-list__t">${esc(holderName(u.holder))} 보관분${u.memo ? ` <small>${esc(u.memo)}</small>` : ""}</span><b class="bf-list__a">${won(amt(u))}</b><span class="bf-list__b"><button class="bd-btn bd-btn--sm bf-del" type="button" data-unuse="${esc(u.id)}">되돌리기</button></span></li>`).join("")}</ul>` : "";
      calc();
    };
    // 이번 결제 · 공동 잔액 · 추가 결제 금액 미리 보기 (오류면 저장 막음)
    const calc = () => {
      const on = el.use.checked && !el.use.disabled;
      $("[data-usebox]").hidden = !on;
      const payN = mode === "info" ? 0 : Math.round(num(el.pay.value) || 0);
      const room = mode === "info" ? Math.max(0, m.paid - m.p.used) : payN; // 공동 잔액으로 낼 수 있는 한도
      const avail = m.F.byHolder[holder()] || 0;
      const f = on ? Math.round(num(el.fund.value) || 0) : 0;
      let e = "";
      if (mode === "partial" && el.pay.value && payN <= 0) e = "0원보다 큰 금액을 적어 주세요.";
      else if (mode === "partial" && payN > m.left) e = `남은 결제 금액 ${won(m.left)}을 넘을 수 없어요.`;
      else if (f > avail) e = `공동 잔액(${holderName(holder())} 보관 ${won(avail)})보다 많이 쓸 수 없어요.`;
      else if (f > room) e = mode === "info" ? `결제한 금액 중 아직 공동 잔액으로 처리하지 않은 ${won(room)}까지만 쓸 수 있어요.` : `이번 결제 금액 ${won(payN)}보다 많이 쓸 수 없어요.`;
      $("[data-err]").textContent = e;
      $("[data-calc]").innerHTML = mode === "info"
        ? (f ? `공동 잔액 ${won(f)}을 이 결제에 쓰면 남는 공동 잔액은 <b>${won(m.F.balance - f)}</b>이에요.` : "")
        : payN > 0 ? `전체 지출 <b>${won(payN)}</b> = 공동 잔액 <b>${won(f)}</b> + 새로 결제 <b>${won(payN - f)}</b>${f ? ` · 결제 후 공동 잔액 <b>${won(m.F.balance - f)}</b>` : ""}` : "";
      $("[data-go]").disabled = !!e || (mode === "partial" && payN <= 0);
      return e ? null : { payN, f };
    };
    form.addEventListener("input", (e) => { if (["pay", "fund"].includes(e.target.name)) money(e.target); calc(); });
    form.addEventListener("change", calc);
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.target.matches("input[type=text]")) { e.preventDefault(); save(); } });
    const save = () => {
      const now = read();
      if (!now) { dlg.close(); JJ.toast("이미 삭제된 항목이에요."); return; }
      if (now.paid !== m.paid || now.total !== m.total || now.F.balance !== m.F.balance) { m = now; draw(); JJ.toast("금액이 바뀌었어요. 다시 확인해 주세요."); return; }
      const v = calc();
      if (!v) return;
      const payer = el.payer.value;
      dlg.close();
      if (v.f > 0) put(trip, { type: "use", budgetId: key, amount: v.f, holder: holder(), date: today(), memo: "" });
      if (mode === "info") { if (payer !== (m.x.payer || "")) onPay(null, null, payer); JJ.toast(v.f ? `공동 잔액 ${won(v.f)}을 이 결제에 썼어요.` : "결제 정보를 저장했어요."); return; }
      const actual = m.paid + v.payN;
      onPay(actual >= m.total ? "paid" : "partial", actual, payer);
      JJ.toast(v.f ? `${won(v.payN)} 결제 (공동 잔액 ${won(v.f)} + 새로 결제 ${won(v.payN - v.f)})를 저장했어요.` : actual >= m.total ? "전액을 결제해 「결제 완료」로 바꿨어요." : `${won(v.payN)} 결제를 저장했어요.`);
    };
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if ("go" in b.dataset) save();
      else if ("max" in b.dataset) {
        const payN = mode === "info" ? Math.max(0, m.paid - m.p.used) : Math.round(num(el.pay.value) || 0);
        el.fund.value = fmt0(Math.min(payN, m.F.byHolder[holder()] || 0));
        calc();
      } else if (b.dataset.unuse) {
        const id = b.dataset.unuse;
        twice(b, () => { remove(trip, id); JJ.toast("공동 잔액 사용을 되돌렸어요. 그만큼 잔액으로 돌아갔어요."); });
      }
    });
    live(dlg, () => { const now = read(); if (!now) { dlg.close(); return; } m = now; draw(); });
    draw();
    (mode === "partial" ? el.pay : el.use.disabled ? el.payer[0] : el.use).focus();
  }

  /* ---------- 공동 잔액 내역 · 정산 ---------- */
  function rows(F) {
    return F.recs.map((r) => {
      const n = amt(r), id = r.budgetId || "";
      const base = { r, id, date: r.date || "", order: r.order || 0 };
      if (r.type === "refund") {
        const kind = !r.done ? "pending" : r.mode === "fund" ? "refund" : "personal";
        return { ...base, kind, title: r.memo || titleOf(F, id), sub: r.memo ? titleOf(F, id) : "", amount: kind === "refund" ? n : 0, shown: kind === "refund" ? `+${fmt0(n)}` : fmt0(n), holder: kind === "refund" ? holderName(r.holder) : kind === "personal" ? `${who(r.receiver)} 받음` : "—" };
      }
      if (r.type === "use") { const off = !F.liveIds.has(id); return { ...base, kind: "use", title: titleOf(F, id), sub: off ? "원본 항목이 삭제되어 잔액으로 돌아감" : r.memo, amount: off ? 0 : -n, shown: off ? fmt0(n) : `−${fmt0(n)}`, holder: holderName(r.holder), off }; }
      if (r.type === "move") return { ...base, kind: "move", title: r.memo || "보관자 변경", sub: "", amount: 0, shown: fmt0(n), holder: `${holderName(r.from)} → ${holderName(r.to)}` };
      const s = Math.round(num(r.amount) || 0);
      return { ...base, kind: "adjust", title: r.memo || "기타 조정", sub: s > 0 ? `정산상 귀속 ${who(r.attr)}` : "", amount: s, shown: sgn(s), holder: holderName(r.holder) };
    }).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.order - a.order));
  }
  function settleHtml(F) {
    const keys = BUCKETS.filter((k) => Math.abs(F.spent[k] || 0) > 0.5 || Math.abs(F.share[k] || 0) > 0.5);
    if (!keys.length) return `<p class="bd-empty">결제자를 정한 결제가 생기면 사람마다 낸 돈이 보여요.</p>`;
    const r = (k) => Math.round(F.spent[k] || 0) + Math.round(F.share[k] || 0);
    return `<table class="bf-table bf-table--settle"><thead><tr><th scope="col">결제자</th><th scope="col" class="num">지출 부담</th><th scope="col" class="num">공동 잔액 몫</th><th scope="col" class="num">여행에 낸 돈</th></tr></thead>
      <tbody>${keys.map((k) => `<tr><th scope="row">${esc(who(k))}</th><td class="num">${won(F.spent[k])}</td><td class="num">${won(F.share[k])}</td><td class="num"><b>${won(r(k))}</b></td></tr>`).join("")}</tbody></table>
      <p class="bf-sub">지출 부담은 환불을 뺀 실제 지출을 결제 재원대로, 공동 잔액 몫은 남은 잔액을 원래 결제한 사람 비율대로 나눈 금액이에요. 보관자는 돈이 있는 곳일 뿐 정산에는 영향이 없어요.${keys.includes("") ? " 결제자가 「미정」인 결제는 나누지 않고 따로 보여요." : ""}</p>`;
  }
  function open(trip) {
    const ctx = tripCtx(trip);
    const st = { form: "" };
    const dlg = JJ.overlay.dialog("bc bf-dlg bf-dlg--wide", "bf-led-t", `<div class="bc-head"><div><h2 id="bf-led-t">공동 잔액</h2><p>환불금을 모아 두고 다음 여행 경비에 쓰는 공동자금</p></div><button class="bc-x" type="button" data-close aria-label="닫기"></button></div>
      <div class="bc-scroll" data-body></div>`);
    const body = dlg.querySelector("[data-body]");
    const formHtml = (F) => {
      const hs = HOLDERS().filter(([k]) => (F.byHolder[k] || 0) > 0.5);
      if (st.form === "move") return `<form class="bf-form bf-inline" data-f="move" novalidate><h3 class="bf-h">보관자 변경</h3>
        <div class="bf-row"><span class="bc-lab">보내는 사람</span>${radios("from", hs.length ? hs.map(([k, n]) => [k, `${n} ${won(F.byHolder[k])}`]) : [["", "보관 중인 돈 없음"]], (hs[0] || [""])[0], "보내는 사람")}</div>
        <div class="bf-row"><span class="bc-lab">받는 사람</span>${radios("to", HOLDERS(), "", "받는 사람")}</div>
        <div class="bf-two"><label class="bf-field"><span class="bc-lab">금액(원)</span><input class="bf-in" name="amount" type="text" inputmode="numeric" autocomplete="off"></label><label class="bf-field"><span class="bc-lab">날짜</span><input class="bf-in" name="date" type="date" value="${today()}"></label></div>
        <label class="bf-field"><span class="bc-lab">메모</span><input class="bf-in" name="memo" type="text" maxlength="100" autocomplete="off"></label>
        <p class="bc-err" role="alert" data-err></p><div class="bf-acts"><button class="bd-btn bd-btn--sm" type="button" data-cancel>취소</button><button class="bd-btn bd-btn--sm bc-go" type="button" data-save>보관자 변경</button></div></form>`;
      if (st.form === "adjust") return `<form class="bf-form bf-inline" data-f="adjust" novalidate><h3 class="bf-h">기타 조정</h3>
        <div class="bf-row"><span class="bc-lab">구분</span>${radios("sign", [["1", "더하기"], ["-1", "빼기"]], "1", "구분")}</div>
        <div class="bf-row"><span class="bc-lab">보관자</span>${radios("holder", HOLDERS(), "", "보관자")}</div>
        <div class="bf-row" data-attr><span class="bc-lab">정산상 귀속 (누구의 돈인지)</span>${radios("attr", PAYERS(), "", "정산상 귀속")}</div>
        <div class="bf-two"><label class="bf-field"><span class="bc-lab">금액(원)</span><input class="bf-in" name="amount" type="text" inputmode="numeric" autocomplete="off"></label><label class="bf-field"><span class="bc-lab">날짜</span><input class="bf-in" name="date" type="date" value="${today()}"></label></div>
        <label class="bf-field"><span class="bc-lab">메모 (필수)</span><input class="bf-in" name="memo" type="text" maxlength="100" autocomplete="off" placeholder="예: 환전 수수료"></label>
        <p class="bc-err" role="alert" data-err></p><div class="bf-acts"><button class="bd-btn bd-btn--sm" type="button" data-cancel>취소</button><button class="bd-btn bd-btn--sm bc-go" type="button" data-save>조정 저장</button></div></form>`;
      return "";
    };
    const draw = () => {
      const F = compute(ctx), R = rows(F);
      const kept = st.form && body.querySelector("[data-f]") ? body.querySelector("[data-f]") : null;
      body.innerHTML = `<section class="bf-sum">
          <div class="bf-sum__main"><span class="bc-lab">현재 사용 가능 잔액</span><b>${won(F.balance)}</b></div>
          <dl class="bf-sum__list"><div><dt>누적 환불 적립</dt><dd>${won(F.deposited)}</dd></div><div><dt>누적 사용</dt><dd>${won(F.used)}</dd></div>${F.adjusted ? `<div><dt>기타 조정</dt><dd>${sgn(F.adjusted)}원</dd></div>` : ""}</dl>
          <div class="bf-sum__hold"><span class="bc-lab">보관자별</span><p>${holdersText(F)}</p></div>
        </section>
        ${F.short.length ? `<p class="bd-note">공동 잔액보다 많이 쓴 기록이 ${F.short.length}건 있어요 (모자란 ${won(F.short.reduce((s, x) => s + x.amt, 0))}). 두 사람이 동시에 썼을 수 있으니 사용 기록을 확인해 주세요.</p>` : ""}
        <div class="bf-tools"><button class="bd-btn bd-btn--sm" type="button" data-form="move"${F.balance > 0 ? "" : " disabled"} aria-expanded="${st.form === "move"}">보관자 변경</button><button class="bd-btn bd-btn--sm" type="button" data-form="adjust" aria-expanded="${st.form === "adjust"}">기타 조정</button></div>
        <div data-formbox>${formHtml(F)}</div>
        <h3 class="bf-h">거래 내역</h3>
        ${R.length ? `<table class="bf-table"><thead><tr><th scope="col">날짜</th><th scope="col">내역</th><th scope="col">유형</th><th scope="col" class="num">금액</th><th scope="col">보관자</th><th scope="col"><span class="visually-hidden">관리</span></th></tr></thead>
          <tbody>${R.map((x) => `<tr class="bf-tr bf-tr--${x.kind}${x.off ? " is-off" : ""}"${x.id && F.items.has(x.id) && F.liveIds.has(x.id) ? ` data-goto="${esc(x.id)}" tabindex="0"` : ""}>
            <td>${shortDate(x.date)}</td><td><span class="bf-t">${esc(x.title)}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</td>
            <td><span class="bf-kind bf-kind--${x.kind}">${TYPE[x.kind]}</span></td><td class="num">${x.shown}</td><td>${esc(x.holder)}</td>
            <td class="bf-c-del">${x.kind === "move" || x.kind === "adjust" ? `<button class="bf-x" type="button" data-rm="${esc(x.r.id)}" aria-label="${esc(x.title)} 지우기">지우기</button>` : ""}</td></tr>`).join("")}</tbody></table>
          <p class="bf-sub">줄을 누르면 그 결제 항목으로 가요. 환불 · 사용 기록은 그 항목의 「결제 상태」 메뉴에서 고치거나 지울 수 있어요.</p>`
          : `<p class="bd-empty">아직 거래가 없어요. 경비 계획에서 결제한 항목의 「결제 상태」 → 「환불 처리」로 환불금을 적립해 보세요.</p>`}
        <h3 class="bf-h">결제자별 정산</h3>
        ${settleHtml(F)}
        ${syncNote()}`;
      // 입력 중이던 양식은 다시 그려도 값 유지
      if (kept) { const box = body.querySelector("[data-formbox]"); box.innerHTML = ""; box.append(kept); }
    };
    const saveForm = (f) => {
      const el = f.elements, err = (t) => { f.querySelector("[data-err]").textContent = t; };
      const F = compute(ctx), n = Math.round(num(el.amount.value) || 0);
      if (n <= 0) return err("금액을 적어 주세요.");
      if (f.dataset.f === "move") {
        const from = el.from.value, to = el.to.value;
        if (!to) return err("받는 사람을 골라 주세요.");
        if (from === to) return err("보내는 사람과 받는 사람이 같아요.");
        if (n > (F.byHolder[from] || 0)) return err(`${holderName(from)} 보관 금액 ${won(F.byHolder[from] || 0)}보다 많이 옮길 수 없어요.`);
        put(trip, { type: "move", amount: n, from, to, date: el.date.value || today(), memo: el.memo.value.trim() });
        JJ.toast(`${won(n)}의 보관자를 ${holderName(to)}(으)로 바꿨어요.`);
      } else {
        const s = Number(el.sign.value), holder = el.holder.value, memo = el.memo.value.trim();
        if (!holder) return err("보관자를 골라 주세요.");
        if (!memo) return err("조정한 까닭을 메모에 적어 주세요.");
        if (s < 0 && n > (F.byHolder[holder] || 0)) return err(`${holderName(holder)} 보관 금액 ${won(F.byHolder[holder] || 0)}보다 많이 뺄 수 없어요.`);
        put(trip, { type: "adjust", amount: s * n, holder, attr: s > 0 ? el.attr.value : "", date: el.date.value || today(), memo });
        JJ.toast(`공동 잔액을 ${sgn(s * n)}원 조정했어요.`);
      }
      st.form = "";
      draw();
    };
    body.addEventListener("input", (e) => {
      if (e.target.name === "amount") money(e.target);
      const f = e.target.closest("[data-f]");
      if (f) { f.querySelector("[data-err]").textContent = ""; const a = f.querySelector("[data-attr]"); if (a) a.hidden = f.elements.sign.value !== "1"; }
    });
    body.addEventListener("submit", (e) => e.preventDefault());
    const go = (id) => {
      const x = ctx.list("budget").find((y) => y.id === id);
      if (!x) return;
      dlg.close();
      JJ.hmBudget.reveal(trip, id);
    };
    body.addEventListener("keydown", (e) => { const tr = e.target.closest("tr[data-goto]"); if (tr && e.target === tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(tr.dataset.goto); } });
    body.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) { const tr = e.target.closest("tr[data-goto]"); if (tr) go(tr.dataset.goto); return; }
      const d = b.dataset;
      if (d.form) { st.form = st.form === d.form ? "" : d.form; JJ.motion.resize(body, draw); const f = body.querySelector("[data-f] input[name=amount]"); if (f) f.focus(); }
      else if ("cancel" in d) { st.form = ""; JJ.motion.resize(body, draw); }
      else if ("save" in d) saveForm(b.closest("[data-f]"));
      else if (d.rm) {
        const id = d.rm;
        twice(b, () => {
          if (breaks(trip, ctx.list("fund").filter((y) => y.id !== id))) { JJ.toast("이 기록을 지우면 이미 쓴 돈보다 잔액이 모자라요. 나중 기록부터 지워 주세요."); return; }
          remove(trip, id);
          JJ.toast("기록을 지웠어요.");
        });
      }
    });
    live(dlg, () => { if (!body.querySelector("[data-f] input:focus")) draw(); });
    draw();
  }

  return { compute, item: itemOf, strip, mini, meta, refund, pay, open, who };
})();
