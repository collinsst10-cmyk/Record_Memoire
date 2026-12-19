#!/usr/bin/env node
/**
 * MÉMOIRE CAPITAL — Firebase 에뮬레이터 통합 시험 (Part 1.5)
 *   cd functions && npm test   (firebase emulators:exec 안에서 실행 — 아래 README 줄 참고)
 *   npx firebase emulators:exec --project demo-memoire --only auth,database,functions,tasks "node functions/test/capital-firebase.test.js"
 * 실제 Functions(callable · Cloud Tasks) + RTDB 규칙 + 브라우저와 같은 어댑터(capital-fb.js)로 두 계정이 대전.
 * 시계는 진짜 시계(서버 시각) — 방어 창 시험은 실제로 5초씩 걸림.
 * 이메일은 시험용(test.local)만 — functions/.env.demo-memoire (커밋 안 함)
 */
const assert = require("assert");
const path = require("path");
const sdk = {
  app: require("firebase/app"),
  auth: require("firebase/auth"),
  db: require("firebase/database"),
  fn: require("firebase/functions"),
};
const admin = require("firebase-admin");
const Core = require("../capital-core.js");
const Fb = require(path.join(__dirname, "../../assets/js/capital-fb.js"));

const PROJECT = "demo-memoire";
const DB_URL = `http://127.0.0.1:9000?ns=${PROJECT}`;
const config = { apiKey: "demo-key", authDomain: `${PROJECT}.firebaseapp.com`, projectId: PROJECT, databaseURL: DB_URL, appId: "1:1:web:1" };
admin.initializeApp({ projectId: PROJECT, databaseURL: DB_URL });
const adb = admin.database();

const J = { sub: "g-junho", email: "junho@test.local", name: "준호" };
const O = { sub: "g-joan", email: "joan@test.local", name: "조안" };
const X = { sub: "g-x", email: "stranger@test.local", name: "남" };
const D = Core.RULES.defenseMs, GR = Core.RULES.graceMs, ACKMAX = Core.RULES.ackMaxMs;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const card = (id) => Core.CARDS[id];
let appN = 0, pass = 0;
const results = {};
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const dbg = (...a) => { if (process.env.DEBUG) console.log("    ·", new Date().toISOString().slice(17, 23), ...a); };
const ok = async (name, fn) => { if (ONLY && !ONLY.test(name) && !/^규칙/.test(name)) return; const t = Date.now(); await fn(); pass++; console.log(`  ✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`); };

function client(who, extra) {
  const c = Fb.create(Object.assign({
    core: Core, sdk, config, emulator: { host: "127.0.0.1" }, appName: `c${++appN}`,
    idToken: async () => JSON.stringify({ sub: who.sub, email: who.email, email_verified: true, name: who.name }),
  }, extra || {}));
  c.who = who;
  c.views = [];
  c.events = [];
  c.onView((v) => c.views.push({ t: Date.now(), v }));
  c.onEvent((e, now) => c.events.push({ t: Date.now(), now, e }));
  return c;
}
const G = (c) => { const v = c.view(); return v && v.room && v.room.game; };
// 조건이 맞는 화면이 올 때까지 기다림(구독으로만 — 폴링 없음)
function waitView(c, pred, ms = 8000, label = "") {
  const cur = c.view();
  if (cur && pred(cur)) return Promise.resolve({ t: Date.now(), v: cur });
  return new Promise((resolve, reject) => {
    const to = setTimeout(() => { off(); reject(new Error(`화면 기다리기 시간 초과 ${label}`)); }, ms);
    const off = c.onView((v) => { if (pred(v)) { clearTimeout(to); off(); resolve({ t: Date.now(), v }); } });
  });
}
const gw = (c, pred, ms, label) => waitView(c, (v) => v.room && v.room.game && pred(v.room.game), ms, label);

async function reset() {
  await adb.ref("capital/game").remove();
}
// 시험용: 저장본을 직접 고쳐 원하는 판 만들기 (functions/index.js 의 commit 과 같은 방식으로 씀)
async function writeDoc(doc) {
  const now = Date.now();
  const sp = Core.split(doc, now);
  const priv = {};
  Object.keys(sp.priv).forEach((email) => { priv[doc.uids[email]] = JSON.stringify(Object.assign(sp.priv[email], { sid: doc.sids[email] })); });
  await adb.ref("capital/game").update({ server: JSON.stringify(doc), pub: JSON.stringify(sp.pub), priv, at: now });
}
async function readDoc() { return JSON.parse((await adb.ref("capital/game/server").get()).val()); }

