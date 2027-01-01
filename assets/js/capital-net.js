/**
 * MÉMOIRE CAPITAL — 통신 (서버 · 에뮬레이터) + 연출 이벤트 통로 (Part 1, 2026-12-19)
 * ---------------------------------------------------------
 * JJ.capitalNet.call(op, { cmd, ver }) → 서버가 사람마다 가린 화면(room view)
 *  - 운영: Apps Script 의 action 'capital' (판정은 서버에서만, Code.gs 안 CapitalCore)
 *  - 미리보기(?preview) · 서버 업데이트 전: 이 브라우저 안 에뮬레이터 — 같은 CapitalCore.handle 을 부르고
 *    저장본은 localStorage(jj.capital.emu). 탭마다 「누구로 할지」(sessionStorage)를 따로 두어 두 탭으로 대전 시험.
 *    ⚠ 에뮬레이터는 시험용: 저장본이 이 브라우저에 있으므로 「서버 비공개」는 운영 서버에서만 성립합니다.
 * 명령마다 cid(중복 방지)를 붙이고, 네트워크 오류면 같은 cid 로 한 번 더 보냄(서버가 한 번만 적용).
 *
 * 무료 실시간(2026-12-19, 사용자 「무료로 가능하게」): 「firebase」 방식 — 판정은 그대로 Apps Script, 서버가 결과를
 *   Firebase Realtime Database(무료 Spark)에 써 주고 화면은 구독으로 받음(폴링 없음). 결제 · Cloud Functions 없음.
 *   켜는 곳: assets/js/capital-config.js 의 enabled (Firebase 설정값은 추억 부자와 같은 JJ_GAME.firebase 를 함께 씀).
 *   서버에 Firebase 비밀값이 아직 없으면(live=false) 저절로 예전 폴링 방식으로 돌아감.
 *   SDK 는 추억 부자와 같은 jsDelivr compat 파일(한 번만 받음) → capital-fb.js 어댑터가 쓰는 모양으로 감싸서 넘김.
 *   켜지 않았거나 설정이 비면 예전대로 Apps Script(서버) · 에뮬레이터.
 *
 * 연출: JJ.capitalFx.on(fn) — 새 이벤트를 화면이 넘겨주면 여기서 순서 · 중복 · 재생 시각(playAt, 서버 시계)을 맞춰 fn(event, view, meta) 호출.
 *   방어 연출(priority "high")은 일반 줄을 기다리지 않고 바로. 재접속 · 새로고침 때 이미 지난 연출은 몰아서 틀지 않음(meta.late).
 *   이미지 · 애니메이션 담당이 여기에 붙이면 됨. window 에 'capital:fx' 이벤트도 보냄. 판정과 무관.
 */
window.JJ = window.JJ || {};

JJ.capitalFx = (function () {
  const hooks = [];
  const seen = new Set();        // 이미 넘긴 eventId — 같은 연출을 두 번 틀지 않음
  const order = [];               // seen 크기 제한용
  let lastSeq = 0, game = null, busyUntil = 0, timer = 0;
  const queue = [];               // 일반 연출 줄 (seq 순)
  const LATE_MS = 1500;           // 재생 시각에서 이만큼 지나면 「지난 연출」 — 틀지 않고 건너뜀

  function fire(e, view, meta) {
    hooks.forEach((fn) => { try { fn(e, view, meta); } catch (err) { console.warn(err); } });
    try { window.dispatchEvent(new CustomEvent("capital:fx", { detail: { event: e, view, meta } })); } catch (err) {}
  }
  function pump(now) {
    clearTimeout(timer);
    while (queue.length) {
      const it = queue[0], t = now();
      const at = Math.max(it.e.playAt || it.e.serverTime || it.e.t || 0, busyUntil);
      if (at > t + 8) { timer = setTimeout(() => pump(now), at - t); return; }
      queue.shift();
      busyUntil = Math.max(t, at) + (it.e.duration || 0);
      fire(it.e, it.view, { late: false, delay: t - at });
    }
  }
  return {
    on(fn) { hooks.push(fn); return () => { const i = hooks.indexOf(fn); if (i >= 0) hooks.splice(i, 1); }; },
    // events: 새 이벤트(사람마다 가린 것), view: 지금 화면, now: 서버 시계(없으면 기기 시계)
    emit(events, view, now) {
      const clock = now || Date.now;
      if (view && view.id !== game) { game = view.id; lastSeq = 0; queue.length = 0; busyUntil = 0; }
      events.slice().sort((a, b) => a.seq - b.seq).forEach((e) => {
        const id = e.eventId || `${view && view.id}:${e.seq}`;
        if (seen.has(id) || e.seq <= lastSeq) return;            // 중복 · 역순
        seen.add(id); order.push(id); if (order.length > 400) seen.delete(order.shift());
        lastSeq = e.seq;
        const t = clock();
        const end = (e.playAt || e.serverTime || e.t || t) + (e.duration || 0);
        if (end < t - LATE_MS) { fire(e, view, { late: true }); return; }   // 지난 연출: 상태만 알리고 재생은 하지 않게
        if (e.priority === "high") { fire(e, view, { late: false, delay: Math.max(0, t - (e.playAt || t)) }); return; }
        queue.push({ e, view });
      });
      pump(clock);
    },
    // 시험용
    _reset() { seen.clear(); order.length = 0; queue.length = 0; lastSeq = 0; game = null; busyUntil = 0; clearTimeout(timer); },
  };
})();

