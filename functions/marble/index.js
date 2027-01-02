/**
 * CREW MARBLE 판정 서버 — callable `marble` 한 번 = Realtime Database 트랜잭션 한 번 (캐피탈 딜과 같은 방식 · 데이터는 marble/ 아래에만)
 * build({ url, rooms, voice, two }) 로 환경마다 함수를 따로 만듦: url 그 환경의 데이터베이스(없으면 기본), rooms 한꺼번에 열 수 있는 방 수(docs/marble/ONLINE.md), two 방을 만들고 목록을 보는 것은 사이트에 로그인할 수 있는 두 사람만, 그 밖의 사람은 손님으로 초대 링크의 방 하나만(GUEST 의 요청만 · 캐피탈 딜이 받아 둔 허용 목록 capital/game/allowed 를 읽음 · 목록이 없으면 아무도 못 씀), voice 선생님이 정하기 전의 음성 처음 값(off | pick | all, 없으면 off)
 * 사람 구분은 Firebase 로그인 uid(이름 · 이메일을 저장하지 않음). 방은 하루가 지나면 새 방을 만들 때 지움
 */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { getDatabase, getDatabaseWithUrl } = require("firebase-admin/database");
const crypto = require("crypto");
const { handle, newCode, listing, alone, STALE } = require("./room.js");
const Voice = require("./voice.js");
const { rng } = require("./engine.js"), Pack = require("./pack.js");

const HTTPS = { forbidden: "permission-denied", link: "permission-denied", stale: "aborted", noroom: "not-found" };
const err = (e) => { if (!e.code) console.error("marble 판정 오류", e); return new HttpsError(HTTPS[e.code] || "failed-precondition", e.code ? e.message : "처리하지 못했어요.", { code: e.code || "server" }); };
const seed = () => crypto.randomBytes(4).readUInt32BE(0);

const LIVE = { lobby: 20 * 60000, play: 40 * 60000, end: 5 * 60000 }; // 방을 「쓰는 중」으로 보는 시간(마지막으로 바뀐 뒤)
const VOICE = ["join", "let", "leave", "kick", "swap", "set", "again", "start"]; // 음성을 새로 허락할 수 있는 요청(그 밖에는 있던 허락이 줄기만 함)
const GUEST = ["join", "leave", "ready", "char", "pick", "loaded", "act", "back", "stop", "again", "report"]; // 손님이 할 수 있는 요청. 방 만들기 · 방 목록 · 방 설정 · 선생님 화면은 없음
const no = (code, msg) => { throw Object.assign(new Error(msg), { code }); };

