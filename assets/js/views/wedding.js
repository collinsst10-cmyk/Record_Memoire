/**
 * 결혼준비 — 전체개요 · 할 일 · 예산 · 업체 · 하객 (2026-12-04, PC 기준)
 * ---------------------------------------------------------
 * 데이터는 JJ.wedding (wedding.js). 합계 · 진행률 · D-day 는 저장하지 않고 계산
 * 팝업(dialog.sm): 예식 정보 · 할 일 · 예산 항목 · 업체 · 하객 · 여러 명 추가 — 껍데기는 조안코안 · 가족일기와 같은 JJ.knitUI.dialogKit
 * 하위 메뉴 · 버튼 · 빈 화면은 가족일기(family.css)의 .fam-tabs · .fam-btn · .fam-dd · .fam-empty 를 같이 씀
 * 선택 메뉴(하객의 청첩장 · 참석, 거르기)는 JJ.overlay.menu
 */
(function () {
  const W = () => JJ.wedding;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["tasks", "할 일"], ["budget", "예산"], ["vendors", "업체"], ["guests", "하객"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const href = (k) => (k === "overview" ? "#/wedding" : `#/wedding/${k}`);
  const today = () => JJ.date.toISO(JJ.date.today());
  const people = () => JJ.config.people;
  const won = (v) => `${JJ.num(Math.round(Number(v) || 0))}원`;
  const num = (v) => (Number(v) > 0 ? Number(v) : 0);
  const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
  const whoName = (w) => (w === 0 || w === 1 ? people()[w] : "함께");
  const sideName = (s) => (s === 1 ? `${people()[1]} 측` : `${people()[0]} 측`);
  // 남은 날 글자: 오늘 · D-n · n일 지남
  function dueText(iso) {
    if (!iso) return "";
    const d = JJ.date.diffDays(iso);
    return d === 0 ? "오늘까지" : d > 0 ? `D-${d}` : `${-d}일 지남`;
  }
  const ddayText = (d) => (d == null ? "" : d === 0 ? "D-DAY" : d > 0 ? `D-${d}` : `D+${-d}`);

  let tab = "overview";
  const filter = { taskShow: "open", taskWho: "", venCat: "", guestSide: "", guestGroup: "", q: "" };

  /* ---------- 공통 조각 ---------- */
  const empty = (text, btns) => `<div class="fam-empty wed-empty">${btns && btns.includes("fam-link") ? "" : JJ.ui.scene("wedding")}<p>${text}</p>${btns ? `<div class="wed-empty__acts">${btns}</div>` : ""}</div>`;
  const btn = (attr, text, navy) => `<button class="fam-btn${navy ? " fam-btn--navy" : ""}" type="button" ${attr}>${text}</button>`;
  const dd = (key, name, text, set) => `<button class="fam-dd${set ? " is-set" : ""}" type="button" data-dd="${key}" aria-haspopup="listbox" aria-expanded="false" aria-label="${name}"><span>${esc(text)}</span></button>`;
  const seg = (key, xs, on) => `<div class="wed-seg" role="group">${xs.map(([v, t]) => `<button type="button" data-seg="${key}" data-v="${esc(v)}" aria-pressed="${v === on}">${esc(t)}</button>`).join("")}</div>`;
  const bar = (p, cls) => `<span class="wed-bar${cls ? " " + cls : ""}" aria-hidden="true"><i style="width:${p}%"></i></span>`;
  const check = (t) => `<button class="wed-check" type="button" data-toggle="${esc(t.id)}" aria-pressed="${!!t.done}" aria-label="${esc(t.title)} ${t.done ? "끝낸 일" : "끝냄으로 표시"}"></button>`;

  /* ---------- 전체개요 ---------- */
  function hero() {
    const i = W().info(), d = W().dday();
    const when = i.date ? `${JJ.date.long(i.date)} ${JJ.date.weekday(i.date)}${i.time ? ` ${esc(i.time)}` : ""}` : "";
    return `<section class="wed-hero">
      ${JJ.ui.scene("wedding")}
      <div class="wed-hero__text">
        <p class="wed-kick">OUR WEDDING</p>
        <h1>${i.date ? when : "결혼준비"}</h1>
        ${i.hall || i.place ? `<p class="wed-hero__place">${[i.hall, i.place].filter(Boolean).map(esc).join(" · ")}</p>` : ""}
        ${i.note ? `<p class="wed-hero__note">${esc(i.note)}</p>` : ""}
        ${i.date ? "" : `<p class="wed-hero__place">예식 날짜를 적으면 시기별 할 일의 마감일과 D-day 를 계산해 드려요.</p>`}
        <div class="wed-hero__acts">${btn("data-info", i.date ? "예식 정보 수정" : "예식 정보 입력", !i.date)}</div>
      </div>
      ${i.date ? `<div class="wed-hero__dday" aria-label="예식까지 ${esc(ddayText(d))}"><span>${d > 0 ? "예식까지" : d === 0 ? "오늘" : "예식 후"}</span><strong>${esc(ddayText(d))}</strong></div>` : ""}
    </section>`;
  }
  function stats() {
    const ts = W().all("tasks"), done = ts.filter((t) => t.done).length, c = W().costSum(), cap = num(W().info().budget), g = W().guestSum();
    const total = g.people[0] + g.people[1];
    return `<div class="wed-stats">
      <a class="wed-stat" href="${href("tasks")}"><span class="wed-stat__lab">할 일</span>
        <strong>${ts.length ? `${done}<small> / ${ts.length}</small>` : "—"}</strong>${bar(pct(done, ts.length))}
        <span class="wed-stat__sub">${ts.length ? (done === ts.length ? "모두 끝냈어요" : `${ts.length - done}개 남았어요`) : "할 일을 추가해 주세요"}</span></a>
      <a class="wed-stat" href="${href("budget")}"><span class="wed-stat__lab">예산</span>
        <strong>${c.plan ? won(c.plan) : "—"}</strong>${bar(pct(c.paid, c.plan))}
        <span class="wed-stat__sub">${c.plan ? `지급 ${won(c.paid)}${cap ? ` · 총 예산 ${won(cap)}` : ""}` : "예산 항목을 추가해 주세요"}</span>
        ${cap && c.plan > cap ? `<span class="wed-warn">총 예산보다 ${won(c.plan - cap)} 많아요</span>` : ""}</a>
      <a class="wed-stat" href="${href("guests")}"><span class="wed-stat__lab">하객</span>
        <strong>${g.rows ? `${JJ.num(total)}<small>명</small>` : "—"}</strong>${bar(pct(g.invited, g.rows))}
        <span class="wed-stat__sub">${g.rows ? `${sideName(0)} ${JJ.num(g.people[0])} · ${sideName(1)} ${JJ.num(g.people[1])} · 청첩장 ${g.invited}/${g.rows}` : "하객 명단을 만들어 보세요"}</span></a>
    </div>`;
  }
  function overview() {
    const now = W().soon(6), hasTasks = W().all("tasks").length, t = today();
    const pays = W().all("costs").filter((c) => c.due && c.due >= t && num(c.paid) < (num(c.amount) || num(c.budget))).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
    const vrow = (c) => {
      const b = W().booked(c.id), cand = W().all("vendors").filter((v) => v.cat === c.id && (v.status === "cand" || v.status === "meet")).length;
      return `<li><span class="wed-vrow__cat">${esc(c.name)}</span>${b.length ? `<span class="wed-vrow__on">${b.map((v) => esc(v.name)).join(", ")}</span>` : `<span class="wed-vrow__off">${cand ? `후보 ${cand}곳` : "미정"}</span>`}</li>`;
    };
    // 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): ① 예식 ② 준비 현황 ③ 지금 챙길 일 ④ 업체 현황 ⑤ 다가오는 지급
    return `<div class="pg-sec wed-pg wed-pg--hero" data-pg-sec="결혼준비">${hero()}</div>
        <div class="pg-sec wed-pg" data-pg-sec="준비 현황"><div class="fam-sec__head"><h2>준비 현황</h2></div>${stats()}</div>
        <section class="pg-sec wed-pg wed-box" data-pg-sec="지금 챙길 일"><div class="fam-sec__head"><h2>지금 챙길 일</h2><a href="${href("tasks")}">전체 보기</a></div>
          ${now.length ? `<ul class="wed-tasks" role="list">${now.map((x) => taskRow(x, true)).join("")}</ul>`
            : `<p class="wed-none">${hasTasks ? "모든 일을 끝냈어요." : "아직 할 일이 없어요."}</p>${hasTasks ? "" : `<div class="wed-none__acts">${btn("data-template", "기본 할 일 넣기")}</div>`}`}
        </section>
        <section class="pg-sec wed-pg wed-box" data-pg-sec="업체 현황"><div class="fam-sec__head"><h2>업체 현황</h2><a href="${href("vendors")}">업체 보기</a></div>
          <ul class="wed-vrows" role="list">${W().CATS.filter((c) => c.id !== "etc").map(vrow).join("")}</ul>
        </section>
      ${pays.length ? `<section class="pg-sec wed-pg wed-box wed-pays" data-pg-sec="다가오는 지급"><div class="fam-sec__head"><h2>다가오는 지급</h2><a href="${href("budget")}">예산 보기</a></div>
        <ul class="wed-paylist" role="list">${pays.map((c) => `<li data-flip="pay-${esc(c.id)}"><span class="wed-paylist__date">${JJ.date.dot(c.due)}</span><span class="wed-paylist__name">${esc(c.name)}<small>${esc(W().cat(c.cat).name)}</small></span><span class="wed-paylist__left">${won((num(c.amount) || num(c.budget)) - num(c.paid))}</span><span class="wed-due">${dueText(c.due)}</span></li>`).join("")}</ul></section>` : ""}`;
  }

  /* ---------- 할 일 ---------- */
  function taskRow(t, brief) {
    const due = W().dueOf(t), late = !t.done && due && due < today();
    return `<li class="wed-task${t.done ? " is-done" : ""}" data-flip="t-${esc(t.id)}">${check(t)}
      <button class="wed-task__title" type="button" data-task="${esc(t.id)}">${esc(t.title)}</button>
      <span class="wed-task__meta">
        ${brief ? `<span>${esc(W().phase(t.phase).name)}</span>` : ""}
        ${t.who === 0 || t.who === 1 ? `<span class="wed-who wed-who--${t.who}">${esc(whoName(t.who))}</span>` : ""}
        ${t.memo && !brief ? `<span class="wed-task__memo">${esc(t.memo)}</span>` : ""}
        ${due && !t.done ? `<span class="wed-due${late ? " is-late" : ""}" title="${JJ.date.dot(due)}까지">${t.due ? JJ.date.dot(due) : dueText(due)}</span>` : ""}
      </span></li>`;
  }
  function tasks() {
    const all = W().tasks(), tpl = W().templateOps().length;
    const head = `<div class="fam-bar">
      <div class="fam-bar__side">${seg("taskShow", [["open", "남은 일"], ["all", "전체"], ["done", "끝낸 일"]], filter.taskShow)}
        ${dd("taskWho", "담당", filter.taskWho === "" ? "모든 담당" : whoName(filter.taskWho === "both" ? "both" : Number(filter.taskWho)), filter.taskWho !== "")}</div>
      <div class="fam-bar__side">${tpl && all.length ? btn("data-template", "기본 할 일 넣기") : ""}${btn("data-add-task", "+ 할 일 추가", true)}</div></div>`;
    if (!all.length) return `<h1 class="fam-sr">할 일</h1>` + empty("결혼 준비 할 일을 시기별로 정리해 보세요.<br><small>기본 할 일을 넣은 뒤 자유롭게 고치고 지울 수 있어요.</small>", btn("data-template", "기본 할 일 넣기") + btn("data-add-task", "+ 할 일 추가", true));
    const show = (t) => (filter.taskShow === "all" || (filter.taskShow === "done") === !!t.done) && (filter.taskWho === "" || String(t.who) === filter.taskWho);
    const date = W().info().date;
    const groups = W().PHASES.map((p) => ({ p, xs: all.filter((t) => t.phase === p.id) })).concat([{ p: { id: "", name: "시기 미정" }, xs: all.filter((t) => !W().PHASES.some((p) => p.id === t.phase)) }]).filter((g) => g.xs.length);
    const body = groups.map(({ p, xs }) => {
      const done = xs.filter((t) => t.done).length, vis = xs.filter(show);
      const end = p.by != null && date ? JJ.date.addDays(date, p.by) : "";
      return `<section class="wed-phase" data-flip="ph-${esc(p.id)}">
        <header class="wed-phase__head"><h2>${esc(p.name)}</h2>${end ? `<span class="wed-phase__end">${p.id === "after" ? "" : "~ "}${JJ.date.dot(end)}${p.id === "after" ? " 무렵" : "까지"}</span>` : ""}
          <span class="wed-phase__n">${done} / ${xs.length}</span>${bar(pct(done, xs.length), "wed-bar--sm")}</header>
        ${vis.length ? `<ul class="wed-tasks" role="list">${vis.map((t) => taskRow(t)).join("")}</ul>` : `<p class="wed-none wed-none--sm">${filter.taskShow === "open" ? "모두 끝냈어요." : "해당하는 일이 없어요."}</p>`}
      </section>`;
    }).join("");
    return `<h1 class="fam-sr">할 일</h1>${head}${date ? "" : `<p class="wed-hint">예식 날짜를 정하면 시기마다 마감일이 표시돼요. <button class="fam-link" type="button" data-info>예식 정보 입력</button></p>`}<div class="wed-phases">${body}</div>`;
  }

  /* ---------- 예산 ---------- */
  function budget() {
    const xs = W().all("costs"), s = W().costSum(), cap = num(W().info().budget);
    const card = (lab, v, sub) => `<div class="wed-sum"><span class="wed-stat__lab">${lab}</span><strong>${v}</strong>${sub ? `<span class="wed-stat__sub">${sub}</span>` : ""}</div>`;
    const sums = `<div class="wed-sums">
      ${card("총 예산", cap ? won(cap) : "—", `<button class="fam-link" type="button" data-info>${cap ? "고치기" : "정하기"}</button>`)}
      ${card("예상 합계", won(s.plan), cap ? (s.plan > cap ? `<span class="wed-warn">${won(s.plan - cap)} 넘어요</span>` : `${won(cap - s.plan)} 남아요`) : "확정 금액이 있으면 확정 금액으로")}
      ${card("지급 완료", won(s.paid), `${pct(s.paid, s.plan)}%`)}
      ${card("남은 지급", won(s.left), "")}
    </div>`;
    const head = `<div class="fam-bar"><div class="fam-bar__side"><h1 class="wed-h1">예산</h1></div><div class="fam-bar__side">${btn("data-add-cost", "+ 예산 항목", true)}</div></div>`;
    if (!xs.length) return head + sums + empty("예식장 · 스드메 · 예물처럼 들어갈 돈을 항목별로 적어 보세요.<br><small>업체를 「계약」으로 저장하면 계약 금액이 예산에 자동으로 들어가요.</small>", btn("data-add-cost", "+ 예산 항목", true));
    const plan = (c) => num(c.amount) || num(c.budget);
    const rows = W().CATS.map((cat) => ({ cat, list: xs.filter((c) => (c.cat || "etc") === cat.id) })).filter((g) => g.list.length).map(({ cat, list }) => {
      const sub = list.reduce((a, c) => ({ b: a.b + num(c.budget), m: a.m + num(c.amount), p: a.p + num(c.paid) }), { b: 0, m: 0, p: 0 });
      return `<tbody data-flip="cg-${cat.id}"><tr class="wed-tsub"><th scope="rowgroup" colspan="2">${esc(cat.name)}</th><td data-l="예상">${sub.b ? won(sub.b) : ""}</td><td>${sub.m ? won(sub.m) : ""}</td><td>${sub.p ? won(sub.p) : ""}</td><td></td><td></td></tr>
        ${list.map((c) => { const left = Math.max(0, plan(c) - num(c.paid)); return `<tr data-flip="c-${esc(c.id)}">
          <td><button class="wed-cell-btn" type="button" data-cost="${esc(c.id)}">${esc(c.name)}</button>${c.memo ? `<small class="wed-tmemo">${esc(c.memo)}</small>` : ""}</td>
          <td data-l="결제">${esc(W().payer(c.payer || "both").name)}</td>
          <td data-l="예상">${num(c.budget) ? won(c.budget) : "—"}</td><td data-l="확정">${num(c.amount) ? won(c.amount) : "—"}</td><td data-l="지급">${num(c.paid) ? won(c.paid) : "—"}</td>
          <td data-l="남음">${left ? won(left) : plan(c) ? `<span class="wed-paid">완료</span>` : "—"}</td>
          <td>${c.due ? `${JJ.date.dot(c.due)}${left ? ` <span class="wed-due${c.due < today() ? " is-late" : ""}">${dueText(c.due)}</span>` : ""}` : ""}</td></tr>`; }).join("")}</tbody>`;
    }).join("");
    const by = W().costBy("payer"), max = Math.max(1, ...by.values());
    const payers = W().PAYERS.filter((p) => by.get(p.id) || (p.id === "both" && by.get(""))).map((p) => { const v = (by.get(p.id) || 0) + (p.id === "both" ? by.get("") || 0 : 0); return `<li><span>${esc(p.name)}</span>${bar(pct(v, max))}<strong>${won(v)}</strong></li>`; }).join("");
    const cb = W().costBy("cat"), cmax = Math.max(1, ...cb.values());
    const cats = W().CATS.filter((c) => cb.get(c.id)).map((c) => `<li><span>${esc(c.name)}</span>${bar(pct(cb.get(c.id), cmax))}<strong>${won(cb.get(c.id))}</strong></li>`).join("");
    return `<div class="pg-sec wed-pg" data-pg-sec="예산">${head}${sums}
      <div class="wed-table-wrap"><table class="wed-table">
        <thead><tr><th scope="col">항목</th><th scope="col">결제</th><th scope="col">예상</th><th scope="col">확정 · 계약</th><th scope="col">지급</th><th scope="col">남은 금액</th><th scope="col">잔금일</th></tr></thead>
        ${rows}
        <tfoot><tr><th scope="row" colspan="2">합계</th><td data-l="예상">${won(s.budget)}</td><td data-l="확정">${won(s.amount)}</td><td data-l="지급">${won(s.paid)}</td><td data-l="남음">${won(s.left)}</td><td></td></tr></tfoot>
      </table></div></div>
      <div class="pg-sec wed-pg" data-pg-sec="분류 · 결제"><div class="wed-two wed-two--even">
        <section class="wed-box"><div class="fam-sec__head"><h2>분류별</h2></div><ul class="wed-hbars" role="list">${cats}</ul></section>
        <section class="wed-box"><div class="fam-sec__head"><h2>누가 내나요</h2></div><ul class="wed-hbars" role="list">${payers}</ul></section>
      </div></div>`;
  }

  /* ---------- 업체 ---------- */
  function vendorCard(v) {
    const link = /^https?:\/\//i.test(v.link || "") ? v.link : "";
    return `<li class="wed-vcard is-${esc(v.status || "cand")}" data-flip="v-${esc(v.id)}">
      <button class="wed-vcard__main" type="button" data-vendor="${esc(v.id)}">
        <span class="wed-vcard__top"><span class="wed-badge wed-badge--${esc(v.status || "cand")}">${esc(W().status(v.status || "cand").name)}</span>${num(v.price) ? `<span class="wed-vcard__price">${won(v.price)}</span>` : ""}</span>
        <strong>${esc(v.name)}</strong>
        ${v.visit ? `<span class="wed-vcard__line">상담 · 방문 ${JJ.date.dot(v.visit)}${v.visit >= today() ? ` <span class="wed-due">${dueText(v.visit).replace("까지", "")}</span>` : ""}</span>` : ""}
        ${v.contact ? `<span class="wed-vcard__line">${esc(v.contact)}</span>` : ""}
        ${v.memo ? `<span class="wed-vcard__memo">${esc(v.memo)}</span>` : ""}
      </button>
      ${link ? `<a class="wed-vcard__link" href="${esc(link)}" target="_blank" rel="noopener">링크 열기</a>` : ""}
    </li>`;
  }
  function vendors() {
    const xs = W().vendors();
    const head = `<div class="fam-bar"><div class="fam-bar__side"><h1 class="wed-h1">업체</h1>${xs.length ? dd("venCat", "분류", filter.venCat ? W().cat(filter.venCat).name : "모든 분류", filter.venCat) : ""}</div><div class="fam-bar__side">${btn("data-add-vendor", "+ 업체 추가", true)}</div></div>`;
    if (!xs.length) return head + empty("상담하거나 투어한 업체를 모아 비교해 보세요.<br><small>계약한 업체는 전체개요와 예산에 바로 이어져요.</small>", btn("data-add-vendor", "+ 업체 추가", true));
    const body = W().CATS.filter((c) => !filter.venCat || c.id === filter.venCat).map((c) => {
      const list = xs.filter((v) => (v.cat || "etc") === c.id);
      if (!list.length) return "";
      return `<section class="wed-vsec" data-flip="vs-${c.id}"><header class="wed-phase__head"><h2>${esc(c.name)}</h2><span class="wed-phase__n">${list.length}곳${list.some((v) => v.status === "booked") ? " · 계약" : ""}</span>
        <button class="fam-link" type="button" data-add-vendor="${c.id}">+ 추가</button></header>
        <ul class="wed-vgrid" role="list">${list.map(vendorCard).join("")}</ul></section>`;
    }).join("");
    return head + (body || empty("이 분류에는 아직 업체가 없어요.", btn(`data-add-vendor="${esc(filter.venCat)}"`, "+ 업체 추가", true)));
  }

  /* ---------- 하객 ---------- */
  const flat = (v) => String(v || "").toLowerCase().replace(/\s+/g, "");
  function guests() {
    const xs = W().guests(), g = W().guestSum();
    const head = `<div class="fam-bar"><div class="fam-bar__side"><h1 class="wed-h1">하객</h1>${xs.length ? seg("guestSide", [["", "전체"], ["0", sideName(0)], ["1", sideName(1)]], filter.guestSide) + dd("guestGroup", "관계", filter.guestGroup ? W().group(filter.guestGroup).name : "모든 관계", filter.guestGroup) : ""}</div>
      <div class="fam-bar__side">${xs.length ? `<input class="fam-search" type="search" data-q value="${esc(filter.q)}" placeholder="이름 검색" aria-label="하객 검색" maxlength="40" autocomplete="off">` : ""}${btn("data-add-many", "여러 명 추가")}${btn("data-add-guest", "+ 하객 추가", true)}</div></div>`;
    if (!xs.length) return head + empty("청첩장을 전할 사람과 예상 인원을 정리해 보세요.<br><small>이름만 한 줄에 한 명씩 붙여 넣어 한 번에 추가할 수도 있어요.</small>", btn("data-add-many", "여러 명 추가") + btn("data-add-guest", "+ 하객 추가", true));
    const card = (lab, v, sub) => `<div class="wed-sum"><span class="wed-stat__lab">${lab}</span><strong>${v}</strong>${sub ? `<span class="wed-stat__sub">${sub}</span>` : ""}</div>`;
    const gifts = g.gift[0] + g.gift[1];
    const sums = `<div class="wed-sums">
      ${card("예상 인원", `${JJ.num(g.people[0] + g.people[1])}명`, "불참 제외")}
      ${card(sideName(0), `${JJ.num(g.people[0])}명`, "")}${card(sideName(1), `${JJ.num(g.people[1])}명`, "")}
      ${card("청첩장 전달", `${g.invited} / ${g.rows}`, `참석 확정 ${JJ.num(g.yes)}명`)}
      ${gifts ? card("축의금", won(gifts), `${sideName(0)} ${won(g.gift[0])} · ${sideName(1)} ${won(g.gift[1])}`) : ""}
    </div>`;
    const q = flat(filter.q);
    const vis = xs.filter((x) => (filter.guestSide === "" || String(x.side === 1 ? 1 : 0) === filter.guestSide) && (!filter.guestGroup || x.group === filter.guestGroup) && (!q || flat(x.name).includes(q) || flat(x.memo).includes(q)));
    const rows = vis.map((x) => `<tr data-flip="g-${esc(x.id)}">
      <td><button class="wed-cell-btn" type="button" data-guest="${esc(x.id)}">${esc(x.name)}</button></td>
      <td><span class="wed-side wed-side--${x.side === 1 ? 1 : 0}">${esc(sideName(x.side === 1 ? 1 : 0))}</span></td>
      <td>${esc(W().group(x.group).name)}</td>
      <td class="wed-num wed-gn">${JJ.num(Math.max(1, num(x.count) || 1))}</td>
      <td><button class="wed-pill wed-pill--${esc(x.invite || "none")}" type="button" data-gpick="invite" data-id="${esc(x.id)}" aria-haspopup="listbox" aria-label="${esc(x.name)} 청첩장">${esc(W().invite(x.invite || "none").name)}</button></td>
      <td><button class="wed-pill wed-pill--${esc(x.attend || "tbd")}" type="button" data-gpick="attend" data-id="${esc(x.id)}" aria-haspopup="listbox" aria-label="${esc(x.name)} 참석">${esc(W().attend(x.attend || "tbd").name)}</button></td>
      <td class="wed-num">${num(x.gift) ? won(x.gift) : ""}</td>
      <td class="wed-tmemo">${esc(x.memo)}</td></tr>`).join("");
    return `<div class="pg-sec wed-pg" data-pg-sec="하객 현황">${head}${sums}</div><div class="pg-sec wed-pg" data-pg-sec="하객 명단">${vis.length ? `<div class="wed-table-wrap"><table class="wed-table wed-table--guests">
      <thead><tr><th scope="col">이름</th><th scope="col">측</th><th scope="col">관계</th><th scope="col" class="wed-num">인원</th><th scope="col">청첩장</th><th scope="col">참석</th><th scope="col" class="wed-num">축의금</th><th scope="col">메모</th></tr></thead>
      <tbody>${rows}</tbody></table></div>` : empty("찾는 하객이 없어요.", `<button class="fam-link" type="button" data-reset>조건 지우기</button>`)}</div>`;
  }

  const tabsHtml = (on) => `<nav class="fam-tabs" aria-label="결혼준비 메뉴" data-pg-tabs>${TABS.map(([k, l]) => `<a class="fam-tab${k === on ? " is-active" : ""}" href="${href(k)}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`).join("")}<i class="fam-tabs__line" aria-hidden="true"></i></nav>
    <p class="fam-sync" data-sync role="status">${SYNC[W().syncState()] || ""}</p>`;
  // 영역으로 나누지 않은 탭(할 일 · 업체)과 빈 화면은 영역 하나 — 넘치는 목록은 휴대폰에서 영역 안에서만 스크롤 (page-deck.css)
  const NAMES = { overview: "결혼준비", tasks: "할 일", budget: "예산", vendors: "업체", guests: "하객" };
  const bodyHtml = () => { const h = ({ overview, tasks, budget, vendors, guests })[tab](); return h.includes("data-pg-sec") ? h : `<div class="pg-sec wed-pg" data-pg-sec="${NAMES[tab]}">${h}</div>`; };

  /* ---------- 팝업 양식 ---------- */
  // fields: [{ name, label, type: text|date|time|money|count|select|chips|area|check, opts: [{id,name}], req, wide, ph, max }]
  function formKit(openDlg) {
    const head = JJ.knitUI.head;
    const moneyVal = (v) => (num(v) ? JJ.num(num(v)) : "");
    function field(f, x) {
      const id = `wed-f-${f.name}`, v = x[f.name], lab = `${esc(f.label)}${f.req ? ' <em class="fam-req">필수</em>' : ""}`;
      const wrap = (inner, noLabelFor) => `<div class="sm-f wed-f${f.wide ? " is-wide" : ""}">${noLabelFor ? `<span class="sm-lab">${lab}</span>` : `<label class="sm-lab" for="${id}">${lab}</label>`}${inner}</div>`;
      if (f.type === "chips") return wrap(`<div class="sm-types" role="group" aria-label="${esc(f.label)}" data-chips="${f.name}">${f.opts.map((o) => `<button class="sm-type" type="button" data-chip="${esc(o.id)}" aria-pressed="${String(v == null ? f.def : v) === String(o.id)}">${esc(o.name)}</button>`).join("")}</div>`, true);
      if (f.type === "select") return wrap(`<select class="sm-in" id="${id}" name="${f.name}">${f.opts.map((o) => `<option value="${esc(o.id)}"${String(v == null ? f.def : v) === String(o.id) ? " selected" : ""}>${esc(o.name)}</option>`).join("")}</select>`);
      if (f.type === "area") return wrap(`<textarea class="sm-in wed-area" id="${id}" name="${f.name}" maxlength="${f.max || 1000}" placeholder="${esc(f.ph || "")}">${esc(v)}</textarea>`);
      if (f.type === "check") return `<label class="sm-tbd wed-f${f.wide ? " is-wide" : ""}"><input type="checkbox" name="${f.name}"${v ? " checked" : ""}>${esc(f.label)}</label>`;
      const t = f.type === "money" ? `type="text" inputmode="numeric" data-money value="${moneyVal(v)}"` : f.type === "count" ? `type="number" min="1" max="99" step="1" value="${esc(v == null ? f.def || "" : v)}"` : `type="${f.type || "text"}" value="${esc(v)}"`;
      return wrap(`<div class="${f.type === "money" ? "wed-money" : ""}"><input class="sm-in" id="${id}" name="${f.name}" ${t} maxlength="${f.max || 80}" placeholder="${esc(f.ph || "")}" autocomplete="off">${f.type === "money" ? "<span>원</span>" : ""}</div>`);
    }
    // o: { title, sub, fields, item, isNew, onSave(values) → 오류 글자 | undefined, onDelete?, wide }
    function open(o) {
      const x = o.item || {};
      let saving = false, armed = 0;
      const chips = {};
      o.fields.filter((f) => f.type === "chips").forEach((f) => { chips[f.name] = x[f.name] == null ? f.def : x[f.name]; });
      const d = openDlg(`<form class="sm-box" novalidate>${head(o.title, o.sub)}
        <div class="sm-body"><div class="wed-form">${o.fields.map((f) => field(f, x)).join("")}</div></div>
        <div class="sm-foot">${o.onDelete ? `<button class="sm-btn wed-del" type="button" data-del>삭제</button>` : ""}<p class="sm-err" role="alert" data-err></p>
          <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
          <div class="sm-acts" data-ask="leave" hidden><button class="sm-btn" type="button" data-keep>계속 작성</button><button class="sm-btn sm-btn--leave" type="button" data-leave>저장하지 않고 닫기</button></div></div></form>`, {
        cls: `wed-dlg${o.wide ? " kn-dlg--wide" : ""}`,
        dirty: () => snap() !== first,
        saving: () => saving,
        onClose: () => clearTimeout(armed),
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]"), el = form.elements;
      const read = () => {
        const v = {};
        o.fields.forEach((f) => {
          if (f.type === "chips") v[f.name] = chips[f.name];
          else if (f.type === "check") v[f.name] = el[f.name].checked;
          else if (f.type === "money") v[f.name] = Number(String(el[f.name].value).replace(/[^\d]/g, "")) || 0;
          else if (f.type === "count") v[f.name] = Math.max(1, Math.min(99, Math.round(Number(el[f.name].value) || 1)));
          else v[f.name] = String(el[f.name].value || "").trim();
        });
        return v;
      };
      const snap = () => JSON.stringify(read());
      const first = snap();
      const firstText = form.querySelector("input:not([type=checkbox]), textarea");
      if (o.isNew && firstText) firstText.focus();
      form.addEventListener("input", (e) => {
        err.textContent = "";
        if (e.target.matches("[data-money]")) { // 쓰는 동안 세 자리마다 쉼표
          const t = e.target, digits = t.value.replace(/[^\d]/g, "").slice(0, 12);
          t.value = digits ? JJ.num(Number(digits)) : "";
        }
      });
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.chip != null) {
          const box = b.closest("[data-chips]"), name = box.dataset.chips, f = o.fields.find((y) => y.name === name);
          const v = f.opts.find((y) => String(y.id) === b.dataset.chip).id;
          chips[name] = v;
          box.querySelectorAll("[data-chip]").forEach((y) => y.setAttribute("aria-pressed", String(y === b)));
        } else if ("leave" in b.dataset) d.close(true);
        else if ("del" in b.dataset) {
          if (!armed) { // 두 번 눌러 삭제
            b.textContent = "한 번 더 누르면 삭제돼요";
            armed = setTimeout(() => { armed = 0; if (b.isConnected) b.textContent = "삭제"; }, 4000);
            return;
          }
          try { o.onDelete(); d.close(true); } catch (z) { err.textContent = z.message; }
        }
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (saving) return;
        d.ask();
        const v = read();
        const miss = o.fields.find((f) => f.req && !String(v[f.name] || "").trim());
        if (miss) { err.textContent = `${miss.label}을(를) 입력해 주세요.`; if (el[miss.name]) el[miss.name].focus(); return; }
        saving = true;
        try {
          const bad = o.onSave(v);
          if (bad) { err.textContent = bad; return; }
          saving = false;
          d.close(true);
        } catch (z) { err.textContent = z.message || "저장하지 못했어요."; } finally { saving = false; }
      });
      return d;
    }

    const opts = (xs) => xs.map((y) => ({ id: y.id, name: y.name }));
    const whoOpts = () => [{ id: "both", name: "함께" }, { id: 0, name: people()[0] }, { id: 1, name: people()[1] }];
    const save = (coll, item, isNew) => W().send([{ coll, item, edit: !isNew }]);
    const del = (coll, id) => W().send([{ coll, id, del: true }]);

    function editInfo() {
      const i = W().info();
      open({ title: "예식 정보", item: i, fields: [
        { name: "date", label: "예식 날짜", type: "date" }, { name: "time", label: "예식 시간", type: "time" },
        { name: "hall", label: "예식장", ph: "예: ○○웨딩홀", max: 60 }, { name: "place", label: "홀 · 주소", ph: "예: 3층 그랜드홀", max: 80 },
        { name: "budget", label: "총 예산", type: "money", wide: true },
        { name: "note", label: "메모", type: "area", wide: true, max: 500, ph: "두 사람이 함께 기억할 내용" },
      ], onSave(v) {
        if (v.date && !/^\d{4}-\d{2}-\d{2}$/.test(v.date)) return "날짜를 확인해 주세요.";
        save("info", { id: "info", ...v }, !W().get("info", "info"));
        JJ.toast("예식 정보를 저장했어요.");
      } });
    }
    function editTask(t, phase) {
      const isNew = !t;
      open({ title: isNew ? "할 일 추가" : "할 일 수정", item: t || { phase: phase || "m12", who: "both" }, isNew, fields: [
        { name: "title", label: "할 일", req: true, wide: true, max: 80 },
        { name: "phase", label: "시기", type: "select", opts: opts(W().PHASES).concat([{ id: "", name: "시기 미정" }]) },
        { name: "due", label: "마감일 (직접 정할 때만)", type: "date" },
        { name: "who", label: "담당", type: "chips", opts: whoOpts(), def: "both", wide: true },
        { name: "memo", label: "메모", type: "area", wide: true, max: 1000 },
        ...(isNew ? [] : [{ name: "done", label: "끝낸 일", type: "check", wide: true }]),
      ], onDelete: isNew ? null : () => { del("tasks", t.id); JJ.toast("할 일을 삭제했어요."); },
      onSave(v) {
        if (!isNew && !W().get("tasks", t.id)) return "이미 삭제된 할 일이에요.";
        const item = { id: isNew ? W().newId("wt") : t.id, ...v };
        if (isNew) { item.done = false; item.createdAt = new Date().toISOString(); item.order = W().all("tasks").length; }
        else if (v.done !== !!t.done) item.doneAt = v.done ? today() : "";
        save("tasks", item, isNew);
        JJ.toast(isNew ? "할 일을 추가했어요." : "할 일을 저장했어요.");
      } });
    }
    function editCost(c) {
      const isNew = !c;
      const vendor = c && c.vendorId && W().get("vendors", c.vendorId);
      open({ title: isNew ? "예산 항목 추가" : "예산 항목 수정", sub: vendor ? `업체: ${esc(vendor.name)}` : "", item: c || { cat: "hall", payer: "both" }, isNew, fields: [
        { name: "name", label: "항목", req: true, ph: "예: 예식장 대관 · 식대", max: 60 },
        { name: "cat", label: "분류", type: "select", opts: opts(W().CATS) },
        { name: "budget", label: "예상 금액", type: "money" }, { name: "amount", label: "확정 · 계약 금액", type: "money" },
        { name: "paid", label: "지급한 금액", type: "money" }, { name: "due", label: "잔금 · 지급일", type: "date" },
        { name: "payer", label: "누가 내나요", type: "chips", opts: opts(W().PAYERS), def: "both", wide: true },
        { name: "memo", label: "메모", type: "area", wide: true, max: 500, ph: "계약금 · 포함 내역 등" },
      ], onDelete: isNew ? null : () => { del("costs", c.id); JJ.toast("예산 항목을 삭제했어요."); },
      onSave(v) {
        if (!isNew && !W().get("costs", c.id)) return "이미 삭제된 항목이에요.";
        const plan = v.amount || v.budget;
        if (plan && v.paid > plan) return "지급한 금액이 확정(예상) 금액보다 많아요.";
        save("costs", { id: isNew ? W().newId("wc") : c.id, ...v }, isNew);
        JJ.toast(isNew ? "예산 항목을 추가했어요." : "예산 항목을 저장했어요.");
      } });
    }
    function editVendor(v, cat) {
      const isNew = !v;
      open({ title: isNew ? "업체 추가" : "업체 수정", item: v || { cat: cat || "hall", status: "cand" }, isNew, wide: false, fields: [
        { name: "name", label: "업체 이름", req: true, max: 60 },
        { name: "cat", label: "분류", type: "select", opts: opts(W().CATS) },
        { name: "status", label: "진행 상태", type: "chips", opts: opts(W().STATUS), def: "cand", wide: true },
        { name: "price", label: "견적 · 계약 금액", type: "money" }, { name: "visit", label: "상담 · 방문일", type: "date" },
        { name: "contact", label: "연락처 · 담당자", max: 60 }, { name: "link", label: "링크", type: "url", ph: "https://", max: 300 },
        { name: "memo", label: "메모", type: "area", wide: true, max: 1000, ph: "좋았던 점 · 아쉬운 점 · 포함 내역" },
      ], onDelete: isNew ? null : () => { del("vendors", v.id); JJ.toast("업체를 삭제했어요. 예산 항목은 남겨 두었어요."); },
      onSave(val) {
        if (!isNew && !W().get("vendors", v.id)) return "이미 삭제된 업체예요.";
        if (val.link && !/^https?:\/\//i.test(val.link)) return "링크는 http:// 또는 https:// 로 시작해야 해요.";
        const id = isNew ? W().newId("wv") : v.id, ops = [{ coll: "vendors", item: { id, ...val }, edit: !isNew }];
        // 계약한 업체는 예산 줄(wc-업체id)에 계약 금액을 넣어 줌 — 예상 · 지급 금액은 건드리지 않음
        if (val.status === "booked" && val.price) {
          const cid = `wc-${id}`, had = W().get("costs", cid);
          ops.push({ coll: "costs", item: had ? { id: cid, amount: val.price, cat: val.cat } : { id: cid, cat: val.cat, name: val.name, amount: val.price, payer: "both", vendorId: id } });
        }
        W().send(ops);
        JJ.toast(val.status === "booked" && val.price ? "업체를 저장하고 계약 금액을 예산에 넣었어요." : isNew ? "업체를 추가했어요." : "업체를 저장했어요.");
      } });
    }
    const guestFields = () => [
      { name: "side", label: "측", type: "chips", opts: [{ id: 0, name: sideName(0) }, { id: 1, name: sideName(1) }], def: 0 },
      { name: "group", label: "관계", type: "select", opts: opts(W().GROUPS) },
    ];
    function editGuest(g) {
      const isNew = !g;
      open({ title: isNew ? "하객 추가" : "하객 수정", item: g || { side: filter.guestSide === "1" ? 1 : 0, group: filter.guestGroup || "friend", count: 1, invite: "none", attend: "tbd" }, isNew, fields: [
        { name: "name", label: "이름", req: true, max: 40, ph: "예: 김민수 · 대학 동기 모임" },
        { name: "count", label: "인원", type: "count", def: 1 },
        ...guestFields(),
        { name: "invite", label: "청첩장", type: "chips", opts: opts(W().INVITES), def: "none", wide: true },
        { name: "attend", label: "참석", type: "chips", opts: opts(W().ATTEND), def: "tbd" },
        { name: "gift", label: "축의금", type: "money" },
        { name: "memo", label: "메모", wide: true, max: 120 },
      ], onDelete: isNew ? null : () => { del("guests", g.id); JJ.toast("하객을 삭제했어요."); },
      onSave(v) {
        if (!isNew && !W().get("guests", g.id)) return "이미 삭제된 하객이에요.";
        save("guests", { id: isNew ? W().newId("wg") : g.id, ...v }, isNew);
        JJ.toast(isNew ? "하객을 추가했어요." : "하객을 저장했어요.");
      } });
    }
    function addMany() {
      open({ title: "여러 명 추가", sub: "한 줄에 한 명(또는 한 모임)씩 적어 주세요.", item: { side: filter.guestSide === "1" ? 1 : 0, group: filter.guestGroup || "friend" }, isNew: true, fields: [
        ...guestFields(),
        { name: "names", label: "이름", type: "area", req: true, wide: true, max: 4000, ph: "김민수\n이지은\n회사 팀 동료" },
      ], onSave(v) {
        const names = [...new Set(v.names.split(/\n|,/).map((s) => s.trim().slice(0, 40)).filter(Boolean))];
        if (!names.length) return "이름을 입력해 주세요.";
        if (names.length > 300) return "한 번에 300명까지 추가할 수 있어요.";
        const ops = names.map((name) => ({ coll: "guests", item: { id: W().newId("wg"), name, side: v.side, group: v.group, count: 1, invite: "none", attend: "tbd" } }));
        for (let i = 0; i < ops.length; i += 50) W().send(ops.slice(i, i + 50)); // 서버 한 번에 60건까지
        JJ.toast(`${names.length}명을 추가했어요.`);
      } });
    }
    return { editInfo, editTask, editCost, editVendor, editGuest, addMany };
  }

  /* ---------- 화면 ---------- */
  JJ.views.wedding = {
    title: () => (tab === "overview" ? "결혼준비" : TABS.find(([k]) => k === tab)[1]),
    nav: "wedding",
    render(params) {
      tab = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
      return `<div class="container wed" data-wed>${tabsHtml(tab)}<div data-body>${bodyHtml()}</div></div>`;
    },
    mount(root) {
      const area = root.querySelector("[data-wed]"), body = area.querySelector("[data-body]");
      let alive = true;
      const line = area.querySelector(".fam-tabs__line");
      const setLine = () => { const a = area.querySelector(".fam-tab.is-active"); line.style.left = a.offsetLeft + "px"; line.style.width = a.offsetWidth + "px"; };
      setLine();
      if (document.fonts) document.fonts.ready.then(() => alive && setLine());
      window.addEventListener("resize", setLine);
      // 검색 칸에 쓰는 중이면 글자 · 커서를 그대로 둠
      function draw() {
        const q = body.querySelector("[data-q]"), typing = q && document.activeElement === q, at = typing ? q.selectionStart : 0;
        JJ.motion.swap(body, () => { body.innerHTML = bodyHtml(); });
        const n = typing && body.querySelector("[data-q]");
        if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(at, at); }
      }
      const onData = () => { if (alive) draw(); };
      const onSync = (e) => { area.querySelector("[data-sync]").textContent = SYNC[e.detail.state] || ""; };
      document.addEventListener("jj:wedding", onData);
      document.addEventListener("jj:wedding-sync", onSync);
      const kit = JJ.knitUI.dialogKit(root, () => alive);
      const ui = formKit(kit.openDlg);

      const item = (value, text, on) => ({ value, on, html: `<span>${esc(text)}</span><em></em>` });
      const pick = (k, all, xs) => ({ items: [item("", all, !filter[k]), ...xs.map(([v, t]) => item(v, t, v === filter[k]))], onPick: (v) => { filter[k] = v; draw(); } });
      const MENUS = {
        taskWho: () => pick("taskWho", "모든 담당", [["both", "함께"], ["0", people()[0]], ["1", people()[1]]]),
        venCat: () => pick("venCat", "모든 분류", W().CATS.map((c) => [c.id, c.name])),
        guestGroup: () => pick("guestGroup", "모든 관계", W().GROUPS.map((g) => [g.id, g.name])),
      };
      function toggle(id) {
        const t = W().get("tasks", id);
        if (!t) return;
        W().send([{ coll: "tasks", item: { id, done: !t.done, doneAt: t.done ? "" : today() }, edit: true }]);
        if (!t.done) JJ.toast(`「${t.title}」 끝!`);
      }
      function guestPick(b) {
        const g = W().get("guests", b.dataset.id), key = b.dataset.gpick, list = key === "invite" ? W().INVITES : W().ATTEND, cur = g && (g[key] || (key === "invite" ? "none" : "tbd"));
        if (!g) return;
        JJ.overlay.menu(b, { items: list.map((o) => item(o.id, o.name, o.id === cur)), onPick: (v) => W().send([{ coll: "guests", item: { id: g.id, [key]: v }, edit: true }]) });
      }
      area.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if ("info" in ds) ui.editInfo();
        else if (ds.toggle) toggle(ds.toggle);
        else if (ds.task) ui.editTask(W().get("tasks", ds.task));
        else if ("addTask" in ds) ui.editTask(null);
        else if ("template" in ds) {
          const ops = W().templateOps();
          if (!ops.length) { JJ.toast("기본 할 일이 이미 모두 들어 있어요."); return; }
          W().send(ops);
          JJ.toast(`기본 할 일 ${ops.length}개를 넣었어요.`);
          if (tab === "overview") JJ.router.go("/wedding/tasks");
        }
        else if (ds.cost) ui.editCost(W().get("costs", ds.cost));
        else if ("addCost" in ds) ui.editCost(null);
        else if (ds.vendor) ui.editVendor(W().get("vendors", ds.vendor));
        else if ("addVendor" in ds) ui.editVendor(null, ds.addVendor || filter.venCat);
        else if (ds.guest) ui.editGuest(W().get("guests", ds.guest));
        else if ("addGuest" in ds) ui.editGuest(null);
        else if ("addMany" in ds) ui.addMany();
        else if (ds.gpick) guestPick(b);
        else if (ds.seg) { filter[ds.seg] = ds.v; draw(); }
        else if (ds.dd) JJ.overlay.menu(b, MENUS[ds.dd]());
        else if ("reset" in ds) { Object.assign(filter, { guestSide: "", guestGroup: "", q: "" }); draw(); }
      });
      area.addEventListener("input", (e) => { if (!e.target.matches("[data-q]")) return; filter.q = e.target.value; draw(); });
      return () => {
        alive = false;
        kit.shutAll();
        JJ.overlay.closeMenu();
        window.removeEventListener("resize", setLine);
        document.removeEventListener("jj:wedding", onData);
        document.removeEventListener("jj:wedding-sync", onSync);
      };
    },
  };
})();
