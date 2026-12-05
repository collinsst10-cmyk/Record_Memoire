/**
 * 조안코안 › 전체개요 (2026-12-01) — 뜨개질 다이어리. 보기 전용(등록 · 수정은 작품기록 · 뜨개 챌린지에서)
 * ---------------------------------------------------------
 *   JJ.knitHome.html(h)              제목 · 현황 · 조안이의 뜨개일기 → 최근 완성 작품 | 지금 만들고 있어요 → 뜨개 챌린지 → 뜨개질 기록.  h: views/knit.js 의 조각 { face, dayText, hex, DONE }
 *   JJ.knitHome.times(w)             같은 작품의 누적 수량 「n개 완성」(2개부터, 2026-12-04 — 예전 ×n 배지는 사용자 요청으로 뺌)
 *   JJ.knitHome.bloom(root)          (예전 ×n 배지용 — 지금은 찾는 것이 없어 하는 일 없음. 피어나는 효과는 JJ.knitCollect.grow)
 *   JJ.knitHome.challenges(...)      챌린지 조각은 knit-challenges.js 의 overview()
 * 장식 그림은 assets/img/knit/deco (사용자가 준 시안에서 하나씩 딴 투명 그림). 글자 · 숫자는 모두 HTML, 틀 · 테두리 · 레이스는 knit-home.css
 */
window.JJ = window.JJ || {};

