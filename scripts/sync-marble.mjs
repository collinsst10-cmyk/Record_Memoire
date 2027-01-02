// CREW MARBLE: 규칙 파일(assets/marble/js)을 판정 서버(functions/marble)로 복사. --check 는 같은지만 확인
import fs from "node:fs";
const F = ["board", "places", "economy", "maps", "chance", "chance-fx", "victory", "dice", "characters", "hot", "team", "games", "yongwon", "horror", "engine", "com", "bot", "order", "pack"], check = process.argv.includes("--check");
let bad = 0;
for (const f of F) {
  const src = fs.readFileSync(`assets/marble/js/${f}.js`, "utf8"), to = `functions/marble/${f}.js`;
  const out = "// 복사본 — 고치지 말 것. 원본: assets/marble/js/" + f + ".js · node scripts/sync-marble.mjs\n" + src;
  if (check) { if (!fs.existsSync(to) || fs.readFileSync(to, "utf8") !== out) { console.log("다름: " + to); bad = 1; } } else fs.writeFileSync(to, out);
}
process.exit(bad);
