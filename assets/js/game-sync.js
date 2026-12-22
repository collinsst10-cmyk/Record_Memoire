/**
 * 추억 부자 — 두 휴대폰 잇기 (사용자 결정 2026-12-19: 게임 판만 Firebase 실시간 저장소, 사이트 나머지는 그대로)
 * ---------------------------------------------------------
 * 게임 판 하나를 Firebase Realtime Database 의 `memoire-game/room` 에 둠: { rev, s: 상태 JSON 글자, by, at }
 *   - 수를 두면 트랜잭션 안에서 JJ.gameEngine.apply 로 새 상태를 계산해 씀 → 두 사람이 동시에 눌러도 하나만 통과
 *   - 상태를 글자 하나로 두는 까닭: Realtime Database 는 빈 배열 · 빈 객체를 지워 버림
 *   - 접속 표시: memoire-game/online/p0 · p1 (창을 닫으면 저절로 지워짐)
 * 로그인: 사이트의 구글 로그인 토큰(id_token)을 그대로 Firebase 에 넘김 — 접근은 Firebase 규칙에서 두 이메일만
 * 설정값은 game-config.js (공개돼도 되는 값), 설정 방법은 게임_설정_안내.md
 * 로컬 미리보기(?preview): Firebase 대신 이 브라우저의 localStorage — 탭 두 개(?preview&as=0 · ?preview&as=1)로 대전 시험
 */
window.JJ = window.JJ || {};
JJ.gameSync = (function () {
  const E = JJ.gameEngine;
  const SDK = "https://cdn.jsdelivr.net/npm/firebase@13.5.1/";
  const cfg = (window.JJ_GAME || {}).firebase || {};
  const local = !JJ.cloud.enabled;
  const ready = local || !!(cfg.apiKey && cfg.databaseURL);
  const LKEY = "jj.game.local";

  let booting = null;
  let db = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("게임 서버 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."));
      document.head.appendChild(s);
    });
  }
  function freshToken() {
    let t = null;
    try { t = localStorage.getItem("jj.idToken"); } catch (e) {}
    try {
      const p = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      return p.exp * 1000 > Date.now() + 60000 ? t : null;
    } catch (e) { return null; }
  }

  async function boot() {
    if (local) return;
    if (!ready) throw new Error("게임 서버 설정이 아직 없어요.");
    if (booting) return booting;
    booting = (async () => {
      for (const f of ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-database-compat.js"]) await loadScript(SDK + f);
      const fb = window.firebase;
      // 캐피탈 딜 알림 · 음성이 이름 붙은 앱을 먼저 만들었어도 기본 앱은 따로 만들어야 함(apps.length 로 보면 건너뛰어 「No Firebase App」 오류)
      if (!fb.apps.some((a) => a.name === "[DEFAULT]")) fb.initializeApp(cfg);
      const auth = fb.auth();
      await new Promise((r) => { const off = auth.onAuthStateChanged(() => { off(); r(); }); });
      const me = (JJ.cloud.user() || {}).email || "";
      if (!auth.currentUser || (me && auth.currentUser.email !== me)) {
        let t = freshToken();
        if (!t) { await JJ.cloud.api("me"); t = freshToken(); } // 토큰이 오래됐으면 사이트 로그인을 새로 받음
        if (!t) throw new Error("로그인이 필요해요.");
        await auth.signInWithCredential(fb.auth.GoogleAuthProvider.credential(t));
      }
      db = fb.database().ref("memoire-game");
    })();
    booting.catch(() => { booting = null; });
    return booting;
  }

  const parse = (room) => {
    if (!room || !room.s) return null;
    try { return { rev: room.rev || 0, state: JSON.parse(room.s), by: room.by }; } catch (e) { return null; }
  };

  /* ---------- 미리보기: localStorage ---------- */
  const lread = () => { try { return JSON.parse(localStorage.getItem(LKEY) || "null"); } catch (e) { return null; } };
  const lwrite = (room) => {
    localStorage.setItem(LKEY, JSON.stringify(room));
    window.dispatchEvent(new CustomEvent("jj:game-local"));
  };

  // 판이 바뀔 때마다 cb({ rev, state } | null)
  function watch(cb, onError) {
    if (local) {
      const fire = () => cb(parse(lread()));
      const onStore = (e) => { if (e.key === LKEY) fire(); };
      window.addEventListener("storage", onStore);
      window.addEventListener("jj:game-local", fire);
      fire();
      return () => { window.removeEventListener("storage", onStore); window.removeEventListener("jj:game-local", fire); };
    }
    let off = null, dead = false;
    boot().then(() => {
      if (dead) return;
      const room = db.child("room");
      const h = room.on("value", (snap) => cb(parse(snap.val())), (e) => onError && onError(e));
      off = () => room.off("value", h);
    }, (e) => onError && onError(e));
    return () => { dead = true; if (off) off(); };
  }

  // 수 두기 — 트랜잭션 안에서 규칙 적용. 안 되는 수면 그 이유(Error)로 거절
  async function move(who, mv) {
    if (local) {
      const cur = parse(lread());
      if (!cur) throw new Error("진행 중인 게임이 없어요.");
      const next = E.apply(cur.state, who, mv);
      lwrite({ rev: cur.rev + 1, s: JSON.stringify(next), by: who, at: Date.now() });
      return next;
    }
    await boot();
    let err = null, next = null;
    const res = await db.child("room").transaction((room) => {
      err = null;
      const cur = parse(room);
      if (!cur) { err = new Error("진행 중인 게임이 없어요."); return; }
      try { next = E.apply(cur.state, who, mv); } catch (e) { err = e; return; }
      return { rev: cur.rev + 1, s: JSON.stringify(next), by: who, at: Date.now() };
    }, undefined, false);
    if (err) throw err;
    if (!res.committed) throw new Error("저장하지 못했어요. 다시 눌러 주세요.");
    return next;
  }

  // 새 게임 (진행 중인 판을 덮어씀 — 화면에서 두 번 눌러 확인)
  async function reset(names, by) {
    const state = E.newGame({ names, now: new Date().toISOString() });
    const room = { rev: 1, s: JSON.stringify(state), by, at: Date.now() };
    if (local) { lwrite(Object.assign(room, { rev: ((lread() || {}).rev || 0) + 1 })); return state; }
    await boot();
    await db.child("room").transaction((cur) => Object.assign(room, { rev: ((cur && cur.rev) || 0) + 1 }), undefined, false);
    return state;
  }

  // 접속 표시: 내 자리를 켜 두고, 상대가 들어와 있는지 cb(true|false)
  function presence(seat, cb) {
    if (local) { cb(true); return () => {}; }
    let off = null, dead = false;
    boot().then(() => {
      if (dead) return;
      const mine = db.child("online/p" + seat), theirs = db.child("online/p" + (1 - seat));
      const conn = window.firebase.database().ref(".info/connected");
      const hc = conn.on("value", (s) => {
        if (!s.val()) return;
        mine.onDisconnect().remove().then(() => mine.set(Date.now()));
      });
      const ht = theirs.on("value", (s) => cb(!!s.val()));
      off = () => { conn.off("value", hc); theirs.off("value", ht); mine.remove(); };
    }, () => {});
    return () => { dead = true; if (off) off(); };
  }

  return { ready, local, boot, watch, move, reset, presence };
})();
