// MÉMOIRE CAPITAL 규칙 엔진을 Apps Script 서버(Code.gs)에 복사
//   node scripts/sync-capital.mjs          → Code.gs 의 capital-core 구간을 assets/js/capital-core.js 로 바꿈
//   node scripts/sync-capital.mjs --check  → 두 곳이 같은지만 확인 (scripts/check.sh)
import fs from 'node:fs';
const CORE = 'assets/js/capital-core.js', GS = 'apps-script/Code.gs';
const core = fs.readFileSync(CORE, 'utf8').trimEnd();
const gs = fs.readFileSync(GS, 'utf8');
const re = /(\/\/ ==== capital-core:begin[^\n]*\n)([\s\S]*?)(\/\/ ==== capital-core:end ====)/;
const m = gs.match(re);
if (!m) { console.error('Code.gs 에 capital-core 구간이 없어요.'); process.exit(1); }
if (process.argv.includes('--check')) {
  if (m[2].trimEnd() !== core) { console.error('Code.gs 의 capital-core 복사본이 assets/js/capital-core.js 와 달라요 → node scripts/sync-capital.mjs'); process.exit(1); }
  console.log('capital-core 복사본 같음');
} else {
  fs.writeFileSync(GS, gs.replace(re, (_, a, __, c) => a + core + '\n' + c));
  console.log('Code.gs 에 capital-core 복사함');
}
