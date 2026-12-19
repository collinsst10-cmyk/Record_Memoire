/**
 * MÉMOIRE CAPITAL — 실시간 받기 어댑터 (무료 방식, 2026-12-19)
 * ---------------------------------------------------------
 * 판정 · 저장은 Apps Script(지금 서버) 그대로. 서버가 판정 결과를 Firebase Realtime Database(무료 Spark)에 써 주면
 * 여기서 구독으로 받음 → 경기 중 폴링 없음. 클라이언트는 게임 상태를 쓰지 못함(규칙) — 접속 표시만 씀.
 *  - 구독: capital/game/pub(공개) · capital/game/priv/{내 이메일키}(내 손패) · capital/game/events/{경기id}(새 연출만)
 *          · .info/serverTimeOffset(서버 시계) · .info/connected(연결) · capital/presence(접속 상태)
 *  - 로그인: 사이트의 구글 로그인 토큰을 Firebase Auth 에 그대로 넘김(두 번 로그인하지 않음, 무료)
 *  - 명령: o.send(data) → Apps Script 'capital'. 기기마다 sid — 같은 계정 다른 기기가 열면 예전 기기는 takenOver.
 *  - 재시도: 같은 cid 로만(서버가 한 번만 적용), 8초가 지나면 다시 보내지 않음 · 10초 넘은 명령은 서버가 stale 로 거절.
 *  - 방어 창 마감: 서버 타이머가 없으므로(무료) 두 기기가 마감 시각에 tick 을 보냄. 판정은 서버가 저장된 시각으로 —
 *    둘 다 꺼져 있어도 다음 요청 때 그 시각 기준으로 처리(결과는 같음).
 * 브라우저(compat SDK 를 감싼 sdk)와 node 시험(npm firebase) 모두에서 같은 코드가 돔.
 */
