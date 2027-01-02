/**
 * CREW MARBLE 방 · 판정 (순수 함수 — 시험하기 쉽게 index.js 에서 떼어 둠)
 * ---------------------------------------------------------
 * 방 하나 = marble/rooms/{방 번호} = { m: { uid: true }(볼 수 있는 사람), j: 방 JSON 글자, x: 비공개, w: { uid: "wait" | "no" }(들어오려고 기다리는 사람 — 자기 것만 읽음), at }
 *   t = { uid: "b" | "r" } 팀전이 시작된 뒤 어느 편인지(서버만 씀) — marble/team/{방}/{b|r}/ 아래 팀만 보는 자료(빠른 신호 등)를 규칙이 이 값으로 막음
 *   x = { 자리: 컴퓨터 성향 } 는 규칙에서 아무도 못 읽음(끝나면 j 의 styles 로 공개)
 *   j = { code, host, status: lobby | play | end, rev, opt: { mode, team, map }, seats: [{ uid, name, char, ready } | { com: 난이도, name } | null] x 4, wait: [{ uid, name }], game, cid: { uid: 마지막 요청 번호 },
 *         경기 중: ids 자리마다 시작한 사람, t0 시작 시각, ver 규칙 버전(pack.js), odd 기권이 있었는지, stop 그만두기 투표 { at, by, ok: [자리] }, ops · out 사용량
 *         load { ok: [자리] } 판을 여는 동안: 사람이 모두 준비됐다고 알려야(loaded) 시계 · 컴퓨터가 움직임(begin). 한도 없이 기다리고, 끊긴 사람만 건너뜀(사용자 2027-01-02 「모두 로딩될때까지 기다리자」)
 *         시작을 누르면 먼저 draw { at, due, picks: { 자리: 카드 } }(status 는 아직 lobby) 에서 선공 카드를 고르고, 다 고르면 game 이 생김. 누가 나가면 대기실로 }
 * 대기실: 새로 온 사람은 방장이 받아야 자리에 앉음(free = 허용된 두 사람만 쓰는 운영에서는 바로 앉음, 서버가 넣음). 방 설정 · 참가자가 바뀌면 준비가 모두 풀림. 방장은 시작을 누르는 것이 준비
 * 초대 열쇠 key: 방마다 서버가 만든 긴 글자(초대 링크 ?room=번호&key=열쇠). 맞으면 방장이 받지 않아도 바로 앉음. 운영에서 두 사람이 아닌 손님(guest, 서버가 넣음)은 이 열쇠로만 들어오고 자리에 g: true 가 붙음
 *   손님은 방장이 되지 않음(대기실에 손님만 남으면 방이 닫힘 · 하던 판은 끝까지). 손님을 내보내면 열쇠가 바뀌어 옛 링크로는 다시 못 들어옴
 * 화면은 방을 읽기만 하고(규칙에서 쓰기 금지) 모든 변경은 handle() 한 곳에서. 주사위 · 카드는 서버 씨앗으로 뽑음
 * 컴퓨터 차례는 서버가 같은 트랜잭션에서 이어서 둠(drive). 한 번에 너무 길면 멈추고, 화면이 시간이 지났다고 알리면(timeout) 이어 감 → 방장이 나가도 계속됨
 * 자리 비움: 처음 시간을 넘기면 가장 무난한 수, 이어서 또 비우면 컴퓨터(보통)가 대신 둠. 방어카드는 대신 쓰지 않음. 돌아오면(back · 다시 접속) 그 수부터 본인
 * 순서 보장: 요청마다 rev(화면이 본 게임 번호)와 cid(요청 번호) — 늦은 요청은 stale, 같은 요청 두 번은 한 번만
 */
