/**
 * CREW MARBLE — 음성대화(온라인에서만): 2:2 팀전의 같은 팀 두 사람, 또는 사람이 둘뿐인 개인전(1:1)의 두 사람. 두 기기를 직접 잇는 WebRTC 통화
 * ---------------------------------------------------------
 * 소리는 두 기기 사이로만 가고 어디에도 저장 · 분석하지 않음. Firebase 에는 연결 정보(marble/team/{방}/{b|r|p}/voice/{uid}, p 는 1:1)만 씀
 * 누가 쓸 수 있는지는 서버가 정함(rooms/{방}/v, functions/marble/voice.js) — 허락이 사라지면 양쪽에서 끊음
 * 내 자리에는 나만 씀: { sid 접속 번호, mic 켜짐, at, again 다시 걸어 달라는 횟수, sig: { to 상대 sid, t offer|answer, n 차례, sdp } }
 *   uid 가 앞선 쪽이 겁. 끊기면 새 차례(n)로 처음부터 다시 걺. 게임 진행과 따로 돌아서 음성이 안 돼도 게임은 그대로
 * 마이크는 처음에 꺼짐. 끄면 마이크를 아예 놓아서 기기의 마이크 표시도 꺼짐. 마이크 없이 듣기만도 됨
 * 대기실에서도 미리 이어 볼 수 있고, 시작하면 끊기지 않고 이어짐. 편 · 자리가 바뀌면 끊음
 * 큰 단추 dock(): 게임 중에는 메뉴 손잡이 위, 대기실에서는 아래 줄(사용자 2026-12-29 「음성 대화 기능 안보인다 버튼 다시 복구」 — 얼굴 옆 작은 표시만 남기지 말 것). 지금 쓸 수 없으면 흐리게 두고 누르면 까닭을 알림
 * 화면: badge(자리) 를 사람 판에, seat(자리) 를 대기실 자리에, setting() 을 설정 창에 넣고 방이 바뀔 때 sync(). 말하는 동안 window 에 cm:talk { on } (배경음악 낮추기용)
 */
