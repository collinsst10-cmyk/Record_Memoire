/**
 * 여행 계획 › 예산관리 › 지출 분담 (2026-12-05, 사용자 요청)
 * 경비 계획의 세부항목(예산 줄)마다 준호 · 조안이 최종적으로 얼마를 부담할지 정하고,
 * 각자의 부담 예정 · 실제 부담 · 남은 부담을 보여 줌. 예산 항목은 따로 등록하지 않고 budget.js 의 calc 줄을 그대로 씀.
 *
 * 저장: 여행의 split 항목 (서버 travelVersion 6 — 그 전 서버면 이 기기에만 두었다가 서버가 업데이트되면 보냄, travel.js)
 *   줄 하나에 기록 하나, id = "sp-" + 줄 id(정해진 값이라 두 사람이 같은 줄을 정해도 기록이 늘지 않음)
 *   { id, line(예산 줄 id — 경비 id 또는 "cart:준비물id"), mode, groom?, bride?, ratio?, base? }
 *   - mode: "groom" 준호 전액 · "bride" 조안 전액 · "half" 50:50 · "ratio" 직접 배분(비율, ratio = 준호 %) · "amount" 직접 배분(금액)
 *   - 기록이 없으면 미배분 (새 예산 항목은 저절로 미배분)
 *   - amount 는 정할 때의 예산(base)을 함께 저장 → 예산이 바뀌면 금액을 고치지 않고 「재확인」으로 표시
 *   - 전액 · 50:50 은 바뀐 예산을 그대로 따르고, 비율은 비율을 유지 (원 단위: 준호 = 반올림, 조안 = 예산 − 준호 → 합계 오차 없음)
 *   - 예산 항목을 지우면(분류 보관 포함) 그 기록은 계산에서 빠질 뿐 지우지 않음 → 복구하면 그대로 돌아옴
 * 계산
 *   - 분담 기준 예산 = 경비 계획의 예상 경비(완료된 환불을 뺀 금액 — 개요 · 경비 계획과 같은 숫자). 환불은 분담 기록을 바꾸지 않음
 *   - 실제 부담 = 공동 잔액 정산(budget-fund.js)의 「지출 부담 + 공동 잔액 몫」 — 공동 잔액으로 낸 돈은 그 돈의 귀속대로, 중복 없음
 *   - 결제자가 「공동」 · 「미정」인 결제, 귀속을 알 수 없는 공동 잔액, 결제자를 적지 않는 준비물 구입은 「귀속 미정」으로 따로 — 임의로 나누지 않음
 *   - 남은 부담 = 부담 예정 − 실제 부담 (음수면 「더 냄」)
 */
window.JJ = window.JJ || {};

