/**
 * MÉMOIRE CAPITAL 판정 서버 — Firebase Cloud Functions (Part 1.5, 2026-12-19)
 * ---------------------------------------------------------
 * - 판정 규칙은 capital-core.js (assets/js/capital-core.js 복사본, scripts/sync-capital.mjs) 하나.
 * - 모든 명령은 callable `capital` 하나로 → RTDB 트랜잭션 한 번으로 판정 · 저장 · 공개 상태 · 비공개 손패 · 연출 이벤트를 함께 씀(원자적).
 *   capital/game/server : 전체 상태(덱 · 난수 · 미공개 응답) — 규칙상 아무도 못 읽음, 이 함수만
 *   capital/game/pub    : 공개 상태(두 사람)        capital/game/priv/{uid} : 그 사람 손패 · 응답 · 지불 자산
 *   capital/game/events : 공개 연출 이벤트(최근 80개) capital/presence/{uid}/{sid} : 기기별 접속 상태(본인만 씀)
 *   값은 모두 JSON 문자열 — RTDB 는 빈 배열 · null 을 지우므로 게임 상태를 객체로 두면 모양이 깨짐
 *   capital/members/{uid}: 허용된 두 사람(이 함수가 hello 때 확인해서 씀)
 * - 방어 창 마감은 Cloud Tasks(`capitalTick`)를 그 시각에 예약해서 처리 — 두 기기가 아무 요청을 안 해도 진행.
 *   setTimeout 에 의존하지 않고, 판정은 늘 「지금 서버 시각」과 저장된 마감 시각을 비교(capital-core 의 tick).
 * - 허용 이메일은 저장소에 두지 않음: functions/.env(커밋 안 함)의 CAPITAL_ALLOWED_EMAILS="a@x,b@y"
 */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onTaskDispatched } = require("firebase-functions/v2/tasks");
const { setGlobalOptions, logger } = require("firebase-functions/v2");
const { defineString } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const { getFunctions } = require("firebase-admin/functions");
const crypto = require("crypto");
const Core = require("./capital-core.js");

initializeApp();
// 상시 인스턴스 없음(minInstances 0) · 두 사람용이라 동시 인스턴스 2개로 제한(비용 · 경합 방지)
// 리전 = 추억 부자 안내대로 만든 Realtime Database 와 같은 싱가포르(왕복 지연 최소)
const REGION = "asia-southeast1";
setGlobalOptions({ region: REGION, maxInstances: 2, memory: "256MiB" });

const ALLOWED = defineString("CAPITAL_ALLOWED_EMAILS", { default: "" });
const GAME = "capital/game";
const EVENTS_KEEP = 80;
const allowed = () => ALLOWED.value().split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
const seqKey = (n) => String(n).padStart(9, "0");   // 이벤트 키 = 순서 그대로 정렬되는 문자열

// 인스턴스가 살아 있는 동안 게임 노드를 계속 받아 두어(캐시) 트랜잭션이 바로 시작되게 함.
// (캐시가 없으면 트랜잭션이 빈 값으로 한 번 돌기 때문에, 첫 값을 받은 뒤에만 판정)
let warm = null;
function ensureWarm() {
  if (!warm) warm = new Promise((resolve) => { getDatabase().ref(GAME).on("value", () => resolve(), () => resolve()); });
  return warm;
}

// 판정 한 번 = RTDB 트랜잭션 한 번. run(doc) 이 바꾼 경우에만 씀.
async function commit(run) {
  const db = getDatabase();
  await ensureWarm();
  let out = null, err = null, due = null, gameId = null;
  const res = await db.ref(GAME).transaction((cur) => {
    out = null; err = null;
    const node = cur || {};
    const doc = node.server ? JSON.parse(node.server) : { room: null, past: [] };
    const now = Date.now();
    let r;
    // 거절 · 바뀐 것 없음 → 받은 값을 그대로 돌려줌(그만두지 않음). 이 인스턴스의 캐시가 낡았으면
    // RTDB 가 최신 값으로 이 함수를 다시 부르므로, 판정은 늘 최신 저장본 기준(낡은 캐시로 conflict 를 내지 않음)
    try { r = run(doc, now); } catch (e) { err = e; return cur; }
    out = r;
    if (!r.changed) return cur;
    const sp = Core.split(doc, now);
    const uids = doc.uids || {};
    const priv = {};
    Object.keys(sp.priv).forEach((email) => { if (uids[email]) priv[uids[email]] = JSON.stringify(Object.assign(sp.priv[email], { sid: (doc.sids || {})[email] || null })); });
    // 경기가 없을 때도 지금 세션 번호는 알려 줌(다른 기기 열림 감지)
    Object.keys(uids).forEach((email) => { if (!priv[uids[email]]) priv[uids[email]] = JSON.stringify({ sid: (doc.sids || {})[email] || null }); });
    // 새 연출 이벤트만 덧붙이고 최근 80개만 남김
    const events = Object.assign({}, node.events || {});
    const g = doc.room && doc.room.game;
    if (g) g.log.forEach((e) => { const k = seqKey(e.seq); if (!events[k]) events[k] = JSON.stringify(Core.fxEvent(g, e)); });
    const keys = Object.keys(events).sort();
    keys.slice(0, Math.max(0, keys.length - EVENTS_KEEP)).forEach((k) => delete events[k]);
    if (!g) Object.keys(events).forEach((k) => delete events[k]);
    due = Core.nextDue(doc); gameId = g ? g.id : null;
    return { server: JSON.stringify(doc), pub: JSON.stringify(sp.pub), priv, events, at: now };
  }, undefined, false);
  if (err) throw err;
  return { out, committed: res.committed, due, gameId };
}

