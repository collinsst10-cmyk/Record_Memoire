// MÉMOIRE CAPITAL 규칙 엔진(판정 원본 assets/js/capital-core.js)을 서버 두 곳에 복사
//   - apps-script/Code.gs 의 capital-core 구간 (Apps Script 판정 — 예전 방식 · 대체 경로)
//   - functions/capital-core.js (Firebase Cloud Functions 판정 — Part 1.5)
//   node scripts/sync-capital.mjs          → 복사
//   node scripts/sync-capital.mjs --check  → 같은지만 확인 (scripts/check.sh)
import fs from 'node:fs';
const CORE = 'assets/js/capital-core.js', GS = 'apps-script/Code.gs', FN = 'functions/capital-core.js';
const HEAD = '// 자동 복사본 — 고치지 말고 assets/js/capital-core.js 를 고친 뒤 node scripts/sync-capital.mjs\n';
const core = fs.readFileSync(CORE, 'utf8').trimEnd();
const gs = fs.readFileSync(GS, 'utf8');
const re = /(\/\/ ==== capital-core:begin[^\n]*\n)([\s\S]*?)(\/\/ ==== capital-core:end ====)/;
const m = gs.match(re);
if (!m) { console.error('Code.gs 에 capital-core 구간이 없어요.'); process.exit(1); }
if (process.argv.includes('--check')) {
  let bad = 0;
  if (m[2].trimEnd() !== core) { console.error('Code.gs 의 capital-core 복사본이 원본과 달라요 → node scripts/sync-capital.mjs'); bad = 1; }
  if (!fs.existsSync(FN) || fs.readFileSync(FN, 'utf8') !== HEAD + core + '\n') { console.error('functions/capital-core.js 가 원본과 달라요 → node scripts/sync-capital.mjs'); bad = 1; }
  if (bad) process.exit(1);
  console.log('capital-core 복사본 같음 (Code.gs · functions)');
} else {
  fs.writeFileSync(GS, gs.replace(re, (_, a, __, c) => a + core + '\n' + c));
  fs.writeFileSync(FN, HEAD + core + '\n');
  console.log('capital-core 복사함 (Code.gs · functions)');
}