const G = require("./engine.js"), E = require("./economy.js"), B = require("./bot.js"), W = require("./com.js"), CH = require("./characters.js"), O = require("./order.js"), K = require("./pack.js"), MP = require("./maps.js");
const Voice = require("./voice.js"), { score } = require("./score.js");
const MAX = E.players.max, STALE = 24 * 3600 * 1000, STOP = 60 * 1000, DRAW = 15 * 1000, DUEL = 10 * 1000, LOAD = 20 * 1000, SAFE = { guard: 1, cover: 1, aid: 1, toll: 1, keep: 1 }; // STOP 그만두기 투표 시간 · DRAW 선공 카드를 고르는 시간 · DUEL 뒤집는 것을 보는 시간 · LOAD 로딩을 모르는 옛 화면이 시간 초과를 알리는 때(그 알림을 준비된 것으로 봄) · SAFE 컴퓨터가 대신 정하지 않는 일(카드 · 팀원 돈)
const fail = (code, msg) => { const e = new Error(msg); e.code = code; throw e; };
const LINK = "초대 링크가 바뀌었거나 방이 닫혔어요. 새 링크를 받아 주세요.";
const clean = (v) => String(v || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 10);

function newCode(rnd) { return String(1000 + Math.floor(rnd() * 9000)) + String(Math.floor(rnd() * 100)).padStart(2, "0"); }
function options(o) {
  o = o || {}; return { mode: o.mode in E.modes ? o.mode : E.mode, team: !!o.team, map: MP.pick(o.map) };
}
const LOG_ROOM = 45; // 한 번에 이어 둘 컴퓨터 기록 수(s.log 는 80개까지라 연출이 잘리지 않게)
function drive(r, style, rnd, now) { // 사람이 고를 차례가 될 때까지 컴퓨터가 둠
  if (r.load) return; const g0 = r.game, mind = G.rng(Math.floor(rnd() * 4294967296)); let g = g0;
  while (g.phase !== "end" && G.isCom(g) && g.seq - g0.seq < LOG_ROOM) { const k = G.actor(g); g = G.apply(g, k, B.choose(g, k, g.players[k].level, style[k], mind), { rnd, now }); }
  const shown = g.log.filter((e) => e.n > g0.seq && e.k === "turn" && g.players[e.p].kind === "com").length + (G.isCom(g0) ? 1 : 0); // 연출을 보는 동안 사람의 시간이 줄지 않게
  if (g.due && g !== g0) g.due += shown * E.comShowSeconds * 1000;
  r.game = g;
}
// 모두 준비됨: 이때부터 판 시간 · 차례 시간이 흐르고 컴퓨터가 둠(사용자 2027-01-02 「로딩완료되면 시작하게」)
function begin(r, style, rnd, now) { const g = r.game; delete r.load; if (g.phase === "end") return; if (g.limit) g.limit += now - g.at; g.at = g.seen = r.t0 = now; g.due = now + E.turnSeconds * 1000; drive(r, style, rnd, now); }
const loaded = (r, on) => r.seats.every((x, k) => !x || !x.uid || r.load.ok.includes(k) || (on && !on[x.uid])); // on = 지금 접속한 사람. 화면이 몇 초 동안 끊긴 것을 보고 skip 을 보냈을 때만 넘김(잠깐 끊긴 사람을 두고 시작하지 않게)
// 자리를 비운 사람 대신 둘 수(없으면 엔진의 무난한 수)
function proxy(g, k, mind) { const q = g.pend; if (!g.players[k].away || (q && SAFE[q.k])) return null; const m = B.choose(g, k, "normal", Object.keys(W.STYLES)[0], mind); return m.k === "item" ? null : m; } // 자리를 비운 사람의 아이템은 쓰지 않음
const unready = (r) => r.seats.forEach((x) => { if (x) delete x.ready; });
// 다시 온 사람: 컴퓨터 대행을 끝내고, 지금 고를 차례면 시간을 새로 줌
function back(r, seat, now) { const g = r.game, p = g && g.players[seat]; if (r.status !== "play" || !p || !p.away || !p.alive) return false; p.away = 0; if (G.actor(g) === seat && g.due) g.due = now + E.turnSeconds * 1000; g.rev++; return true; }
const voters = (r) => r.seats.map((x, k) => k).filter((k) => r.seats[k] && r.seats[k].uid && r.game.players[k] && !r.game.players[k].away); // 그만두기에 동의할 사람(자리를 비운 사람은 빼고)
function lobby(r) { r.status = "lobby"; r.seats = r.seats.map((x) => (x && (x.uid || x.com) ? x : null)); unready(r); ["styles", "load", "ids", "t0", "ver", "odd", "stop", "ops", "out"].forEach((k) => delete r[k]); r.game = null; if (!r.seats.some((x) => x && x.uid === r.host)) { const n = heir(r); if (n) r.host = n.uid; } }
const heir = (r) => r.seats.find((x) => x && x.uid && !x.g) || r.seats.find((x) => x && x.uid); // 다음 방장: 손님이 아닌 사람부터
const alone = (r) => { const a = r.seats.filter((x) => x && x.uid); return a.length > 0 && a.every((x) => x.g); }; // 손님만 남은 방
function alias(r, v) { const n = clean(v) || "여행자", has = (x) => r.seats.some((s) => s && s.name === x); if (!has(n)) return n; for (let i = 2; ; i++) { const x = n.slice(0, 8) + " " + i; if (!has(x)) return x; } } // 같은 별명이 있으면 뒤에 숫자
const seatOf = (r, uid) => r.seats.findIndex((x) => x && x.uid === uid);

