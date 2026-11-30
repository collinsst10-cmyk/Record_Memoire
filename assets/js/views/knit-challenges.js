/**
 * 조안코안 › 뜨개 챌린지 (2026-11-30, PC 기준)
 * ---------------------------------------------------------
 *   JJ.knitChallenges.html(part) · mount(ctx)   목록(진행 중 · 달성 완료 · 전체 기록) / 상세(#knit--challenges--아이디). views/knit.js 의 탭 안에서 그림
 *   JJ.knitChallenges.overview()                전체개요의 챌린지 조각
 *   JJ.knitChallenges.links(box, workId)        작품 양식의 「관련 챌린지」 고르기
 *   JJ.knitChallenges.watch()                   저장 전에 부르고, 저장 뒤 돌려준 함수를 부르면 그사이 달성한 챌린지 목록 · celebrate 로 축하
 * 달성 현황은 JJ.knit.progress 가 기록에서 매번 계산(저장하지 않음). 순위 · 출석 · 불이익 없음
 * 작품과 함께 등록한 기록은 작품이 원본 — 챌린지 쪽에는 연결만 두어 두 번 세지 않음
 */
JJ.knitChallenges = (function () {
  const D = () => JJ.knit, P = () => JJ.knitParts, UI = () => JJ.knitUI, A = () => JJ.knitArt;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const num = (n) => JJ.num(n), dot = (d) => JJ.date.dot(d);
  const PARTS = [["active", "진행 중"], ["done", "달성 완료"], ["all", "전체 기록"]];
  const TYPES = [
    ["count", "수량 달성형", "수세미 30개 만들기"], ["period", "기간 도전형", "12월 한 달 동안 만들기"], ["habit", "꾸준한 실천형", "일주일에 한 번 뜨개질"],
    ["piece", "작품 완성형", "겨울 전에 카디건 완성"], ["collection", "컬렉션형", "무지개 7가지 색 모으기"], ["total", "누적 기록형", "지금까지 만든 것 모두"],
  ];
  const UNITS = [["day", "매일", "일"], ["week", "매주", "주"], ["month", "매달", "달"]];
  const PAGE = 50, PHOTOS = 24;
  const typeName = (t) => (TYPES.find(([k]) => k === t) || ["", ""])[1];
  const unitRow = (u) => UNITS.find(([k]) => k === u) || UNITS[1];
  const unit = (c) => (c.type === "habit" ? unitRow(c.unit)[2] : c.type === "collection" ? "가지" : c.type === "piece" ? "점" : "개");
  const href = (id) => `#/knit/challenges/${id}`;
  const go = (path) => JJ.router.go(path);

  let part = "active", page = null;
  const seen = new Map(); // 챌린지 → 마지막으로 보여 준 달성 수 (새로 채워진 그림만 움직임)

  /* ---------- 글 ---------- */
  function term(c) {
    const a = D().isDay(c.start) ? dot(c.start) : "", b = D().isDay(c.end) ? dot(c.end) : "";
    if (c.type === "piece") return b ? `${b}까지` : "기간 제한 없음";
    return a && b ? `${a} ~ ${b}` : b ? `${b}까지` : a ? `${a}부터` : "기간 제한 없음";
  }
  function stateText(c, p) {
    if (p.done) return `${dot(p.doneAt)} 달성`;
    if (p.ended) return "기간이 끝났어요";
    const n = D().isDay(c.end) ? D().dayNo(c.end) - D().dayNo(D().today()) : null;
    return n == null ? "" : n === 0 ? "오늘까지" : `${num(n)}일 남음`;
  }
  const addText = (c) => (c.type === "habit" ? "실천 기록 추가" : "완성 기록 추가");
  function goalText(c) {
    if (c.type === "habit") return `${unitRow(c.unit)[1]} ${Math.max(1, c.per || 1)}번 이상`;
    if (c.type === "piece") { const w = c.workId && D().work(c.workId); return w ? w.name : "연결한 작품 없음"; }
    return "";
  }
  // 현재 / 목표
  const numbers = (c, p) => (c.type === "piece" ? `<b>${p.done ? "완성" : "제작 중"}</b>` : `<b>${num(p.value)}</b>${p.goal ? `<span>/ ${num(p.goal)}${unit(c)}</span>` : `<span>${unit(c)}</span>`}`);
  // 진행률 막대: 앞서 보여 준 값에서 지금 값으로 미끄러짐
  function bar(c, p) {
    if (p.rate == null || c.type === "piece") return "";
    const was = seen.has(c.id) && p.goal ? Math.min(100, (seen.get(c.id) / p.goal) * 100) : p.rate;
    return `<div class="kc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.rate}" aria-label="달성률"><i style="width:${was}%" data-to="${Math.min(100, (p.value / p.goal) * 100)}"></i></div>`;
  }
  function settle(root) { // 막대 · 새로 채워진 그림
    requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll(".kc-bar i[data-to]").forEach((i) => { i.style.width = `${i.dataset.to}%`; })));
    root.querySelectorAll("[data-seen]").forEach((x) => seen.set(x.dataset.seen, Number(x.dataset.n)));
  }
  const thumb = (r) => { const p = (r.photos || []).find((x) => x.id === r.cover) || (r.photos || [])[0]; return p ? UI().img(p, "") : ""; };
  const recText = (c, r) => (c.type === "habit" ? "실천" : c.type === "collection" ? ((c.items || []).find((x) => x.id === r.itemId) || { name: "항목 없음" }).name : `${num(r.qty)}개`);

  /* ---------- 목록 ---------- */
  function card(c) {
    const p = D().progress(c), last = p.records[p.records.length - 1], w = c.type === "piece" && c.workId && D().work(c.workId);
    const sub = [term(c), stateText(c, p)].filter(Boolean).join(" · ");
    return `<li class="kc-card" data-flip="${esc(c.id)}" data-seen="${esc(c.id)}" data-n="${p.value}">
      <a class="kc-card__art" href="${href(c.id)}" tabindex="-1" aria-hidden="true">${A().img(c.art)}</a>
      <div class="kc-card__main">
        <h2><a href="${href(c.id)}">${esc(c.name)}</a></h2>
        <p class="kc-card__term">${esc(sub)}</p>
        <div class="kc-card__num"><p>${numbers(c, p)}</p>${p.rate != null && c.type !== "piece" ? `<em>${p.rate}%</em>` : ""}</div>
        ${bar(c, p)}
        <p class="kc-card__last">${c.type === "piece" ? esc(goalText(c)) : last ? `최근 기록 ${dot(last.date)} · ${esc(recText(c, last))}` : esc(goalText(c)) || "아직 기록이 없어요."}</p>
        <div class="kc-card__acts"><a class="kn-btn" href="${href(c.id)}">상세 기록</a>${c.type === "piece" ? (w && D().isWip(w) ? `<button class="kn-btn kn-btn--navy" type="button" data-cfin="${esc(w.id)}">완성 등록</button>` : "") : `<button class="kn-btn kn-btn--navy" type="button" data-cadd="${esc(c.id)}">${addText(c)}</button>`}</div>
      </div></li>`;
  }
  // 기념 카드 (달성 완료 모음 · 달성 축하에서 같이 씀)
  function medal(c, p) {
    const first = p.counted[0], from = D().isDay(c.start) ? c.start : first ? first.date : p.doneAt;
    const w = c.type === "piece" && c.workId && D().work(c.workId);
    const a = w && w.start && w.start < from ? w.start : from;
    const line = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
    return `<div class="kc-medal__art">${A().img(c.art, { i: 0 })}${A().img(c.art, { i: 1 })}${A().img(c.art, { i: 2 })}</div>
      <p class="kc-medal__kick">${esc(typeName(c.type))}</p>
      <h3>${esc(c.name)}</h3>
      <dl>${line(c.type === "habit" ? "실천" : "완성", c.type === "habit" ? `${num(p.value)}${unit(c)}` : c.type === "collection" ? `${num(p.value)}가지` : `${num(p.value)}${unit(c)}`)}${line("도전 기간", `<span class="kn-nb">${dot(a)} ~</span> <span class="kn-nb">${dot(p.doneAt)}</span>`)}${line("달성일", dot(p.doneAt))}${line("달성률", p.rate == null ? "기간 완주" : `${p.rate}%`)}</dl>`;
  }
  const sorted = (kind) => {
    const xs = D().challenges().map((c) => [c, D().progress(c)]);
    if (kind === "done") return xs.filter(([, p]) => p.done).sort((a, b) => (a[1].doneAt < b[1].doneAt ? 1 : -1));
    // 기간이 끝나 더 달성할 수 없는 기간 도전형 · 실천형은 전체 기록에서
    if (kind === "active") return xs.filter(([c, p]) => !p.done && !(p.ended && (c.type === "period" || c.type === "habit")));
    return xs;
  };
  function allRecords() {
    const seenWork = new Set(), rows = [];
    D().challenges().forEach((c) => D().recordsOf(c.id).forEach((r) => {
      const key = r.workId || r.id;
      const had = seenWork.has(key) && rows.find((x) => x.key === key);
      if (had) had.cs.push(c); else { seenWork.add(key); rows.push({ key, r, c, cs: [c] }); }
    }));
    return rows.sort((a, b) => (a.r.date !== b.r.date ? (a.r.date < b.r.date ? 1 : -1) : (a.r.createdAt || "") < (b.r.createdAt || "") ? 1 : -1));
  }
  function list() {
    const xs = sorted(part);
    if (part === "done") return xs.length ? `<ul class="kc-medals" role="list">${xs.map(([c, p]) => `<li data-flip="${esc(c.id)}"><a class="kc-medal" href="${href(c.id)}">${medal(c, p)}</a></li>`).join("")}</ul>` : '<p class="kn-empty">아직 달성한 챌린지가 없어요.</p>';
    const cards = xs.length ? `<ul class="kc-cards" role="list">${xs.map(([c]) => card(c)).join("")}</ul>` : `<p class="kn-empty">${part === "active" && D().challenges().length ? "진행 중인 챌린지가 없어요." : "아직 만든 챌린지가 없어요."}</p>`;
    if (part !== "all") return cards;
    const rows = allRecords().slice(0, 60);
    return `${cards}${rows.length ? `<section class="kc-log"><h2 class="kn-h2">최근 기록</h2><ul class="kc-recs" role="list">${rows.map(({ r, c, cs }) => `<li data-flip="${esc(r.id)}"><span class="kc-recs__day">${dot(r.date)}</span><b>${esc(recText(c, r))}</b><span class="kc-recs__note">${cs.map((y) => `<a class="kn-link" href="${href(y.id)}">${esc(y.name)}</a>`).join(" ")}${r.note ? ` <span>${esc(r.note)}</span>` : ""}</span></li>`).join("")}</ul></section>` : ""}`;
  }
  const index = () => `<h1 class="kn-sr">뜨개 챌린지</h1>
    <div class="kn-bar"><nav class="kn-seg kc-seg" aria-label="뜨개 챌린지">${PARTS.map(([k, l]) => `<a href="#/knit/challenges${k === "active" ? "" : `/${k}`}"${k === part ? ' class="is-active" aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
      <button class="kn-btn kn-btn--navy" type="button" data-cnew>챌린지 만들기</button></div>
    <div data-clist>${list()}</div>`;

  /* ---------- 달성 현황 그림 ---------- */
  function shelf(c, p) {
    const was = seen.has(c.id) ? seen.get(c.id) : p.value;
    if (c.type === "piece") {
      const w = c.workId && D().work(c.workId);
      return `<div class="kc-one${p.done ? " is-done" : ""}"><span class="kc-tok${p.done ? " is-on" : ""}${p.done && was < 1 ? " is-new" : ""}">${A().img(c.art, { i: 0 })}</span>
        <div>${w ? `<h3>${esc(w.name)}</h3><p>${D().isWip(w) ? `${dot(w.start)} 시작${D().elapsed(w) == null ? "" : ` · 제작 ${num(D().elapsed(w) + 1)}일째`}` : `${dot(w.date)} 완성`}</p><button class="kn-btn" type="button" data-cwork="${esc(w.id)}">작품 보기</button>` : "<p>연결한 작품이 없어요.</p>"}</div></div>`;
    }
    if (c.type === "collection") {
      let k = 0;
      return `<ul class="kc-shelf kc-shelf--named" role="list">${(c.items || []).map((x, i) => { const on = p.filled.has(x.id), fresh = on && k >= was; if (on) k++; return `<li><span class="kc-tok${on ? " is-on" : ""}${fresh ? " is-new" : ""}">${A().img(c.art, { i, color: A().colorOf(x.name, i) })}</span><small>${esc(x.name)}</small></li>`; }).join("")}</ul>`;
    }
    const cells = Math.max(p.goal || 0, p.value), pages = Math.max(1, Math.ceil(cells / PAGE));
    if (!cells) return '<p class="kn-empty">첫 기록을 추가하면 여기에 하나씩 쌓여요.</p>';
    const at = page == null ? Math.max(0, Math.min(pages - 1, Math.floor((Math.max(1, p.value) - 1) / PAGE))) : Math.min(page, pages - 1);
    const from = at * PAGE, n = Math.min(PAGE, cells - from);
    return `<ul class="kc-shelf${p.done ? " is-full" : ""}" role="img" aria-label="${num(p.value)}${unit(c)} 완성">${Array.from({ length: n }, (_, j) => { const i = from + j, on = i < p.value, fresh = on && i >= was; return `<li class="kc-tok${on ? " is-on" : ""}${fresh ? " is-new" : ""}"${fresh ? ` style="--d:${Math.min(8, i - Math.max(was, from))}"` : ""}>${A().img(c.art, { i })}</li>`; }).join("")}</ul>
      ${pages > 1 ? `<div class="kc-pager"><button class="kn-btn" type="button" data-cpage="${at - 1}"${at ? "" : " disabled"}>이전</button><span>${num(from + 1)} – ${num(from + n)} / ${num(cells)}</span><button class="kn-btn" type="button" data-cpage="${at + 1}"${at < pages - 1 ? "" : " disabled"}>다음</button></div>` : ""}`;
  }
  // 날짜별 누적 (두 날 이상일 때)
  function trend(c, p) {
    const s = p.steps;
    if (c.type === "piece" || s.length < 2) return "";
    const W = 640, H = 170, a = D().dayNo(s[0].date), b = D().dayNo(s[s.length - 1].date), max = Math.max(p.goal && p.goal <= p.value * 4 ? p.goal : 0, p.value) || 1;
    const x = (d) => 14 + ((D().dayNo(d) - a) / Math.max(1, b - a)) * (W - 40), y = (v) => H - 14 - (v / max) * (H - 40);
    const path = s.map((q, i) => (i ? `H${x(q.date).toFixed(1)}V${y(q.value).toFixed(1)}` : `M${x(q.date).toFixed(1)} ${y(q.value).toFixed(1)}`)).join("");
    const goalY = p.goal && p.goal <= max ? y(p.goal) : null;
    return `<section class="kc-sec"><h2 class="kn-h2">날짜별 누적</h2><svg class="kc-trend" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="${dot(s[0].date)}부터 ${dot(s[s.length - 1].date)}까지 누적 ${num(p.value)}${unit(c)}">
      ${goalY == null ? "" : `<line class="kc-trend__goal" x1="14" x2="${W - 26}" y1="${goalY}" y2="${goalY}"/><text x="${W - 26}" y="${goalY - 6}" text-anchor="end">목표 ${num(p.goal)}</text>`}
      <line class="kc-trend__base" x1="14" x2="${W - 26}" y1="${H - 14}" y2="${H - 14}"/>
      <path class="kc-trend__area" d="${path}V${H - 14}H14Z"/><path class="kc-trend__line" d="${path}"/>
      ${s.map((q) => `<circle cx="${x(q.date).toFixed(1)}" cy="${y(q.value).toFixed(1)}" r="4"><title>${dot(q.date)} · 누적 ${num(q.value)}${unit(c)}</title></circle>`).join("")}
      <text x="14" y="${H + 10}">${dot(s[0].date)}</text><text x="${W - 26}" y="${H + 10}" text-anchor="end">${dot(s[s.length - 1].date)}</text></svg></section>`;
  }
  const picsOf = (p) => p.records.slice().reverse().flatMap((r) => r.photos || []);
  function detail(c) {
    const p = D().progress(c), w = c.type === "piece" && c.workId && D().work(c.workId), pics = picsOf(p).slice(0, PHOTOS);
    const stat = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
    const u = unit(c), big = (n, x) => `${num(n)}<small>${x || u}</small>`;
    const stats = c.type === "piece" ? stat("목표 완성일", D().isDay(c.end) ? dot(c.end) : "") + stat(p.done ? "완성일" : "제작 경과", p.done ? dot(p.doneAt) : w && D().elapsed(w) != null ? `${num(D().elapsed(w) + 1)}<small>일째</small>` : "")
      : stat(c.type === "habit" ? "실천" : "현재", big(p.value)) + (p.goal ? stat("목표", big(p.goal)) + stat("달성률", big(p.rate, "%")) + stat("남은 목표", p.left ? big(p.left) : "모두 달성") : "") + (c.type === "habit" && !p.ended ? stat(c.unit === "day" ? "오늘" : c.unit === "month" ? "이번 달" : "이번 주", `${num(p.now)}<small>/ ${Math.max(1, c.per || 1)}번</small>`) : "") + (p.extra ? stat("기간 밖", big(p.extra)) : "");
    const row = (r) => `<li data-flip="${esc(r.id)}">
        <span class="kc-recs__day">${dot(r.date)}</span><b>${esc(recText(c, r))}</b>
        ${(r.photos || []).length ? `<button class="kc-recs__pic" type="button" data-cpic="${esc(r.id)}" aria-label="사진 크게 보기">${thumb(r)}</button>` : '<span class="kc-recs__pic"></span>'}
        <span class="kc-recs__note">${r.work ? `<button class="kn-link" type="button" data-cwork="${esc(r.work.id)}">${esc(r.work.name)}</button>` : ""}${r.note ? `<span class="kn-pre">${esc(r.note)}</span>` : ""}</span>
        <span class="kc-recs__acts"><button type="button" data-cedit="${esc(r.id)}">수정</button><button type="button" data-cdel="${esc(r.id)}">${r.work ? "해제 · 삭제" : "삭제"}</button></span></li>`;
    return `<div class="kc-detail" data-seen="${esc(c.id)}" data-n="${p.value}">
      <a class="kc-back" href="#/knit/challenges">뜨개 챌린지</a>
      <header class="kc-top">
        <div class="kc-top__art">${A().img(c.art)}</div>
        <div class="kc-top__main"><p class="kc-top__kick">${esc(typeName(c.type))}${goalText(c) && c.type === "habit" ? ` · ${esc(goalText(c))}` : ""}</p><h1>${esc(c.name)}</h1><p class="kc-top__term">${esc([term(c), stateText(c, p)].filter(Boolean).join(" · "))}</p>${c.note ? `<p class="kc-top__note kn-pre">${esc(c.note)}</p>` : ""}</div>
        <div class="kc-top__side"><dl class="kc-nums">${stats}</dl>${bar(c, p)}</div>
      </header>
      <div class="kc-acts"><div>${p.done ? `<button class="kn-btn" type="button" data-cmedal>기념 카드</button>` : ""}<button class="kn-btn" type="button" data-cagain>다시 도전하기</button></div>
        ${c.type === "piece" ? (w && D().isWip(w) ? `<button class="kn-btn kn-btn--navy" type="button" data-cfin="${esc(w.id)}">완성 등록</button>` : "") : `<button class="kn-btn kn-btn--navy" type="button" data-cadd="${esc(c.id)}">${addText(c)}</button>`}</div>
      <section class="kc-sec kc-sec--shelf" data-shelf>${shelf(c, p)}</section>
      <div class="kc-mid">${trend(c, p)}${pics.length ? `<section class="kc-sec"><h2 class="kn-h2">작품 사진</h2><ul class="kc-pics" role="list">${pics.map((x, i) => `<li><button type="button" data-cpics="${i}" aria-label="${i + 1}번째 사진 크게 보기">${UI().img(x, "")}</button></li>`).join("")}</ul></section>` : ""}</div>
      ${c.type === "piece" ? "" : `<section class="kc-sec"><h2 class="kn-h2">기록</h2>${p.records.length ? `<ul class="kc-recs kc-recs--full" role="list">${p.records.slice().reverse().map(row).join("")}</ul>` : '<p class="kn-empty">아직 기록이 없어요.</p>'}</section>`}
      <div class="kc-foot"><button type="button" data-cset>챌린지 수정</button><button type="button" data-cgone>챌린지 삭제</button></div>
    </div>`;
  }
  function html(v) {
    const c = v && D().challenge(v);
    part = c ? v : PARTS.some(([k]) => k === v) ? v : "active";
    page = null;
    return `<div data-chal>${c ? detail(c) : index()}</div>`;
  }

  /* ---------- 전체개요 ---------- */
  // 전체개요: 목표만큼 그림을 늘어놓고 만든 만큼 색이 채워짐. 많으면 그림 하나가 여러 개를 뜻함
  const TOKENS = 30;
  function filled(c, p) {
    if (c.type === "piece") return `<ul class="kh-toks kh-toks--one" role="list"><li class="${p.done ? "is-on" : "is-part"}">${A().img(c.art, { i: 0 })}</li></ul>`;
    if (c.type === "collection") return `<ul class="kh-toks" role="list">${(c.items || []).slice(0, TOKENS).map((x, i) => `<li class="${p.filled.has(x.id) ? "is-on" : ""}" title="${esc(x.name)}">${A().img(c.art, { i, color: A().colorOf(x.name, i) })}</li>`).join("")}</ul>`;
    const goal = p.goal || 0, all = Math.max(goal, p.value), per = Math.max(1, Math.ceil(all / TOKENS)), n = Math.ceil(all / per);
    if (!n) return '<p class="kh-toks__none">첫 기록을 기다리고 있어요.</p>';
    const full = Math.floor(p.value / per), rest = (p.value % per) / per;
    return `<ul class="kh-toks" role="img" aria-label="${num(p.value)}${unit(c)} 완성">${Array.from({ length: n }, (_, i) => `<li class="${i < full ? "is-on" : i === full && rest ? "is-part" : ""}"${i === full && rest ? ` style="--f:${rest.toFixed(2)}"` : ""}>${A().img(c.art, { i })}</li>`).join("")}</ul>${per > 1 ? `<p class="kh-toks__per">그림 하나가 ${num(per)}${unit(c)}예요</p>` : ""}`;
  }
  function overview() {
    const xs = sorted("active").slice(0, 3);
    return xs.length ? `<section class="kh-sec kh-chal"><div class="kh-sec__head"><h2>뜨개 챌린지</h2><a href="#/knit/challenges">전체 보기</a></div>
      <ul class="kh-chals kh-chals--${xs.length}" role="list">${xs.map(([c, p]) => `<li data-flip="${esc(c.id)}" data-seen="${esc(c.id)}" data-n="${p.value}"><a class="kh-chalc" href="${href(c.id)}"><span class="kh-chalc__head"><b>${esc(c.name)}</b><span>${c.type === "piece" ? esc(goalText(c)) : `<strong>${num(p.value)}</strong>${p.goal ? ` / ${num(p.goal)}` : ""}${unit(c)}`}${p.rate != null && c.type !== "piece" ? `<em>${p.rate}%</em>` : ""}</span></span>${filled(c, p)}${p.rate != null && c.type !== "piece" ? `<span class="kh-chalc__bar"><i style="width:${p.rate}%"></i></span>` : ""}</a></li>`).join("")}</ul></section>` : "";
  }
  /* ---------- 작품 양식: 관련 챌린지 ---------- */
  function links(box, workId, onChange) {
    const had = workId ? D().linksOf(workId) : [], sel = new Map(had.map((r) => [r.challengeId, r.itemId || ""]));
    const start = JSON.stringify([...sel]);
    const cands = () => D().challenges().filter((c) => c.type !== "piece" && (sel.has(c.id) || !D().progress(c).done));
    function paint() {
      const xs = cands();
      box.hidden = !xs.length;
      box.innerHTML = `<span class="sm-lab kn-h">관련 챌린지</span><div class="kc-links">${xs.map((c) => { const on = sel.has(c.id); return `<div class="kc-link${on ? " is-on" : ""}"><button type="button" data-lk="${esc(c.id)}" aria-pressed="${on}">${A().img(c.art)}<span>${esc(c.name)}</span></button>${on && c.type === "collection" ? `<select class="sm-in" data-lki="${esc(c.id)}" aria-label="${esc(c.name)} 항목"><option value="">항목 고르기</option>${(c.items || []).map((x) => `<option value="${esc(x.id)}"${sel.get(c.id) === x.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>` : ""}</div>`; }).join("")}</div>`;
    }
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lk]");
      if (!b) return;
      const id = b.dataset.lk;
      if (sel.has(id)) sel.delete(id); else sel.set(id, "");
      paint();
      const n = box.querySelector(`[data-lk="${CSS.escape(id)}"]`);
      if (n) n.focus();
      if (onChange) onChange();
    });
    box.addEventListener("change", (e) => { if (e.target.dataset.lki) { sel.set(e.target.dataset.lki, e.target.value); if (onChange) onChange(); } });
    paint();
    return {
      state: () => JSON.stringify([...sel]),
      restore(s) { sel.clear(); try { JSON.parse(s || "[]").forEach(([k, v]) => { if (D().challenge(k)) sel.set(k, v); }); } catch (e) {} paint(); },
      changed: () => JSON.stringify([...sel]) !== start,
      refresh: () => { [...sel.keys()].forEach((k) => { if (!D().challenge(k)) sel.delete(k); }); paint(); },
      // 컬렉션형인데 항목을 고르지 않은 것
      missing: () => { const id = [...sel.keys()].find((k) => { const c = D().challenge(k); return c && c.type === "collection" && !sel.get(k); }); return id ? box.querySelector(`[data-lki="${CSS.escape(id)}"]`) : null; },
      ops(wid) {
        const out = [], at = new Date().toISOString();
        sel.forEach((itemId, cid) => { const r = had.find((x) => x.challengeId === cid); if (!r) out.push({ coll: "records", item: { id: D().linkId(cid, wid), challengeId: cid, workId: wid, itemId, createdAt: at } }); else if ((r.itemId || "") !== itemId) out.push({ coll: "records", edit: true, item: { id: r.id, itemId } }); });
        had.forEach((r) => { if (!sel.has(r.challengeId)) out.push({ coll: "records", id: r.id, del: true }); });
        return out;
      },
    };
  }

  /* ---------- 달성 ---------- */
  const doneIds = () => new Set(D().challenges().filter((c) => D().progress(c).done).map((c) => c.id));
  function watch() { const before = doneIds(); return () => [...doneIds()].filter((id) => !before.has(id)); }
  function celebrate(openDlg, ids) {
    const id = ids.find((x) => D().challenge(x)), rest = ids.slice(ids.indexOf(id) + 1);
    if (!id) return;
    const c = D().challenge(id), p = D().progress(c);
    if (!p.done) { celebrate(openDlg, rest); return; }
    openDlg(`<div class="sm-box kc-cele"><h2 class="sm-title kn-sr">챌린지 달성</h2>
      <div class="kc-cele__fall" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--i:${i}">${A().img(c.art, { i })}</i>`).join("")}</div>
      <p class="kc-cele__hi">목표를 이뤘어요</p><div class="kc-medal kc-medal--big">${medal(c, p)}</div>
      <div class="kc-cele__acts"><button class="kn-btn" type="button" data-close>닫기</button></div></div>`, { cls: "kc-dlg--cele", onClose: () => { if (rest.length) setTimeout(() => celebrate(openDlg, rest), 250); } });
  }

  /* ---------- 작은 확인창 → 고른 키 (닫으면 null) ---------- */
  function choose(title, text, acts) {
    return new Promise((done) => {
      let got = null;
      const dlg = JJ.overlay.dialog("kn-ask kc-ask", "kc-ask-t", `<h2 id="kc-ask-t">${esc(title)}</h2><p>${esc(text)}</p><div>${acts.map(([k, l]) => `<button class="kn-btn" type="button" data-k="${k}">${esc(l)}</button>`).join("")}<button class="kn-btn kn-btn--navy" type="button" data-close>취소</button></div>`);
      dlg.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { got = b.dataset.k; dlg.close(); } });
      dlg.addEventListener("close", () => done(got));
    });
  }

  /* ---------- 화면 ---------- */
  function mount(ctx) {
    const { body, openDlg, redraw, photoPicker, zoom, finishWork, openWork } = ctx;
    const box = body.querySelector("[data-chal]");
    const here = () => (PARTS.some(([k]) => k === part) ? null : D().challenge(part));
    const ac = new AbortController();
    settle(box);
    function draw() {
      const c = here();
      if (!c && !PARTS.some(([k]) => k === part)) { go("/knit/challenges"); return; } // 지워진 챌린지
      if (c) redraw(box, detail(c)); else redraw(box.querySelector("[data-clist]") || box, box.querySelector("[data-clist]") ? list() : index());
      settle(box);
    }
    const foot = (save) => `<div class="sm-foot"><div class="sm-acts" data-acts><button class="sm-btn" type="button" data-close>취소</button><button class="sm-btn sm-btn--save" type="submit">${save}</button></div></div>`;
    const req = ' <em class="kn-req">필수</em>';

    /* ---------- 챌린지 만들기 · 수정 ---------- */
    // from: 다시 도전할 때 본뜰 챌린지 (기록 없이 새로 만듦)
    function openForm(cur, from) {
      const x = cur || from || {}, today = D().today(), isNew = !cur;
      const ITEM = () => ({ id: D().newId("it"), name: "" });
      let type = x.type || "count", art = x.art || "", picked = !!x.art, saving = false;
      let items = (x.items || []).map((y) => ({ id: cur ? y.id : D().newId("it"), name: y.name }));
      if (!items.length) items = [ITEM(), ITEM(), ITEM()];
      const locked = !isNew && (D().recordsOf(cur.id).length > 0 || D().progress(cur).value > 0);
      let endless = isNew ? !(from && from.end) : !cur.end, uk = x.unit || "week";
      const wipOpts = () => { const keep = cur && cur.workId && D().work(cur.workId), xs = D().wips(); return `<option value="">작품 고르기</option>${(keep && !xs.includes(keep) ? [keep, ...xs] : xs).map((w) => `<option value="${esc(w.id)}"${cur && cur.workId === w.id ? " selected" : ""}>${esc(w.name)}</option>`).join("")}`; };
      const cats = `<option value="">고르기</option>${D().cats().map((c) => `<option value="${esc(c.id)}"${c.id === x.catId ? " selected" : ""}>${esc(c.name)}</option>`).join("")}`;
      const d = openDlg(`<form class="sm-box" novalidate>${UI().head(isNew ? (from ? "다시 도전하기" : "챌린지 만들기") : "챌린지 수정")}
        <div class="sm-body kc-form">
          <div class="sm-f"><label class="sm-lab kn-lab" for="kc-name">챌린지 이름${req}</label><input class="sm-in" id="kc-name" name="name" maxlength="60" value="${esc(x.name)}" autocomplete="off"></div>
          <div class="sm-f"><span class="sm-lab kn-lab">챌린지 유형</span><div class="kc-types" role="group" aria-label="챌린지 유형">${TYPES.map(([k, l, eg]) => `<button type="button" data-type="${k}" aria-pressed="${type === k}"${locked && type !== k ? " disabled" : ""}><b>${l}</b><small>${eg}</small></button>`).join("")}</div></div>
          <div class="kc-form__two">
            <div class="kc-form__col"><span class="sm-lab kn-h">목표</span>
              <div class="sm-f"><label class="sm-lab" for="kc-cat">작품 종류</label><select class="sm-in" id="kc-cat" name="cat">${cats}</select></div>
              <div class="sm-f" data-on="count period"><label class="sm-lab" for="kc-goal"><span data-goallab>목표 수량</span></label><div class="kc-unit"><input class="sm-in" id="kc-goal" name="goal" type="number" min="1" max="9999" inputmode="numeric" value="${x.type !== "habit" && x.goal ? x.goal : ""}"><span>개</span></div></div>
              <div class="sm-f" data-on="habit"><span class="sm-lab">실천 주기</span><div class="kc-every">${P().choiceHtml("uk", UNITS.map(([k, l]) => [k, l]), uk, "실천 주기")}<div class="kc-unit"><input class="sm-in" name="per" type="number" min="1" max="99" value="${x.per || 1}" aria-label="주기마다 횟수"><span>번 이상</span></div></div></div>
              <div class="sm-f" data-on="habit"><label class="sm-lab" for="kc-hgoal">목표 횟수</label><div class="kc-unit"><input class="sm-in" id="kc-hgoal" name="hgoal" type="number" min="1" max="999" value="${x.type === "habit" && x.goal ? x.goal : ""}"><span data-hunit></span></div></div>
              <div class="sm-f" data-on="piece"><label class="sm-lab" for="kc-work">연결할 작품</label><select class="sm-in" id="kc-work" name="work">${wipOpts()}</select></div>
              <div class="sm-f" data-on="collection"><span class="sm-lab">모을 항목</span><ul class="kc-items" role="list" data-items></ul><button class="kn-link" type="button" data-iadd>항목 추가</button></div>
              <div data-on="count period habit collection piece"><div class="kc-term"><span class="sm-lab" data-termlab>챌린지 기간</span><button class="kc-check" type="button" role="checkbox" data-endless aria-checked="${endless}">기간 제한 없음</button></div>
                <div class="kc-dates" data-dates><div data-startbox><input class="sm-in" name="start" type="date" aria-label="시작일" value="${esc(from ? today : isNew ? today : x.start)}"></div><div><input class="sm-in" name="end" type="date" aria-label="종료일" value="${esc(cur ? x.end : "")}"></div></div></div>
            </div>
            <div class="kc-form__col"><span class="sm-lab kn-h">대표 일러스트</span><div class="kc-arts" role="group" aria-label="대표 일러스트" data-arts></div></div>
          </div>
          <div class="sm-f"><label class="sm-lab kn-h" for="kc-note">소개 · 메모</label><textarea class="sm-in kn-text kn-text--grow" id="kc-note" name="note" rows="2" maxlength="2000">${esc(x.note)}</textarea></div>
        </div>${foot(isNew ? "만들기" : "저장")}</form>`, { cls: "kc-dlg--form", dirty: () => snap() !== first, saving: () => saving });
      const form = d.dlg.querySelector("form"), f = form.elements, $ = (s) => form.querySelector(s);
      const snap = () => JSON.stringify([...new FormData(form)]) + type + (picked ? art : "") + JSON.stringify(items.map((y) => y.name)) + endless + uk;
      function recommend() { if (!picked) art = A().suggest(f.name.value) || (f.cat.value ? A().forCat(f.cat.value) : "sponge"); }
      const paintArts = () => { recommend(); $("[data-arts]").innerHTML = A().KINDS.map((k) => `<button type="button" data-art="${k.key}" aria-pressed="${art === k.key}">${A().img(k.key)}<span>${esc(k.name)}</span></button>`).join(""); };
      const markArts = () => { const was = art; recommend(); if (was !== art) form.querySelectorAll("[data-art]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.art === art))); };
      const paintItems = () => { $("[data-items]").innerHTML = items.map((y, i) => `<li><input class="sm-in" data-item="${i}" value="${esc(y.name)}" maxlength="30" placeholder="${i + 1}번째 항목" aria-label="${i + 1}번째 항목" autocomplete="off"><button class="kn-link" type="button" data-idel="${i}"${items.length < 2 ? " disabled" : ""}>빼기</button></li>`).join(""); };
      function show(skip) {
        JJ.motion.swap($(".sm-body"), () => {
          form.querySelectorAll("[data-on]").forEach((y) => { y.hidden = !y.dataset.on.split(" ").includes(type); });
          form.querySelectorAll("[data-type]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.type === type)));
          $("[data-goallab]").innerHTML = type === "period" ? '목표 수량 <em class="kn-req">선택</em>' : `목표 수량${req}`;
          $("[data-termlab]").innerHTML = type === "piece" ? "목표 완성일" : type === "period" ? `도전 기간${req}` : "챌린지 기간";
          $("[data-endless]").hidden = type === "period";
          $("[data-dates]").hidden = endless && type !== "period";
          $("[data-startbox]").hidden = type === "piece";
          $("[data-hunit]").textContent = unitRow(uk)[2];
        }, { skip });
      }
      paintArts(); paintItems(); show(true);
      const first = snap();
      if (isNew && !JJ.knitM.touch()) f.name.focus();
      form.addEventListener("input", (e) => { if (e.target.dataset.item) items[e.target.dataset.item].name = e.target.value; if (e.target === f.name) markArts(); });
      f.cat.addEventListener("change", markArts);
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const s = b.dataset;
        if (s.type) { type = s.type; show(); }
        else if (s.art) { art = s.art; picked = true; form.querySelectorAll("[data-art]").forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.art === art))); }
        else if (s.pick === "uk") { uk = s.v; P().pick(form, "uk", uk); $("[data-hunit]").textContent = unitRow(uk)[2]; }
        else if ("endless" in s) { endless = !endless; b.setAttribute("aria-checked", String(endless)); show(); }
        else if ("iadd" in s) { if (items.length < 60) { items.push(ITEM()); paintItems(); $(`[data-item="${items.length - 1}"]`).focus(); } }
        else if (s.idel) { const gone = items.splice(Number(s.idel), 1)[0]; paintItems(); if (!gone) return; }
      });
      form.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset.item && !e.isComposing) { e.preventDefault(); $("[data-iadd]").click(); } });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (saving) return;
        const no = P().notice, int = (el) => { const n = Math.floor(Number(el.value)); return n > 0 ? n : 0; };
        const name = f.name.value.trim(), open = type === "total" || (endless && type !== "period"), names = items.map((y) => ({ id: y.id, name: y.name.trim() })).filter((y) => y.name);
        const goal = type === "habit" ? int(f.hgoal) : type === "count" || type === "period" ? int(f.goal) : 0;
        const start = open || type === "piece" ? "" : f.start.value, end = open ? "" : f.end.value;
        if (!name) return no("챌린지 이름이 필요해요.", "챌린지 이름을 입력해 주세요.", f.name);
        if (type === "count" && !goal) return no("목표 수량이 필요해요.", "만들 개수를 입력해 주세요.", f.goal);
        if (goal > 9999) return no("목표를 확인해 주세요.", "목표는 9,999까지 정할 수 있어요.", type === "habit" ? f.hgoal : f.goal);
        if (type === "habit" && !goal) return no("목표 횟수가 필요해요.", `몇 ${unitRow(uk)[2]} 동안 이어 갈지 입력해 주세요.`, f.hgoal);
        if (type === "habit" && (int(f.per) < 1 || int(f.per) > 99)) return no("실천 주기를 확인해 주세요.", "주기마다 실천할 횟수를 입력해 주세요.", f.per);
        if (type === "piece" && !f.work.value) return no("작품을 골라 주세요.", D().wips().length ? "완성할 작품을 선택해 주세요." : "작품기록에서 작품을 먼저 시작해 주세요.", f.work);
        if (type === "collection" && names.length < 2) return no("모을 항목이 필요해요.", "모을 항목을 두 개 이상 입력해 주세요.", $("[data-item]"));
        if (!open && type !== "piece" && (!D().isDay(start) || !D().isDay(end))) return no("기간을 확인해 주세요.", type === "period" ? "시작일과 종료일을 선택해 주세요." : "시작일과 종료일을 선택하거나 「기간 제한 없음」을 선택해 주세요.", D().isDay(start) ? f.end : f.start);
        if (!open && type === "piece" && !D().isDay(end)) return no("목표 완성일을 확인해 주세요.", "날짜를 선택하거나 「기간 제한 없음」을 선택해 주세요.", f.end);
        if (start && end && start > end) return no("기간을 확인해 주세요.", "종료일은 시작일보다 이전일 수 없어요.", f.end);
        recommend();
        const item = { id: cur ? cur.id : D().newId("ch"), name, type, catId: f.cat.value, art, goal, start, end, unit: type === "habit" ? uk : "", per: type === "habit" ? int(f.per) : 0, items: type === "collection" ? names : [], workId: type === "piece" ? f.work.value : "", note: f.note.value.trim() };
        if (isNew) Object.assign(item, { again: from ? from.id : "", createdAt: new Date().toISOString() });
        const fresh = watch();
        try { D().send([{ coll: "challenges", item, edit: !isNew }]); } catch (z) { P().failed(z); return; }
        d.close(true);
        JJ.toast(isNew ? "챌린지를 만들었어요." : "챌린지를 저장했어요.");
        if (isNew) go(`/knit/challenges/${item.id}`); else celebrate(openDlg, fresh());
      });
    }

    /* ---------- 기록 추가 · 수정 ---------- */
    function openRecord(c, rec) {
      const today = D().today(), isNew = !rec, habit = c.type === "habit", coll = c.type === "collection", linked = !!(rec && rec.work);
      const fresh = isNew && coll ? (c.items || []).find((y) => !D().progress(c).filled.has(y.id)) : null;
      let itemId = rec ? rec.itemId || "" : (fresh || {}).id || "", show = false, saving = false, saved = false;
      const used = new Set(D().recordsOf(c.id).map((r) => r.workId).filter(Boolean));
      const opts = () => `<option value="">새 작품으로 등록</option>${D().wips().length ? `<optgroup label="제작 중인 작품을 완성 처리">${D().wips().map((w) => `<option value="${esc(w.id)}">${esc(w.name)}</option>`).join("")}</optgroup>` : ""}${isNew && D().works().some((w) => !used.has(w.id)) ? `<optgroup label="이미 등록한 완성 작품 연결">${D().works().filter((w) => !used.has(w.id)).map((w) => `<option value="${esc(w.id)}">${esc(w.name)} · ${dot(w.date)}</option>`).join("")}</optgroup>` : ""}`;
      const old = () => { const w = show && f.which && f.which.value && D().work(f.which.value); return w && !D().isWip(w) ? w : null; }; // 이미 완성한 작품을 연결
      const d = openDlg(`<form class="sm-box" novalidate>${UI().head(isNew ? addText(c) : "기록 수정", esc(c.name))}
        <div class="sm-body kc-rec">
          ${coll ? `<div class="sm-f"><span class="sm-lab kn-lab">완성한 항목${req}</span><div class="kc-picks" role="group" aria-label="완성한 항목">${(c.items || []).map((y, i) => `<button type="button" data-it="${esc(y.id)}" aria-pressed="${itemId === y.id}">${A().img(c.art, { i, color: A().colorOf(y.name, i) })}<span>${esc(y.name)}</span></button>`).join("")}</div></div>` : ""}
          <div class="kc-rec__top" data-own>
            <div class="sm-f"><label class="sm-lab kn-lab" for="kc-date">${habit ? "실천 날짜" : "완성 날짜"}</label><input class="sm-in" id="kc-date" name="date" type="date" max="${today}" value="${esc(rec ? rec.date : today)}"></div>
            ${habit || coll ? "" : `<div class="sm-f"><label class="sm-lab kn-lab" for="kc-qty">완성 수량</label>${P().stepper("kc-qty", rec ? rec.qty : 1)}</div>`}
          </div>
          <div data-own><span class="sm-lab">${habit ? "사진" : "완성 사진"}</span><div class="kn-ups kc-ups" data-pics></div></div>
          <div class="sm-f" data-own><label class="sm-lab" for="kc-memo">메모</label><textarea class="sm-in kc-memo" id="kc-memo" name="note" maxlength="4000">${esc(rec ? rec.note : "")}</textarea></div>
          ${habit ? "" : linked ? '<p class="sm-note">작품기록과 함께 쓰는 기록이라 수정하면 작품기록에도 반영돼요.</p>' : `<button class="kc-check kc-check--box" type="button" role="checkbox" data-also aria-checked="false">작품기록에도 함께 표시하기</button>
          <div class="kc-also" data-alsobox hidden><div class="sm-f"><label class="sm-lab" for="kc-which">작품</label><select class="sm-in" id="kc-which" name="which">${opts()}</select></div>
            <div class="sm-f" data-newwork><label class="sm-lab" for="kc-wname">작품명</label><input class="sm-in" id="kc-wname" name="wname" maxlength="60" value="${esc(A().name(c.art))}" autocomplete="off"></div></div>`}
        </div>${foot(isNew ? "기록 추가" : "저장")}</form>`, { cls: "kc-dlg--rec", dirty: () => snap() !== first || pics.changed(), saving: () => saving, onClose: () => { pics.free(); if (!saved) pics.cancel(); } });
      const form = d.dlg.querySelector("form"), f = form.elements, btn = form.querySelector(".sm-btn--save"), text = btn.textContent;
      const pics = photoPicker(form.querySelector("[data-pics]"), { photos: rec ? rec.photos : [], cover: rec ? rec.cover : "" }, () => {}, { plain: !linked });
      P().stepperOn(form);
      const snap = () => JSON.stringify([...new FormData(form)].filter(([, v]) => typeof v === "string")) + itemId + show;
      const first = snap();
      function sync() {
        JJ.motion.swap(form.querySelector(".sm-body"), () => {
          const b = form.querySelector("[data-also]");
          b.setAttribute("aria-checked", String(show));
          form.querySelector("[data-alsobox]").hidden = !show;
          form.querySelector("[data-newwork]").hidden = !!f.which.value;
          form.querySelectorAll("[data-own]").forEach((y) => { y.hidden = !!old(); });
        });
      }
      form.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.it) { itemId = b.dataset.it; form.querySelectorAll("[data-it]").forEach((y) => y.setAttribute("aria-pressed", String(y.dataset.it === itemId))); }
        else if ("also" in b.dataset) { show = !show; sync(); }
      });
      if (f.which) f.which.addEventListener("change", sync);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (saving) return;
        const no = P().notice, date = f.date.value, qty = f.qty ? Math.floor(Number(f.qty.value)) : coll || habit ? (rec ? rec.qty : 1) : 1, link = old();
        if (coll && !itemId) return no("항목을 골라 주세요.", "완성한 항목을 선택해 주세요.", form.querySelector("[data-it]"));
        if (!link) {
          if (!D().isDay(date)) return no("날짜를 확인해 주세요.", "날짜를 선택해 주세요.", f.date);
          if (date > today) return no("날짜를 확인해 주세요.", "오늘까지 고를 수 있어요.", f.date);
          if (!(qty >= 1 && qty <= 9999)) return no("수량을 확인해 주세요.", "1개 이상 입력해 주세요.", f.qty);
          if (linked && rec.work.start && date < rec.work.start) return no("날짜를 확인해 주세요.", "완성일은 작품의 시작일보다 이전일 수 없어요.", f.date);
          if (show && !f.which.value && !f.wname.value.trim()) return no("작품명이 필요해요.", "작품명을 입력해 주세요.", f.wname);
        }
        const wip = show && f.which.value && !link ? D().work(f.which.value) : null;
        if (wip && wip.start && date < wip.start) return no("날짜를 확인해 주세요.", "완성일은 작품의 시작일보다 이전일 수 없어요.", f.date);
        saving = true; btn.disabled = true;
        const reached = watch();
        try {
          const up = link ? { photos: [], cover: "" } : await pics.upload((t) => { btn.textContent = t; });
          const note = f.note.value.trim(), at = new Date().toISOString(), ops = [];
          const own = { date, qty, photos: up.photos, note, itemId };
          let commit = false;
          if (linked) {
            ops.push({ coll: "works", edit: true, item: { id: rec.work.id, date, qty, photos: up.photos, cover: up.cover, note, ...(up.photos.length ? {} : { quick: true }) } });
            if (itemId !== (rec.itemId || "")) ops.push({ coll: "records", edit: true, item: { id: rec.id, itemId } });
          } else if (link || show) {
            const wid = link ? link.id : wip ? wip.id : D().newId("kn");
            if (wip) { commit = true; ops.push({ coll: "works", edit: true, item: { id: wid, status: "done", date, qty, photos: up.photos, cover: up.cover, note: note || wip.note || "", ...(up.photos.length ? {} : { quick: true }) } }); }
            else if (!link) ops.push({ coll: "works", item: { id: wid, status: "done", name: f.wname.value.trim(), catId: c.catId || "etc", start: "", date, qty, photos: up.photos, cover: up.cover, note, purpose: "", tool: "", yarn: "", patternId: "", quick: true, createdAt: at } });
            if (!isNew) ops.push({ coll: "records", id: rec.id, del: true }); // 따로 있던 기록은 작품 연결로 바뀜 (두 번 세지 않게)
            ops.push({ coll: "records", item: { id: D().linkId(c.id, wid), challengeId: c.id, workId: wid, itemId, createdAt: rec ? rec.createdAt : at } });
          } else ops.push({ coll: "records", edit: !isNew, item: { id: rec ? rec.id : D().newId("cr"), challengeId: c.id, ...own, ...(isNew ? { createdAt: at } : {}) } });
          if (commit) await D().commit(ops); else D().send(ops);
          saved = true;
          pics.used(up.photos);
          d.close(true);
          JJ.toast(isNew ? "기록을 추가했어요." : "기록을 저장했어요.");
          const got = reached();
          if (got.length) setTimeout(() => celebrate(openDlg, got), 700); // 그림이 채워지는 것을 보고 나서
        } catch (z) { P().failed(z); } finally { saving = false; btn.disabled = false; btn.textContent = text; }
      });
    }
    async function removeRecord(c, r) {
      const others = r.work ? D().challengesOf(r.work.id).filter((x) => x.id !== c.id) : [];
      const k = r.work ? await choose("이 기록을 어떻게 할까요?", `연결만 해제하면 이 챌린지 실적에서만 빠지고 작품기록은 남아요. 작품까지 삭제하면 사진 · 제작 일지${others.length ? ` · 「${others.map((x) => x.name).join("」 「")}」 실적` : ""}도 함께 사라져요.`, [["cut", "연결 해제"], ["del", "작품까지 삭제"]])
        : await choose("이 기록을 삭제할까요?", "기록과 사진이 사라지고 달성 현황이 다시 계산돼요.", [["cut", "삭제"]]);
      if (!k) return;
      seen.set(c.id, Infinity); // 줄어들 때는 채우기 효과 없음
      D().send([k === "del" ? { coll: "works", id: r.work.id, del: true } : { coll: "records", id: r.id, del: true }]);
      JJ.toast(k === "cut" && r.work ? "연결을 해제했어요." : "기록을 삭제했어요.");
    }

    box.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset, c = here();
      if ("cnew" in s) openForm();
      else if (s.cadd) { const x = D().challenge(s.cadd); if (x) openRecord(x); }
      else if (s.cfin) finishWork(s.cfin);
      else if (s.cwork) openWork(s.cwork);
      else if (!c) return;
      else if (s.cedit) { const r = D().record(s.cedit); if (r) openRecord(c, r); }
      else if (s.cdel) { const r = D().record(s.cdel); if (r) removeRecord(c, r); }
      else if (s.cpage) { page = Number(s.cpage); const sh = box.querySelector("[data-shelf]"); redraw(sh, shelf(c, D().progress(c))); }
      else if (s.cpic) { const r = D().record(s.cpic); if (r) zoom(c.name, r.photos, 0); }
      else if (s.cpics) zoom(c.name, picsOf(D().progress(c)), Number(s.cpics));
      else if ("cmedal" in s) celebrate(openDlg, [c.id]);
      else if ("cagain" in s) openForm(null, c);
      else if ("cset" in s) openForm(c);
      else if ("cgone" in s) {
        const n = D().recordsOf(c.id).length;
        const k = await choose("이 챌린지를 삭제할까요?", `${n ? `기록 ${n}건이 함께 사라져요. ` : ""}작품기록에 있는 작품은 그대로 남아요.`, [["del", "챌린지 삭제"]]);
        if (k) { D().send([{ coll: "challenges", id: c.id, del: true }]); JJ.toast("챌린지를 삭제했어요."); }
      }
    }, { signal: ac.signal });
    return { draw, free() { ac.abort(); } };
  }

  return { html, mount, overview, links, watch, celebrate, settle, choose, TYPES };
})();
