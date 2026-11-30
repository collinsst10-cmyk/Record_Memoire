/**
 * 카페탐방 › 카페 찾기 (2026-11-30, PC 기준)
 * ---------------------------------------------------------
 * 왼쪽 60% 「카페 찾기」(지역 · 이름/키워드 검색 → 결과) | 오른쪽 40% 「선택한 카페」(임시 선택 → 등록 확정)
 *   + 를 누르면 오른쪽에 담기기만 함(저장 안 함). 「등록 확정」을 눌러야 JJ.cafes 에 가보고 싶은 카페(wish)로 저장
 *   검색어 · 지역을 바꿔도, 다른 하위 메뉴에 다녀와도 선택은 남음 (이 페이지를 여는 동안)
 *   결과의 상태: 미선택(+) · 임시 선택(✓) · 등록 완료(등록됨, 다시 담을 수 없음)
 * 검색은 JJ.cafeSearch (네이버 검색 API ↔ 무료 대안). 검색 버튼 · 키워드를 눌렀을 때만 부름
 * 두 목록은 각자 스크롤, 화면 높이에 맞춰 한 화면에 들어옴 (views/cafes.js 가 높이를 맞춤)
 */
window.JJ = window.JJ || {};
JJ.cafeParts = JJ.cafeParts || {};