JJ.capitalNet = (function () {
  const EMU_KEY = "jj.capital.emu";
  const AS_KEY = "jj.capital.as";
  const people = () => (JJ.config && JJ.config.people) || ["준호", "조안"];
  const EMU_USERS = () => [
    { email: "junho@preview.local", name: people()[0] },
    { email: "joan@preview.local", name: people()[1] },
  ];
  const CFG = window.JJ_CAPITAL || {};
  const fbConfig = () => CFG.firebaseConfig || ((window.JJ_GAME || {}).firebase) || {};
  // 시험(localhost 만): ?fbemu → Firebase 에뮬레이터 + 가짜 구글 토큰(as=0|1)
  const fbEmu = (() => { try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("fbemu"); } catch (e) { return false; } })();
  const fbReady = () => fbEmu || (CFG.enabled === true && !!fbConfig().apiKey && !!fbConfig().databaseURL && !!(JJ.cloud && JJ.cloud.enabled));
  let mode = fbReady() ? "firebase" : JJ.cloud && JJ.cloud.enabled ? "server" : "emu";
  let reason = mode === "emu" ? "preview" : "";
  const listeners = new Set();

  const newCid = () => {
    try { return crypto.randomUUID().slice(0, 36); } catch (e) { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  };
  const seed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return Math.floor(Math.random() * 4294967296); } };
  function codeErr(code, msg, view) { const e = new Error(msg); e.code = code; e.view = view || null; return e; }

  /* ---------- 에뮬레이터 ---------- */
  let emuAs = 0;
  try { emuAs = Number(sessionStorage.getItem(AS_KEY) || new URLSearchParams(location.search).get("as") || 0) === 1 ? 1 : 0; } catch (e) {}
  // 둘러보기 판(#play--demo, 2026-12-19 v6.1): 이 기기 안 연습 판 — 실제 경기 · 서버 · Firebase 와 무관, 저장 칸도 따로
  let emuKey = EMU_KEY, demoSaved = null;
  function emuDoc() { try { return JSON.parse(localStorage.getItem(emuKey) || "null") || { room: null, past: [] }; } catch (e) { return { room: null, past: [] }; } }
  let local = null;   // 혼자 하기(capital-solo.js): { users(), after(doc, now) } — 나는 늘 0번 자리
  function emuCall(payload, seat) {
    const users = local ? local.users() : EMU_USERS();
    const doc = emuDoc(), now = Date.now(), who = users[seat != null ? seat : local ? 0 : emuAs];
    try {
      const r = CapitalCore.handle(doc, who, payload, now, users.map((u) => u.email), seed());
      if (local) { local.after(doc, now); r.changed = true; r.view = CapitalCore.roomView(doc, who, now); }
      if (r.changed) try { localStorage.setItem(emuKey, JSON.stringify(doc)); } catch (e) {}
      return { ok: true, capital: r.view, dup: !!r.dup };
    } catch (e) {
      throw codeErr(e.code || "server_error", e.message, e.view);
    }
  }
  window.addEventListener("storage", (e) => { if (e.key === emuKey && mode === "emu") listeners.forEach((fn) => fn()); });

  /* ---------- 서버 ---------- */
  // Apps Script 'capital'. 유료 판정을 끈 뒤(functions: false)에도 서버가 「넘겼음(moved)」이라고 하면 한 번 되돌려 받고 다시 보냄
  async function apiCapital(payload) {
    try { return await JJ.cloud.api("capital", payload); } catch (e) {
      if (e.code !== "moved" || fnOn()) throw e;
      await JJ.cloud.api("capital", { op: "handover", back: 1 });
      return JJ.cloud.api("capital", payload);
    }
  }
  async function serverCall(payload) {
    try {
      const data = await apiCapital(payload);
      if (data && data.capital && data.seen) data.capital.seen = data.seen;   // 폴링 방식의 상대 접속(서버가 본 마지막 시각)
      return data;
    } catch (e) {
      // 서버가 아직 capital 을 모르면(배포 전) 이 기기 에뮬레이터로
      if (e.code === "bad_request" && /알 수 없는 요청/.test(e.message || "")) {
        mode = "emu"; reason = "server-old";
        listeners.forEach((fn) => fn());
        return emuCall(payload);
      }
      throw e;
    }
  }

  /* ---------- Firebase (Part 1.5) ---------- */
  const SDK = "https://cdn.jsdelivr.net/npm/firebase@13.5.1/";   // 추억 부자와 같은 파일
  let fb = null, fbStart = null;
  const fbSubs = new Set(), fbStatus = new Set();
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`) && window.firebase) return resolve();
      const el = document.createElement("script"); el.src = src; el.async = false;
      el.onload = () => resolve(); el.onerror = () => reject(new Error("Firebase 를 불러오지 못했어요."));
      document.head.appendChild(el);
    });
  }
  // compat SDK 를 capital-fb.js 가 쓰는 모양(모듈식 함수)으로 감쌈
  function compatSdk(F) {
    return {
      app: { initializeApp: (c, name) => (F.apps.find((a) => a.name === name) || F.initializeApp(c, name)) },
      auth: { getAuth: (a) => a.auth(), connectAuthEmulator: (au, url) => au.useEmulator(url), GoogleAuthProvider: F.auth.GoogleAuthProvider, signInWithCredential: (au, c) => au.signInWithCredential(c) },
      db: {
        getDatabase: (a) => a.database(), connectDatabaseEmulator: (d, h, p) => d.useEmulator(h, p), ref: (d, p) => d.ref(p),
        onValue: (q, fn, err) => { q.on("value", fn, err || (() => {})); return () => q.off("value", fn); },
        onChildAdded: (q, fn) => { q.on("child_added", fn, () => {}); return () => q.off("child_added", fn); },
        query: (r, ...cs) => cs.reduce((q, c) => c(q), r), orderByKey: () => (q) => q.orderByKey(), startAfter: (k) => (q) => q.startAfter(k),
        set: (r, v) => r.set(v), remove: (r) => r.remove(), get: (r) => r.get(), onDisconnect: (r) => r.onDisconnect(),
        serverTimestamp: () => F.database.ServerValue.TIMESTAMP, goOffline: (d) => d.goOffline(), goOnline: (d) => d.goOnline(),
      },
    };
  }
  function fbToken() {
    if (fbEmu) { const u = EMU_USERS()[emuAs]; return JSON.stringify({ sub: "emu-" + emuAs, email: u.email.replace("preview.local", "test.local"), email_verified: true, name: u.name }); }
    try { return localStorage.getItem("jj.idToken"); } catch (e) { return null; }
  }
  // 명령 보내기: 운영 = Apps Script 'capital' · 시험(?fbemu=포트) = 그 포트의 흉내 서버(같은 Code.gs)
  /* 유료 판정(Cloud Functions callable `capital`, 사용자 2026-12-20 「유료로 바꿔」) — capital-config.js 의 functions: true 일 때만.
   * 구독 · 화면은 그대로이고 명령 보내는 곳만 바뀜. 함수가 아직 없으면(배포 전) 이 화면은 Apps Script 로 계속.
   * 처음 한 번은 Apps Script 가 경기 상태 · 승패 기록 · 허용 이메일을 넘겨줌(handover), 신청 · 수락 푸시는 Apps Script 가 계속 보냄(notify). */
  let fnOff = false, fnCall = null;
  const fnOn = () => CFG.functions === true && !fnOff && !fbEmu;
  async function fnSend(data) {
    if (!fnCall) {
      await loadScript(SDK + "firebase-functions-compat.js");
      fnCall = window.firebase.app("memoire-capital").functions(CFG.region || "asia-southeast1").httpsCallable("capital", { timeout: 15000 });
    }
    for (let n = 0; ; n++) {
      try {
        const r = (await fnCall(data)).data;
        if (r && r.notify) JJ.cloud.api("capital", { op: "notify" }).catch(() => {});
        return r;
      } catch (e) {
        const d = e.details || {}, code = d.code || "", fc = String(e.code || "").replace("functions/", "");
        if (code === "not_migrated" && n === 0) { await JJ.cloud.api("capital", { op: "handover" }); continue; }
        if (code) throw codeErr(code, e.message, d.view);
        if (data.op === "hello" && ["not-found", "internal", "unavailable", "unimplemented"].includes(fc)) {
          console.warn("[capital] 유료 판정 서버에 닿지 못함 → Apps Script 로", fc);
          fnOff = true; fnCall = null;
          return apiCapital(data);
        }
        throw codeErr(["unavailable", "deadline-exceeded", "internal"].includes(fc) ? "network" : fc || "server_error", e.message || "처리하지 못했어요.", null);
      }
    }
  }
  async function fbSend(data) {
    if (fnOn()) return fnSend(data);
    if (!fbEmu) return apiCapital(data);
    const port = new URLSearchParams(location.search).get("fbemu") || "8790";
    let r;
    try { r = await (await fetch(`http://127.0.0.1:${port}/capital`, { method: "POST", body: JSON.stringify({ as: emuAs, data }) })).json(); }
    catch (e) { throw codeErr("network", "연결이 끊겼어요.", null); }
    if (!r.ok) throw codeErr(r.code || "server_error", r.error || r.message || "처리하지 못했어요.", r.capital || null);
    return r;
  }
  async function fbOpen() {
    if (fb) return fbStart;
    fbStart = (async () => {
      for (const f of ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-database-compat.js"]) await loadScript(SDK + f);
      const config = fbEmu ? { apiKey: "demo-key", authDomain: "demo-memoire.firebaseapp.com", projectId: "demo-memoire", databaseURL: "http://127.0.0.1:9000?ns=demo-memoire", appId: "1:1:web:1" } : fbConfig();
      fb = JJ.capitalFb.create({
        core: CapitalCore, sdk: compatSdk(window.firebase), config, send: fbSend,
        emulator: fbEmu ? { host: "127.0.0.1" } : null, appName: "memoire-capital" + (fbEmu ? "-" + emuAs : ""),
        idToken: async () => { const t = fbToken(); if (!t) throw Object.assign(new Error("다시 로그인해 주세요."), { code: "auth" }); return t; },
      });
      fb.onView((v) => { fbSubs.forEach((fn) => fn(v)); if (watcher && v) watcher.give(v.room); });
      if (watcher) watcher.pause();   // 경기 화면이 같은 공개 판을 받고 있으니 알림 쪽은 쉼(같은 것을 두 번 받지 않게)
      fb.onStatus((st) => { if (st.broken && !fbEmu && fb) { fallBack(st.broken); return; } fbStatus.forEach((fn) => fn(st)); });
      const st = await fb.start();
      if (st.live === false && !fbEmu) {     // 서버에 Firebase 비밀값이 아직 없음 → 예전 방식(폴링)
        fbClose(); mode = "server"; reason = "no-live";
        listeners.forEach((fn) => fn());
      }
    })();
    try { await fbStart; } catch (e) {
      if (fbEmu) { const f = fb; fb = null; fbStart = null; if (f) f.close(); throw e; }
      fallBack(e);   // 실시간이 안 되면 멈추지 않고 폴링으로 (2026-12-19 v6.0.2 「수락이 먹통」)
    }
    return fbStart;
  }
  // 실시간 연결 실패(읽기 거절 · 시간 초과 · 로그인 만료) → 이 화면은 서버 폴링으로 계속
  let fbError = "";
  function fallBack(e) {
    fbError = String((e && e.message) || "") + (e && e.detail ? " · " + e.detail : "");
    console.warn("[capital] 실시간 연결 실패 → 폴링", fbError);
    fbClose();
    mode = "server"; reason = "fb-fail";
    fbStatus.forEach((fn) => fn(null));
    listeners.forEach((fn) => fn());
  }
  function fbClose() { const f = fb; fb = null; fbStart = null; if (f) { f.close(); if (watcher) watcher.resume(); } }

  async function call(op, extra) {
    if (mode === "firebase") await fbOpen();
    if (mode === "firebase" && fb) {
      if (op === "state") return fb.view();
      try { await fb.call(op, extra); } catch (e) { const err = codeErr(e.code || "server_error", e.message, null); throw err; }
      return fb.view();
    }
    const payload = Object.assign({ op }, extra || {});
    if (op !== "state" && !payload.cid) payload.cid = newCid();
    const send = () => (mode === "emu" ? emuCall(payload) : serverCall(payload));
    let data;
    try { data = await send(); } catch (e) {
      if (e.code !== "network") throw e;
      data = await send();   // 같은 cid 로 한 번 더 — 서버가 이미 받았으면 dup 으로 돌아옴
    }
    return data.capital;
  }

  /* ---------- 대전 신청 알림용 가벼운 구독 (2026-12-19 v6.0.2 「대전 신청하면 상대방에게 알림」) ----------
   * 사이트 어느 메뉴에 있든 방 상태(초대 · 수락)만 받음 — 손패 · 연출 · 접속 표시는 건드리지 않음.
   * Firebase 공개 경기판만 구독(무료). 안 되면 30초마다 서버에 조용히 물어봄(화면이 보일 때만, 접속 표시에 안 셈). */
  let watchOn = false, watcher = null;
  function watch(cb) {
    if (watchOn || mode === "emu" || fbEmu) return;
    watchOn = true;
    const give = (room) => { try { cb(room || null); } catch (e) { console.warn(e); } };
    let timer = 0;
    const poll = () => {
      clearInterval(timer);
      const tick = async () => {
        if (document.hidden) return;
        try { const d = await JJ.cloud.api("capital", { op: "state", peek: 1 }); give(d && d.capital && d.capital.room); } catch (e) {}
      };
      tick();
      timer = setInterval(tick, 30000);
    };
    if (!fbReady()) { poll(); return; }
    (async () => {
      for (const f of ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-database-compat.js"]) await loadScript(SDK + f);
      const F = window.firebase;
      const app = F.apps.find((a) => a.name === "memoire-capital-watch") || F.initializeApp(fbConfig(), "memoire-capital-watch");
      const token = fbToken();
      if (!token) throw new Error("no token");
      await app.auth().signInWithCredential(F.auth.GoogleAuthProvider.credential(token));
      const ref = app.database().ref("capital/game/pub"), got = (s) => {
        let pub = null; try { pub = s.val() ? JSON.parse(s.val()) : null; } catch (e) {}
        const r = pub && pub.room;
        give(r ? { id: r.id, status: r.status, host: r.host, guest: r.guest, names: r.names || {} } : null);
      };
      const on = () => ref.on("value", got, () => poll());
      watcher = { give, pause: () => ref.off("value", got), resume: on };
      if (!fb) on();
    })().catch(() => poll());
  }

  return {
    call,
    watch,
    // 실시간 구독(firebase 방식일 때만 true) — 화면은 이때 폴링하지 않음
    live: () => mode === "firebase",
    subscribe(fn) { fbSubs.add(fn); return () => fbSubs.delete(fn); },
    onStatus(fn) { fbStatus.add(fn); if (fb) fn(fb.status()); return () => fbStatus.delete(fn); },
    serverNow: () => (fb ? fb.serverNow() : Date.now()),
    close: fbClose,
    mode: () => mode,
    reason: () => reason,
    judge: () => (mode === "firebase" && fnOn() && fnCall ? "functions" : "apps-script"),
    fbError: () => fbError,
    onRemote(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emu: {
      as: () => emuAs,
      setAs(i) { emuAs = i ? 1 : 0; try { sessionStorage.setItem(AS_KEY, String(emuAs)); } catch (e) {} },
      users: EMU_USERS,
      reset() { try { localStorage.removeItem(emuKey); } catch (e) {} listeners.forEach((fn) => fn()); },
    },
    demo: {
      on(make, fresh) {
        if (!demoSaved) demoSaved = { mode, reason };
        mode = "emu"; reason = "demo"; emuKey = "jj.capital.demo";
        try { if (fresh || !localStorage.getItem(emuKey)) localStorage.setItem(emuKey, JSON.stringify(make())); } catch (e) {}
      },
      off() { if (!demoSaved) return; mode = demoSaved.mode; reason = demoSaved.reason; demoSaved = null; emuKey = EMU_KEY; },
      active: () => !!demoSaved,
    },
    // 혼자 하기: 실제 경기 · 서버와 무관하게 이 기기 저장 칸 하나로 (capital-solo.js 가 켜고 끔)
    local: {
      on(opt) { if (!demoSaved) demoSaved = { mode, reason }; mode = "emu"; reason = "solo"; emuKey = opt.key; local = opt; },
      off() { local = null; if (!demoSaved) return; mode = demoSaved.mode; reason = demoSaved.reason; demoSaved = null; emuKey = EMU_KEY; },
      call: (seat, payload) => emuCall(payload, seat),
      changed: () => listeners.forEach((fn) => fn()),
    },
  };
})();
