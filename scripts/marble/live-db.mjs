/**
 * CREW MARBLE 운영 데이터베이스(다른 게임과 따로) 규칙 꾸러미 — deploy.yml 이 씀 (사용자 승인 2026-12-26 「배포 때 자동으로 켜기」)
 *   node scripts/marble/live-db.mjs 나올폴더 데이터베이스이름
 * database.rules.json 의 marble 과 elevator(심야 승강기 함께 하기) 부분만. 캐피탈 딜이 쓰는 기본 데이터베이스와 그 규칙은 건드리지 않음
 */
import fs from "node:fs"; import path from "node:path";
const [out, db] = process.argv.slice(2);
if (!out || !/-marble$/.test(db || "")) throw new Error("쓰는 법: live-db.mjs 나올폴더 프로젝트-marble");
const { marble, elevator } = JSON.parse(fs.readFileSync("database.rules.json", "utf8")).rules;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "rules.json"), JSON.stringify({ rules: { ".read": false, ".write": false, marble, elevator } }, null, 1));
fs.writeFileSync(path.join(out, "firebase.json"), JSON.stringify({ database: [{ instance: db, rules: "rules.json" }] }));
