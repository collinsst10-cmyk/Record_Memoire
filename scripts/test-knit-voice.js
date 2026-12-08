// 조안코안 음성 제어(knit-voice.js) 시험 — 명령어 찾기 · 겹침 검사 · 엔진 생명주기(가짜 인식기)
//   node scripts/test-knit-voice.js
const fs = require("fs"), vm = require("vm"), path = require("path");
let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log("✗", msg); } };
const recs = [];
class FakeRec {
  constructor() { recs.push(this); this.started = 0; this.aborted = 0; }
  start() { if (this.throwOnStart) throw new Error("x"); this.started++; queueMicrotask(() => this.onstart && this.onstart()); }
  abort() { this.aborted++; queueMicrotask(() => this.onend && this.onend()); }
  say(t, c = 0.9, fin = true) { const r = [{ transcript: t, confidence: c }]; r.isFinal = fin; const res = (this._res ||= []); res.push(r); this.onresult({ resultIndex: res.length - 1, results: res }); }
}
const store = {};
const win = { webkitSpeechRecognition: FakeRec, isSecureContext: true, navigator: {}, matchMedia: () => ({ matches: false }) };
win.window = win;
const ctx = vm.createContext({ window: win, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, navigator: {}, setTimeout, clearTimeout, queueMicrotask, console });
vm.runInContext(fs.readFileSync(path.join(__dirname, "../assets/js/knit-voice.js"), "utf8"), ctx);
const V = win.JJ.knitVoice;
const reg = V.registry(V.load());
const m = (t, c = 0.9) => V.match([{ transcript: t, confidence: c }], reg);

// 1) 정상 명령 · 유사 표현 · 공백 · 문장부호
for (const [t, id] of [["다 떴어", "complete"], ["다떴어!", "complete"], ["다 떴어요.", "complete"], ["단 완료", "complete"], ["한 단 완료", "complete"], ["완료 취소", "undo"], ["단취소", "undo"], ["작업 위치로", "locate"], ["확대", "zoom_in"], ["크게 해줘", "zoom_in"], ["축소해", "zoom_out"], ["작게", "zoom_out"], ["전체 보기", "overview"], ["작업 확대", "work_view"], ["정밀 보기", "precision"], ["듣기 그만", "stop"], ["음성 종료", "stop"], ["자 다 떴어", "complete"], ["ｄａ"]]) {
  if (!id) continue;
  const r = m(t); ok(r.ok && r.id === id, `「${t}」 → ${id} (받음 ${r.id} ${r.reason})`);
}
// 2) 대화 · 비슷한 문장은 실행 안 함
for (const t of ["확대해 보니까 별로네", "오늘 다 떴어 그 모자", "단 완료하면 밥 먹자", "작업", "다", "크게 웃었어", "정밀하게 보기", "취소", "완료", "그거 확대", "다 됐어", ""]) {
  const r = m(t); ok(!r.ok, `「${t}」 은 실행하면 안 됨 (받음 ${r.id})`);
}
// 3) 신뢰도: 낮으면 실행 안 함, 0/없음은 모름 → 위험한 명령은 정확히 같을 때만
ok(m("다 떴어", 0.3).reason === "low-confidence", "완료 낮은 신뢰도 막음");
ok(m("다 떴어", 0).ok, "신뢰도 0(Safari) + 정확한 문장 = 실행");
ok(!m("자 다 떴어", 0).ok, "신뢰도 0 + 앞말 붙은 완료 = 실행 안 함");
ok(m("확대해", 0).ok, "신뢰도 0 + 위험하지 않은 명령 = 실행");
ok(m("확대", 0.2).reason === "low-confidence", "확대 아주 낮은 신뢰도 막음");
// 4) 후보 여럿: 첫 후보 우선, 다른 명령 둘이면 불확실
ok(V.match([{ transcript: "확대" }, { transcript: "축소" }], reg).id === "zoom_in", "첫 후보 우선");
ok(V.match([{ transcript: "음" }, { transcript: "확대" }, { transcript: "축소" }], reg).reason === "ambiguous", "나머지 후보가 두 명령이면 실행 안 함");
ok(!V.match([{ transcript: "음" }, { transcript: "다 떴어", confidence: .9 }], reg).ok, "완료는 첫 후보에서만");
// 5) 꺼 둔 기능 · 사용자 문장 · 겹침 검사
const c = V.load(); c.enabled.zoom_in = false; c.extra.complete = ["끝났어"]; c.extra.undo = ["끝났어"];
const r2 = V.registry(c);
ok(V.match([{ transcript: "확대", confidence: .9 }], r2).reason === "disabled", "꺼 둔 기능은 실행 안 함");
ok(V.match([{ transcript: "끝났어", confidence: .9 }], r2).id === "complete", "사용자 문장");
ok(r2.conflicts.length === 1 && r2.conflicts[0].id === "undo", "같은 문장 두 기능 → 뒤쪽은 겹침으로 뺌");
ok(V.check("확대해", "zoom_out", reg) !== "", "다른 명령으로 들리는 문장은 추가 막음");
ok(V.check("단 완료", "undo", reg) !== "", "다른 명령과 같은 문장 막음");
ok(V.check("한 줄 끝", "complete", reg) === "", "새 문장 추가 가능");
ok(V.check("다", "complete", reg) !== "", "한 글자 막음");
ok(V.registry(V.load()).byId.view_up.on === false, "예전 명령(다음 단)은 기본 꺼짐");
V.save(c); ok(V.load().enabled.zoom_in === false && V.load().extra.complete[0] === "끝났어", "설정 저장 · 읽기");

