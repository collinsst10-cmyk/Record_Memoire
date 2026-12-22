// AI 추천 도안 시험: 수세미 · 옷 도안을 모든 치수 · 게이지로 계산해 코 수가 맞는지 (안에서 어긋나면 오류를 냄)
require("../assets/js/knit-ai-scrub.js"); require("../assets/js/knit-ai-wear.js"); require("../assets/js/knit-ai-old.js");
const JJ = globalThis.JJ, bad = [];
let n = 0;
for (const x of JJ.knitAiWear.list()) for (const [k] of x.sizes) for (const f of [1, 0.85, 1.2]) for (const q of [1, 0.9, 1.12]) {
  const g = [Math.round(x.gauge[0] * f * 2) / 2, Math.round(x.gauge[1] * f * q * 2) / 2];
  try { JJ.knitAiWear.build(x, k, g); n++; } catch (e) { bad.push(`${x.n} ${k} ${g}: ${e.message}`); }
}
// 모든 도안: 번호가 겹치지 않고, 설명 · 칸 그림이 온전한지
const books = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../assets/data/knit/ai-charts.json"), "utf8"));
const all = [...JJ.knitAiScrub.list(), ...JJ.knitAiWear.list(), ...JJ.knitAiOld.list(), ...JJ.knitAiOld.tex()], ids = new Set();
for (const x of [...all, ...books.map((b) => ({ id: b.i, n: b.n }))]) { if (ids.has(x.id) || !/^[a-z0-9-]{1,40}$/.test(x.id) || x.id.includes("--")) bad.push(`번호가 겹치거나 주소에 쓸 수 없음: ${x.id}`); ids.add(x.id); }
for (const x of all) {
  if (!x.make && !(x.steps.length && x.steps.every((s) => s.h && s.xs.length))) bad.push(`${x.n}: 뜨는 방법이 비어 있음`);
  if (x.chart && !x.chart.g.every((r) => r.length === x.chart.g[0].length && r.every((v) => v >= 0 && v <= x.chart.pal.length))) bad.push(`${x.n}: 칸 그림이 어긋남`);
}
for (const b of books) {
  let c = 0, top = 0;
  b.d.replace(/([A-Z])(\d*)/g, (_, k, m) => { c += m ? Number(m) : 1; top = Math.max(top, k.charCodeAt(0) - 65); return ""; });
  if (c % b.w || top > (b.b > 2 ? 1 : b.p.length)) bad.push(`${b.n}: 칸 수가 어긋남`);
}
console.log(ids.size, "가지 도안 자료");
console.log(JJ.knitAiWear.list().length, "옷 도안", n, "가지 계산");
if (bad.length) { console.log(bad.length + "건 실패\n" + bad.slice(0, 40).join("\n")); process.exit(1); }
