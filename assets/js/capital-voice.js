/**
 * MÉMOIRE CAPITAL — 경기 중 음성대화 (사용자 요청 2026-12-19 「음성대화 가능하게」)
 * ---------------------------------------------------------
 * 두 휴대폰을 직접 잇는 음성 통화(WebRTC). 소리는 서버를 거치지 않고 두 기기 사이로만 오감.
 *  - 연결 신호(누가 켰는지 · 접속 제안/응답 한 번씩)만 Firebase 무료 Realtime Database 의 capital/voice 에 씀.
 *    규칙은 CAPITAL_설정_안내.md 1절(voice). 게임판 구독(capital-fb.js)과는 따로 — 게임이 폴링으로 돌아가도 음성은 따로 시도.
 *  - 중계(TURN) 서버 없음(유료) — 무료 STUN 만. 한쪽이 LTE · 회사 망처럼 막힌 망이면 이어지지 않을 수 있음 → 「연결 안 됨」 안내.
 *  - 미리보기(?preview, 연습 모드): Firebase 대신 이 브라우저의 두 탭 사이(BroadcastChannel)로 신호를 주고받음 — 시험용.
 *  - 소리 · 녹음은 어디에도 저장하지 않음. 화면을 떠나면(경기 화면 정리) 통화도 끝.
 * 화면: 작은 단추 JJ.capitalVoice.html() + 상태 띠 JJ.capitalVoice.bar("lobby"|"menu"). 상태가 바뀌면 그 칸만 다시 그림.
 */
window.JJ = window.JJ || {};

