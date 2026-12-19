/**
 * MÉMOIRE CAPITAL — 대전 신청 푸시 알림 켜기 (사용자 요청 2026-12-19 「사이트를 닫았거나 휴대폰이 잠겨 있어도」)
 * ---------------------------------------------------------
 * 기기마다 한 번 「대전 알림」을 켜면, 상대가 대전을 신청하거나 내 신청을 수락했을 때 휴대폰 알림이 옴.
 *  - 무료: Firebase Cloud Messaging(FCM) — 결제 · Blaze · Cloud Functions 없음. 보내기는 Apps Script(capPushSend_).
 *  - 이 기기 토큰은 서버(Apps Script 'capitalPush' add/remove)에만 저장. Firebase 데이터베이스 규칙은 바꾸지 않음.
 *  - 서비스 워커는 assets/capital-push-sw.js (배포가 assets/ 만 올리므로, 화면을 제어하지 않는 범위 assets/).
 *    → navigator.serviceWorker.ready 는 끝나지 않으므로 등록 객체가 active 가 될 때까지 직접 기다려 FCM 에 넘김.
 *  - 아이폰 · 아이패드: Safari 에서 「홈 화면에 추가」한 앱(iOS 16.4 이상) 안에서만 웹 푸시가 됨 → 그 안내 창.
 *  - 웹 푸시 공개 키(VAPID)는 서버 스크립트 속성 CAPITAL_PUSH_KEY 에서 받아 옴(저장소에 적지 않아도 됨).
 * 화면: views/capital.js 머리에 JJ.capitalPush.html() 한 칸 — 누르면 상태별 안내 창(<dialog>).
 * 설정 순서는 CAPITAL_설정_안내.md 4절.
 */
window.JJ = window.JJ || {};

