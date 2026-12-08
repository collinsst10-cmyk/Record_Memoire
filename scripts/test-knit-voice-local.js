// 내 목소리 명령(knit-voice-local.js) 기술 검증 — 합성 한국어 음성(espeak-ng 필요)으로 정상 · 오작동 · 다른 목소리 · TV 소음을 셈
//   node scripts/test-knit-voice-local.js assets/js/knit-voice-local.js   (사이트 배포와 무관)
const fs = require("fs"), { execFileSync } = require("child_process"), vm = require("vm");
const TMP = require("os").tmpdir() + "/jj-voice.wav";
const src = fs.readFileSync(process.argv[2], "utf8");
const ctx = { window: {}, navigator: {}, URL, Blob: class {}, performance, console, Math, Float32Array, Float64Array, Uint16Array };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx);
const L = ctx.JJ.knitVoiceLocal, D = L.DSP();
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
function wav(file) { const b = fs.readFileSync(file); const rate = b.readUInt32LE(24); let off = 12; while (b.toString("ascii", off, off + 4) !== "data") off += 8 + b.readUInt32LE(off + 4); const n = b.readUInt32LE(off + 4) / 2, out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = b.readInt16LE(off + 8 + i * 2) / 32768; return { rate, x: out }; }
const cache = {};
function say(voice, speed, pitch, text, gain = 1) { const k = [voice, speed, pitch, text].join("|"); if (!cache[k]) { execFileSync("espeak-ng", ["-v", voice, "-s", String(speed), "-p", String(pitch), "-w", TMP, text]); cache[k] = wav(TMP); } const w = cache[k]; return { rate: w.rate, x: w.x.map((v) => v * gain) }; }
// 소리 하나를 흐름으로: 조용함 0.7초 + 말 + 조용함 0.6초, 배경 소음(noise, 0~1) · 다른 말(babble)
function run(w, noise = 0.003, babble = null, lead = 0.7) {
  const pad = Math.round(w.rate * lead), tail = Math.round(w.rate * 0.6), total = pad + w.x.length + tail, x = new Float32Array(total);
  for (let i = 0; i < total; i++) x[i] = noise * rnd();
  for (let i = 0; i < w.x.length; i++) x[pad + i] += w.x[i];
  if (babble) for (let i = 0; i < total; i++) x[i] += babble.x[i % babble.x.length] * babble.g;
  const segs = []; const s = D.stream(w.rate, (o) => { if (o.type === "segment") segs.push(o); });
  for (let i = 0; i < total; i += 2048) s.feed(x.subarray(i, Math.min(total, i + 2048)));
  return segs;
}
const CMDS = [["complete", "다 떴어", 1], ["undo", "단 취소", 1], ["locate", "작업 위치", 0], ["zoom_in", "크게", 0], ["zoom_out", "작게", 0], ["overview", "전체 보기", 0], ["work_view", "작업 확대", 0], ["precision", "정밀 보기", 0], ["stop", "듣기 그만", 0]];
const ME = "ko+f3", ENROLL = [[160, 50], [175, 56], [150, 46]];
const TESTS = [[140, 50, 1, 0.003], [190, 52, 0.6, 0.003], [165, 40, 1.4, 0.003], [170, 60, 1, 0.012], [155, 48, 0.8, 0.02]];
function build(set) {
  const prof = {};
  for (const [id, ph] of set) { const t = [], dur = []; for (const [sp, pi] of ENROLL) { const g = run(say(ME, sp, pi, ph)).find((o) => o.f); t.push(g.f); dur.push(g.dur); } prof[id] = L.calibrate({ phrase: ph, t, dur }); }
  return Object.entries(prof).map(([id, c]) => ({ id, t: c.t, thr: c.thr, risky: set.find((r) => r[0] === id)[2] === 1, dmin: Math.min(...c.dur), dmax: Math.max(...c.dur) }));
}
const prof = build(CMDS);
const res = { ok: 0, n: 0, miss: 0, wrong: 0, lat: [], perCmd: {} };
const hit = (w, b) => { const segs = run(w, b?.noise, b?.babble, b?.lead).filter((o) => o.f); return segs.map((o) => { const t = performance.now(); const m = D.match(o.f, o.dur, prof); res.lat.push(performance.now() - t); return m; }); };
for (const [id, ph] of CMDS) for (const [sp, pi, g, nz] of TESTS) {
  const ms = hit(say(ME, sp, pi, ph, g), { noise: nz }); res.n++;
  const got = ms.map((m) => m.id).filter(Boolean);
  const pc = (res.perCmd[id] ||= { ok: 0, n: 0 }); pc.n++;
  if (process.env.DBG && !(got.length === 1 && got[0] === id)) console.log("miss", id, sp, pi, g, nz, ms.map(m => [m.reason, m.best, (m.d1/m.thr).toFixed(2), (m.d1/m.d2).toFixed(2)]));
  if (got.length === 1 && got[0] === id) { res.ok++; pc.ok++; } else if (got.some((g) => g !== id)) res.wrong++; else res.miss++;
}
// 오작동: 비슷한 말 · 대화 · TV(다른 목소리) · 다른 사람이 명령어를 말함
const IMP = ["다 됐어", "다 했어", "다 떴네", "단추 줘", "완료 취소", "작업 위치 어디야", "크게 웃었어", "작게 잘라", "전체 다 봤어", "정말 보기 좋다", "듣기 좋네", "오늘 날씨가 좋네", "이거 몇 단이야", "밥 먹자", "조금만 더 하자", "그 모자 예쁘다", "뜨개질 재밌어", "실이 모자라"];
const fa = { me: 0, meN: 0, risky: 0, other: 0, otherN: 0, tv: 0, tvN: 0 };
for (const t of IMP) for (const [sp, pi] of [[160, 50], [180, 54]]) { const ms = hit(say(ME, sp, pi, t)); fa.meN++; const bad = ms.filter((m) => m.id); if (bad.length) { fa.me++; if (bad.some((m) => ["complete", "undo"].includes(m.id))) fa.risky++; console.log("오작동(본인 대화):", t, bad.map((m) => m.id)); } }
for (const [id, ph] of CMDS) for (const v of ["ko+m3", "ko+m1"]) { const ms = hit(say(v, 165, 45, ph)); fa.otherN++; if (ms.some((m) => m.id)) fa.other++; }
for (const t of IMP.slice(0, 10)) { const tv = say("ko+m1", 175, 40, t, 0.5); const ms = hit(tv, { noise: 0.01 }); fa.tvN++; if (ms.some((m) => m.id)) fa.tv++; }
// 명령 + TV 소리 겹침
let ov = 0, ovN = 0; const tvb = say("ko+m1", 175, 40, "오늘 저녁 뉴스입니다 날씨가 많이 춥겠습니다", 1);
for (const [id, ph] of CMDS) { const ms = hit(say(ME, 165, 50, ph), { babble: { x: tvb.x, g: 0.12 }, lead: 4 }); ovN++; if (ms.some((m) => m.id === id)) ov++; else if (process.env.DBG) console.log("ov", id, ms.map(m => [m.reason, m.best, (m.d1/m.thr).toFixed(2)])); }
const lat = res.lat.sort((a, b) => a - b);
console.log(JSON.stringify({ 정상명령: `${res.ok}/${res.n}`, 미인식: res.miss, 오인식: res.wrong, 명령별: Object.fromEntries(Object.entries(res.perCmd).map(([k, v]) => [k, `${v.ok}/${v.n}`])), 본인대화오작동: `${fa.me}/${fa.meN}`, 그중완료취소: fa.risky, 다른목소리명령수락: `${fa.other}/${fa.otherN}`, TV소리오작동: `${fa.tv}/${fa.tvN}`, TV겹침중명령: `${ov}/${ovN}`, 비교시간ms: { 평균: +(lat.reduce((a, b) => a + b, 0) / lat.length).toFixed(1), 최대: +lat[lat.length - 1].toFixed(1) } }, null, 1));
if (process.env.DBG) { const rows = []; for (const t of IMP) for (const [sp, pi] of [[160, 50], [180, 54]]) { const segs = run(say(ME, sp, pi, t)).filter((o) => o.f); for (const o of segs) { const m = D.match(o.f, o.dur, prof); rows.push([t, m.best, +(m.d1 / m.thr).toFixed(2), +(m.d1 / m.d2).toFixed(2)]); } } rows.sort((a, b) => a[2] - b[2]); console.log("impostors closest:", JSON.stringify(rows.slice(0, 8))); const o2 = []; for (const [id, ph] of CMDS) for (const v of ["ko+m3", "ko+m1"]) for (const o of run(say(v, 165, 45, ph)).filter((o) => o.f)) { const m = D.match(o.f, o.dur, prof); o2.push([v, id, m.best, +(m.d1 / m.thr).toFixed(2), +(m.d1 / m.d2).toFixed(2)]); } o2.sort((a, b) => a[3] - b[3]); console.log("other voice closest:", JSON.stringify(o2.slice(0, 6))); }