/**
 * @param node 지금 방(없으면 null) @param uid 로그인한 사람 @param p { op, code, name, opt, m, rev, cid } @param seed 32비트 씨앗
 * @returns { node: 새 방(null 이면 지움 · undefined 면 바뀐 것 없음), room, lost: 음성 허락이 사라진 [팀, uid], score: 방금 끝난 경기의 기록 }
 * @param policy 음성 설정(사람 · 편이 바뀔 때와 시작할 때만 넘김, voice.js)
 */
function handle(node, uid, p, now, seed, policy) { const o = judge(node, uid, p, now, seed); return o.node === undefined ? o : Object.assign(o, Voice.attach(node, o.node, policy)); }
function judge(node, uid, p, now, seed) {
  const rnd = G.rng(seed); K.use(null);
  if (p.op === "create") {
    if (node && now - (node.at || 0) < STALE) fail("exists", "다시 시도해 주세요.");
    return pack({ code: p.code, key: p.mint, host: uid, status: "lobby", rev: 1, opt: options(p.opt), seats: [{ uid, name: clean(p.name) || "여행자" }, null, null, null], wait: [], game: null, cid: {} }, now);
  }
  if (!node && p.guest) fail("link", LINK);
  if (!node) fail("noroom", "그런 방이 없어요. 방 번호를 확인해 주세요.");
  const r = JSON.parse(node.j), was = r.status; r.cid = r.cid || {}; r.wait = r.wait || []; let style = node.x || {}, w = Object.assign({}, node.w);
  if (r.status === "play") { K.use(r.ver); MP.use(r.game && r.game.map); } // 시작할 때의 숫자로 끝까지(모르는 버전이면 need)
  const pack2 = () => { if (r.status === "end" && r.game) r.styles = style; const o = pack(r, now, style, w); if (was === "play" && r.status === "end") o.score = score(r, now); return o; };
  let seat = seatOf(r, uid); const keyed = !!r.key && p.key === r.key;
  if (p.guest && seat < 0 && !(p.op === "join" && keyed)) fail("link", LINK); // 방 번호만으로는 방이 있는지도 알 수 없음
  if (p.op === "join") {
    if (seat >= 0) return back(r, seat, now) ? pack2() : { room: r }; // 이미 들어온 사람(재접속)
    if (r.status !== "lobby" || r.draw) fail("started", "이미 시작한 방이에요.");
    if (!p.free && !keyed && (r.no || {})[uid] >= 3) fail("refused", "방장이 받지 않았어요.");
    if (!r.seats.includes(null)) fail("full", "자리가 다 찼어요.");
    if (p.free || keyed) { r.seats[r.seats.indexOf(null)] = Object.assign({ uid, name: keyed && !p.free ? alias(r, p.name) : clean(p.name) || "여행자" }, p.guest ? { g: true } : {}); r.wait = r.wait.filter((v) => v.uid !== uid); delete w[uid]; unready(r); return pack2(); }
    const name = clean(p.name) || "여행자", x = r.wait.find((v) => v.uid === uid); if (x && x.name === name) return { room: r, wait: true };
    if (!x && r.wait.length >= 6) fail("full", "기다리는 사람이 많아요. 잠시 뒤에 다시 들어와 주세요.");
    if (x) x.name = name; else r.wait.push({ uid, name }); w[uid] = "wait"; const o = pack2(); o.wait = true; return o;
  }
  if (p.op === "leave" && seat < 0) { // 기다리다가 그만둠
    if (!w[uid]) return { room: r }; r.wait = r.wait.filter((v) => v.uid !== uid); delete w[uid]; return pack2();
  }
  if (seat < 0) fail("forbidden", "이 방에 있는 사람만 할 수 있어요.");
  if (p.cid && r.cid[uid] === p.cid) return { room: r, dup: true };
  if (p.cid) r.cid[uid] = String(p.cid).slice(0, 40);
  const host = r.host === uid;
  if (r.draw && !["pick", "leave", "claim", "back"].includes(p.op)) fail("started", "선공 카드를 고르는 중이에요.");
  if (r.load && r.status === "play" && p.op !== "leave") {
    const old = p.op === "act" && p.m && p.m.k === "timeout" && now >= r.game.due; if (p.op === "act" && !old) fail("early", "모두의 화면이 준비되면 시작해요.");
    const news = (p.op === "loaded" || old) && !r.load.ok.includes(seat); if (news) r.load.ok.push(seat);
    if ((p.op === "loaded" || old) && loaded(r, p.skip === true ? p.here : null)) begin(r, style, rnd, now); else if (!news) return { room: r }; if (r.game.phase === "end") r.status = "end"; return pack2();
  }
  switch (p.op) {
    case "loaded": return { room: r }; // 이미 시작함
    case "let": { // 들어오려는 사람 받기 · 거절
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      const x = r.wait.find((v) => v.uid === p.uid); if (!x) fail("rule", "이미 나간 사람이에요.");
      if (p.yes) { const k = r.seats.indexOf(null); if (k < 0) fail("full", "빈자리가 없어요. 먼저 자리를 비워 주세요."); r.seats[k] = { uid: x.uid, name: x.name }; delete w[x.uid]; unready(r); }
      else { w[x.uid] = "no"; r.no = r.no || {}; r.no[x.uid] = (r.no[x.uid] || 0) + 1; }
      r.wait = r.wait.filter((v) => v !== x); break;
    }
    case "ready":
      if (r.status !== "lobby") fail("started", "이미 시작했어요.");
      if (p.on) r.seats[seat].ready = true; else delete r.seats[seat].ready; break;
    case "claim": // 방장이 끊겨 있으면 다른 사람이 이어받음(gone 은 서버가 접속 표시를 보고 넣음)
      if (host) return { room: r }; if (r.seats[seat].g) fail("forbidden", "초대한 사람을 기다려 주세요."); if (p.gone !== true) fail("rule", "방장이 아직 있어요."); r.host = uid; break;
    case "back": if (!back(r, seat, now)) return { room: r }; break;
    case "stop": { // 다 함께 그만두기: 있는 사람이 모두 좋다고 하면 기록 없이 대기실로
      if (r.status !== "play") fail("rule", "진행 중인 게임이 아니에요.");
      if (r.stop && now - r.stop.at > STOP) delete r.stop;
      if (!p.yes) { if (!r.stop) return { room: r }; delete r.stop; break; }
      if (!r.stop) r.stop = { at: now, by: seat, ok: [] }; if (!r.stop.ok.includes(seat)) r.stop.ok.push(seat);
      if (voters(r).every((k) => r.stop.ok.includes(k))) { lobby(r); style = {}; } break;
    }
    case "set":
      if (!host) fail("forbidden", "방장만 바꿀 수 있어요.");
      if (r.status !== "lobby") fail("started", "이미 시작했어요.");
      r.opt = options(p.opt); unready(r); break;
    case "com": { // 빈자리에 컴퓨터 넣기 · 난이도 바꾸기
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      const k = p.seat, x = r.seats[k]; if (!Number.isInteger(k) || k < 0 || k >= MAX || (x && !x.com)) fail("rule", "빈자리에만 넣을 수 있어요.");
      const lv = p.level in W.LEVELS ? p.level : "normal"; r.seats[k] = { com: lv, name: "컴퓨터 " + (k + 1) }; unready(r); break;
    }
    case "char": // 자기 캐릭터 고르기(시작 전에만)
      if (r.status !== "lobby") fail("started", "이미 시작했어요.");
      if (p.char === "random") { delete r.seats[seat].char; delete r.seats[seat].ready; r.seats[seat].any = 1; break; } // 랜덤: 시작할 때 정함(그 전에는 아무도 모름)
      if (!CH.has(p.char) || (!CH.RULE.dup && r.seats.some((x, k) => x && k !== seat && x.char === p.char))) fail("rule", "고를 수 없는 캐릭터예요.");
      r.seats[seat].char = p.char; delete r.seats[seat].any; delete r.seats[seat].ready; break;
    case "swap": { // 두 자리 바꾸기 = 편 바꾸기(자리 0 · 2 BLUE, 1 · 3 RED)
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      const ok = (k) => Number.isInteger(k) && k >= 0 && k < MAX; if (!ok(p.a) || !ok(p.b)) fail("rule", "바꿀 수 없는 자리예요.");
      [r.seats[p.a], r.seats[p.b]] = [r.seats[p.b], r.seats[p.a]]; unready(r); break;
    }
    case "kick":
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      if (p.seat === seat || !r.seats[p.seat]) fail("rule", "내보낼 수 없어요.");
      if (r.seats[p.seat].g) r.key = p.mint; // 옛 초대 링크로 다시 들어오지 못하게
      r.seats[p.seat] = null; unready(r); break;
    case "again": // 끝난 뒤 대기실로(누구나). 참가자 · 컴퓨터 · 설정은 그대로, 나머지는 처음부터
      if (r.status === "play") fail("started", "아직 진행 중이에요."); if (r.status === "lobby") return { room: r }; if (alone(r)) fail("rule", "초대한 사람이 나가서 이어서 할 수 없어요.");
      lobby(r); style = {}; break;
    case "start": {
      if (!host) fail("forbidden", "방장만 시작할 수 있어요.");
      if (r.status !== "lobby") fail("started", "이미 시작했어요.");
      const who = r.seats.filter(Boolean); if (who.length < E.players.min) fail("rule", "두 명부터 시작할 수 있어요.");
      if (r.opt.team && who.length !== 4) fail("rule", "팀전은 네 명이 모여야 해요.");
      if (who.some((x) => x.uid && x.uid !== uid && !x.ready)) fail("rule", "아직 준비하지 않은 사람이 있어요.");
      r.seats = who.concat(Array(MAX - who.length).fill(null)); // 자리 번호 = 게임 자리
      r.draw = { at: now, due: now + DRAW, picks: {} }; break;
    }
    case "pick": { // 선공 카드 고르기. 사람이 모두 고르거나 시간이 지나면(auto) 나머지는 무작위로 채우고 경기 시작
      if (!r.draw) return { room: r }; const d = r.draw, c = p.card;
      if (p.auto === true) { if (now < d.due) fail("early", "아직 시간이 남았어요."); } else {
        if (d.picks[seat] != null) return { room: r };
        if (!Number.isInteger(c) || c < 0 || c >= O.SIZE) fail("rule", "고를 수 없는 카드예요."); if (Object.values(d.picks).includes(c)) fail("rule", "다른 사람이 먼저 고른 카드예요."); d.picks[seat] = c;
      }
      if (p.auto !== true && r.seats.some((x, k) => x && x.uid && d.picks[k] == null)) break;
      const who = r.seats.filter(Boolean); delete r.draw;
      const chars = CH.fill(who.map((x) => (x.uid && x.char) || null), rnd); // 안 고른 사람과 컴퓨터는 무작위
      r.game = G.create({ players: who.map((x, k) => (x.com ? { name: x.name, kind: "com", level: x.com, char: chars[k] } : { name: x.name, char: chars[k] })), team: r.opt.team, mode: r.opt.mode, map: r.opt.map, timer: true, duel: O.deal(who.length, r.opt.team, rnd, d.picks) }, rnd, now);
      r.load = { ok: [] }; r.game.due = now + DUEL + LOAD; unready(r); r.wait.forEach((v) => { w[v.uid] = "no"; }); r.wait = [];
      Object.assign(r, { ids: who.map((x) => x.uid || null), t0: now, ver: K.ver, ops: 0, out: 0 }); delete r.odd; delete r.stop;
      style = {}; B.styles(who.length, rnd).forEach((v, k) => { if (who[k].com) style[k] = v; });
      r.status = "play"; drive(r, style, rnd, now); break;
    }
    case "act": {
      if (r.status !== "play") fail("rule", "진행 중인 게임이 아니에요.");
      const same = p.m && ["parity", "match"].includes(p.m.k) && r.game.pend && r.game.pend.wait && r.game.pend.wait.includes(seat); // 다 함께 고르는 중에는 남이 먼저 골라 rev 가 올라도 받음
      if (p.rev !== r.game.rev && !same) fail("stale", "방금 판이 바뀌었어요."); const seq0 = r.game.seq;
      if (p.m && p.m.k === "timeout" && G.isCom(r.game)) { if (now < r.game.due) fail("early", "아직 시간이 남았어요."); } else {
        const g = r.game, auto = p.m && p.m.k === "timeout" && g.due && now >= g.due ? proxy(g, G.actor(g), G.rng(Math.floor(rnd() * 4294967296))) : null;
        try { r.game = G.apply(g, seat, p.m, { rnd, now, auto }); } catch (e) { if (!auto) throw e; r.game = G.apply(g, seat, p.m, { rnd, now }); }
      }
      if (r.game.due && p.m && r.game.log.some((e) => e.k === "dice" && e.n > seq0)) r.game.due += E.moveShowSeconds * 1000; // 말이 도착할 때까지 보는 시간은 고르는 시간에서 빼지 않음
      drive(r, style, rnd, now);
      if (r.game.phase === "end") r.status = "end";
      break;
    }
    case "leave":
      if (r.status === "play" && !r.game.players[seat].quit && (r.game.players[seat].alive || r.game.map)) { r.game = G.apply(r.game, seat, { k: "quit" }, { rnd, now }); r.odd = true; if (r.game.phase === "end") { delete r.load; r.status = "end"; } else if (r.load && r.seats.every((x, k) => k === seat || !x || !x.uid || r.load.ok.includes(k))) begin(r, style, rnd, now); else drive(r, style, rnd, now); if (r.game.phase === "end") r.status = "end"; }
      if (r.status === "lobby") { r.seats[seat] = null; delete r.draw; unready(r); } else r.seats[seat] = Object.assign({}, r.seats[seat], { uid: null });
      if (host) { const n = heir(r); if (n) r.host = n.uid; }
      if (!r.seats.some((x) => x && x.uid) || (r.status === "lobby" && alone(r))) return { node: null, room: null }; // 아무도 없으면(대기실은 손님만 남아도) 방을 지움
      break;
    default: fail("rule", "알 수 없는 요청이에요.");
  }
  return pack2();
}
function pack(r, now, style, w) {
  r.rev++; if (r.status !== "lobby") { r.ops = (r.ops || 0) + 1; r.out = (r.out || 0) + JSON.stringify(r).length; } const m = {}; r.seats.forEach((x) => { if (x && x.uid) m[x.uid] = true; });
  const t = {}; if (r.game && r.game.opt.team) r.seats.forEach((x, k) => { if (x && x.uid) t[x.uid] = "br"[r.game.players[k].team]; });
  return { node: Object.assign({ m, j: JSON.stringify(r), at: now }, Object.keys(t).length ? { t } : {}, style && Object.keys(style).length ? { x: style } : {}, w && Object.keys(w).length ? { w } : {}), room: r };
}
// 첫 화면에 띄울 방(들어갈 수 있을 때만, 아니면 null) — marble/open/{방 번호}, 허용된 사람만 읽음
function listing(r) { const h = r && r.seats.find((x) => x && x.uid === r.host); return h && r.status === "lobby" && !r.draw && r.seats.includes(null) ? { n: h.name, c: r.seats.filter(Boolean).length } : null; }
module.exports = { listing, handle, newCode, alone, STALE };
