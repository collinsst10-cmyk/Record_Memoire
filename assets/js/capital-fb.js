/**
 * MÉMOIRE CAPITAL — Firebase 통신 어댑터 (Part 1.5, 2026-12-19)
 * ---------------------------------------------------------
 * 폴링 없이 RTDB 구독으로 상태를 받고, 명령은 callable `capital` 로만 보냄(클라이언트는 게임 상태를 직접 못 씀).
 *  - 구독: capital/game/pub(공개) · capital/game/priv/{내 uid}(내 손패) · capital/game/events(새 연출 이벤트만)
 *          · .info/serverTimeOffset(서버 시계) · .info/connected(연결) · capital/presence(접속 상태)
 *  - 로그인: 사이트의 구글 로그인 토큰(ID 토큰)을 Firebase Auth 에 그대로 넘김 — 두 번 로그인하지 않음
 *  - 세션: 기기마다 sid. 같은 계정으로 다른 기기가 열면 서버가 예전 기기의 명령을 거절하고 여기서는 takenOver 로 알림
 *  - 재시도: 같은 cid 로만(서버가 한 번만 적용), 서버 시각 기준 8초가 지나면 다시 보내지 않음 → 오프라인 명령이 뒤늦게 실행되지 않음
 * 브라우저(sdk 는 gstatic 의 Firebase 모듈)와 node 시험(npm firebase) 모두에서 같은 코드가 돔.
 */