async function startGame(a, b) {
  await a.call("invite");
  await gw(b, () => true, 8000, "초대").catch(() => {});
  await waitView(b, (v) => v.room && v.room.status === "invited");
  await b.call("accept");
  const g = (await gw(a, (g) => g.phase === "first")).v.room.game;
  // 동시 선택: 같은 자리를 동시에 → 하나만
  const [r1, r2] = await Promise.allSettled([
    a.call("cmd", { ver: g.ver, cmd: { t: "pick", slot: 2 } }),
    b.call("cmd", { ver: g.ver, cmd: { t: "pick", slot: 2 } }),
  ]);
  const okN = [r1, r2].filter((r) => r.status === "fulfilled").length;
  const lose = [r1, r2].find((r) => r.status === "rejected");
  assert.strictEqual(okN, 1, "같은 자리 동시 선택이 둘 다 됨");
  assert.ok(/taken/.test(lose.reason.code + lose.reason.message), "동시 선택 거절 이유: " + lose.reason.code);
  const loser = r1.status === "rejected" ? a : b;
  await loser.call("cmd", { ver: g.ver, cmd: { t: "pick", slot: 4 } });
  await gw(a, (g) => g.phase === "play");
  await gw(b, (g) => g.phase === "play");
}

// 방어 시나리오: 준호(자리 0) 차례, 준호 손에 추심(debt), 조안 손에 거래거부 joanNo 장
async function debtSetup(junhoNo = 0, joanNo = 1) {
  const doc = await readDoc();
  const g = doc.room.game;
  // 지난 라운드에 쓴 카드(버린 더미 · 은행)도 다시 모아 매 라운드 같은 판으로
  const all = [].concat(g.deck, g.hands[0], g.hands[1], g.discard, g.bank[0], g.bank[1]);
  g.discard = []; g.bank = [[], []];
  const take = (pred, n) => { const out = []; for (let i = 0; i < all.length && out.length < n; i++) if (pred(card(all[i]))) out.push(all.splice(i--, 1)[0]); return out; };
  g.hands = [[], []];
  g.hands[0] = take((c) => c.act === "debt", 1).concat(take((c) => c.act === "no", junhoNo));
  g.hands[1] = take((c) => c.act === "no", joanNo).concat(take((c) => c.kind === "cash" && c.value === 1, 2));
  g.bank[1] = take((c) => c.kind === "cash" && c.value === 5, 1);
  g.deck = all.filter((id) => !g.hands[0].includes(id) && !g.hands[1].includes(id) && !g.bank[0].includes(id) && !g.bank[1].includes(id) && !g.field.flat().some((x) => x.cards.includes(id)));
  g.turn = { seat: 0, plays: 0, n: (g.turn && g.turn.n) || 1 };
  g.pending = null;
  g.ver += 1;
  assert.ok(Core.census(g).ok, "시나리오 카드 수");
  await writeDoc(doc);
  return g.ver;
}

async function attack(j, o) {
  const ver = await debtSetupDone(j, o);
  const debt = G(j).hand.find((id) => card(id).act === "debt");
  const t0 = Date.now();
  try { await j.call("cmd", { ver, cmd: { t: "play", card: debt, as: "action" } }); } catch (e) {
    const d = await readDoc();
    console.log("  공격 실패", e.code, "보낸 ver", ver, "서버 ver", d.room.game.ver, "화면 ver", G(j).ver, "pending", JSON.stringify(d.room.game.pending));
    throw e;
  }
  const got = await gw(o, (g) => g.pending && g.pending.kind === "defense");
  return { t0, t1: got.t, w: got.v.room.game.pending.window, win: got.v.room.game.pending.win };
}
let setupArgs = [0, 1];
async function debtSetupDone(j, o) {
  const ver = await debtSetup(...setupArgs);
  await gw(j, (g) => g.ver === ver && g.hand.some((id) => card(id).act === "debt"));
  await gw(o, (g) => g.ver === ver);
  return ver;
}
const ack = (c, win) => c.call("cmd", { cmd: { t: "ack", win } });
const respond = (c, win, answer) => {
  const no = G(c).hand.find((id) => card(id).act === "no");
  return c.call("cmd", { cmd: answer === "no" ? { t: "respond", answer: "no", card: no, win } : { t: "respond", answer: "accept", win } });
};
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };

