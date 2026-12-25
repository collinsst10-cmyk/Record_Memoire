/**
 * CREW MARBLE 방 · 판정 (순수 함수 — 시험하기 쉽게 index.js 에서 떼어 둠)
 * ---------------------------------------------------------
 * 방 하나 = marble/rooms/{방 번호} = { m: { uid: true }(볼 수 있는 사람), j: 방 JSON 글자, x: 비공개, at }
 *   t = { uid: "b" | "r" } 팀전이 시작된 뒤 어느 편인지(서버만 씀) — marble/team/{방}/{b|r}/ 아래 팀만 보는 자료(빠른 신호 등)를 규칙이 이 값으로 막음
 *   x = { 자리: 컴퓨터 성향 } 는 규칙에서 아무도 못 읽음(끝나면 j 의 styles 로 공개)
 *   j = { code, host, status: lobby | play | end, rev, opt: { mode, team }, seats: [{ uid, name, char } | { com: 난이도, name } | null] x 4, game, cid: { uid: 마지막 요청 번호 } }
 * 화면은 방을 읽기만 하고(규칙에서 쓰기 금지) 모든 변경은 handle() 한 곳에서. 주사위 · 카드는 서버 씨앗으로 뽑음
 * 컴퓨터 차례는 서버가 같은 트랜잭션에서 이어서 둠(drive). 한 번에 너무 길면 멈추고, 화면이 시간이 지났다고 알리면(timeout) 이어 감 → 방장이 나가도 계속됨
 * 순서 보장: 요청마다 rev(화면이 본 게임 번호)와 cid(요청 번호) — 늦은 요청은 stale, 같은 요청 두 번은 한 번만
 */
const G = require("./engine.js"), E = require("./economy.js"), B = require("./bot.js"), W = require("./com.js"), CH = require("./characters.js");
const Voice = require("./voice.js");
const MAX = E.players.max, STALE = 24 * 3600 * 1000;
const fail = (code, msg) => { const e = new Error(msg); e.code = code; throw e; };
const clean = (v) => String(v || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 10);

function newCode(rnd) { return String(1000 + Math.floor(rnd() * 9000)) + String(Math.floor(rnd() * 100)).padStart(2, "0"); }
function options(o) {
  o = o || {}; return { mode: o.mode in E.modes ? o.mode : E.mode, team: !!o.team };
}
const LOG_ROOM = 45; // 한 번에 이어 둘 컴퓨터 기록 수(s.log 는 80개까지라 연출이 잘리지 않게)
function drive(r, style, rnd, now) { // 사람이 고를 차례가 될 때까지 컴퓨터가 둠
  const g0 = r.game, mind = G.rng(Math.floor(rnd() * 4294967296)); let g = g0;
  while (g.phase !== "end" && G.isCom(g) && g.seq - g0.seq < LOG_ROOM) { const k = G.actor(g); g = G.apply(g, k, B.choose(g, k, g.players[k].level, style[k], mind), { rnd, now }); }
  const shown = g.log.filter((e) => e.n > g0.seq && e.k === "turn" && g.players[e.p].kind === "com").length + (G.isCom(g0) ? 1 : 0); // 연출을 보는 동안 사람의 시간이 줄지 않게
  if (g.due && g !== g0) g.due += shown * E.comShowSeconds * 1000;
  r.game = g;
}
const seatOf = (r, uid) => r.seats.findIndex((x) => x && x.uid === uid);

/**
 * @param node 지금 방(없으면 null) @param uid 로그인한 사람 @param p { op, code, name, opt, m, rev, cid } @param seed 32비트 씨앗
 * @returns { node: 새 방(null 이면 지움 · undefined 면 바뀐 것 없음), room, lost: 음성 허락이 사라진 [팀, uid] }
 * @param policy 음성 설정(게임을 시작할 때만 넘김, voice.js)
 */
