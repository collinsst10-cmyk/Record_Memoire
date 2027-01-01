/**
 * 심야 승강기 — 심연: 태운 사람 가운데 이상해진 사람 골라내기(기획팀 15, 기획: 프로젝트 폴더 elevator/plan/심연.md). 콜린스 2027-01-01 「좋아. 다음 단계 해」
 * 층 사이를 내려가는 동안 화면을 옆으로 밀면 뒤를 돌아봄. 태운 사람 하나가 탈 때와 딱 한 군데가 다름(LOOK). 그 사람을 잡아 옆으로 쭉 밀면 문밖으로 떨어짐
 * 사람이 없는 곳(천장 · 바닥 쪽)을 옆으로 밀거나 층에 닿으면 다시 문 쪽. 아무도 알려 주지 않음. 멀쩡한 사람을 밀면 두고 온 사람으로 셈
 * 못 찾고 한 번 더 내려가면(age 1) 가운데 앞까지 와 있고, 그다음(age 2)에는 불이 나갔다 켜지면 코앞 → 생명력 한 칸
 * 그림은 이미 있는 것만(img/who 의 -x 변한 모습 · -b 뒷모습). 안쪽 벽 · 주민 · 도는 움직임은 inside.js 의 kit 을 같이 씀. 글 없음
 * 켜는 법: g.odds = EV.odd.plan(...)(심연의 30층부터 game.js 가, 값은 data.js 의 levels.abyss.odd). 따로 보기는 localhost 의 EV.debug.odd()
 * 함께 하기: 손짓은 G.send 로 보내 act 에서 일어남. 둘이 같은 사람을 밀어야 나감
 */