(function (root) {
  "use strict";
  const seqKey = (n) => String(n).padStart(9, "0");
  const keyOf = (email) => String(email || "").toLowerCase().replace(/\./g, ",");
  const rid = () => {
    try { return root.crypto.randomUUID().replace(/-/g, "").slice(0, 24); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
  };
  const RETRY = new Set(["network", "unavailable", "internal", "deadline-exceeded", "unknown"]);

  function create(o) {
    const Core = o.core;
    const A = o.sdk.auth, D = o.sdk.db;
    const app = o.sdk.app.initializeApp(o.config, o.appName || "memoire-capital");
    const auth = A.getAuth(app);
    const db = D.getDatabase(app);
    if (o.emulator) {
      const h = o.emulator.host || "127.0.0.1";
      A.connectAuthEmulator(auth, `http://${h}:9099`, { disableWarnings: true });
      D.connectDatabaseEmulator(db, h, 9000);
    }
    const sid = o.sid || rid();
    const L = { view: new Set(), events: new Set(), status: new Set() };
    const offs = [];
    let key = null, user = null, pub = null, priv = null, offset = 0, connected = false, closed = false, started = false;
    const seenSeq = {};   // 경기 id → 마지막으로 넘긴 seq (구독을 다시 걸어도 같은 연출을 두 번 넘기지 않음)
    let presence = {}, evGame = null, evOff = null, lastSeq = 0, dueTimer = 0, dueFor = null, resp = null;
    const status = () => ({ connected, takenOver: !!(priv && priv.sid && priv.sid !== sid), offset, other: otherOnline(), key });
    const serverNow = () => Date.now() + offset;
    const emitStatus = () => L.status.forEach((fn) => fn(status()));

    function otherOnline() {
      return Object.keys(presence).some((k) => k !== key && Object.values(presence[k] || {}).some((x) => x && x.online));
    }
    const gameOf = (v) => v && v.room && v.room.game;
    // 지금 화면: 구독으로 받은 공개 + 내 것. 명령 응답으로 받은 화면이 더 새것이면 그것(구독이 조금 늦게 올 때)
    function view() {
      if (!pub || !user) return resp;
      const v = Core.assemble(pub, priv && priv.hand ? priv : null, user, serverNow());
      const a = gameOf(v), b = gameOf(resp);
      if (b && a && a.id === b.id && (b.ver > a.ver || (b.ver === a.ver && b.pv > a.pv))) return resp;
      return v;
    }
    function emitView() {
      const v = view();
      if (!v) return;
      L.view.forEach((fn) => fn(v));
      armDue(v);
      watchEvents(gameOf(v));
      emitStatus();
    }
    // 방어 창 ACK 대기 · 마감 시각이 되면 서버에 한 번 알림(무료 방식의 서버 타이머 대신 — 두 기기 중 먼저 온 쪽)
    function armDue(v) {
      const g = gameOf(v), due = g && g.due;
      if (due === dueFor) return;
      clearTimeout(dueTimer); dueFor = due;
      if (!due || closed || o.autoTick === false) return;
      dueTimer = setTimeout(() => {
        const cur = pub && pub.room && pub.room.game;
        if (!closed && cur && cur.due === due) call("tick").catch(() => {});
      }, Math.max(0, due - serverNow()) + 150 + Math.floor(Math.random() * 120));
    }
    function listen(q, ev, fn, onErr) {
      const err = onErr || (() => {});
      const off = ev === "child" ? D.onChildAdded(q, fn, err) : D.onValue(q, fn, err);
      offs.push(off);
      return off;
    }
    // 연출 이벤트: 경기마다 따로, 「지금」 이후 것만 — 재접속 · 새로고침 때 지난 연출을 다시 받지 않음
    function watchEvents(g) {
      const id = g ? g.id : null;
      if (id === evGame || closed) return;
      if (evOff) { evOff(); const i = offs.indexOf(evOff); if (i >= 0) offs.splice(i, 1); evOff = null; }
      evGame = id;
      if (!id) return;
      // 처음 연 화면: 지금까지 것은 건너뜀 · 보는 중 새로 시작한 경기: 처음부터 · 같은 경기를 다시 구독하면 받은 곳 다음부터
      lastSeq = id in seenSeq ? seenSeq[id] : started ? 0 : g.seq || 0;
      const q = D.query(D.ref(db, `capital/game/events/${id}`), D.orderByKey(), D.startAfter(seqKey(lastSeq)));
      evOff = listen(q, "child", (s) => {
        const e = JSON.parse(s.val());
        if (e.seq <= lastSeq) return;            // 중복 · 역순 방지
        lastSeq = seenSeq[id] = e.seq;
        L.events.forEach((fn) => fn(e, serverNow()));
      });
    }

    async function start() {
      const token = await o.idToken();
      const uc = await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(token));
      user = { email: String(uc.user.email || "").toLowerCase(), name: uc.user.displayName || uc.user.email };
      key = keyOf(user.email);
      listen(D.ref(db, ".info/serverTimeOffset"), "value", (s) => { offset = Number(s.val()) || 0; });
      listen(D.ref(db, ".info/connected"), "value", (s) => {
        connected = !!s.val();
        if (connected && !closed) {
          const me = D.ref(db, `capital/presence/${key}/${sid}`);
          D.onDisconnect(me).remove();
          D.set(me, { online: true, at: D.serverTimestamp() }).catch(() => {});
          // 다시 연결되면 그사이 마감이 지났을 수 있으니 판정 한 번 요청
          const g = pub && pub.room && pub.room.game;
          if (started && o.autoTick !== false && g && g.due && g.due <= serverNow()) call("tick").catch(() => {});
        }
        emitStatus();
      });
      listen(D.ref(db, "capital/presence"), "value", (s) => { presence = s.val() || {}; emitStatus(); });
      // 읽기가 거절되면(규칙의 이메일이 다름 등) 기다리지 않고 실패로 — 화면이 멈추지 않고 폴링으로 돌아감 (2026-12-19 v6.0.2)
      let denied = null;
      const deny = (what) => (e) => { denied = denied || Object.assign(new Error(`실시간 데이터를 읽지 못했어요(${what}).`), { code: "fb_denied", detail: String(e && (e.code || e.message) || "") }); L.status.forEach((fn) => fn(Object.assign(status(), { broken: denied }))); };
      listen(D.ref(db, `capital/game/priv/${key}`), "value", (s) => { priv = s.val() ? JSON.parse(s.val()) : null; emitView(); }, deny("내 카드"));
      // 이 기기를 지금 기기로(서버가 sid 를 기록 → 구독에 반영됨)
      const hello = await call("hello");
      await new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(denied || Object.assign(new Error("실시간 연결이 늦어요."), { code: "fb_timeout" })), o.startTimeout || 8000);
        listen(D.ref(db, "capital/game/pub"), "value", (s) => {
          pub = s.val() ? JSON.parse(s.val()) : null;
          if (!pub && hello && hello.view) resp = hello.view;    // 아직 아무도 쓰지 않은 데이터베이스
          emitView();
          if (started) return;
          started = true;
          clearTimeout(t);
          resolve();
        }, (e) => { clearTimeout(t); deny("경기판")(e); reject(denied); });
      });
      if (denied) throw denied;
      return { user, sid, live: hello && hello.live };
    }

    async function call(op, extra) {
      const at = serverNow();
      const data = Object.assign({ op, sid, at }, extra || {});
      if (!["state", "tick", "hello"].includes(op) && !data.cid) data.cid = rid();
      for (let n = 0; ; n++) {
        try {
          const r = await o.send(data);
          if (r && r.capital) {
            const g = gameOf(r.capital), cur = gameOf(view());
            if (!cur || !g || g.id !== cur.id || g.ver > cur.ver || (g.ver === cur.ver && g.pv >= cur.pv)) resp = r.capital;
          }
          if (r && r.capital && !closed) emitView();
          return { view: view(), live: r ? r.live : null, dup: !!(r && r.dup) };
        } catch (e) {
          const code = String(e.code || "");
          if (n < 2 && RETRY.has(code) && serverNow() - at < 8000) { await new Promise((res) => setTimeout(res, 300 * (n + 1))); continue; }
          const err = new Error(e.message || "처리하지 못했어요."); err.code = code; err.view = e.view || null; throw err;
        }
      }
    }

    function close() {
      if (closed) return;
      closed = true;
      clearTimeout(dueTimer);
      offs.splice(0).forEach((off) => off());
      evOff = null;
      if (key) D.remove(D.ref(db, `capital/presence/${key}/${sid}`)).catch(() => {});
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

  const api = { create, seqKey, keyOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.JJ = root.JJ || {}; root.JJ.capitalFb = api; }
})(typeof window !== "undefined" ? window : globalThis);
