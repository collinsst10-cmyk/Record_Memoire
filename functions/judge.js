/**
 * MÉMOIRE CAPITAL 판정 한 번 (유료 방식 · Cloud Functions, 사용자 2026-12-20 「유료로 바꿔」)
 * ---------------------------------------------------------
 * capital/game 노드 하나를 받아 → 판정 → 새 노드를 돌려주는 순수 함수(시험하기 쉽게 index.js 에서 떼어 둠).
 *   node.server  : 전체 상태 JSON(덱 · 난수 · 미공개 응답 · 승패) — 규칙상 아무도 못 읽음
 *   node.allowed : 참가할 수 있는 이메일 JSON — Apps Script 가 넘겨줄 때(handover) 써 줌, 저장소에는 없음
 *   node.pub · priv/{이메일키} · events/{경기id}/{seq} · at : 무료 방식(Code.gs capitalPush_)과 같은 모양 → 화면 구독 · 규칙 그대로
 * 규칙은 capital-core.js(assets/js/capital-core.js 복사본 · scripts/sync-capital.mjs) 하나.
 */
const Core = require("./capital-core.js");

const EVENTS_KEEP = 80;
const seqKey = (n) => String(n).padStart(9, "0");
const keyOf = (email) => String(email || "").toLowerCase().replace(/\./g, ",");
function fail(code, message) { const e = new Error(message); e.code = code; return e; }

// 대전 신청 · 수락 알림을 보낼 일인지(보내는 것은 Apps Script 의 notify — 푸시 토큰이 거기 있음)
function noticeFor(before, room) {
  if (!room) return false;
  if (room.status === "invited" && (!before || before.id !== room.id)) return true;
  return !!(before && before.id === room.id && before.status === "invited" && room.status === "active");
}

/**
 * @param cur  capital/game 의 지금 값(없으면 null)
 * @param who  { email, name } — 확인된 로그인 정보
 * @param p    화면이 보낸 요청 { op, sid, at, cid, cmd … }
 * @returns { node: 새 값(바뀐 게 없으면 null), view, dup, notify }
 */
function judge(cur, who, p, now, seed) {
  const node = cur || {};
  if (!node.server || !node.allowed) throw fail("not_migrated", "판정 서버로 아직 옮기지 않았어요.");
  let allowed;
  try { allowed = JSON.parse(node.allowed).map((x) => String(x).toLowerCase()); } catch (e) { throw fail("not_migrated", "참가자 목록을 읽지 못했어요."); }
  const email = String(who.email || "").toLowerCase();
  if (!email || allowed.indexOf(email) < 0) throw fail("forbidden", "준호 · 조안만 참여할 수 있어요.");
  const user = { email, name: who.name || email.split("@")[0] };
  const doc = JSON.parse(node.server);
  const before = doc.room ? { id: doc.room.id, status: doc.room.status } : null;
  const g0 = doc.room && doc.room.game;
  const prevGid = g0 ? g0.id : null, prevSeq = g0 ? g0.seq : 0;

  let r, sidChanged = false;
  if (p.op === "hello") {
    // 이 기기를 지금 기기로 — 같은 계정의 예전 기기 명령은 거절(sid 다름)
    const sid = String(p.sid || "").slice(0, 40);
    doc.sids = doc.sids || {};
    if (sid && doc.sids[email] !== sid) { doc.sids[email] = sid; sidChanged = true; }
    r = Core.handle(doc, user, { op: "state" }, now, allowed, seed);
  } else {
    if (p.sid && doc.sids && doc.sids[email] && p.sid !== doc.sids[email]) throw fail("other_session", "다른 기기에서 이 경기를 열었어요.");
    r = Core.handle(doc, user, p, now, allowed, seed);
  }
  if (!r.changed && !sidChanged) return { node: null, view: r.view, dup: !!r.dup, notify: false };

  const sp = Core.split(doc, now);
  const sids = doc.sids || {};
  const priv = Object.assign({}, node.priv || {});
  Object.keys(sp.priv).forEach((e) => { priv[keyOf(e)] = JSON.stringify(Object.assign(sp.priv[e], { sid: sids[e] || null })); });
  Object.keys(sids).forEach((e) => { if (!(e in sp.priv)) priv[keyOf(e)] = JSON.stringify({ sid: sids[e] }); });   // 경기가 없어도 지금 기기 번호는 알려 줌

  const g = doc.room && doc.room.game;
  const events = {};
  if (g) {
    const mine = Object.assign({}, (node.events || {})[g.id] || {});
    const from = g.id === prevGid ? prevSeq : 0;
    g.log.forEach((e) => { if (e.seq > from) mine[seqKey(e.seq)] = JSON.stringify(Core.fxEvent(g, e)); });
    const keys = Object.keys(mine).sort();
    keys.slice(0, Math.max(0, keys.length - EVENTS_KEEP)).forEach((k) => delete mine[k]);   // 최근 80개만 · 지난 경기 연출은 지움
    events[g.id] = mine;
  }
  const next = Object.assign({}, node, { server: JSON.stringify(doc), pub: JSON.stringify(sp.pub), priv, events, at: now });
  return { node: next, view: r.view, dup: !!r.dup, notify: noticeFor(before, doc.room) };
}

module.exports = { judge, keyOf, seqKey, noticeFor };