(function (root) {
  "use strict";
  const seqKey = (n) => String(n).padStart(9, "0");
  const rid = () => {
    try { return root.crypto.randomUUID().replace(/-/g, "").slice(0, 24); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
  };
  const RETRY = new Set(["unavailable", "internal", "deadline-exceeded", "unknown", "functions/unavailable", "functions/internal", "functions/deadline-exceeded", "functions/unknown"]);

  function create(o) {
    const Core = o.core;
    const { initializeApp } = o.sdk.app;
    const A = o.sdk.auth, D = o.sdk.db, F = o.sdk.fn;
    const app = initializeApp(o.config, o.appName || "memoire-capital");
    const auth = A.getAuth(app);
    const db = D.getDatabase(app);
    const fns = F.getFunctions(app, o.region || "asia-southeast1");
    if (o.emulator) {
      const h = o.emulator.host || "127.0.0.1";
      A.connectAuthEmulator(auth, `http://${h}:9099`, { disableWarnings: true });
      D.connectDatabaseEmulator(db, h, 9000);
      F.connectFunctionsEmulator(fns, h, 5001);
    }
    const callable = F.httpsCallable(fns, "capital", { timeout: 8000 });
    const sid = o.sid || rid();
    const L = { view: new Set(), events: new Set(), status: new Set() };
    const offs = [];
    let uid = null, user = null, pub = null, priv = null, offset = 0, connected = false, closed = false;
    let presence = {}, evStarted = false, lastSeq = 0, dueTimer = 0, dueFor = null;
    const status = () => ({ connected, takenOver: !!(priv && priv.sid && priv.sid !== sid), offset, other: otherOnline(), uid });
    const serverNow = () => Date.now() + offset;
    const emitStatus = () => L.status.forEach((fn) => fn(status()));

    function otherOnline() {
      return Object.keys(presence).some((u) => u !== uid && Object.values(presence[u] || {}).some((x) => x && x.online));
    }
    function view() {
      if (!pub || !user) return null;
      return Core.assemble(pub, priv && priv.hand ? priv : null, user, serverNow());
    }
    function emitView() {
      const v = view();
      if (!v) return;
      L.view.forEach((fn) => fn(v));
      armDue(v);
      emitStatus();
    }
    // 방어 창 마감 시각이 되면 서버에 한 번 알려 판정을 앞당김(서버 타이머도 따로 있음 — 둘 중 먼저 오는 쪽)
    function armDue(v) {
      const g = v.room && v.room.game, due = g && g.due;
      if (due === dueFor) return;
      clearTimeout(dueTimer); dueFor = due;
      if (!due || closed || o.autoTick === false) return;
      dueTimer = setTimeout(() => {
        const cur = pub && pub.room && pub.room.game;
        if (!closed && cur && cur.due === due) call("tick").catch(() => {});
      }, Math.max(0, due - serverNow()) + 150);
    }
    function listen(q, ev, fn) {
      const off = ev === "child" ? D.onChildAdded(q, fn) : D.onValue(q, fn);
      offs.push(off);
      return off;
    }

    async function start() {
      const token = await o.idToken();
      const cred = A.GoogleAuthProvider.credential(token);
      const uc = await A.signInWithCredential(auth, cred);
      uid = uc.user.uid;
      user = { email: String(uc.user.email || "").toLowerCase(), name: uc.user.displayName || uc.user.email };
      const hello = await callable({ op: "hello", sid });
      offset = (hello.data.serverTime || Date.now()) - Date.now();
      listen(D.ref(db, ".info/serverTimeOffset"), "value", (s) => { offset = Number(s.val()) || 0; });
      listen(D.ref(db, ".info/connected"), "value", (s) => {
        connected = !!s.val();
        if (connected && !closed) {
          const me = D.ref(db, `capital/presence/${uid}/${sid}`);
          D.onDisconnect(me).remove();
          D.set(me, { online: true, at: D.serverTimestamp() }).catch(() => {});
          // 다시 연결되면 마감이 지났을 수 있으니 판정 한 번 요청
          if (o.autoTick !== false && pub && pub.room && pub.room.game && pub.room.game.due && pub.room.game.due <= serverNow()) call("tick").catch(() => {});
        }
        emitStatus();
      });
      listen(D.ref(db, "capital/presence"), "value", (s) => { presence = s.val() || {}; emitStatus(); });
      listen(D.ref(db, `capital/game/priv/${uid}`), "value", (s) => { priv = s.val() ? JSON.parse(s.val()) : null; emitView(); });
      await new Promise((resolve) => {
        listen(D.ref(db, "capital/game/pub"), "value", (s) => {
          pub = s.val() ? JSON.parse(s.val()) : { room: null, past: [] };
          // 이벤트는 「지금」 이후 것만 — 재접속 · 새로고침 때 지난 연출을 다시 틀지 않음
          if (!evStarted) { evStarted = true; lastSeq = (pub.room && pub.room.game && pub.room.game.seq) || 0; startEvents(); }
          emitView();
          resolve();
        });
      });
      return { uid, user, sid };
    }
    function startEvents() {
      const q = D.query(D.ref(db, "capital/game/events"), D.orderByKey(), D.startAfter(seqKey(lastSeq)));
      listen(q, "child", (s) => {
        const e = JSON.parse(s.val());
        if (e.seq <= lastSeq) return;            // 중복 · 역순 방지
        lastSeq = e.seq;
        L.events.forEach((fn) => fn(e, serverNow()));
      });
    }

    async function call(op, extra) {
      const at = serverNow();
      const data = Object.assign({ op, sid, at }, extra || {});
      if (!["state", "tick", "hello"].includes(op) && !data.cid) data.cid = rid();
      for (let n = 0; ; n++) {
        try {
          const r = await callable(data);
          return r.data;
        } catch (e) {
          const code = e.details && e.details.code ? e.details.code : String(e.code || "");
          if (n < 2 && RETRY.has(code) && serverNow() - at < 8000) { await new Promise((r) => setTimeout(r, 300 * (n + 1))); continue; }
          const err = new Error(e.message || "처리하지 못했어요."); err.code = code.replace(/^functions\//, ""); throw err;
        }
      }
    }

    function close() {
      if (closed) return;
      closed = true;
      clearTimeout(dueTimer);
      offs.splice(0).forEach((off) => off());
      if (uid) D.remove(D.ref(db, `capital/presence/${uid}/${sid}`)).catch(() => {});
      L.view.clear(); L.events.clear(); L.status.clear();
    }

    return {
      start, call, close, serverNow, status, view,
      onView(fn) { L.view.add(fn); return () => L.view.delete(fn); },
      onEvent(fn) { L.events.add(fn); return () => L.events.delete(fn); },
      onStatus(fn) { L.status.add(fn); return () => L.status.delete(fn); },
      listenerCount: () => offs.length,
      // 시험용: 연결 끊기 · 잇기 (브라우저에서는 백그라운드 · 네트워크 전환 때 SDK 가 스스로 함)
      offline: () => D.goOffline(db), online: () => D.goOnline(db),
      sid,
    };
  }

  const api = { create, seqKey };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.JJ = root.JJ || {}; root.JJ.capitalFb = api; }
})(typeof window !== "undefined" ? window : globalThis);