JJ.cafeParts.find = (function () {
  const D = () => JJ.cafes, Q = () => JJ.cafeQuest, S = () => JJ.cafeSearch;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const KEYWORDS = ["오션뷰 카페", "대형 카페", "베이커리 카페", "디저트 카페", "정원 카페", "한옥 카페", "분위기 좋은 카페", "커피 맛집"];
  const st = { sido: "", sigungu: "", q: "", results: null, note: "", busy: false, picked: [] };

  const existing = (x) => D().match(x);
  const isPicked = (x) => st.picked.some((p) => p.ext === x.ext);
  const stateOf = (x) => { const c = existing(x); return c && c.wish ? "done" : isPicked(x) ? "picked" : "none"; };
  const cities = (sido) => ((JJ.krRegions.list.find((r) => r.name === sido) || {}).cities || []).filter((c) => c !== sido);
  const kind = (x) => Q().typesOf(x).map(Q().typeLabel).join(" · ") || String(x.category || "").split(/[>,]/).pop().trim() || "카페";

  function html() {
    const naver = S().mode() === "naver";
    return `<div class="cq-find" data-find>
      <section class="cq-pane" aria-labelledby="cq-find-h">
        <h1 class="cq-h" id="cq-find-h">카페 찾기</h1>
        <form class="cq-search" data-search novalidate>
          <select class="cq-in" name="sido" aria-label="시 · 도"><option value="">시 · 도</option>${Q().SIDO.map((s) => `<option${s === st.sido ? " selected" : ""}>${s}</option>`).join("")}</select>
          <select class="cq-in" name="sigungu" aria-label="시 · 군 · 구">${cityOptions()}</select>
          <input class="cq-in cq-in--q" name="q" maxlength="40" value="${esc(st.q)}" placeholder="${naver ? "카페 이름 또는 키워드" : "카페 이름"}" aria-label="${naver ? "카페 이름 또는 키워드" : "카페 이름"}" autocomplete="off">
          <button class="cf-btn cf-btn--navy" type="submit">검색</button>
        </form>
        ${naver ? `<div class="cq-keys" role="group" aria-label="키워드로 찾기">${KEYWORDS.map((k) => `<button type="button" data-key="${esc(k)}">${esc(k)}</button>`).join("")}</div>` : ""}
        <p class="cq-note" data-note role="status"></p>
        <ul class="cq-list" data-results role="list" aria-label="검색 결과"></ul>
        <p class="cq-manual"><span>찾는 카페가 없나요?</span><button class="cf-link" type="button" data-add-wish>직접 등록</button></p>
      </section>
      <section class="cq-pane cq-pane--picked" aria-labelledby="cq-pick-h">
        <h2 class="cq-h" id="cq-pick-h">선택한 카페 <small data-count>0</small></h2>
        <ul class="cq-list" data-picked role="list" aria-label="선택한 카페"></ul>
        <div class="cq-confirm"><button class="cf-btn cf-btn--navy" type="button" data-confirm disabled>등록 확정</button></div>
      </section>
    </div>`;
  }
  const cityOptions = () => `<option value="">시 · 군 · 구 전체</option>${cities(st.sido).map((c) => `<option${c === st.sigungu ? " selected" : ""}>${c}</option>`).join("")}`;
  const idle = () => (S().mode() === "naver"
    ? "지역을 고르고 카페 이름이나 키워드로 찾아보세요."
    : "지금은 무료 검색(OpenStreetMap)이라 지도에 올라온 카페만 이름으로 찾을 수 있어요. 없는 카페는 직접 등록해 주세요.");

  function row(x) {
    const s = stateOf(x);
    const btn = s === "done" ? '<span class="cq-tag">등록됨</span>'
      : `<button class="cq-add${s === "picked" ? " is-on" : ""}" type="button" data-pick="${esc(x.ext)}" aria-pressed="${s === "picked"}" aria-label="${esc(x.name)} ${s === "picked" ? "선택 취소" : "선택"}">${s === "picked" ? "✓" : "+"}</button>`;
    return `<li class="cq-row" data-ext="${esc(x.ext)}"><div class="cq-row__text"><strong>${esc(x.name)}</strong><span>${esc([Q().regionText(x), kind(x)].filter(Boolean).join(" · "))}</span><span>${esc(x.address || "주소 정보 없음")}</span></div>${btn}</li>`;
  }
  const pickedRow = (x) => `<li class="cq-row" data-ext="${esc(x.ext)}"><div class="cq-row__text"><strong>${esc(x.name)}</strong><span>${esc([Q().regionText(x), kind(x)].filter(Boolean).join(" · "))}</span><span>${esc(x.address || "주소 정보 없음")}</span></div><button class="cq-add cq-add--x" type="button" data-unpick="${esc(x.ext)}" aria-label="${esc(x.name)} 선택 취소">×</button></li>`;

  function mount(body, ctx) {
    const box = body.querySelector("[data-find]"), $ = (s) => box.querySelector(s);
    const form = $("[data-search]"), results = $("[data-results]"), picked = $("[data-picked]"), note = $("[data-note]"), confirm = $("[data-confirm]");
    let alive = true;
    const swap = (el, fn) => (JJ.motion && JJ.motion.swap ? JJ.motion.swap(el, fn) : fn());

    function paintResults() {
      note.textContent = st.busy ? "카페를 찾고 있어요." : st.note || (st.results ? "" : idle());
      swap(results, () => { results.innerHTML = st.busy || !st.results ? "" : st.results.map(row).join(""); });
    }
    function paintPicked() {
      $("[data-count]").textContent = st.picked.length;
      swap(picked, () => { picked.innerHTML = st.picked.length ? st.picked.map(pickedRow).join("") : '<li class="cq-none">검색 결과에서 + 를 누르면 여기에 모여요.</li>'; });
      confirm.disabled = !st.picked.length;
      confirm.textContent = st.picked.length ? `등록 확정 (${st.picked.length}곳)` : "등록 확정";
    }
    function paint() { paintResults(); paintPicked(); }

    async function search() {
      if (st.busy) return;
      st.sido = form.elements.sido.value; st.sigungu = form.elements.sigungu.value; st.q = form.elements.q.value.trim();
      if (!st.sido && !st.q) { st.note = "지역을 고르거나 카페 이름을 적어 주세요."; paintResults(); return; }
      if (S().mode() === "osm" && !st.q && !st.sigungu) { st.note = "시 · 군 · 구를 고르거나 카페 이름을 적어 주세요."; paintResults(); return; }
      st.busy = true; st.note = "";
      paintResults();
      try {
        const list = await S().find({ sido: st.sido, sigungu: st.sigungu, q: st.q });
        const u = S().usage(), by = S().mode() === "naver" ? "네이버 검색" : "OpenStreetMap 검색";
        st.results = list;
        st.note = list.length ? `${by} 결과 ${list.length}곳` : `${by}에서 찾지 못했어요. 검색어를 바꾸거나 직접 등록해 주세요.`;
        if (u && u.limit && u.used / u.limit >= 0.8) st.note += ` · 오늘 검색 사용량이 얼마 남지 않았어요 (${JJ.num(u.used)} / ${JJ.num(u.limit)})`;
      } catch (e) {
        st.note = e.message || "검색하지 못했어요. 잠시 후 다시 시도해 주세요."; // 한도 · 연결 실패 — 이전 결과와 선택은 그대로
      } finally { st.busy = false; }
      if (alive) paintResults();
    }

    function register() {
      if (!st.picked.length) return;
      const u = JJ.cloud.user && JJ.cloud.user(), now = new Date().toISOString();
      const ops = [], done = [];
      st.picked.forEach((x) => {
        const c = existing(x);
        if (c) { if (!c.wish) ops.push({ coll: "cafes", item: { id: c.id, name: c.name, wish: true } }); done.push(x); return; } // 이미 있는 카페는 새로 만들지 않음
        ops.push({ coll: "cafes", item: { id: D().newId("cf"), name: x.name, address: x.address || "", lat: x.lat, lng: x.lng, sido: x.sido || "", sigungu: x.sigungu || "", category: x.category || "", types: x.types || [], ext: x.ext, src: x.src, link: "", reason: "", image: null, wish: true, by: ctx.me(), byName: (u && u.name) || "", createdAt: now } });
        done.push(x);
      });
      try {
        if (ops.length) ctx.commit(ops);
        st.picked = st.picked.filter((x) => !done.includes(x)); // 등록된 것만 빼고, 실패하면 그대로 둠
        JJ.toast(`카페 ${done.length}곳을 등록했어요.`);
      } catch (e) {
        JJ.toast(e.message || "등록하지 못했어요. 다시 시도해 주세요.");
      }
      paint();
    }

    form.addEventListener("submit", (e) => { e.preventDefault(); search(); });
    form.elements.sido.addEventListener("change", () => { st.sido = form.elements.sido.value; st.sigungu = ""; form.elements.sigungu.innerHTML = cityOptions(); });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.key) { form.elements.q.value = b.dataset.key; search(); }
      else if (b.dataset.pick) {
        const x = (st.results || []).find((r) => r.ext === b.dataset.pick);
        if (!x) return;
        if (isPicked(x)) st.picked = st.picked.filter((p) => p.ext !== x.ext); else st.picked.push(x);
        paint();
      }
      else if (b.dataset.unpick) { st.picked = st.picked.filter((p) => p.ext !== b.dataset.unpick); paint(); }
      else if ("confirm" in b.dataset) register();
    });
    paint();
    return { update: paint, free() { alive = false; } };
  }

  return { html, mount, count: () => st.picked.length };
})();