// 마감 시각에 서버를 깨우는 예약 (같은 시각은 한 번만 — Cloud Tasks 작업 이름으로 중복 방지)
async function schedule(due, gameId) {
  if (!due) return;
  try {
    await getFunctions().taskQueue(`locations/${REGION}/functions/capitalTick`).enqueue(
      { due },
      { scheduleTime: new Date(due + 40), id: `t-${String(gameId).replace(/[^a-zA-Z0-9_-]/g, "")}-${due}` },
    );
  } catch (e) {
    if (!/already|ALREADY_EXISTS|409/i.test(String(e && (e.code + " " + e.message)))) logger.warn("capitalTick 예약 실패", e);
  }
}

function asHttps(e) {
  const map = { forbidden: "permission-denied", auth: "unauthenticated", conflict: "aborted", other_session: "failed-precondition", stale: "deadline-exceeded" };
  return new HttpsError(map[e.code] || "failed-precondition", e.message || "처리하지 못했어요.", { code: e.code || "server_error" });
}

exports.capital = onCall({ cors: true, enforceAppCheck: false }, async (req) => {
  const t0 = Date.now();
  const tok = req.auth && req.auth.token;
  if (!tok || !tok.email) throw new HttpsError("unauthenticated", "로그인이 필요해요.");
  const email = String(tok.email).toLowerCase();
  if (tok.email_verified !== true || allowed().indexOf(email) < 0) throw new HttpsError("permission-denied", "준호 · 조안만 참여할 수 있어요.", { code: "forbidden" });
  const user = { email, name: tok.name || email.split("@")[0] };
  const p = req.data || {};
  const uid = req.auth.uid;
  const seed = crypto.randomBytes(4).readUInt32BE(0);

  if (p.op === "hello") {
    // 이 기기를 지금 세션으로: 같은 계정의 예전 기기는 명령이 거절됨(sid 다름)
    const sid = String(p.sid || "").slice(0, 40);
    if (!sid) throw new HttpsError("invalid-argument", "세션 번호가 없어요.");
    await getDatabase().ref(`capital/members/${uid}`).set({ email, name: user.name, at: Date.now() });
    const r = await commit((doc, now) => {
      doc.uids = doc.uids || {}; doc.sids = doc.sids || {};
      const changed = doc.uids[email] !== uid || doc.sids[email] !== sid;
      doc.uids[email] = uid; doc.sids[email] = sid;
      const h = Core.handle(doc, user, { op: "state" }, now, allowed(), seed);
      return { changed: changed || h.changed };
    });
    await schedule(r.due, r.gameId);
    return { ok: true, uid, serverTime: Date.now(), ms: Date.now() - t0 };
  }

  const r = await commit((doc, now) => {
    if (doc.sids && doc.sids[email] && p.sid !== doc.sids[email]) {
      const e = new Error("다른 기기에서 이 경기를 열었어요."); e.code = "other_session"; throw e;
    }
    const out = Core.handle(doc, user, p, now, allowed(), seed);
    return { changed: out.changed, dup: !!out.dup };
  }).catch((e) => { throw asHttps(e); });
  await schedule(r.due, r.gameId);
  return { ok: true, dup: !!(r.out && r.out.dup), serverTime: Date.now(), ms: Date.now() - t0 };
});

// 서버 타이머: 방어 창 ACK 대기 · 마감(+유예)이 되면 판정. 이르면(ACK 로 시작이 앞당겨지는 등) 다음 시각으로 다시 예약.
exports.capitalTick = onTaskDispatched({ retryConfig: { maxAttempts: 3, minBackoffSeconds: 1 }, rateLimits: { maxConcurrentDispatches: 2 } }, async () => {
  const r = await commit((doc, now) => Core.handle(doc, { system: true }, { op: "tick" }, now, allowed(), 0));
  await schedule(r.due, r.gameId);
});