(function (root) {
  const CM = root.CM, esc = CM.cards.esc, STUN = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
  const T = { ice: 2500, dial: 15000, lost: 4000, gone: 6000, tries: 6, hush: 500, calm: 1200, loud: .015 }; // 기다리는 시간(ms) · 다시 걸기 횟수 · 말소리 기준
  const pref = Object.assign({ vol: 1, muted: false, told: false }, JSON.parse(localStorage.getItem("cm.voice") || "{}")), keep = () => localStorage.setItem("cm.voice", JSON.stringify(pref));
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join("");
  // L 이 판의 음성 자리 · me 내가 올린 연결 정보 · st: off | wait(팀원 기다림) | dial | on | re(다시 잇는 중) | fail
  let R = null, L = null, me = null, st = "off", peer = null, pc = null, n = 0, doneN = 0, seenAgain = 0, tries = 0, dialAt = 0, mic = null, micBusy = false, audio = null, gain = null, ctx = null, why = "";
  let tDial = 0, tRetry = 0, tGone = 0, tStat = 0, talkMe = 0, talkMate = 0, ducked = false, open = "", said = false;

  /* ---------- 자리 ---------- */
  // r 방 상태 · net 온라인 연결. 이야기할 사람이 한 명 있을 때만 자리를 엶(서버의 sideOf 와 같은 기준)
  function sync(net, r) {
    R = net && net.db && r && (r.status === "lobby" || (r.status === "play" && r.game)) ? { wait: r.status === "lobby", team: !!(r.game || r).opt.team, n: r.seats.filter((x) => x && x.uid).length } : null; // 지금 방에 있는 사람 수(쓸 수 없는 까닭을 알려 주려고)
    tie(net, r); dock();
  }
  function tie(net, r) {
    let key = "", k = -1, m = -1; const wait = !!r && r.status === "lobby", two = !!r && !(r.game || r).opt.team, team = (i) => (two ? "p" : wait ? i % 2 : r.game.players[i].team); // 대기실의 편은 자리 번호로
    if (net && net.db && r && (wait || (r.status === "play" && r.game)) && (!two || r.seats.filter((x) => x && x.uid).length === 2)) {
      k = r.seats.findIndex((x) => x && x.uid === net.uid); m = k < 0 ? -1 : r.seats.findIndex((x, i) => i !== k && x && x.uid && team(i) === team(k));
      if (m >= 0) key = [r.code, team(k), r.seats[m].uid].join("/");
    }
    if (key && L && key === L.key) { const moved = L.k !== k || L.wait !== wait; Object.assign(L, { k, m, wait }); if (moved) paint(); return; }
    if (key === (L ? L.key : "")) return; close(); if (!key) return;
    const X = L = { key, net, k, m, wait, two, uid: net.uid, mate: r.seats[m].uid, name: r.seats[m].name, side: null, map: {} };
    X.grant = net.db.ref(`marble/rooms/${r.code}/v/${net.uid}`); X.code = r.code;
    X.grant.on("value", (v) => { if (L === X) granted(v.val()); }, () => { if (L === X) granted(null); });
    X.link = net.db.ref(".info/connected"); X.link.on("value", (v) => { if (L === X && v.val() && me) put(); });
  }
  function granted(side) {
    if (side === L.side) return; const had = L.side, was = !!me; if (had) { leave(); L.team.off(); L.team = null; } L.side = side || null; L.map = {};
    if (had && !side) { open = ""; if (!L.wait) toast(word() + "가 꺼졌어요. 게임은 계속할 수 있어요."); else if (was) toast(word() + "가 꺼졌어요."); }
    if (side) { const X = L; X.team = X.net.db.ref(`marble/team/${X.code}/${side}/voice`); X.mine = X.team.child(X.uid); X.team.on("value", (v) => { if (L === X && X.side === side) onTeam(v.val() || {}); }, () => {}); }
    paint();
  }
  function close() { R = null; if (!L) return dock(); leave(); if (L.team) L.team.off(); L.grant.off(); L.link.off(); L = null; open = ""; said = false; paint(); }
  function put() { const X = L; if (!X || !X.mine || !me) return; X.mine.onDisconnect().remove().catch(() => {}); X.mine.set(Object.assign({}, me, { at: X.net.now() })).catch(() => {}); }

  /* ---------- 켜고 끄기 ---------- */
  function join() {
    if (!L || !L.side || me) return; wake(); me = { sid: rid(), mic: false }; n = doneN = seenAgain = tries = 0; why = ""; set("wait"); put(); onTeam(L.map);
    tStat = setInterval(stat, 250);
  }
  function leave() { micOff(true); hang(); clearInterval(tStat); clearTimeout(tGone); tGone = 0; peer = null; if (me) { me = null; if (L && L.mine) { L.mine.onDisconnect().cancel().catch(() => {}); L.mine.remove().catch(() => {}); } } talkMe = talkMate = 0; duck(); set("off"); }
  const session = (t) => { if (navigator.audioSession) try { navigator.audioSession.type = t; } catch (e) {} };
  async function micOn() {
    if (mic || micBusy) return; join(); if (!me) return; const X = me; micBusy = true; why = ""; paint();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: "none" };
      session("play-and-record");
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      if (me !== X) { s.getTracks().forEach((t) => t.stop()); return; }
      mic = s.getAudioTracks()[0]; mic.onended = () => { if (mic) { micOff(); toast("마이크가 꺼졌어요."); } };
      me.mic = true; send(); put();
    } catch (e) {
      if (me === X) { why = { NotAllowedError: "마이크를 쓰려면 브라우저 설정에서 허용해 주세요. 지금은 듣기만 할 수 있어요.", NotFoundError: "마이크를 찾지 못했어요. 지금은 듣기만 할 수 있어요.", NotReadableError: "다른 앱이 마이크를 쓰고 있어요. 지금은 듣기만 할 수 있어요.", none: "이 브라우저는 마이크를 쓸 수 없어요." }[e && e.name] || "마이크를 켜지 못했어요."; open = "panel"; }
    } finally { micBusy = false; if (!mic) session("auto"); paint(); } // 거부 · 도중에 끊음: 아이폰의 통화용 소리 설정을 되돌림
  }
  function micOff(quiet) { const t = mic; mic = null; talkMe = 0; if (t) { t.onended = null; t.stop(); session("auto"); } send(); if (me && me.mic) { me.mic = false; if (!quiet) put(); } paint(); }
  const send = () => { if (pc && pc.out) pc.out.replaceTrack(mic).catch(() => {}); };

  /* ---------- 잇기 ---------- */
  const caller = () => L.uid < L.mate;
  function onTeam(map) {
    L.map = map; const p = map[L.mate]; if (p && p.mic && !me && !said) { said = true; toast(`${L.name} 님이 ${word()}를 켰어요.`); }
    if (!me) return paint();
    if (!p) { if (peer && !tGone) tGone = setTimeout(gone, T.gone); return paint(); } // 신호만 잠깐 끊긴 것이면 통화는 그대로
    clearTimeout(tGone); tGone = 0;
    if (p.sid !== peer) { hang(); peer = p.sid; doneN = 0; seenAgain = p.again || 0; tries = 0; if (caller()) dial(); else set("dial"); }
    const s = p.sig && p.sig.to === me.sid ? p.sig : null;
    if (caller()) {
      if (s && s.t === "answer" && pc && s.n === n && doneN !== n) { doneN = n; const c = pc; c.setRemoteDescription({ type: "answer", sdp: s.sdp }).catch(() => { if (pc === c) again(); }); }
      if ((p.again || 0) > seenAgain) { seenAgain = p.again; if (Date.now() - dialAt > 5000) dial(); }
    } else if (s && s.t === "offer" && s.n !== doneN) { doneN = s.n; answer(s); }
    paint();
  }
  function gone() { tGone = 0; if (!me || !L || L.map[L.mate]) return; if (pc && pc.connectionState === "connected") { tGone = setTimeout(gone, T.gone); return; } peer = null; hang(); set("wait"); }
  function make() {
    hang(); const c = pc = new RTCPeerConnection({ iceServers: STUN }); dialAt = Date.now(); if (st !== "re") set("dial");
    c.ontrack = (e) => { if (pc === c) play(new MediaStream([e.track])); };
    c.onconnectionstatechange = () => {
      if (pc !== c) return; const s = c.connectionState; clearTimeout(tRetry); tRetry = 0;
      if (s === "connected") { clearTimeout(tDial); tries = 0; set("on"); } else if (s === "failed") again(); else if (s === "disconnected") { set("re"); tRetry = setTimeout(() => { tRetry = 0; if (pc === c) again(); }, T.lost); }
    };
    clearTimeout(tDial); tDial = setTimeout(() => { if (pc === c && c.connectionState !== "connected") again(); }, T.dial); return c;
  }
  const gathered = (c) => new Promise((ok) => { if (c.iceGatheringState === "complete") return ok(); const t = setTimeout(ok, T.ice); c.addEventListener("icegatheringstatechange", () => { if (c.iceGatheringState === "complete") { clearTimeout(t); ok(); } }); });
  async function dial() {
    const c = make(), to = peer; n++; const my = n;
    try { c.out = c.addTransceiver("audio", { direction: "sendrecv" }).sender; if (mic) await c.out.replaceTrack(mic); await c.setLocalDescription(await c.createOffer()); await gathered(c); if (pc !== c || !me) return; me.sig = { to, t: "offer", n: my, sdp: c.localDescription.sdp }; put(); } catch (e) { if (pc === c) again(); }
  }
  async function answer(s) {
    const c = make(), to = peer;
    try { await c.setRemoteDescription({ type: "offer", sdp: s.sdp }); const t = c.getTransceivers()[0]; t.direction = "sendrecv"; c.out = t.sender; if (mic) await c.out.replaceTrack(mic); await c.setLocalDescription(await c.createAnswer()); await gathered(c); if (pc !== c || !me) return; me.sig = { to, t: "answer", n: s.n, sdp: c.localDescription.sdp }; put(); } catch (e) { if (pc === c) again(); }
  }
  function again() { // 점점 천천히 다시 걸고, 여러 번 안 되면 멈춤(누르면 다시)
    if (!me || tRetry) return; hang(); if (!peer || !L.map[L.mate]) { peer = null; return set("wait"); } if (++tries > T.tries) return set("fail");
    set("re"); const at = Date.now(); tRetry = setTimeout(() => { tRetry = 0; if (!me || !peer || dialAt > at) return; if (caller()) dial(); else { me.again = (me.again || 0) + 1; put(); clearTimeout(tDial); tDial = setTimeout(() => { if (!pc || pc.connectionState !== "connected") again(); }, T.dial); } }, Math.min(15000, 1000 * 2 ** (tries - 1)) + (caller() ? 0 : 1500));
  }
  function hang() { clearTimeout(tDial); clearTimeout(tRetry); tRetry = 0; talkMate = 0; const c = pc; pc = null; if (c) { c.ontrack = c.onconnectionstatechange = null; c.close(); } if (gain) { gain.src.disconnect(); gain = null; } if (audio) audio.srcObject = null; }
  function redo() { if (!me) return join(); tries = 0; why = ""; if (peer) again(); }
  addEventListener("online", () => { if (me && (st === "fail" || st === "re")) { clearTimeout(tRetry); tRetry = 0; redo(); } });

  /* ---------- 소리 ---------- */
  function wake() { // 누른 순간에 소리 통로를 열어 둠(아이폰 규칙). 아이폰은 audio 음량을 못 바꿔서 WebAudio 로 조절
    if (!audio) { audio = document.createElement("audio"); audio.autoplay = true; audio.setAttribute("playsinline", ""); audio.volume = .5; audio.web = audio.volume !== .5; document.body.append(audio); }
    if (audio.web) { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); ctx.resume(); }
  }
  function play(s) { audio.srcObject = s; if (audio.web) { audio.muted = true; const src = ctx.createMediaStreamSource(s), g = ctx.createGain(); src.connect(g).connect(ctx.destination); gain = { src, g }; } level(); audio.play().catch(() => { addEventListener("pointerdown", () => audio.play().catch(() => {}), { once: true }); }); }
  function level() { const v = pref.muted ? 0 : pref.vol; if (gain) gain.g.gain.value = v; else if (audio && !audio.web) { audio.volume = v; audio.muted = pref.muted; } }
  async function stat() { // 지금 소리 크기만 봄(말하는 중 표시). 남기지 않음
    const c = pc, now = Date.now(); if (c && st === "on") { try { (await c.getStats()).forEach((r) => { if (r.kind !== "audio" || !(r.audioLevel > T.loud)) return; if (r.type === "inbound-rtp") talkMate = now; else if (r.type === "media-source" && mic) talkMe = now; }); } catch (e) {} }
    duck(); paintTalk();
  }
  const talking = (t) => Date.now() - t < T.hush;
  function duck() { const on = Math.max(talkMe, pref.muted ? 0 : talkMate) > Date.now() - T.calm; if (on === ducked) return; ducked = on; dispatchEvent(new CustomEvent("cm:talk", { detail: { on } })); }

  /* ---------- 화면 ---------- */
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, MIC = `<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>`, SPK = `<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/>`;
  const I = { mic: svg(MIC), off: svg(MIC + `<path d="M4.5 4.5l15 15"/>`), hear: svg(SPK + `<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>`), mute: svg(SPK + `<path d="m16 9.5 5 5m0-5-5 5"/>`), cut: svg(`<path d="M3 9.5a13 13 0 0 1 18 0M6.5 13a8 8 0 0 1 11 0M10 16.5a3 3 0 0 1 4 0M4.5 4.5l15 15"/>`) };
  const wave = `<span class="vc__w" aria-hidden="true"><i></i><i></i><i></i></span>`;
  // 자리마다 [모양, 그림, 읽는 말]
  function look(k) {
    const bad = me && (st === "re" || st === "fail"), p = L.map[L.mate], nm = L.two ? "상대" : "팀원";
    if (k === L.k) return mic ? ["on", I.mic, "내 마이크 켜짐, 누르면 끄기"] : micBusy ? ["busy", I.mic, "마이크 켜는 중"] : ["off", I.off, "내 마이크 꺼짐, 누르면 켜기"];
    if (bad) return ["cut", I.cut, st === "re" ? nm + "와 다시 잇는 중" : nm + "와 연결 끊김"]; if (me && pref.muted) return ["mute", I.mute, nm + " 소리 꺼 둠"];
    return p && p.mic ? ["on", I.mic, nm + " 마이크 켜짐"] : p ? ["hear", I.hear, nm + " 듣는 중"] : ["off", I.off, nm + " 음성 꺼짐"];
  }
  function badge(k) {
    if (!L || !L.side || (k !== L.k && k !== L.m)) return ""; const [c, i, t] = look(k), talk = talking(k === L.k ? talkMe : talkMate) && c === "on";
    return `<button class="vc is-${c}${talk ? " is-talk" : ""}" data-vc="${k === L.k ? "me" : "mate"}" data-vk="${k}" aria-label="${t}">${i}${wave}</button>`;
  }
  // 대기실 자리에 넣는 칸. 허락되면 저절로 단추가 나타나고, 아니면 비어 있음(position: relative 인 자리 안에 넣을 것)
  const seat = (k) => `<span class="vc-at" data-vseat="${k}">${badge(k)}</span>`;
  const none = () => (!R || R.team || L ? "" : R.n > 2 ? "음성대화는 두 명이 할 때만 쓸 수 있어요" : R.wait && R.n < 2 ? "상대가 들어오면 음성대화를 켤 수 있어요" : "");
  function big() { // 큰 단추 하나. 누르면 내 마이크 켜고 끄기
    const no = none(); if (no) return `<button class="vcd is-none" data-vc="no" aria-label="${no}">${I.off}<b>음성대화</b></button>`; if (!L || !L.side) return "";
    const [c, i, t] = look(L.k), bad = me && (st === "re" || st === "fail"), p = L.map[L.mate], call = !me && p && p.mic;
    return `<button class="vcd is-${bad ? "cut" : c}${call ? " is-call" : ""}" data-vc="${bad ? "panel" : "me"}" aria-label="${bad ? say() : t}">${bad ? I.cut : i}<b>${bad ? "연결 끊김" : mic ? "마이크 켜짐" : me ? "듣기만" : "음성대화"}</b></button>`;
  }
  const slot = () => `<span class="vcd-at" data-vdock>${big()}</span>`;
  function dock() { const h = big(); document.querySelectorAll("[data-vdock]").forEach((el) => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } }); }
  function paint() {
    dock();
    document.querySelectorAll("[data-vseat]").forEach((el) => { const h = badge(+el.dataset.vseat); if (el.innerHTML !== h) el.innerHTML = h; });
    document.querySelectorAll("#plates .hp[data-k]").forEach((el) => { const k = +el.dataset.k, o = el.querySelector(".vc"), h = badge(k); if (o && !h) o.remove(); else if (h) { if (!o) el.insertAdjacentHTML("beforeend", h); else if (o.outerHTML !== h) o.outerHTML = h; } });
    panel();
  }
  function paintTalk() { document.querySelectorAll(".vc[data-vk]").forEach((b) => b.classList.toggle("is-talk", b.classList.contains("is-on") && talking(b.dataset.vc === "me" ? talkMe : talkMate))); }
  const setting = () => (L && L.side ? `<div class="opt"><span>${word()}</span><button class="bt vc-set" data-vc="panel">${mic ? "마이크 켜짐" : me ? "듣기만" : "꺼짐"}</button></div>` : "");
  let box = null, drawn = "";
  const say = () => why || { off: "아직 켜지 않았어요", wait: `${L.name} 님이 켜면 바로 이어져요`, dial: "잇는 중이에요", on: "이어졌어요", re: "끊겨서 다시 잇는 중이에요", fail: "직접 연결이 안 돼요. 둘이 같은 와이파이인지 확인해 주세요." }[st];
  function panel() {
    if (!open || !L || !L.side) { if (box) { box.remove(); box = null; drawn = ""; } return; }
    const nm = esc(L.name), head = (t) => `<header><h2>${t}</h2><button class="vp__x" data-vc="close" aria-label="닫기">×</button></header>`;
    const h = open === "hello" ? `${head(word())}<p>${nm} 님과 둘이서만 이야기해요. ${L.two ? "" : "상대 팀은 들을 수 없고, "}소리는 녹음되지 않아요.</p><div class="two"><button class="bt" data-vc="listen">듣기만</button><button class="bt bt--go" data-vc="start">마이크 켜기</button></div>`
      : open === "report" ? `${head(word() + " 신고")}<p>선생님에게 알리고, ${nm} 님과의 음성을 끝내요.</p><div class="vp__r"><button class="bt" data-vc="why" data-why="bad">나쁜 말을 해요</button><button class="bt" data-vc="why" data-why="noise">시끄러운 소리를 내요</button><button class="bt" data-vc="why" data-why="etc">다른 문제가 있어요</button></div>`
      : `${head(word())}<p class="vp__s is-${why ? "fail" : st}" role="status">${esc(say())}</p><div class="opt"><span>내 마이크</span><button class="tg" data-vc="me" aria-pressed="${!!mic}" aria-label="내 마이크"></button></div><div class="opt"><span>${nm} 음량</span><input type="range" min="0" max="100" step="5" value="${Math.round(pref.vol * 100)}" data-vol aria-label="${nm} 음량"></div><div class="opt"><span>${nm} 소리 끄기</span><button class="tg" data-vc="mute" aria-pressed="${pref.muted}" aria-label="${nm} 소리 끄기"></button></div><div class="two">${me ? `${CM.config.google ? "" : `<button class="bt bt--no" data-vc="report">신고</button>`}${st === "fail" ? `<button class="bt bt--go" data-vc="redo">다시 잇기</button>` : `<button class="bt" data-vc="end">음성 끊기</button>`}` : `<button class="bt" data-vc="listen">듣기만 켜기</button>`}</div>`;
    if (h === drawn) return; drawn = h; if (!box) { box = document.createElement("div"); box.id = "vp"; document.body.append(box); } box.innerHTML = `<section class="set vp" role="dialog" aria-label="${word()}">${h}</section>`;
  }
  const word = () => (L && L.two ? "음성대화" : "팀 음성대화"); // 사이트(두 사람만)에는 신고가 없음
  let tToast = 0; function toast(t) { const e = document.getElementById("say"); e.textContent = t; e.className = "is-on"; clearTimeout(tToast); tToast = setTimeout(() => { e.className = ""; }, 2600); }
  const view = (v) => { open = v; panel(); };
  const DO = {
    me() { if (mic) return micOff(); if (!pref.told) return view("hello"); micOn(); },
    mate() { view(open ? "" : pref.told ? "panel" : "hello"); }, panel() { view(pref.told ? "panel" : "hello"); }, close() { why = ""; view(""); },
    start() { pref.told = true; keep(); view(""); micOn(); }, listen() { pref.told = true; keep(); join(); view("panel"); },
    mute() { pref.muted = !pref.muted; keep(); level(); paint(); }, end() { leave(); view(""); }, redo, report() { view("report"); },
    async why(b) { const X = L; b.disabled = true; try { await X.net.ask({ op: "report", why: b.dataset.why }); leave(); view(""); toast("선생님에게 알렸어요."); } catch (e) { b.disabled = false; toast(e.message); } },
  };
  // 게임 화면의 누르기 처리보다 먼저 받아서 카드 · 창을 건드리지 않게 함
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-vc]"); if (b) { e.stopPropagation(); if (b.dataset.vc === "no") toast(b.getAttribute("aria-label")); else if (L) DO[b.dataset.vc](b); } else if (e.target === box) DO.close(); }, true);
  document.addEventListener("input", (e) => { if ("vol" in e.target.dataset) { pref.vol = e.target.value / 100; pref.muted = false; keep(); level(); const t = box && box.querySelector('[data-vc="mute"]'); if (t) t.setAttribute("aria-pressed", "false"); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) DO.close(); });
  function set(s) { if (st === s) return; st = s; if (s === "fail" && me) toast(word() + (L && L.wait ? "가 끊겼어요." : "가 끊겼어요. 게임은 계속할 수 있어요.")); paint(); }
  addEventListener("pagehide", () => { if (me) leave(); });
  CM.voice = { sync, badge, seat, dock: slot, setting, stop: close, get state() { return { st, mic: !!mic, side: L && L.side, conn: pc && pc.connectionState, tries, talkMe: talking(talkMe), talkMate: talking(talkMate), ducked }; } };
})(globalThis);
