/**
 * 심야 승강기 — 점수와 최고 기록(기획팀 16, 콜린스 2027-01-02 「아슬하게 구할 수록 점수가 높게 하자」). 게임 중에는 띄우지 않고 결과 화면에서만 보임. 값은 data.js 의 EASY.score
 *   닫기를 누른 순간 가장 가까운 귀신까지의 거리로 아슬아슬한 정도(0~1)를 정함. 문을 잡은 손을 떼어 냈으면 1. 생명력이 깎인 층은 막은 것으로 안 침
 *   g.pts { b 막은 귀신 수, n 막아서 얻은 점수, r 아슬아슬하게 구한 사람 수, s 그 점수 }. 늘 새로 만들어 끼움(함께 하기의 g.kept · 심연의 g.low 가 옛것을 들고 있음)
 *   최고 기록은 이 기기의 ev.top 에 난이도 · 모드 · 혼자/함께마다 따로
 */
window.EV = window.EV || {};
EV.score = (function () {
  const C = () => EV.EASY.score, ZERO = { b: 0, n: 0, r: 0, s: 0 }, ten = (v) => Math.round(v / 10) * 10, HARD = /^(tentacle|pry|limbs|clump)$/;
  const of = (g) => g.pts || ZERO, add = (g, o) => { const p = of(g); g.pts = { b: p.b + (o.b || 0), n: p.n + (o.n || 0), r: p.r + (o.r || 0), s: p.s + (o.s || 0) }; };
  /** 층을 시작할 때 */
  function start(g) { g.sc = { n: g.aboard.length, miss: g.miss, y: null }; }
  /** 닫기를 누른 순간(문을 놓쳐 다시 누르면 그때 것으로) */
  function press(g, figs, sill) {
    if (!g.sc) return; const still = (g.acts && g.acts.deep && g.acts.deep.figs) || [];
    const y = figs.filter((f) => f.kind && !f.human && f.on && !f.done && !f.mir && !f.peek && !f.cross && !f.hang && f.y > sill && !still.includes(f)).reduce((a, f) => Math.min(a, f.y), 99); g.sc.y = y < 99 ? y : null;
  }
  /** 층이 끝나고 살아 있을 때 */
  function end(g, acts) {
    const c = g.sc, S = C(); g.sc = null; if (!c || g.miss > c.miss) return; const sneak = acts.some((a) => a[0] === "N"), fight = acts.some((a) => a[0] === "M" && HARD.test(a.split(":")[1])) && g.pane, foe = fight || acts.some((a) => /^[MBZ]/.test(a)) && c.y != null, got = Math.max(0, g.aboard.length - c.n);
    const q = fight || g.won || sneak ? 1 : c.y == null ? 0 : Math.max(0, Math.min(1, (S.far - c.y) / (S.far - S.near)));
    if (foe) add(g, { b: 1, n: S.block + ten(S.close * q) }); const s = foe || sneak ? ten(S.save * q) : 0; if (got && s) add(g, { r: got, s: got * s });
  }
  /** 승강기 안 이벤트를 생명력을 잃지 않고 막음 */
  const inside = (g, miss) => { if (g.miss === miss) add(g, { b: 1, n: C().block }); };
  const all = () => { try { return JSON.parse(localStorage.getItem("ev.top")) || {}; } catch (e) { return {}; } };
  const hard = () => EV.EASY.miss === 1, key = (g) => [EV.level.now, hard() ? "hard" : "normal", ...(g.duo ? ["duo"] : [])].join("."), best = (k) => +all()[k] || 0;
  /** 결과. dead 죽었는지 → { rows: [[이름, 점수]], sum, was 지난 최고, fresh 새 기록 } 이고 기록을 남김 */
  function result(g, dead) {
    const S = C(), p = of(g), n = g.aboard.length, life = EV.EASY.miss - g.miss, rows = [[`태운 주민 ${n}명`, n * S.person]], put = (t, v) => { if (v > 0) rows.push([t, v]); };
    put(`아슬아슬하게 구함 ${p.r}명`, p.s); put(`막은 귀신 ${p.b}`, p.n); if (!dead) { if (g.finale !== "down") put("1층 도착", S.home); if (!hard()) put(`남은 생명력 ${life}`, life * S.life); if (n && !g.left.length) put("한 명도 두고 오지 않음", S.all); }
    const sum = rows.reduce((a, r) => a + r[1], 0), k = key(g), was = best(k), fresh = sum > was; if (fresh) localStorage.setItem("ev.top", JSON.stringify(Object.assign(all(), { [k]: sum })));
    return { rows, sum, was, fresh };
  }
  const num = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, ","), NAME = { normal: "노말", night: "나이트메어", hell: "헬", abyss: "심연" };
  function html(g, dead) {
    const r = result(g, dead); return `<div class="sc"><small class="${r.fresh ? "hot" : ""}">${r.fresh ? "새 기록" : "점수"}</small><b>${num(r.sum)}</b><small>${NAME[EV.level.now]} · ${hard() ? "하드코어" : "일반"}${g.duo ? " · 함께" : ""}${r.was ? ` · ${r.fresh ? "지난 최고" : "최고"} ${num(r.was)}` : ""}</small><dl>${r.rows.map(([t, v]) => `<dt>${t}</dt><dd>${num(v)}</dd>`).join("")}</dl></div>`;
  }
  return { start, press, end, inside, html, best, all };
})();
