/**
 * CREW MARBLE — 판 잇기. 화면(app.js)은 어느 쪽이든 같은 모양으로 씀:
 *   { mine: 내 자리 | null(한 기기), send(수), leave(), now() } · onState(상태, 방)
 * local  : 한 기기로 함께(2~4명). 규칙을 이 브라우저에서 돌리고 localStorage 에 저장 — 새로고침해도 이어짐
 * online : 방 번호로 각자 기기. 서버 함수 `marble` 이 판정하고 화면은 marble/rooms/{방} 한 곳만 구독
 *   쓰기 = 수 하나에 서버 트랜잭션 한 번(말 위치 · 연출은 보내지 않음), 접속 표시는 들어올 때 한 번 · 나갈 때 한 번
 */
(function (root) {
  const CM = root.CM, G = CM.engine, B = CM.bot, K = CM.pack, KEY = "cm.local", ROOM = "cm.room", SDK = "https://cdn.jsdelivr.net/npm/firebase@13.5.1/";
  const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };

  function saved() { const s = read(KEY); return s && s.v === 6 && s.phase !== "end" ? s : null; }
  function local(o) {
    const vk = KEY + ".rule", vr = o.resume && read(vk); K.use(null); if (vr && vr.ver !== K.ver) { try { K.learn(vr.ver, vr.text); K.use(vr.ver); } catch (e) {} } // 이어서 하는 판은 시작할 때의 숫자로
    let s = o.state || (o.resume ? saved() : null) || G.create({ players: o.players, team: o.team, mode: o.mode, map: o.map, timer: false, duel: CM.order.deal(o.players.length, o.team, G.rng(seed()), o.picks) }, G.rng(seed()), Date.now());
    if (!o.resume) localStorage.setItem(vk, JSON.stringify({ ver: K.ver, text: K.base }));
    if (o.resume && s.limit) s.limit += Math.max(0, Date.now() - s.seen); // 꺼 둔 동안은 시간이 가지 않음
    // 컴퓨터 성향은 상태와 따로 보관하고, 끝나면 s.styles 로 공개
    const sk = read(KEY + ".styles"), styles = sk && sk.id === s.id ? sk.v : B.styles(s.players.length, G.rng(seed())); localStorage.setItem(KEY + ".styles", JSON.stringify({ id: s.id, v: styles }));
    const step = (seat, m) => { s = G.apply(s, seat, m, { rnd: G.rng(seed()), now: Date.now() }); if (s.phase === "end") s.styles = styles; keep(); o.onState(s, null); };
    const keep = () => localStorage.setItem(KEY, JSON.stringify(s)); keep();
    setTimeout(() => o.onState(s, null), 0);
    return { mine: null, now: () => Date.now(), async send(m) { step(m.k === "quit" ? m.seat : G.actor(s), m); }, async com() { const k = G.actor(s); if (G.isCom(s)) step(k, B.choose(s, k, s.players[k].level, styles[k], G.rng(seed()))); }, leave() { }, close() { } };
  }

  // 운영: 사이트의 구글 로그인을 그대로 넘겨 씀(다른 게임과 같음). 로그인하지 않았거나 다른 계정이면 code "login"
  async function google(auth) {
    const t = localStorage.getItem("jj.idToken"); let p = null; try { p = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch (e) {}
    const no = LOGIN; if (!p || !p.email) throw no();
    const u = auth.currentUser; if (u && !u.isAnonymous && u.email === p.email) return;
    if (!(p.exp * 1000 > Date.now() + 30000)) throw no();
    await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(t)).catch((e) => { throw /network/.test(e.code || "") ? new Error("게임 서버에 연결하지 못했어요.") : no(); });
  }

  // 초대 링크로 온 손님(사이트 로그인이 없는 기기): 이름 없는 로그인으로 그 방에만 들어감
  const LOGIN = () => Object.assign(new Error("온라인은 사이트에 로그인한 뒤에 할 수 있어요."), { code: "login" });
  const guest = () => !!CM.config.google && !localStorage.getItem("jj.idToken") && !!localStorage.getItem("cm.guest");
  const anon = (auth) => auth.signInAnonymously().catch((e) => { throw new Error(/admin-restricted|operation-not-allowed/.test(e.code || "") ? "온라인 설정(익명 로그인)이 아직 켜지지 않았어요." : "게임 서버에 연결하지 못했어요."); });
  let boot = null;
  function script(src) { return new Promise((ok, no) => { const e = document.createElement("script"); e.src = src; e.onload = ok; e.onerror = () => no(new Error("게임 서버 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.")); document.head.append(e); }); }
  function connect(key) { // key: 초대 열쇠. 있으면 사이트 로그인이 없어도 손님으로 이어짐
    if (boot) return boot;
    boot = (async () => {
      const C = CM.config; if (!C.online || !C.firebase) throw new Error("온라인은 아직 준비 중이에요.");
      for (const f of ["app", "auth", "database", "functions"]) await script(`${CM.sdk || SDK}firebase-${f}-compat.js`);
      const app = firebase.apps.find((a) => a.name === "crew-marble") || firebase.initializeApp(C.firebase, "crew-marble"), auth = app.auth(), db = app.database(), fn = app.functions(C.region);
      if (C.emu && !app.emu) { app.emu = true; auth.useEmulator("http://127.0.0.1:9099"); fn.useEmulator("127.0.0.1", 5001); }
      await new Promise((ok) => { const off = auth.onAuthStateChanged(() => { off(); ok(); }); });
      if (C.google) await google(auth).catch(async (e) => { if (e.code !== "login" || !(key || guest())) throw e; if (!auth.currentUser || !auth.currentUser.isAnonymous) await anon(auth); });
      else if (!auth.currentUser) await anon(auth);
      let skew = 0; db.ref(".info/serverTimeOffset").on("value", (v) => { skew = v.val() || 0; });
      const call = fn.httpsCallable(C.fn || "marble", { timeout: 20000 });
      const ask = async (d) => { try { return (await call(d)).data; } catch (e) { const c = (e.details && e.details.code) || e.code || ""; const x = new Error(/internal|unavailable|deadline/.test(c) ? "서버와 연결이 잠깐 끊겼어요. 다시 눌러 주세요." : e.message.replace(/ \[\d+\]$/, "")); x.code = c; throw x; } };
      return { uid: auth.currentUser.uid, guest: !!C.google && auth.currentUser.isAnonymous, db, ask, now: () => Date.now() + skew };
    })();
    boot.catch(() => { boot = null; }); return boot;
  }
  // 기다리는 중: 방장이 받으면(내 표시가 사라지면) 풀리고, 거절하면 refused
  function knock(F, code, o) {
    return new Promise((ok, no) => {
      const ref = F.db.ref(`marble/rooms/${code}/w/${F.uid}`), off = () => ref.off(), out = (c, t) => { off(); no(Object.assign(new Error(t), { code: c })); };
      o.onWait(code, () => { out("cancel", ""); F.ask({ op: "leave", code }).catch(() => {}); });
      ref.on("value", (v) => { if (v.val() === "no") out("refused", "방장이 받지 않았어요."); else if (!v.val()) { off(); ok(); } }, () => out("lost", "방을 볼 수 없어요."));
    });
  }
  // o: { code(없으면 새 방), key(초대 열쇠), name, opt, onWait(방 번호, 그만두기), onRoom(방, 접속한 uid 들), onState(판, 방), onLost(이유), onLink(연결됨?) }
  async function online(o) {
    const F = await connect(o.key); if (F.guest && !o.code) throw LOGIN();
    const r = o.code ? await F.ask(Object.assign({ op: "join", code: o.code, name: o.name }, o.key ? { key: o.key } : {})) : await F.ask({ op: "create", name: o.name, opt: o.opt });
    if (r.wait) await knock(F, r.code, o);
    const code = r.code, ref = F.db.ref("marble/rooms/" + code + "/j"), on = F.db.ref("marble/on/" + code), me = on.child(F.uid), link = F.db.ref(".info/connected"); let room = null, here = {}, dead = false, busy = null, tm = 0, cut = false;
    localStorage.setItem(ROOM, JSON.stringify({ code, name: o.name, key: o.key, at: Date.now() }));
    const X = {
      code, uid: F.uid, now: F.now, db: F.db, get last() { return room; }, get mine() { return room ? room.seats.findIndex((x) => x && x.uid === F.uid) : -1; }, get host() { return !!room && room.host === F.uid; },
      ask: (d) => F.ask(Object.assign({ code }, d)),
      async send(m) { // 답이 오기 전에 또 누르면 무시 · 같은 요청은 cid 로 한 번만
        if (busy) return; const d = { op: "act", m, rev: room.game.rev, cid: F.uid.slice(0, 6) + Date.now().toString(36) }; busy = true;
        try { await X.ask(d); } catch (e) { if (e.code === "stale") return; if (/internal|unavailable|deadline/.test(e.code)) { await new Promise((k) => setTimeout(k, 900)); try { await X.ask(d); } catch (e2) { if (e2.code !== "stale") throw e2; } } else throw e; } finally { busy = null; }
      },
      // 빠른 신호: 팀만 읽는 자리(marble/team/{방}/{b|r}/sig/{사람})에 마지막 신호 하나. 서버 함수를 부르지 않음
      signal: (id) => (team ? F.db.ref(`marble/team/${code}/${team}/sig/${F.uid}`).set({ k: id, at: firebase.database.ServerValue.TIMESTAMP }) : Promise.resolve()),
      // 말풍선: 방에 있는 사람 모두(marble/talk/{방}/{사람}에 마지막 하나). 1:1 · 손님도 씀
      talk: (id) => F.db.ref(`marble/talk/${code}/${F.uid}`).set({ k: id, at: firebase.database.ServerValue.TIMESTAMP }),
      // 지금 고르는 모습(js/live.js): marble/live/{방}/{사람}에 마지막 하나. 보는 사람이 없으면 보내지 않고, 막히면 한 번만 다시
      show(v) {
        if (dead || !room || !room.game || !room.seats.some((x) => x && x.uid && x.uid !== F.uid && here[x.uid])) return; const n = ++shown, r = room.game.rev, put = () => live.child(F.uid).set({ r, v, at: firebase.database.ServerValue.TIMESTAMP });
        put().catch(() => setTimeout(() => { if (n === shown && !dead) put().catch(() => {}); }, 200));
      },
      async leave() { X.close(); localStorage.removeItem(ROOM); try { await F.ask({ op: "leave", code }); } catch (e) {} },
      close() { dead = true; K.use(null); document.removeEventListener("visibilitychange", seen); clearTimeout(tm); hear(null); talk.off(); live.off(); ref.off(); on.off(); link.off("value", linkCb); me.onDisconnect().cancel(); me.remove().catch(() => {}); },
    };
    let team = null, sig = null; const since = F.now(), talk = F.db.ref("marble/talk/" + code), live = F.db.ref("marble/live/" + code); let shown = 0;
    // 방금 온 것만 자리 번호로 넘김(다시 들어왔을 때 지난 것이 뜨지 않게)
    const fresh = (f) => (v) => { const x = v.val(), k = room ? room.seats.findIndex((a) => a && a.uid === v.key) : -1; if (x && x.at > since - 3000 && F.now() - x.at < 8000 && k >= 0 && f) f(k, x.k); };
    ["child_added", "child_changed"].forEach((t) => talk.on(t, fresh((k, id) => { if (k !== X.mine && o.onTalk) o.onTalk(k, id); }), () => {})); // 내 것은 누른 순간 이미 보임
    let sees = false; const watchLive = () => { sees = true; ["child_added", "child_changed"].forEach((t) => live.on(t, (v) => { const x = v.val(), k = room ? room.seats.findIndex((a) => a && a.uid === v.key) : -1; if (x && k >= 0 && k !== X.mine && o.onShow) o.onShow(k, x); }, () => {})); }; // 자리를 알게 된 뒤에 들음
    function hear(t) { // 팀전이 시작되면 우리 팀 신호를 듣고, 끝나면 그만
      if (t === team) return; if (sig) sig.off(); team = t; sig = t && F.db.ref(`marble/team/${code}/${t}/sig`); if (!sig) return;
      const got = fresh(o.onSignal); sig.on("child_added", got, () => {}); sig.on("child_changed", got, () => {});
    }
    // 고르는 시간이 지나면 화면마다 조금씩 다른 때에 한 번만 알림(판정은 서버 시계)
    function clock() { clearTimeout(tm); const g = room && room.game; if (!g || room.status !== "play" || room.load || !g.due) return; const lag = X.mine === G.actor(g) ? 300 : 1500 + Math.max(0, X.mine) * 1200; tm = setTimeout(() => { const v = room.game; if (!dead && v && v.rev === g.rev) X.ask({ op: "act", m: { k: "timeout" }, rev: g.rev }).catch(() => {}).finally(() => { if (!dead && room.game && room.game.rev === g.rev) tm = setTimeout(clock, 4000); }); }, Math.max(0, g.due - F.now()) + lag); }
    // 이 경기를 시작한 때의 숫자로 맞춤(서버 배포가 바뀌어도). 대기실이면 지금 숫자
    async function rule(r) { const ver = r.status === "lobby" ? null : r.ver; if (ver && !K.has(ver)) K.learn(ver, (await F.db.ref("marble/cfg/" + ver).get()).val()); if (!dead) K.use(ver); }
    // 끊겼다가 돌아왔거나 다른 앱에서 돌아오면 컴퓨터 대행을 끝냄
    const back = () => { const p = room && room.status === "play" && room.game.players[X.mine]; if (!dead && p && p.alive && p.away) X.ask({ op: "back" }).catch(() => {}); }, seen = () => { if (!document.hidden) back(); };
    document.addEventListener("visibilitychange", seen);
    ref.on("value", async (v) => {
      if (dead) return; if (!v.val()) { X.close(); localStorage.removeItem(ROOM); return o.onLost("방이 닫혔어요."); }
      const next = JSON.parse(v.val()); if (next.status !== "lobby" && next.ver && !K.has(next.ver)) { try { await rule(next); } catch (e) { X.close(); return o.onLost("경기 규칙을 불러오지 못했어요. 다시 들어와 주세요."); } if (dead || (room && room.rev > next.rev)) return; } else rule(next);
      room = next; if (X.mine < 0) { X.close(); localStorage.removeItem(ROOM); return o.onLost("방에서 나왔어요."); }
      if (room.game && room.game.v !== 6) { X.close(); localStorage.removeItem(ROOM); return o.onLost("게임판이 새로 바뀌어 이 경기는 이어서 할 수 없어요. 방을 새로 만들어 주세요."); } // 칸 순서가 바뀌면(engine.js 의 v) 옛 경기의 칸 번호를 읽을 수 없음
      hear(room.status !== "lobby" && room.game && room.game.opt.team ? "br"[room.game.players[X.mine].team] : null); if (!sees) watchLive(); try { o.onRoom(room, here); } catch (e) { console.error("방 화면", e); } /* 대기실 쪽 오류로 판이 안 열리지 않게 */ if (room.game) o.onState(room.game, room); clock();
    }, () => { if (!dead) { X.close(); o.onLost("방을 볼 수 없어요."); } });
    on.on("value", (v) => { here = v.val() || {}; if (room && !dead) o.onRoom(room, here); }, () => {});
    const linkCb = link.on("value", (v) => { o.onLink && o.onLink(!!v.val()); if (!v.val()) cut = true; else if (cut) { cut = false; back(); } if (v.val() && !dead) me.onDisconnect().remove().then(() => { if (!dead) me.set(true).catch(() => {}); }); });
    return X;
  }
  // 지금 들어갈 수 있는 방(운영의 두 사람만). f([{ code, n: 방장, c: 인원 }]) — 방장이 접속해 있거나 만든 지 10분 안이면 보임(초대하려고 다른 앱에 간 동안에도)
  let rooms = null, tell = () => {};
  async function listen() {
    const F = await connect(); if (F.guest) throw LOGIN(); const open = F.db.ref("marble/open"), on = {}; let list = {};
    const out = () => tell(Object.keys(list).filter((c) => (on[c] && on[c].v) || F.now() - list[c].at < 600000).map((c) => Object.assign({ code: c }, list[c])).sort((a, b) => b.at - a.at));
    const got = (v) => { list = v.val() || {}; Object.keys(on).forEach((c) => { if (!list[c]) { on[c].ref.off("value", on[c].f); delete on[c]; } }); Object.keys(list).forEach((c) => { if (on[c]) return; const o = on[c] = { ref: F.db.ref("marble/on/" + c), v: false }; o.f = o.ref.on("value", (x) => { o.v = x.exists(); out(); }, () => {}); }); out(); };
    const sub = () => new Promise((ok, no) => open.on("value", (v) => { ok(); got(v); }, (e) => { rooms = null; no(e); }));
    try { await sub(); } catch (e) { await F.ask({ op: "hello" }); await sub(); } // 이 계정으로 처음이면 서버가 확인한 뒤에 읽힘
    setInterval(out, 30000); return out;
  }
  function watch(f) { tell = f; if (!CM.config.google) return Promise.resolve(); if (!rooms) { rooms = listen(); rooms.catch(() => { rooms = null; }); } return rooms.then((out) => out()); }
  const lastRoom = () => { const r = read(ROOM); return r && Date.now() - r.at < 20 * 3600e3 ? r : null; };
  // 내 경기 기록(최근 200판) — 온라인을 쓰지 않는 곳이면 빈 목록
  async function records() { if (!CM.config.online) return []; const F = await connect(), a = []; (await F.db.ref("marble/log/" + F.uid).orderByChild("at").limitToLast(200).get()).forEach((x) => { a.push(x.val()); }); return a; }
  CM.net = { guest, watch, records, local, saved, online, lastRoom, forget() { localStorage.removeItem(ROOM); } };
})(globalThis);
