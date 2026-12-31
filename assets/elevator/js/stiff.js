/**
 * 심야 승강기 — 말 안 듣는 문(화면팀 22, 난이도의 stiff: 나이트메어 · 헬. 콜린스 2026-12-31 「1, 2번은 나이트메어」)
 * 어떤 층은 문이 뻑뻑해 CLOSE 를 두 번 눌러야 닫힘. 한 판에 두세 번, 아래층일수록 자주
 *   미리 알림: 문이 열리다 한 번 걸려 떨고(삐걱), 다 열린 뒤에도 한쪽 문짝이 덜 들어간 채 남음 → 소리를 꺼도 보임
 *   첫 번째 누름: 늘 같은 빠르기로 닫히다가 at 에서 덜컥 걸림. 두 번째 누름에 마저 닫힘. 걸리기 전에 미리 두 번 눌러도 됨
 *   안 누르면 hold 초 뒤 천천히 도로 열리고, 그 뒤로는 한 번에 닫힘(세 번 누르게 하지 않음)
 *   억울하지 않게: 걸린 뒤 grace 초 동안 괴물은 문턱을 못 넘고, 늦었는지는 첫 번째 누른 때로 봄 → 늦게 닫음을 따지는 코드는 clock 대신 EV.stiff.when(g, clock) 을 쓸 것
 * 함께 하기: 두 번 다 둘이 눌러야 함. 한 사람만 눌러 걸린 문(duo.half .7, 곧 도로 열림)과 달리 더 좁게 걸린 채 그대로 있음
 */
window.EV = window.EV || {};
EV.stiff = (function () {
  const T = { many: [2, 3], top: .3, apart: 3, at: .5, hold: 1.7, back: .7, grace: [1, 1.7], open: 2.35, lag: .19 };
  /** 걸어오는 사람 · 괴물만 있는 층. 문에 따로 일이 있는 층(촉수 · 문틈 · 옆문 팔 · 떼 …)은 뺌. 모르는 이름도 뺌 */
  const OK = /^(H:\w+|M:(?!hand|ceil|hang|bend|lean|peek|nun|blink|dart|tentacle|parcel|white|hat|arm|case|pry|limbs|drop|rise|gasp|drag|clump|bite)\w+)(:(turn|sil|with|late|tail|legs|heel))?$/;
  const fits = (f) => !!f && f.length > 0 && !f.pinch && !f.slit && !f.ring && !f.hell && f.every((x) => OK.test(x));
  /** 뻑뻑한 층 → { 층 순서: 걸리는 문짝(0 왼 · 1 오른) }. 귀신 층만도 주민 층만도 아니게 섞음(문이 뻑뻑한 것이 정답을 알려 주지 않게) */
  function plan(list, night = EV.EASY.L.stiff) {
    if (!night) return {}; const n = list.length, bad = (i) => list[i].some((x) => x[0] === "M"), all = list.map((f, i) => i).filter((i) => i >= n * T.top && i < n - 1 && fits(list[i])), want = T.many[Math.random() < .5 ? 0 : 1]; let best = [];
    for (let k = 0; k < 40; k++) {
      const set = []; let left = all.slice(); while (set.length < want && left.length) { let r = Math.random() * left.reduce((a, i) => a + i / n * i / n, 0), p = left[left.length - 1]; for (const i of left) if ((r -= i / n * i / n) <= 0) { p = i; break; } set.push(p); left = left.filter((i) => Math.abs(i - p) >= T.apart); }
      const m = set.filter(bad).length; if (set.length > best.length) best = set; if (set.length === want && m > 0 && m < want) { best = set; break; }
    }
    return Object.fromEntries(best.map((i) => [i, Math.random() < .5 ? 0 : 1]));
  }
  const start = (side) => ({ side, t: null, first: null, hit: null, two: false, free: false, caught: false });
  const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /** 열리는 박자: 틈 → 묵직하게 → .4 에서 걸려 떪 → 뚝 하고 풀려 마저 */
  function open(t) {
    if (t >= T.open) return 1; if (t < .34) return .035 * ss(t / .14); if (t < .85) { const x = (t - .34) / .51; return .035 + .365 * x * x * (2 - x); }
    if (t < 1.45) return .4 + .02 * Math.sin((t - .85) * 46) * Math.exp(-(t - .85) * 3); return .4 + .6 * ss((t - 1.45) / (T.open - 1.45));
  }
  /** 두 문짝이 덜 들어간 정도 [왼, 오른]. +면 문이 더 나와 있음. 닫히다 걸렸을 때는 뻑뻑한 짝이 뒤처지고 다른 짝이 앞섬 */
  function skew(s, door) {
    if (!s || s.loose || s.free && door <= 0) return null; const k = Math.min(1, door * 3), lag = T.lag * ss((door - .3) / .1), a = s.first == null ? 0 : ss((s.from - door) / Math.max(.05, s.from - T.at)), w = [(s.hit == null ? lag * (1 - a) : 0) - .1 * a, .1 * a];
    return (s.side ? [w[1], w[0]] : w).map((x) => x * k);
  }
  const busy = (g) => !!(g && g.stiff && g.stiff.t != null && !g.shut);
  const grace = (g) => T.grace[g.duo ? 1 : 0];
  /** 첫 번째 누름이 아직 유효한지 */
  const fair = (g, now) => { const s = g && g.stiff; return !!(s && s.first != null && (s.hit == null || now - s.hit < grace(g))); };
  const when = (g, now) => (fair(g, now) ? g.stiff.first : now);
  return { T, plan, fits, start, open, skew, busy, fair, when };
})();