JJ.knitHome = (function () {
  const D = () => JJ.knit, P = () => JJ.knitParts;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const num = (n) => JJ.num(n);
  const VER = "1";
  const art = (name, cls) => `<img class="kh-a ${cls || ""}" src="assets/img/knit/deco/${name}.webp?v=${VER}" alt="" aria-hidden="true" draggable="false" decoding="async">`;
  const RECENT = 4, MAKING = 4;

  /* ---------- 반복 제작 횟수 ---------- */
  const stage = (n) => (n >= 30 ? 5 : n >= 20 ? 4 : n >= 10 ? 3 : n >= 5 ? 2 : n >= 2 ? 1 : 0);
  // 2026-12-04 사용자 요청: ×n 같은 게임식 표기 대신 「n개 완성」(누적 수량 2개부터, knit-collect.js — 피어나는 효과도 그쪽 grow)
  function times(w) {
    const g = D().group(D().groupKey(w));
    return g && g.pieces > 1 ? JJ.knitCollect.count(g.pieces, g.key) : "";
  }
  const SEEN = "jj.knit.times";
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN) || "null"); } catch (e) { return null; } }
  function bloom(root) {
    const was = seen(), now = Object.fromEntries(D().groups().map((g) => [g.key, g.n]));
    if (was && !matchMedia("(prefers-reduced-motion: reduce)").matches) root.querySelectorAll("[data-times]").forEach((el) => {
      const n = Number(el.dataset.n), old = was[el.dataset.times] || 0;
      if (!old || n <= old) return; // 처음 보는 작품은 조용히
      el.classList.add("is-up");
      if (stage(n) > stage(old)) el.classList.add("is-new");
      const fx = document.createElement("span");
      fx.className = "kt__fx";
      fx.setAttribute("aria-hidden", "true");
      fx.innerHTML = Array.from({ length: 8 }, (_, i) => `<i style="--i:${i}">${i % 2 ? art("daisy") : ""}</i>`).join("");
      el.append(fx);
      setTimeout(() => { el.classList.remove("is-up", "is-new"); fx.remove(); }, 1000);
    });
    const text = JSON.stringify(now);
    if (text !== JSON.stringify(was)) { try { localStorage.setItem(SEEN, text); } catch (e) {} }
  }

  /* ---------- 제목 · 현황 ---------- */
  function count(title, n, cls, decor) {
    const t = num(n);
    return `<div class="kh-count kh-count--${cls}"><dt><span>${title}</span></dt><dd><span class="kh-patch"><b style="--len:${t.length}">${t}</b></span><small>점</small></dd>${decor}</div>`;
  }
  /* ---------- 조안이의 뜨개일기 (첫 영역, 사용자 요청 2026-12-05 「첫 영역이 비어 보여」) ----------
     모두 저장된 작품 · 제작 일지에서 계산만 함(새로 저장하는 것 없음). 값이 없는 줄은 「아직」으로 두고 지어내지 않음 */
  function ago(iso) {
    const n = D().span(iso, D().today());
    return n == null ? "" : n === 0 ? "오늘" : n === 1 ? "어제" : `${num(n)}일 전`;
  }
  function diary(h) {
    const ws = D().works(), wips = D().wips(), gs = D().groups(), today = D().today();
    const yr = today.slice(0, 4), mo = today.slice(0, 7);
    const inYear = D().pieces(ws.filter((w) => String(w.date || "").startsWith(yr))), inMonth = D().pieces(ws.filter((w) => String(w.date || "").startsWith(mo)));
    const by = new Map();
    ws.forEach((w) => by.set(w.catId, (by.get(w.catId) || 0) + D().qtyOf(w)));
    const top = [...by].sort((a, b) => b[1] - a[1] || D().cat(a[0]).order - D().cat(b[0]).order)[0];
    const given = gs.reduce((s, g) => s + g.given, 0);
    const now = wips[0], last = gs[0];
    const who = (w, name) => `<button class="kh-diary__name" type="button" data-work="${esc(w.id)}">${esc(name)}</button>`;
    const line = (icon, k, v, sub) => `<li>${art(icon, "kh-diary__i")}<span class="kh-diary__k">${k}</span><span class="kh-diary__v">${v}</span>${sub ? `<small>${sub}</small>` : ""}</li>`;
    const lines = [
      line("knit", "요즘 뜨는 중", now ? who(now, now.name) : "쉬어 가는 중", now ? esc([h.dayText(now), wips.length > 1 ? `외 ${num(wips.length - 1)}점` : ""].filter(Boolean).join(" · ")) : ""),
      line("flowers", "마지막 완성", last ? who(last.last, last.rep.name) : "아직 없어요", last && last.last.date ? esc(ago(last.last.date) || JJ.date.dot(last.last.date)) : ""),
      line("spark-s", `${Number(yr)}년 완성`, `<b>${num(inYear)}</b>점`, `이번 달 ${num(inMonth)}점`),
      line("ball", "가장 많이 뜬 종류", top ? esc(D().cat(top[0]).name) : "아직 없어요", top ? `${num(top[1])}점` : ""),
      line("ribbon", "전한 선물", `<b>${num(given)}</b>점`, gs.length ? `작품 ${num(gs.length)}가지` : ""),
    ].join("");
    // 가장 최근 제작 일지 한 줄 (있을 때만)
    const all = [...wips, ...ws];
    const j = all.flatMap((w) => D().journals(w.id).filter((x) => x.text).map((x) => ({ x, w }))).sort((a, b) => (a.x.date !== b.x.date ? (a.x.date < b.x.date ? 1 : -1) : (a.x.createdAt || "") < (b.x.createdAt || "") ? 1 : -1))[0];
    const note = j ? `<p class="kh-diary__note"><span>${esc(j.x.text)}</span><small>${esc([JJ.date.dot(j.x.date), j.w.name].filter(Boolean).join(" · "))}</small></p>` : "";
    return `<section class="kh-diary" aria-label="조안이의 뜨개일기">
      <div class="kh-diary__head"><p>차곡차곡 피어나는</p><h2>조안이의 뜨개일기</h2>${art("daisy", "kh-a--daisy")}</div>
      <ul class="kh-diary__lines" role="list">${lines}</ul>${note}
    </section>`;
  }
  function hero(h) {
    return `<header class="kh-hero">
      <div class="kh-title"><div class="kh-title__text">${art("spark-l", "kh-a--spark")}<h1>조안코안</h1><p>한 코씩 쌓아가는 이야기</p></div>${art("yarn", "kh-a--yarn")}</div>
      <div class="kh-board"><div class="kh-board__in">${art("ribbon", "kh-a--bow")}<dl class="kh-counts" aria-label="작품 현황">${count("지금까지 완성", D().pieces(D().works()), "done", art("flowers", "kh-a--flowers") + art("spark-s", "kh-a--mini"))}${count("제작 중", D().wips().length, "wip", art("hearts", "kh-a--hearts") + art("knit", "kh-a--knit"))}</dl></div><i class="kh-lace" aria-hidden="true"></i></div>
      ${diary(h)}
    </header>`;
  }

  /* ---------- 최근 완성 작품 | 지금 만들고 있어요 ---------- */
  function card(h, g) {
    const w = g.rep;
    return `<li class="kh-item" data-flip="${esc(g.key)}"><button class="kh-card" type="button" data-work="${esc(w.id)}">
      <span class="kh-card__pic">${h.face(w)}</span>
      <span class="kh-card__cap${g.pieces > 1 ? " has-times" : ""}"><span class="kh-card__text"><span class="kh-card__name">${esc(w.name)}</span><span class="kh-card__meta">${[JJ.date.dot(g.last.date), P().purposeName(g.last.purpose)].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join("")}</span></span>${times(w)}</span>
    </button></li>`;
  }
  function recent(h) {
    const xs = D().groups().slice(0, RECENT);
    return `<section class="kh-sec kh-recent"><div class="kh-sec__head"><h2>최근 완성 작품</h2><a href="${h.DONE}">전체 보기</a></div>
      ${xs.length ? `<ul class="kh-cards kh-cards--${xs.length}" role="list">${xs.map((g) => card(h, g)).join("")}</ul>` : `<div class="kh-none">${art("ball")}<p>아직 완성된 작품이 없어요.</p></div>`}</section>`;
  }
  function making(h) {
    const all = D().wips(), xs = all.slice(0, MAKING);
    return `<section class="kh-sec kh-making"><div class="kh-sec__head"><h2>지금 만들고 있어요</h2>${all.length ? '<a href="#/knit/works">작품기록</a>' : ""}</div>
      ${xs.length ? `<ul class="kh-wips" role="list">${xs.map((w) => { const p = h.pics(w)[0]; return `<li data-flip="${esc(w.id)}"><button type="button" data-work="${esc(w.id)}"><span class="kh-wips__pic${p ? "" : " is-art"}">${p ? h.img(p, "") : art("ball")}</span><span class="kh-wips__text"><b>${esc(w.name)}</b><span>${[h.dayText(w), P().purposeName(w.purpose)].filter(Boolean).map(esc).join(" · ")}</span></span></button></li>`; }).join("")}</ul>${all.length > xs.length ? `<a class="kh-more" href="#/knit/works">외 ${num(all.length - xs.length)}점 더 만들고 있어요</a>` : ""}` : `<div class="kh-none">${art("knit")}<p>지금 만들고 있는 작품이 없어요.</p></div>`}</section>`;
  }

  /* ---------- 뜨개질 기록 ---------- */
  // 합이 100 이 되는 백분율 (나머지가 큰 순서로 1씩)
  function percents(ns) {
    const sum = ns.reduce((a, b) => a + b, 0);
    if (!sum) return ns.map(() => 0);
    const raw = ns.map((n) => (n / sum) * 100), out = raw.map(Math.floor);
    raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => out[i]++);
    return out;
  }
  const PURPOSE = { gift: "#D8BB82", me: "#A5B497", junho: "#8FA9C6", "": "#E3DAC5" };
  function records(h) {
    const ws = D().works(), total = D().pieces(ws);
    if (!total) return "";
    const by = new Map(), info = new Map();
    ws.forEach((w) => { const c = D().cat(w.catId); info.set(c.id, c); by.set(c.id, (by.get(c.id) || 0) + D().qtyOf(w)); });
    const cats = [...info.values()].sort((a, b) => by.get(b.id) - by.get(a.id) || a.order - b.order), cp = percents(cats.map((c) => by.get(c.id)));
    // 같은 색이 이어지지 않게 (사용자가 고른 색을 그대로 씀)
    let at = 0;
    const slices = cats.map((c) => { const a = at, b = (at += (by.get(c.id) / total) * 360); return `${h.hex(c.color)} ${a.toFixed(2)}deg ${b.toFixed(2)}deg`; });
    const al = D().sumAlloc(ws), set = D().AIMS.reduce((s, k) => s + (al[k] || 0), 0); // 목적별 수량 (2026-12-04: 한 기록 안에서도 목적을 나눔)
    const ps = [...P().PURPOSES, ["", "미분류"]].map(([k, l]) => [k, l, k ? al[k] || 0 : Math.max(0, total - set)]).filter(([k, , n]) => k || n), pp = percents(ps.map(([, , n]) => n));
    return `<section class="kh-sec kh-rec"><div class="kh-sec__head"><h2>뜨개질 기록</h2></div><div class="kh-rec__in">
      <section class="kh-panel" aria-label="작품 종류별 비율"><h3>작품 종류별 비율</h3><div class="kh-donut">
        <div class="kh-donut__ring" style="--slices:${slices.join(",")}"><p><b>${num(total)}</b><span>점</span></p></div>
        <ul class="kh-legend" role="list">${cats.map((c, i) => `<li><button type="button" data-cat-go="${esc(c.id || "none")}" aria-label="${esc(c.name)} ${by.get(c.id)}점 ${cp[i]}%, 작품 보기"><i style="background:${h.hex(c.color)}"></i><span>${esc(c.name)}</span><b>${num(by.get(c.id))}점</b><em>${cp[i]}%</em></button></li>`).join("")}</ul></div></section>
      <section class="kh-panel" aria-label="제작 목적별 비율"><h3>제작 목적별 비율</h3>
        <div class="kh-stack" role="img" aria-label="${ps.map(([, l, n], i) => `${l} ${n}점 ${pp[i]}%`).join(", ")}">${ps.map(([k, , n], i) => (n ? `<span style="flex-grow:${n};background:${PURPOSE[k]}">${pp[i] >= 9 ? `${pp[i]}%` : ""}</span>` : "")).join("")}</div>
        <ul class="kh-legend kh-legend--p" role="list">${ps.map(([k, l, n], i) => `<li><i style="background:${PURPOSE[k]}"></i><span>${l}</span><b>${num(n)}점</b><em>${pp[i]}%</em></li>`).join("")}</ul></section>
    </div></section>`;
  }

  // 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): ① 표지 · 현황 ② 최근 완성 작품 ③ 지금 만들고 있어요 · 뜨개 챌린지 ④ 뜨개질 기록
  const sec = (name, cls, inner) => (inner ? `<div class="pg-sec kh-pg kh-pg--${cls}" data-pg-sec="${name}">${inner}</div>` : "");
  const html = (h) => `<div class="kh">${sec("조안코안", "hero", hero(h))}${sec("최근 완성 작품", "recent", recent(h))}${sec("만들고 있어요", "making", making(h) + JJ.knitChallenges.overview())}${sec("뜨개질 기록", "rec", records(h))}</div>`;
  return { html, times, bloom, art, stage, percents };
})();
