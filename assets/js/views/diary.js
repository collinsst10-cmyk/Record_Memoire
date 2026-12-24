/**
 * 일기장 — 전체개요 · 달력 · 모아보기 + 하루 페이지 (2026-12-05, PC 기준)
 * ---------------------------------------------------------
 * 있었던 일을 하루 단위로 남기는 교환일기. 같은 날 준호 · 조안이 각자 한 편씩 쓰고, 하루 페이지에 나란히 보임
 * 데이터는 JJ.diary (diary.js). 통계는 저장하지 않고 계산
 * 주소: #/diary · #/diary/calendar(/2026-12) · #/diary/list · #/diary/day/2026-12-05
 * 팝업 껍데기는 조안코안 · 가족일기와 같은 JJ.knitUI.dialogKit, 사진 칸 · 사진 확대는 가족일기의 JJ.famKit
 * 사진: JJ.cloud.uploadPhoto (드라이브) — 저장을 눌렀을 때만 올림
 */
(function () {
  const D = () => JJ.diary;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const TABS = [["overview", "전체개요"], ["calendar", "달력"], ["list", "모아보기"]];
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const MAX_TAGS = 10, RECENT = 6, PAGE = 20;
  const WEEK = ["일", "월", "화", "수", "목", "금", "토"]; // 일요일 시작 — 사이트 달력 공통
  // 쓰기 막막할 때 보이는 오늘의 물음 (날짜마다 하나, 본문 칸의 안내 글로만 — 저장하지 않음)
  const ASK = ["오늘 가장 오래 기억하고 싶은 순간은?", "오늘 서로에게 고마웠던 일은?", "오늘 처음 해 본 일이 있나요?", "오늘 가장 많이 웃은 때는?",
    "오늘 먹은 것 중 가장 맛있었던 건?", "요즘 자주 생각나는 사람은?", "오늘 하루를 한 문장으로 적는다면?", "오늘 아쉬웠던 일과 내일 바라는 일은?",
    "오늘 들은 말 중에 남겨 두고 싶은 말은?", "오늘 걸었던 길은 어땠나요?", "오늘의 작은 행복은?", "오늘 함께 이야기한 주제는?",
    "1년 뒤의 우리에게 전하고 싶은 말은?", "오늘 본 풍경 중 가장 예뻤던 건?"];

  const href = (k) => (k === "overview" ? "#/diary" : `#/diary/${k}`);
  const dayHref = (date) => `#/diary/day/${date}`;
  const monthHref = (ym) => `#/diary/calendar/${ym}`;
  const todayISO = () => JJ.date.toISO(JJ.date.today());
  const ymOf = (iso) => String(iso).slice(0, 7);
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !isNaN(JJ.date.parse(v));
  const isYm = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(v || ""));
  const longDay = (iso) => `${JJ.date.long(iso)} ${JJ.date.weekday(iso)}`;
  const ymText = (ym) => `${ym.slice(0, 4)}년 ${Number(ym.slice(5))}월`;
  const askOf = (iso) => ASK[Math.abs(Math.floor(JJ.date.parse(iso) / 86400000)) % ASK.length];
  const flat = (v) => String(v || "").toLowerCase().replace(/\s+/g, "");
  const moodName = (k) => (D().MOODS.find(([m]) => m === k) || [])[1] || "";
  const weatherName = (k) => (D().WEATHERS.find(([w]) => w === k) || [])[1] || "";

  let tab = "overview", part = "";
  const filter = { who: "", mood: "", tag: "", q: "" };
  let shown = PAGE;

  /* ---------- 조각 ---------- */
  const WICON = {
    sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
    cloud: '<path d="M7.5 18h9a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.3 10 4 4 0 0 0 7.5 18Z"/>',
    rain: '<path d="M7.5 14h9a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.3 6 4 4 0 0 0 7.5 14ZM9 17l-1 2.5M13 17l-1 2.5M17 17l-1 2.5"/>',
    snow: '<path d="M7.5 13h9a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.3 5 4 4 0 0 0 7.5 13ZM9 17h.01M12 19h.01M15 17h.01M12 16h.01"/>',
    wind: '<path d="M3.5 9h11a2.5 2.5 0 1 0-2.5-2.5M3.5 13h15a2.5 2.5 0 1 1-2.5 2.5M3.5 17h7"/>',
  };
  const wIcon = (k) => (WICON[k] ? `<svg class="dy-wi" viewBox="0 0 24 24" aria-hidden="true">${WICON[k]}</svg>` : "");
  const mood = (k) => (k && moodName(k) ? `<span class="dy-mood"><i class="dy-dot dy-dot--${esc(k)}" aria-hidden="true"></i>${esc(moodName(k))}</span>` : "");
  const weather = (k) => (k && weatherName(k) ? `<span class="dy-weather">${wIcon(k)}${esc(weatherName(k))}</span>` : "");
  const who = (n) => `<span class="dy-who dy-who--p${n}">${esc(D().name(n))}</span>`;
  const signs = (e) => [mood(e.mood), weather(e.weather)].filter(Boolean).join("");
  const firstLine = (e) => e.title || String(e.body || "").split("\n")[0];
  function img(p, alt, full) {
    if (!p) return "";
    return p.src ? `<img src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy">`
      : `<img class="photo__drive" data-drive-id="${esc(full ? p.id : p.thumb || p.id)}" alt="${esc(alt)}" loading="lazy">`;
  }
  const cover = (e) => (e.photos || []).find((p) => p.id === e.cover) || (e.photos || [])[0] || null;
  const ratio = (p) => (p.w > 0 && p.h > 0 ? Math.min(2.4, Math.max(0.5, p.w / p.h)) : 1.5);
  const empty = (text, btn) => `<div class="fam-empty">${text.startsWith("찾는") ? "" : JJ.ui.scene("diary")}<p>${text}</p>${btn || ""}</div>`;
  const writeBtn = (date, n, text, cls) => `<button class="fam-btn${cls ? " " + cls : ""}" type="button" data-write="${n}" data-date="${esc(date)}">${text}</button>`;
  const writeToday = () => { const m = D().me(), t = todayISO(); return writeBtn(t, m < 0 ? 0 : m, "+ 오늘 일기 쓰기", "fam-btn--navy"); };

  // 한 사람의 일기 요약 (개요 · 모아보기)
  function brief(e, lines) {
    const p = cover(e);
    return `<a class="dy-brief" href="${dayHref(e.date)}" data-flip="${esc(e.id)}">
      <span class="dy-brief__top">${who(e.who)}${signs(e)}</span>
      ${e.title ? `<strong class="dy-brief__title">${esc(e.title)}</strong>` : ""}
      <span class="dy-brief__body" style="--lines:${lines || 3}">${esc(e.body)}</span>
      ${p ? `<span class="dy-brief__pic">${img(p, "")}${(e.photos || []).length > 1 ? `<em>${e.photos.length}</em>` : ""}</span>` : ""}
    </a>`;
  }

  // 최근 네 주: 하루에 점 두 개(준호 · 조안) + 그동안의 기분 — 저장하지 않고 계산만
  function lately(t) {
    const from = JJ.date.addDays(t, -21 - JJ.date.parse(t).getDay());
    const cells = Array.from({ length: 28 }, (_, i) => JJ.date.addDays(from, i)).map((d) => {
      if (d > t) return `<li class="dy-late__day is-future" aria-hidden="true"></li>`;
      const xs = D().onDay(d), no = Number(d.slice(8));
      const inner = `<span>${no === 1 || d === from ? `${Number(d.slice(5, 7))}/${no}` : no}</span><span class="dy-late__dots">${xs.map((e) => `<i class="dy-dot dy-dot--p${e.who}" aria-hidden="true"></i>`).join("")}</span>`;
      return `<li class="dy-late__day${d === t ? " is-today" : ""}${xs.length ? " has-diary" : ""}"><a href="${dayHref(d)}" aria-label="${esc(JJ.date.monthDay(d, true))}${xs.length ? ` 일기 ${xs.length}편` : ""}">${inner}</a></li>`;
    }).join("");
    const span = D().entries().filter((e) => e.date >= from && e.date <= t);
    const moods = D().MOODS.map(([k, name]) => [k, name, span.filter((e) => e.mood === k).length]).filter((x) => x[2]);
    return `<div class="dy-late"><h3>최근 4주</h3>
      <ol class="dy-late__week" aria-hidden="true">${WEEK.map((w) => `<li>${w}</li>`).join("")}</ol><ol class="dy-late__grid" role="list">${cells}</ol>
      ${moods.length ? `<p class="dy-sum__moods">${moods.map(([k, name, n]) => `<span class="dy-mood"><i class="dy-dot dy-dot--${k}" aria-hidden="true"></i>${esc(name)} ${n}</span>`).join("")}</p>` : ""}</div>`;
  }

  /* ---------- 전체개요 ---------- */
  function overview() {
    const t = todayISO(), all = D().entries(), ds = D().days();
    const head = `<header class="fam-head"><h1>우리의 일기</h1>${writeToday()}</header>`;
    const page = (n) => {
      const e = D().of(t, n);
      return e ? `<div class="dy-today__page">${brief(e, 6)}</div>`
        : `<div class="dy-today__page dy-today__page--blank"><span class="dy-brief__top">${who(n)}</span><p>${esc(askOf(t))}</p>${writeBtn(t, n, `${esc(D().name(n))}의 하루 쓰기`)}</div>`;
    };
    const month = ds.filter((d) => ymOf(d) === ymOf(t)).length, run = D().streak(t);
    const stats = all.length ? `<ul class="dy-stats" role="list">
        <li><small>이번 달 기록한 날</small><strong>${month}<em>일</em></strong></li>
        <li><small>이어서 기록한 날</small><strong>${run}<em>일</em></strong></li>
        ${[0, 1].map((n) => `<li><small>${esc(D().name(n))}의 일기</small><strong>${all.filter((e) => e.who === n).length}<em>편</em></strong></li>`).join("")}
      </ul>` : "";
    // 지난 해 오늘 (같은 월 · 일)
    const md = t.slice(5), past = all.filter((e) => e.date.slice(5) === md && e.date < t);
    const ago = past.length ? `<section class="fam-sec"><div class="fam-sec__head"><h2>지난 오늘</h2></div><div class="dy-past">${[...new Set(past.map((e) => e.date))].map((d) => `
        <div class="dy-past__day"><a class="dy-past__when" href="${dayHref(d)}">${Number(t.slice(0, 4)) - Number(d.slice(0, 4))}년 전 오늘<small>${esc(JJ.date.long(d))}</small></a>
        <div class="dy-pair">${D().onDay(d).map((e) => brief(e, 3)).join("")}</div></div>`).join("")}</div></section>` : "";
    const recent = ds.filter((d) => d !== t).slice(0, RECENT);
    const rec = recent.length ? `<section class="fam-sec"><div class="fam-sec__head"><h2>최근 일기</h2><a href="${href("list")}">모아보기</a></div>${recent.map((d) => dayRow(d)).join("")}</section>` : "";
    // 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): ① 오늘의 일기 ② 기록 현황 · 지난 오늘 ③ 최근 일기
    return `<div class="pg-sec dy-pg dy-pg--today" data-pg-sec="오늘의 일기">${head}
      <section class="dy-today" aria-label="오늘의 일기">
        <p class="dy-today__date"><strong>${esc(JJ.date.monthDay(t, true))}</strong><span>오늘</span></p>
        <div class="dy-pair">${page(0)}${page(1)}</div>
      </section>
      ${all.length ? "" : `<p class="dy-hint">있었던 일을 하루 한 편씩 적어 보세요. 같은 날 두 사람이 쓴 일기는 하루 페이지에 나란히 보여요.</p>`}</div>
      ${stats || ago ? `<div class="pg-sec dy-pg dy-pg--stats" data-pg-sec="기록 현황">${stats ? `<section class="fam-sec dy-stats-sec"><div class="fam-sec__head"><h2>우리의 기록</h2></div>${stats}${lately(t)}</section>` : ""}${ago}</div>` : ""}
      ${rec ? `<div class="pg-sec dy-pg" data-pg-sec="최근 일기">${rec}</div>` : ""}`;
  }

  // 하루 한 줄 (최근 일기 · 모아보기)
  function dayRow(d, xs) {
    const list = xs || D().onDay(d), dt = JJ.date.parse(d);
    return `<article class="dy-row" data-flip="d${esc(d)}">
      <a class="dy-row__date" href="${dayHref(d)}"><strong>${dt.getDate()}</strong><span>${esc(JJ.date.weekday(d))}</span><small>${dt.getFullYear()}. ${dt.getMonth() + 1}.</small></a>
      <div class="dy-pair">${list.map((e) => brief(e, 3)).join("")}</div>
    </article>`;
  }

  /* ---------- 달력 ---------- */
  function calendar() {
    const t = todayISO(), ym = isYm(part) ? part : ymOf(t);
    const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5)) - 1;
    const first = new Date(y, m, 1), last = new Date(y, m + 1, 0).getDate();
    const lead = first.getDay(); // 일요일 시작
    const shift = (k) => JJ.date.toISO(new Date(y, m + k, 1)).slice(0, 7);
    const inMonth = D().entries().filter((e) => ymOf(e.date) === ym);
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(`<li class="dy-cal__cell is-out" aria-hidden="true"></li>`);
    for (let d = 1; d <= last; d++) {
      const iso = `${ym}-${String(d).padStart(2, "0")}`, xs = inMonth.filter((e) => e.date === iso), future = iso > t;
      const label = `${m + 1}월 ${d}일${xs.length ? ` 일기 ${xs.length}편` : ""}`;
      const inner = `<span class="dy-cal__no">${d}</span>${xs.map((e) => `<span class="dy-cal__line"><i class="dy-dot dy-dot--p${e.who}" aria-hidden="true"></i><span>${esc(firstLine(e))}</span></span>`).join("")}`;
      const cls = `dy-cal__cell${iso === t ? " is-today" : ""}${xs.length ? " has-diary" : ""}${future ? " is-future" : ""}`;
      cells.push(`<li class="${cls}" data-flip="c${iso}">${future ? `<span class="dy-cal__in">${inner}</span>` : `<a class="dy-cal__in" href="${dayHref(iso)}" aria-label="${esc(label)}">${inner}</a>`}</li>`);
    }
    const counts = [0, 1].map((n) => inMonth.filter((e) => e.who === n).length);
    const moods = D().MOODS.map(([k, name]) => [k, name, inMonth.filter((e) => e.mood === k).length]).filter((x) => x[2]);
    const days = new Set(inMonth.map((e) => e.date)).size;
    return `<h1 class="fam-sr">달력</h1>
      <div class="dy-cal__bar">
        <div class="dy-cal__nav"><a class="dy-arrow" href="${monthHref(shift(-1))}" aria-label="이전 달">‹</a><h2>${ymText(ym)}</h2><a class="dy-arrow" href="${monthHref(shift(1))}" aria-label="다음 달">›</a>
          ${ym !== ymOf(t) ? `<a class="fam-btn" href="${monthHref(ymOf(t))}">이번 달</a>` : ""}</div>
        ${writeToday()}
      </div>
      <div class="dy-cal">
        <ol class="dy-cal__week" aria-hidden="true">${WEEK.map((w) => `<li>${w}</li>`).join("")}</ol>
        <ol class="dy-cal__grid" role="list">${cells.join("")}</ol>
      </div>
      <div class="dy-sum">
        <p><strong>${days}</strong>일 기록 <span>·</span> ${who(0)} ${counts[0]}편 <span>·</span> ${who(1)} ${counts[1]}편</p>
        ${moods.length ? `<p class="dy-sum__moods">${moods.map(([k, name, n]) => `<span class="dy-mood"><i class="dy-dot dy-dot--${k}" aria-hidden="true"></i>${esc(name)} ${n}</span>`).join("")}</p>` : ""}
      </div>`;
  }

  /* ---------- 모아보기 ---------- */
  function checkFilter() {
    if (filter.tag && !D().tags().includes(filter.tag)) filter.tag = "";
  }
  function found() {
    const q = flat(filter.q);
    return D().entries().filter((e) => (filter.who === "" || String(e.who) === filter.who) && (!filter.mood || e.mood === filter.mood)
      && (!filter.tag || (e.tags || []).includes(filter.tag))
      && (!q || [e.title, e.body, ...(e.tags || [])].some((v) => flat(v).includes(q))));
  }
  const dd = (key, name, text, set) => `<button class="fam-dd${set ? " is-set" : ""}" type="button" data-dd="${key}" aria-haspopup="listbox" aria-expanded="false" aria-label="${name}"><span>${esc(text)}</span></button>`;
  const filters = () => `${dd("who", "쓴 사람", filter.who === "" ? "두 사람 모두" : D().name(Number(filter.who)), filter.who !== "")}${dd("mood", "기분", filter.mood ? moodName(filter.mood) : "모든 기분", filter.mood)}${D().tags().length ? dd("tag", "태그", filter.tag ? `#${filter.tag}` : "모든 태그", filter.tag) : ""}`;
  function listBody() {
    if (!D().entries().length) return empty("아직 남긴 일기가 없어요.", writeToday());
    const xs = found(), ds = [...new Set(xs.map((e) => e.date))];
    if (!ds.length) return empty("찾는 일기가 없어요.", `<button class="fam-link" type="button" data-reset>조건 지우기</button>`);
    const shownDays = ds.slice(0, shown), months = [...new Set(shownDays.map(ymOf))];
    return months.map((ym) => `<section class="dy-month" data-flip="m${ym}"><h2>${ymText(ym)}</h2>${shownDays.filter((d) => ymOf(d) === ym).map((d) => dayRow(d, xs.filter((e) => e.date === d))).join("")}</section>`).join("")
      + (ds.length > shown ? `<div class="fam-more"><button class="fam-btn" type="button" data-more>더 보기</button></div>` : "");
  }
  function list() {
    return `<h1 class="fam-sr">모아보기</h1>
      <div class="fam-bar">
        <div class="fam-bar__side" data-filters>${filters()}</div>
        <div class="fam-bar__side">
          <input class="fam-search" type="search" data-q value="${esc(filter.q)}" placeholder="일기 검색" aria-label="일기 검색" maxlength="60" autocomplete="off">
          ${writeToday()}
        </div>
      </div>
      <div data-list>${listBody()}</div>`;
  }

  /* ---------- 하루 페이지 ---------- */
  function day() {
    const d = part, t = todayISO(), xs = D().onDay(d), ds = D().days();
    const older = ds.find((x) => x < d), newer = [...ds].reverse().find((x) => x > d);
    const near = (x, text, cls) => (x ? `<a class="${cls}" href="${dayHref(x)}"><small>${text}</small><span>${esc(longDay(x))}</span></a>` : "<span></span>");
    const page = (n) => {
      const e = xs.find((x) => x.who === n);
      if (!e) {
        return `<section class="dy-page dy-page--blank" data-flip="p${n}">
          <header class="dy-page__head">${who(n)}</header>
          <p>${d > t ? "아직 오지 않은 날이에요." : `${esc(D().name(n))}의 일기가 아직 없어요.`}</p>
          ${d > t ? "" : writeBtn(d, n, `${esc(D().name(n))}의 일기 쓰기`)}
        </section>`;
      }
      const ps = e.photos || [], c = cover(e), order = c ? [c, ...ps.filter((p) => p !== c)] : ps;
      return `<section class="dy-page" data-flip="${esc(e.id)}">
        <header class="dy-page__head">${who(n)}<span class="dy-page__signs">${signs(e)}</span></header>
        ${e.title ? `<h2 class="dy-page__title">${esc(e.title)}</h2>` : ""}
        <p class="dy-page__body">${esc(e.body)}</p>
        ${order.length ? `<ul class="dy-pics" role="list">${order.map((p) => `<li style="--r:${ratio(p).toFixed(3)}"><button type="button" data-photo="${esc(e.id)}" data-at="${ps.indexOf(p)}" aria-label="사진 크게 보기">${img(p, "")}</button></li>`).join("")}</ul>` : ""}
        ${(e.tags || []).length ? `<p class="dy-tags">${e.tags.map((x) => `<span>#${esc(x)}</span>`).join("")}</p>` : ""}
        <div class="dy-page__acts"><button class="fam-link" type="button" data-edit="${esc(e.id)}">수정</button><button class="fam-link" type="button" data-del="${esc(e.id)}">삭제</button></div>
      </section>`;
    };
    return `<article class="dy-day">
      <header class="dy-day__head">
        <a class="fam-link dy-day__back" href="${monthHref(ymOf(d))}">${esc(ymText(ymOf(d)))} 달력</a>
        <h1>${esc(longDay(d))}</h1>
        ${d === t ? `<p class="dy-day__sub">오늘</p>` : ""}
      </header>
      <div class="dy-pair dy-pair--day">${page(0)}${page(1)}</div>
      <nav class="fam-near" aria-label="다른 날의 일기">${near(older, "이전 일기", "fam-near__l")}${near(newer, "다음 일기", "fam-near__r")}</nav>
    </article>`;
  }

  const tabsHtml = (on) => `<nav class="fam-tabs" aria-label="우리의 일기 메뉴" data-pg-tabs>${TABS.map(([k, l]) => `<a class="fam-tab${k === on ? " is-active" : ""}" href="${href(k)}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`).join("")}${JJ.menuTabs.extra("diary")}<i class="fam-tabs__line" aria-hidden="true"></i></nav>
    <p class="fam-sync" data-sync role="status">${SYNC[D().syncState()] || ""}</p>`;
  // 달력 · 모아보기 · 하루 페이지는 영역 하나 (넘치는 목록은 휴대폰에서 영역 안에서만 스크롤 — page-deck.css)
  const one = (name, inner) => `<div class="pg-sec dy-pg" data-pg-sec="${name}">${inner}</div>`;
  const bodyHtml = () => (tab === "calendar" ? one("달력", calendar()) : tab === "list" ? one("모아보기", list()) : tab === "day" ? one("하루", day()) : overview());

  /* ---------- 일기 쓰기 · 수정 ---------- */
  function editor(openDlg) {
    return function write(date, n, e) {
      const isNew = !e, x = e || { date, who: n }, today = todayISO();
      let saving = false, saved = false, whoNow = x.who, moodNow = x.mood || "", wNow = x.weather || "";
      const tags = [...(x.tags || [])];
      const chips = (name, xs, on) => xs.map(([k, l]) => `<button class="sm-type" type="button" data-${name}="${esc(k)}" aria-pressed="${on === k}">${name === "mood" ? `<i class="dy-dot dy-dot--${esc(k)}" aria-hidden="true"></i>` : wIcon(k)}<span>${esc(l)}</span></button>`).join("");
      const tagChips = () => tags.map((t) => `<button class="sm-type" type="button" data-tag="${esc(t)}" aria-label="${esc(t)} 태그 빼기">#${esc(t)} ×</button>`).join("");
      const whoChips = () => [0, 1].map((k) => `<button class="sm-type" type="button" data-who="${k}" aria-pressed="${whoNow === k}">${esc(D().name(k))}</button>`).join("");
      const snapshot = () => JSON.stringify([f.date.value, whoNow, f.title.value, f.body.value, moodNow, wNow, tags, f.tag.value]);
      const d = openDlg(`<form class="sm-box" novalidate>${JJ.knitUI.head(isNew ? "일기 쓰기" : "일기 수정")}
        <div class="sm-body fam-form dy-form">
          <div class="dy-form__main">
            <div class="sm-f dy-f--title"><label class="sm-lab" for="dy-title">제목</label><input class="sm-in dy-title" id="dy-title" name="title" value="${esc(x.title)}" maxlength="80" placeholder="제목 (비워 두어도 돼요)" autocomplete="off"></div>
            <div class="sm-f dy-f--body"><label class="sm-lab" for="dy-body">오늘 있었던 일 <em class="fam-req">필수</em></label><textarea class="sm-in fam-text dy-text" id="dy-body" name="body" maxlength="10000" placeholder="${esc(askOf(x.date))}">${esc(x.body)}</textarea></div>
            <div class="sm-f dy-f--pics"><span class="sm-lab">사진 <small class="dy-lab-note">저장할 때 드라이브에 올라가요</small></span><div class="fam-ups dy-ups" data-pics></div></div>
          </div>
          <div class="dy-form__side">
            <div class="dy-meta">
              <div class="sm-f dy-f--date"><label class="sm-lab" for="dy-date">날짜</label><input class="sm-in" id="dy-date" name="date" type="date" max="${today}" value="${esc(x.date)}"></div>
              <div class="sm-f dy-f--who"><span class="sm-lab">쓴 사람</span><div class="sm-types dy-seg" role="group" aria-label="쓴 사람" data-whochips>${whoChips()}</div></div>
            </div>
            <div class="sm-f dy-f--mood"><span class="sm-lab">기분</span><div class="sm-types dy-five" role="group" aria-label="기분">${chips("mood", D().MOODS, moodNow)}</div></div>
            <div class="sm-f dy-f--weather"><span class="sm-lab">날씨</span><div class="sm-types dy-five" role="group" aria-label="날씨">${chips("weather", D().WEATHERS, wNow)}</div></div>
            <div class="sm-f dy-f--tags"><label class="sm-lab" for="dy-tag">태그</label><div class="sm-types" data-tagchips role="group" aria-label="태그">${tagChips()}</div>
              <div class="fam-add"><input class="sm-in" id="dy-tag" name="tag" maxlength="40" placeholder="예: 데이트, 산책" autocomplete="off"><button class="sm-btn" type="button" data-tag-add>추가</button></div></div>
          </div>
        </div>
        <div class="sm-foot"><p class="sm-err" role="alert" data-err></p>
          <div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">저장</button></div>
          <div class="sm-acts" data-ask="leave" hidden><button class="sm-btn" type="button" data-keep>계속 작성</button><button class="sm-btn sm-btn--leave" type="button" data-leave>저장하지 않고 닫기</button></div></div></form>`, {
        cls: "fam-dlg dy-dlg kn-dlg--wide",
        dirty: () => snapshot() !== first || pics.changed(),
        saving: () => saving,
        onClose: () => { pics.free(); if (!saved && !saving) pics.cancel(); },
      });
      const form = d.dlg.querySelector("form"), err = form.querySelector("[data-err]"), f = form.elements;
      const pics = JJ.famKit.photoPicker(form.querySelector("[data-pics]"), x, () => { err.textContent = ""; });
      const first = snapshot();
      f.body.focus();
      function addTag() {
        f.tag.value.split(/[,#]/).map((t) => t.trim().slice(0, 20)).filter(Boolean).forEach((t) => { if (tags.length < MAX_TAGS && !tags.includes(t)) tags.push(t); });
        f.tag.value = "";
        form.querySelector("[data-tagchips]").innerHTML = tagChips();
      }
      const press = (attr, v) => form.querySelectorAll(`[data-${attr}]`).forEach((y) => y.setAttribute("aria-pressed", String(y.dataset[attr] === v)));
      form.addEventListener("input", () => { err.textContent = ""; });
      f.date.addEventListener("change", () => { if (isDate(f.date.value)) f.body.placeholder = askOf(f.date.value); });
      f.tag.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); addTag(); } });
      form.addEventListener("click", (ev) => {
        const b = ev.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if ("tagAdd" in ds) { addTag(); f.tag.focus(); }
        else if (ds.tag) { tags.splice(tags.indexOf(ds.tag), 1); form.querySelector("[data-tagchips]").innerHTML = tagChips(); f.tag.focus(); }
        else if (ds.who) { whoNow = Number(ds.who); press("who", ds.who); }
        else if (ds.mood) { moodNow = moodNow === ds.mood ? "" : ds.mood; press("mood", moodNow); }
        else if (ds.weather) { wNow = wNow === ds.weather ? "" : ds.weather; press("weather", wNow); }
      });
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        if (saving) return;
        d.ask();
        const fail = (t, el) => { err.textContent = t; if (el) el.focus(); };
        if (!isDate(f.date.value)) return fail("날짜를 확인해 주세요.", f.date);
        if (f.date.value > todayISO()) return fail("날짜는 오늘까지 고를 수 있어요.", f.date);
        if (!f.body.value.trim()) return fail("있었던 일을 적어 주세요.", f.body);
        const id = D().idOf(f.date.value, whoNow);
        if ((!e || e.id !== id) && D().entry(id)) return fail(`${JJ.date.long(f.date.value)}에 ${D().name(whoNow)}의 일기가 이미 있어요. 그 일기를 수정해 주세요.`, f.date);
        addTag(); // 적어 두고 추가를 누르지 않은 태그까지
        saving = true;
        const btn = form.querySelector(".sm-btn--save");
        btn.disabled = true;
        try {
          const up = await pics.upload((t) => { btn.textContent = t; });
          if (e && !D().entry(e.id)) throw new Error("이미 삭제된 일기예요.");
          const item = { id, date: f.date.value, who: whoNow, title: f.title.value.trim(), body: f.body.value.trim(), mood: moodNow, weather: wNow, tags: [...tags], photos: up.photos, cover: up.cover };
          item.createdAt = (e && e.createdAt) || new Date().toISOString();
          // 날짜 · 쓴 사람을 바꾸면 id 가 바뀜 → 옛 일기를 지우고 새로 (한 묶음이라 사진은 정리되지 않음)
          const ops = e && e.id !== id ? [{ coll: "entries", id: e.id, del: true }, { coll: "entries", item }] : [{ coll: "entries", item, edit: !isNew }];
          saved = true;
          try { D().send(ops); } catch (z) { saved = false; throw z; }
          pics.used(up.photos);
          d.close(true);
          JJ.toast(isNew ? "일기를 남겼어요." : "일기를 저장했어요.");
          if (tab !== "day" || part !== item.date) JJ.router.go(`/diary/day/${item.date}`);
        } catch (z) { fail(z.message || "저장하지 못했어요."); } finally {
          saving = false; btn.disabled = false; btn.textContent = "저장";
          if (!saved && !d.dlg.isConnected) pics.cancel(); // 올리는 사이 다른 화면으로 떠남
        }
      });
    };
  }

  /* ---------- 화면 ---------- */
  JJ.views.diary = {
    title: () => (tab === "day" ? longDay(part) : tab === "overview" ? "우리의 일기" : TABS.find(([k]) => k === tab)[1]),
    get nav() { return "diary-" + (tab === "day" ? "calendar" : tab); },
    render(params) {
      tab = TABS.some(([k]) => k === params.tab) || (params.tab === "day" && isDate(params.part)) ? params.tab : "overview";
      part = params.part || "";
      if (params.tab && tab === "overview") return null; // 없는 주소
      if (tab === "calendar" && part && !isYm(part)) return null;
      shown = PAGE;
      checkFilter();
      return `<div class="container fam dy" data-dy>${tabsHtml(tab === "day" ? "calendar" : tab)}<div data-body>${bodyHtml()}</div></div>`;
    },
    mount(root) {
      const area = root.querySelector("[data-dy]"), body = area.querySelector("[data-body]");
      let alive = true, armed = 0, armedBtn = null;
      const bar = area.querySelector(".fam-tabs__line");
      const setLine = () => { const a = area.querySelector(".fam-tab.is-active"); bar.style.left = a.offsetLeft + "px"; bar.style.width = a.offsetWidth + "px"; };
      setLine();
      if (document.fonts) document.fonts.ready.then(() => alive && setLine());
      const redraw = (el, html) => { JJ.motion.swap(el, () => { el.innerHTML = html; }); JJ.cloud.hydrate(el); };
      const drawList = () => { body.querySelector("[data-filters]").innerHTML = filters(); redraw(body.querySelector("[data-list]"), listBody()); };
      const draw = () => { if (!alive) return; checkFilter(); if (tab === "list") drawList(); else redraw(body, bodyHtml()); };
      const onSync = (ev) => { area.querySelector("[data-sync]").textContent = SYNC[ev.detail.state] || ""; draw(); };
      document.addEventListener("jj:diary", draw);
      document.addEventListener("jj:diary-sync", onSync);
      window.addEventListener("resize", setLine);
      const kit = JJ.knitUI.dialogKit(root, () => alive), write = editor(kit.openDlg);
      JJ.cloud.hydrate(body);

      const item = (value, text, on, dot) => ({ value, on, html: `<span>${dot || ""}${esc(text)}</span><em></em>` });
      const pick = (k, all, xs) => ({ items: [item("", all, !filter[k]), ...xs.map(([v, t, dot]) => item(v, t, v === filter[k], dot))], onPick: (v) => { filter[k] = v; shown = PAGE; drawList(); } });
      const MENUS = {
        who: () => pick("who", "두 사람 모두", [0, 1].map((n) => [String(n), D().name(n)])),
        mood: () => pick("mood", "모든 기분", D().MOODS.map(([k, l]) => [k, l, `<i class="dy-dot dy-dot--${k} dy-menu-dot" aria-hidden="true"></i>`])),
        tag: () => pick("tag", "모든 태그", D().tags().map((t) => [t, `#${t}`])),
      };
      area.addEventListener("click", (ev) => {
        const b = ev.target.closest("button");
        if (!b) return;
        const ds = b.dataset;
        if (ds.write != null && ds.date) {
          const n = Number(ds.write), e = D().of(ds.date, n);
          write(ds.date, n, e); // 이미 쓴 날이면 그 일기를 고침
        } else if (ds.edit) { const e = D().entry(ds.edit); if (e) write(e.date, e.who, e); }
        else if (ds.del) {
          if (armedBtn !== b) { // 두 번 눌러 삭제
            clearTimeout(armed);
            if (armedBtn && armedBtn.isConnected) armedBtn.textContent = "삭제";
            armedBtn = b;
            b.textContent = "한 번 더 누르면 삭제돼요";
            armed = setTimeout(() => { armedBtn = null; if (b.isConnected) b.textContent = "삭제"; }, 4000);
            return;
          }
          clearTimeout(armed); armedBtn = null;
          D().send([{ coll: "entries", id: ds.del, del: true }]);
          JJ.toast("일기를 삭제했어요.");
        } else if (ds.photo) {
          const e = D().entry(ds.photo);
          if (e) JJ.famKit.zoom(e.photos.map((p) => ({ p, s: { title: e.title || `${D().name(e.who)}의 일기`, date: e.date, place: "", people: [D().name(e.who)] } })), Number(ds.at), false);
        } else if (ds.dd) JJ.overlay.menu(b, MENUS[ds.dd]());
        else if ("more" in ds) { shown += PAGE; drawList(); }
        else if ("reset" in ds) { Object.assign(filter, { who: "", mood: "", tag: "", q: "" }); body.querySelector("[data-q]").value = ""; drawList(); }
      });
      area.addEventListener("input", (ev) => { if (!ev.target.matches("[data-q]")) return; filter.q = ev.target.value; shown = PAGE; redraw(body.querySelector("[data-list]"), listBody()); });
      return () => {
        alive = false;
        clearTimeout(armed);
        kit.shutAll();
        JJ.overlay.closeMenu();
        window.removeEventListener("resize", setLine);
        document.removeEventListener("jj:diary", draw);
        document.removeEventListener("jj:diary-sync", onSync);
      };
    },
  };
})();
