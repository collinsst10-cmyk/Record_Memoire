/**
 * 클라우드 연결 — 구글 로그인 + Apps Script(구글 드라이브) 통신
 * ---------------------------------------------------------
 * cloud-config.js 의 clientId / scriptUrl 이 채워져 있을 때만 켜집니다.
 * 켜지면:
 *   1) 구글 로그인 전에는 어떤 기록도 보이지 않습니다.
 *   2) 로그인 후 드라이브의 memories.json 을 불러와 JJ.data.memories 를 채웁니다.
 *   3) 사진은 필요한 것만 그때그때 불러옵니다 (img[data-drive-id]).
 * 꺼져 있으면 data.js 의 예시 데이터로 화면만 보여주는 미리보기 모드입니다.
 */
window.JJ = window.JJ || {};

JJ.cloud = (function () {
  const cfg = window.JJ_CLOUD || {};
  // 개발용: 이 PC(localhost)에서 주소 끝에 ?preview 를 붙이면 로그인 없이 예시 데이터로 디자인 확인
  const localPreview = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("preview");
  const enabled = !!(cfg.clientId && cfg.scriptUrl) && !localPreview;
  const TOKEN_KEY = "jj.idToken";
  const TONES = { travel: "sea", date: "clay", daily: "stone", anniversary: "dusk" };

  let token = null;
  let user = null;

  /* ---------- 토큰 ---------- */
  function decodeJwt(jwt) {
    try {
      const b64 = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return null;
    }
  }
  function isFresh(jwt) {
    const p = jwt && decodeJwt(jwt);
    return !!(p && p.exp && p.exp * 1000 > Date.now() + 2 * 60 * 1000);
  }
  function storeToken(jwt) {
    token = jwt;
    const p = decodeJwt(jwt) || {};
    user = { email: p.email || "", name: p.name || p.email || "", picture: p.picture || "" };
    try { localStorage.setItem(TOKEN_KEY, jwt); } catch (e) {}
  }
  function clearToken() {
    token = null;
    user = null;
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
  }
  function restoreToken() {
    let t = null;
    try { t = localStorage.getItem(TOKEN_KEY); } catch (e) {}
    if (t && isFresh(t)) { storeToken(t); return true; }
    const expired = Boolean(t && decodeJwt(t)?.exp * 1000 <= Date.now());
    clearToken();
    return expired ? "expired" : false;
  }

  /* ---------- 서버 호출 ---------- */
  // onBytes(받은 바이트): 큰 응답을 받는 동안의 진행 (조안코안 사진등록의 원본 받기)
  async function api(action, payload, onBytes, again) {
    // 게임 중(keepAlive)이면 로그인 덮개를 띄우기 전에 구글에 조용히 새 표를 먼저 받아 봄
    if ((!token || !isFresh(token)) && !(keepers && token && (await renew(true)))) {
      const expired = token && decodeJwt(token)?.exp * 1000 <= Date.now();
      await signIn(expired ? "expired" : "reauth");
    }
    let res;
    try {
      // text/plain 으로 보내야 브라우저 사전 확인(CORS preflight) 없이 Apps Script 에 도달합니다.
      res = await fetch(cfg.scriptUrl, { method: "POST", body: JSON.stringify({ action, token, payload: payload || {} }) });
    } catch (e) {
      throw codedError("network", "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
    }
    if (!res.ok) throw codedError("network", `서버 응답 오류 (${res.status})`);
    let data;
    try { data = onBytes && res.body ? await readJson(res, onBytes) : await res.json(); } catch (e) {
      throw codedError("server_error", "서버 응답을 읽을 수 없어요. Apps Script 배포 설정(액세스: 모든 사용자)을 확인해 주세요.");
    }
    if (!data.ok) {
      // 서버가 표를 받지 않았는데 게임 중이면: 조용히 새 표를 받아 한 번만 다시 보냄
      if (data.code === "auth" && keepers && !again && (await renew(true))) return api(action, payload, onBytes, true);
      if (data.code === "auth") clearToken();
      throw codedError(data.code, data.error || "요청을 처리하지 못했어요.");
    }
    return data;
  }
  async function readJson(res, onBytes) {
    const r = res.body.getReader(), parts = [];
    for (let n = 0; ;) {
      const { done, value } = await r.read();
      if (done) break;
      parts.push(value);
      onBytes((n += value.length));
    }
    return JSON.parse(await new Blob(parts).text());
  }
  function codedError(code, message) {
    const e = new Error(message);
    e.code = code;
    return e;
  }

  /* ---------- 구글 로그인 (Google Identity Services) ---------- */
  let gisPromise = null;
  let gisReady = false;
  let pendingResolve = null;
  let signInRequest = null;

  function loadGis() {
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client?hl=ko";
      s.async = true;
      s.onload = resolve;
      s.onerror = () => { gisPromise = null; reject(codedError("network", "구글 로그인 도구를 불러오지 못했어요.")); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }

  function initGis() {
    if (gisReady) return;
    google.accounts.id.initialize({
      client_id: cfg.clientId,
      auto_select: true,
      cancel_on_tap_outside: false,
      use_fedcm_for_prompt: true,
      callback: (resp) => {
        if (!resp.credential) return;
        if (!pendingResolve && (quietResolve || keepers)) { quietDone(resp.credential); return; }   // 게임 중 조용히 받은 새 표(늦게 와도)
        if (!pendingResolve) return;
        if (booting) renderGate({ loading: "계정을 확인하고 있어요." });
        storeToken(resp.credential);
        if (pendingResolve) { const r = pendingResolve; pendingResolve = null; r(resp.credential); }
      },
    });
    gisReady = true;
  }

  /* ---------- 게임 중 로그인 이어 가기 (2026-12-20 v6.5.1 사용자 「게임 도중에 로그인이 끊기는건 막아줘」) ----------
   * 구글 로그인 표(ID 토큰)는 1시간이면 끝나서, 그 뒤 첫 서버 요청에서 로그인 덮개가 경기 화면을 가렸음.
   * 캐피탈 딜 화면이 열려 있는 동안만(keepAlive): 끝나기 10분 전 · 화면을 다시 켰을 때 구글 자동 로그인으로 조용히 새 표를 받음.
   * 같은 계정의 표만 받음. 조용히 못 받으면 예전처럼 요청할 때 로그인 덮개. 표의 수명은 늘리지 않음(구글이 준 1시간 그대로). */
  let keepers = 0, keepT = 0, renewing = null, renewTried = 0, quietResolve = null;
  function quietDone(credential) {
    const r = quietResolve || (() => {});
    quietResolve = null;
    const p = decodeJwt(credential);
    if (!user || !p || String(p.email || "").toLowerCase() !== String(user.email || "").toLowerCase()) { r(false); return; }   // 다른 계정이면 바꾸지 않음
    storeToken(credential);
    r(true);
    if (!renewing) keepSoon();
  }
  function renew(now) {
    if (renewing) return renewing;
    if (!enabled || !token || signInRequest || document.hidden) return Promise.resolve(false);
    if (!now && Date.now() - renewTried < 3 * 60 * 1000) return Promise.resolve(false);   // 실패한 뒤 3분은 다시 묻지 않음
    renewTried = Date.now();
    renewing = (async () => {
      try { await loadGis(); initGis(); } catch (e) { return false; }
      return new Promise((resolve) => {
        const t = setTimeout(() => { if (quietResolve === done) quietResolve = null; resolve(false); }, 8000);
        function done(ok) { clearTimeout(t); resolve(ok); }
        quietResolve = done;
        try { google.accounts.id.prompt(); } catch (e) { quietResolve = null; done(false); }
      });
    })().then((ok) => { renewing = null; if (ok) { renewTried = 0; keepSoon(); } return ok; });   // 실패하면 다시 켜거나 요청할 때만 또 시도(창을 거듭 띄우지 않게)
    return renewing;
  }
  function keepSoon() {
    clearTimeout(keepT);
    if (!keepers || !token) return;
    const p = decodeJwt(token), left = p && p.exp ? p.exp * 1000 - Date.now() : 0;
    const wait = Math.max(left - 10 * 60 * 1000, 1000);
    keepT = setTimeout(() => { if (keepers) renew(false); }, wait);
  }
  document.addEventListener("visibilitychange", () => { if (keepers && !document.hidden) keepSoon(); });
  function keepAlive(on) {
    keepers = Math.max(0, keepers + (on ? 1 : -1));
    if (keepers) keepSoon(); else clearTimeout(keepT);
  }

  // 눈에 보이는 버튼은 우리 화면(.gate__google)이 그리고, 구글이 만든 진짜 버튼을 그 위에 투명하게 겹침.
  // 누르는 것은 항상 구글 버튼이라 인증 과정은 그대로이고, 이름 · 이메일이 든 「○○ 계정 사용」 모양도 화면에 나오지 않음
  const GSI_MIN = 200, GSI_MAX = 400;   // 구글이 받아 주는 버튼 너비
  const GOOGLE_LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

  // 로그인 화면(덮개)을 띄우고, 로그인되면 덮개를 닫고 resolve
  // 작성 중이던 화면은 덮개 아래에 그대로 남아 있어 내용이 사라지지 않습니다.
  function signIn(notice) {
    if (signInRequest) return signInRequest;
    signInRequest = new Promise((resolve) => { pendingResolve = resolve; }).then((credential) => {
      signInRequest = null;
      if (!booting) hideGate();
      return credential;
    });

    async function showButton() {
      renderGate({ loading: "Google 로그인을 준비하고 있어요.", notice });
      try {
        await loadGis();
        initGis();
        renderGate({ notice });
        const button = document.getElementById("gsi-button");
        let width = 0;
        const fitButton = () => {
          const available = Math.max(GSI_MIN, Math.min(GSI_MAX, Math.floor(button.clientWidth)));
          if (!button.clientWidth || available === width) return;
          width = available;
          button.replaceChildren();
          google.accounts.id.renderButton(button, {
            theme: "outline", size: "large", shape: "pill", text: "signin_with", locale: "ko", width: String(width),
          });
        };
        fitButton();
        gateButtonObserver = new ResizeObserver(fitButton);
        gateButtonObserver.observe(button);
        google.accounts.id.prompt();
      } catch (e) {
        renderGate({ notice: "google", retry: true });
        document.querySelector("[data-retry]").addEventListener("click", showButton, { once: true });
      }
    }

    showButton();
    return signInRequest;
  }

  function signOut() {
    clearTimeout(resaveT);
    dropSaved();
    const cleanKnit = JJ.knitDoc?.clearCache(user?.email?.toLowerCase());
    clearToken();
    try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) {}
    location.hash = "";
    // 이 브라우저에 남겨 둔 사진도 지움 (함께 쓰는 기기에서 다른 사람이 보지 않게)
    Promise.allSettled([disk.clear(), cleanKnit]).then(() => location.reload());
  }

  // 같은 기기의 다른 탭과 미리보기에도 계정 캐시 정리를 전파
  window.addEventListener("storage", (event) => {
    if (event.key === TOKEN_KEY && !event.newValue && user?.email) JJ.knitDoc?.clearCache(user.email.toLowerCase());
  });

  /* ---------- 잠금 화면 ---------- */
  let booting = false;
  let gateButtonObserver;
  let themeBefore = null;   // 덮개를 닫을 때 되돌릴 상태 표시줄 색
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function stopGateButtonObserver() {
    gateButtonObserver?.disconnect();
    gateButtonObserver = null;
  }

  function hideGate() {
    stopGateButtonObserver();
    const el = document.getElementById("gate");
    document.body.classList.remove("is-locked");
    if (themeMeta && themeBefore !== null) { themeMeta.content = themeBefore; themeBefore = null; }
    if (!el) return;

    // 다시 잠기는 경우에도 이전 덮개가 새 접속 화면을 가로막지 않게 합니다.
    el.inert = true;
    el.querySelector("#gate-title").removeAttribute("id");
    el.querySelector("#gate-description").removeAttribute("id");
    el.removeAttribute("id");
    el.classList.add("is-leaving");
    const fade = el.getAnimations?.()[0];
    if (fade) fade.finished.then(() => el.remove(), () => el.remove());
    else el.remove();
  }

  const GATE_NOTICES = {
    expired: "로그인 시간이 지났어요. 다시 로그인해 주세요.",
    reauth: "계정을 다시 확인해 주세요.",
    forbidden: "접근 권한이 없는 계정이에요. 등록된 Google 계정으로 로그인해 주세요.",
    google: "Google 로그인을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
    network: "인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
    unavailable: "기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
  };

  function renderGate({ loading, notice, retry, switchAccount } = {}) {
    stopGateButtonObserver();
    document.body.classList.add("is-locked");
    if (themeMeta && themeBefore === null) { themeBefore = themeMeta.content; themeMeta.content = "#31588F"; }   // 하늘 맨 위 색
    let el = document.getElementById("gate");
    if (!el) {
      el = document.createElement("div");
      el.id = "gate";
      el.className = "gate-overlay";
      // 하늘은 그림, 구름만 영상. 안내 글을 다시 그려도 구름이 끊기지 않게 한 번만 넣음
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const sky = `assets/img/login/sky-${matchMedia("(orientation: portrait)").matches ? "tall" : "wide"}`;
      el.innerHTML = `
        <div class="gate__sky" aria-hidden="true">
          <div class="gate__stage">
            <img src="${sky}.webp" alt="">
            <video muted loop playsinline disablepictureinpicture tabindex="-1" ${still ? 'preload="none"' : "autoplay"}><source src="${sky}.mp4" type="video/mp4"></video>
          </div>
        </div>
        <div class="gate-host"></div>`;
      document.body.appendChild(el);
    }
    const message = GATE_NOTICES[notice];
    const messageRole = notice === "expired" || notice === "reauth" ? "status" : "alert";
    // 줄은 문장 사이에서만 바뀜
    const lines = (message || "").replace(/\. /g, ".\n").split("\n").map((t) => `<span>${JJ.esc(t)}</span>`).join(" ");
    el.querySelector(".gate-host").innerHTML = `
      <section class="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-description">
        <div class="gate__brand">
          <p class="gate__names" id="gate-description" lang="en">${JJ.esc(JJ.config.peopleEn.join(" & "))}</p>
          <h1 class="gate__title" id="gate-title" lang="fr" tabindex="-1"><img src="assets/img/brand/memoire-light.svg?v=20261224" alt="Mémoire" width="1474" height="290"></h1>
        </div>
        <div class="gate__auth">
          ${message ? `<p class="gate__msg" role="${messageRole}">${lines}</p>` : ""}
          ${loading ? `<div class="gate__loading" role="status"><span class="gate__spinner" aria-hidden="true"></span><span>${JJ.esc(loading)}</span></div>`
            : retry ? '<button class="gate__action" type="button" data-retry>다시 시도</button>'
            : switchAccount ? '<button class="gate__action" type="button" data-switch>다른 계정으로 로그인</button>'
            : `<div class="gate__google"><span class="gate__google-face" aria-hidden="true">${GOOGLE_LOGO}<span>Google 계정으로 로그인</span></span><div id="gsi-button" class="gate__gsi"></div></div>`}
        </div>
        <p class="gate__ver" lang="en">${JJ.esc(JJ.config.siteName)} · v${JJ.esc(JJ.config.version)}</p>
      </section>`;
    if (!loading) el.querySelector("#gate-title").focus({ preventScroll: true });
  }

  /* ---------- 데이터 ---------- */
  function normalize(m) {
    const photos = Array.isArray(m.photos) ? m.photos.filter((p) => p && p.id) : [];
    const story = Array.isArray(m.story) ? m.story : String(m.story || "").split(/\n+/).filter(Boolean);
    return {
      ...m,
      story,
      excerpt: m.excerpt || story[0] || "",
      photos,
      photoCount: photos.length,
      tone: m.tone || TONES[m.album] || "sand",
    };
  }
  function upsertLocal(m) {
    const n = normalize(m);
    const list = JJ.data.memories;
    const i = list.findIndex((x) => x.id === n.id);
    if (i >= 0) list[i] = n; else list.push(n);
    return n;
  }

  /* ---------- 지난번 기록 먼저 보여 주기 (2026-12-26 사용자 「접속이 점점 느려지는듯」) ----------
   * 추억 목록 · 설정을 이 브라우저에 한 벌 남겨, 다음 접속은 서버를 기다리지 않고 바로 연 뒤 뒤에서 새로 받음.
   * 로그인 잠금은 그대로: 유효한 로그인이 있고 그 이메일의 사본일 때만 씀. 다른 계정으로 로그인 · 로그아웃 · 권한 없음이면 지움. */
  const SAVED_KEY = "jj.saved";
  function dropSaved() { try { localStorage.removeItem(SAVED_KEY); } catch (e) {} }
  function readSaved() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED_KEY) || "null");
      if (s && user?.email && s.email === user.email && Array.isArray(s.data?.memories) && s.data.settings) return s.data;
    } catch (e) {}
    dropSaved();
    return null;
  }
  // 받는 사이에 로그아웃했거나(다른 탭 포함) 계정이 바뀌었으면 남기지 않음
  function writeSaved(email, data) {
    try {
      if (!email || user?.email !== email || !localStorage.getItem(TOKEN_KEY)) return;
      localStorage.setItem(SAVED_KEY, JSON.stringify({ email, data }));
    } catch (e) { dropSaved(); }
  }
  // 이번 접속에서 고친 것도 사본에 반영 — 다음에 열 때 방금 남긴 기록이 잠깐 사라져 보이지 않게
  let resaveT = 0;
  function resaveSoon() {
    clearTimeout(resaveT);
    resaveT = setTimeout(() => {
      try { if (!user || !localStorage.getItem(SAVED_KEY)) return; } catch (e) { return; }
      const data = readSaved();
      if (!data) return;
      data.memories = JJ.data.memories;
      Object.assign(data.settings, { events: JJ.events.all(), anniversaries: JJ.anniv.all(), trips: JJ.trips.all() });
      writeSaved(user.email, data);
    }, 300);
  }

  // 추억 목록 + 설정(기념일 · 일정 · 여행 · 대문 사진)을 한 번에. 'boot' 를 모르는 예전 서버면 두 번에 나눠 받음
  async function fetchAll() {
    try {
      const d = await api("boot");
      return { ...d, settings: d.settings || {} };
    } catch (e) {
      if (e.code !== "bad_request") throw e;
      const [pre, d] = await Promise.all([api("settings"), api("list")]);
      return { ...pre, settings: pre.settings || {}, memories: d.memories };
    }
  }

  // 받은(또는 남겨 둔) 기록으로 화면을 엶
  async function open(data, old) {
    JJ.data.memories = data.memories.map(normalize);
    JJ.cover.load(data);
    if (old) {
      JJ.anniv.showSaved(data.settings.anniversaries);
      JJ.trips.showSaved(data.settings.trips);
    } else {
      await JJ.anniv.attachCloud(api, data);
      await JJ.trips.attachCloud(api, data);
    }
    const events = JJ.events.attachCloud(api, data);
    if (!old) await events;
    // 나머지 메뉴는 기다리지 않고 뒤에서 불러옴
    ["travel", "cafes", "gplaces", "family", "diary", "us", "gallery", "tradition", "wedding", "photoBox", "knit"].forEach((k) => JJ[k].attachCloud(api, data));
    ["jj:events", "jj:anniv", "jj:trips"].forEach((n) => document.addEventListener(n, resaveSoon));
    booting = false;
    hideGate();
    document.dispatchEvent(new CustomEvent("jj:auth", { detail: { user } }));
  }

  // 지난번 기록으로 연 뒤 새 기록을 받아 바꿔 끼움. 연결이 안 되면 될 때까지 가끔 다시 시도
  let memSeq = 0;   // 추억을 저장 · 삭제할 때마다 커짐
  let viewName = "";
  document.addEventListener("jj:route", (e) => { viewName = e.detail.view; });
  const VERSION = /Version$|^cafeSearch$/;
  const versions = (d) => JSON.stringify(Object.keys(d).filter((k) => VERSION.test(k)).sort().map((k) => [k, d[k]]));
  const busyHere = () => document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") || JJ.router.hold;
  async function catchUp(old) {
    const email = user.email;
    let told = false;
    for (let wait = 5000; ; wait = Math.min(wait * 2, 60000)) {
      const mem = memSeq, sent = JJ.events.sent();
      let data;
      try { data = await fetchAll(); } catch (e) {
        if (e.code === "forbidden") { dropSaved(); clearToken(); location.reload(); return; }
        if (e.code === "auth") {
          await signIn("reauth");
        } else {
          if (!told) { told = true; JJ.toast("지난번 기록을 보여 드리고 있어요. 연결되면 새로 불러올게요."); }
          await new Promise((r) => setTimeout(r, wait));
        }
        if (user && user.email !== email) { dropSaved(); location.reload(); return; }
        continue;
      }
      if (user?.email !== email) { dropSaved(); location.reload(); return; }   // 받는 사이 다른 계정으로 로그인함
      if (mem !== memSeq) { wait = 2500; continue; }   // 받는 사이 추억을 저장 · 삭제함 → 받은 목록이 옛것일 수 있음
      writeSaved(email, data);
      // 서버가 새 기능을 갖췄으면 저장소들을 처음부터 다시 붙임 (사본을 새로 남겼으므로 바로 열림)
      if (versions(data) !== versions(old) && !busyHere()) { location.reload(); return; }
      const look = () => JSON.stringify([JJ.data.memories, JJ.anniv.all(), JJ.trips.all()]);
      const before = look(), cover = JSON.stringify(old.settings.cover);
      JJ.data.memories = data.memories.map(normalize);
      JJ.cover.load(data);
      await JJ.anniv.attachCloud(api, data);
      await JJ.trips.attachCloud(api, data);
      JJ.events.fresh(data, sent);   // 일정 화면은 jj:events 를 듣고 스스로 다시 그림
      resaveSoon();
      const changed = before !== look() || cover !== JSON.stringify(data.settings.cover);
      if (changed && FRESH_VIEWS.includes(viewName) && !busyHere()) JJ.router.render();
      return;
    }
  }
  // 새 기록이 오면 다시 그릴 화면 — 이 기록을 보여 주는 화면만(쓰던 양식 · 게임은 건드리지 않음)
  const FRESH_VIEWS = ["home", "memories", "memoryDetail", "timeline", "albums", "albumDetail", "trips"];

  async function boot() {
    if (!enabled) return;
    booting = true;
    // 예시 데이터는 로그인 전에도 절대 보이지 않도록 먼저 비움
    JJ.data.memories = [];
    JJ.data.moments = [];
    const restored = restoreToken();
    if (restored !== true) await signIn(restored || undefined);
    for (;;) {
      try {
        const saved = readSaved();
        if (saved) { await open(saved, true); catchUp(saved); return; }
        renderGate({ loading: "드라이브에서 기록을 불러오고 있어요." });
        const data = await fetchAll();
        writeSaved(user.email, data);
        await open(data);
        return;
      } catch (e) {
        if (e.code === "auth") { await signIn(e.message.includes("만료") ? "expired" : "reauth"); continue; }
        if (e.code === "forbidden") {
          clearToken();
          dropSaved();
          try { google.accounts.id.disableAutoSelect(); } catch (x) {}
          await new Promise((resolve) => {
            renderGate({ notice: "forbidden", switchAccount: true });
            document.querySelector("[data-switch]").addEventListener("click", resolve, { once: true });
          });
          await signIn();
          continue;
        }
        await new Promise((resolve) => {
          renderGate({ notice: e.code === "network" ? "network" : "unavailable", retry: true });
          document.querySelector("[data-retry]").addEventListener("click", resolve, { once: true });
        });
      }
    }
  }

  async function saveMemory(memory) {
    const data = await api("save", { memory });
    memSeq++;
    resaveSoon();
    return upsertLocal(data.memory);
  }
  async function deleteMemory(id) {
    await api("delete", { id });
    memSeq++;
    resaveSoon();
    JJ.data.memories = JJ.data.memories.filter((m) => m.id !== id);
  }

  /* ---------- 사진: 줄이기 + 올리기 ---------- */
  async function decodeImage(file) {
    if ("createImageBitmap" in window) {
      try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) {}
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(codedError("bad_image", `${file.name} 파일을 읽을 수 없어요.`)); };
      img.src = url;
    });
  }
  function toJpeg(img, maxSide, quality) {
    const w = img.width, h = img.height;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  }
  // 원본은 긴 변 1920px, 작은 사진은 480px(또는 thumbSide) 로 줄여 (큰 사진 크기는 maxSide 로 바꿀 수 있음) 올림 (드라이브 용량·속도 절약)
  async function uploadPhoto(file, thumbSide, maxSide) {
    const img = await decodeImage(file);
    const full = toJpeg(img, maxSide || 1920, maxSide ? 0.88 : 0.85);
    const thumb = toJpeg(img, thumbSide || 480, 0.8);
    if (img.close) img.close();
    const data = await api("upload", { data: full.split(",")[1], thumb: thumb.split(",")[1] });
    cache.set(data.photo.id, full);
    if (data.photo.thumb) cache.set(data.photo.thumb, thumb);
    // 방금 올린 사진은 다음에 열 때도 서버를 거치지 않게 브라우저에 남김
    try { disk.putMany([[data.photo.id, dataToBlob(full)]].concat(data.photo.thumb ? [[data.photo.thumb, dataToBlob(thumb)]] : [])); } catch (e) {}
    return data.photo;
  }
  async function discard(photos) {
    const ids = [];
    (photos || []).forEach((p) => { ids.push(p.id); if (p.thumb) ids.push(p.thumb); });
    if (ids.length) { try { await api("discard", { ids }); } catch (e) {} }
  }

  /* ---------- 사진: 불러오기 ----------
   * 사진은 Apps Script 가 드라이브 파일을 base64 글자로 바꿔 돌려주는 방식이라 한 번에 오래 걸림.
   * 그래서 ① 한 번 받은 사진은 이 브라우저(IndexedDB)에 남겨 다음부터 바로 보여 주고
   *        ② 화면에 보이는(곧 보일) 사진부터 받고 ③ 여러 묶음을 동시에 요청함.
   * 드라이브 사진 파일은 고쳐 쓰지 않고 새로 올리므로(id 가 바뀜) 남겨 둔 사진이 낡을 일은 없음.
   * 로그아웃하면 남겨 둔 사진을 모두 지움. */
  const cache = new Map();   // id → 화면에 넣을 주소 (blob: 또는 data:)
  const pending = new Set(); // 받는 중이거나 줄 선 id
  const queue = [];          // 받을 차례를 기다리는 id (보이는 순서)
  const BATCH = 4;           // 한 번에 묶어 받는 사진 수 (서버 상한 12)
  const PARALLEL = 3;        // 동시에 보내는 요청 수
  const KEEP = 1500;         // 브라우저에 남겨 둘 최대 사진 수 (넘으면 오래 안 본 것부터 지움)
  let running = 0;

  // 브라우저 사진 보관함 (IndexedDB) — 실패하면 조용히 예전처럼 매번 받음
  const disk = (() => {
    const DB = "jj-photos", ST = "p";
    let dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise((resolve) => {
        try {
          const rq = indexedDB.open(DB, 1);
          rq.onupgradeneeded = () => rq.result.createObjectStore(ST);
          rq.onsuccess = () => resolve(rq.result);
          rq.onerror = rq.onblocked = () => resolve(null);
        } catch (e) { resolve(null); }
      });
      return dbp;
    }
    const done = (tx) => new Promise((r) => { tx.oncomplete = tx.onerror = tx.onabort = () => r(); });
    async function getMany(ids) {
      const db = await open(), out = new Map();
      if (!db || !ids.length) return out;
      try {
        const tx = db.transaction(ST, "readwrite"), st = tx.objectStore(ST), now = Date.now();
        ids.forEach((id) => {
          const rq = st.get(id);
          rq.onsuccess = () => {
            const v = rq.result;
            if (v && v.b) { out.set(id, v.b); if (now - (v.t || 0) > 864e5) st.put({ b: v.b, t: now }, id); }
          };
        });
        await done(tx);
      } catch (e) {}
      return out;
    }
    let writes = 0;
    async function putMany(entries) {
      const db = await open();
      if (!db || !entries.length) return;
      try {
        const tx = db.transaction(ST, "readwrite"), st = tx.objectStore(ST), now = Date.now();
        entries.forEach(([id, b]) => st.put({ b, t: now }, id));
        await done(tx);
      } catch (e) {}
      if ((writes += entries.length) >= 40) { writes = 0; trim(); }
    }
    async function trim() {
      const db = await open();
      if (!db) return;
      try {
        const tx = db.transaction(ST, "readwrite"), st = tx.objectStore(ST);
        const cnt = st.count();
        cnt.onsuccess = () => {
          const over = cnt.result - KEEP;
          if (over <= 0) return;
          const list = [];
          st.openCursor().onsuccess = (e) => {
            const c = e.target.result;
            if (c) { list.push([c.key, c.value.t || 0]); c.continue(); return; }
            list.sort((a, b) => a[1] - b[1]).slice(0, over).forEach(([k]) => st.delete(k));
          };
        };
        await done(tx);
      } catch (e) {}
    }
    function clear() {
      return new Promise((resolve) => {
        const go = () => { try { const rq = indexedDB.deleteDatabase(DB); rq.onsuccess = rq.onerror = rq.onblocked = () => resolve(); } catch (e) { resolve(); } };
        if (!dbp) return go();
        dbp.then((db) => { if (db) db.close(); dbp = null; go(); });
        setTimeout(resolve, 1500); // 지우기가 늦어도 로그아웃은 막지 않음
      });
    }
    return { getMany, putMany, clear };
  })();

  // data: 주소 → Blob (브라우저 보관함에는 글자보다 25% 작은 원래 바이트로 저장)
  function dataToBlob(url) {
    const i = url.indexOf(","), head = url.slice(5, i), bin = atob(url.slice(i + 1));
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    return new Blob([bytes], { type: head.split(";")[0] || "image/jpeg" });
  }
  function remember(id, blob) { if (!cache.has(id)) cache.set(id, URL.createObjectURL(blob)); }

  function apply(id) {
    const url = cache.get(id);
    if (!url) return;
    document.querySelectorAll(`img[data-drive-id="${CSS.escape(id)}"]`).forEach((img) => {
      if (img.getAttribute("src") !== url) {
        img.addEventListener("load", () => img.classList.add("is-loaded"), { once: true });
        img.decoding = "async";
        img.src = url;
      }
    });
  }

  // 받을 차례: 브라우저 보관함 → 없으면 서버에서 (묶음을 동시에 여러 개)
  // 같은 순간에 들어온 요청을 묶을 수 있게 한 박자 뒤에 보냄
  let pumpSoon = false;
  function pump() {
    if (pumpSoon) return;
    pumpSoon = true;
    queueMicrotask(() => { pumpSoon = false; drain(); });
  }
  function drain() {
    while (running < PARALLEL && queue.length) {
      // 기다리는 사진을 남은 요청 칸에 고르게 나눔 (보이는 사진이 적으면 한 장씩 따로 받아 더 빨리 뜸)
      const size = Math.max(1, Math.min(BATCH, Math.ceil(queue.length / (PARALLEL - running))));
      const batch = queue.splice(0, size);
      running++;
      fetchBatch(batch).finally(() => { running--; pump(); });
    }
  }
  async function fetchBatch(ids) {
    try {
      const local = await disk.getMany(ids);
      local.forEach((b, id) => { remember(id, b); apply(id); });
      const need = ids.filter((id) => !local.has(id));
      if (!need.length) return;
      const data = await api("photos", { ids: need });
      const save = [];
      Object.entries(data.photos || {}).forEach(([id, url]) => {
        let b = null;
        try { b = dataToBlob(url); } catch (e) {}
        if (b) { remember(id, b); save.push([id, b]); } else cache.set(id, url);
        apply(id);
      });
      disk.putMany(save);
    } catch (e) {
      console.warn("사진을 불러오지 못했어요", e);
    } finally {
      ids.forEach((id) => { pending.delete(id); settle(id); });
    }
  }
  function want(id, first) {
    if (cache.has(id)) return apply(id);
    if (pending.has(id)) return;
    pending.add(id);
    first ? queue.unshift(id) : queue.push(id);
    pump();
  }

  // 화면에 보이거나 곧 보일 사진만 받음 (아래쪽 · 닫힌 탭 · 숨은 팝업의 사진은 보일 때)
  const watched = new WeakSet();
  const io = "IntersectionObserver" in window ? new IntersectionObserver((xs) => {
    xs.forEach((x) => {
      if (!x.isIntersecting) return;
      io.unobserve(x.target);
      watched.delete(x.target);
      const id = x.target.dataset.driveId;
      if (id) want(id);
    });
  }, { rootMargin: "800px 800px" }) : null;

  async function hydrate(root) {
    if (!enabled) return;
    const imgs = Array.from((root || document).querySelectorAll("img[data-drive-id]"));
    imgs.forEach((img) => {
      const id = img.dataset.driveId;
      if (!id) return;
      if (cache.has(id)) return apply(id);
      if (!io) return want(id);
      if (watched.has(img)) return;
      watched.add(img);
      io.observe(img);
    });
  }

  // 사진 하나의 주소 (홈 대표 사진 · 크게 보기 등) — 같은 보관함 · 같은 줄을 쓰고, 맨 앞에 끼워 먼저 받음
  const waiters = new Map(); // id → [resolve, reject][]
  function settle(id) {
    const ws = waiters.get(id);
    if (!ws) return;
    waiters.delete(id);
    const url = cache.get(id);
    ws.forEach(([ok, no]) => (url ? ok(url) : no(new Error("사진을 불러올 수 없어요."))));
  }
  function photoUrl(id) {
    if (!id) return Promise.reject(new Error("사진이 없어요."));
    if (cache.has(id)) return Promise.resolve(cache.get(id));
    return new Promise((resolve, reject) => {
      if (!waiters.has(id)) waiters.set(id, []);
      waiters.get(id).push([resolve, reject]);
      const i = queue.indexOf(id);
      if (i > 0) { queue.splice(i, 1); queue.unshift(id); }
      want(id, true);
    });
  }

  // 다른 앱 · 탭에 다녀오면 다시 불러오기 — 저장소마다 한 번씩, 30초 안에 또 돌아오면 건너뜀
  // (휴대폰에서 앱을 잠깐 오갈 때마다 저장소 수만큼 서버 읽기가 한꺼번에 나가던 것을 줄임)
  const RETURN_GAP = 30000;
  function onReturn(fn) {
    let last = Date.now(); // 붙일 때 바로 불러오므로 그때부터 셈
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || Date.now() - last < RETURN_GAP) return;
      last = Date.now();
      fn();
    });
  }

  return {
    enabled,
    boot,
    onReturn,
    api,
    keepAlive,
    user: () => user,
    signOut,
    saveMemory,
    deleteMemory,
    uploadPhoto,
    discard,
    hydrate,
    photoUrl,
  };
})();