let list = null; // 허용 목록 { v, at } — 10분에 한 번만 읽음
async function two(tok) { // 두 사람 가운데 하나인지
  if (!tok.email || tok.email_verified !== true) return false;
  if (!list || Date.now() - list.at > 600000) { const t = (await getDatabase().ref("capital/game/allowed").get()).val(); if (!t) no("forbidden", "참가자 목록을 읽지 못했어요."); list = { v: JSON.parse(t).map((x) => String(x).toLowerCase()), at: Date.now() }; }
  return list.v.includes(String(tok.email).toLowerCase());
}
async function sweep(db, now) { // 오래된 방 치우기(새 방을 만들 때 최대 20개)
  const old = await db.ref("marble/rooms").orderByChild("at").endAt(now - STALE).limitToFirst(20).get();
  const up = {}; old.forEach((r) => { up["rooms/" + r.key] = null; up["on/" + r.key] = null; up["open/" + r.key] = null; up["team/" + r.key] = null; up["talk/" + r.key] = null; up["live/" + r.key] = null; });
  if (Object.keys(up).length) await db.ref("marble").update(up);
}
// 지금 쓰는 방이 한도만큼 있으면 새로 만들지 않음. 내가 들어 있는 방이면 그 방 번호를 돌려줌
async function room4(db, uid, now, max, tell) {
  let mine = null; const busy = []; (await db.ref("marble/rooms").orderByChild("at").startAt(now - LIVE.play).get()).forEach((x) => { const v = x.val(), r = JSON.parse(v.j); if (now - v.at > LIVE[r.status] || alone(r)) return; /* 손님만 남은 방은 자리를 차지하지 않음 */ if (v.m && v.m[uid] && r.status !== "end") mine = x.key; else busy.push(x.key); });
  const now4 = mine ? [] : (await Promise.all(busy.map((k) => db.ref("marble/on/" + k).get()))).filter((x) => x.exists()), n = now4.length; // 아무도 접속해 있지 않은 방은 세지 않음
  if (!mine && n >= max) no("busy", tell ? "상대가 만든 방이 이미 있어요. 화면에 뜬 방을 눌러 들어가 주세요. 안 보이면 상대가 하던 판이 끝난 뒤에 만들 수 있어요." : "지금 열린 방이 있어요. 그 방의 초대 링크로 들어와 주세요."); return mine;
}
async function once(ref, uid, p, s, policy) {
  let out = null, bad = null;
  await ref.transaction((cur) => {
    out = null; bad = null;
    try { out = handle(cur, uid, p, Date.now(), s, policy); } catch (e) { bad = e; return cur; } // 캐시가 비어 null 로 불려도 서버 값과 다르면 다시 불림
    return out.node === undefined ? cur : out.node;
  }, undefined, false);
  if (bad) throw bad; return out;
}
async function run(db, code, uid, p, s, policy, show) {
  const ref = db.ref("marble/rooms/" + code); let out;
  try { out = await once(ref, uid, p, s, policy); } catch (e) {
    if (e.code !== "need") throw e; const t = (await db.ref("marble/cfg/" + e.ver).get()).val(); if (!t) no("server", "이 경기의 규칙을 찾지 못했어요."); Pack.learn(e.ver, t); out = await once(ref, uid, p, s, policy);
  }
  if (out.node === null) await Promise.all(["team", "talk", "live"].map((k) => db.ref(`marble/${k}/${code}`).remove())); // 방이 없어지면 팀 자료 · 말풍선 · 고르는 모습도
  if (show && p.op !== "act") { const v = listing(out.room); await db.ref("marble/open/" + code).set(v && Object.assign(v, { at: Date.now() })).catch((e) => console.error("marble 방 목록 오류", e)); } // 목록을 못 써도 방은 그대로
  if (out.score) { const up = {}; Object.keys(out.score.all).forEach((u) => { up[u + "/" + out.score.id] = out.score.all[u]; }); await db.ref("marble/log").update(up).catch((e) => console.error("marble 기록 오류", e)); } // 기록을 못 써도 게임은 그대로
  return out;
}
const build = (env = {}) => onCall({ cors: true, maxInstances: 2, memory: "256MiB" }, async (req) => {
  const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError("unauthenticated", "로그인이 필요해요.");
  const p = Object.assign({}, req.data), db = env.url ? getDatabaseWithUrl(env.url) : getDatabase(); ["gone", "free", "guest", "here"].forEach((k) => delete p[k]); p.mint = crypto.randomBytes(12).toString("base64url"); // 서버만 넣는 값(mint 새 초대 열쇠)
  try {
    if (env.two && !(await two(req.auth.token))) { p.guest = true; if (!GUEST.includes(p.op)) no("forbidden", "초대 링크로 들어온 사람은 할 수 없어요."); }
    else if (env.two) { p.free = true; if (p.op === "join" && !p.name) p.name = req.auth.token.name; } // 두 사람만 쓰는 방이라 방장이 받지 않아도 앉음
    if (p.op === "hello") { if (env.two) await db.ref("marble/pal/" + uid).set(true); return { ok: true, now: Date.now() }; } // 방 목록을 읽을 수 있는 사람으로 적어 둠(처음 한 번)
    if (/^t\./.test(p.op)) return Object.assign({ ok: true, now: Date.now() }, await Voice.teacher(db, uid, p, Date.now(), env.voice)); // 선생님 화면(teacher.html)
    if (p.op === "create") {
      const now = Date.now(); await sweep(db, now); const mine = await room4(db, uid, now, env.rooms || +process.env.MARBLE_ROOMS || 1, env.two); if (mine) return { ok: true, code: mine, now: Date.now() };
      for (let i = 0; i < 5; i++) {
        const code = newCode(rng(seed()));
        try { const o = await run(db, code, uid, Object.assign({}, p, { code }), seed(), null, env.two); return { ok: true, code, rev: o.room.rev, now: Date.now() }; } catch (e) { if (e.code !== "exists") throw e; }
      }
      no("busy", "방을 만들지 못했어요. 다시 눌러 주세요.");
    }
    const code = String(p.code || ""); if (!/^\d{6}$/.test(code)) no("noroom", "방 번호는 숫자 6자리예요.");
    if (p.op === "report") { await Voice.sendReport(db, uid, { code, why: p.why, who: p.who }, Date.now()); return { ok: true, code, now: Date.now() }; }
    if (p.op === "claim") { const [on, j] = await Promise.all([db.ref("marble/on/" + code).get(), db.ref(`marble/rooms/${code}/j`).get()]); p.gone = j.exists() && !(on.val() || {})[JSON.parse(j.val()).host]; }
    if (p.op === "loaded") p.here = (await db.ref("marble/on/" + code).get()).val() || null;
    if (p.op === "start" || p.op === "pick") { const c = db.ref("marble/cfg/" + Pack.ver); if (!(await c.get()).exists()) await c.set(Pack.base); } // 이 경기의 숫자를 남겨 둠(배포가 바뀌어도 끝까지)
    const policy = VOICE.includes(p.op) ? await Voice.readPolicy(db, env.voice) : null, o = await run(db, code, uid, p, seed(), policy, env.two);
    await Voice.drop(db, code, o.lost); if (policy) await Voice.settle(db, code, policy, env.voice);
    return Object.assign({ ok: true, code, rev: o.room ? o.room.rev : 0, now: Date.now() }, o.wait ? { wait: true } : {}); // 새 판은 구독으로 받음(두 번 내려받지 않게)
  } catch (e) { throw err(e); }
});
exports.build = build;
