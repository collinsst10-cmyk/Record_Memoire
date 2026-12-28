/**
 * 해시 기반 라우터
 * - 빌드 도구·서버 없이 index.html 을 바로 열어도 페이지 이동이 동작합니다.
 * - 각 화면(view)은 { title, nav, render(params) → HTML, mount?(root, params) } 형태입니다.
 * - 나중에 서버/프레임워크로 옮길 때도 라우트 표만 옮기면 됩니다.
 */
window.JJ = window.JJ || {};
JJ.views = JJ.views || {};

JJ.router = (function () {
  const routes = [
    { path: "/",               view: "home" },
    { path: "/memories",       view: "memories" },
    { path: "/memories/:id",   view: "memoryDetail" },
    { path: "/timeline",       view: "timeline" },
    { path: "/albums",         view: "albums" },
    { path: "/albums/:id",     view: "albumDetail" },
    { path: "/story",          view: "story" },
    { path: "/story/:id",      view: "story" },   // 우리의 앨범 — 앨범 하나 (2026-12-05)
    { path: "/us",             view: "us" },      // 우리 사이 — 두 사람 검사 (2026-12-28)
    { path: "/us/:tab",        view: "us" },
    { path: "/maji", view: "maji" },
    { path: "/maji/:tab", view: "maji" },
    { path: "/cafes",          view: "cafes" },
    { path: "/cafes/:tab",     view: "cafes" },
    { path: "/eats",           view: "eats" },
    { path: "/eats/:tab",      view: "eats" },
    { path: "/eats/place/:id", view: "eatPlace" },
    { path: "/knit",           view: "knit" },
    { path: "/knit/:tab",      view: "knit" },
    { path: "/knit/pattern/:id", view: "knitPattern" },
    { path: "/knit/ai/:id",    view: "knitAi" },   // 도안 보기 › AI 추천 도안 하나 (2026-12-22)
    { path: "/knit/:tab/:part", view: "knit" },
    { path: "/family",         view: "family" },
    { path: "/family/:tab",    view: "family" },
    { path: "/family/story/:id", view: "familyStory" },
    { path: "/wedding",        view: "wedding" },
    { path: "/tradition",      view: "tradition" },   // FAMILY TRADITION — 가족 전통 (2026-12-24)
    { path: "/tradition/:tab", view: "tradition" },
    { path: "/diary",          view: "diary" },
    { path: "/diary/:tab",     view: "diary" },
    { path: "/diary/:tab/:part", view: "diary" },   // 달력의 달(2026-12) · 하루 페이지(day/2026-12-05)
    { path: "/wedding/:tab",   view: "wedding" },
    { path: "/trips",          view: "trips" },
    { path: "/schedule",       view: "schedule" },
    { path: "/playroom",       view: "playroom" },   // PLAY › 놀이 공간(게임 고르기, 2026-12-20)
    { path: "/game",           view: "game" },   // 추억 부자 카드 게임 (2026-12-19)
    { path: "/farm",           view: "farm" },       // PLAY › 조안이네 농장(2026-12-22)
    { path: "/jewel",          view: "jewel" },      // PLAY › 주얼 컬렉터(2026-12-22 스플렌더식으로 새로)
    { path: "/play",           view: "capital" },   // PLAY › 캐피탈 딜(예전 MÉMOIRE CAPITAL, 2026-12-19)
    { path: "/play/:game",     view: "capital" },
    { path: "/new",            view: "record" },
    { path: "/admin",          view: "admin" },
    { path: "/admin/:section", view: "admin" },
    { path: "/anniversaries",  view: "admin" },   // 예전 주소 → D-Day 관리
  ];

  function match(pathname) {
    const parts = pathname.split("/").filter(Boolean);
    for (const r of routes) {
      const rp = r.path.split("/").filter(Boolean);
      if (rp.length !== parts.length) continue;
      const params = {};
      const ok = rp.every((seg, i) => {
        if (seg.startsWith(":")) { params[seg.slice(1)] = decodeURIComponent(parts[i]); return true; }
        return seg === parts[i];
      });
      if (ok) return { view: r.view, params };
    }
    return { view: "notFound", params: {} };
  }

  function parseHash() {
    const raw = location.hash.replace(/^#/, "");
    // 예전 형식(#/memories?album=travel)도 그대로 읽음
    if (raw.startsWith("/")) {
      const [path, query] = raw.split("?");
      const q = {};
      new URLSearchParams(query || "").forEach((v, k) => (q[k] = v));
      return { path: path || "/", query: q };
    }
    return fromPlain(raw);
  }

  /* 주소 표기
   * 내부 경로(/memories/jeju-summer?album=travel) ↔ 해시(#memories--jeju-summer---album-travel)
   * 슬래시·물음표 없이 영문·숫자·하이픈만 쓰는 형식이라 어떤 호스팅 환경에서도 주소가 유지됩니다.
   *   경로 구분: "--"   쿼리 시작: "---"   키-값: "-"
   */
  function toPlain(internal) {
    const [path, query] = internal.split("?");
    const segs = path.split("/").filter(Boolean);
    let out = segs.length ? segs.join("--") : "home";
    new URLSearchParams(query || "").forEach((v, k) => { if (v) out += `---${k}-${v}`; });
    return out;
  }
  function fromPlain(raw) {
    if (!raw || raw === "home") return { path: "/", query: {} };
    const [pathPart, ...pairs] = raw.split("---");
    const q = {};
    pairs.forEach((p) => { const i = p.indexOf("-"); if (i > 0) q[p.slice(0, i)] = p.slice(i + 1); });
    return { path: "/" + pathPart.split("--").join("/"), query: q };
  }

  // 화면 코드는 href="#/..." 로 링크를 쓰고, 클릭 시 여기서 평범한 해시로 바꿔 이동
  function interceptLinks() {
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href^="#/"]');
      if (!a) return;
      e.preventDefault();
      go(a.getAttribute("href").slice(1));
    });
  }

  let current = null;
  let cleanup = null;

  let shown = ""; // 지금 보이는 주소
  // 작성 중인 양식이 있으면 JJ.router.hold = { dirty(), saving(), ask() → Promise, drop() } — 다른 메뉴 · 뒤로 가기 전에 확인
  function onHash() {
    const h = api.hold;
    if (!h || location.hash === shown || !(h.saving() || h.dirty())) { render(); return; }
    const want = location.hash;
    history.pushState(history.state, "", location.pathname + location.search + (shown || "#home")); // 주소를 되돌려 두고 물어봄
    if (h.saving()) { JJ.toast("저장하는 중이에요. 잠시만 기다려 주세요."); return; }
    h.ask().then((ok) => { if (!ok) return; h.drop(); location.hash = want; });
  }

  function render() {
    shown = location.hash;
    const { path, query } = parseHash();
    const m = match(path);
    const params = { ...m.params, query };
    const root = document.getElementById("main");

    // 게임 화면은 파일을 받은 뒤에 그림 (lazy.js) — 그동안 다른 메뉴로 갔으면 그리지 않음
    if (JJ.lazy && JJ.lazy.needs(m.view)) {
      const want = shown, slow = setTimeout(() => JJ.toast("게임을 불러오고 있어요."), 600);
      JJ.lazy.load().then(() => { if (location.hash === want) render(); }, (e) => JJ.toast(e.message)).finally(() => clearTimeout(slow));
      return;
    }

    // 이전 화면 → 새 화면을 부드럽게 잇는다(motion.js). 메뉴가 바뀌면 통째로, 같은 메뉴 안에서는 바뀐 요소만
    const full = !!current && current.name !== m.view, fx = JJ.phoneFx, told = fx ? fx.take() : 0; // 휴대폰: 옆에서 들어오는 방향(phone-fx.js)
    const way = !fx || !current ? 0 : told || (full ? fx.way({ view: current.name, path: current.path }, { view: m.view, path }) : 0);
    JJ.motion.swap(root, () => draw(m, params, path, root), { skip: !current, full, way });
  }

  function draw(m, params, path, root) {
    const view = JJ.views[m.view] || JJ.views.notFound;
    if (typeof cleanup === "function") cleanup();
    cleanup = null;

    // 화면에서 데이터가 없을 경우 notFound 로 넘길 수 있도록 null 반환 허용
    let html = view.render(params);
    let active = view;
    if (html == null) { active = JJ.views.notFound; html = active.render(params); }

    root.innerHTML = `<div class="view${m.view === "home" ? "" : " view--internal"}">${html}</div>`;
    const title = typeof active.title === "function" ? active.title(params) : active.title;
    // 탭 제목은 모든 화면에서 「메뉴 이름 — 사이트 이름」
    document.title = title ? `${title} — ${JJ.config.siteName}` : JJ.config.siteName;

    if (active.mount) cleanup = active.mount(root, params) || null;
    // 영역(data-pg-sec)으로 나눈 메뉴 화면은 영역별로 넘겨 보기 (page-deck.js)
    const stopDeck = JJ.pageDeck && JJ.pageDeck(root);
    if (stopDeck) { const own = cleanup; cleanup = () => { stopDeck(); if (typeof own === "function") own(); }; }

    const samePage = current && current.path === path;
    if (!samePage) {
      toTop();
      root.focus({ preventScroll: true });
    }
    current = { path, view: active, name: m.view };
    document.dispatchEvent(new CustomEvent("jj:route", { detail: { view: m.view, nav: active.nav, path } }));
  }

  /* 다른 화면으로 가면 항상 맨 위(첫 영역)에서 시작 (사용자 요청 2026-12-05 「무조건 메뉴의 첫 영역으로」)
   * 아이폰은 스크롤 스냅 · 관성 스크롤 중이면 scrollTo 가 무시되거나 옛 영역 자리로 다시 붙음 →
   * 한 장면 동안 스냅을 끄고 관성을 멈춘 채(overflow) 맨 위로 보낸 뒤, 다음 장면에서 한 번 더 확인하고 되돌림.
   * html 의 인라인 스타일만 바꿔 문서 전체 스타일을 다시 계산하지 않음 */
  let topRaf = 0;
  const touch = window.matchMedia("(pointer: coarse)"); // PC 는 스크롤 막대가 잠깐 사라져 화면이 흔들리므로 관성 멈춤은 터치에서만
  function toTop() {
    const h = document.documentElement;
    if (!topRaf) { h.style.scrollSnapType = "none"; if (touch.matches) h.style.overflow = "hidden"; }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    cancelAnimationFrame(topRaf);
    topRaf = requestAnimationFrame(() => {
      topRaf = 0;
      h.style.overflow = "";
      if (window.scrollY) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      h.style.scrollSnapType = "";
    });
  }

  function go(path) {
    const next = "#" + toPlain(path);
    if (location.hash === next) render();
    else location.hash = next;
  }

  // 새로고침 · 재접속은 항상 HOME 에서 시작 (사용자 요청 2026-11-30). 보던 화면은 이어서 열지 않음
  // 예외: 사이트 안의 링크를 새 탭으로 연 것(예: 「도안 열기」)과 로컬 ?preview 에 주소를 적어 연 것 — 이것도 새로고침하면 HOME
  function startHome() {
    const nav = performance.getEntriesByType("navigation")[0];
    let inside = !JJ.cloud.enabled;
    try { inside = inside || new URL(document.referrer).href.split(/[?#]/)[0] === location.href.split(/[?#]/)[0]; } catch (e) {}
    if (nav && nav.type === "navigate" && inside) return;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }

  function start() {
    startHome();
    interceptLinks();
    // 모달 바깥 클릭 · Esc 는 overlay.js 가 사이트 전체에 공통 적용
    window.addEventListener("hashchange", onHash);
    window.addEventListener("beforeunload", (e) => { if (api.hold && (api.hold.saving() || api.hold.dirty())) { e.preventDefault(); e.returnValue = ""; } });
    render();
  }

  const api = { start, go, render, toPlain, toTop, hold: null }; // toTop: 같은 화면 안에서 하위 메뉴를 바꿀 때도 첫 영역으로(여행계획, v3.20)
  return api;
})();

