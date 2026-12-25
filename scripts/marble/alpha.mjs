/**
 * CREW MARBLE 시험판(PRIVATE ALPHA) 꾸러미 만들기 — .github/workflows/marble-alpha.yml 이 씀 (사용자 승인 2026-12-26)
 *   node scripts/marble/alpha.mjs [나올 폴더]
 * 운영과 나뉜 것: 데이터베이스 인스턴스 · 함수 marbleAlpha(코드베이스 marble-alpha) · 호스팅 사이트. 운영 함수 · 규칙 · 사이트는 건드리지 않음
 */
import fs from "node:fs"; import path from "node:path"; import { execSync } from "node:child_process";
const out = process.argv[2] || "build/alpha", PROJECT = "memoire-f8872", DB = PROJECT + "-marble-alpha", SITE = "memoire-crew-marble-alpha", REGION = "asia-southeast1";
const url = `https://${DB}.${REGION}.firebasedatabase.app`, sha = (process.env.GITHUB_SHA || execSync("git rev-parse HEAD").toString()).slice(0, 7);
fs.rmSync(out, { recursive: true, force: true }); const w = (f, t) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), t); }, cp = (from, to) => fs.cpSync(from, path.join(out, to), { recursive: true });

// 화면: 게임 폴더와 빌려 쓰는 파일만
cp("assets/marble", "public/assets/marble"); cp("assets/js/game-config.js", "public/assets/js/game-config.js"); cp("assets/css/fonts.css", "public/assets/css/fonts.css"); cp("assets/img/brand/favicon.svg", "public/assets/img/brand/favicon.svg"); cp("assets/audio/capital/sfx", "public/assets/audio/capital/sfx");
["studio.html", "js/studio.js", "css/studio.css", "data"].forEach((f) => fs.rmSync(path.join(out, "public/assets/marble", f), { recursive: true, force: true }));
fs.appendFileSync(path.join(out, "public/assets/marble/js/config.js"), `
// 시험판 설정(alpha.mjs 가 붙임)
Object.assign(CM.config, { online: true, google: false, fn: "marbleAlpha", env: "PRIVATE ALPHA", build: "${sha}", firebase: Object.assign({}, CM.config.firebase, { databaseURL: "${url}" }) });
`);
w("public/index.html", `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>CREW MARBLE</title><script>location.replace("assets/marble/index.html" + location.search)</script>`);

// 판정 함수
["package.json", "package-lock.json", "marble"].forEach((f) => cp("functions/" + f, "functions/" + f));
w("functions/index.js", `const { setGlobalOptions } = require("firebase-functions/v2");
const { initializeApp } = require("firebase-admin/app");
initializeApp(); setGlobalOptions({ region: "${REGION}", maxInstances: 2, memory: "256MiB" });
exports.marbleAlpha = require("./marble/index.js").build({ url: "${url}", rooms: 1, voice: "all" });
`);

// 규칙은 marble 부분만
const rules = JSON.parse(fs.readFileSync("database.rules.json", "utf8")).rules;
w("rules.json", JSON.stringify({ rules: { ".read": false, ".write": false, marble: rules.marble } }, null, 1));
const nc = [{ key: "Cache-Control", value: "no-cache" }];
w("firebase.json", JSON.stringify({
  database: [{ instance: DB, rules: "rules.json" }],
  functions: [{ source: "functions", codebase: "marble-alpha", ignore: ["node_modules", ".git", "*.log"] }],
  hosting: { site: SITE, public: "public", ignore: ["**/.*", "**/README.md"], headers: [{ source: "**", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }, { source: "**/*.@(html|js|css)", headers: nc }, { source: "/", headers: nc }, { source: "**/*.@(webp|png|mp3|ogg|m4a)", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] }] },
}, null, 1));
w("env.sh", `PROJECT=${PROJECT}\nDB=${DB}\nSITE=${SITE}\nREGION=${REGION}\n`);
console.log(`시험판 ${sha} → ${out} · https://${SITE}.web.app`);
