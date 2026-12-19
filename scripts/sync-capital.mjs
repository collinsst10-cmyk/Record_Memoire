// MÉMOIRE CAPITAL 규칙 엔진(판정 원본 assets/js/capital-core.js)을 Apps Script 서버(apps-script/Code.gs)의 capital-core 구간에 복사
//   + 유료 판정 서버(functions/capital-core.js, 2026-12-20)에도 같은 파일을 복사
//   node scripts/sync-capital.mjs          → 복사
//   node scripts/sync-capital.mjs --check  → 같은지만 확인 (scripts/check.sh)
import fs from 'node:fs';
const CORE = 'assets/js/capital-core.js', GS = 'apps-script/Code.gs', FN = 'functions/capital-core.js';
const core = fs.readFileSync(CORE, 'utf8').trimEnd();
const gs = fs.readFileSync(GS, 'utf8');
const re = /(\/\/ ==== capital-core:begin[^\n]*\n)([\s\S]*?)(\/\/ ==== capital-core:end ====)/;
const m = gs.match(re);
if (!m) { console.error('Code.gs 에 capital-core 구간이 없어요.'); process.exit(1); }
if (process.argv.includes('--check')) {
  if (m[2].trimEnd() !== core) { console.error('Code.gs 의 capital-core 복사본이 원본과 달라요 → node scripts/sync-capital.mjs'); process.exit(1); }
  if (!fs.existsSync(FN) || fs.readFileSync(FN, 'utf8') !== fs.readFileSync(CORE, 'utf8')) { console.error('functions/capital-core.js 가 원본과 달라요 → node scripts/sync-capital.mjs'); process.exit(1); }
  console.log('capital-core 복사본 같음 (Code.gs · functions)');
} else {
  fs.writeFileSync(GS, gs.replace(re, (_, a, __, c) => a + core + '\n' + c));
  fs.copyFileSync(CORE, FN);
  console.log('capital-core 복사함 (Code.gs · functions)');
}