(async () => {
  console.log("MÉMOIRE CAPITAL — Firebase 에뮬레이터 통합 시험");
  // 에뮬레이터는 firebase.json 의 규칙을 기본 이름공간에만 넣으므로, Functions 가 쓰는 이름공간에도 같은 규칙을 넣음
  const rules = require("fs").readFileSync(path.join(__dirname, "../../database.rules.json"), "utf8");
  const put = await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${PROJECT}`, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: rules });
  assert.ok(put.ok, "규칙 넣기 실패 " + put.status);
  await reset();
  await adb.ref("capital/presence").remove();
  const j = client(J), o = client(O);
  await j.start(); await o.start();

  await ok("규칙: 서버 전용 · 상대 손패 · 상위 경로 읽기 차단, 게임 상태 직접 쓰기 차단, 허용 안 된 계정 거절", async () => {
    await startGame(j, o);
    const cdb = sdk.db.getDatabase(sdk.app.getApp(`c1`));
    const deny = async (p, label) => { await assert.rejects(p, /permission|PERMISSION/i, label); };
    const R = (p) => sdk.db.get(sdk.db.ref(cdb, p));
    const uidO = o.status().uid;
    await deny(R("capital/game/server"), "server 읽기");
    await deny(R("capital/game"), "game 상위 읽기");
    await deny(R("capital"), "capital 상위 읽기");
    await deny(R("capital/game/priv"), "priv 전체 읽기");
    await deny(R(`capital/game/priv/${uidO}`), "상대 손패 읽기");
    assert.ok((await R("capital/game/pub")).exists(), "공개 상태는 읽혀야 함");
    await deny(sdk.db.set(sdk.db.ref(cdb, "capital/game/pub"), "{}"), "pub 쓰기");
    await deny(sdk.db.set(sdk.db.ref(cdb, "capital/game/server"), "{}"), "server 쓰기");
    await deny(sdk.db.set(sdk.db.ref(cdb, `capital/game/priv/${j.status().uid}`), "{}"), "내 priv 쓰기");
    await deny(sdk.db.set(sdk.db.ref(cdb, `capital/presence/${uidO}/zz`), { online: true, at: 1 }), "남의 접속 상태 쓰기");
    await deny(sdk.db.set(sdk.db.ref(cdb, "capital/members/x"), { email: "a" }), "참여자 쓰기");
    const pubTxt = (await R("capital/game/pub")).val();
    assert.ok(!/"deck"|"rng"|"hands"|"resp"|"cids"/.test(pubTxt), "공개 상태에 숨긴 값");
    const x = client(X);
    await assert.rejects(x.start(), /준호|permission/i, "허용 안 된 계정");
    x.close();
  });

  await ok("방어 창: ACK 지연 100 · 300 · 500 · 1000 · 2000ms + 없음 → 시작 = 서버 수신(최대 2초) · 길이 항상 5초 · 유예 300ms", async () => {
    results.ack = [];
    for (const lat of [100, 300, 500, 1000, 2000, null]) {
      setupArgs = [0, 0];
      const a = await attack(j, o);
      dbg("공격", lat, JSON.stringify(a.w));
      if (lat != null) { await sleep(lat); await ack(o, a.win); }
      const w = (await gw(j, (g) => g.pending && g.pending.window && g.pending.window.state === "defending", 6000)).v.room.game.pending.window;
      const delay = w.startAt - w.openedAt;
      dbg("창", JSON.stringify(w), "now", j.serverNow());
      results.ack.push({ lat, start: delay });
      assert.strictEqual(w.endAt - w.startAt, D, "방어 시간 5초");
      assert.strictEqual(w.closeAt - w.endAt, GR, "유예 300ms");
      assert.ok(delay <= ACKMAX, "ACK 대기 2초 넘음");
      if (lat == null) assert.strictEqual(w.startAt, w.ackBy, "ACK 없으면 2초에 강제 시작");
      // 응답 없음 → 만료 = 수락 → 지불 요청 (자동 판정 · 클라이언트 tick 포함)
      await gw(o, (g) => g.pending && g.pending.kind === "pay", 10000, "만료 후 지불");
      dbg("지불 차례");
      const g = G(o);
      const pick = g.pending.assets.bank.slice();
      await o.call("cmd", { ver: g.ver, cmd: { t: "pay", cards: pick } });
      await gw(j, (g) => !g.pending);
    }
  });

  await ok("마감 직전 입력: 마감 −200ms · 유예 안(+100ms) 응답 반영 / 유예 뒤 응답 거절 · 클라이언트 시각은 무시", async () => {
    setupArgs = [0, 1];
    let a = await attack(j, o);
    await ack(o, a.win);
    let w = (await gw(o, (g) => g.pending.window.state === "defending")).v.room.game.pending.window;
    await sleep(Math.max(0, w.endAt - 200 - o.serverNow()));
    await respond(o, a.win, "no");
    await gw(j, (g) => g.log.some((e) => e.type === "defenseResult" && e.answer === "no" && e.t >= w.closeAt), 9000, "마감 직전 거부 반영");
    // 재방어 창(준호) 만료 → 거부 확정 → 판 정리
    await gw(j, (g) => !g.pending || g.pending.kind !== "defense", 12000, "재방어 만료");
    // 유예 안 (+100ms)
    a = await attack(j, o);
    await ack(o, a.win);
    w = (await gw(o, (g) => g.pending.window.state === "defending")).v.room.game.pending.window;
    await sleep(Math.max(0, w.endAt + 100 - o.serverNow()));
    await respond(o, a.win, "no");
    await gw(j, (g) => g.log.some((e) => e.type === "defenseResult" && e.answer === "no" && e.t >= w.closeAt), 9000, "유예 안 거부 반영");
    await gw(j, (g) => !g.pending || g.pending.kind !== "defense", 12000);
    // 유예 뒤 (+GR+150ms) — 클라이언트가 예전 시각(at)을 붙여 보내도 서버 수신 시각으로 판정
    a = await attack(j, o);
    await ack(o, a.win);
    w = (await gw(o, (g) => g.pending.window.state === "defending")).v.room.game.pending.window;
    await sleep(Math.max(0, w.closeAt + 150 - o.serverNow()));
    const no = G(o).hand.find((id) => card(id).act === "no");
    await assert.rejects(o.call("cmd", { at: w.endAt - 1000, clickAt: w.endAt - 1000, cmd: { t: "respond", answer: "no", card: no, win: a.win } }));
    await gw(o, (g) => g.pending && g.pending.kind === "pay", 9000, "유예 뒤 = 수락");
    await o.call("cmd", { ver: G(o).ver, cmd: { t: "pay", cards: G(o).pending.assets.bank.slice() } });
    await gw(j, (g) => !g.pending);
  });

  await ok("중복: 같은 공격 10번 동시 · 같은 응답 두 번 · ACK 두 번 → 한 번만, 응답은 마감 전 상대에게 비공개 · 재방어 같은 규칙", async () => {
    setupArgs = [1, 1];
    const ver = await debtSetupDone(j, o);
    const debt = G(j).hand.find((id) => card(id).act === "debt");
    const req = { cid: "dup-attack-1", ver, cmd: { t: "play", card: debt, as: "action" } };
    const rs = await Promise.allSettled(Array.from({ length: 10 }, () => j.call("cmd", req)));
    assert.ok(rs.every((r) => r.status === "fulfilled"), "같은 cid 재전송은 실패가 아니라 dup 이어야 함");
    assert.strictEqual(rs.filter((r) => !r.value.dup).length, 1, "공격이 한 번보다 많이 적용");
    const g0 = (await gw(o, (g) => g.pending && g.pending.kind === "defense")).v.room.game;
    const doc = await readDoc();
    assert.strictEqual(doc.room.game.log.filter((e) => e.type === "attack" && e.t >= g0.pending.window.openedAt).length, 1);
    await Promise.all([ack(o, g0.pending.win), ack(o, g0.pending.win)]);
    const no = G(o).hand.find((id) => card(id).act === "no");
    const rr = { cid: "dup-resp-1", cmd: { t: "respond", answer: "no", card: no, win: g0.pending.win } };
    const [x1, x2] = await Promise.all([o.call("cmd", rr), o.call("cmd", rr)]);
    assert.ok([x1, x2].filter((r) => !r.dup).length === 1);
    await assert.rejects(o.call("cmd", { cmd: { t: "respond", answer: "accept", win: g0.pending.win } }), /already|이미/);
    await sleep(200);
    const gj = G(j);
    assert.ok(gj.pending && gj.pending.window && gj.pending.window.answer == null, "마감 전 공격자 화면에 응답이 보임");
    assert.ok(!gj.log.some((e) => e.type === "defenseResult" && e.t >= g0.pending.window.openedAt), "마감 전 결과 이벤트");
    const rawPub = (await adb.ref("capital/game/pub").get()).val();
    assert.ok(!/"resp"|"answerCard"/.test(rawPub), "공개 상태에 응답");
    // 재방어: 준호에게 같은 창 → ACK → 거부
    const g1 = (await gw(j, (g) => g.pending && g.pending.kind === "defense" && g.pending.window.by === 0, 9000, "재방어 창")).v.room.game;
    await ack(j, g1.pending.win);
    const w1 = (await gw(j, (g) => g.pending.window.state === "defending")).v.room.game.pending.window;
    assert.strictEqual(w1.endAt - w1.startAt, D, "재방어도 5초");
    await respond(j, g1.pending.win, "no");
    await gw(o, (g) => g.pending && g.pending.kind === "pay", 16000, "재방어 거부 → 지불");
    await o.call("cmd", { ver: G(o).ver, cmd: { t: "pay", cards: G(o).pending.assets.bank.slice() } });
    await gw(j, (g) => !g.pending);
  });

  await ok("둘 다 아무 요청 안 해도 서버 타이머(Cloud Tasks)로 마감 처리", async () => {
    const jq = client(J, { autoTick: false, sid: j.sid }), oq = client(O, { autoTick: false, sid: o.sid });
    await jq.start(); await oq.start();
    setupArgs = [0, 1];
    const a = await attack(jq, oq);
    // ACK 도 응답도 tick 도 보내지 않음 → 2초 강제 시작 → 5초 → 유예 → 판정
    const t = Date.now();
    await gw(oq, (g) => g.pending && g.pending.kind === "pay", 15000, "서버 타이머 만료");
    const lateMs = Date.now() - (a.w.ackBy + D + GR);
    results.taskLate = lateMs;
    assert.ok(lateMs < 3000, "서버 타이머가 너무 늦음 " + lateMs);
    await oq.call("cmd", { ver: G(oq).ver, cmd: { t: "pay", cards: G(oq).pending.assets.bank.slice() } });
    await gw(jq, (g) => !g.pending);
    jq.close(); oq.close();
    void t;
  });

  await ok("연결 끊김 · 재접속: 끊긴 동안에도 서버 시계로 마감 · 다시 이어지면 최신 상태 · 지난 연출 몰아 틀지 않음", async () => {
    setupArgs = [0, 1];
    const a = await attack(j, o);
    await ack(o, a.win);
    o.offline();
    await sleep(300);
    assert.strictEqual(o.status().connected, false);
    const doneAt = a.w.ackBy + D + GR;
    await gw(j, (g) => g.pending && g.pending.kind === "pay", 12000, "끊긴 동안 마감");
    const nEv = o.events.length;
    o.online();
    await gw(o, (g) => g.pending && g.pending.kind === "pay", 8000, "재접속 후 최신");
    await sleep(400);
    const got = o.events.slice(nEv).map((x) => x.e.seq);
    assert.deepStrictEqual(got, got.slice().sort((x, y) => x - y), "이벤트 순서");
    assert.strictEqual(new Set(got).size, got.length, "이벤트 중복");
    void doneAt;
    await o.call("cmd", { ver: G(o).ver, cmd: { t: "pay", cards: G(o).pending.assets.bank.slice() } });
    await gw(j, (g) => !g.pending);
    // 새로고침(새 어댑터): 지난 이벤트는 받지 않고 같은 화면
    const o2 = client(O, { sid: o.sid });
    await o2.start();
    await sleep(500);
    assert.strictEqual(o2.events.length, 0, "새로고침 때 지난 연출을 다시 받음");
    assert.deepStrictEqual(G(o2).hand, G(o).hand);
    o2.close();
  });

  await ok("오프라인 명령 뒤늦게 실행 안 함: 10초 넘은 명령 거절(stale)", async () => {
    await assert.rejects(o.call("cmd", { at: o.serverNow() - 11000, cmd: { t: "end", discard: [] } }), (e) => e.code === "stale" || /stale/.test(e.code));
  });

  await ok("지연 시간: 상대 화면 반영(명령 보낸 순간 → 상대 구독 도착) · 양쪽 이벤트 도착 차이", async () => {
    const lat = [], skew = [];
    for (let n = 0; n < 40; n++) {
      const gJ = G(j);
      const me = gJ.turn.seat === 0 ? j : o, other = me === j ? o : j;
      const g = G(me);
      const before = G(other).ver;
      const c = g.hand.find((id) => ["cash", "prop"].includes(card(id).kind) || (card(id).kind === "action" && card(id).act !== "no"));
      const t0 = Date.now();
      const evBefore = [j.events.length, o.events.length];
      if (g.turn.left > 0 && c != null) await me.call("cmd", { ver: g.ver, cmd: card(c).kind === "prop" ? { t: "play", card: c, as: "prop" } : { t: "play", card: c, as: "bank" } });
      else await me.call("cmd", { ver: g.ver, cmd: { t: "end", discard: g.hand.length > 7 ? g.hand.slice(0, g.hand.length - 7) : [] } });
      const got = await gw(other, (g) => g.ver > before);
      lat.push(got.t - t0);
      await sleep(80);
      const a = j.events.slice(evBefore[0]).map((x) => x), b = o.events.slice(evBefore[1]);
      a.forEach((x) => { const y = b.find((z) => z.e.seq === x.e.seq); if (y) skew.push(Math.abs(x.t - y.t)); });
      if (G(j).phase === "over") break;
    }
    results.lat = { n: lat.length, p50: pct(lat, 50), p95: pct(lat, 95), max: Math.max(...lat) };
    results.skew = { n: skew.length, p50: pct(skew, 50), p95: pct(skew, 95), max: Math.max(...skew) };
    // 이벤트: 양쪽 같은 순서 · 같은 id · playAt 있음
    const sj = j.events.map((x) => x.e.eventId), so = o.events.map((x) => x.e.eventId);
    const common = sj.filter((id) => so.includes(id));
    assert.deepStrictEqual(common, so.filter((id) => sj.includes(id)), "두 기기의 이벤트 순서가 다름");
    assert.strictEqual(new Set(sj).size, sj.length, "이벤트 중복(준호)");
    j.events.forEach((x) => { const e = x.e; assert.ok(e.eventId && e.seq && e.serverTime && e.type && "playAt" in e && "duration" in e, "이벤트 필드"); });
  });

  await ok("같은 계정 두 기기: 새 기기가 이기고 예전 기기는 명령 거절 + 알림", async () => {
    const j2 = client(J);
    await j2.start();
    await sleep(400);
    assert.strictEqual(j.status().takenOver, true, "예전 기기에 알림이 없음");
    await assert.rejects(j.call("cmd", { cmd: { t: "end", discard: [] } }), /other_session|다른 기기/);
    // 예전 기기가 다시 들어오면(hello) 다시 이 기기로
    j2.close();
    await j.call("hello");
    await sleep(300);
    assert.strictEqual(j.status().takenOver, false);
  });

  await ok("기권 → 끝 · 양쪽 화면 최종 상태 같음 · 끝난 뒤 리스너 정리", async () => {
    const g = G(j);
    await j.call("cmd", { ver: g.ver, cmd: { t: "resign" } });
    await gw(o, (g) => g.phase === "over");
    await gw(j, (g) => g.phase === "over");
    const pubOf = (g) => { const x = JSON.parse(JSON.stringify(g)); ["hand", "mine", "now", "seat", "pv", "answer", "me"].forEach((k) => delete x[k]);
      // 사람마다 다른 것(내 기준 표시 · 내 몫 이벤트)은 빼고 비교
      if (x.first) { delete x.first.mine; delete x.first.other; }
      x.log = (x.log || []).map((e) => { const y = Object.assign({}, e); delete y.mine; return y; }); if (x.pending && x.pending.window) delete x.pending.window.answer; return x; };
    const A1 = pubOf(G(j)), B1 = pubOf(G(o));
    const diff = Object.keys(Object.assign({}, A1, B1)).filter((k) => JSON.stringify(A1[k]) !== JSON.stringify(B1[k]));
    assert.deepStrictEqual(diff, [], "두 화면 최종 상태 다름: " + diff.join(","));
    const nView = j.views.length;
    j.close(); o.close();
    assert.strictEqual(j.listenerCount(), 0);
    assert.strictEqual(o.listenerCount(), 0);
    await adb.ref("capital/game/at").set(Date.now());
    await sleep(300);
    assert.strictEqual(j.views.length, nView, "닫은 뒤에도 화면 갱신");
    const pres = (await adb.ref("capital/presence").get()).val() || {};
    const left = Object.values(pres).reduce((n, u) => n + Object.keys(u || {}).length, 0);
    assert.strictEqual(left, 0, "닫은 뒤 접속 표시가 남음");
  });

  console.log(`통과 ${pass}개`);
  console.log("측정(에뮬레이터 · 같은 기계 — 실제 네트워크 지연 없음):", JSON.stringify(results));
  process.exit(0);
})().catch((e) => { console.error("실패:", e && e.stack || e); console.log("측정:", JSON.stringify(results)); process.exit(1); });
