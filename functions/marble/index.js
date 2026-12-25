/**
 * CREW MARBLE 판정 서버 — callable `marble` 한 번 = Realtime Database 트랜잭션 한 번 (캐피탈 딜과 같은 방식 · 데이터는 marble/ 아래에만)
 * 사람 구분은 Firebase 로그인 uid(이름 · 이메일을 저장하지 않음). 방은 하루가 지나면 새 방을 만들 때 지움
 */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { getDatabase } = require("firebase-admin/database");
const crypto = require("crypto");
const { handle, newCode, STALE } = require("./room.js");
const Voice = require("./voice.js");
const { rng } = require("./engine.js");

const HTTPS = { forbidden: "permission-denied", stale: "aborted", noroom: "not-found" };
const err = (e) => { if (!e.code) console.error("marble 판정 오류", e); return new HttpsError(HTTPS[e.code] || "failed-precondition", e.code ? e.message : "처리하지 못했어요.", { code: e.code || "server" }); };
const seed = () => crypto.randomBytes(4).readUInt32BE(0);

async function sweep(db, now) { // 오래된 방 치우기(새 방을 만들 때 최대 20개)
  const old = await db.ref("marble/rooms").orderByChild("at").endAt(now - STALE).limitToFirst(20).get();
  const up = {}; old.forEach((r) => { up["rooms/" + r.key] = null; up["on/" + r.key] = null; up["team/" + r.key] = null; });
  if (Object.keys(up).length) await db.ref("marble").update(up);
}
async function run(ref, uid, p, s, policy) {
  let out = null, bad = null;
  await ref.transaction((cur) => {
    out = null; bad = null;
    try { out = handle(cur, uid, p, Date.now(), s, policy); } catch (e) { bad = e; return cur; } // 캐시가 비어 null 로 불려도 서버 값과 다르면 다시 불림
    return out.node === undefined ? cur : out.node;
  }, undefined, false);
  if (bad) throw bad;
  if (out.node === null) await getDatabase().ref("marble/team/" + ref.key).remove(); // 방이 없어지면 팀 자료도
  return out;
}
exports.marble = onCall({ cors: true, maxInstances: 2, memory: "256MiB" }, async (req) => {
  const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError("unauthenticated", "로그인이 필요해요.");
  const p = req.data || {}, db = getDatabase();
  try {
    if (/^t\./.test(p.op)) return Object.assign({ ok: true, now: Date.now() }, await Voice.teacher(db, uid, p, Date.now())); // 선생님 화면(teacher.html)
    if (p.op === "create") {
      const now = Date.now(); await sweep(db, now);
      for (let i = 0; i < 5; i++) {
        const code = newCode(rng(seed()));
        try { const o = await run(db.ref("marble/rooms/" + code), uid, Object.assign({}, p, { code }), seed()); return { ok: true, code, rev: o.room.rev, now: Date.now() }; } catch (e) { if (e.code !== "exists") throw e; }
      }
      throw Object.assign(new Error("방을 만들지 못했어요. 다시 눌러 주세요."), { code: "busy" });
    }
    const code = String(p.code || ""); if (!/^\d{6}$/.test(code)) throw Object.assign(new Error("방 번호는 숫자 6자리예요."), { code: "noroom" });
    if (p.op === "report") { await Voice.sendReport(db, uid, { code, why: p.why }, Date.now()); return { ok: true, code, now: Date.now() }; }
    const policy = p.op === "start" ? await Voice.readPolicy(db) : null, o = await run(db.ref("marble/rooms/" + code), uid, p, seed(), policy);
    await Voice.drop(db, code, o.lost); if (policy) await Voice.settle(db, code, policy);
    return { ok: true, code, rev: o.room ? o.room.rev : 0, now: Date.now() }; // 새 판은 구독으로 받음(두 번 내려받지 않게)
  } catch (e) { throw err(e); }
});
