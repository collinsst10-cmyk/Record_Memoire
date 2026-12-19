// MÉMOIRE CAPITAL 유료 판정(functions/judge.js) 시험 — npm 설치 없이 돎: node functions/test/judge.test.js
const assert = require("assert");
const { judge, keyOf } = require("../judge.js");

const A = { email: "a@test.local", name: "준호" }, B = { email: "b.b@test.local", name: "조안" };
let node = null, now = 1800000000000, n = 0;
const run = (who, p) => {
  now += 50;
  const r = judge(node, who, Object.assign({ at: now }, p), now, 12345 + n++);
  if (r.node) node = r.node;
  return r;
};
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
let pass = 0;
const ok = (name, fn) => { fn(); pass++; console.log("  ✓ " + name); };

ok("넘겨받기 전에는 판정하지 않음(not_migrated)", () => {
  assert.strictEqual(code(() => run(A, { op: "state" })), "not_migrated");
});
node = { server: JSON.stringify({ room: null, past: [], stats: { [A.email]: { w: 2, l: 1 } } }), allowed: JSON.stringify([A.email, B.email]) };
ok("허용되지 않은 계정은 거절", () => {
  assert.strictEqual(code(() => run({ email: "x@test.local" }, { op: "state" })), "forbidden");
});
ok("hello: 기기 번호를 적고 내 priv 에 알려 줌 · 승패 기록은 그대로", () => {
  const r = run(A, { op: "hello", sid: "sa" });
  assert.ok(r.node && r.view);
  assert.strictEqual(JSON.parse(node.priv[keyOf(A.email)]).sid, "sa");
  assert.deepStrictEqual(JSON.parse(node.pub).stats[A.email], { w: 2, l: 1 });
  run(B, { op: "hello", sid: "sb" });
  assert.ok(node.priv["b,b@test,local"]);
});
ok("초대 → 알림 표시 · 수락 → 알림 표시 + 경기 시작", () => {
  const r1 = run(A, { op: "invite", sid: "sa", cid: "c1" });
  assert.strictEqual(r1.notify, true);
  assert.strictEqual(JSON.parse(node.pub).room.status, "invited");
  const r2 = run(B, { op: "accept", sid: "sb", cid: "c2" });
  assert.strictEqual(r2.notify, true);
  const pub = JSON.parse(node.pub);
  assert.strictEqual(pub.room.status, "active");
  assert.ok(pub.room.game && !("deck" in pub.room.game && Array.isArray(pub.room.game.deck)), "공개 상태에 덱 순서 없음");
});
ok("손패는 본인 priv 에만 · 공개/상대 priv 에는 없음 · 연출 이벤트가 쌓임", () => {
  const doc = JSON.parse(node.server), g = doc.room.game;
  const a = JSON.parse(node.priv[keyOf(A.email)]), b = JSON.parse(node.priv[keyOf(B.email)]);
  assert.ok(Array.isArray(a.hand) && Array.isArray(b.hand));
  assert.ok(!/"hands"|"rng"|"deck":\[/.test(node.pub), "공개 상태에 손패 · 난수 · 덱 순서 없음");
  const ev = node.events[g.id];
  assert.ok(ev && Object.keys(ev).length === g.log.length);
});
ok("같은 명령 두 번(cid) → dup · 저장은 한 번", () => {
  const before = node.server;
  const r = run(B, { op: "accept", sid: "sb", cid: "c2" });
  assert.ok(r.dup || r.node === null);
  assert.strictEqual(node.server, before);
});
ok("다른 기기(sid 다름)의 명령은 거절", () => {
  assert.strictEqual(code(() => run(A, { op: "state", sid: "old" })), "other_session");
});
ok("바뀐 게 없으면 쓰지 않음(node null) · 화면은 돌려줌", () => {
  const r = run(A, { op: "state", sid: "sa" });
  assert.strictEqual(r.node, null);
  assert.ok(r.view && r.view.room);
});
console.log(`통과 ${pass}개 (functions/judge)`);
