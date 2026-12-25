/**
 * CREW MARBLE 방 · 판정 (순수 함수 — 시험하기 쉽게 index.js 에서 떼어 둠)
 * ---------------------------------------------------------
 * 방 하나 = marble/rooms/{방 번호} = { m: { uid: true }(볼 수 있는 사람), j: 방 JSON 글자, at }
 *   j = { code, host, status: lobby | play | end, rev, opt: { rounds, team, win }, seats: [{ uid, name } | null] x 4, game, cid: { uid: 마지막 요청 번호 } }
 * 화면은 방을 읽기만 하고(규칙에서 쓰기 금지) 모든 변경은 handle() 한 곳에서. 주사위 · 카드는 서버 씨앗으로 뽑음
 * 순서 보장: 요청마다 rev(화면이 본 게임 번호)와 cid(요청 번호) — 늦은 요청은 stale, 같은 요청 두 번은 한 번만
 */
const G = require("./engine.js"), E = require("./economy.js"), V = require("./victory.js");
const MAX = E.players.max, STALE = 24 * 3600 * 1000;
const fail = (code, msg) => { const e = new Error(msg); e.code = code; throw e; };
const clean = (v) => String(v || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 10);

function newCode(rnd) { return String(1000 + Math.floor(rnd() * 9000)) + String(Math.floor(rnd() * 100)).padStart(2, "0"); }
function options(o) {
  o = o || {};
  const win = {};
  Object.keys(V.RULES).forEach((k) => { if (!V.RULES[k].fixed) win[k] = !!(o.win && o.win[k]); });
  return { rounds: E.roundChoices.includes(o.rounds) ? o.rounds : E.rounds, team: !!o.team, win };
}
const seatOf = (r, uid) => r.seats.findIndex((x) => x && x.uid === uid);

/**
 * @param node 지금 방(없으면 null) @param uid 로그인한 사람 @param p { op, code, name, opt, m, rev, cid } @param seed 32비트 씨앗
 * @returns { node: 새 방(null 이면 지움 · undefined 면 바뀐 것 없음), room }
 */
function handle(node, uid, p, now, seed) {
  const rnd = G.rng(seed);
  if (p.op === "create") {
    if (node && now - (node.at || 0) < STALE) fail("exists", "다시 시도해 주세요.");
    return pack({ code: p.code, host: uid, status: "lobby", rev: 1, opt: options(p.opt), seats: [{ uid, name: clean(p.name) || "여행자" }, null, null, null], game: null, cid: {} }, now);
  }
  if (!node) fail("noroom", "그런 방이 없어요. 방 번호를 확인해 주세요.");
  const r = JSON.parse(node.j); r.cid = r.cid || {};
  let seat = seatOf(r, uid);
  if (p.op === "join") {
    if (seat >= 0) return { room: r }; // 이미 들어온 사람(재접속)
    if (r.status !== "lobby") fail("started", "이미 시작한 방이에요.");
    seat = r.seats.indexOf(null); if (seat < 0) fail("full", "자리가 다 찼어요.");
    r.seats[seat] = { uid, name: clean(p.name) || "여행자 " + (seat + 1) };
    return pack(r, now);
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
    case "kick":
      if (!host || r.status !== "lobby") fail("forbidden", "지금은 할 수 없어요.");
      if (p.seat === seat || !r.seats[p.seat]) fail("rule", "내보낼 수 없어요.");
      r.seats[p.seat] = null; break;
    case "start": case "again": {
      if (!host) fail("forbidden", "방장만 시작할 수 있어요.");
      if (r.status === "play") fail("started", "이미 시작했어요.");
      if (p.op === "again") { r.status = "lobby"; r.game = null; r.seats = r.seats.map((x) => (x && x.uid ? x : null)); break; }
      const who = r.seats.filter(Boolean); if (who.length < E.players.min) fail("rule", "두 명부터 시작할 수 있어요.");
      r.seats = who.concat(Array(MAX - who.length).fill(null)); // 자리 번호 = 게임 자리
      r.game = G.create({ players: who.map((x) => ({ name: x.name })), team: r.opt.team && who.length === 4, rounds: r.opt.rounds, win: r.opt.win, timer: true }, rnd, now);
      r.status = "play"; break;
    }
    case "act": {
      if (r.status !== "play") fail("rule", "진행 중인 게임이 아니에요.");
      const auto = p.m && p.m.k === "timeout";
      if (p.rev !== r.game.rev) fail("stale", "방금 판이 바뀌었어요.");
      r.game = G.apply(r.game, seat, p.m, { rnd, now });
      if (auto && !r.game) fail("rule", "처리하지 못했어요.");
      if (r.game.phase === "end") r.status = "end";
      break;
    }
    case "leave":
      if (r.status === "play" && r.game.players[seat].alive) { r.game = G.apply(r.game, seat, { k: "quit" }, { rnd, now }); if (r.game.phase === "end") r.status = "end"; }
      if (r.status === "lobby") r.seats[seat] = null; else r.seats[seat] = Object.assign({}, r.seats[seat], { uid: null });
      if (host) { const n = r.seats.find((x) => x && x.uid); if (n) r.host = n.uid; }
      if (!r.seats.some((x) => x && x.uid)) return { node: null, room: null }; // 아무도 없으면 방을 지움
      break;
    default: fail("rule", "알 수 없는 요청이에요.");
  }
  return pack(r, now);
}
function pack(r, now) {
  r.rev++; const m = {}; r.seats.forEach((x) => { if (x && x.uid) m[x.uid] = true; });
  return { node: { m, j: JSON.stringify(r), at: now }, room: r };
}
module.exports = { handle, newCode, STALE };
