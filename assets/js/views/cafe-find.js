/**
 * 카페탐방 › 카페 찾기 (2026-11-30, 자유 검색 2026-12-01 · PC 기준)
 * ---------------------------------------------------------
 * 왼쪽 60% 「카페 찾기」 | 오른쪽 40% 「선택한 카페」(임시 선택 → 등록 확정)
 * 검색 영역: ① 넓은 검색창 + 검색 ② 지역 버튼(전국 · 경남 · 부산 · 울산 · 경북 · 대구 · 다른 지역) ③ 시 · 도를 골랐을 때만 시 · 군 · 구 ④ 추천 · 최근 검색어
 *   지역 · 검색어는 모두 선택 사항 — 전국에서 이름만, 시 · 도만, 검색창에 지역 + 이름 등 자유롭게
 *   지역 순서는 창원 생활권 기준(사용자 지정). 마지막에 고른 지역을 기억(localStorage) · 「초기화」로 전국
 *   추천 검색어는 검색창에 넣어 주기만 함(검색을 돕는 말일 뿐, 그 조건이 확인된 카페라는 뜻이 아님)
 *   + 를 누르면 오른쪽에 담기기만 함(저장 안 함). 「등록 확정」을 눌러야 JJ.cafes 에 가보고 싶은 카페(wish)로 저장
 *   결과의 상태: 미선택(+) · 임시 선택(✓) · 등록 완료(등록됨, 다시 담을 수 없음)
 * 검색은 JJ.cafeSearch (네이버 검색 API ↔ 무료 대안). 검색 버튼 · Enter · 최근 검색어를 눌렀을 때만 부름
 *   실패는 「결과 없음」과 구분해 알림(키 없음 · 인증 실패 · 한도 · 연결). 실패해도 직접 등록 · 선택한 카페는 그대로
 * 추천 카페 자료가 있는 시 · 도(지금은 경남)를 고르면 아래에 추천 카페 카드(cafe-reco.js)
 * 두 칸은 내용만큼만 커지고 화면 높이를 넘으면 목록이 각자 스크롤 (views/cafes.js 가 높이를 맞춤)
 */
window.JJ = window.JJ || {};
JJ.cafeParts = JJ.cafeParts || {};