JJ.capitalVoice = (function () {
  "use strict";
  const SDK = "https://cdn.jsdelivr.net/npm/firebase@13.5.1/";   // 추억 부자 · CAPITAL 과 같은 파일
  const ICE = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];   // 무료 STUN 만
  const ICE_WAIT = 2500;      // 접속 후보 모으기를 기다리는 최대 시간(한 번에 보내므로 · 그 뒤엔 모은 것만)
  const CONNECT_WAIT = 20000; // 이 시간 안에 이어지지 않으면 「연결 안 됨」

  // 상태: off(꺼짐) · starting(마이크 · 로그인) · waiting(상대 기다림) · connecting · talking · failed · denied · error
  let st = "off", why = "", muted = false, speaking = false;
  let me = null, sid = null, sig = null, stream = null, pc = null, callId = null, role = null, audio = null;
  let others = {}, connTimer = 0, statTimer = 0, gen = 0;

  const rid = () => { try { return crypto.randomUUID().replace(/-/g, "").slice(0, 20); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); } };
  const keyOf = (email) => String(email || "").toLowerCase().replace(/\./g, ",");
  const net = () => JJ.capitalNet;
  const fbCfg = () => ((window.JJ_CAPITAL || {}).firebaseConfig) || ((window.JJ_GAME || {}).firebase) || {};

  /* ---------- 신호 통로 ---------- */
  // 공통 모양: { join(onPeers), leave(), send(callId, kind, data), watch(callId, fn) → off, clear(callId) }
  // onPeers({ [key]: sid }) — 지금 음성을 켠 사람(나 포함)

  // 미리보기: 같은 브라우저의 다른 탭과 BroadcastChannel 로
  function localSig(key) {
    const ch = new BroadcastChannel("jj-capital-voice");
    const peers = {}, store = {}, subs = {};
    let onPeers = null, beat = 0;
    function bye() { clearInterval(beat); window.removeEventListener("pagehide", bye); post({ t: "off" }); onPeers = null; try { ch.close(); } catch (e) {} }
    const post = (m) => { try { ch.postMessage(Object.assign({ from: key }, m)); } catch (e) {} };
    const flush = () => onPeers && onPeers(Object.assign({}, peers));
    ch.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.t === "on") { const was = peers[m.from]; peers[m.from] = m.sid; if (was !== m.sid) { flush(); post({ t: "on", sid }); } }
      else if (m.t === "off") { if (peers[m.from]) { delete peers[m.from]; flush(); } }
      else if (m.t === "sig") { (store[m.call] = store[m.call] || {})[m.kind] = m.data; (subs[m.call] || []).forEach((fn) => fn(store[m.call])); }
      else if (m.t === "clear") { delete store[m.call]; }
    };
    return {
      join(fn) { onPeers = fn; peers[key] = sid; flush(); post({ t: "on", sid }); beat = setInterval(() => post({ t: "on", sid }), 4000); window.addEventListener("pagehide", bye); return Promise.resolve(); },
      leave: bye,
      send(call, kind, data) { (store[call] = store[call] || {})[kind] = data; post({ t: "sig", call, kind, data }); return Promise.resolve(); },
      watch(call, fn) { (subs[call] = subs[call] || []).push(fn); if (store[call]) fn(store[call]); return () => { subs[call] = (subs[call] || []).filter((x) => x !== fn); }; },
      clear(call) { delete store[call]; post({ t: "clear", call }); },
    };
  }

  // 운영: Firebase 무료 Realtime Database (사이트 구글 로그인 토큰을 그대로 넘김 · 두 번 로그인하지 않음)
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`) && window.firebase) return resolve();
      const el = document.createElement("script"); el.src = src; el.async = false;
      el.onload = () => resolve(); el.onerror = () => reject(Object.assign(new Error("Firebase 를 불러오지 못했어요."), { code: "network" }));
      document.head.appendChild(el);
    });
  }
  // 시험(localhost 만): ?fbemu → Firebase 에뮬레이터 + 가짜 구글 토큰 (capital-net.js 와 같은 방식)
  const fbEmu = (() => { try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("fbemu"); } catch (e) { return false; } })();
  async function fbSig() {
    const cfg = fbEmu ? { apiKey: "demo-key", authDomain: "demo-memoire.firebaseapp.com", projectId: "demo-memoire", databaseURL: "http://127.0.0.1:9000?ns=demo-memoire", appId: "1:1:web:1" } : fbCfg();
    if (!cfg.apiKey || !cfg.databaseURL) throw Object.assign(new Error("Firebase 설정이 없어요."), { code: "setup" });
    for (const f of ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-database-compat.js"]) await loadScript(SDK + f);
    const F = window.firebase;
    const name = "memoire-voice" + (fbEmu ? "-" + net().emu.as() : "");
    let app = F.apps.find((a) => a.name === name);
    if (!app) {
      app = F.initializeApp(cfg, name);
      if (fbEmu) { app.auth().useEmulator("http://127.0.0.1:9099"); app.database().useEmulator("127.0.0.1", 9000); }
    }
    const auth = app.auth();
    let user = await new Promise((res) => { const off = auth.onAuthStateChanged((u) => { off(); res(u); }); });
    if (!user) {
      let token = null; try { token = localStorage.getItem("jj.idToken"); } catch (e) {}
      if (fbEmu) { const u = net().emu.users()[net().emu.as()]; token = JSON.stringify({ sub: "emu-" + net().emu.as(), email: u.email.replace("preview.local", "test.local"), email_verified: true, name: u.name }); }
      if (!token) throw Object.assign(new Error("다시 로그인해 주세요."), { code: "auth" });
      try { user = (await auth.signInWithCredential(F.auth.GoogleAuthProvider.credential(token))).user; }
      catch (e) { throw Object.assign(new Error("로그인이 만료됐어요. 사이트를 새로고침해 주세요."), { code: "auth" }); }
    }
    const key = keyOf(user.email);
    const db = app.database();
    const onRef = db.ref("capital/voice/on");
    const mine = db.ref(`capital/voice/on/${key}`);
    let cb = null, offs = [];
    return {
      key,
      async join(fn) {
        cb = fn;
        await new Promise((resolve, reject) => {
          const h = (s) => {
            const v = s.val() || {}, out = {};
            Object.keys(v).forEach((k) => { if (v[k] && v[k].sid) out[k] = v[k].sid; });
            resolve(); cb && cb(out);
          };
          onRef.on("value", h, (e) => reject(Object.assign(new Error("음성 연결 규칙이 아직 없어요."), { code: "rules", detail: e && e.message })));
          offs.push(() => onRef.off("value", h));
        });
        await mine.onDisconnect().remove();
        await mine.set({ sid, at: F.database.ServerValue.TIMESTAMP });
      },
      leave() { offs.splice(0).forEach((f) => f()); mine.remove().catch(() => {}); mine.onDisconnect().cancel().catch(() => {}); },
      send(call, kind, data) { return db.ref(`capital/voice/sig/${call}/${kind}`).set(data); },
      watch(call, fn) {
        const r = db.ref(`capital/voice/sig/${call}`);
        const h = (s) => fn(s.val() || {});
        r.on("value", h, () => {});
        return () => r.off("value", h);
      },
      clear(call) { db.ref(`capital/voice/sig/${call}`).remove().catch(() => {}); },
    };
  }

  /* ---------- 통화 ---------- */
  function set(s, w) { st = s; why = w || ""; paint(); }

  async function start() {
    if (st !== "off" && st !== "failed" && st !== "denied" && st !== "error") return;
    const my = ++gen;
    set("starting");
    if (!window.RTCPeerConnection || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return set("error", "이 브라우저는 음성대화를 지원하지 않아요.");
    // 소리 재생은 누른 순간에 준비해야 아이폰에서 막히지 않음
    if (!audio) { audio = document.createElement("audio"); audio.autoplay = true; audio.setAttribute("playsinline", ""); audio.className = "cap-voice-audio"; document.body.appendChild(audio); }
    audio.play().catch(() => {});
    try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch (e) {}
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch (e) {
      return set("denied", e && e.name === "NotAllowedError" ? "마이크 허용이 필요해요. 설정에서 이 사이트의 마이크를 허용해 주세요." : "마이크를 켤 수 없어요.");
    }
    if (my !== gen) { stopTracks(); return; }
    muted = false;
    sid = rid();
    try {
      if (net() && net().mode() === "emu") { me = "p" + net().emu.as(); sig = localSig(me); }
      else { sig = await fbSig(); me = sig.key; }
      if (my !== gen) { sig.leave(); return; }
      set("waiting");
      await sig.join(onPeers);
    } catch (e) {
      cleanup();
      return set("error", e.code === "rules" ? "음성 연결 규칙이 아직 없어요(Firebase 규칙 게시 필요)." : e.message || "연결하지 못했어요.");
    }
  }

  // 지금 음성을 켠 사람 목록이 바뀔 때
  function onPeers(map) {
    if (!sig || st === "off") return;
    others = {};
    Object.keys(map).forEach((k) => { if (k !== me) others[k] = map[k]; });
    const ok = Object.keys(others)[0];
    if (!ok) { if (pc) { hangPeer(); } if (st !== "waiting") set("waiting"); return; }
    const id = [me + ":" + sid, ok + ":" + others[ok]].sort().join("~").replace(/[.#$\[\]\/]/g, "_");
    if (id === callId) return;          // 같은 상대 · 같은 접속
    hangPeer();
    callId = id;
    role = me < ok ? "caller" : "callee";
    dial();
  }

  function waitIce(p) {
    if (p.iceGatheringState === "complete") return Promise.resolve();
    return new Promise((res) => {
      const t = setTimeout(res, ICE_WAIT);
      p.addEventListener("icegatheringstatechange", () => { if (p.iceGatheringState === "complete") { clearTimeout(t); res(); } });
    });
  }

  function dial() {
    const id = callId, p = new RTCPeerConnection({ iceServers: ICE });
    pc = p;
    set("connecting");
    stream.getTracks().forEach((t) => p.addTrack(t, stream));
    p.ontrack = (e) => { if (audio) { audio.srcObject = e.streams[0] || new MediaStream([e.track]); audio.play().catch(() => {}); } };
    p.onconnectionstatechange = () => {
      if (pc !== p) return;
      const s = p.connectionState;
      if (s === "connected") { clearTimeout(connTimer); set("talking"); watchLevel(); }
      else if (s === "failed") fail();
      else if (s === "disconnected" && st === "talking") set("connecting");
    };
    clearTimeout(connTimer);
    connTimer = setTimeout(() => { if (pc === p && p.connectionState !== "connected") fail(); }, CONNECT_WAIT);
    let answered = false, offered = false;
    const offWatch = sig.watch(id, async (box) => {
      if (pc !== p) return;
      try {
        if (role === "callee" && box.offer && !offered) {
          offered = true;
          await p.setRemoteDescription(box.offer);
          await p.setLocalDescription(await p.createAnswer());
          await waitIce(p);
          if (pc === p) await sig.send(id, "answer", { type: "answer", sdp: p.localDescription.sdp });
        } else if (role === "caller" && box.answer && !answered) {
          answered = true;
          await p.setRemoteDescription(box.answer);
        }
      } catch (e) { console.warn("[voice]", e); if (pc === p) fail(); }
    });
    p._off = offWatch;
    if (role === "caller") {
      (async () => {
        try {
          await p.setLocalDescription(await p.createOffer({ offerToReceiveAudio: true }));
          await waitIce(p);
          if (pc === p) await sig.send(id, "offer", { type: "offer", sdp: p.localDescription.sdp });
        } catch (e) { console.warn("[voice]", e); if (pc === p) fail(); }
      })();
    }
  }

  function fail() {
    hangPeer(true);
    set("failed", "연결이 안 돼요. 둘 다 와이파이에 연결하고 다시 눌러 주세요.");
    // 실패해도 마이크 · 신호는 정리 — 다시 누르면 처음부터
    leaveAll();
  }

  // 상대와의 연결만 끊음 (마이크 · 대기 상태는 그대로)
  function hangPeer(keepState) {
    clearTimeout(connTimer); clearInterval(statTimer); speaking = false;
    if (pc) {
      const p = pc; pc = null;
      if (p._off) p._off();
      try { p.close(); } catch (e) {}
      if (role === "caller" && sig && callId) sig.clear(callId);
    }
    callId = null; role = null;
    if (audio) audio.srcObject = null;
    if (!keepState && st === "talking") set("waiting");
  }

  function stopTracks() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
  function leaveAll() {
    if (sig) { try { sig.leave(); } catch (e) {} sig = null; }
    stopTracks();
    others = {};
  }
  function cleanup() { hangPeer(true); leaveAll(); }

  function stop() {
    gen++;
    cleanup();
    muted = false;
    if (st !== "off") set("off");
  }

  function toggleMute() {
    if (!stream) return;
    muted = !muted;
    stream.getAudioTracks().forEach((t) => { t.enabled = !muted; });
    paint();
  }

  // 상대가 말하는 중인지(받는 소리 크기) — 버튼이 살짝 빛남. 저장 · 분석 없음
  function watchLevel() {
    clearInterval(statTimer);
    const p = pc;
    statTimer = setInterval(async () => {
      if (pc !== p || !p) return clearInterval(statTimer);
      try {
        let lvl = 0;
        (await p.getStats()).forEach((r) => { if (r.type === "inbound-rtp" && r.kind === "audio" && typeof r.audioLevel === "number") lvl = r.audioLevel; });
        const now = lvl > 0.02;
        if (now !== speaking) { speaking = now; paint(); }
      } catch (e) {}
    }, 300);
  }

  /* ---------- 화면 (사용자 2026-12-20 「음성대화 쪽 uiux 개선필요」 v6.3.3) ----------
   * 작은 단추(chip): 머리 줄 · 경기 판 톱니 옆 — 마이크 그림 + 모서리 상태 점(색 · 깜빡임)만. 좁아도 잘리지 않게 끊기 단추는 넣지 않음.
   * 상태 띠(bar): 지금 무슨 상태인지 한 줄 글 + 「내 소리 끄기」 · 「끊기」(실패면 「다시 시도」) — 로비는 머리 아래, 경기 판은 톱니 메뉴 안.
   * 상대 이름은 화면이 JJ.capitalVoice.peer 로 알려 줌(없으면 「상대」). */
  const MIC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>`;
  const MIC_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M4 4l16 16"/></svg>`;
  const WAVE = `<span class="cap-vwave" aria-hidden="true"><i></i><i></i><i></i></span>`;
  const isOff = () => st === "off" || st === "failed" || st === "denied" || st === "error";
  const peer = () => { try { return (api.peer && api.peer()) || "상대"; } catch (e) { return "상대"; } };
  // 단추 옆 짧은 글(넓은 화면에서만 보임)
  function short() {
    if (st === "talking") return muted ? "음소거" : "대화 중";
    return { off: "음성", starting: "준비 중", waiting: "기다리는 중", connecting: "잇는 중", failed: "연결 안 됨", denied: "마이크 꺼짐", error: "음성 안 됨" }[st];
  }
  // 상태 띠의 제목 · 설명
  function says() {
    const p = peer();
    if (st === "starting") return ["마이크를 켜는 중", "마이크 허용 창이 뜨면 「허용」을 눌러 주세요"];
    if (st === "waiting") return [`${p}을(를) 기다리는 중`, `${p}도 마이크를 누르면 이어져요`];
    if (st === "connecting") return [`${p}와(과) 잇는 중`, "몇 초만 기다려 주세요"];
    if (st === "talking") return muted ? ["내 소리 꺼짐", `${p}의 소리만 들려요`] : speaking ? [`${p}이(가) 말하는 중`, "음성대화 연결됨"] : [`${p}와(과) 대화 중`, "말하면 바로 들려요"];
    if (st === "failed") return ["연결 안 됨", "둘 다 와이파이에 연결하고 다시 시도해 주세요"];
    if (st === "denied") return ["마이크 꺼짐", why && !/허용/.test(why) ? why : "설정에서 이 사이트의 마이크를 허용해 주세요"];
    if (st === "error") return ["음성대화를 쓸 수 없어요", why];
    return ["", ""];
  }
  const josa = (t) => t.replace(/(.)(을\(를\)|와\(과\)|이\(가\))/g, (m, ch, j) => {
    const c = ch.charCodeAt(0) - 0xAC00, has = c >= 0 && c <= 11171 && c % 28 !== 0;
    return ch + (j[0] === "을" ? (has ? "을" : "를") : j[0] === "와" ? (has ? "과" : "와") : (has ? "이" : "가"));
  });

  function html() {
    const off = isOff();
    const cls = `cap-voice is-${st}${muted ? " is-muted" : ""}${speaking ? " is-heard" : ""}`;
    const label = off ? "음성대화 켜기" : muted ? "내 마이크 켜기" : "내 마이크 끄기";
    return `<span class="${cls}" data-voice-box><button class="cap-voice__btn" type="button" data-voice="${off ? "on" : "mute"}"${off ? "" : ` aria-pressed="${muted}"`} aria-label="${label} · 지금 ${JJ.esc(short())}">${muted && !off ? MIC_OFF : MIC}<span>${short()}</span><i class="cap-voice__dot"></i></button></span>`;
  }
  // where: "lobby" | "menu" — 꺼져 있으면 로비는 비움, 메뉴는 「음성대화 켜기」 한 줄
  function bar(where) {
    const w = where === "menu" ? "menu" : "lobby";
    const off = st === "off";
    if (off && w === "lobby") return `<div class="cap-vbar" data-voice-bar="${w}" hidden></div>`;
    if (off) return `<div class="cap-vbar is-off" data-voice-bar="${w}"><button class="cap-vbar__go" type="button" data-voice="on">${MIC}<span>음성대화 켜기</span></button></div>`;
    const [t, sub] = says().map(josa);
    const bad = st === "failed" || st === "denied" || st === "error";
    const icon = st === "talking" && !muted ? WAVE : muted ? MIC_OFF : MIC;
    const acts = bad
      ? `<button class="cap-vbar__b is-main" type="button" data-voice="on">다시 시도</button><button class="cap-vbar__b" type="button" data-voice="off" aria-label="닫기">닫기</button>`
      : `<button class="cap-vbar__b${muted ? " is-main" : ""}" type="button" data-voice="mute" aria-pressed="${muted}"${st === "starting" ? " disabled" : ""}>${muted ? "소리 켜기" : "음소거"}</button><button class="cap-vbar__b is-end" type="button" data-voice="off">끊기</button>`;
    return `<div class="cap-vbar is-${st}${muted ? " is-muted" : ""}${speaking ? " is-heard" : ""}" data-voice-bar="${w}" role="status" aria-live="polite">
      <span class="cap-vbar__ic">${icon}</span><span class="cap-vbar__txt"><b>${JJ.esc(t)}</b>${sub ? `<small>${JJ.esc(sub)}</small>` : ""}</span>
      <span class="cap-vbar__acts">${acts}</span></div>`;
  }
  let lastWhy = "";
  function paint() {
    document.querySelectorAll("[data-voice-box]").forEach((el) => { el.outerHTML = html(); });
    document.querySelectorAll("[data-voice-bar]").forEach((el) => { el.outerHTML = bar(el.dataset.voiceBar); });
    // 띠가 보이지 않는 곳(경기 판 · 메뉴 닫힘)에서만 실패 안내를 알림으로
    const bad = (st === "failed" || st === "denied" || st === "error") && why;
    if (bad && why !== lastWhy && !document.querySelector("[data-voice-bar]:not([hidden])") && JJ.toast) JJ.toast(why);
    lastWhy = bad ? why : "";
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-voice]");
    if (!b) return;
    const a = b.dataset.voice;
    if (a === "on") start();
    else if (a === "off") stop();
    else if (a === "mute") toggleMute();
  });

  const api = { html, bar, start, stop, toggleMute, peer: null, state: () => ({ st, why, muted, speaking, callId, role }) };
  return api;
})();