JJ.capitalPush = (function () {
  "use strict";
  const SDK = "https://cdn.jsdelivr.net/npm/firebase@13.5.1/";   // 추억 부자 · CAPITAL 과 같은 판
  const SW = "assets/capital-push-sw.js", SCOPE = "assets/";
  const STORE = "jj.capital.push";   // { email, t(토큰), at(마지막 확인) } — 이 기기에서 켰는지
  const DAY = 24 * 3600 * 1000;
  const esc = (s) => (JJ.esc ? JJ.esc(s) : String(s == null ? "" : s));
  const toast = (m) => (JJ.toast ? JJ.toast(m) : null);
  const fbCfg = () => ((window.JJ_CAPITAL || {}).firebaseConfig) || ((window.JJ_GAME || {}).firebase) || {};
  const me = () => String((JJ.cloud && JJ.cloud.user && JJ.cloud.user() && JJ.cloud.user().email) || "").toLowerCase();
  const live = () => !!(JJ.cloud && JJ.cloud.enabled);   // 미리보기(?preview)는 서버 없음

  /* ---------- 기기 · 브라우저 ---------- */
  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const standalone = () => !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
  const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const perm = () => ("Notification" in window ? Notification.permission : "default");
  const devName = () => (/iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) || (isIOS && !/iPhone/.test(ua)) ? "iPad" : /Android/.test(ua) ? "Android" : "PC");

  function saved() { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { return null; } }
  function save(v) { try { if (v) localStorage.setItem(STORE, JSON.stringify(v)); else localStorage.removeItem(STORE); } catch (e) {} }
  // 지금 상태: on · off · denied · ios(홈 화면 앱이 아님) · unsupported
  function state() {
    if (isIOS && !standalone()) return "ios";
    if (!supported()) return "unsupported";
    if (perm() === "denied") return "denied";
    const s = saved();
    return perm() === "granted" && s && s.t && s.email === me() ? "on" : "off";
  }

  /* ---------- 서비스 워커 · FCM 토큰 ---------- */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        if (src.includes("messaging") ? window.firebase && window.firebase.messaging : window.firebase) return resolve();
      }
      const el = document.createElement("script"); el.src = src; el.async = false;
      el.onload = () => resolve(); el.onerror = () => reject(new Error("알림 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."));
      document.head.appendChild(el);
    });
  }
  async function swReg() {
    const reg = await navigator.serviceWorker.register(SW, { scope: SCOPE });
    if (reg.active) return reg;
    const w = reg.installing || reg.waiting;
    await new Promise((res) => {
      if (!w) return res();
      const t = setTimeout(res, 10000);
      w.addEventListener("statechange", () => { if (w.state === "activated") { clearTimeout(t); res(); } });
    });
    if (!reg.active) throw new Error("알림 준비가 끝나지 않았어요. 잠시 뒤 다시 눌러 주세요.");
    return reg;
  }
  let msgP = null;
  function messaging() {
    if (msgP) return msgP;
    msgP = (async () => {
      if (!window.firebase || !window.firebase.initializeApp) await loadScript(SDK + "firebase-app-compat.js");
      if (!window.firebase.messaging) await loadScript(SDK + "firebase-messaging-compat.js");
      const F = window.firebase;
      const c = fbCfg();
      if (!c.apiKey || !c.projectId || !c.appId) throw new Error("Firebase 설정값이 없어요.");
      // 보내는 사람 번호(messagingSenderId)는 웹 앱 ID(1:번호:web:…)의 두 번째 칸과 같음
      const cfg = Object.assign({ messagingSenderId: String(c.appId).split(":")[1] }, c);
      const app = F.apps.find((a) => a.name === "memoire-push") || F.initializeApp(cfg, "memoire-push");
      return F.messaging(app);
    })();
    msgP.catch(() => { msgP = null; });
    return msgP;
  }
  async function token(key, reg) {
    const m = await messaging();
    return m.getToken({ vapidKey: key, serviceWorkerRegistration: reg });
  }
  const api = (data) => JJ.cloud.api("capitalPush", data);
  let keyCache = "";
  async function serverInfo(t) {
    const r = await api({ op: "info", token: t || "" });
    if (r.key) keyCache = r.key;
    return r;
  }

  /* ---------- 켜기 · 끄기 · 시험 ---------- */
  async function enable() {
    if (!live()) throw new Error("미리보기에서는 실제 알림을 켤 수 없어요.");
    // 권한 묻기는 누른 바로 그 순간에(아이폰은 서버를 다녀온 뒤 물으면 거절될 수 있음)
    const p = await Notification.requestPermission();
    if (p !== "granted") return p === "denied" ? "denied" : "off";
    const info = await serverInfo();
    if (!info.ready) { const e = new Error("서버에 알림 설정이 아직 없어요. CAPITAL_설정_안내.md 4절을 먼저 마쳐 주세요."); e.code = "push_off"; throw e; }
    const reg = await swReg();
    const t = await token(info.key, reg);
    if (!t) throw new Error("이 기기 알림 번호를 받지 못했어요.");
    const old = saved();
    await api({ op: "add", token: t, dev: devName() });
    if (old && old.t && old.t !== t) api({ op: "remove", token: old.t }).catch(() => {});
    save({ email: me(), t, at: Date.now() });
    return "on";
  }
  async function disable() {
    const s = saved();
    save(null);
    if (!s || !s.t) return;
    try { const m = await messaging(); await m.deleteToken(); } catch (e) {}
    try { await api({ op: "remove", token: s.t }); } catch (e) {}
  }
  async function test() {
    const r = await api({ op: "test" });
    return r.sent || 0;
  }
  // 토큰은 가끔 바뀜 → 하루에 한 번 조용히 다시 받아 서버와 맞춤(켜 둔 기기에서만, 권한을 다시 묻지 않음)
  async function refresh() {
    const s = saved();
    if (!live() || state() !== "on" || !s || Date.now() - (s.at || 0) < DAY) return;
    try {
      const info = await serverInfo(s.t);
      if (!info.ready) return;
      const reg = await swReg();
      const t = await token(info.key, reg);
      if (t && (t !== s.t || !info.has)) {
        await api({ op: "add", token: t, dev: devName() });
        if (t !== s.t) api({ op: "remove", token: s.t }).catch(() => {});
      }
      save({ email: me(), t: t || s.t, at: Date.now() });
    } catch (e) {}
  }

  /* ---------- 화면: 머리의 단추 한 칸 + 안내 창 ---------- */
  const BELL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>`;
  function html() {
    const s = state();
    const on = s === "on";
    return `<button class="cap-push${on ? " is-on" : ""}" type="button" data-cap-push aria-pressed="${on}" aria-haspopup="dialog" aria-label="${on ? "대전 알림 켜짐" : "대전 알림"}">${BELL}<span>${on ? "대전 알림 켜짐" : "대전 알림"}</span></button>`;
  }
  function paintButtons() {
    document.querySelectorAll("[data-cap-push]").forEach((b) => { b.outerHTML = html(); });
  }

  const STEP = (n, t) => `<li><b>${n}</b><span>${t}</span></li>`;
  function body(s, note) {
    const msg = note ? `<p class="cap-push-dlg__note" role="status">${esc(note)}</p>` : "";
    if (s === "ios") return `<h2>아이폰은 홈 화면 앱에서 켜요</h2>
      <p>아이폰 · 아이패드는 사이트를 홈 화면에 추가한 앱 안에서만 알림을 받을 수 있어요(iOS 16.4 이상).</p>
      <ol class="cap-push-dlg__steps">
        ${STEP(1, "Safari 로 이 사이트를 열고 아래 <b>공유</b> 단추(네모에 위 화살표)를 눌러요.")}
        ${STEP(2, "<b>홈 화면에 추가</b> → 오른쪽 위 <b>추가</b>.")}
        ${STEP(3, "홈 화면에 생긴 <b>Record JJ</b> 아이콘으로 열고 로그인해요.")}
        ${STEP(4, "PLAY 에서 <b>대전 알림</b> → <b>알림 켜기</b> → <b>허용</b>.")}
      </ol>${msg}
      <div class="cap-push-dlg__row"><button class="btn btn--primary" type="button" data-push-close>알겠어요</button></div>`;
    if (s === "unsupported") return `<h2>이 브라우저는 알림을 받을 수 없어요</h2>
      <p>휴대폰은 크롬(안드로이드) · 홈 화면 앱(아이폰), PC 는 크롬 · 엣지 · Safari 최신판에서 켤 수 있어요.</p>${msg}
      <div class="cap-push-dlg__row"><button class="btn btn--primary" type="button" data-push-close>닫기</button></div>`;
    if (s === "denied") return `<h2>알림이 막혀 있어요</h2>
      <p>예전에 「허용 안 함」을 눌러서 사이트가 다시 물을 수 없어요. 아래에서 직접 켜 주세요.</p>
      <ol class="cap-push-dlg__steps">
        ${isIOS ? STEP(1, "아이폰 <b>설정</b> → <b>알림</b> → <b>Record JJ</b> → <b>알림 허용</b> 켜기.") : STEP(1, "주소창 왼쪽 <b>자물쇠(사이트 정보)</b> → <b>권한</b> → <b>알림</b> → <b>허용</b>.")}
        ${STEP(2, "이 화면으로 돌아와 <b>대전 알림</b>을 다시 눌러요.")}
      </ol>${msg}
      <div class="cap-push-dlg__row"><button class="btn btn--primary" type="button" data-push-close>닫기</button></div>`;
    if (s === "on") return `<h2>대전 알림이 켜져 있어요</h2>
      <p>사이트를 닫았거나 휴대폰이 잠겨 있어도 이 기기로 알려 드려요.</p>
      <ul class="cap-push-dlg__list"><li>상대가 <b>대전을 신청</b>했을 때</li><li>내 신청을 상대가 <b>수락</b>했을 때</li></ul>${msg}
      <div class="cap-push-dlg__row"><button class="btn btn--primary" type="button" data-push-test>시험 알림 보내기</button><button class="btn btn--ghost" type="button" data-push-off>이 기기 알림 끄기</button></div>`;
    if (s === "busy") return `<h2>알림을 준비하고 있어요</h2><p>잠시만요…</p>`;
    return `<h2>대전 알림 켜기</h2>
      <p>사이트를 닫았거나 휴대폰이 잠겨 있어도, 이 기기로 휴대폰 알림이 와요.</p>
      <ul class="cap-push-dlg__list"><li>상대가 <b>대전을 신청</b>했을 때</li><li>내 신청을 상대가 <b>수락</b>했을 때</li></ul>
      <p class="cap-push-dlg__small">알림을 받을 기기마다 한 번씩 켜 주세요. 다음 창에서 「허용」을 눌러요.</p>${msg}
      <div class="cap-push-dlg__row"><button class="btn btn--primary" type="button" data-push-on>알림 켜기</button><button class="btn btn--ghost" type="button" data-push-close>나중에</button></div>`;
  }
  let dlg = null;
  function open(s, note) {
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "cap-push-dlg";
      dlg.setAttribute("aria-label", "대전 알림");
      dlg.setAttribute("data-dismiss-backdrop", "");
      dlg.addEventListener("click", onDlg);
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = `<button class="cap-push-dlg__x" type="button" data-push-close aria-label="닫기">×</button>${body(s || state(), note)}`;
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } }
  }
  async function run(fn, busyFirst) {
    if (busyFirst) open("busy");
    try { await fn(); } catch (e) {
      open(state(), (e && e.message) || "알림을 켜지 못했어요.");
    } finally { paintButtons(); }
  }
  function onDlg(e) {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-push-close")) { dlg.close(); return; }
    if (b.hasAttribute("data-push-on")) {
      run(async () => {
        const r = await enable();
        open(r);
        if (r === "on") toast("대전 알림을 켰어요");
      });
    } else if (b.hasAttribute("data-push-off")) {
      run(async () => { await disable(); open("off", "이 기기 알림을 껐어요."); });
    } else if (b.hasAttribute("data-push-test")) {
      b.disabled = true;
      run(async () => {
        const n = await test();
        open("on", n ? `시험 알림을 보냈어요(${n}대). 몇 초 안에 안 오면 휴대폰 알림 설정을 확인해 주세요.` : "보낼 기기를 찾지 못했어요. 알림을 껐다가 다시 켜 주세요.");
      });
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-cap-push]");
    if (b) open(state());
  });
  // 알림을 눌러 이미 열린 창으로 돌아왔을 때 → PLAY 로
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data && e.data.type === "cap-push-open") location.hash = "#play";
    });
  }
  document.addEventListener("jj:auth", () => setTimeout(refresh, 8000));

  return { html, state, open, enable, disable, test };
})();
