/**
 * 심야 승강기 — 사이트에서 두 휴대폰을 잇는 길(duo.js 머리글의 link 와 같은 모양). 두 가지:
 *   us()   준호 · 조안(기본, 콜린스 2026-12-31 「그냥 서로 같이 입장하는거잖아」): 사이트의 구글 로그인을 그대로 넘겨 농장과 같은 `memoire-game` 칸의 elevator 에 둘이 앉음. 두 이메일만 되는 규칙은 이미 게시돼 있음(게임_설정_안내.md). 자리 { u 이 창, s, at }
 *   link() 다른 사람: 초대 링크 + 별명, 로그인 없음
 *   초대 방 = Firebase elevator/rooms/{열쇠 20자} 의 두 자리 a(방장) · b. 자리마다 { u 이름 없는 로그인, s 지금 상태 전체(글자), at }. 나가거나 끊기면 저절로 지워져 기록이 남지 않음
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
  let boot = null, bootUs = null, sdk = null, key = asked();
  addEventListener("hashchange", () => { key = asked() || key; });

  const load = () => sdk || (sdk = (async () => { if (!window.JJ_GAME && !emu) await script("../js/game-config.js"); for (const f of ["app", "auth", "database"]) await script(`${SDK}firebase-${f}-compat.js`); })().catch((e) => { sdk = null; throw e; }));
  const first = (auth) => new Promise((ok) => { const off = auth.onAuthStateChanged(() => { off(); ok(); }); });
  const app0 = (name, C) => firebase.apps.find((a) => a.name === name) || firebase.initializeApp(C, name), why = (w) => Object.assign(new Error(w), { why: w });

  /** 사이트의 구글 로그인 표(1시간짜리). 한 번 이으면 그 뒤로는 Firebase 가 로그인을 기억함 */
  function pass() { try { const t = localStorage.getItem("jj.idToken"), b = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), p = JSON.parse(atob(b)); return { t: p.exp * 1000 > Date.now() + 30000 ? t : null, email: p.email }; } catch (e) { return {}; } }
  const together = () => bootUs || (bootUs = (async () => {
    await load(); const C = emu ? conf() : window.JJ_GAME && JJ_GAME.firebase; if (!C) throw why("off");
    const app = app0("elevator-us", C), auth = app.auth(); if (emu && !auth.emulatorConfig) auth.useEmulator("http://127.0.0.1:9099"); await first(auth);
    const p = pass(), u = auth.currentUser; if (!u || p.email && u.email !== p.email) { if (!p.t) throw why("login"); await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(p.t)); }
    const full = (auth.currentUser.displayName || "").trim(), low = full.toLowerCase(), seat = localStorage.getItem("jj.game.seat"); let i = [["준호", "junho"], ["조안", "joan"]].findIndex((l) => l.some((x) => low.includes(x))); if (i < 0 && /^[01]$/.test(seat)) i = +seat;          // 농장(views/farm.js seatOf)과 같은 방법
    return { db: app.database(), name: ["준호", "조안"][i] || full.slice(0, 4) || "기사" };
  })().catch((e) => { bootUs = null; throw e; }));

  const connect = () => boot || (boot = (async () => {
    await load(); const C = conf(); if (!C) throw new Error("conf");
    const app = app0("elevator", C), auth = app.auth(); if (emu && !auth.emulatorConfig) auth.useEmulator("http://127.0.0.1:9099"); await first(auth); if (!auth.currentUser) await auth.signInAnonymously();
    return { db: app.database(), uid: auth.currentUser.uid };
  })().catch((e) => { boot = null; throw e; }));

  /** 이 창의 이름. 새로고침해도 같아서 자기 자리에 도로 앉음 */
  const tab = () => { let t = null; try { t = sessionStorage.getItem("ev.tab"); if (!t) sessionStorage.setItem("ev.tab", t = fresh()); } catch (e) { t = t || fresh(); } return t; };
  /** 준호 · 조안이 바로 같이 들어감. 못 들어가면 null — EV.net.why 에 "login" | "who"(다른 계정) | "full" | "off" */
  async function us() {
    api.why = ""; let F; try { F = await together(); } catch (e) { console.warn(e); api.why = e.why || (/credential|token/i.test(e.code || "") ? "login" : "off"); return null; }
    const id = tab(), room = F.db.ref("memoire-game/elevator"), mine = (s) => ({ u: id, s, at: firebase.database.ServerValue.TIMESTAMP }); let slot = null;
    try {
      const off = (await F.db.ref(".info/serverTimeOffset").once("value")).val() || 0, v = (await room.get()).val() || {}, free = (x) => !x || x.u === id || Date.now() + off - x.at > STALE;
      for (const k of ["a", "b"].sort((x, y) => (v[y] && v[y].u === id ? 1 : 0) - (v[x] && v[x].u === id ? 1 : 0))) if ((await room.child(k).transaction((x) => (free(x) ? mine("{}") : undefined), undefined, false)).committed) { slot = k; break; }      // 동시에 들어와도 한 자리에 한 사람
    } catch (e) { console.warn(e); api.why = /permission/i.test(String(e.code) + e.message) ? "who" : "off"; return null; }
    if (!slot) { api.why = "full"; return null; }
    return Object.assign(wire(F, room, slot, mine, (v) => v.u !== id), { us: true, name: F.name });
  }

  /** 초대 방에 들어감. 못 들어가면 null(방이 찼거나 연결이 안 됨 — EV.net.why 에 "full" | "off") */
  async function link() {
    api.why = ""; let F; try { F = await connect(); } catch (e) { console.warn(e); api.why = "off"; return null; }
    if (!key) key = fresh(); const code = key, room = F.db.ref("elevator/rooms/" + code), now = firebase.database.ServerValue.TIMESTAMP; let slot = null;
    const mine = (s) => ({ u: F.uid, s, at: now });
    try {
      const v = (await room.get()).val() || {}, off = (await F.db.ref(".info/serverTimeOffset").once("value")).val() || 0, free = (k) => !v[k] || Date.now() + off - v[k].at > STALE;
      for (const k of ["a", "b"]) if (free(k)) try { await room.child(k).set(mine("{}")); slot = k; break; } catch (e) {}      // 동시에 들어오면 규칙이 한쪽을 막고, 막힌 쪽은 다음 자리로
    } catch (e) { console.warn(e); api.why = "off"; return null; }
    if (!slot) { api.why = "full"; return null; }
    return Object.assign(wire(F, room, slot, mine), { invite: location.href.split("#")[0] + "#with=" + code });
  }

  /** 자리에 앉은 뒤: 내 상태를 쓰고 상대 자리를 봄. stolen(값) 내 자리를 다른 창이 가져갔는지(오래 끊겼을 때, 초대 방은 규칙이 막음) */
  function wire(F, room, slot, mine, stolen) {
    const me = room.child(slot), own = me.child("u"), other = room.child((slot === "a" ? "b" : "a") + "/s"), net = F.db.ref(".info/connected"); let cb = null, hot = "", last = "{}", sent = null, timer = 0, dead = false, seen = null;
    const write = () => { timer = 0; if (dead || last === sent) return; sent = last; me.set(mine(last)).catch(() => {}); };
    net.on("value", (x) => { if (!x.val() || dead) return; me.onDisconnect().remove(); sent = null; write(); });                  // 끊겼다 이어지면 자리를 다시 적음
    const beat = setInterval(() => { sent = null; write(); }, 8000);                                                           // 가만히 있어도 자리가 살아 있음을 알림
    other.on("value", (x) => { const v = x.val(); if (v == null) { if (seen !== null) { seen = null; cb && cb(null); } return; } if (v === seen) return; seen = v; tell(); });   // 상태 글자만 들음(자리 전체를 들으면 이름 · 시각까지 매번 받음)
    const tell = () => { let s; try { s = JSON.parse(seen); } catch (e) { return; } if (cb && s && Object.keys(s).length) cb({ id: slot === "a" ? "b" : "a", s }); };
    const stop = () => { dead = true; clearTimeout(timer); clearInterval(beat); net.off(); other.off(); own.off(); };
    if (stolen) own.on("value", (x) => { const u = x.val(); if (u && stolen({ u })) { stop(); me.onDisconnect().cancel(); cb && cb(null); } });
    return {
      me: slot,
      send(s) { last = JSON.stringify(s); const k = JSON.stringify([s.i, s.go && s.go.run]); if (k !== hot) { hot = k; clearTimeout(timer); write(); } else if (!timer) timer = setTimeout(write, GAP); },      // 누른 것 · 새 판은 바로
      onPeer(f) { cb = f; if (seen !== null) tell(); },
      close() { if (dead) return; stop(); me.onDisconnect().cancel(); me.remove().catch(() => {}); },
    };
  }
  /* 초대 링크로 온 사람: 19세 안내를 지나면 별명 칸을 바로 엶 */
  if (key) addEventListener("load", () => { const t = setInterval(() => { const m = document.querySelector("#modal"); if (!m || !m.hidden || document.body.dataset.mode !== "home" || !EV.duo) return; clearInterval(t); EV.duo.lobby(); }, 250); });
  const api = { link, us, why: "", get invited() { return !!asked(); } };
  return api;
})();
