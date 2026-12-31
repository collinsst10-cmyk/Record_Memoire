/** 심야 승강기 함께 하기: 운영 규칙 꾸러미(scripts/marble/live-db.mjs)에 elevator 칸이 들어가고 다른 게임의 규칙은 섞이지 않는지. 실제로 막히는지는 scripts/elevator/net-check.cjs(에뮬레이터) */
const A = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const root = path.join(__dirname, "../.."), out = fs.mkdtempSync(path.join(os.tmpdir(), "ev-"));
execFileSync("node", ["scripts/marble/live-db.mjs", out, "x-marble"], { cwd: root });
const { rules } = JSON.parse(fs.readFileSync(path.join(out, "rules.json"), "utf8"));
A.deepEqual(Object.keys(rules).sort(), [".read", ".write", "elevator", "marble"]); A.equal(rules[".read"], false); A.equal(rules[".write"], false);
A.deepEqual(rules.marble, JSON.parse(fs.readFileSync(path.join(root, "database.rules.json"), "utf8")).rules.marble);
A.equal(rules.elevator[".read"], undefined); A.equal(rules.elevator.rooms[".read"], undefined);
console.log("심야 승강기 규칙 꾸러미 통과");