window.EV = window.EV || {};
EV.odd = (function () {
  /* 초. lag 내려가기 시작하고 돌아볼 수 있을 때까지 · back 닿기 이만큼 전에 저절로 문 쪽으로 · swipe 돌아보는 손짓(px) · push 사람을 미는 거리(화면 너비의 비율) · dark · stare 덮치기 전의 어둠과 코앞에서 보는 사이 */
  const T = { lag: .35, back: .5, swipe: 44, push: .27, dark: .45, stare: .55 };
  /* 사람마다 달라지는 한 군데. b 혼자 벽을 보고 섬 · x 얼굴이나 팔 */
  const LOOK = { guard: ["x", "b"], hood: ["x", "b"], jogger: ["x", "b"], park: ["b", "x"], nurse: ["b"], cello: ["b"], grandpa: ["b"], mover: ["b"], granny: ["b"], walker: ["b"] };
  /* 서는 자리 [옆으로(화면 너비의 비율), 줄]: 1 앞줄 · 0 뒷줄 · -1 맨 뒤(어깨 사이로 얼굴만). 이상해지는 사람은 다 보이는 앞의 다섯 자리에서만 */
  const SEAT = [[-.2, 0], [.21, 0], [-.41, 1], [.42, 1], [.01, 0], [-.31, -1], [.315, -1], [-.095, -1], [.11, -1]];
  const SAFE = ["doyun"];                                        // 학생은 밀리지 않음(어려 보이는 주민은 다치지 않음)
  let G, K, open = false, busy = false, seen = false, hold = null, first = null;
  const live = (me) => G.g === me && !me.over, play = (n, v, r = 1) => G.A.play(n, { vol: v * (G.soft ? .5 : 1), rate: r });
  /** at: 몇 번째로 내려갈 때 이상해지는지(0부터). who 를 주면 그 사람 · 그 모습으로(확인용) */
  const plan = (at, who = []) => ({ at, who, n: -1, now: null, used: [], crowd: [], out: 0, wrong: 0 });
  /** 내려가는 rides 번 가운데 n 번의 때. 셋째까지 다 겪고 1층에 닿게, 앞사람의 일이 끝난 뒤에 다음 */
  function when(rides, n) { const free = Math.max(0, rides - 3 * n), off = Array.from({ length: n }, () => Math.floor(G.rand() * (free + 1))).sort((a, b) => a - b); return off.map((v, i) => v + 3 * i); }
  /* 함께 하기에서 그 층부터 다시 할 때 */
  const save = (o) => JSON.parse(JSON.stringify(Object.assign({}, o, { crowd: o.crowd.map(({ n, i, x, row, s, odd }) => ({ n, i, x, row, s, odd })), now: o.now && { i: o.now.p.i, age: o.now.age }, want: null })));
  const load = (d) => { const o = JSON.parse(JSON.stringify(d)), p = o.now && o.crowd.find((q) => q.i === o.now.i); o.now = p ? { p, age: o.now.age } : null; return o; };
  /** 서 있는 자리를 그대로 지킴: 내린 사람만 빠지고 새로 탄 사람은 빈자리에 */
  function crowd(me) {
    const o = me.odds, left = me.aboard.slice(), keep = o.crowd.filter((p) => { const i = left.indexOf(p.n); if (i < 0) return false; left.splice(i, 1); return true; });
    for (const n of left) { const i = SEAT.findIndex((s, j) => !keep.some((p) => p.i === j)); if (i < 0) break; keep.push({ n, i, x: SEAT[i][0], row: SEAT[i][1], s: i + 1 }); }
    return (o.crowd = keep);
  }
  const art = (p) => p.n + (p.odd ? "-" + p.odd : "");
  async function turnBad(me) {
    const o = me.odds, w = o.who[o.used.length], c = crowd(me).filter((p) => p.row >= 0 && LOOK[p.n] && (w ? p.n === w[0] : !o.used.includes(p.n))), p = c[Math.floor(G.rand() * c.length)]; if (!p) return; const k = w ? w[1] : LOOK[p.n][Math.floor(G.rand() * LOOK[p.n].length)];
    let ok = null; await G.both(K.who(p.n + "-" + k).then((v) => { ok = v; })); if (!ok && !G.duo || !live(me)) return; p.odd = k; o.used.push(p.n); o.now = { p, age: 0 };
  }
  const run = (me) => K.start({ kind: "odd", crowd: crowd(me), dust: [], fear: 0 });
  async function look(me, dir) { if (busy || K.turned) return; busy = true; seen = true; EV.cue.off(); run(me); K.way = dir < 0 ? 1 : -1; await K.face(me, 1, .3); busy = false; }
  async function back(me) { if (!K.turned) return; while (busy) { await G.wait(.03); if (!live(me)) return; } busy = true; drop(); await K.face(me, 0, .3); if (G.g === me) K.end(); busy = false; }
  const drop = () => { if (hold && hold.p) hold.p.to = 0; hold = null; };
  /** 그 사람을 문밖으로 */
  async function push(me, p, dir) {
    const o = me.odds, bad = !!p.odd, r = K.run; busy = true; drop(); p.flung = { t: G.clock, dir, x: p.dx || 0 }; r.fear = .8; K.snd("shove"); if (navigator.vibrate) navigator.vibrate(40); G.hold(true); G.jolt(.7); await G.wait(.16); if (!live(me)) return;
    r.pic = "who-" + (bad ? art(p) : p.n); K.way = dir > 0 ? -1 : 1; G.wait(.1).then(() => { p.gone = true; r.swept = true; }); if (!await K.face(me, 0, .3)) return; K.way = 1; const st = EV.stage.st; st.door = .72; r.thru = G.clock; K.snd("burst"); if (!bad) G.A.beg && G.A.beg(1); G.wait(.5).then(() => { if (live(me)) K.snd("fall"); }); G.jolt(1.1); EV.door.hit(G.clock, 1, { soft: G.soft });
    me.aboard.splice(me.aboard.indexOf(p.n), 1); o.crowd = o.crowd.filter((q) => q !== p); if (bad) { o.now = null; o.out++; const i = me.cast ? me.cast.indexOf(p.n) : -1; if (i >= 0) me.cast.splice(i, 1); } else { o.wrong++; me.left.push(p.n); }          // 이상해진 사람은 이미 그 사람이 아니므로 태운 수 · 두고 온 수 어느 쪽에도 안 셈
    await G.until(() => G.clock - r.thru > .55 || !live(me)); if (!live(me)) return; K.hide(); await G.until(() => st.door <= 0 || !live(me)); if (!live(me)) return; G.count(); await G.wait(bad ? .5 : 1.2); if (!live(me)) return; K.end(); G.hold(false); busy = false;
  }
  /** 두 번 멈출 때까지 못 찾음: 불이 나갔다 켜지면 돌아본 바로 코앞에 서 있음 */
  async function strike(me) {
    const o = me.odds, p = o.now.p, st = EV.stage.st, c0 = st.cab; busy = true; await G.wait(.9); if (!live(me)) return; if (!K.turned) run(me); G.hold(true); play("cut", .8); G.jolt(.5); G.dim(true); st.cab = 0; await G.wait(T.dark); if (!live(me)) return;
    K.snd("choke"); await G.wait(.5); if (!live(me)) return; K.run.close = p; K.run.fear = K.run.scare = 1; K.way = 1; K.turn = 1; await G.wait(.25); if (!live(me)) return; G.dim(false); st.cab = c0 || 1; K.snd("peek"); G.jolt(G.soft ? .3 : 1); if (navigator.vibrate) navigator.vibrate([60, 30, 120]); await G.wait(G.soft ? 1 : T.stare); if (!live(me)) return;
    me.aboard.splice(me.aboard.indexOf(p.n), 1); o.crowd = o.crowd.filter((q) => q !== p); const i = me.cast ? me.cast.indexOf(p.n) : -1; if (i >= 0) me.cast.splice(i, 1); o.now = null; me.mon = [art(p), p.n]; if (!await G.hurt("odd") || G.g !== me) return; K.end(); G.hold(false); busy = false;
  }
  /** 한 번 내려가는 동안. 층에 닿을 때까지 기다림. 그 판이 끝났으면 false */
  async function ride(me, m) {
    const o = me.odds; o.n++; busy = false; hold = null; crowd(me).forEach((p) => { p.dx = p.to = 0; p.shy = false; });
    if (o.now) { o.now.age++; if (o.now.age === 1) Object.assign(o.now.p, { x: .02, row: 1 }); } else if (o.at.includes(o.n)) await turnBad(me); if (!live(me)) return false;
    { const c = o.crowd.filter((p) => !p.odd); if (c.length) c[Math.floor(G.rand() * c.length)].shy = true; }          // 멀쩡한 사람 하나는 늘 떨고 있음: 떠는 것은 단서가 아님
    const end = () => m.t + m.d - T.back; if (o.now && o.now.age > 1) await strike(me); if (!live(me)) return false;
    await G.wait(T.lag); if (!live(me)) return false; open = true; document.body.classList.add("is-odd"); if (!seen && !localStorage.getItem("ev.odd")) EV.cue.on("drag", { wait: .5, size: .22, at: () => [[innerWidth * .62, innerHeight * .5]], to: () => [innerWidth * .2, innerHeight * .5] });
    await G.until(() => !live(me) || !busy && G.clock >= end()); open = false; document.body.classList.remove("is-odd"); EV.cue.off(); if (!live(me)) return false; if (seen) localStorage.setItem("ev.odd", "1"); await back(me); if (!live(me)) return false;
    await G.until(() => !live(me) || G.clock >= m.t + m.d + .5); return live(me);
  }
  function stop() { open = busy = false; hold = first = null; document.body.classList.remove("is-odd"); }
  /* ---------- 손 ---------- */
  const at = (e) => (K.turned ? K.hit(e.clientX, e.clientY) : null);
  /** 손짓 하나가 일어남(함께 하기에서는 두 휴대폰에서 같은 순간에). 한 사람이 돌아보면 둘 다 돌아봄. 미는 것은 둘이 같은 사람을 밀어야 나가고, 혼자 밀면 비틀거리기만 */
  function act(w, k, v) {
    const me = G.g, o = me && me.odds; if (!o || me.over) return; const W = o.want = o.want || []; if (k === "ofree") { if (W[w]) W[w].held = false; return; } if (!open || busy) return;
    if (k === "olook") { if (!K.turned) look(me, v); return; } if (k === "oback") { back(me); return; } if (!K.turned) return;
    const p = o.crowd.find((q) => q.i === v[0]), q = W[1 - w]; if (!p || p.gone || p.flung) return; W[w] = { i: v[0], t: G.clock, held: true };
    if (!G.duo || q && q.i === v[0] && (q.held || G.clock - q.t < EV.EASY.duo.wait)) { o.want = null; push(me, p, v[1]); return; } p.dx = v[1] * .16; p.to = 0; G.jolt(.4); play("body2", .7);
  }
  function down(e) { if (!open || busy || G.paused || hold || e.target.closest("button:not(#close), a, #modal")) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY, p: at(e), me: G.g }; if (hold.p) { hold.p.to = null; first = null; } }
  function move(e) {
    const h = hold; if (!h || h.id !== e.pointerId || busy || !open || h.me !== G.g) return; const dx = e.clientX - h.x, dy = e.clientY - h.y;
    if (h.p) { h.p.dx = (SAFE.includes(h.p.n) ? .12 : 1) * dx / innerWidth; if (Math.abs(h.p.dx) > T.push && !(h.sent > e.timeStamp - 500)) { h.sent = e.timeStamp; G.send("opush", [h.p.i, Math.sign(dx)]); } return; }
    if (Math.abs(dx) > T.swipe && Math.abs(dx) > Math.abs(dy) * 1.2) { hold = null; K.turned ? G.send("oback") : G.send("olook", Math.sign(dx)); }
  }
  /** 밀다 말고 놓으면 제자리로. 누르기만 하면 그 사람이 살짝 밀려 미는 것임을 알림 */
  function up(e) { const h = hold; if (!h || h.id !== e.pointerId) return; hold = null; if (h.sent && G.duo) G.send("ofree"); if (h.p && !busy) { if (Math.abs(h.p.dx || 0) < .01) { h.p.dx = .035; play("body2", .35); } h.p.to = 0; } }
  function bind(g, kit) { G = g; K = kit; addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); }
  return { T, LOOK, plan, when, save, load, act, ride, bind, stop, get open() { return open; }, get busy() { return busy; } };
})();
