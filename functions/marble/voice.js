/**
 * CREW MARBLE 음성(팀전의 같은 편 · 개인전은 방에 있는 사람 모두) — 누가 음성을 쓸 수 있는지(서버만 정함). 소리는 여기로 오지 않음
 * ---------------------------------------------------------
 * marble/rooms/{방}/v = { uid: "b" | "r" | "p" }  음성이 허락된 사람과 그 팀(p 는 개인전). 데이터베이스 규칙이 이 값으로 연결 정보 자리(marble/team/{방}/{b|r|p}/voice)를 막음
 *   팀전으로 정한 대기실에서도 나옴(미리 이어 보기). 편은 자리 번호로: 0 · 2 BLUE, 1 · 3 RED. 개인전은 사람이 둘에서 넷일 때 모두 함께(컴퓨터는 세지 않음, 사용자 2026-12-29 「셋이상할때도 음성 가능하게 해줘」). 시작하면 그대로 이어지고 게임이 끝나면 사라짐
 * marble/rooms/{방}/vs = { "uid|uid": true } 신고로 음성을 멈춘 두 사람(아무도 못 읽음, 셋 이상이면 이 둘만 빠지고 나머지는 이어짐). 다음에 게임이 끝날 때까지 — 편을 바꾸거나 새로 시작해도 그대로
 * marble/admin/teachers/{uid} = true        선생님(Firebase 콘솔에서 직접 적음)
 * marble/admin/voice = { mode: off | pick | all, who: { uid: { ok, n: 별명 } } }  처음 값은 off(두 사람만 쓰는 운영과 시험 서버는 build({ voice }) 로 켜 둠)
 *   off 모두 끔 · pick 허락한 학생만 · all 막은 학생만 빼고 모두
 * marble/admin/reports/{번호} = { at, code, by, byN, who, whoN, why }  신고(30일 뒤 지움 · 소리는 없음)
 */
const SIDES = ["b", "r", "p"], MODES = ["off", "pick", "all"], WHY = ["bad", "noise", "etc"], KEEP = 30 * 24 * 3600 * 1000;

const allowed = (pol, uid) => { const m = pol && pol.mode, w = pol && pol.who && pol.who[uid]; return m === "all" ? !(w && w.ok === false) : m === "pick" ? !!(w && w.ok === true) : false; };
const people = (r) => r.seats.filter((x) => x && x.uid).length;
const sideOf = (r, uid) => { const k = r.seats.findIndex((x) => x && x.uid === uid); return k < 0 ? null : !(r.game || r).opt.team ? (people(r) > 1 ? "p" : null) : SIDES[r.game ? r.game.players[k].team : k % 2] || null; };
const pair = (us) => us.slice().sort().join("|");

/** 지금 방에서 음성을 쓸 수 있는 사람. ok(uid) = 허락됐는지. 이야기할 두 사람이 있어야 켜짐(컴퓨터 팀원뿐이면 없음) */
function grants(r, stop, ok) {
  const v = {}; if (r.status !== "play" && r.status !== "lobby") return v;
  for (const side of SIDES) { const all = r.seats.filter((x) => x && x.uid && sideOf(r, x.uid) === side && ok(x.uid)).map((x) => x.uid), us = all.filter((u) => !all.some((w) => w !== u && stop && stop[pair([u, w])])); if (us.length > 1) us.forEach((u) => { v[u] = side; }); }
  return v;
}
/** 방이 바뀐 뒤 음성 자리를 이어 붙임. pol 이 있으면(대기실에서 사람 · 편이 바뀜 · 게임 시작 · 설정 변경) 새로 정하고, 없으면 있던 사람 가운데 남은 사람만 */
function attach(old, node, pol, stopPair) {
  if (!node) return { node, lost: lostOf(old && old.v, {}) };
  const r = JSON.parse(node.j), was = (old && old.v) || {};
  const stop = Object.assign({}, old && old.vs, stopPair ? { [stopPair]: true } : null), v = grants(r, stop, pol ? (u) => allowed(pol, u) : (u) => !!was[u]);
  const out = Object.assign({}, node); delete out.v; delete out.vs; if (Object.keys(v).length) out.v = v; if (Object.keys(stop).length && r.status !== "end") out.vs = stop;
  return { node: out, lost: lostOf(was, v) };
}
const lostOf = (a, b) => Object.keys(a || {}).filter((u) => b[u] !== a[u]).map((u) => [a[u], u]);