function handle(node, uid, p, now, seed, policy) { const o = judge(node, uid, p, now, seed); return o.node === undefined ? o : Object.assign(o, Voice.attach(node, o.node, policy)); }
function judge(node, uid, p, now, seed) {
  const rnd = G.rng(seed);
  if (p.op === "create") {
    if (node && now - (node.at || 0) < STALE) fail("exists", "다시 시도해 주세요.");
    return pack({ code: p.code, host: uid, status: "lobby", rev: 1, opt: options(p.opt), seats: [{ uid, name: clean(p.name) || "여행자" }, null, null, null], game: null, cid: {} }, now);
  }
  if (!node) fail("noroom", "그런 방이 없어요. 방 번호를 확인해 주세요.");
  const r = JSON.parse(node.j); r.cid = r.cid || {}; let style = node.x || {};
  const pack2 = () => { if (r.status === "end" && r.game) r.styles = style; return pack(r, now, style); };
  let seat = seatOf(r, uid);
  if (p.op === "join") {
    if (seat >= 0) return { room: r }; // 이미 들어온 사람(재접속)
    if (r.status !== "lobby") fail("started", "이미 시작한 방이에요.");
    seat = r.seats.indexOf(null); if (seat < 0) fail("full", "자리가 다 찼어요.");
    r.seats[seat] = { uid, name: clean(p.name) || "여행자 " + (seat + 1) };
    return pack2();
  }
  if (seat < 0) fail("forbidden", "이 방에 있는 사람만 할 수 있어요.");
  if (p.cid && r.cid[uid] === p.cid) return { room: r, dup: true };
  if (p.cid) r.cid[uid] = String(p.cid).slice(0, 40);
  const host = r.host === uid;
  switch (p.op) {
    case "set":
      if (!host) fail("forbidden", "방장만 바꿀 수 있어요.");
      if (r.status !== "lobby") fail("started", "이미 시작했어요.");
      r.opt = options(p.opt); break;
    case "com": { // 빈자리에 컴퓨터 넣기 · 난이도 바꾸기
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      const k = p.seat, x = r.seats[k]; if (!Number.isInteger(k) || k < 0 || k >= MAX || (x && !x.com)) fail("rule", "빈자리에만 넣을 수 있어요.");
      const lv = p.level in W.LEVELS ? p.level : "normal"; r.seats[k] = { com: lv, name: "컴퓨터 " + (k + 1) }; break;
    }
    case "char": // 자기 캐릭터 고르기(시작 전에만)
      if (r.status !== "lobby") fail("started", "이미 시작했어요.");
      if (!CH.has(p.char) || (!CH.RULE.dup && r.seats.some((x, k) => x && k !== seat && x.char === p.char))) fail("rule", "고를 수 없는 캐릭터예요.");
      r.seats[seat].char = p.char; break;
    case "swap": { // 두 자리 바꾸기 = 편 바꾸기(자리 0 · 2 BLUE, 1 · 3 RED)
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      const ok = (k) => Number.isInteger(k) && k >= 0 && k < MAX; if (!ok(p.a) || !ok(p.b)) fail("rule", "바꿀 수 없는 자리예요.");
      [r.seats[p.a], r.seats[p.b]] = [r.seats[p.b], r.seats[p.a]]; break;
    }
    case "kick":
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      if (p.seat === seat || !r.seats[p.seat]) fail("rule", "내보낼 수 없어요.");
      r.seats[p.seat] = null; break;
    case "start": case "again": {
      if (!host) fail("forbidden", "방장만 시작할 수 있어요.");
      if (r.status === "play") fail("started", "이미 시작했어요.");
      if (p.op === "again") { r.status = "lobby"; r.game = null; r.seats = r.seats.map((x) => (x && (x.uid || x.com) ? x : null)); delete r.styles; style = {}; break; }
      const who = r.seats.filter(Boolean); if (who.length < E.players.min) fail("rule", "두 명부터 시작할 수 있어요.");
      r.seats = who.concat(Array(MAX - who.length).fill(null)); // 자리 번호 = 게임 자리
      const chars = CH.fill(who.map((x) => (x.uid && x.char) || null), rnd); // 안 고른 사람과 컴퓨터는 무작위
      r.game = G.create({ players: who.map((x, k) => (x.com ? { name: x.name, kind: "com", level: x.com, char: chars[k] } : { name: x.name, char: chars[k] })), team: r.opt.team && who.length === 4, mode: r.opt.mode, timer: true }, rnd, now);
      style = {}; B.styles(who.length, rnd).forEach((v, k) => { if (who[k].com) style[k] = v; });
      r.status = "play"; drive(r, style, rnd, now); break;
    }
    case "act": {
      if (r.status !== "play") fail("rule", "진행 중인 게임이 아니에요.");
      if (p.rev !== r.game.rev) fail("stale", "방금 판이 바뀌었어요.");
      if (p.m && p.m.k === "timeout" && G.isCom(r.game)) { if (now < r.game.due) fail("early", "아직 시간이 남았어요."); } else r.game = G.apply(r.game, seat, p.m, { rnd, now });
      drive(r, style, rnd, now);
      if (r.game.phase === "end") r.status = "end";
      break;
    }
    case "leave":
      if (r.status === "play" && r.game.players[seat].alive) { r.game = G.apply(r.game, seat, { k: "quit" }, { rnd, now }); drive(r, style, rnd, now); if (r.game.phase === "end") r.status = "end"; }
      if (r.status === "lobby") r.seats[seat] = null; else r.seats[seat] = Object.assign({}, r.seats[seat], { uid: null });
      if (host) { const n = r.seats.find((x) => x && x.uid); if (n) r.host = n.uid; }
      if (!r.seats.some((x) => x && x.uid)) return { node: null, room: null }; // 아무도 없으면 방을 지움
      break;
    default: fail("rule", "알 수 없는 요청이에요.");
  }
  return pack2();
}
function pack(r, now, style) {
  r.rev++; const m = {}; r.seats.forEach((x) => { if (x && x.uid) m[x.uid] = true; });
  const t = {}; if (r.game && r.game.opt.team) r.seats.forEach((x, k) => { if (x && x.uid) t[x.uid] = "br"[r.game.players[k].team]; });
  return { node: Object.assign({ m, j: JSON.stringify(r), at: now }, Object.keys(t).length ? { t } : {}, style && Object.keys(style).length ? { x: style } : {}), room: r };
}
module.exports = { handle, newCode, STALE };
