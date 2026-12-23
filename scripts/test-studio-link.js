// C. STUDIO 일정 연동 시험 — Code.gs 를 가짜 Apps Script 환경에서 그대로 돌림
const fs = require("fs"), vm = require("vm"), crypto = require("crypto"), assert = require("assert");
const props = {};
let file = JSON.stringify({ memories: [{ id: "m1" }], settings: { events: [
  { id: "e1", title: "저녁 데이트", date: "2026-12-24", end: "2026-12-24", time: "19:00", endTime: "", who: "both", place: "성수동", memo: "예약", createdBy: "me@example.com" },
] } });
let writes = 0;
let who = "me@example.com";
const ctx = vm.createContext({
  console,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: {
    getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 },
    computeDigest: (_, t) => crypto.createHash("sha256").update(t).digest(), base64EncodeWebSafe: (b) => Buffer.from(b).toString("base64url"),
  },
});
vm.runInContext(fs.readFileSync("apps-script/Code.gs", "utf8"), ctx);
ctx.getDataFile_ = () => ({ getBlob: () => ({ getDataAsString: () => file }), setContent: (t) => { file = t; writes++; } });
ctx.json_ = (o) => JSON.parse(JSON.stringify(o));
ctx.verifyToken_ = (t) => { if (t !== "login") throw Object.assign(new Error("로그인"), { code: "auth" }); return { email: who, name: "준호" }; };
const post = (body) => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
const link = (payload) => post({ action: "studioLink", token: "login", payload });
const sync = (key, payload) => post({ action: "studioSync", key, payload });
const saved = () => JSON.parse(file).settings.events;

// 연결 전 · 키 만들기
assert.equal(link({ op: "status" }).link.on, false);
assert.equal(sync("ms_" + "0".repeat(64), {}).code, "studio_key");
assert.equal(post({ action: "studioLink", payload: { op: "create" } }).code, "auth");
const made = link({ op: "create", who: "p1" }).link;
assert.match(made.key, /^ms_[a-f0-9]{64}$/);
assert(!JSON.stringify(props).includes(made.key), "키 원문은 저장하지 않음");
assert.equal(link({ op: "status" }).link.key, undefined);

// 읽기만: Memoire 일정이 가고, 이메일은 안 나가고, 파일은 안 씀
let r = sync(made.key, {});
assert.deepEqual(r.events.map((e) => e.id), ["e1"]);
assert(!JSON.stringify(r).includes("@"));
assert.equal(writes, 0);

// 고른 일정 보내기 · 다시 보내도 겹치지 않음 · 메모는 버림 · 이상한 값은 뺌
const ev = { id: "abc", title: "학년 협의회", date: "2026-12-28", time: "14:30", place: "회의실", memo: "학생 상담" };
r = sync(made.key, { events: [ev, ev, { id: "x y", title: "나쁜 id", date: "2026-12-28" }, { id: "z", title: "날짜 없음" }, null] });
assert.deepEqual(r.shared, ["abc"]);
assert.deepEqual(r.events.map((e) => e.id), ["e1"], "보낸 일정이 되돌아오지 않음");
const cs = saved().find((e) => e.id === "cs-abc");
assert.equal(cs.who, "p1"); assert.equal(cs.memo, ""); assert.equal(cs.createdByName, "C. STUDIO");
assert.equal(writes, 1);
sync(made.key, { events: [ev] });
assert.equal(writes, 1, "그대로면 파일을 쓰지 않음");
sync(made.key, { events: [{ ...ev, title: "협의회 연기" }] });
assert.equal(saved().filter((e) => e.id === "cs-abc")[0].title, "협의회 연기");

// Memoire 쪽에서는 C. STUDIO 일정을 고치거나 지울 수 없고, 자기 일정은 그대로 됨
post({ action: "eventSave", token: "login", payload: { event: { ...cs, title: "바꿈" } } });
post({ action: "eventDelete", token: "login", payload: { id: "cs-abc" } });
assert.equal(saved().find((e) => e.id === "cs-abc").title, "협의회 연기");
post({ action: "eventSave", token: "login", payload: { event: { id: "e2", title: "영화", date: "2026-12-30" } } });
post({ action: "eventDelete", token: "login", payload: { id: "e1" } });
assert.deepEqual(sync(made.key, {}).events.map((e) => e.id), ["e2"]);

// 이 키로 다른 요청은 못 함 · 너무 많으면 거절
assert.equal(post({ action: "list", key: made.key }).code, "auth");
assert.equal(sync(made.key, { events: Array(201).fill(ev) }).code, "bad_request");

// 고르기를 모두 끄면 Memoire 에서 사라짐
sync(made.key, { events: [] });
assert.deepEqual(saved().map((e) => e.id), ["e2"]);

// 다른 사람은 못 바꿈 · 다시 만들면 예전 키 끝 · 끊으면 보낸 일정도 사라짐
who = "joan@example.com";
assert.equal(link({ op: "remove" }).code, "forbidden");
assert.equal(link({ op: "status" }).link.mine, false);
who = "me@example.com";
const again = link({ op: "create", who: "p1" }).link;
assert.equal(sync(made.key, {}).code, "studio_key");
sync(again.key, { events: [ev] });
link({ op: "remove" });
assert.deepEqual(saved().map((e) => e.id), ["e2"]);
assert.equal(sync(again.key, { events: [ev] }).code, "studio_key");
assert.equal(JSON.parse(file).memories.length, 1);
console.log("C. STUDIO 일정 연동 시험 통과");
