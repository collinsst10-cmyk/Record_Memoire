/**
 * 일정 — 두 사람이 함께 등록하고 보는 일정
 * 주소: #schedule  /  #schedule---view-week---at-2026-12-01  (view: month(기본)|week, at: 기준 날짜)
 *       #schedule---view-month---at-2026-12-01---day-2026-12-03  (day: 월간에서 고른 날 → 아래에 세부 일정)
 * 날짜를 선택하면 상세 패널을 갱신하고, 별도 버튼으로 일정을 등록한다.
 */
JJ.views.schedule = {
  title: "일정관리",
  nav: "schedule",

  syncText(state) {
    const i = JJ.icon("info");
    switch (state) {
      case "drive":       return "";
      case "unsupported": return `${i}<span>지금은 <strong>이 기기에만</strong> 저장돼요. 함께 보려면 드라이브 서버(Apps Script)를 새 버전으로 업데이트해야 해요.</span>`;
      case "saving": return `Drive에 저장 중…`;
      case "error":       return `${i}<span>이 기기에 보관 중 · Drive 동기화 실패</span> <button type="button" data-retry>재시도</button>`;
      default:            return `${i}<span>이 기기에 저장</span>`;
    }
  },

  link(view, at, day) { return `#/schedule?view=${view}&at=${at}${day ? `&day=${day}` : ""}`; },

  whoTag(e) {
    return `<span class="who who--${JJ.esc(e.who || "both")}">${JJ.esc(JJ.events.whoLabel(e.who))}</span>`;
  },


  /* 등록자 이름은 항상 성까지 붙인 이름(김준호 · 김조안)으로 — 구글 계정 이름 · 짧은 이름 · 영문 이름 모두 대응 */
  FULL_NAMES: ["김준호", "김조안"],
  fullName(name) {
    const n = String(name || "").trim();
    if (!n) return "";
    const p = JJ.config.people || [];
    const en = JJ.config.peopleEn || [];
    for (let i = 0; i < this.FULL_NAMES.length; i++) {
      if ((p[i] && n.includes(p[i])) || (en[i] && n.toLowerCase().includes(en[i].toLowerCase()))) return this.FULL_NAMES[i];
    }
    return n;
  },
  whoClass(e) { return ["p1", "p2"].includes(e.who) ? e.who : "both"; },

  /* 일정 카드: 날짜(다가오는 일정만) · 시간(지정된 경우만) | 등록자 → 제목 → 장소 */
  eventCard(e, { showDate = false } = {}) {
    const { esc } = JJ;
    const dates = showDate ? JJ.date.monthDay(e.date) + (e.end && e.end !== e.date ? " – " + JJ.date.monthDay(e.end) : "") : "";
    const meta = [dates, e.time ? JJ.events.timeLabel(e) : ""].filter(Boolean).join(" · ");
    const creator = this.fullName(JJ.events.creatorName(e));
    const by = creator ? `<span class="agenda-event__by">${esc(creator)}</span>` : "";
    const title = `<strong class="agenda-event__title">${esc(e.title)}</strong>`;
    return `<li><button class="agenda-event agenda-event--${this.whoClass(e)}" type="button" data-event="${esc(e.id)}">
      ${meta ? `<span class="agenda-event__head"><span class="agenda-event__when">${esc(meta)}</span>${by}</span>${title}`
             : `<span class="agenda-event__head">${title}${by}</span>`}
      ${e.place ? `<span class="agenda-event__place">${esc(e.place)}</span>` : ""}
    </button></li>`;
  },

  /* 일정 등록 · 수정 양식 (사용자 요청 2026-12-05 「일정 등록 UI/UX 개선」)
     무엇 → 누구 → 언제(날짜 · 종일/시간) → 어디 · 메모 순서. 휴대폰은 꽉 찬 화면 + 아래 고정 저장 버튼.
     입력 이름(name)은 예전 그대로 — 저장 로직(JJ.events)은 바뀌지 않음 */
  form() {
    const { icon, esc } = JJ;
    const L = JJ.events.LIMITS;
    const p = JJ.config.people;
    const who = [["both", "함께"], ["p1", p[0]], ["p2", p[1]]];
    return `
      <dialog class="agenda-dialog ef-dialog" data-editor aria-labelledby="sched-form-title">
      <form class="sched-form ef" data-form novalidate aria-labelledby="sched-form-title">
        <div class="sched-form__head ef-head">
          <button class="ef-head__btn" type="button" data-form-close>취소</button>
          <h2 class="sched-form__title ef-head__title" id="sched-form-title" data-form-title>새 일정</h2>
          <button class="ef-head__btn ef-head__save" type="submit">저장</button>
        </div>

        <div class="ef-body">
          <label class="ef-title">
            <span class="visually-hidden">일정 이름</span>
            <input id="ev-title" name="title" type="text" maxlength="${L.title}" placeholder="무엇을 하나요?" autocomplete="off" enterkeyhint="next">
          </label>

          <fieldset class="ef-who">
            <legend class="ef-label">누구의 일정</legend>
            <div class="ef-chips">${who.map(([v, t], i) => `
              <label class="ef-chip ef-chip--${v}"><input type="radio" name="who" value="${v}"${i === 0 ? " checked" : ""}><i aria-hidden="true"></i><span>${esc(t)}</span></label>`).join("")}
            </div>
          </fieldset>

          <section class="ef-group" aria-label="언제">
            <div class="ef-row ef-row--date">
              <span class="ef-row__icon">${icon("calendar")}</span>
              <label class="ef-date">
                <span class="ef-date__text" data-date-label>날짜 고르기</span>
                <input id="ev-date" name="date" type="date" aria-label="날짜">
              </label>
              <div class="ef-seg" role="group" aria-label="시간">
                <button type="button" data-allday="1">종일</button>
                <button type="button" data-allday="0">시간</button>
              </div>
              <input type="checkbox" name="allDay" hidden>
            </div>
            <div class="ef-times" data-times>
              <label class="ef-time"><span>시작</span><input id="ev-time" name="time" type="time"></label>
              <span class="ef-times__dash" aria-hidden="true">–</span>
              <label class="ef-time"><span>끝</span><input id="ev-endtime" name="endTime" type="time"></label>
            </div>
            <details class="ef-more" data-extra>
              <summary>여러 날 이어지는 일정</summary>
              <label class="ef-time ef-time--end"><span>끝나는 날</span><input id="ev-end" name="end" type="date"></label>
            </details>
          </section>

          <section class="ef-group" aria-label="장소 · 메모">
            <label class="ef-row">
              <span class="ef-row__icon">${icon("pin")}</span>
              <input class="ef-plain" id="ev-place" name="place" type="text" maxlength="${L.place}" placeholder="장소 (선택)" autocomplete="off">
            </label>
            <label class="ef-row ef-row--memo">
              <span class="ef-row__icon">${icon("edit")}</span>
              <textarea class="ef-plain" id="ev-memo" name="memo" maxlength="${L.memo}" rows="2" placeholder="메모 (선택) — 예약 정보, 준비할 것…"></textarea>
            </label>
            <label class="ef-row" data-maji-category hidden>
              <span class="ef-label">마지 일정 분류</span>
              <select class="ef-plain" name="petCategory"><option value="">선택</option>${["병원 방문","예방접종","건강검진","용품 교체","생일","기타"].map(v=>`<option>${v}</option>`).join("")}</select>
            </label>
          </section>

          <p class="field__error" data-error role="alert"></p>
        </div>

        <div class="sched-form__actions ef-actions">
          <button class="btn btn--secondary" type="button" data-form-close>취소</button>
          <button class="btn btn--primary" type="submit">저장</button>
        </div>
      </form></dialog>`;
  },


  // 달력 한 주는 일요일 시작 — 일 월 화 수 목 금 토 (사용자 요청 2026-12-05, v3.8). 주 계산은 JJ.events(일요일 시작)와 같음
  DAYS: ["일", "월", "화", "수", "목", "금", "토"],
  sunStart(d) { return JJ.events.weekStart(d); },
  calWeek(d) { return JJ.events.weekInfo(d); },

  renderWeek(at, day) {
    const { events: E, esc, date } = JJ;
    const start = this.sunStart(at);
    return `<ol class="week agenda-week">${Array.from({ length: 7 }, (_, i) => {
      const d = E.addDays(start, i);
      const events = this.matches(E.onDay(d));
      const allDay = events.filter((e) => !e.time);
      const timed = events.filter((e) => e.time).sort((a, b) => a.time.localeCompare(b.time));
      const group = (items) => `<ul class="agenda-week__events">${items.map((e) =>
        `<li>${e.time ? `<time>${esc(E.timeLabel(e))}</time>` : ""}${esc(e.title)}</li>`
      ).join("")}</ul>`;
      return `<li class="agenda-week__day${d === day ? " is-selected" : ""}${d === JJ.anniv.todayISO() ? " is-today" : ""}">
        <a class="agenda-week__date" data-day="${d}" href="${this.link("week", at, d)}"${d === day ? ' aria-current="date"' : ""}>${date.monthDay(d)} <span>${this.DAYS[i]}</span></a>
        <div class="agenda-week__summary">
          ${allDay.length ? `<div><span class="agenda-week__label">종일</span>${group(allDay)}</div>` : ""}
          ${timed.length ? group(timed) : ""}
          ${events.length ? "" : '<span class="day__empty">일정 없음</span>'}
        </div>
      </li>`;
    }).join("")}</ol>`;
  },

  renderDay(day) {
    const { events: E, icon } = JJ;
    const evs = this.matches(JJ.events.onDay(day));
    const [y, m, d] = day.split("-").map(Number);
    const wd = ["월", "화", "수", "목", "금", "토", "일"][E.weekday(day)];
    return `<section class="day-detail agenda-panel" data-day-detail aria-labelledby="day-detail-title">
      <div class="agenda-panel__heading">
        <p class="overline">${y}년 ${m}월</p>
        <h2 class="day-detail__title" id="day-detail-title">${m}월 ${d}일 <span>${wd}요일</span></h2>
        <p class="day-detail__count">일정 ${evs.length}개</p>
      </div>
      ${evs.length ? `<ul class="agenda-list" aria-label="선택한 날짜의 일정">${evs.map((e) => this.eventCard(e)).join("")}</ul>` : '<p class="agenda-empty">아직 등록된 일정이 없어요.</p>'}
      <button class="btn btn--primary" type="button" data-add="${day}">${icon("plus")} 이 날짜에 일정 추가</button>
    </section>`;
  },

  renderMonth(at, day) {
    const E = JJ.events;
    const [y, m] = at.split("-").map(Number);
    const first = `${y}-${String(m).padStart(2, "0")}-01`;
    const gridStart = this.sunStart(first);
    const today = JJ.anniv.todayISO();
    const cells = Array.from({ length: 42 }, (_, i) => E.addDays(gridStart, i));
    const lastRow = cells.slice(35).every((d) => Number(d.split("-")[1]) !== m) ? 35 : 42;
    return `
      <div class="month" role="grid" aria-label="${y}년 ${m}월">
        <div class="month__names" role="row">${this.DAYS.map((n) => `<span role="columnheader">${n}</span>`).join("")}</div>
        <div class="month__grid">
          ${cells.slice(0, lastRow).map((d) => {
            const [, mm, dd] = d.split("-").map(Number);
            const evs = this.matches(JJ.events.onDay(d));
            const out = mm !== m;
            const cls = `cell${out ? " is-out" : ""}${d === today ? " is-today" : ""}${d === day ? " is-selected" : ""}`;
            const inner = `
              <span class="cell__num">${dd}</span>
              <span class="cell__evs">
                                ${evs.length > 2 ? `<span class="cell__more">+${evs.length - 2}개</span>` : ""}
              </span>
              ${evs.length ? `<span class="cell__dots" aria-hidden="true">${evs.slice(0, 3).map((e) => `<i class="dot dot--${JJ.esc(e.who || "both")}"></i>`).join("")}</span>` : ""}`;
            return `<div class="${cls}"><a class="agenda-date-target" data-day="${d}" href="${this.link("month", out ? d : at, d)}" role="gridcell" aria-label="${mm}월 ${dd}일, 일정 ${evs.length}개"${d === day ? ` aria-current="date"` : ""}>${inner}</a><div class="agenda-cell-events">${evs.slice(0,2).map(e=>`<button type="button" class="chip-ev chip-ev--${this.whoClass(e)}" data-event="${JJ.esc(e.id)}">${JJ.esc(e.title)}</button>`).join("")}</div><button type="button" class="agenda-cell-add" data-add="${d}" aria-label="${d} 일정 추가">＋</button></div>`;
          }).join("")}
        </div>
      </div>`;;
  },

  filters: {},
  matches(events) {
    const { term, who, from, to } = this.filters;
    return events.filter(e => (!who || e.who === who) && (!from || (e.end || e.date) >= from) &&
      (!to || e.date <= to) && (!term || [e.title,e.place,e.memo].some(text => (text || "").toLocaleLowerCase().includes(term))));
  },
  // 다가오는 일정 — 날짜와 내용만 크게 (사용자 요청 2026-12-05, v3.17 「가독성 높이자, 날짜랑 내용만」)
  // 왼쪽 날짜 칸(일 · 월 요일, 오늘/내일은 글자로) | 오른쪽 일정 이름. 누구의 일정은 이름 앞 작은 색 점으로만.
  upcoming(today) {
    const { esc, events: E } = JJ;
    const list = this.matches(E.all()).filter(e => (e.end || e.date) >= today).slice(0, 6);
    if (!list.length) return `<section class="agenda-panel agenda-upcoming"><h2>다가오는 일정</h2><p class="agenda-empty">표시할 일정이 없어요.</p></section>`;
    const WD = ["월", "화", "수", "목", "금", "토", "일"];
    const tomorrow = E.addDays(today, 1);
    const row = (e) => {
      const d = e.date < today ? today : e.date;          // 이미 시작한 여러 날 일정은 오늘로
      const [, m, dd] = d.split("-").map(Number);
      const rel = d === today ? "오늘" : d === tomorrow ? "내일" : "";
      const wd = WD[E.weekday(d)];
      const until = e.end && e.end !== e.date ? `<span class="sd-up__until">~ ${esc(JJ.date.monthDay(e.end))}</span>` : "";
      return `<li><button class="sd-up__row sd-up__row--${this.whoClass(e)}" type="button" data-event="${esc(e.id)}" aria-label="${m}월 ${dd}일 ${esc(e.title)}">
        <span class="sd-up__date${rel ? " is-soon" : ""}"><b>${dd}</b><small>${rel || `${m}월 ${wd}`}</small></span>
        <span class="sd-up__what"><i aria-hidden="true"></i><strong>${esc(e.title)}</strong>${until}</span>
      </button></li>`;
    };
    return `<section class="agenda-panel agenda-upcoming"><h2>다가오는 일정</h2><ul class="agenda-list sd-up">${list.map(row).join("")}</ul></section>`;
  },
  eventList(events, opts) {
    return events.length ? `<ul class="agenda-list">${events.map(e=>this.eventCard(e, opts)).join("")}</ul>` : '<p class="agenda-empty">표시할 일정이 없어요.</p>';
  },
  renderList(at) {
    const groups = new Map();
    const list = this.matches(JJ.events.all()).filter(e => this.filters.term || this.filters.from || this.filters.to || e.date.slice(0,7) === at.slice(0,7));
    for (const event of list) {
      if (!groups.has(event.date)) groups.set(event.date, []);
      groups.get(event.date).push(event);
    }
    return groups.size ? Array.from(groups, ([day, events]) => `<section class="agenda-list-day"><h2>${JJ.date.monthDay(day,true)}</h2>${this.eventList(events)}</section>`).join("") : this.eventList([]);
  },

  // 영역 — 점 메뉴 · 접근성 이름에 같이 씀 (순서 = 화면 순서). 영역별로 넘겨 보기(사용자 요청 2026-12-05)
  SECTIONS: [
    { id: "cal", label: "달력" },
    { id: "day", label: "선택한 날 · 다가오는 일정" },
    { id: "find", label: "이번 달 · 일정 찾기" },
  ],

  // 영역 머리 — HOME 영역 머리(home-deck.css 의 home-head)와 같은 모양
  head(en, title, desc) {
    const { esc } = JJ;
    return `<header class="home-head sd-head"><div>
      <p class="home-head__en">${esc(en)}</p>
      <h2 class="home-head__title">${esc(title)}</h2>
      <p class="home-head__desc">${esc(desc)}</p>
    </div></header>`;
  },

  // 검색 · 필터가 켜져 있는지 — 달력 영역에 「검색 중」 띠로 알림
  filterOn() { const f = this.filters; return Boolean(f.term || f.who || f.from || f.to); },
  filterChip() {
    if (!this.filterOn()) return "";
    const { esc } = JJ;
    const f = this.filters;
    const parts = [f.term ? `「${esc(f.term)}」` : "", f.who ? esc(JJ.events.whoLabel(f.who)) : "",
      f.from || f.to ? `${f.from ? esc(JJ.date.monthDay(f.from)) : ""} – ${f.to ? esc(JJ.date.monthDay(f.to)) : ""}` : ""].filter(Boolean);
    return `<p class="sd-chip" role="status"><span>검색 중 · ${parts.join(" · ")}</span><button type="button" data-filter-reset>검색 해제</button></p>`;
  },

  // 달력 영역 아래 — 고른 날의 일정을 한 줄로 미리 보여 주고, 누르면 다음 영역(선택한 날)으로
  peek(day) {
    const { esc, events: E } = JJ;
    const evs = this.matches(E.onDay(day));
    const [, m, d] = day.split("-").map(Number);
    const wd = ["월", "화", "수", "목", "금", "토", "일"][E.weekday(day)];
    const names = evs.slice(0, 2).map((e) => `<span class="sd-peek__ev sd-peek__ev--${this.whoClass(e)}">${esc(e.title)}</span>`).join("");
    return `<button class="sd-peek" type="button" data-sched-go="1" aria-label="${m}월 ${d}일 일정 ${evs.length}개 보기">
      <span class="sd-peek__date">${m}월 ${d}일 <small>${wd}</small></span>
      <span class="sd-peek__evs">${evs.length ? names + (evs.length > 2 ? `<span class="sd-peek__more">+${evs.length - 2}</span>` : "") : '<span class="sd-peek__none">일정 없음</span>'}</span>
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </button>`;
  },

  // 이번 달 한눈에 — 누구의 일정이 몇 개인지 (저장하지 않고 계산)
  monthSummary(at) {
    const { esc, events: E } = JJ;
    const [y, m] = at.split("-").map(Number);
    const ym = at.slice(0, 7);
    const list = E.all().filter((e) => e.date.slice(0, 7) === ym || (e.end || e.date).slice(0, 7) === ym);
    const count = (w) => list.filter((e) => (e.who || "both") === w).length;
    return `<section class="agenda-panel sd-summary" aria-labelledby="sd-sum-title">
      <p class="overline">${y}년 ${m}월</p>
      <h2 id="sd-sum-title">이번 달 한눈에</h2>
      <p class="sd-summary__total"><strong>${list.length}</strong>개의 일정</p>
      <ul class="sd-summary__who">${["both", "p1", "p2"].map((w) =>
        `<li><i class="dot dot--${w}" aria-hidden="true"></i><span>${esc(E.whoLabel(w))}</span><b>${count(w)}</b></li>`).join("")}</ul>
    </section>`;
  },

  // 일정 찾기 — 칸마다 이름표를 붙임 (예전엔 날짜 칸이 이름 없이 비어 보였음)
  findForm() {
    const E = JJ.events;
    return `<section class="agenda-panel sd-find" aria-labelledby="sd-find-title">
      <h2 id="sd-find-title">일정 찾기</h2>
      <p class="sd-find__desc">찾으면 위 달력 영역에 목록으로 보여 드려요.</p>
      <form class="sd-find__form" data-filters>
        <label class="sd-field sd-field--wide"><span>검색어</span><input class="input input--pill" type="search" name="term" placeholder="제목, 장소, 메모"></label>
        <label class="sd-field"><span>누구의 일정</span><select class="input input--pill" name="who"><option value="">모두</option>${["both","p1","p2"].map(w=>`<option value="${w}">${JJ.esc(E.whoLabel(w))}</option>`).join("")}</select></label>
        <label class="sd-field"><span>시작일</span><input class="input input--pill" type="date" name="from"></label>
        <label class="sd-field"><span>종료일</span><input class="input input--pill" type="date" name="to"></label>
        <div class="sd-find__actions">
          <button class="btn btn--secondary" type="reset">초기화</button>
          <button class="btn btn--primary" type="submit">찾기</button>
        </div>
      </form>
      <p class="sd-sync" data-sync-note role="status">${this.syncText(E.syncState())}</p>
    </section>`;
  },

  render(params) {
    const { icon, esc } = JJ;
    const E = JJ.events;
    const q = params.query || {};
    const view = ["week","list"].includes(q.view) ? q.view : "month"; // 기본은 월간
    const at = JJ.anniv.isValidISO(q.at) ? q.at : JJ.anniv.todayISO();
    const w = this.calWeek(at);
    const today = JJ.anniv.todayISO();
    const includes = (d) => view === "week" ? d >= w.start && d <= w.end : d.slice(0, 7) === at.slice(0, 7);
    const day = JJ.anniv.isValidISO(q.day) && includes(q.day) ? q.day : includes(today) ? today : at;
    const [y, m] = at.split("-").map(Number);
    const prevAt = view === "week" ? E.addDays(at, -7) : `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, "0")}-01`;
    const nextAt = view === "week" ? E.addDays(at, 7) : `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`;
    const label = view === "week" ? w.label : `${y}년 ${m}월`;
    const sub = view === "week" ? `${JJ.date.monthDay(w.start)} – ${JJ.date.monthDay(w.end)}` : "";
    const isNow = view === "week" ? today >= w.start && today <= w.end : today.slice(0, 7) === at.slice(0, 7);
    const next = (i) => `<button class="home-next sd-next" type="button" data-sched-go="${i}" aria-label="${esc(this.SECTIONS[i].label)}(으)로 이동">
        <span>${esc(this.SECTIONS[i].label)}</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;

    return `
      <div class="sched sched-deck agenda-layout sd-view--${view}" data-sched-deck>
        ${this.form()}
        <dialog class="agenda-dialog" data-dismiss-backdrop data-details aria-labelledby="agenda-detail-title"></dialog>

        <!-- 수채화 번짐 필터: 오늘 · 고른 날 · 일정 점의 가장자리를 물감처럼 (sched-deck.css 「수채화 달력」) -->
        <svg class="sd-defs" aria-hidden="true" focusable="false"><filter id="sd-wc" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
          <feGaussianBlur in="d" stdDeviation="0.6"/>
        </filter></svg>

        <!-- ① 달력 — 한 화면에 달력 전체 -->
        <section class="sd-sec sd-sec--cal" data-sched-sec aria-label="달력">
          <div class="container sd-cal">
            <div class="sched__bar agenda-toolbar sd-bar">
              <div class="sched__nav sd-nav">
                <a class="icon-btn" href="${this.link(view, prevAt)}" aria-label="${view === "week" ? "이전 주" : "이전 달"}">${icon("back")}</a>
                <div class="sched__label"><label class="agenda-jump"><strong>${label}</strong><input type="month" data-jump value="${at.slice(0,7)}" aria-label="연월 이동"></label>${sub ? `<span>${sub}</span>` : ""}</div>
                <a class="icon-btn" href="${this.link(view, nextAt)}" aria-label="${view === "week" ? "다음 주" : "다음 달"}">${icon("arrow")}</a>
              </div>
              <div class="seg seg--tabs sd-tabs" role="tablist" aria-label="보기">
                <a class="seg__item${view === "month" ? " is-active" : ""}" role="tab" aria-selected="${view === "month"}" href="${this.link("month", day, day)}"><span>월간</span></a>
                <a class="seg__item${view === "week" ? " is-active" : ""}" role="tab" aria-selected="${view === "week"}" href="${this.link("week", day, day)}"><span>주간</span></a>
                <a class="seg__item${view === "list" ? " is-active" : ""}" role="tab" aria-selected="${view === "list"}" href="${this.link("list", day, day)}"><span>목록</span></a>
              </div>
              <div class="agenda-toolbar__actions sd-actions">
                <a class="sd-today${isNow ? " is-now" : ""}" href="${this.link(view, today, today)}"${isNow ? ' aria-current="date"' : ""}>오늘</a>
                <button class="sd-add" type="button" data-add="${day}" aria-label="${JJ.date.monthDay(day)}에 일정 추가"><i class="sd-add__plus">${icon("plus")}</i><span><span class="sd-add__pc">일정 </span>등록</span></button>
              </div>
            </div>
            ${this.filterChip()}
            <div class="calm-card sched__panel sd-panel">
              ${view === "week" ? this.renderWeek(at, day) : view === "list" ? this.renderList(at) : this.renderMonth(at, day)}
            </div>
            ${this.peek(day)}
          </div>
        </section>

        <!-- ② 선택한 날 · 다가오는 일정 -->
        <section class="sd-sec sd-sec--day" data-sched-sec aria-label="선택한 날 · 다가오는 일정">
          <div class="container">
            ${this.head("The day", "고른 날 · 다가오는 일정", "달력에서 고른 날의 일정과, 오늘부터 다가오는 일정을 함께 봐요.")}
            <div class="sd-two">
              ${this.renderDay(day)}
              ${this.upcoming(today)}
            </div>
          </div>
          ${next(2)}
        </section>

        <!-- ③ 이번 달 한눈에 · 일정 찾기 -->
        <section class="sd-sec sd-sec--find" data-sched-sec aria-label="이번 달 · 일정 찾기">
          <div class="container">
            ${this.head("This month", "이번 달 · 일정 찾기", "누구의 일정이 몇 개인지 보고, 지난 일정도 찾아봐요.")}
            <div class="sd-two sd-two--find">
              ${this.monthSummary(at)}
              ${this.findForm()}
            </div>
          </div>
        </section>

        <nav class="home-dots sd-dots" aria-label="일정 영역">
          ${this.SECTIONS.map((s, i) => `
          <button class="home-dots__item" type="button" data-sched-go="${i}" data-sched-dot="${i}" aria-label="${esc(s.label)}"${i === 0 ? ' aria-current="true"' : ""}>
            <span class="home-dots__label">${esc(s.label)}</span>
          </button>`).join("")}
        </nav>
      </div>
    `;
  },


  mount(root, params) {
    const { events: E, esc, icon } = JJ;
    const view = ["week","list"].includes(params.query?.view) ? params.query.view : "month";
    const filters = root.querySelector("[data-filters]");
    for (const [name,value] of Object.entries(this.filters)) filters.elements[name].value = value;
    filters.onsubmit = event => {
      event.preventDefault();
      this.filters = Object.fromEntries(new FormData(filters));
      this.filters.term = this.filters.term.trim().toLocaleLowerCase();
      this.jumpCal = true; // 찾은 결과는 달력 영역에 — 그리고 나서 첫 영역으로 올라감
      if (this.filters.term || this.filters.from || this.filters.to) {
        const day = JJ.anniv.isValidISO(params.query?.at) ? params.query.at : JJ.anniv.todayISO();
        JJ.router.go("/schedule?view=list&at=" + day);
      } else JJ.router.render();
    };
    filters.onreset = () => { this.filters = {}; JJ.router.render(); };
    // 영역별로 넘겨 보기 — HOME 과 같은 공통 엔진 (assets/js/deck.js)
    const stopDeck = JJ.deck(root, { sec: "[data-sched-sec]", dot: "[data-sched-dot]", go: "data-sched-go", cls: "is-sched-deck" });
    // 영역이 한 화면씩이라 아래 푸터는 숨김 (HOME 과 같음)
    const footer = document.querySelector(".site-footer");
    const footerWas = footer ? footer.hidden : false;
    if (footer) footer.hidden = true;
    if (this.jumpCal) {
      this.jumpCal = false;
      window.scrollTo({ top: 0, behavior: "instant" }); // ① 달력은 맨 위 영역
    }
    // 메뉴(하단 탭바 · 상단 메뉴 · 전체 메뉴)에서 「일정」을 다시 누르면 언제나 ① 달력에서 시작 (사용자 요청 2026-12-05, v3.13)
    // 이미 기본 주소(#schedule)면 화면을 다시 그리지 않고 맨 위로만 — 다시 그리느라 버벅이던 것도 없앰
    const onMenu = (e) => {
      const a = e.target.closest('a[href="#/schedule"]');
      if (!a || root.contains(a) || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (location.hash === "#schedule") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "instant" });
      } else this.jumpCal = true;
    };
    document.addEventListener("click", onMenu, true);
    root.querySelector("[data-jump]").onchange = event => {
      if (event.target.value) JJ.router.go("/schedule?at=" + event.target.value + "-01&view=" + view);
    };
    const month = root.querySelector(".month");
    if (month) {
      let touch;
      month.addEventListener("touchstart", e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
      month.addEventListener("touchend", e => {
        if (!touch) return;
        const horizontal = e.changedTouches[0].clientX - touch.clientX;
        const vertical = e.changedTouches[0].clientY - touch.clientY;
        touch = null;
        if (Math.abs(horizontal) < 60 || Math.abs(horizontal) < 2 * Math.abs(vertical)) return;
        const links = root.querySelectorAll(".sched__nav a");
        links[horizontal < 0 ? 1 : 0]?.click();
      }, { passive: true });
    }
    const form = root.querySelector("[data-form]");
    const field = (name) => form.elements.namedItem(name);
    const editor = root.querySelector("[data-editor]");
    const details = root.querySelector("[data-details]");
    const note = root.querySelector("[data-sync-note]");
    const error = form.querySelector("[data-error]");
    const times = root.querySelector("[data-times]");
    let fromMaji = params.query?.add === "maji";
    let editing = null;
    let detailId = null;
    let dirty = false;
    let saving = false;

    const onSync = (e) => { note.innerHTML = this.syncText(e.detail.state); };
    const onChange = () => {
      if (editor.open || details.open) dirty = true;
      else JJ.router.render();
    };
    document.addEventListener("jj:events-sync", onSync);
    document.addEventListener("jj:events", onChange);

    function syncAllDay() {
      times.hidden = field("allDay").checked;
      field("time").disabled = times.hidden;
      field("endTime").disabled = times.hidden;
      form.querySelectorAll("[data-allday]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.allday === "1") === field("allDay").checked)));
    }
    // 날짜 — 「12월 5일 토요일」로 보여 줌 (오늘 · 내일 · 모레 버튼은 사용자 요청으로 뺌, v3.15)
    function syncDate() {
      const v = field("date").value;
      form.querySelector("[data-date-label]").textContent = v ? JJ.date.monthDay(v, true) : "날짜 고르기";
    }
    function syncEnd() {
      field("end").min = field("date").value;
      if (field("end").value && field("end").value < field("date").value) field("end").value = "";
      syncDate();
    }
    field("allDay").addEventListener("change", syncAllDay);
    field("date").addEventListener("change", syncEnd);
    form.addEventListener("click", (ev) => {
      const ad = ev.target.closest("[data-allday]");
      if (ad) {
        field("allDay").checked = ad.dataset.allday === "1";
        syncAllDay();
        if (!field("allDay").checked) field("time").focus();
        return;
      }
      // 날짜 글자를 누르면 달력 고르기 창 (지원하는 브라우저)
      if (ev.target === field("date") && typeof field("date").showPicker === "function") {
        try { field("date").showPicker(); } catch (e) { /* 이미 열림 등 */ }
      }
    });
    // 시작 시간을 고르면 끝 시간이 비어 있을 때 1시간 뒤로 채움
    field("time").addEventListener("change", () => {
      const v = field("time").value;
      if (!v || field("endTime").value) return;
      const [h, m] = v.split(":").map(Number);
      if (h < 23) field("endTime").value = `${String(h + 1).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    });

    function openEditor(event, day) {
      if (editor.open) return;
      editing = event?.id || null;
      form.querySelector("[data-form-title]").textContent = event ? "일정 수정" : "새 일정";
      form.reset();
      form.querySelector("[data-maji-category]").hidden = !(event ? event.id.startsWith("maji-") : fromMaji);
      field("petCategory").value = event?.petCategory || "";
      error.textContent = "";
      form.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
      for (const key of ["title", "time", "endTime", "place", "memo"]) field(key).value = event?.[key] || "";
      field("date").value = event?.date || day || JJ.anniv.todayISO();
      field("end").value = event?.end && event.end !== event.date ? event.end : "";
      field("allDay").checked = !event?.time;
      form.querySelector("[data-extra]").open = Boolean(field("end").value);
      field("who").value = event?.who || "both";
      syncEnd();
      syncAllDay();
      if (details.open) details.close();
      editor.showModal();
      if (!event) field("title").focus();
    }

    const openDetails = (event) => {
      detailId = event.id;
      const range = JJ.date.long(event.date) + (event.end && event.end !== event.date ? " – " + JJ.date.long(event.end) : "");
      details.innerHTML = `<div class="agenda-detail">
        <div class="sched-form__head">
          <h2 id="agenda-detail-title">${esc(event.title)}</h2>
          <button class="icon-btn" type="button" aria-label="닫기" data-detail-close>${icon("close")}</button>
        </div>
        <p>${esc(range)} · ${esc(E.timeLabel(event))}</p>
        <p>${this.whoTag(event)}${event.place ? " · " + esc(event.place) : ""}</p>
        ${event.memo ? `<p class="agenda-detail__memo">${esc(event.memo)}</p>` : ""}
        ${E.creatorName(event) ? `<p>등록 · ${esc(this.fullName(E.creatorName(event)))}</p>` : ""}
        ${E.fromStudio(event) ? `<p class="muted">C.\u00a0STUDIO에서 보낸 일정이라 수정과 삭제는 C.\u00a0STUDIO에서 해요.</p>` : `<div class="sched-form__actions">
          <button class="btn btn--ghost" type="button" data-delete>삭제</button>
          <button class="btn editorial-button" type="button" data-edit>${icon("edit")} 일정 수정</button>
        </div>
        <div class="agenda-confirm" data-confirm hidden>
          <p>이 일정을 삭제할까요?</p>
          <button class="btn btn--secondary" type="button" data-delete-cancel>취소</button>
          <button class="btn btn--primary" type="button" data-delete-confirm>삭제 확인</button>
        </div>`}
      </div>`;
      details.showModal();
    };

    const rerenderAfterClose = () => {
      if (!editor.open) fromMaji = false;
      if (dirty && editor.isConnected && !editor.open && !details.open) JJ.router.render();
    };
    editor.addEventListener("close", rerenderAfterClose);
    details.addEventListener("close", rerenderAfterClose);

    // 같은 달 안에서 날짜를 고르면 화면 전체를 다시 그리지 않고 바뀌는 곳만 고침 (사용자 요청 2026-12-05, v3.15)
    // — 고른 칸 표시 · 아래 미리보기 줄 · ② 고른 날 · + 버튼의 날짜 · 보기 탭 주소. 주소는 replaceState 로만 바꿈.
    const pickDay = (d) => {
      const at = JJ.anniv.isValidISO(params.query?.at) ? params.query.at : JJ.anniv.todayISO();
      root.querySelectorAll(".month__grid .cell.is-selected").forEach((c) => {
        c.classList.remove("is-selected");
        c.querySelector("a[data-day]")?.removeAttribute("aria-current");
      });
      const a = root.querySelector(`.month__grid a[data-day="${d}"]`);
      a.closest(".cell").classList.add("is-selected");
      a.setAttribute("aria-current", "date");
      const swap = (sel, html) => { const el = root.querySelector(sel); if (el) el.outerHTML = html; };
      swap(".sd-peek", this.peek(d));
      swap("[data-day-detail]", this.renderDay(d));
      const add = root.querySelector(".sd-add");
      if (add) { add.dataset.add = d; add.setAttribute("aria-label", `${JJ.date.monthDay(d)}에 일정 추가`); }
      root.querySelectorAll(".sd-tabs a").forEach((t, i) => { t.href = this.link(["month", "week", "list"][i], d, d); });
      params.query = { ...(params.query || {}), view: "month", at, day: d };
      history.replaceState(null, "", "#" + JJ.router.toPlain("/schedule?view=month&at=" + at + "&day=" + d));
    };

    const onClick = (ev) => {
      const dateLink = ev.target.closest("a[data-day]");
      if (dateLink && !ev.defaultPrevented && ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) {
        const cell = dateLink.closest(".month__grid .cell");
        if (view === "month" && cell && !cell.classList.contains("is-out")) {
          ev.preventDefault();
          pickDay(dateLink.dataset.day);
          return;
        }
        this.focusDay = dateLink.dataset.day;
      }
      const btn = ev.target.closest("button");
      if (!btn) return;
      if (btn.hasAttribute("data-retry")) { E.refresh(); return; }
      if (btn.hasAttribute("data-filter-reset")) { this.filters = {}; JJ.router.render(); return; }
      if (btn.hasAttribute("data-add")) { openEditor(null, btn.dataset.add); return; }
      if (btn.dataset.event) {
        const event = E.get(btn.dataset.event);
        if (event) openDetails(event);
      }
      if (btn.hasAttribute("data-form-close")) editor.close();
      if (btn.hasAttribute("data-detail-close")) details.close();
      if (btn.hasAttribute("data-edit")) {
        const event = E.get(detailId);
        if (event) openEditor(event);
        else { details.close(); JJ.toast("이미 삭제된 일정이에요."); }
      }
      if (btn.hasAttribute("data-delete")) {
        details.querySelector("[data-confirm]").hidden = false;
        details.querySelector("[data-delete-cancel]").focus();
      }
      if (btn.hasAttribute("data-delete-cancel")) {
        details.querySelector("[data-confirm]").hidden = true;
        details.querySelector("[data-delete]").focus();
      }
      if (btn.hasAttribute("data-delete-confirm")) {
        if (E.get(detailId)) {
          E.remove(detailId);
          JJ.toast("일정을 삭제했어요.");
        }
        dirty = false;
        details.close();
        JJ.router.render();
      }
    };
    root.addEventListener("click", onClick);
    if (params.query?.add === "maji") openEditor(null, params.query.day);
    if (params.query?.event && E.get(params.query.event)) openDetails(E.get(params.query.event));
    if (params.query?.add === "maji" || params.query?.event) {
      const day = JJ.anniv.isValidISO(params.query.day) ? params.query.day : JJ.anniv.todayISO();
      history.replaceState(null, "", "#" + JJ.router.toPlain("/schedule?day=" + day + "&at=" + day));
    }
    if (this.focusDay) {
      root.querySelector(`a[data-day="${this.focusDay}"]`)?.focus({ preventScroll: true });
      this.focusDay = null;
    }

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (saving || !editor.open) return;
      saving = true;
      const input = Object.fromEntries(new FormData(form));
      input.maji = fromMaji;
      input.allDay = field("allDay").checked;
      error.textContent = "";
      form.querySelectorAll("[aria-invalid]").forEach((item) => item.removeAttribute("aria-invalid"));
      try {
        if (editing) { E.update(editing, input); JJ.toast("일정을 수정했어요."); }
        else { E.add(input); JJ.toast("일정을 추가했어요."); }
        dirty = false;
        editor.close();
        JJ.router.go("/schedule?view=" + view + "&at=" + input.date + "&day=" + input.date);
      } catch (err) {
        error.textContent = err.message;
        if (err.field) {
          field(err.field).setAttribute("aria-invalid", "true");
          field(err.field).focus();
        }
      } finally {
        saving = false;
      }
    });

    return () => {
      stopDeck();
      document.removeEventListener("click", onMenu, true);
      if (footer) footer.hidden = footerWas;
      root.removeEventListener("click", onClick);
      document.removeEventListener("jj:events-sync", onSync);
      document.removeEventListener("jj:events", onChange);
    };
  },
};