JJ.cafeParts.find = (function () {
  const D = () => JJ.cafes, Q = () => JJ.cafeQuest, S = () => JJ.cafeSearch;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const MAIN = ["경남", "부산", "울산", "경북", "대구"]; // 버튼으로 바로 고르는 지역
  const OTHER = ["전남", "광주", "전북", "대전", "충남", "충북", "세종", "경기", "서울", "인천", "강원", "제주"]; // 「다른 지역」
  const GYEONGNAM = "창원시 김해시 거제시 진주시 양산시 통영시 밀양시 함안군 창녕군 고성군 사천시 남해군 하동군 의령군 산청군 함양군 거창군 합천군".split(" ");
  const KEYWORDS = ["창원 신상 카페", "부산 오션뷰 카페", "대형 베이커리 카페", "정원 카페", "한옥 카페", "디저트 맛집", "분위기 좋은 카페", "전망 좋은 카페", "감성 카페", "반려동물 동반 카페"];
  const KEY_REGION = "jj.cafes.find.region", KEY_RECENT = "jj.cafes.find.recent", MAX_RECENT = 8;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const saved = read(KEY_REGION, {});
  const st = { sido: Q().SIDO.includes(saved.sido) ? saved.sido : "", sigungu: "", q: "", results: null, note: "", bad: false, busy: false, picked: [] };
  const cities = (sido) => {
    const all = ((JJ.krRegions.list.find((r) => r.name === sido) || {}).cities || []).filter((c) => c !== sido);
    return sido === "경남" ? GYEONGNAM.filter((c) => all.includes(c)).concat(all.filter((c) => !GYEONGNAM.includes(c))) : all;
  };
  if (st.sido && cities(st.sido).includes(saved.sigungu)) st.sigungu = saved.sigungu;
  let recent = read(KEY_RECENT, []).filter((r) => r && (r.q || r.sido)).slice(0, MAX_RECENT);

  const existing = (x) => D().match(x);
  const isPicked = (x) => st.picked.some((p) => p.ext === x.ext);
  const stateOf = (x) => { const c = existing(x); return c && c.wish ? "done" : isPicked(x) ? "picked" : "none"; };
  const kind = (x) => String(x.category || "").split(">").pop().trim() || "카페";
  const naverLink = (x) => JJ.maps.links("naver", { name: x.name, address: x.address, lat: x.lat, lng: x.lng }).place;
  const sameSearch = (a, b) => (a.q || "") === (b.q || "") && (a.sido || "") === (b.sido || "") && (a.sigungu || "") === (b.sigungu || "");
  const recentLabel = (r) => [r.sido, r.sigungu, r.q].filter(Boolean).join(" ");

  function html() {
    return `<div class="cq-find" data-find>
      <section class="cq-pane" aria-labelledby="cq-find-h">
        <h1 class="cq-h" id="cq-find-h">카페 찾기</h1>
        <form class="cq-search" data-search novalidate>
          <input class="cq-in cq-in--q" name="q" maxlength="40" value="${esc(st.q)}" placeholder="카페 이름, 지역, 분위기로 검색" aria-label="카페 이름, 지역, 분위기로 검색" autocomplete="off" enterkeyhint="search">
          <button class="cf-btn cf-btn--navy" type="submit">검색</button>
        </form>
        <div data-scope>${scopeHtml()}</div>
        <div class="cq-keys" role="group" aria-label="추천 검색어">${KEYWORDS.map((k) => `<button type="button" data-key="${esc(k)}">${esc(k)}</button>`).join("")}</div>
        <div data-recent>${recentHtml()}</div>
        <p class="cq-note" data-note role="status"></p>
        <ul class="cq-list" data-results role="list" aria-label="검색 결과"></ul>
        <p class="cq-manual"><span>찾는 카페가 없나요?</span><button class="cf-link" type="button" data-add-wish>직접 등록</button></p>
      </section>
      <section class="cq-pane cq-pane--picked" aria-labelledby="cq-pick-h">
        <h2 class="cq-h" id="cq-pick-h">선택한 카페 <small data-count>0</small></h2>
        <ul class="cq-list" data-picked role="list" aria-label="선택한 카페"></ul>
        <div class="cq-confirm"><button class="cf-btn cf-btn--navy" type="button" data-confirm disabled>등록 확정</button></div>
      </section>
    </div>${JJ.cafeParts.reco.html()}`;
  }
  // 지역 버튼 줄 + (시 · 도를 골랐을 때만) 시 · 군 · 구 줄
  function scopeHtml() {
    const other = OTHER.includes(st.sido);
    const btn = (v, l) => `<button type="button" data-sido="${v}" aria-pressed="${st.sido === v}">${l}</button>`;
    return `<div class="cq-scope" role="group" aria-label="검색 지역">
        ${btn("", "전국")}${MAIN.map((s) => btn(s, s)).join("")}
        <select class="cq-scope__more${other ? " is-on" : ""}" data-sido-more aria-label="다른 지역"><option value="">다른 지역</option>${OTHER.map((s) => `<option${s === st.sido ? " selected" : ""}>${s}</option>`).join("")}</select>
        ${st.sido || st.q || st.results ? '<button class="cf-link cq-scope__reset" type="button" data-reset>초기화</button>' : ""}
      </div>
      ${st.sido && cities(st.sido).length ? `<div class="cq-scope cq-scope--sub"><select class="cq-scope__more${st.sigungu ? " is-on" : ""}" data-sigungu aria-label="${st.sido} 시 · 군 · 구"><option value="">시 · 군 전체</option>${cities(st.sido).map((c) => `<option${c === st.sigungu ? " selected" : ""}>${c}</option>`).join("")}</select></div>` : ""}`;
  }
  function recentHtml() {
    if (!recent.length) return "";
    return `<div class="cq-recent" role="group" aria-label="최근 검색어"><span>최근</span>${recent.map((r, i) => `<span class="cq-recent__item"><button type="button" data-recent-go="${i}">${esc(recentLabel(r))}</button><button type="button" data-recent-del="${i}" aria-label="${esc(recentLabel(r))} 삭제">×</button></span>`).join("")}<button class="cf-link" type="button" data-recent-clear>전체 삭제</button></div>`;
  }
  const idle = () => (S().mode() === "naver"
    ? "카페 이름이나 지역, 분위기로 찾아보세요."
    : "네이버 검색 키가 등록되지 않아 무료 검색(OpenStreetMap)으로 찾아요. 지도에 올라온 카페만 이름으로 찾을 수 있고, 분위기 · 특징 검색은 되지 않아요.");
  const ERR = {
    nokey: "네이버 검색 키가 아직 등록되지 않았어요.",
    auth: "네이버 검색 API 인증에 실패했어요. NAVER API HUB 의 인증 정보(Client ID · Secret)를 확인해 주세요.",
    network: "연결하지 못했어요. 인터넷 연결을 확인하고 다시 검색해 주세요.",
  };

  const text = (x) => `<div class="cq-row__text"><strong>${esc(x.name)}</strong><span>${esc(x.address || "주소 정보 없음")}</span><span class="cq-row__sub">${esc(kind(x))}<a class="cf-link" href="${esc(naverLink(x))}" target="_blank" rel="noopener">네이버 지도에서 보기</a></span></div>`;
  function row(x) {
    const s = stateOf(x);
    const btn = s === "done" ? '<span class="cq-tag">등록됨</span>'
      : `<button class="cq-add${s === "picked" ? " is-on" : ""}" type="button" data-pick="${esc(x.ext)}" aria-pressed="${s === "picked"}" aria-label="${esc(x.name)} ${s === "picked" ? "선택 취소" : "선택"}">${s === "picked" ? "✓" : "+"}</button>`;
    return `<li class="cq-row" data-ext="${esc(x.ext)}">${text(x)}${btn}</li>`;
  }
  const pickedRow = (x) => `<li class="cq-row" data-ext="${esc(x.ext)}">${text(x)}<button class="cq-add cq-add--x" type="button" data-unpick="${esc(x.ext)}" aria-label="${esc(x.name)} 선택 취소">×</button></li>`;
  const loading = '<li class="cq-row cq-row--load" aria-hidden="true"><div class="cq-row__text"><i></i><i></i><i></i></div></li>'.repeat(3);

  function mount(body, ctx) {
    const box = body.querySelector("[data-find]"), $ = (s) => box.querySelector(s);
    const form = $("[data-search]"), results = $("[data-results]"), picked = $("[data-picked]"), note = $("[data-note]"), confirm = $("[data-confirm]"), scope = $("[data-scope]"), recentEl = $("[data-recent]");
    let alive = true;
    const reco = JJ.cafeParts.reco.mount(body.querySelector("[data-reco]"), {
      me: ctx.me, commit: ctx.commit, setCity: (c) => setRegion(st.sido, c),
      onShow: (on) => { box.classList.toggle("cq-find--reco", on); if (ctx.fit) ctx.fit(); }, // 추천 카드가 보이게 위의 두 칸은 내용만큼만
    });
    const swap = (el, fn) => (JJ.motion && JJ.motion.swap ? JJ.motion.swap(el, fn) : fn());
    const resize = (el, fn) => (JJ.motion && JJ.motion.resize ? JJ.motion.resize(el, fn) : fn());

    function paintResults() {
      note.textContent = st.busy ? "카페를 찾고 있어요." : st.note || (st.results ? "" : idle());
      note.classList.toggle("is-bad", !st.busy && st.bad);
      swap(results, () => { results.innerHTML = st.busy ? loading : (st.results || []).map(row).join(""); });
    }
    function paintPicked() {
      $("[data-count]").textContent = st.picked.length;
      swap(picked, () => { picked.innerHTML = st.picked.length ? st.picked.map(pickedRow).join("") : '<li class="cq-none">검색 결과에서 + 를 누르면 여기에 모여요.</li>'; });
      confirm.disabled = !st.picked.length;
      confirm.textContent = st.picked.length ? `등록 확정 (${st.picked.length}곳)` : "등록 확정";
    }
    const paintScope = () => { const l = scope.querySelector(".cq-scope"), at = l ? l.scrollLeft : 0; resize(scope.parentElement, () => { scope.innerHTML = scopeHtml(); }); const n = scope.querySelector(".cq-scope"); if (n) n.scrollLeft = at; }; // 폰: 옆으로 민 자리 그대로
    const paintRecent = () => resize(recentEl.parentElement, () => { recentEl.innerHTML = recentHtml(); });
    function paint() { paintResults(); paintPicked(); }

    function setRegion(sido, sigungu) {
      st.sido = sido; st.sigungu = sigungu || "";
      write(KEY_REGION, { sido: st.sido, sigungu: st.sigungu }); // 마지막에 고른 지역을 기억
      paintScope();
      reco.region(st.sido, st.sigungu);
    }
    function remember() {
      const now = { q: st.q, sido: st.sido, sigungu: st.sigungu };
      recent = [now].concat(recent.filter((r) => !sameSearch(r, now))).slice(0, MAX_RECENT);
      write(KEY_RECENT, recent);
      paintRecent();
    }

    async function search() {
      if (st.busy) return;
      st.q = form.elements.q.value.trim();
      st.bad = false;
      if (!st.sido && !st.q) { st.note = "카페 이름을 적거나 지역을 골라 주세요."; st.results = null; paintResults(); form.elements.q.focus(); return; }
      st.busy = true; st.note = "";
      paintResults();
      try {
        const list = await S().find({ sido: st.sido, sigungu: st.sigungu, q: st.q });
        const u = S().usage(), by = S().mode() === "naver" ? "네이버 검색" : "OpenStreetMap 검색";
        st.results = list;
        st.note = list.length ? `${by} 결과 ${list.length}곳` : `${by}에서 찾지 못했어요. 검색어나 지역을 바꾸거나 직접 등록해 주세요.`;
        if (list.length && S().mode() === "naver") st.note += " · 더 찾으려면 검색어나 지역을 바꿔 보세요"; // 네이버는 한 번에 10곳까지만 줌
        if (u && u.limit && Math.max(u.used / u.limit, (u.month || 0) / (u.monthLimit || Infinity)) >= 0.8) st.note += ` · 검색 사용량이 얼마 남지 않았어요 (오늘 ${JJ.num(u.used)} / ${JJ.num(u.limit)})`;
        if (list.length) remember(); // 찾은 검색만 최근 검색어로
      } catch (e) {
        // 연결 · 인증 · 한도 문제는 「결과 없음」과 구분. 이전 결과와 선택은 그대로 둠
        st.bad = true;
        st.note = `${ERR[e.code] || e.message || "검색하지 못했어요. 잠시 후 다시 시도해 주세요."} 직접 등록과 기록은 그대로 쓸 수 있어요.`;
      } finally { st.busy = false; }
      if (alive) { paintResults(); paintScope(); }
    }

    function register() {
      if (!st.picked.length) return;
      const u = JJ.cloud.user && JJ.cloud.user(), now = new Date().toISOString();
      const ops = [], done = [];
      st.picked.forEach((x) => {
        const c = existing(x);
        if (c) { if (!c.wish) ops.push({ coll: "cafes", item: { id: c.id, name: c.name, wish: true } }); done.push(x); return; } // 이미 있는 카페는 새로 만들지 않음
        ops.push({ coll: "cafes", item: { id: D().newId("cf"), name: x.name, address: x.address || "", jibun: x.jibun || "", lat: x.lat, lng: x.lng, sido: x.sido || "", sigungu: x.sigungu || "", category: x.category || "", types: x.types || [], ext: x.ext, src: x.src, link: x.link || "", reason: "", image: null, wish: true, by: ctx.me(), byName: (u && u.name) || "", createdAt: now } });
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

    form.addEventListener("submit", (e) => { e.preventDefault(); if (window.matchMedia("(hover: none)").matches) form.elements.q.blur(); search(); }); // 검색 버튼 · Enter
    box.addEventListener("change", (e) => {
      const t = e.target;
      if (t.matches("[data-sido-more]")) { if (t.value) setRegion(t.value); else paintScope(); }
      else if (t.matches("[data-sigungu]")) setRegion(st.sido, t.value);
    });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const s = b.dataset;
      if ("sido" in s) setRegion(s.sido);
      else if ("reset" in s) { form.elements.q.value = ""; st.q = ""; st.results = null; st.note = ""; st.bad = false; setRegion(""); paintResults(); form.elements.q.focus(); }
      else if (s.key) { form.elements.q.value = s.key; form.elements.q.focus(); } // 넣어 주기만 — Enter · 검색을 눌러야 찾음
      else if (s.recentGo) { const r = recent[Number(s.recentGo)]; if (!r) return; form.elements.q.value = r.q || ""; setRegion(Q().SIDO.includes(r.sido) ? r.sido : "", r.sigungu); search(); }
      else if (s.recentDel) { recent.splice(Number(s.recentDel), 1); write(KEY_RECENT, recent); paintRecent(); }
      else if ("recentClear" in s) { recent = []; write(KEY_RECENT, recent); paintRecent(); }
      else if (s.pick) {
        const x = (st.results || []).find((r) => r.ext === s.pick);
        if (!x) return;
        if (isPicked(x)) st.picked = st.picked.filter((p) => p.ext !== x.ext); else st.picked.push(x);
        paint();
      }
      else if (s.unpick) { st.picked = st.picked.filter((p) => p.ext !== s.unpick); paint(); }
      else if ("confirm" in s) register();
    });
    paint();
    reco.region(st.sido, st.sigungu);
    if (!window.matchMedia("(max-width: 880px), (hover: none)").matches) form.elements.q.focus({ preventScroll: true }); // 들어오자마자 검색할 수 있게 (폰은 키보드가 화면을 가리지 않게 제외)
    return { update() { paint(); reco.update(); }, free() { alive = false; reco.free(); } };
  }

  return { html, mount, count: () => st.picked.length };
})();