JJ.hmSplit = (function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const won = (n) => `${Math.round(n || 0).toLocaleString("ko-KR")}원`;
  const fmt0 = (n) => Math.round(n || 0).toLocaleString("ko-KR");
  const pct = (p) => (Math.round(p * 10) / 10).toFixed(1).replace(/\.0$/, "") + "%";
  const people = () => (JJ.config && JJ.config.people) || ["준호", "조안"];
  const MODES = [["none", "미배분"], ["groom", "전액"], ["bride", "전액"], ["half", "50:50"], ["custom", "직접"]];
  const modeName = (k) => (k === "groom" ? `${people()[0]} 전액` : k === "bride" ? `${people()[1]} 전액` : k === "half" ? "50:50" : k === "custom" ? "직접 배분" : "미배분");
  const idOf = (lineId) => "sp-" + String(lineId).replace(/[^\w-]/g, "_").slice(0, 56);
  const intOf = (v) => { const d = String(v == null ? "" : v).replace(/[^0-9]/g, ""); return d ? Number(d) : null; };

  // 화면 상태 (이 기기에서만): 보기 거르기 · 직접 배분 편집 중인 줄
  const S = { trip: "", show: "all", edit: null };

  /* ---------- 계산 ---------- */
  // 줄 하나: 예산(base) → 준호 · 조안 금액 · 상태(none 미배분 | check 재확인 | ok)
  function share(base, rec) {
    const mode = rec ? rec.mode : "none";
    if (mode === "groom") return { mode, g: base, b: 0, st: "ok" };
    if (mode === "bride") return { mode, g: 0, b: base, st: "ok" };
    if (mode === "half" || mode === "ratio") {
      const r = mode === "half" ? 50 : Math.min(100, Math.max(0, Number(rec.ratio) || 0));
      const g = Math.round((base * r) / 100);
      return { mode, ratio: r, g, b: base - g, st: "ok" };
    }
    if (mode === "amount") {
      const g = Math.max(0, Math.round(Number(rec.groom) || 0)), b = Math.max(0, Math.round(Number(rec.bride) || 0));
      return { mode, g, b, st: Math.round(Number(rec.base) || 0) === base && g + b === base ? "ok" : "check" };
    }
    return { mode: "none", g: 0, b: 0, st: "none" };
  }
  // m = budget.js 의 calc 결과, recs = split 기록
  function compute(m, recs) {
    const byLine = new Map((recs || []).map((r) => [r.line, r]));
    const rows = m.lines.map((l) => {
      const base = Math.max(0, Math.round(l.plan || 0));
      return { l, base, rec: byLine.get(l.id) || null, ...share(base, byLine.get(l.id)) };
    });
    const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
    const total = sum("base"), G = sum("g"), B = sum("b");
    // 줄마다 예산과 배분의 차이: 모자라면 미배분, 넘치면(예산이 줄어든 금액 배분 — 재확인) 초과 배분. 서로 상쇄하지 않음
    const gap = rows.map((r) => r.base - r.g - r.b);
    // 실제 부담: 공동 잔액 정산의 지출 부담 + 공동 잔액 몫 (budget-fund.js), 준비물 구입은 결제자를 적지 않아 「귀속 미정」
    const F = m.fund || { spent: {}, share: {} };
    const real = (k) => (F.spent[k] || 0) + (F.share[k] || 0);
    const cartPaid = rows.filter((r) => r.l.cart).reduce((s, r) => s + (r.l.paid || 0), 0);
    return {
      rows, total, G, B, un: gap.reduce((s, d) => s + Math.max(0, d), 0), over: gap.reduce((s, d) => s + Math.max(0, -d), 0),
      aG: real("groom"), aB: real("bride"), aX: real("both") + real("") + cartPaid,
      nNone: rows.filter((r) => r.st === "none").length, nCheck: rows.filter((r) => r.st === "check").length,
    };
  }

  /* ---------- 화면 ---------- */
  function render(ctx, m) {
    if (S.trip !== ctx.trip) Object.assign(S, { trip: ctx.trip, show: "all", edit: null });
    const R = compute(m, ctx.list("split"));
    if (S.edit && !R.rows.some((r) => r.l.id === S.edit.key)) S.edit = null;
    return `${top(R)}${list(m, R)}`;
  }
  function top(R) {
    const [p0, p1] = people();
    const base = Math.max(R.total, R.G + R.B + R.un) || 1;
    const w = (v) => (R.total ? (Math.max(0, v) / base) * 100 : 0);
    const segs = [["groom", p0, R.G], ["bride", p1, R.B], ...(R.un > 0 ? [["none", "미배분", R.un]] : [])];
    const bar = R.total ? `<div class="bd-bar bs-bar" role="img" aria-label="${esc(p0)} ${won(R.G)}, ${esc(p1)} ${won(R.B)}, 미배분 ${won(Math.max(0, R.un))}">
        <span class="bd-bar__track">${segs.map(([k, l, v]) => `<span class="bd-seg bd-seg--${k}" data-w="${w(v).toFixed(3)}" style="width:0%"><span class="bd-seg__in" data-fit>${esc(l)} ${R.total ? pct((v / R.total) * 100) : ""}</span></span>`).join("")}</span>
      </div>` : `<div class="bd-bar bd-bar--empty"><span>경비 계획에 예산을 적으면 분담 현황이 보여요</span></div>`;
    const rest = (plan, real) => {
      const d = plan - real;
      return d < 0 ? `<span class="bs-more">${won(-d)} 더 냄</span>` : won(d);
    };
    const row = (k, n, plan, real) => `<tr class="bs-who bs-who--${k}"><th scope="row"><i aria-hidden="true"></i>${esc(n)}</th>
      <td class="num"><b>${won(plan)}</b></td><td class="num">${R.total ? pct((plan / R.total) * 100) : "—"}</td>
      <td class="num">${won(real)}</td><td class="num">${rest(plan, real)}</td></tr>`;
    return `<section class="bd-top bs-top" aria-labelledby="bs-top-t">
      <div class="bd-top__l">
        <h2 class="bd-label" id="bs-top-t">전체 예산</h2>
        <p class="bd-total">${won(R.total)}</p>
        <p class="bs-top__un${R.un ? " is-on" : ""}">미배분 <b>${won(R.un)}</b></p>
        ${R.over ? `<p class="bs-top__un is-on">초과 배분 <b>${won(R.over)}</b></p>` : ""}
      </div>
      <div class="bd-top__r">
        ${bar}
        <table class="bs-sum">
          <thead><tr><th scope="col"><span class="visually-hidden">사람</span></th><th scope="col" class="num">부담 예정</th><th scope="col" class="num">비율</th><th scope="col" class="num">실제 부담</th><th scope="col" class="num">남은 부담</th></tr></thead>
          <tbody>${row("groom", p0, R.G, R.aG)}${row("bride", p1, R.B, R.aB)}</tbody>
        </table>
        ${R.aX > 0.5 ? `<p class="bs-odd">귀속 미정 결제 <b>${won(R.aX)}</b> <span>공동 · 미정 결제자, 준비물 구입 — 나누지 않고 따로 둠</span></p>` : ""}
      </div>
    </section>`;
  }
  function list(m, R) {
    const [p0, p1] = people();
    const pick = (r) => (S.show === "none" ? r.st === "none" : S.show === "check" ? r.st === "check" : true);
    const tabs = [["all", "전체", R.rows.length], ["none", "미배분", R.nNone], ["check", "재확인", R.nCheck]];
    const groups = m.cats.map((c) => ({ c, rows: R.rows.filter((r) => r.l.cat === c.id && pick(r)) })).filter((g) => g.rows.length);
    const F = m.fund;
    const body = groups.map(({ c, rows }) => `<tbody class="bs-group" data-bs-cat="${esc(c.id)}">
        <tr class="bs-cat"><th colspan="6" scope="colgroup"><i style="background:${c.color}" aria-hidden="true"></i>${esc(c.name)}<span>${won(rows.reduce((s, r) => s + r.base, 0))}</span></th></tr>
        ${rows.map((r) => item(r, F, p0, p1)).join("")}
      </tbody>`).join("");
    return `<section class="bs-list" aria-labelledby="bs-list-t">
      <div class="bs-list__head">
        <h2 class="bd-h" id="bs-list-t">항목별 분담</h2>
        <div class="bs-show" role="group" aria-label="보기">${tabs.map(([k, n, c]) => `<button type="button" class="bs-show__b${k === S.show ? " is-on" : ""}${k !== "all" && c ? " is-warn" : ""}" data-bs-show="${k}" aria-pressed="${k === S.show}">${n} <b>${c}</b></button>`).join("")}</div>
      </div>
      ${R.rows.length ? (groups.length ? `<table class="bs-table">
        <thead><tr><th scope="col" class="bs-c-name">항목</th><th scope="col" class="num bs-c-base">예산</th><th scope="col" class="bs-c-mode">분담</th><th scope="col" class="num bs-c-p">${esc(p0)}</th><th scope="col" class="num bs-c-p">${esc(p1)}</th><th scope="col" class="bs-c-st">상태</th></tr></thead>
        ${body}
      </table>` : `<p class="bd-empty">${S.show === "none" ? "미배분 항목이 없어요." : "재확인할 항목이 없어요."}</p>`)
      : `<div class="bo-empty"><p>아직 등록된 경비가 없어요.</p></div>`}
    </section>`;
  }
  const ST = { none: ["미배분", "none"], check: ["재확인", "check"], ok: ["배분 완료", "ok"] };
  function item(r, F, p0, p1) {
    const l = r.l, x = l.x || {};
    const title = l.cart ? x.name || x.title || "준비물" : x.title || "이름 없는 항목";
    const cur = r.mode === "ratio" || r.mode === "amount" ? "custom" : r.mode;
    const meta = [l.cart ? "준비물" : "", ...(F && !l.cart && JJ.hmFund ? JJ.hmFund.meta(F, x) : []), l.noKrw ? "환율 미정" : ""].filter(Boolean);
    const label = (k, n) => (k === "groom" ? `${esc(p0)} ${n}` : k === "bride" ? `${esc(p1)} ${n}` : n);
    const st = ST[r.st];
    const editing = S.edit && S.edit.key === l.id;
    const was = r.st === "check" && r.rec ? `<small>정할 때 예산 ${won(r.rec.base)}</small>` : "";
    return `<tr class="bs-row${editing ? " is-edit" : ""}" data-bs-key="${esc(l.id)}">
        <th scope="row" class="bs-c-name"><span class="bs-name">${esc(title)}</span>${meta.length ? `<small>${esc(meta.join(" · "))}</small>` : ""}</th>
        <td class="num bs-c-base">${won(r.base)}${was}</td>
        <td class="bs-c-mode"><div class="bs-mode" role="radiogroup" aria-label="${esc(title)} 분담 방식">${MODES.map(([k, n]) =>
          `<button type="button" role="radio" class="bs-mode__b bs-mode__b--${k}" data-bs-mode="${k}" aria-checked="${k === cur}"${k === "custom" ? ` aria-expanded="${editing}"` : ""}>${label(k, n)}</button>`).join("")}</div></td>
        <td class="num bs-c-p" data-label="${esc(p0)}">${r.st === "none" ? "—" : won(r.g)}${r.mode === "ratio" ? `<small>${pct(r.ratio)}</small>` : ""}</td>
        <td class="num bs-c-p" data-label="${esc(p1)}">${r.st === "none" ? "—" : won(r.b)}${r.mode === "ratio" ? `<small>${pct(100 - r.ratio)}</small>` : ""}</td>
        <td class="bs-c-st"><span class="bs-st bs-st--${st[1]}">${st[0]}</span></td>
      </tr>${editing ? editor(r, p0, p1) : ""}`;
  }
  // 직접 배분: 금액 · 비율 중 하나로 입력, 다른 한 사람 · 반대 단위는 저절로
  function editor(r, p0, p1) {
    const E = S.edit;
    const v = vals(E, r.base);
    const unit = E.by === "ratio" ? "%" : "원";
    const inp = (who, n) => `<label class="bs-ed__f"><span>${esc(n)}</span><span class="bs-ed__in"><input type="text" inputmode="${E.by === "ratio" ? "decimal" : "numeric"}" autocomplete="off" data-bs-in="${who}" value="${esc(E.by === "ratio" ? (who === "g" ? E.g : E.b) : fmt0(who === "g" ? v.g : v.b))}" aria-label="${esc(n)} 부담 ${E.by === "ratio" ? "비율(%)" : "금액(원)"}"><em>${unit}</em></span><small data-bs-other="${who}">${E.by === "ratio" ? won(who === "g" ? v.g : v.b) : pct(who === "g" ? v.rg : 100 - v.rg)}</small></label>`;
    return `<tr class="bs-ed" data-bs-ed="${esc(r.l.id)}"><td colspan="6">
        <div class="bs-ed__box">
          <div class="bs-ed__by" role="radiogroup" aria-label="입력 단위">${[["amount", "금액"], ["ratio", "비율"]].map(([k, n]) => `<button type="button" role="radio" class="bs-ed__u" data-bs-by="${k}" aria-checked="${E.by === k}">${n}</button>`).join("")}</div>
          ${inp("g", p0)}${inp("b", p1)}
          <p class="bs-ed__sum" data-bs-sum>${sumText(v, r.base)}</p>
          <span class="bs-ed__acts"><button type="button" class="bd-btn" data-bs-cancel>취소</button><button type="button" class="bd-btn bd-btn--blue" data-bs-save>저장</button></span>
        </div>
      </td></tr>`;
  }
  // 편집 값 → 원 단위 { g, b, rg(준호 %) } (언제나 g + b = 예산)
  function vals(E, base) {
    if (E.by === "ratio") {
      const r = Math.min(100, Math.max(0, Number(E.g) || 0));
      const g = Math.round((base * r) / 100);
      return { g, b: base - g, rg: r };
    }
    const g = Math.min(base, Math.max(0, E.g || 0));
    return { g, b: base - g, rg: base ? (g / base) * 100 : 0 };
  }
  const sumText = (v, base) => `합계 <b>${won(v.g + v.b)}</b> / 예산 ${won(base)}`;

  /* ---------- 조작 ---------- */
  const rowOf = (ctx, key) => {
    const R = compute(JJ.hmBudget.calc(ctx), ctx.list("split"));
    return R.rows.find((r) => r.l.id === key) || null;
  };
  function save(ctx, key, rec) {
    const id = idOf(key);
    const had = ctx.list("split").some((y) => y.id === id);
    if (!rec) { if (had) JJ.travel.remove(ctx.trip, "split", id); return; }
    JJ.travel.put(ctx.trip, "split", { id, line: key, ...rec });
  }
  function setMode(ctx, key, k) {
    const r = rowOf(ctx, key);
    if (!r) return;
    if (k === "custom") {
      if (S.edit && S.edit.key === key) { S.edit = null; JJ.router.render(); return; }
      // 지금 배분(재확인이면 저장된 금액)에서 시작
      const by = r.mode === "ratio" ? "ratio" : "amount";
      const g0 = r.mode === "amount" ? Math.min(r.base, r.g) : r.g;
      S.edit = by === "ratio" ? { key, by, g: String(r.ratio), b: String(100 - r.ratio) } : { key, by, g: r.st === "none" ? 0 : g0 };
      JJ.router.render();
      setTimeout(() => { const t = document.querySelector(`[data-bs-ed="${CSS.escape(key)}"] [data-bs-in="g"]`); if (t) { t.focus(); t.select(); } }, 30);
      return;
    }
    S.edit = null;
    save(ctx, key, k === "none" ? null : { mode: k });
    if (k === "none" || r.mode !== k) JJ.router.render();
  }
  function saveEdit(ctx) {
    const E = S.edit, r = E && rowOf(ctx, E.key);
    if (!r) return;
    const v = vals(E, r.base);
    S.edit = null;
    if (E.by === "ratio") save(ctx, r.l.id, { mode: "ratio", ratio: Math.round(v.rg * 10) / 10 });
    else save(ctx, r.l.id, { mode: "amount", groom: v.g, bride: v.b, base: r.base });
    JJ.toast("분담을 저장했어요.");
    JJ.router.render();
  }
  function click(e, ctx) {
    const el = e.target.closest("[data-bs-mode], [data-bs-show], [data-bs-by], [data-bs-save], [data-bs-cancel]");
    if (!el || !ctx.root.contains(el)) return false;
    const d = el.dataset;
    if (d.bsShow) { S.show = d.bsShow; JJ.router.render(); return true; }
    if (d.bsMode) { setMode(ctx, el.closest("[data-bs-key]").dataset.bsKey, d.bsMode); return true; }
    if (d.bsBy && S.edit) {
      const r = rowOf(ctx, S.edit.key);
      if (!r || S.edit.by === d.bsBy) return true;
      const v = vals(S.edit, r.base);
      S.edit = d.bsBy === "ratio" ? { key: S.edit.key, by: "ratio", g: String(Math.round(v.rg * 10) / 10), b: String(Math.round((100 - v.rg) * 10) / 10) } : { key: S.edit.key, by: "amount", g: v.g };
      JJ.router.render();
      return true;
    }
    if ("bsSave" in d) { saveEdit(ctx); return true; }
    if ("bsCancel" in d) { S.edit = null; JJ.router.render(); return true; }
    return true;
  }
  // 입력하는 동안: 다른 사람 · 반대 단위 · 합계만 바꿈 (화면 전체를 다시 그리지 않음)
  function mount(box, ctx) {
    const onInput = (e) => {
      const t = e.target;
      if (!t.matches("[data-bs-in]") || !S.edit) return;
      const r = rowOf(ctx, S.edit.key);
      if (!r) return;
      const ed = t.closest(".bs-ed"), other = ed.querySelector(`[data-bs-in="${t.dataset.bsIn === "g" ? "b" : "g"}"]`);
      if (S.edit.by === "ratio") {
        // 0 ~ 100, 소수 한 자리까지 (음수 · 글자 막음)
        let s = t.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
        const [i, f] = s.split(".");
        s = f != null ? `${i || "0"}.${f.slice(0, 1)}` : i;
        if (Number(s) > 100) s = "100";
        t.value = s;
        const a = Number(s) || 0, o = Math.round((100 - a) * 10) / 10;
        other.value = s === "" ? "" : String(o);
        S.edit.g = t.dataset.bsIn === "g" ? s : String(o);
        S.edit.b = t.dataset.bsIn === "g" ? String(o) : s;
      } else {
        let n = intOf(t.value);
        const capped = n != null && n > r.base;
        if (capped) n = r.base;
        t.value = n == null ? "" : fmt0(n);
        other.value = n == null ? "" : fmt0(r.base - n);
        S.edit.g = t.dataset.bsIn === "g" ? n || 0 : r.base - (n || 0);
        if (capped) JJ.toast(`예산 ${won(r.base)}을 넘을 수 없어요.`);
      }
      const v = vals(S.edit, r.base);
      ed.querySelector('[data-bs-other="g"]').textContent = S.edit.by === "ratio" ? won(v.g) : pct(v.rg);
      ed.querySelector('[data-bs-other="b"]').textContent = S.edit.by === "ratio" ? won(v.b) : pct(100 - v.rg);
      ed.querySelector("[data-bs-sum]").innerHTML = sumText(v, r.base);
    };
    const onKey = (e) => {
      if (!e.target.matches("[data-bs-in]") || e.isComposing) return;
      if (e.key === "Enter") { e.preventDefault(); saveEdit(ctx); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); S.edit = null; JJ.router.render(); }
    };
    box.addEventListener("input", onInput);
    box.addEventListener("keydown", onKey);
    return () => { box.removeEventListener("input", onInput); box.removeEventListener("keydown", onKey); };
  }
  const busy = (root) => { const a = document.activeElement; return !!(a && root.contains(a) && a.matches("[data-bs-in]")); };

  return { render, compute, share, click, mount, busy, idOf };
})();
