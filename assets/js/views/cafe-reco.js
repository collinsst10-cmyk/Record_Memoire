/**
 * 카페탐방 › 카페 찾기 — 지역 추천 카페 카드 (2026-12-01, PC 기준)
 * ---------------------------------------------------------
 * 여행장소의 「추천 관광지」와 같은 방식: 시 · 도를 고르면 아래에 카드 → 유형 · 시 · 군으로 추리고 이름으로 찾기 → 「+ 추가」하면 바로 가보고 싶은 카페
 * 자료: assets/data/cafes/famous-<시도>.json (카페 지도의 유명 카페와 같은 파일). 지역을 늘릴 때는 파일 + FILES 한 줄
 *   카드는 pl-* (travel.css) 를 그대로 씀. 특징 글 · 유형은 자료에 적힌 것만
 * 시 · 군 고르기는 카페 찾기의 지역과 하나 (o.setCity)
 */
window.JJ = window.JJ || {};
JJ.cafeParts = JJ.cafeParts || {};

JJ.cafeParts.reco = (function () {
  const D = () => JJ.cafes, Q = () => JJ.cafeQuest;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const FILES = { 경남: "gyeongnam" };
  const PAGE = 12;
  const data = new Map(); // 시 · 도 → [카페] · "loading" · "error"
  const st = { sido: "", sigungu: "", kind: "", q: "", n: PAGE };
  const has = (sido) => !!FILES[sido];
  const norm = (s) => D().norm(s);

  async function load(sido) {
    if (Array.isArray(data.get(sido)) || data.get(sido) === "loading") return;
    data.set(sido, "loading");
    try {
      const r = await fetch(`assets/data/cafes/famous-${FILES[sido]}.json`);
      if (!r.ok) throw new Error(r.status);
      data.set(sido, (await r.json()).filter((x) => x && x.id && x.name));
    } catch (e) { data.set(sido, "error"); }
  }

  const saved = (x) => { const c = D().match({ ...x, ext: x.id }); return !!(c && c.wish); };
  const link = (x) => JJ.maps.links("naver", { name: x.name, address: x.address, lat: x.lat, lng: x.lng }).place;
  const area = (x) => String(x.address).split(" ").slice(1, 3).join(" ");
  function card(x) {
    const on = saved(x);
    return `<li class="pl-card cq-reco__card" data-reco-card="${esc(x.id)}">
      <div class="pl-card__pic${x.img ? "" : " is-none"}">${x.img ? `<img src="${esc(x.img)}" alt="${esc(x.name)}" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('is-none')"><span class="pl-card__credit">사진 ${esc(x.source)}</span>` : ""}<span class="pl-card__none" aria-hidden="true">${esc(x.name)}<em>사진이 아직 없어요</em></span></div>
      <div class="pl-card__body">
        <p class="pl-card__kind">${esc(area(x))}</p>
        <h3 class="pl-card__name">${esc(x.name)}</h3>
        <p class="pl-card__desc">${esc(x.feature)}${x.menu ? `${x.feature ? "<br>" : ""}대표 메뉴 ${esc(x.menu)}` : ""}</p>
        <div class="pl-card__foot"><a href="${esc(link(x))}" target="_blank" rel="noopener">네이버 지도에서 보기</a>
          <button type="button" class="pl-add${on ? " is-added" : ""}" data-reco-add="${esc(x.id)}"${on ? ' aria-disabled="true"' : ""} aria-label="${esc(x.name)} ${on ? "추가됨" : "추가"}">${on ? "✓ 추가됨" : "+ 추가"}</button></div>
      </div></li>`;
  }

  const list = () => { const v = data.get(st.sido); return Array.isArray(v) ? v : []; };
  const inCity = (x) => !st.sigungu || x.sigungu === st.sigungu;
  const hit = (x) => { const q = norm(st.q); return !q || norm([x.name, x.address, x.feature, x.menu].join(" ")).includes(q); };
  function bodyHtml() {
    const v = data.get(st.sido), msg = (t, b) => `<p class="pl-spots__msg">${t}${b || ""}</p>`;
    if (v === "error") return msg("추천 카페 자료를 불러오지 못했어요. ", '<button type="button" class="pl-btn pl-btn--cream" data-reco-reload>다시 불러오기</button>');
    if (!Array.isArray(v)) return msg("추천 카페를 불러오고 있어요.");
    const found = v.filter(hit), here = found.filter(inCity), xs = here.filter((x) => !st.kind || x.types.includes(st.kind));
    const chip = (attr, k, l, n, on) => `<button type="button" class="pl-kind${on ? " is-on" : ""}" data-${attr}="${esc(k)}" aria-pressed="${on}">${esc(l)} <span>${n}</span></button>`;
    const kinds = Q().TYPES.map(([k, l]) => [k, l, here.filter((x) => x.types.includes(k)).length]).filter(([k, , n]) => n || k === st.kind);
    const cities = [...new Set(v.map((x) => x.sigungu))].map((c) => [c, found.filter((x) => x.sigungu === c && (!st.kind || x.types.includes(st.kind))).length]).filter(([c, n]) => n || c === st.sigungu);
    const left = xs.length - st.n;
    return `<div class="pl-kinds" role="group" aria-label="카페 유형">${chip("reco-kind", "", "전체", here.length, !st.kind)}${kinds.map(([k, l, n]) => chip("reco-kind", k, l, n, k === st.kind)).join("")}</div>
      <div class="pl-kinds pl-kinds--theme" role="group" aria-label="시 · 군">${chip("reco-city", "", "전체", found.filter((x) => !st.kind || x.types.includes(st.kind)).length, !st.sigungu)}${cities.map(([c, n]) => chip("reco-city", c, c.replace(/[시군]$/, ""), n, c === st.sigungu)).join("")}</div>
      ${xs.length ? `<ul class="pl-cards" role="list">${xs.slice(0, st.n).map(card).join("")}</ul>` : msg(st.q ? `추천 카페에 「${esc(st.q)}」 결과가 없어요. 위의 검색창에서 찾아보세요.` : "이 조건에 맞는 추천 카페가 없어요.")}
      ${left > 0 ? `<p class="pl-spots__more"><button type="button" class="pl-btn pl-btn--cream" data-reco-more>카페 더 보기 · 남은 ${left}곳</button></p>` : ""}
      <p class="pl-src">장소 정보 · 사진 한국관광공사. 특징은 관광공사 소개 글에 적힌 것만 옮겼어요. 영업 시간 · 휴무 · 폐업 여부는 방문 전에 확인해 주세요.</p>`;
  }
  const titleHtml = () => { const v = data.get(st.sido); return `${esc(st.sigungu || st.sido)} 추천 카페${Array.isArray(v) ? ` <span>· ${v.filter(inCity).length}곳</span>` : ""}`; };
  const html = () => '<section class="pl-spots cq-reco" data-reco aria-labelledby="cq-reco-h" hidden></section>';

  // o: { me, commit, setCity(sigungu), onShow(보이는지) }
  function mount(box, o) {
    let alive = true;
    const swap = (el, fn) => (JJ.motion && JJ.motion.swap ? JJ.motion.swap(el, fn) : fn());
    const paint = () => {
      const b = box.querySelector("[data-reco-body]"), h = box.querySelector("#cq-reco-h");
      if (!b) return;
      const at = [...b.querySelectorAll(".pl-kinds")].map((x) => x.scrollLeft); // 폰: 옆으로 민 자리 그대로
      swap(box, () => { h.innerHTML = titleHtml(); b.innerHTML = bodyHtml(); });
      b.querySelectorAll(".pl-kinds").forEach((x, i) => { x.scrollLeft = at[i] || 0; });
    };
    const reload = () => { const s = st.sido, job = load(s); paint(); job.then(() => { if (alive && st.sido === s) paint(); }); };
    // 카페 찾기에서 지역이 바뀔 때마다 부름
    function region(sido, sigungu) {
      const show = has(sido);
      if (st.sido !== sido) { st.sido = show ? sido : ""; st.kind = ""; st.q = ""; st.n = PAGE; box.innerHTML = ""; }
      if (st.sigungu !== sigungu) { st.sigungu = sigungu || ""; st.n = PAGE; }
      box.hidden = !show;
      o.onShow(show);
      if (!show) return;
      if (!box.firstChild) box.innerHTML = `<div class="cq-reco__head"><h2 class="pl-h" id="cq-reco-h">${titleHtml()}</h2><div class="pl-search"><input class="pl-input" type="search" data-reco-q autocomplete="off" placeholder="추천 카페에서 이름 · 동네 · 특징으로 찾기" aria-label="추천 카페에서 찾기" value="${esc(st.q)}"></div></div><div data-reco-body>${bodyHtml()}</div>`;
      if (Array.isArray(data.get(sido))) paint(); else reload();
    }
    function add(id) {
      const x = list().find((y) => y.id === id);
      if (!x || saved(x)) return;
      const c = D().match({ ...x, ext: x.id }), u = JJ.cloud.user && JJ.cloud.user();
      const item = c ? { id: c.id, name: c.name, wish: true } // 이미 있는 카페는 새로 만들지 않음
        : { id: D().newId("cf"), name: x.name, address: x.address, lat: x.lat, lng: x.lng, sido: x.sido, sigungu: x.sigungu, types: x.types, ext: x.id, src: "famous", link: "", reason: "", image: null, wish: true, by: o.me(), byName: (u && u.name) || "", createdAt: new Date().toISOString() };
      try { o.commit([{ coll: "cafes", item }]); JJ.toast("가보고 싶은 카페에 추가했어요."); }
      catch (e) { JJ.toast(e.message || "추가하지 못했어요."); }
    }
    box.addEventListener("input", (e) => { if (e.target.matches("[data-reco-q]")) { st.q = e.target.value.trim(); st.n = PAGE; paint(); } });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if ("recoKind" in s) { st.kind = s.recoKind; st.n = PAGE; paint(); }
      else if ("recoCity" in s) o.setCity(s.recoCity);
      else if ("recoMore" in s) { st.n += PAGE; paint(); }
      else if ("recoReload" in s) reload();
      else if (s.recoAdd) { add(s.recoAdd); const n = box.querySelector(`[data-reco-add="${CSS.escape(s.recoAdd)}"]`); if (n) n.focus({ preventScroll: true }); }
    });
    return { region, update: paint, free() { alive = false; } };
  }

  return { html, mount, has };
})();
