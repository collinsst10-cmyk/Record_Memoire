/**
// 2026-12-20: 배포용 비밀값(FIREBASE_SERVICE_ACCOUNT) 설정 뒤 첫 배포 — 이 줄이 바뀌어 deploy.yml 이 함수를 올림.
 * MÉMOIRE CAPITAL 판정 서버 — Firebase Cloud Functions (유료 Blaze, 사용자 2026-12-20 「유료로 바꿔」)
 * ---------------------------------------------------------
 * Apps Script 판정(1~3초)을 대신함: 명령 하나 = callable `capital` 한 번 = Realtime Database 트랜잭션 한 번
 * (판정 · 저장 · 공개 상태 · 사람별 손패 · 연출 이벤트를 함께 씀). 데이터 모양 · 규칙 · 화면 구독은 무료 방식과 같음.
 * - 판정 규칙: capital-core.js (assets/js/capital-core.js 복사본) · 판정 한 번: judge.js
 * - 허용 이메일 · 경기 상태는 Apps Script 가 넘겨줄 때(capital op handover) capital/game/allowed · server 에 써 줌 — 저장소 · 환경값에 없음
 * - 서버 타이머 없음: 방어 창 마감은 지금처럼 두 기기가 그 시각에 tick 을 보냄(판정은 저장된 시각 기준이라 결과는 같음)
 * - 대전 신청 · 수락 푸시는 Apps Script(notify)가 계속 보냄 — 여기서는 「알릴 일」만 알려 줌
 */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions/v2");
const { initializeApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const crypto = require("crypto");
const { judge } = require("./judge.js");

initializeApp();
// Realtime Database 와 같은 싱가포르 · 두 사람용이라 인스턴스 2개까지 · 상시 인스턴스 없음(쓴 만큼만 과금)
setGlobalOptions({ region: "asia-southeast1", maxInstances: 2, memory: "256MiB" });

const GAME = "capital/game";
// 인스턴스가 살아 있는 동안 게임 노드를 받아 두어 트랜잭션이 최신 값으로 바로 시작되게 함
let warm = null;
function ensureWarm() {
  if (!warm) warm = new Promise((resolve) => { getDatabase().ref(GAME).on("value", () => resolve(), () => resolve()); });
  return warm;
}

const HTTPS = { forbidden: "permission-denied", auth: "unauthenticated", conflict: "aborted", stale: "deadline-exceeded" };

exports.capital = onCall({ cors: true }, async (req) => {
  const tok = req.auth && req.auth.token;
  if (!tok || !tok.email || tok.email_verified !== true) throw new HttpsError("unauthenticated", "로그인이 필요해요.", { code: "auth" });
  const who = { email: String(tok.email).toLowerCase(), name: tok.name || "" };
  const p = req.data || {};
  const seed = crypto.randomBytes(4).readUInt32BE(0);
  await ensureWarm();
  let out = null, err = null;
  await getDatabase().ref(GAME).transaction((cur) => {
    out = null; err = null;
    // 거절 · 바뀐 것 없음 → 받은 값을 그대로 돌려줌. 이 인스턴스가 가진 값이 낡았으면 RTDB 가 최신 값으로 다시 부름
    try { out = judge(cur, who, p, Date.now(), seed); } catch (e) { err = e; return cur; }
    return out.node || cur;
  }, undefined, false);
  if (err) {
    if (!err.code) console.error("capital 판정 오류", err);
    throw new HttpsError(HTTPS[err.code] || "failed-precondition", err.message || "처리하지 못했어요.", { code: err.code || "server_error", view: err.view || null });
  }
  return { ok: true, capital: out.view, dup: out.dup, live: true, notify: out.notify, serverTime: Date.now() };
});

// CREW MARBLE(세계 여행 보드게임) 판정 — 데이터 · 규칙은 marble/ 아래에 따로 (functions/marble)
// 데이터베이스는 다른 게임과 나눔 · 사이트에 로그인할 수 있는 두 사람만. 에뮬레이터는 기본 데이터베이스(MARBLE_TWO 를 주면 두 사람 확인도)
exports.marble = require("./marble/index.js").build(process.env.FUNCTIONS_EMULATOR === "true" ? { two: !!process.env.MARBLE_TWO } : { url: "https://memoire-f8872-marble.asia-southeast1.firebasedatabase.app", two: true, voice: "all" });
