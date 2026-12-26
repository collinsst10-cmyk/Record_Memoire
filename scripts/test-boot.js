// 접속 시험 — 서버 'boot' 가 list + settings 와 같은 내용인지, 권한, 그리고 목록 합치기(JJ.mergeById)
const fs = require("fs"), vm = require("vm"), assert = require("assert"), path = require("path");
const { server } = require("./test-tradition.js");
const S = server(), call = (action, payload, token = "login") => S.post({ action, token, payload });
const plain = (x) => JSON.parse(JSON.stringify(x));

assert(call("save", { memory: { title: "첫 기록", date: "2026-12-01", story: ["글"] } }).ok);
assert(call("saveSettings", { settings: { anniversaries: [{ id: "a1", name: "우리", date: "2023-04-08", primary: true }] } }).ok);
const { memories, ...rest } = plain(call("boot"));
assert.equal(memories.length, 1);
assert.deepEqual(memories, plain(call("list")).memories);
assert.deepEqual(rest, plain(call("settings")));
const outsider = `x.${Buffer.from(JSON.stringify({ email: "other@example.com" })).toString("base64url")}.x`;
assert.equal(call("boot", {}, "").code, "auth");
assert.equal(call("boot", {}, outsider).code, "forbidden");

const ctx = vm.createContext({ window: {}, document: {}, Intl });
ctx.window.JJ = ctx.JJ = {};
vm.runInContext(fs.readFileSync(path.join(__dirname, "../assets/js/utils.js"), "utf8"), ctx);
const merge = ctx.JJ.mergeById, base = [{ id: "a", v: 1 }, { id: "b", v: 1 }, { id: "c", v: 1 }];
const remote = [{ id: "a", v: 9 }, { id: "b", v: 1 }, { id: "c", v: 1 }, { id: "d", v: 1 }];
assert.equal(merge(base, plain(base), remote), remote);   // 고친 것이 없으면 그대로
assert.deepEqual(plain(merge(base, [{ id: "a", v: 1 }, { id: "b", v: 2 }, { id: "e", v: 1 }], remote)),
  [{ id: "a", v: 9 }, { id: "b", v: 2 }, { id: "d", v: 1 }, { id: "e", v: 1 }]);   // b 고침 · c 지움 · e 더함, 상대가 바꾼 a · d 는 남음
console.log("접속 시험 통과");
