/**
 * 심야 승강기 — 사이트에서 두 휴대폰을 잇는 길(duo.js 머리글의 link 와 같은 모양). 초대 링크 + 별명, 로그인 없음
 *   방 = Firebase elevator/rooms/{열쇠 20자} 의 두 자리 a(방장) · b. 자리마다 { u 이름 없는 로그인, s 지금 상태 전체(글자), at }. 나가거나 끊기면 저절로 지워져 기록이 남지 않음
 *   자리는 둘뿐이고 자기 자리만 고칠 수 있음(database.rules.json 의 elevator, 시험 scripts/elevator/net-check.cjs). 데이터베이스는 CREW MARBLE 과 나눠 쓰지만 칸은 따로
 *   duo.js 는 화면 한 장마다 send 를 부르므로 GAP(밀리초)에 한 번만 마지막 상태를 씀
 */
window.EV = window.EV || {};
EV.net = (function () {
  const SDK = "https://cdn.jsdelivr.net/npm/firebase@13.5.1/", GAP = 50, STALE = 20000, emu = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]emu\b/.test(location.search);
  const conf = () => emu ? { apiKey: "demo", projectId: "demo-ev", databaseURL: "http://127.0.0.1:9000?ns=demo-ev" } : window.JJ_GAME && JJ_GAME.firebase && Object.assign({}, JJ_GAME.firebase, { databaseURL: "https://memoire-f8872-marble.asia-southeast1.firebasedatabase.app" });
  const script = (src) => new Promise((ok, no) => { const e = document.createElement("script"); e.src = src; e.onload = ok; e.onerror = () => { e.remove(); no(new Error("sdk")); }; document.head.append(e); });
  const asked = () => (/^#with=([\w-]{20})$/.exec(location.hash) || [])[1] || null;                   // 초대 링크로 들어왔으면 그 방의 열쇠
  const fresh = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(15)))).replace(/\+/g, "-").replace(/\//g, "_");
  let boot = null, key = asked();
  addEventListener("hashchange", () => { key = asked() || key; });

  const connect = () => boot || (boot = (async () => {
    if (!window.JJ_GAME && !emu) await script("../js/game-config.js"); const C = conf(); if (!C) throw new Error("conf");
    for (const f of ["app", "auth", "database"]) await script(`${SDK}firebase-${f}-compat.js`);
    const app = firebase.initializeApp(C, "elevator"), auth = app.auth(); if (emu) auth.useEmulator("http://127.0.0.1:9099");
    await new Promise((ok) => { const off = auth.onAuthStateChanged(() => { off(); ok(); }); }); if (!auth.currentUser) await auth.signInAnonymously();
    return { db: app.database(), uid: auth.currentUser.uid };
  })().catch((e) => { boot = null; throw e; }));

  /** 방에 들어감. 못 들어가면 null(방이 찼거나 연결이 안 됨 — EV.net.why 에 "full" | "off") */
  async function link() {
    api.why = ""; let F; try { F = await connect(); } catch (e) { console.warn(e); api.why = "off"; return null; }
    if (!key) key = fresh(); const code = key, room = F.db.ref("elevator/rooms/" + code), now = firebase.database.ServerValue.TIMESTAMP; let slot = null;
    const mine = (s) => ({ u: F.uid, s, at: now });
    try {
      const v = (await room.get()).val() || {}, off = (await F.db.ref(".info/serverTimeOffset").once("value")).val() || 0, free = (k) => !v[k] || Date.now() + off - v[k].at > STALE;
      for (const k of ["a", "b"]) if (free(k)) try { await room.child(k).set(mine("{}")); slot = k; break; } catch (e) {}      // 동시에 들어오면 규칙이 한쪽을 막고, 막힌 쪽은 다음 자리로
    } catch (e) { console.warn(e); api.why = "off"; return null; }
    if (!slot) { api.why = "full"; return null; }
    const me = room.child(slot), other = room.child(slot === "a" ? "b" : "a"), wire = F.db.ref(".info/connected"); let cb = null, hot = "", last = "{}", sent = null, timer = 0, dead = false, seen = null;
    const write = () => { timer = 0; if (dead || last === sent) return; sent = last; me.set(mine(last)).catch(() => {}); };
    wire.on("value", (x) => { if (!x.val() || dead) return; me.onDisconnect().remove(); sent = null; write(); });                  // 끊겼다 이어지면 자리를 다시 적음
    const beat = setInterval(() => { sent = null; write(); }, 8000);                                                           // 가만히 있어도 자리가 살아 있음을 알림
    other.on("value", (x) => { const v = x.val(); if (!v) { if (seen !== null) { seen = null; cb && cb(null); } return; } if (v.s === seen) return; seen = v.s; tell(); });
    const tell = () => { let s; try { s = JSON.parse(seen); } catch (e) { return; } if (cb && s && Object.keys(s).length) cb({ id: slot === "a" ? "b" : "a", s }); };
    return {
      me: slot, invite: location.href.split("#")[0] + "#with=" + code,
      send(s) { last = JSON.stringify(s); const k = JSON.stringify([s.i, s.go && s.go.run]); if (k !== hot) { hot = k; clearTimeout(timer); write(); } else if (!timer) timer = setTimeout(write, GAP); },      // 누른 것 · 새 판은 바로
      onPeer(f) { cb = f; if (seen !== null) tell(); },
      close() { if (dead) return; dead = true; clearTimeout(timer); clearInterval(beat); wire.off(); other.off(); me.onDisconnect().cancel(); me.remove().catch(() => {}); },
    };
  }
  /* 초대 링크로 온 사람: 19세 안내를 지나면 별명 칸을 바로 엶 */
  if (key) addEventListener("load", () => { const t = setInterval(() => { const m = document.querySelector("#modal"); if (!m || !m.hidden || document.body.dataset.mode !== "home" || !EV.duo) return; clearInterval(t); EV.duo.lobby(); }, 250); });
  const api = { link, why: "", get invited() { return !!asked(); } };
  return api;
})();
