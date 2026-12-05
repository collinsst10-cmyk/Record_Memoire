/**
 * 카페탐방 › 전체개요 — 카페 탐험 성취 (2026-11-30, PC 기준)
 * ---------------------------------------------------------
 * 순서: ① 탐험 레벨 + 전체 달성률 ② 지역별 탐험 현황 ③ 진행 중인 챌린지 ④ 수집 배지 ⑤ 최근 방문 기록
 * 숫자는 모두 JJ.cafeQuest.stats 로 그때그때 계산 (저장하지 않음). 처음 달성한 날만 JJ.cafes.marks()
 *   달성률 = 방문한 목표 카페 ÷ 목표 카페(가보고 싶은 카페로 등록한 곳). 목표가 없으면 0%
 *   레벨은 목표가 아니어도 방문한 서로 다른 카페 수로
 * 레벨 · 배지 장식은 CSS 테두리와 사용자 수채화(맛집탐방과 같은 그림)로만 — 그림을 코드로 그리지 않음
 * cheer(): 레벨 상승 · 배지 획득 · 지역 정복 때 잠깐 보이는 축하 카드 (views/cafes.js 의 commit 이 부름)
 */
window.JJ = window.JJ || {};
JJ.cafeParts = JJ.cafeParts || {};

JJ.cafeParts.home = (function () {
  const D = () => JJ.cafes, Q = () => JJ.cafeQuest;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const art = (k) => `<img src="${Q().artSrc(k)}" alt="" loading="lazy">`;
  const bar = (pct, cls) => `<span class="cq-bar${cls ? " " + cls : ""}" role="img" aria-label="${pct}%"><i style="width:${pct}%"></i></span>`;
  let allOpen = false;

  const medal = (lv) => `<span class="cq-medal cq-medal--${lv.lv}"><span class="cq-medal__in">${art("coffee")}</span><b>Lv. ${lv.lv}</b></span>`;
  function badge(c) {
    return `<li class="cq-badge cq-badge--t${c.tier}${c.done ? " is-on" : ""}" data-badge="${c.id}" title="${esc(c.cond)}">
      <span class="cq-badge__art">${art(c.art)}</span>
      <strong>${esc(c.name)}</strong>
      <span>${c.done ? (c.at ? `${JJ.date.dot(c.at)} 획득` : "획득") : `${c.now} / ${c.goal || "–"}`}</span>
    </li>`;
  }
  function quest(c) {
    return `<li class="cq-quest${c.done ? " is-done" : ""}" data-quest="${c.id}">
      <span class="cq-quest__art">${art(c.art)}</span>
      <div><strong>${esc(c.name)}</strong><span>${esc(c.cond)}</span>${bar(c.pct, c.done ? "cq-bar--gold" : "")}</div>
      <b>${c.done ? "완료" : `${c.now} / ${c.goal || "–"}`}</b>
    </li>`;
  }

  // ctx: { visitCard(v) } — 최근 방문 카드는 방문 기록 화면과 같은 카드
  function html(ctx) {
    const s = Q().stats(D()), lv = s.level, marks = D().marks(), cs = Q().challenges(s, marks);
    const R = 52, C = 2 * Math.PI * R;
    const regions = s.regions.filter((r) => r.goal > 0).sort((a, b) => b.goal - a.goal);
    const going = cs.filter((c) => !c.done).sort((a, b) => b.pct - a.pct), done = cs.filter((c) => c.done);
    const top = going.slice(0, 4), rest = going.slice(4).concat(done);
    const recent = D().visits().slice(0, 4);
    // 영역별로 넘겨 보기 (사용자 요청 2026-12-05, page-deck.js): 섹션 하나 = 영역 하나
    return `<div class="cq-home">
      <div class="pg-sec cf-pg cf-pg--hero" data-pg-sec="탐험 성취도"><section class="cq-hero" aria-label="탐험 성취도">
        <div class="cq-level cq-level--${lv.lv}" data-level="${lv.lv}">
          ${medal(lv)}
          <div class="cq-level__text">
            <p class="cq-level__name">Lv. ${lv.lv} ${esc(lv.name)}</p>
            <p class="cq-level__count"><strong>${lv.n}</strong>${lv.next ? ` / ${lv.next.min}곳` : "곳"}</p>
            ${bar(lv.pct, "cq-bar--level")}
            <p class="cq-level__next">${lv.next ? `다음 레벨 「${esc(lv.next.name)}」까지 ${lv.left}곳` : "가장 높은 레벨이에요."}</p>
          </div>
        </div>
        <div class="cq-ring">
          <svg viewBox="0 0 128 128" role="img" aria-label="탐험 달성률 ${s.pct}%"><circle cx="64" cy="64" r="${R}"/><circle class="cq-ring__on${s.goal && s.pct === 100 ? " is-gold" : ""}" cx="64" cy="64" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - s.pct / 100)).toFixed(1)}" transform="rotate(-90 64 64)"/></svg>
          <p class="cq-ring__pct"><strong>${s.pct}</strong>%<span>탐험 달성률</span></p>
          <dl class="cq-nums cq-nums--row"><div><dt>목표 카페</dt><dd>${s.goal}</dd></div><div><dt>방문 완료</dt><dd>${s.done.length}</dd></div><div><dt>남은 카페</dt><dd>${s.goal - s.done.length}</dd></div></dl>
        </div>
      </section></div>

      <section class="cq-sec pg-sec cf-pg" aria-labelledby="cq-h-region" data-pg-sec="지역별 탐험">
        <div class="cf-sec__head"><h2 id="cq-h-region">지역별 탐험 현황</h2><a href="#/cafes/map">카페 지도</a></div>
        ${regions.length ? `<ul class="cq-regions" role="list">${regions.map((r) => {
          const first = marks.get(Q().regionMark(r.name));
          return `<li data-region-row="${r.name}"><button type="button" data-go-region="${r.name}" aria-label="${r.full} 지도에서 보기">${r.full}</button>${bar(r.pct, r.conquered ? "cq-bar--gold" : "")}<span class="cq-regions__n">${r.done}/${r.goal}곳 · ${r.pct}%</span><span class="cq-regions__mark">${r.conquered ? '<i class="cq-stamp cq-stamp--gold">정복 완료</i>' : first ? `첫 정복 ${JJ.date.dot(first.at)}` : ""}</span></li>`;
        }).join("")}</ul>` : '<p class="cf-empty">가보고 싶은 카페를 등록하면 지역별 달성률이 보여요. <a class="cf-link" href="#/cafes/find">카페 찾기</a></p>'}
      </section>

      <section class="cq-sec pg-sec cf-pg" aria-labelledby="cq-h-quest" data-pg-sec="챌린지">
        <div class="cf-sec__head"><h2 id="cq-h-quest">진행 중인 챌린지</h2><span class="cf-small">${done.length} / ${cs.length} 달성</span></div>
        <ul class="cq-quests" role="list">${(top.length ? top : done.slice(0, 4)).map(quest).join("")}</ul>
        ${top.length && rest.length ? `<details class="cq-all"${allOpen ? " open" : ""}><summary>모든 챌린지 보기</summary><ul class="cq-quests" role="list">${rest.map(quest).join("")}</ul></details>` : ""}
      </section>

      <section class="cq-sec pg-sec cf-pg" aria-labelledby="cq-h-badge" data-pg-sec="수집 배지">
        <div class="cf-sec__head"><h2 id="cq-h-badge">수집 배지</h2><span class="cf-small">${done.length}개 획득</span></div>
        <ul class="cq-badges" role="list">${cs.map(badge).join("")}</ul>
      </section>

      <section class="cq-sec pg-sec cf-pg" aria-labelledby="cq-h-recent" data-pg-sec="최근 방문">
        <div class="cf-sec__head"><h2 id="cq-h-recent">최근 방문 기록</h2><a href="#/cafes/visits">전체 보기</a></div>
        ${recent.length ? `<ul class="cf-grid cf-grid--4" role="list">${recent.map(ctx.visitCard).join("")}</ul>` : '<p class="cf-empty">아직 방문 기록이 없어요.</p>'}
      </section>
    </div>`;
  }

  function mount(body) {
    const onToggle = (e) => { if (e.target.matches && e.target.matches(".cq-all")) allOpen = e.target.open; };
    body.addEventListener("toggle", onToggle, true);
    return { free() { body.removeEventListener("toggle", onToggle, true); } };
  }

  /* ---------- 축하 ---------- */
  // 변경 전후를 견줘 새로 이룬 것만: before/after = snapshot()
  function snapshot() {
    const s = Q().stats(D());
    return { lv: s.level, badges: new Set(Q().challenges(s, new Map()).filter((c) => c.live).map((c) => c.id)), regions: new Set(s.regions.filter((r) => r.conquered).map((r) => r.name)) };
  }
  function cheer(before, after) {
    const lines = [];
    if (after.lv.lv > before.lv.lv) lines.push({ cls: `cq-level--${after.lv.lv}`, pic: medal(after.lv), kind: "레벨 상승", text: `Lv. ${after.lv.lv} ${after.lv.name}` });
    after.regions.forEach((n) => { if (!before.regions.has(n)) lines.push({ pic: '<i class="cq-stamp cq-stamp--gold">정복 완료</i>', kind: "지역 정복", text: Q().FULL[n] }); });
    after.badges.forEach((id) => { if (!before.badges.has(id)) { const c = Q().CHALLENGES.find((x) => x.id === id); lines.push({ pic: `<span class="cq-badge__art">${art(c.art)}</span>`, kind: "배지 획득", text: c.name }); } });
    if (!lines.length) return;
    document.querySelectorAll(".cq-cheer").forEach((el) => el.remove());
    const el = document.createElement("div");
    el.className = "cq-cheer";
    el.setAttribute("role", "status");
    el.innerHTML = lines.slice(0, 3).map((l) => `<div class="cq-cheer__row ${l.cls || ""}">${l.pic}<p><span>${l.kind}</span><strong>${esc(l.text)}</strong></p></div>`).join("");
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-in"));
    const close = () => { el.classList.remove("is-in"); setTimeout(() => el.remove(), 400); };
    el.addEventListener("click", close);
    setTimeout(close, 4200);
  }

  return { html, mount, snapshot, cheer };
})();