// 6) 엔진 생명주기 (가짜 인식기)
(async () => {
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const states = [], finals = [];
  const e = V.engine({ onState: (s) => states.push(s), onFinal: (a) => finals.push(a[0].transcript) });
  ok(e.state === "off", "처음엔 꺼짐 (저절로 켜지 않음)");
  e.start(); e.start(); await tick();
  ok(recs.length === 1, "두 번 켜도 인식기 하나");
  ok(e.state === "listening", "켜면 듣는 중");
  const r1 = recs[0];
  r1.say("다", .5, false); ok(e.state === "detecting", "말하는 중 = detecting");
  r1._res.length = 0; r1.say("다 떴어"); ok(finals.length === 1 && e.state === "listening", "최종 결과만 넘김");
  r1.onresult({ resultIndex: 0, results: r1._res }); ok(finals.length === 1, "같은 결과 번호 두 번 안 넘김");
  // 브라우저가 끊음 → 다시 연결
  r1.onend(); ok(e.state === "starting", "끊기면 다시 연결 준비"); await wait(300);
  ok(recs.length === 2 && e.state === "listening", "다시 연결됨");
  r1.say("확대"); ok(finals.length === 1, "끝난 세션의 늦은 결과는 버림");
  // no-speech 는 계속, not-allowed 는 멈춤 · 재시도 없음
  const r2b = recs[1]; r2b.onerror({ error: "no-speech" }); r2b.onend(); await wait(300);
  ok(recs.length === 3 && e.running, "no-speech 후 다시 연결");
  recs[2].onerror({ error: "not-allowed" }); await wait(300);
  ok(!e.running && e.state === "error" && recs.length === 3 && e.diag.lastError.code === "not-allowed", "권한 거부 → 멈춤, 다시 시도 안 함");
  // 연결 횟수 제한
  e.start(); await tick(); let before = recs.length;
  for (let i = 0; i < 20 && e.running; i++) { recs[recs.length - 1].onend(); await wait(270); }
  ok(!e.running && e.diag.lastError.code === "restart-limit" && recs.length - before <= 12, `계속 끊기면 제한 후 멈춤 (${recs.length - before}번)`);
  // 끄기
  e.start(); await tick(); const last = recs[recs.length - 1]; e.stop(); await tick();
  ok(e.state === "off" && last.aborted === 1 && !e.running, "끄면 바로 꺼짐");
  last.onend?.(); await wait(300); ok(recs[recs.length - 1] === last, "끈 뒤에는 다시 연결 안 함");
  // 지원 안 함
  delete win.webkitSpeechRecognition;
  console.log(fails ? `실패 ${fails} / ${n}` : `모두 통과 ${n}`);
  process.exit(fails ? 1 : 0);
})();