/** 신고: 함께 이야기하는 사람만(셋 이상이면 p.who 로 누구인지). 두 사람의 음성은 게임이 끝날 때까지 멈춤 */
function report(node, uid, p, now) {
  const no = (m) => { throw Object.assign(new Error(m), { code: "rule" }); }; if (!node) no("그런 방이 없어요.");
  const r = JSON.parse(node.j), side = node.v && node.v[uid]; if (!side) no("지금은 신고할 음성이 없어요.");
  const nameOf = (u) => (r.seats.find((x) => x && x.uid === u) || {}).name || "", mates = Object.keys(node.v).filter((u) => u !== uid && node.v[u] === side), who = mates.length === 1 ? mates[0] : mates.find((u) => u === p.who); if (!who) no("신고할 사람을 골라 주세요.");
  return Object.assign(attach(node, node, null, pair([uid, who])), { report: { at: now, code: r.code, by: uid, byN: nameOf(uid), who, whoN: nameOf(who), why: WHY.includes(p.why) ? p.why : "etc" } });
}

/* ---------- 데이터베이스 ---------- */
const readPolicy = async (db, first) => Object.assign({ mode: MODES.includes(first) ? first : "off" }, (await db.ref("marble/admin/voice").get()).val()); // first 선생님이 정하기 전의 처음 값
const drop = (db, code, lost) => (lost && lost.length ? db.ref("marble/team/" + code).update(Object.fromEntries(lost.map(([s, u]) => [`${s}/voice/${u}`, null]))) : null); // 허락이 사라진 사람의 연결 정보도 지움 → 팀원 쪽에서도 끊음
async function change(db, code, fn) { // 방 하나의 음성 자리만 바꿈
  let out = null, bad = null;
  await db.ref("marble/rooms/" + code).transaction((cur) => { out = null; bad = null; if (!cur) return cur; try { out = fn(cur); } catch (e) { bad = e; return cur; } return out.node; }, undefined, false);
  if (bad) throw bad; if (out) await drop(db, code, out.lost); return out;
}
const rooms = async (db, now) => { const o = {}; (await db.ref("marble/rooms").orderByChild("at").startAt(now - 6 * 3600 * 1000).limitToLast(60).get()).forEach((x) => { o[x.key] = x.val(); }); return o; };

async function teacher(db, uid, p, now, first) {
  if ((await db.ref("marble/admin/teachers/" + uid).get()).val() !== true) throw Object.assign(new Error("선생님으로 등록되지 않은 계정이에요."), { code: "forbidden" });
  const V = db.ref("marble/admin/voice"), R = db.ref("marble/admin/reports"), okId = (x) => typeof x === "string" && /^[\w-]{1,128}$/.test(x), bad = () => { throw Object.assign(new Error("알 수 없는 요청이에요."), { code: "rule" }); };
  if (p.op === "t.mode") { if (!MODES.includes(p.mode)) bad(); await V.child("mode").set(p.mode); }
  else if (p.op === "t.who") { if (!okId(p.uid)) bad(); await V.child("who/" + p.uid).set(typeof p.ok === "boolean" ? { ok: p.ok, n: String(p.n || "").replace(/[<>\u0000-\u001f]/g, "").slice(0, 10) } : null); }
  else if (p.op === "t.done") { if (!okId(p.id)) bad(); await R.child(p.id).remove(); }
  else if (p.op !== "t.get") bad();
  const pol = await readPolicy(db, first); let list = await rooms(db, now);
  if (p.op === "t.mode" || p.op === "t.who") { // 열려 있는 방에 바로 반영
    await Promise.all(Object.keys(list).filter((c) => JSON.parse(list[c].j).status !== "end").map((c) => change(db, c, (cur) => attach(cur, cur, pol)))); list = await rooms(db, now);
  }
  const old = await R.orderByChild("at").endAt(now - KEEP).get(); if (old.exists()) await R.update(Object.fromEntries(Object.keys(old.val()).map((k) => [k, null])));
  const reports = []; (await R.orderByChild("at").limitToLast(50).get()).forEach((x) => { reports.unshift(Object.assign({ id: x.key }, x.val())); });
  return {
    mode: pol.mode || "off", who: pol.who || {}, reports,
    rooms: Object.keys(list).map((code) => { const n = list[code], r = JSON.parse(n.j); return { code, status: r.status, team: !!(r.game ? r.game.opt.team : r.opt.team), seats: r.seats.filter((x) => x && x.uid).map((x) => ({ uid: x.uid, n: x.name, side: sideOf(r, x.uid), on: !!(n.v && n.v[x.uid]) })) }; }).filter((r) => r.seats.length && r.status !== "end"),
  };
}
async function sendReport(db, uid, p, now) { const o = await change(db, p.code, (cur) => report(cur, uid, p, now)); if (!o) throw Object.assign(new Error("그런 방이 없어요."), { code: "noroom" }); await db.ref("marble/admin/reports").push(o.report); }
/** 허락을 정한 바로 그때 선생님이 설정을 바꿨으면 한 번 더 맞춤 */
async function settle(db, code, pol, first) { const now = await readPolicy(db, first); if (JSON.stringify(now) !== JSON.stringify(pol)) await change(db, code, (cur) => attach(cur, cur, now)); }

module.exports = { attach, grants, allowed, report, teacher, sendReport, readPolicy, drop, settle };
