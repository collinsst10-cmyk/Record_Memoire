/**
 * 심야 승강기 — 진행. 문이 열리면 복도에서 누가 걸어옴 → 사람이면 태우고, 아니면 문턱을 넘기 전에 문을 닫음
 * 장면(층)은 data.js 의 FLOORS, 그리기는 stage.js, 소리는 sound.js. 저장은 이 기기에만(ev.best · ev.rules · ev.soft)
 */
(function () {
  const $ = (s) => document.querySelector(s), S = EV.stage, st = S.st, A = EV.sound, rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const HUMANS = Object.keys(EV.PEOPLE), BLANK = ["nurse", "grandpa", "jieun", "uncle", "coat", "minjae"];
  const SHOE = { dulla: "snk", bolong: "shoe", chang: "slip", carry: "snk", miss: "shoe", park: "shoe", doyun: "snk", hood: "snk", walker: "snk", jogger: "snk", mover: "snk", feign: "snk", mask: "shoe", parcel: "boot", arm: "shoe", case: "snk", nurse: "snk", nun: "shoe", "nun-p": "shoe", cello: "shoe", ceil: "slip", granny: "slip", guard: "boot", rope: "boot", crawl: "slip", grandpa: "shoe", tall: "shoe", hat: "shoe" };     // 신발 소리. 짝이 되는 괴물은 rig 가 같아 저절로 같은 신발
  const AMP = { granny: .8, carry: .72 };                                            // 보폭(짝이 되는 괴물도 rig 가 같아 같은 걸음 · 같은 발소리)
  const CLOSE = .42, SILL = .06;                                         // 문이 닫히는 시간(초) · 문턱
  /* 함께 하기에서는 두 휴대폰의 저장값이 달라도 판이 같게 방장의 것을 빌려 씀(이 기기에는 남기지 않음) */
  let lent = null; const LS = window.localStorage, localStorage = { getItem: (k) => (lent ? (k in lent ? lent[k] : null) : LS.getItem(k)), setItem(k, v) { if (lent) lent[k] = String(v); else LS.setItem(k, v); } }; EV.store = localStorage;          // 다른 파일도 판에 영향을 주는 저장값은 EV.store 로(함께 하기에서는 방장의 것)
  let g = null, soft = localStorage.getItem("ev.soft2") === "1", paused = false, last = 0, clock = 0, seen = +localStorage.getItem("ev.rules") || 0;

  /* ---------- 시간: 멈춤이 되는 기다리기 ---------- */
  let timers = [];
  const wait = (s) => new Promise((ok) => timers.push({ at: clock + s, ok }));
  const until = (fn) => new Promise((ok) => timers.push({ fn, ok }));
  const cancel = () => { timers = []; };
  /** 그림 등을 받는 기다림. 함께 하기에서는 둘 다 받은 뒤에 같은 순간에 이어짐 */
  async function both(p) { if (!g || !g.duo) return p; const me = g, n = me.gate = (me.gate || 0) + 1, b = me.gates = me.gates || {}; let done = false; const ok = () => { done = true; if (g === me && me.duo) EV.duo.send("gate", n); }; Promise.resolve(p).then(ok, ok); await until(() => g !== me || (me.duo ? b[n] === 3 : done)); }

  /* ---------- 불빛 ---------- */
  const base = [.62, .95, .8, .9, .7]; let blink = 0, off = 0, calm = localStorage.getItem("ev.calm2") === "1", bright = +(localStorage.getItem("ev.bright2") || 1);                // off: 앞에서부터가 아니라 먼 쪽부터 꺼진 등 수
  /** 복도의 어둠. i 등 번호(5 비상구) */
  const murk = (i) => { if (!g || !g.easy || !g.gloom) return 1; const G = EV.EASY.tense.gloom, D = EV.EASY.tense.die, e = g.idle ? clock - g.idle : 0; return (i < 5 ? 1 - g.gloom * G.k[i] : 1) * (i === 5 && e > D[0] ? .3 : i === 1 && e > D[1] ? 0 : i === 0 && e > D[2] ? .12 : 1); };
  /** 다음 층에 닿기 전 창으로 보일 빛도 같은 밝기로 */
  const gloomAt = (i) => { const G = EV.EASY.tense.gloom, n = EV.EASY.L.stops; return i >= n ? 0 : g && g.lit === i ? .3 : G.from + (G.to - G.from) * i / (n - 1); };
  const lightAt = (i, dim) => { const k = gloomAt(i); return k ? base.map((v, j) => (j >= (dim ? 2 : 5) ? 0 : v * (1 - k * EV.EASY.tense.gloom.k[j]))).concat(dim ? 2.6 : 1.1) : null; };
  /* calm 「깜박임 줄이기」: 등이 떨지 않고, 꺼지고 켜지는 것은 0.6초쯤에 걸쳐 천천히 */
  function lights(t, dt = 0) {
    if (g && g.unlit) return EV.unlit.lamp(st.light);          // 불 꺼진 층(js/unlit.js, 헬)
    if (calm) { const k = dt ? Math.min(1, dt * 3.2) : 1; for (let i = 0; i < 5; i++) { const to = (blink > 0 ? base[i] * .12 : i >= 5 - off ? 0 : base[i]) * murk(i); st.light[i] += (to - st.light[i]) * k; } st.light[5] += ((g && g.dim ? 2.6 : 1.1) * (1 - .19 * (g && g.lamp || 0)) - st.light[5]) * (dt ? Math.min(1, dt * 5) : 1); return; }
    for (let i = 0; i < 5; i++) {
      let v = base[i] * murk(i) * (i >= 5 - off ? 0 : 1);
      if (i === (g && g.bad) && v) v *= Math.sin(t * 23) * Math.sin(t * 7.3) > .55 ? .35 : 1;             // 한 등은 늘 조금 고장(재 보니 1초에 많아야 세 번 — 더 빠르게 바꾸지 말 것)
      st.light[i] = blink > 0 ? (st.gloom ? base[i] * .035 : 0) : v * (.97 + .03 * Math.sin(t * 50 + i * 9));
    }
    st.light[5] += ((g && g.dim ? 2.6 : 1.1) * (1 - .19 * (g && g.lamp || 0)) - st.light[5]) * (dt ? Math.min(1, dt * 5) : 1);
  }
  /** 잠깐 캄캄해짐 — 자주 번쩍이지 않게 한 번에 한 번만 */
  async function dark(s) { A.play("zap", { vol: .8 }); blink = 1; await wait(s); blink = 0; }

  /* ---------- 등장인물 ---------- */
  function person(who, o = {}) { return Object.assign({ who, rig: who, h: EV.PEOPLE[who] ? EV.PEOPLE[who][1] : { grin: 1.84, back: 1.62, gaunt: 1.93, wet: 1.74, walker: 1.64, ceil: .98 }[who], pet: who === "walker" ? "dog" : "", x: rnd(-.42, .42), y: 11.4, ph: rnd(0, 1), human: true, speed: g.speed * .78 * (who === "carry" ? .75 : 1), tx: rnd(-.16, .16) }, o); }
  function free(n = 1) { const a = HUMANS.filter((h) => !g.used.includes(h)); for (let i = a.length; i--;) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); }
  function human() { const [h] = free(); if (!h) return null; g.used.push(h); return person(h); }
  /** 주민 모습을 한 괴물은 두고 온 주민이 먼저 */
  function mask(list) { const l = g.left.filter((h) => (!list || list.includes(h))); return l.length ? pick(l) : pick((list || HUMANS).filter((h) => !g.aboard.includes(h)).concat(free(3).filter((h) => !list || list.includes(h)))) || pick(list || HUMANS); }
  function monster(kind) {
    const m = { human: false, kind };
    if (kind === "faceless") { const h = mask(BLANK); return person(h, Object.assign(m, { who: h + "-x" })); }
    if (kind === "neck") return person(mask(), Object.assign(m, { grow: 1 }));
    if (kind === "tilt") return person(mask(), Object.assign(m, { tilt: pick([-1, 1]) * 1.15 }));
    if (kind === "ghost") return person(mask(), Object.assign(m, { ghost: true }));
    if (kind === "dup") return person(pick(g.aboard.length ? g.aboard : HUMANS), m);
    return person(kind, Object.assign(m, { speed: g.speed * .78 * (kind === "gaunt" ? .92 : 1) }));
  }
  /** 걸어오는 동안. 사람이 들어오면 true, 문에 막히면 false, 괴물이 들어오면 잡힘 */
  async function come(f) {
    st.figs.push(f); f.on = true; await until(() => f.done || g.over || (g.shut && st.door <= 0 && (f.y > 3.2 || f.hold || f.rush))); return f.done === "in";
  }
  /** 옆문에서 나온 몸이 마저 이쪽으로 돎 */
  const turnTo = (f, dt) => { if (!f.yaw) return; f.yaw *= Math.exp(-dt * 5); f.lean = .05 * Math.sin(f.yaw); if (Math.abs(f.yaw) < .01) f.yaw = f.lean = 0; };
  /** 시민 바로 뒤에 따라오는 괴물(기획팀 1, plan/보통_첫판.md 맨 끝): 3m 뒤에서 같은 빠르기로 옴. 시민이 타도 멈추지 않고 고개를 기울이며 그대로 옴(콜린스 「엘베 앞에서 제발 멈추지마」) */
  const TAIL = { gap: 3, time: 2.2, turn: 2.6, grab: 2.3, echo: 2.3, own: .82, ret: 2.5 };          // echo 앞사람과의 거리 · turn 앞사람의 몸이 비킨 뒤에 변하는 것(무리의 맨 뒤) · own 앞사람이 탄 뒤 멈추지 않고 제 걸음으로 오는 빠르기(변하기 시작해 문턱까지 2.1초 이상)
  function follow(f, dt) {
    if (f.human) return EV.waver.follow(f); if (f.twin) return EV.twin.follow(f, dt, foot);          // 똑같은 두 사람(js/twin.js)
    if (f.kind === "echo") { const b = f.tail; if (b.done === "in" || (b.on && b.y <= 0)) { f.free = true; f.far = f.go = 1; f.speed = TAIL.own / EV.EASY.quick; f.pull = 1.5; f.tx = .06; return; } if (b.on) { f.y = b.y + TAIL.echo; f.ph = b.ph; f.amp = b.amp; f.run = b.run; f.fast = b.fast; f.rv = b.rv; } return; }          // 앞사람과 같은 발 · 같은 빠르기. 발소리도 하나로 겹쳐 들림
    const b = f.tail, L = WALK.STRIDE / 2, chop = f.kind === "smile", d = Math.max(0, b.s0 - b.y) / L, n = Math.floor(d), q = chop ? ss((d - n) / .58) : d - n;
    if (b.done !== "in") { if (!b.on) return; f.y = b.s0 + TAIL.gap - L * (n + q); f.amp = f.step === 0 ? 0 : 1; f.ph = f.step === 0 ? 0 : (n + q) / 2 + .22; if (f.step !== 0 && n !== f.n) { f.n = n; A.step(f.y, { x: f.x, shoe: SHOE[f.rig] }); } return; }
    f.step = f.step === 0 ? 0 : null; f.free = true; f.lull = f.kind !== "ret"; f.tilt = 0; f.far = 1; f.go = 1; f.pull = 1.5; f.speed = f.y / (f.kind === "ret" ? TAIL.ret : f.wear ? TAIL.turn : TAIL.time) / EV.EASY.quick; if (chop) { f.pt = 0; f.path = EV.gait.grin({ from: f.y, near: 4.5 * TAIL.time / f.y, at: f.y / 2, stare: 0, who: "guard-x" }); }
  }
  const foot = (f, run) => (f.still ? null : f.palm && A.paw ? A.paw(f.y, { x: f.x }) : f.kind === "rope" && A.haul ? A.haul(f.y, { x: f.x }) : f.kind === "crawl" && A.paw ? A.paw(f.y, { x: f.x }) : A.step(f.y, { run, x: f.x, shoe: f.heel ? "heel" : f.kind === "white" ? "slip" : SHOE[f.rig] }));
  /* ---------- 달려오는 떼(캐릭터팀 7, 몸짓과 시간표는 js/horde.js) ---------- */
  /** g.hz = { go 달리기 시작한 때, hit 유리에 처음 닿은 때 } */
  function swarm(f) {
    const z = g.hz, H = EV.horde; if (!z || !z.go || clock < z.go) return; const T = H.RUN[soft ? 1 : 0];
    if (f.t0 == null) {
      if (H.run(f, clock - z.go, T)) { if (!A.horde && f.n < 4) A.step(Math.max(.4, f.y), { run: true, x: f.x, vol: f.n < 2 ? 1 : .6 }); if (!soft && f.n < 2 && f.y < 5 && f.y > 0) jolt(.1 + .2 * (1 - f.y / 5)); }
      if (g.shut) { const s = f.horde.at[1] + (f.n < 2 ? .4 : .2); if (f.y <= s) f.y = s; if (st.door <= .02 && f.y <= s) f.t0 = clock; return; }
      if (f.y <= SILL && !g.over) { st.figs = [f, ...st.figs.filter((x) => x !== f)]; f.aim = f.who === "bite-5" ? -.13 : f.who === "bite-4" ? .13 : 0; f.wide = true; caught("horde"); } return;
    }
    const e = H.pile(f, clock - f.t0, soft), side = f.x < 0 ? -1 : 1; if (!e) return; if (!z.hit) z.hit = clock;
    if (e === "vomit") { EV.fx.spew({ x: f.x + (f.n ? -.07 : -.06), h: f.n ? 1.56 : 1.5, sheer: true, spewed: f.n > 0 }, soft); A.retch ? A.retch(soft) : A.play("blood1", { vol: soft ? .15 : .4, rate: .8 }); EV.door.hit(clock, soft ? .15 : .4, { x: side, soft }); if (f.n) wait(.6).then(() => { if (z === g.hz && !g.over && A.horde) A.horde("glass", 0, soft); }); return; }
    if (e === "beat") { if (!soft && f.n < 4) A.slam(0, .7, "horde"); return; }
    const P = H.palm(f); if (P) EV.marks.add("hand", Object.assign(EV.touch.spot(...P), { pale: .5, rot: -.12, flip: true, size: .8, slide: e === "again" ? .16 : .03, slow: e === "again" ? 1.5 : .9 }));          // 부딪힌 자리마다 손자국이 남았다가 마름
    EV.door.hit(clock, e === "hit" ? 1 : .8, { x: side, soft }); A.slam(soft ? 0 : f.n ? 1 : 2, f.n ? .35 : .1, "slide"); if (!soft) { jolt(e === "hit" ? .9 : .7); if (!f.n && navigator.vibrate) navigator.vibrate(60); }
  }
  /* ---------- 사람인 척하다 달려드는 좀비(캐릭터팀 16, 값은 js/feign.js). 걷는 동안은 진짜 청년과 같은 걸음, 변하는 그림은 js/turn.js ---------- */
  function feign(f, dt) {
    const F = EV.feign.T, q = EV.EASY.quick, d = f.spr; if (d && d.end) return true;
    if (!d) {
      if (f.turned != null && !g.shut) { f.ramp = null; f.far = 1; f.speed += (F.slow - f.speed) * Math.min(1, dt * 5); if (f.turned >= F.lurch * q) spring(f, F.total * q - f.turned); }
      else if (g.shut && f.y > SILL) spring(f, Math.max(.45, f.y / F.rush)); else f.lead = EV.feign.from(f) / Math.max(.6, f.vv || f.speed);          // 닫는 것을 보면 그 자리에서 변해 달려듦
      if (!f.spr) return false;
    }
    const D = f.spr, s = EV.bite.run(f, clock - D.t, D.y, -.05, D.sec, D.x, 0); veer(f); f.rv = 1; if (s) { if (!A.horde) A.step(Math.max(.4, f.y), { run: true, x: f.x, vol: 1 }); if (!soft && f.y < 4) jolt(.12); }
    if (g.shut) { f.y = Math.max(.55, f.y); return true; } if (f.y > SILL) return true; if (EV.stiff.fair(g, clock)) { f.y = SILL + .02; return true; }
    D.end = true; f.aim = f.who === "bite-5" ? -.13 : .13; f.wide = true; if (f.turned == null) f.turned = 0; taken(f); return true;
  }
  /** 불이 한 번 나가는 사이 상자를 떨어뜨리고 좀비가 됨 */
  function spring(f, sec) { f.spr = { t: clock, y: f.y, x: f.x, sec }; f.biter = f.hold = f.noSmear = true; f.wear = f.slow = false; f.path = f.exit = f.door = f.style = null; f.tilt = f.yaw = f.pitch = f.neck = f.crouch = f.armF = 0; f.turn = 1; f.k = null; f.h = EV.bite.H["bite-4"]; EV.turn.dark(EV.feign.T.dark, 1); if (!g.shut || f.y < 4) A.play("body2", { vol: soft ? .1 : .22, rate: 1.3 }); st.figs.push(EV.feign.box(f)); if (A.horde) A.horde("run", sec, soft); }
  /** 달려오던 좀비 앞에서 문을 막음: 유리까지 와서 부딪히고 피를 토함 */
  async function splat(f, gone) {
    const X = await dashTo(f, () => paneOf(f), gone), sd = X < 0 ? -1 : 1; if (gone()) return;
    EV.door.hit(clock, 1, { x: sd, soft }); A.slam(soft ? 0 : 2, .1, "slide"); if (!soft) jolt(1); const t2 = clock; let sp = false; await until(() => { const t = clock - t2; f.lean = .03 * Math.sin(t * 7); if (t > .5 && !sp) { sp = true; EV.fx.spew(f, soft); EV.door.hit(clock, soft ? .15 : .4, { x: sd, soft }); } return t > 2.2 || gone(); });
  }
  /** 층 하나: 빈 복도 → 먼 등부터 셋이 꺼짐 → 달려옴. 언제 닫아도 맞음. 못 닫으면 끝 */
  async function horde() {
    const me = g, H = EV.horde, cue = H.CUE[soft ? 1 : 0], z = g.hz = {}; const gone = () => g !== me || g.over; g.haze = true;
    const v = make(["M", "feign"]), lead = st.figs.find((f) => f.horde && !f.n); Object.assign(v, { x: -.1, tx: -.1, on: false, hold: true, prey: true, ramp: null }); st.figs.push(v); let k0 = null, c0 = clock, tv = null; until(() => { const dt = clock - c0; c0 = clock; if (gone() || z.go || !st.figs.includes(v)) return true; v.y -= 1.35 * dt; v.ph += dt * 1.35 / WALK.stride(0, 0); v.amp = 1; const k = Math.floor(v.ph * 2); if (k !== k0) { k0 = k; A.step(v.y, { x: v.x, shoe: "snk" }); } if (off > 1 && tv == null) { tv = clock; EV.turn.sound("stride", v, "bone"); } if (tv != null && v.slow) EV.turn.show(clock - tv); return false; });          // 사람인 척 걸어오다가 등이 둘 꺼지면 변하기 시작함
    await shutIn(H.STAND); if (A.horde && !g.shut && !gone()) A.horde("cue", cue, soft); for (let i = 0; i < 3 && !g.shut && !gone(); i++) { off = i + 1; A.play("zap", { vol: .35 + i * .15 }); if (!A.horde) for (let k = 0; k < 2 + i * 2; k++) wait(.06 + k * .13 + rnd(0, .06)).then(() => { if (!gone()) A.step(8.5 - i, { run: true, x: rnd(-.4, .4), vol: .5 + i * .2 }); }); await shutIn(cue / 3); } if (gone()) return;
    z.go = clock; lead.from = v.y; lead.sx = v.x; drop(v); st.figs.push(EV.feign.box(v)); EV.turn.dark(EV.feign.T.dark, 1); if (A.horde) A.horde("run", H.RUN[soft ? 1 : 0], soft); off = Math.max(off, 3); await until(() => g.shut || g.over); if (gone()) return; hint(""); await until(() => st.door <= 0 || g.over); if (gone()) return;
    g.rushed = null; const t = clock + 6; await until(() => z.hit || g !== me || clock > t); await wait(H.END); g.pane = true;
  }
  /* ---------- 주민을 덮쳐 무는 것(캐릭터팀 7, 때와 몸짓은 js/bite.js). 층 줄: "B:mover" ---------- */
  async function bite(who) {
    const me = g, B = EV.bite, T = B.T, Y = B.Y, gone = () => g !== me || g.over, F = (w, o) => { const f = Object.assign({ who: w, rig: w, kind: "horde", biter: true, human: false, x: 0, x0: 0, y: Y.fall, h: B.H[w] || 2, ph: 0, step: 0, hold: true, on: false, rv: .6, glow: 1, noSmear: true }, o); st.figs.push(f); return f; };
    const act = (f, sec, fn) => { const t0 = clock; return until(() => { const t = clock - t0; fn(t); return t >= sec || g.shut || gone(); }); }, black = async (s) => { dim(true); A.cut && A.cut(s); await wait(s); if (g === me) dim(false); };
    const v = person(who, { x: -.3, tx: -.3, y: Y.from, kind: null, rv: .8, prey: true }); v.hold = true; v.on = false; v.speed = 1.55; st.figs.push(v); g.haze = true; let n = 0, b = null; const walk = (Y.from - Y.stop) / v.speed, chase = (t) => { const at = walk + T.freeze - B.CHASE; if (t < at) return; if (!b && A.horde) A.horde("run", B.CHASE, soft); if (!b) b = F("bite-4", { y: Y.far, rv: .75 }); if (B.run(b, t - at, Y.far, Y.stop + .15, B.CHASE, .75, .4) && !A.horde) A.step(b.y, { run: true, x: b.x, vol: 1 }); };          // 주민의 옆 빈 쪽으로 온몸이 보이게 달려와 마지막에 안쪽으로 꺾음
    const away = (d, k, late) => wait(late).then(() => { if (!gone() && !g.shut && !A.horde) A.step(d, { run: true, x: k * .2, vol: .9 }); });
    await act(v, (Y.from - Y.stop) / v.speed, (t) => { v.y = Y.from - v.speed * t; v.ph = v.speed * t / 1.5; v.amp = 1; v.step = null; const k = Math.floor(v.ph * 2); if (k !== n) { n = k; A.step(v.y, { x: 0 }); } const left = (v.y - Y.stop) / v.speed, c = left < T.lamps * 3 ? 3 - Math.floor(left / T.lamps) : 0; if (c > off && c < 4) { off = c; A.play("zap", { vol: .3 + c * .12 }); for (let i = 0; i < 2 + c; i++) away(10 - c * 1.6 - i * .4, i % 2 ? 1 : -1, i * .11); } chase(t); });
    if (gone()) return; v.amp = 0; v.step = 0; if (!g.shut) await act(v, T.freeze, (t) => { v.neck = .012; v.tilt = -.3 * Math.min(1, t / .12); v.yaw = .5 * Math.min(1, t / T.freeze); chase(walk + t); }); if (gone()) return;
    let f = v; if (!g.shut) {          // 덮침부터는 닫아도 끝까지 이어지지 않고 그 자리에서 문이 닫힘
      A.play("body1", { vol: soft ? .14 : .3, rate: .85 }); await black(T.d1); if (gone()) return; drop(v); drop(b); f = F("bite-1", { y: Y.stop - .1, rv: .95 }); if (A.pounce && !soft) A.pounce("horde"); jolt(.35); await act(f, T.hang, (t) => { B.gnaw(f, t, 1.6); f.crouch = 0; f.y = Y.stop - .1 - .25 * t; }); if (gone()) return;
      if (!g.shut) { A.play("body2", { vol: soft ? .14 : .3, rate: .8 }); await black(T.d2); if (gone()) return; drop(f); f = F("bite-2", { plain: true, rv: .85 }); jolt(.5); await act(f, T.eat, (t) => B.gnaw(f, t)); if (gone()) return; }
      if (!g.shut) { drop(f); f = F("bite-3", { plain: true, rv: .95 }); if (A.hush) A.hush(T.look * .8); await act(f, T.look, () => {}); if (gone()) return; }
      if (!g.shut) {
        A.horde && A.horde("run", T.run, soft); drop(f); const left = F("bite-0", { y: Y.fall + .1, human: true, prey: true, plain: true }); f = F("bite-4", { y: Y.fall - .2, rv: .92 }); const y0 = f.y, t1 = clock; await until(() => { if (gone() || (g.shut && st.door <= .02)) return true; const s = B.run(f, clock - t1, y0, -.05, T.run); veer(f); if (s) { jolt(.12); if (!A.horde) A.step(Math.max(.4, f.y), { run: true, x: f.x, vol: 1 }); } if (g.shut && f.y < .55) f.y = .55; return f.y <= SILL; }); if (gone()) return; if (f.y <= SILL && !g.shut) { f.aim = f.who === "bite-5" ? -.13 : .13; f.wide = true; caught("bite"); return; }          // aim 덮칠 때 얼굴이 화면 가운데로 오게
        if (f.y < 3.2) f.hitting = true;
      }
    }
    if (/bite-[12]/.test(f.who)) { const t0 = clock; until(() => { B.gnaw(f, clock - t0, f.who === "bite-1" ? 1.6 : 1); return !st.figs.includes(f); }); }          // 문이 닫히는 동안과 유리 너머에서도 계속 묾
    if (!g.shut) await until(() => g.shut || gone()); if (gone()) return; hint(""); await until(() => st.door <= 0 || gone()); if (gone()) return; g.rushed = null; g.pane = true;
    if (f.hitting) {          // 유리에 부딪히고 피를 토함. 얼굴이 유리 한가운데로 오게
      const X = await dashTo(f, (w) => paneOf(f) + (w === "bite-5" ? -.12 : .12), gone); if (gone()) return; EV.door.hit(clock, 1, { x: X < 0 ? -1 : 1, soft }); A.slam(soft ? 0 : 2, .1, "slide"); if (!soft) jolt(1);
      const t1 = clock; let sp = false; await until(() => { const t = clock - t1; f.n = 0; f.lean = .03 * Math.sin(t * 7); if (t > .45 && !sp) { sp = true; EV.fx.spew({ x: X + (f.who === "bite-5" ? .1 : -.1), h: 1.56, sheer: true }, soft); A.retch && A.retch(soft); EV.door.hit(clock, soft ? .15 : .4, { x: X < 0 ? -1 : 1, soft }); wait(.7).then(() => { if (!gone() && A.horde) A.horde("glass", 0, soft); }); } return t > 2.4 || gone(); });
    } else await wait(.8);
  }
  /** 목줄 끝의 것이 바닥을 디딜 때마다. 진짜 강아지도 가짜의 손도 같은 소리라 소리만으로는 못 가림(음향팀) */
  function claws(f) { const n = Math.floor((f.ph || 0) * (f.pet === "dog" ? 3.4 : 2.6)); if (n === f.nail) return; const first = f.nail == null; f.nail = n; if (!first && f.on && !f.hold && f.y > SILL && (f.amp || 0) > .15 && A.claw) A.claw(f.y - .6, f.x); }
  function step(f, dt) {
    if (f.prey) return; if (f.box) (f.box.m || EV.parcel).run(f, dt, g);          // 상자 속의 것(js/parcel.js). 걸음은 그대로
    if (f.pet) claws(f); if (f.rig === "nun" && !f.sil) f.who = f.y > 2.5 ? "nun" : f.y > 2.3 ? "nun-1" : f.y > 2.1 ? "nun-2" : f.y < 1.62 && f.y > 1.25 ? "nun-4" : "nun-3";          // 가까이 오면 살빛이 돌고 눈을 감고 꾸벅 인사. 걸음은 멈추지 않음(콜린스 「일반수녀도 귀신같다」 → 「좋네 일반수녀같다」)
    if (f.tale) EV.tale.tick(f, foot, jolt); if (f.kind === "drag" && f.rush) return dragRush(f, dt);
    if (f.kind === "bend") EV.fold.run(f, dt, (n, gap) => { A.turn && A.turn("fold", f.y, f.x, n); if (!soft && f.y < 3) jolt(.12); if (!gap || g.dark) return; const me = g, d = calm ? 1 : EV.EASY.fold.dark; g.dark = true; blink = 1; A.cut && A.cut(d); if (!calm) st.cab = .3; wait(d).then(() => { if (g !== me) return; g.dark = false; blink = 0; if (!g.over) st.cab = 1; }); });
    if (f.twin) EV.twin.tick(f, dt, g, soft); if (f.lie) EV.waver.tick(f, dt, g);          // 가끔 거짓인 단서(js/waver.js)
    if (f.kind === "feign" && f.on && feign(f, dt)) return;
    if (f.wear && !(g.amid && !g.amid.back) && EV.turn.run(f, dt, g, soft, turnTo)) return;          // 문 앞 변신(js/turn.js)
    if (f.horde && !f.rush) return swarm(f);
    if (f.rush) { if (f.veil) return lunge(f, dt); turnTo(f, dt); lunge(f, dt); return EV.turn.rush(f, dt, soft); } if (f.tail && !f.free && f.on) return follow(f, dt); if (f.exit && f.on) { if (f.kind === "grin" && f.exit.v && f.exit.s > f.exit.wall + .3 && !g.shut) snap(f, dt); return exit(f, dt); } if (f.hold || !f.on) return; if (f.cut && f.y < TN.cut.at) blackout(f); if (f.snuff && f.y < TN.snuff.at) snuff(f);
    if (f.dimmed && f.y < 4.26) f.rv = f.dimmed = null; if (f.kind === "grin" && !f.pop && f.y > SILL && !g.shut) snap(f, dt);
    if (f.knew == null && !f.human && (f.rv != null ? f.rv > .9 : f.y <= 4)) f.knew = clock;          // 정체가 보이기 시작한 때(늦게 닫음을 재는 데 씀)
    if (f.lull) f.tilt = .22 * ss((TAIL.gap - f.y) / .5) * (1 - ss((.9 - f.y) / .5));
    turnTo(f, dt); if (f.go < 1) f.go = Math.min(1, f.go + dt * 4);
    const was = f.y, full = f.step == null ? AMP[f.rig] || 1 : f.step;
    if (f.path) {                                                         // 뛰어와서 문 앞 등 밑에 급히 멈춰 이쪽을 봄 → 다시 문턱으로
      const p = f.path(f.pt = (f.pt || 0) + dt); f.y = p.y; for (const k of ["ph", "amp", "run", "fast", "crouch", "armF", "breath"]) f[k] = p[k]; if (f.turned == null) for (const k of ["who", "neck", "tilt", "yaw", "lean", "pitch", "style", "coil", "leap"]) if (k in p) f[k] = p[k]; if (f.slow) f.who = "turnm"; f.look = p.state; if (f.kind === "dart") f.rv = ss((TN.dart.lit[0] - f.y) / (TN.dart.lit[0] - TN.dart.lit[1])); if (f.jog && !f.dimmed) { const [a, b] = EV.EASY.jog.seen; f.rv = Math.max(f.rv || 0, ss((a - f.y) / (a - b))); f.style = { arms: .42 + .4 * ss((f.y - 2) / 2) }; } if (p.done) { f.path = null; f.far = 1; f.amp = f.run = f.crouch = f.armF = 0; }
    } else {
      let v = (f.go || 1) * (f.y > 0 ? f.speed * EV.vary.gait(f) * (f.far ? 1 + (f.far - 1) * Math.min(1, Math.max(0, f.y - 4)) : f.y < 1.2 && f.human ? .82 : 1) : g.easy ? 1.15 : 1.7); if (f.duck && !g.shut && f.y > 0) { const [a, b, k] = EV.EASY.duck.slow; v *= 1 - (1 - k) * ss((a - f.y) / (a - b)); } f.fast = Math.max(0, Math.min(1, (v - 1.2) / .6)); f.run = 0;
      f.amp = full * Math.max(.35, f.go || 1); if (full) v *= 1 - .1 * Math.cos(Math.PI * 4 * (f.ph - .1));          // 디딜 때 조금 느리고 밀 때 조금 빠름
      f.y -= v * dt; f.ph += v * dt / (WALK.stride(0, f.fast) * Math.max(f.amp, .35));
    }
    if (g.easy && f.human && g.shut && f.y > 0) { f.armF = Math.min(.5, (f.armF || 0) + dt * 2); f.y -= dt * 1.1; }          // 문이 닫히는 것을 보고 손을 뻗으며 서두름
    if (st.breach && st.breach.kind === "floor" && g.skirt && f.y > 0 && (f.y > 1.2 || !g.shut)) f.x += (skirt(f.y) + (f.tx || 0) * .4 - f.x) * Math.min(1, dt * 6);          // 구멍 옆으로
    else if (g.easy && g.shut && f.y > 0) { const x = paneOf(f); f.x += (x - f.x) * Math.min(1, dt * 2.6); }          // 닫히면 가까운 쪽 창으로 비켜 걸어와 문짝에 가리지 않음
    else if (f.y > 0) f.x += (f.tx - f.x) * dt * (f.pull || .45);
    if (f.duck && !f.ducked && !g.shut) { const D = EV.EASY.duck, z = f.vd || 0, a = ss((D.from + z - f.y) / (D.from - D.at)); f.pitch = .16 * a; f.crouch = .1 * a; if (f.y < D.at + z) duck(f); }
    if (f.grow && f.y < 7.5) f.neck = Math.min(.2, (7.5 - Math.max(f.y, 0)) / 7.5 * .17);
    const n = Math.floor(f.ph * 2); if (n !== f.n && f.step !== 0) { f.n = n; const k = Math.max(0, 1 - f.y / 15); if (f.heavy && f.y > 0) jolt(f.heavy * (soft ? .3 : 1) * Math.max(.2, 1 - f.y / 8)); if (g.easy) { if (f.y > 0) foot(f, f.run > .5); } else A.play("step" + (1 + n % 3 + (n % 3 < 0 ? 3 : 0)), { vol: .1 + .6 * k * k, rate: rnd(.9, 1.08), pan: f.x, lp: 900 + 5000 * k }); }
    if (was > SILL && f.y <= SILL && f.kind && !f.human && g.easy && !g.shut && EV.stiff.fair(g, clock)) { f.y = SILL + .02; return; }          // 뻑뻑한 문에 걸린 동안(js/stiff.js)
    if (was > SILL && f.y <= SILL) {
      if (st.door < .4 || (g.easy && g.shut)) { f.y = SILL + .1; if (!g.easy) f.x *= .6; return blocked(f); }
      if (f.human) board(f); else return g.easy ? taken(f) : caught(f.kind);
    }
    if (f.y <= 0 && f.human) { if (g.easy) return aboard(f, dt);
      else { f.side = f.side || (f.x >= 0 ? 1 : -1); f.x += f.side * dt * 1.5; f.fade = Math.min(1, Math.max(0, -f.y - .35) / .8); f.clear = f.fade; if (f.y < -1.25) drop(f); } }
  }
  /** 모자가 복도 등을 스쳐 불이 한 번 깜박이는 사이에 허리를 숙임. 진짜와 귀신이 똑같고 얼굴만 다름(f.duck = 숙인 그림) */
  function duck(f) { const me = g, D = EV.EASY.duck, d = calm ? D.dark * 3 : D.dark; f.ducked = true; f.duckT = clock + d; blink = 1; A.play("zap", { vol: .22, rate: 1.25 }); wait(d * .6).then(() => { if (g !== me) return; f.who = f.duck; f.h *= D.h; f.pitch = f.crouch = 0; }); wait(d).then(() => { if (g === me) blink = 0; }); }
  /** 승강기가 탄 사람의 무게로 내려앉음. k 1 어른 · 1.5 괴물 */
  function sink(k) { st.dip = { t: clock, k: soft ? k * .5 : k }; if (A.sink) A.sink(k); else A.board(); }
  /** 문턱을 넘은 뒤: 바닥을 딛고(내려앉음) 두 걸음에 내 왼쪽을 스쳐 뒤로 감. 버튼 판은 가리지 않음 */
  function aboard(f, dt) {
    if (!f.out) { f.out = 0; f.x1 = f.x; f.yIn = f.y; } f.out += dt * (f.jog ? 1.6 : 1); const u = f.out, q = ss((u - .3) / 1); if (!f.sunk && f.y < -.07) { f.sunk = true; sink(f.kind ? 1.5 : f.rig === "doyun" ? .7 : 1); } if (!f.gone && u > .8) { f.gone = true; if (A.pass) A.pass(f.kind ? 1 : 0); else A.board(); }
    f.y = Math.max(-1.36, f.y); f.x = f.x1 - 1.02 * q; f.turn = 1 - .26 * q; f.lean = -.04 * q; f.fade = .45 * ss((u - .5) / .7); if (u > 1.35) f.clear = Math.min(1, (u - 1.35) / .15); if (u > 1.5) drop(f);
  }
  /** 태운 괴물도 같은 걸음으로 들어서지만 비켜 가지 않고 곧장 다가옴 */
  async function stepIn(f) {
    const me = g; if (f.over || f.ceil) return; sink(1.6); const t0 = clock, y0 = f.y, x0 = f.x; f.fade = 0;
    await until(() => { const u = (clock - t0) / .62, e = ss(u); f.y = y0 + (-.62 - y0) * e; f.x = x0 * (1 - e); f.ph += (f.step === 0 ? 0 : .55) * Math.min(.05, clock - (f.was || t0)); f.was = clock; f.fade = .3 * e; return g !== me || u >= 1; });
  }
  EV.turn.sound = (k, f, one) => { if (k === "neck") return A.neck && A.neck(f.y, f.x); if (k === "leash") { if (A.leash) A.leash(f.y - .6, f.x); return; } if ((k === "slow" || k === "stride") && !(A.turn && A.turn.length > 1)) return; if (A.turn) return A.turn(k, f.y, f.x, one); if (k === "dark") A.play("zap", { vol: .5 }); else if (k === "near") A.play("groan", { vol: soft ? .25 : .6, rate: .7 }); };
  EV.turn.cue = (k, f) => { if (k === "leap") A.pounce && A.pounce(f.rig, "leap"); else if (A.mask) A.mask(k, f.x); };          // 빨간 마스크(음향팀, sound.js 32판): lower 마스크를 내림 · rip 입이 더 찢어짐 · leap 확 다가옴
  EV.parcel.sound = (k, f) => { if (A.box) A.box(k, Math.max(0, f.y), f.x); };          // 상자 소리(음향팀 41판): bump 안에서 침 · tear 테이프가 뜯김 · out 튀어나옴
  EV.parcel.hit = (f, n, [ax, z] = [.4, 1.4]) => { const k = S.KX, sd = f.x < 0 ? 1 : -1, x = (f.x + sd * ax) * k; EV.door.hit(clock, [.55, .8, .5][n], { x: sd, soft }); A.slam ? A.slam(0, soft ? .2 : .45, "parcel") : 0; EV.marks.add("blood", Object.assign(EV.touch.spot(x, z, x < 0 ? "L" : "R"), { k: .12 + .08 * n, dir: -1.4 })); if (!soft && navigator.vibrate) navigator.vibrate(30); };
  EV.turn.foot = (f) => A.step(f.y, { run: true, x: f.x, shoe: SHOE[f.rig] });
  /** 변신을 가리는 짧은 어둠: 복도 등과 승강기 불이 함께 나갔다가 cab 밝기로 돌아옴. 한 번 변할 때 두 번뿐(1초에 세 번 아래) */
  EV.turn.dark = (d, cab) => { const me = g; g.dark = true; blink = 1; st.cab = 0; EV.turn.sound("dark", { y: 1, x: 0 }); wait(calm ? d * 2 : d).then(() => { if (g !== me) return; g.dark = false; blink = 0; if (!g.over) st.cab = cab; }); };
  const drop = (f) => { st.figs = st.figs.filter((x) => x !== f); };
  function blocked(f) { f.on = false; f.amp = 0; f.run = f.crouch = f.armF = 0; f.path = null; if (!f.done) { f.done = "out"; if (!g.easy && !f.human && f.y < 3.2) { A.play("bang", { vol: 1 }); jolt(1.1); g.close++; setTimeout(() => A.play("bang", { vol: .7, rate: .9 }), 380); } } }     // 문 창밖에 그대로 서 있다가 내려가면 위로 사라짐
  function board(f) {
    f.done = "in"; g.aboard.push(f.rig); if (!g.easy) A.play("ding", { vol: .35, rate: 1.3 }); count(); if (g.easy) { const me = g; wait(1.05).then(() => { if (g === me && !g.over) say(...EV.EASY.people[f.rig]); }); } else say(EV.PEOPLE[f.rig][0], EV.PEOPLE[f.rig][2]);
  }

  /* ---------- 문 ---------- */
  let doorTo = 0, openT = 0;
  /** 닫히는 마지막 틈, 문틀 바로 옆에 이미 서 있는 모르는 얼굴 반쪽(acts.slit = 그림 이름). 큰 소리 없이 문이 잠깐 멈칫하는 동안만 보이고 닫히면 어둠에 묻힘. 정답과 상관없음 */
  function slit(dt) {
    const S1 = TN.slit, w = g.acts && g.acts.slit, f = g.slit; if (!w || g.rushed || (g.shutT || 0) < 0) return false;
    if (!f && st.door <= S1.at) { const s = pick([-1, 1]); g.slit = { who: w, rig: w, h: 1.72, x: s * S1.x, y: .16, s, step: 0, ph: .25, amp: 0, hold: true, rv: soft ? .18 : S1.rv, turn: 1, t: 0, ghost: true }; st.figs.push(g.slit); A.still && A.still(true); }
    if (!g.slit || g.slit.t >= S1.stay) return false; g.slit.t += dt; g.slit.x = g.slit.s * (S1.x + .012 * Math.sin(g.slit.t * 5)); return true;
  }
  function door(dt) { if (st.door <= 0 || doorTo) st.closing = false;
    if (g && g.ride) return; if (g && g.jam) return jammed(dt); st.skew = g && g.stiff ? EV.stiff.skew(g.stiff, st.door) : null; if (EV.stiff.busy(g)) return stuck(dt);
    if (g && g.easy && !doorTo) {                                        // 콜린스가 고른 견본처럼 일정한 빠르기로, 흔들림 없이
      if (st.door <= 0) return; if (g.limb && limbDoor(dt)) return; if (g.nick && nicked(dt)) return; if (g.rushed && !g.grip && !g.won && g.rushed.near && st.door <= TN.catchAt) grab(g.rushed); if (g.grip) return grip(dt); if (!g.slam && slit(dt)) return; st.door = g.slam ? Math.max(0, st.door - dt / EV.EASY.fight.slam) : Math.max(0, EV.finger.hold(st.door - dt / EV.EASY.close, clock)); if (!st.door) { if (A.pinch && EV.finger.snapped) A.gap(0); else A.shut(); } return;
    }
    if (doorTo && g && g.duo && halfway(dt)) return;
    if (doorTo) { if (st.door < 1) { openT += dt; const s = g && g.stiff && !g.stiff.free && g.stiff; st.door = Math.max(st.door, (s ? EV.stiff : EV.door).open(openT)); if (s && !s.caught && openT > .85) { s.caught = true; caught2(.45); } } return; } openT = 0;                    // 여는 박자는 js/door.js
    const d = -1 / CLOSE; st.door = Math.min(1, Math.max(0, st.door + d * dt)); }
  async function openDoor(from = 0) { A.play("open", { vol: .9 }); doorTo = 1; openT = from; g.shut = false; if (!g.easy) { A.loop("buzz", .5, .8); A.loop("ride", .05, .6); } await until(() => st.door >= 1 || g.over); if (g.easy) { A.still(g.last); jolt(.12); } btn(true); }
  /** 글 없이 알려 줌(콜린스 2026-12-31 「설명들 몰입감 깨짐」): CLOSE 가 저절로 딸깍 들어가고 그때마다 문이 움찔함.
   *  첫 판 첫 층에서 주민이 탄 뒤 다른 것이 걸어올 때 · 다 탔는데 문을 안 닫을 때. 문을 잡히면 단추만 빠르게 들썩임(손을 멈춘 동안만) */
  let cueAt = -9; function cue() {
    if (!g || !g.easy || g.over || !st.btn || g.fight || g.halved) return;
    if (g.grip) { if (clock - (g.grip.last || 0) > .55 && clock - cueAt > .26) { cueAt = clock; EV.button.cue(.1); } return; }
    if (g.shut || g.rushed || !doorTo || EV.stiff.busy(g)) return; const u = (clock - cueAt) / .34;
    if (u < 1) { st.door = 1 - .1 * Math.sin(Math.PI * u); return; }
    if (clock - cueAt > 1.7 && (g.nag || g.first && !g.i && g.aboard.length && st.figs.some((f) => f.kind && !f.human && f.on && f.y > 0 && f.y < 7))) { cueAt = clock; EV.button.cue(.22); A.press(.5); }
  }
  /* ---------- 긴박감(기획팀 3, 값은 data.js 의 tense) ----------
   * 누르기 전에는 시민과 괴물이 똑같이 움직임. CLOSE 를 누른 뒤에만 괴물이 달려듦 → 정답이 새지 않음 */
  const TN = EV.EASY.tense;
  /** 문이 닫히는 것을 보고 달려듦. 가까이 온 뒤에 눌렀으면 손이 문을 잡음 */
  /** 이만큼 가까이 온 괴물은 닫히는 문을 잡음(첫 층 → 마지막 층). 드러난 뒤 0.8초 안에 누르면 안 잡힘. 한 판에 tense.grabs 번까지(정비공 같은 NEW3 는 셈 밖) */
  const grabAt = () => { const [a, b] = TN.grab; return a + (b - a) * Math.min(1, (g.i || 0) / Math.max(1, EV.EASY.L.stops - 1)); };
  /** 정체가 드러난 뒤 너무 늦게 눌렀는지(난이도의 slow). 아직 안 변한 것은 언제 눌러도 늦은 것이 아님 */
  const tardy = (m) => { const W = EV.EASY.L.slow; const now = EV.stiff.when(g, clock), y = now !== clock && m.y0 != null ? m.y0 : m.y; if (!W || y > W.at || m.over || m.horde || m.veil) return false; const t = m.duck ? (m.ducked ? now - m.duckT : 0) : m.wear ? (m.turned || 0) - (clock - now) : m.knew == null ? 0 : now - m.knew; return t >= W.know; };
  /** 문을 잡을 만큼 늦었는지(m.near) */
  const nearly = (m) => { m.near = !m.veil && !!NEW3[m.kind] || !m.sure && !m.veil && !m.over && m.kind !== "back" && (g.grabs || 0) < (g.duo ? DU.grabs : TN.grabs) && m.y <= (m.tail ? TAIL.grab : grabAt()) + (g.duo ? DU.reach : 0); if (m.slow || m.wear && m.kind !== "back" && m.turned != null) m.near = (m.turned || 0) - (m.vl || 0) > EV.turn.M.clean * EV.EASY.quick && (g.grabs || 0) < (g.duo ? DU.grabs : TN.grabs); if (m.duck) m.near = m.ducked && clock - m.duckT > EV.EASY.duck.clean * EV.EASY.quick && (g.grabs || 0) < TN.grabs; };
  function charge(m) { m.rush = { x: paneOf(m), x0: m.x, d0: st.door, t: 0, v: Math.max(1.2, m.speed || 0), hit: false }; nearly(m); if (m.near0 != null && EV.stiff.fair(g, clock)) m.near = m.near0; if (tardy(m)) { if (g.miss + 1 < EV.EASY.miss) { g.nick = { f: m, t: -1 }; m.near = false; } else if (!m.sure && m.kind !== "back") m.near = true; } m.path = m.exit = null; if (m.pop) m.door = null; m.hold = false; m.on = true; m.cut = null; if (!m.to) m.turn = 1; m.lean = 0; g.rushed = m; EV.bang.ready(m); }
  /** 소리 없이 멈추는 것: 달려오던 빠르기가 줄며 마저 와 창 앞에 섬. 뻗은 손은 내림 */
  function ease(f, r, dt) {
    r.v *= Math.exp(-dt * 6); const legs = f.step !== 0, m = Math.min(r.v * dt, Math.max(0, f.y - .14)), go = Math.min(1, m / Math.max(dt, .001) / 2.5); f.y -= m; if (legs) f.ph += m / 1.9; r.low = (r.low || 0) + dt; f.armF = Math.max(0, (f.armF || 0) - dt * 3);
    if (f.palms) { if (r.low < .3) EV.fx.hands(f, 1 - .7 * r.low / .3, { off: [1, 1] }); else { f.palms = null; f.noArm = false; } }
    f.amp = 0; if (f.y < 1.2) sidle(f, r.x, dt); f.run = legs ? go : 0; if (legs) f.amp = Math.max(f.amp, go);
  }
  /** 문이 닫히는 만큼 창 쪽으로 비스듬히 달려들어, 다 닫힐 때 이미 창 앞에 와 있음(콜린스 「가운데로 달려오다가 문 닫히면 왼쪽으로 순간이동 하는게 어색함」). 문을 잡는 것만 가운데로 */
  function lunge(f, dt) {
    if (g.grip && g.grip.f === f) { f.x -= f.x * Math.min(1, dt * 10); return; } if (f.veil) { f.rush.t += dt; if (st.door <= 0 && !st.near && !g.dark) f.rush.hit = true; return; } const r = f.rush, walk = f.step !== 0; r.t += dt; if (f.drop) f.drop += (.35 - f.drop) * Math.min(1, dt * 6); if (f.pop && f.loom > .7) f.loom += (.7 - f.loom) * Math.min(1, dt * 9); if (r.hush) return ease(f, r, dt); if (r.hit) { r.after = (r.after || 0) + dt; if (g.won && f.y < 1.2) sidle(f, r.x, dt); if (f.palms) EV.fx.hands(f, 1, { drop: .1 * ss((r.after - .15) / .6) }); return; } if (r.t > .1) r.v = Math.min(TN.rush, r.v + dt * 16);
    if (st.door <= 0 && !g.won && !f.horde && !(g.acts && g.acts.pane === "slam")) { r.hit = r.hush = true; return ease(f, r, dt); }          // 문 치기로 정한 층이 아니면 소리 없이 멈춰 서서 창 너머로 봄(사라지지 않음)
    const v = Math.min(r.v, f.y > .14 ? 99 : 0), px = f.x; f.y = Math.max(.13, f.y - v * dt); if (f === g.rushed && (f.near || g.nick)) f.x += -f.x * dt * 6; else f.x = r.x0 + (r.x - r.x0) * ss(1 - st.door / (r.d0 || 1)); f.run = walk ? Math.min(1, r.t * 5) : 0; f.amp = walk ? 1 : 0; f.fast = 1; EV.fx.claw(f, Math.min(1, r.t * 4.5), clock); f.lean = 0; f.ph += walk ? v * dt / 1.9 : 0;
    if (f.rv != null) f.rv = Math.min(1, f.rv + dt * 4); const n = Math.floor(f.ph * 2); if (walk && n !== f.n) { f.n = n; foot(f, true); }
    if (f.y <= .14 && !g.grip) { const m = Math.abs(f.x - px); f.run = 0; f.amp = walk ? Math.min(.6, m / Math.max(dt, .001) * 1.4) : 0; if (walk) f.ph += m * S.KX / 1.1; if (st.door <= 0) { r.hit = true; if (!g.won && !f.box && !(g.acts && g.acts.pane === "mutter")) { EV.door.hit(clock, .9, { soft }); if (EV.EASY.people[f.rig]) { f.x = r.x; f.hand = "mon"; EV.fx.hands(f, 1); EV.marks.add("crack", EV.touch.at(f, 1)); } else if (EV.bang.start(f, r.x, clock, { once: true })) EV.bang.hit(f, 0, soft); else EV.marks.slam(1, f.x > 0 ? "R" : "L"); A.slam(soft ? 0 : 2, soft ? .5 : .1, f.kind); if (!soft && navigator.vibrate) navigator.vibrate(60); } } }
    if (!r.hit && !g.won && !f.over && !f.box && EV.EASY.people[f.rig] && f.y < 1.5 && !(f === g.rushed && g.rushed.near)) if (f.duck) { f.palms = null; f.noArm = false; f.armF = .85 * Math.min(1, (1.5 - f.y) / .5); } else { f.hand = "mon"; EV.fx.hands(f, Math.max(.3, Math.min(1, (1.5 - f.y) / .9)), { off: [1, 1] }); }          // 두 손을 앞으로 뻗은 채 부딪힘. 모자 쓴 여자는 손바닥을 띄우지 않고 제 긴 팔을 앞으로 뻗음(뒤집힌 얼굴을 가리지 않게)
  }
  /** 다친 정도를 화면에: 생명력이 적은 난이도에서는 처음 한 번에도 마지막 칸의 모습 */
  const wound = () => EV.hurt.set(g.miss ? g.miss + Math.max(0, 3 - EV.EASY.miss) : 0);
  /** 늦게 닫음(나이트메어, 콜린스 「반응도 늦으면 생명력 깍이게」): 닫히는 틈으로 두 손이 들어와 할퀴고 빠짐 → 문은 그대로 닫히고 생명력 한 칸. 두드릴 것은 없음. 문이 잠깐 멎어 있으면 true */
  const NICK = { hit: .26, out: .55 };
  function nicked(dt) {
    const n = g.nick, f = n.f; if (st.door > TN.catchAt) return false;
    if (n.t < 0) { n.t = 0; EV.finger.grip(0, { kind: f.kind }); A.grab ? A.grab(soft) : A.slam(soft ? 0 : 1, .1, f.kind); EV.door.hit(clock, .7, { soft }); jolt(.6); }
    n.t += dt; st.door = TN.catchAt * (1 + (soft ? 0 : .06 * Math.sin(clock * 41))); EV.finger.grip(1, { q: .15, jerk: n.hit ? 1 : 0 }); EV.fx.pry(f, st.door * .65);
    if (!n.hit && n.t >= NICK.hit) { n.hit = true; g.miss++; wound(); A.limb && A.limb("nail", 0, soft); const side = f.x > 0 ? "R" : "L"; EV.marks.add("scratch", { side, x: .5, y: .5, len: .5 }); EV.marks.add("blood", { side, x: .5, y: .55, k: .7, dir: -1.4 }); jolt(1.2); if (!soft && navigator.vibrate) navigator.vibrate([90, 40, 120]); }
    if (n.t < NICK.out) return true; g.nick = null; EV.finger.grip(null); f.palms = null; f.noArm = false; f.armF = f.loom = 0; g.won = true; if (f.rush) f.rush.hit = true; return false;
  }
  /** 닫히던 문을 두 손이 잡음 */
  function grab(f) {
    g.grip = { q: NEW3[f.kind] ? .52 : TN.grip.from, t: 0, f, who: NEW3[f.kind], jerk: 0, more: !g.again && g.i >= TN.again[0] }; if (g.grip.more) g.again = true; if (!NEW3[f.kind]) g.grabs = (g.grabs || 0) + 1; f.grab = 1; f.y = Math.min(f.y, .6); f.run = f.amp = 0; if (g.duo) clutch(g.grip, f.kind, Math.round(DU.hands[0] + (DU.hands[1] - DU.hands[0]) * g.i / (EV.EASY.L.stops - 1))); else EV.finger.grip(0, { kind: f.kind }); EV.fx.pry(f, st.door * .65); st.closing = false; f.face = !!g.grip.who; if (f.kind === "crawl") f.leap = 1; g.grip.who && A.grip ? A.grip(g.grip.who, "in", 1, soft) : A.grab ? A.grab(soft) : A.slam(soft ? 0 : 1, .1, f.kind); EV.door.hit(clock, .7, { soft }); jolt(.6); if (!soft && navigator.vibrate) navigator.vibrate(80);
    btn(true); say();
  }
  function grip(dt) {
    if (g.grip.h) return pryGrip(dt); const p = g.grip, G = TN.grip; p.t += dt; p.jerk = Math.max(0, p.jerk - dt * 7); if (p.hands) prying(p); else if (p.t > G.grace) p.q -= G.drop * dt; EV.finger.grip(1, { q: p.hands ? Math.min(.5, p.q) : p.q, jerk: p.jerk });
    const to = .07 + .42 * (1 - Math.min(1, p.q)) + (soft ? 0 : .008 * Math.sin(clock * 41)) - .03 * p.jerk; st.door += (to - st.door) * Math.min(1, dt * 14); p.f.x += (.05 * Math.sin(clock * 9) - p.f.x) * dt * 5; p.f.loom = (p.f.loom || 0) + ((soft || p.f.kind === "bend" ? .2 : .55 + .45 * (1 - Math.min(1, p.q))) - (p.f.loom || 0)) * Math.min(1, dt * 7); p.f.y += ((soft || p.f.kind === "bend" ? .5 : .16 + .4 * Math.min(1, p.q)) - p.f.y) * Math.min(1, dt * 6); EV.fx.pry(p.f, st.door * .65 * S.KX);          // 밀릴수록 얼굴이 틈으로 다가옴. 뒤로 꺾인 주민은 얼굴이 무릎 높이라 더 다가오면 화면 아래로 나감
    if (p.q >= 1 && p.more) { p.more = false; p.q = TN.again[1]; p.t = 0; EV.finger.grip(0, { kind: p.f.kind }); A.grab ? A.grab(soft) : 0; st.door = .03; EV.door.hit(clock, 1, { soft }); jolt(1); if (!soft && navigator.vibrate) navigator.vibrate([50, 30, 80]); }          // 다 닫힌 줄 알았는데 다시 잡음
    else if (p.q >= 1) { g.grip = null; g.won = true; p.f.palms = null; p.f.noArm = false; p.f.loom = 0; if (p.who && A.grip) A.grip(p.who, "out", 1, soft); p.f.face = false; if (p.f.kind === "crawl") p.f.leap = 0; if (p.f.rush) p.f.rush.hit = true; hint(""); btn(false); EV.finger.grip(null); if (!soft && !g.pinch && g.acts && g.acts.pinch) { g.pinch = true; EV.finger.fall(clock); } st.door = 0; A.pinch ? A.pinch(1) : A.shut(); if (A.pinch) A.gap(0); EV.door.hit(clock, 1, { soft }); jolt(.5); if (!soft && navigator.vibrate) navigator.vibrate([40, 30, 90]); }
    else if (p.q <= 0) { p.f.face = false; g.grip = null; g.rushed = null; hint(""); EV.finger.grip(null); const f = p.f; f.rush = null; f.palms = null; f.noArm = false; f.armF = f.run = f.loom = 0; g.shut = false; openT = EV.door.OPEN * .8; doorTo = 1; f.go = 1; f.speed = 2.2; f.y = SILL + .02; }          // 문이 벌컥 열리고 들어옴(바로 다음 장면에 문턱을 넘어 taken)
  }
  const shove = (k = 1) => { const p = g.grip; p.last = clock; p.q += (p.h ? TN.pry : TN.grip).push * k; if (p.h && p.h.face) pryLook(p.h); p.jerk = 1; A.press(.6); if (p.limb || p.h) EV.cue.poke(...EV.cue.over("#close")[p.k = 1 - (p.k || 0)]); if (p.h) A.pry("push", soft); else p.limb ? A.limb("nail", 0, soft) : p.who && A.grip ? A.grip(p.who, "hold", Math.min(1, p.q), soft) : A.strain && A.strain(Math.min(1, p.q)); jolt(.22); if (navigator.vibrate) navigator.vibrate(18); };
  /* ---------- 함께 하기(기획팀 5, 두 휴대폰을 잇는 것은 js/duo.js, 값은 data.js 의 duo) ----------
   * 문은 둘 다 CLOSE 를 눌러야 닫힘. 한 사람만 누르면 문이 half 만큼 닫히다 걸려 떨고, 상대가 안 누르면 다시 열림
   * 문을 붙잡는 손이 여럿이고 연타로는 안 떨어짐: 손을 하나씩 눌러 다 뗀 뒤 다시 둘이 CLOSE */
  const DU = EV.EASY.duo, pressing = (w) => { const p = g.duo.press[w]; return p.held || clock - p.at < DU.wait; }, unpress = () => { for (const w of [0, 1]) { g.duo.press[w] = { at: -9, held: false }; EV.duo.lamp(w, false); } };
  function halfway(dt) {
    const w = st.btn && !g.shut && !g.grip && (pressing(0) || pressing(1)); for (const n of [0, 1]) if (!pressing(n)) EV.duo.lamp(n, false);
    if (w) { st.door += (DU.half + .012 * Math.sin(clock * 47) - st.door) * Math.min(1, dt * 11); g.halved = true; return true; }
    if (!g.halved) return false; st.door = Math.min(1, st.door + dt / .28); if (st.door >= 1) g.halved = false; return true;
  }
  /** w 번 사람이 CLOSE 를 누름 */
  function pressed(w) {
    const q = g.grip; if (q && (q.limb || q.h)) { q.n = q.n || [0, 0]; q.n[w]++; shove(1 / DU.mash); if (Math.min(...q.n) < 2) q.q = Math.min(q.q, .92); return; } if (q && !q.free) { q.jerk = 1; jolt(.2); A.strain(.3); return; } if (!q && (!st.btn || g.shut || !doorTo)) return;
    if (w !== EV.duo.me) A.press(.7); g.duo.press[w] = { at: clock, held: true }; EV.duo.lamp(w, true);
    if (!pressing(1 - w)) { if (!q) { A.strain(.35); EV.door.hit(clock, .3, { soft }); } return; }
    unpress(); g.halved = false; if (q) q.both = true; else shutNow();
  }
  /** 문을 잡은 손 n 개를 새로 놓음. 앞쪽부터 위아래로 멀찍이 */
  const SPOTS = [[-1, 1.5], [1, 1.26], [-1, .98], [1, .72], [1, 1.72], [-1, .5]];
  function clutch(p, kind, n) { const G = EV.finger.GRABS[kind] || EV.finger.GRABS.grin, b = G.hands[0]; p.hands = mixUp(SPOTS.slice(0, n)).map(([s, z], i) => ({ s, z, d: i * .16, way: i ? ["clench", "grope", "each"][i % 3] : b.way, size: Math.min(.27, b.size || .23), sq: b.sq, rot: (i % 3 - 1) * .14, hp: DU.taps })); p.free = 0; p.both = false; p.t = 0; EV.finger.grip(0, { kind, hands: p.hands }); unpress(); }
  function prying(p) {
    const n = p.hands.length, left = p.hands.filter((h) => !h.out).length;
    if (left) { p.q = p.t > DU.hold * (soft ? 1.6 : 1) ? 0 : .12 + .6 * (1 - left / n) + .18 * (1 - p.t / DU.hold); return; }
    if (!p.free) { p.free = clock; A.strain(1); EV.button.cue(.2); } p.q = p.both || !g.duo ? 1 : .94; if (p.both || !g.duo) p.more = false; else if (clock - p.free > DU.clear) { p.wave = (p.wave || 0) + 1; if (p.wave > DU.waves) p.q = 0; else { A.grab(soft); jolt(.6); clutch(p, p.f.kind, DU.again); } }
    for (const w of [0, 1]) if (g.duo && !pressing(w)) EV.duo.lamp(w, false);
  }
  /** 화면을 누른 자리 → 문 한가운데 문턱에서의 [가로(문 반쪽 = 1), 높이(m)] 와 되돌리기 */
  const toDoor = (x, y) => { const o = S.geo(); return [(x - o.CX) / o.S / S.HW, (o.CY - y) / o.S]; }, toScreen = (x, z) => { const o = S.geo(); return [o.CX + x * S.HW * o.S, o.CY - z * o.S]; };
  function handAt(x, z) { const p = g.grip; if (!p || !p.hands) return -1; let k = -1, d0 = .3; p.hands.forEach((h, i) => { if (h.out || p.t < h.d) return; const d = Math.hypot((x - h.s * st.door) * S.HW - h.s * .08, (z - h.z) * .9); if (d < d0) { d0 = d; k = i; } }); return k; }
  document.addEventListener("pointerdown", (e) => {
    if (!g || g.over || paused || document.body.dataset.mode !== "play" || !(g.duo || g.grip && g.grip.hands) || e.target.closest("button, input, .plate, .paper")) return; const [x, z] = toDoor(e.clientX, e.clientY), k = handAt(x, z);
    if (k >= 0 && navigator.vibrate) navigator.vibrate(16); if (g.duo) EV.duo.send("tap", [+x.toFixed(2), +z.toFixed(2), k]); else act(0, "tap", [x, z, k]);
  });
  /** 두드리기(js/fight.js). 맞은 자리인지는 누른 휴대폰에서 정하고, 화면 크기가 다르므로 문 기준 자리로 보냄 */
  EV.mash.route = (x, y) => { if (g && !g.over && !paused && EV.mash.aim(x, y)) EV.duo.send("mash", toDoor(x, y).map((v) => +v.toFixed(2))); };
  /** 누른 것 하나가 일어남. 함께 하기에서는 두 휴대폰에서 같은 순간에 불림 */
  function act(w, k, v) {
    if (/^i(hold|pull|let|push|box|rub)$/.test(k)) { EV.inside.act(w, k, v); if (k === "ihold" && EV.duo.on) EV.duo.lamp(w, true); if (k === "ilet" && EV.duo.on) EV.duo.lamp(w, false); return; }
    if (!g || (g.over && k !== "gate")) return; if (k === "gate") { const b = g.gates = g.gates || {}; b[v] = (b[v] || 0) | (1 << w); return; }
    if (/^o(look|back|push|free)$/.test(k)) { EV.odd.act(w, k, v); return; }
    if (k === "comb") { if (g.duo && w !== EV.duo.me) EV.duo.mark(...toScreen(v[0] / S.HW, v[1])); g.comb && g.comb(v[0], v[1]); return; }
    if (k === "sneak") { g.sneak && g.sneak(w, v); return; }          // 누름 · 뗌(js/sneak.js)
    if (k === "moth") { swat(v, w); return; }
    if (k === "mash") { const p = toScreen(v[0], v[1]); if (g.duo && w !== EV.duo.me) EV.duo.mark(...p); EV.mash.tap(p[0], p[1], w); return; }
    if (k === "close") { if (w !== EV.duo.me) EV.duo.press(); return pressed(w); } if (k === "up") { if (g.duo) g.duo.press[w].held = false; return; }
    if (k === "pluck") return plucked(v);
    if (k === "tap") { if (g.duo && w !== EV.duo.me) EV.duo.mark(...toScreen(v[0], v[1])); const p = g.grip, h = p && p.hands && p.hands[v[2]]; if (!h || h.out || p.free) return; h.hp--; h.tap = clock; p.jerk = .6; jolt(.18); A.strain(h.hp ? .4 : .8); if (h.hp <= 0) { h.out = clock; A.play("sqout", { vol: soft ? .3 : .6, rate: 1.2 }); } }
  }
  /* ---------- 화면을 덮는 낯 나방(화면팀 20, js/moth.js) ----------
   * 층 이름 X:moth, 뒤에 걸어오는 사람(H: · M:)을 둠. 나방이 눈앞을 나는 동안 뒤에서 걸어오므로, 떼어 내야 누가 오는지 보임. CLOSE 를 덮은 나방을 떼기 전에는 문을 못 닫음
   * 못 떼면 다 덮침: 생명력이 남아 있으면 한 칸 줄고 문이 쾅 닫힘(걸어오던 주민은 두고 옴), 없으면 끝 */
  const flutter = (n, v, x) => { if (A.moth) return A.moth(n, soft ? v * .5 : v, x); const f = { hum: ["breath", .3, .6], land: ["tap1", .5, .7], wake: ["groan", .16, 2.2], hit: ["tap2", .7, 1.4], off: ["step2", .3, 1.8], full: ["v_in", .5, 1.1] }[n]; if (f) A.play(f[0], { vol: f[1] * v, rate: f[2] }); };
  function swat(k, w) {
    const M = EV.moth, r = g && !g.over && st.moth ? M.tap(k, clock) : ""; if (!r) return; if (g.duo && w !== EV.duo.me) EV.duo.mark(...M.place(st.moth.L[k])); flutter("hit", r === "off" ? 1 : .7); jolt(calm ? 0 : r === "off" ? .25 : .4); if (navigator.vibrate) navigator.vibrate(r === "off" ? 16 : 30);
  }
  /** 손가락으로 치거나 쓸기. 한 번 쓸 때 같은 나방은 한 번만. 나방을 친 손은 뒤의 버튼에 닿지 않음 */
  let sweep = null; const mothAt = (e) => (st.moth && g && !g.over && !paused && document.body.dataset.mode === "play" && !(e.target.closest && e.target.closest("#pause, #modal, #over")) ? EV.moth.hit(e.clientX, e.clientY, clock) : -1);
  addEventListener("pointerdown", (e) => { const k = mothAt(e); sweep = st.moth ? new Set([k]) : null; if (k < 0) return; e.stopImmediatePropagation(); A.unlock(); EV.duo.send("moth", k); }, true);
  addEventListener("pointermove", (e) => { if (!sweep || !e.isPrimary || !(e.buttons & 1)) return; const k = mothAt(e); if (k < 0 || sweep.has(k)) return; sweep.add(k); EV.duo.send("moth", k); }, true);
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { sweep = null; }, true);
  async function mothy() {
    const me = g, M = EV.moth; if (!M.ok) return; M.start(clock, { duo: !!g.duo, soft });
    until(() => { if (g !== me) return true; const r = M.tick(clock, g.shut && st.door <= .02, flutter); if (g.over || g.fight || r === "clear") { M.stop(); if (A.moth) A.moth(false); return true; } return r === "full"; }).then(() => { if (g === me && !g.over && st.moth) smother(me); });
    await shutIn(M.T.lead);
  }
  async function smother(me) {
    const M = EV.moth, D = M.T.drown; g.miss++; const end = g.miss >= EV.EASY.miss; g.fight = true; btn(false); hint(""); say(); if (g.grip) g.grip = null; EV.finger.grip(null); if (g.duo) { unpress(); g.halved = false; } if (end) { g.over = true; g.mon = null; A.quiet(); A.bgm(false); }
    flutter("full", 1); jolt(calm ? .1 : .8); if (navigator.vibrate && !soft) navigator.vibrate(180); await wait(D); if (g !== me) return; blink = 1; st.cab = 0; await wait(.45); if (g !== me) return; M.stop();
    if (end) { st.figs = []; await wait(.5); if (g !== me) return; blink = 0; document.body.classList.remove("is-ride"); return lose("moth"); }
    g.slam = g.shut = st.closing = true; g.won = true; g.rushed = null; doorTo = 0; A.slam(soft ? 0 : 2, 0, "slide"); await until(() => g !== me || st.door <= 0); if (g !== me) return; blink = 0; st.cab = 1; EV.door.hit(clock, 1, { soft }); jolt(calm ? .1 : .8); wound(); A.hush && A.hush(2.4); g.mon = null; g.pane = true; await wait(1.1); if (g === me) g.fight = false;
  }
  /** 걸어오는 도중 등이 나갔다가 켜지면 훨씬 가까이 와 있음. 시민과 괴물 똑같음 */
  async function blackout(f) {
    const me = g, C = TN.cut, d = calm ? 1.1 : C.dark; f.cut = null; f.hold = true; g.dark = true; blink = 1; A.cut ? A.cut(d) : A.play("zap", { vol: .55 }); if (!calm) st.cab = .3; const back = () => { if (g === me) { g.dark = false; blink = 0; if (!g.over) st.cab = 1; } };
    await wait(d); if (g !== me || g.over || f.rush || g.shut) { if (!f.rush) f.hold = false; return back(); }
    f.y = f.at || (f.sil ? C.sil : C.to); f.x = f.tx; f.hold = false; if (f.over) { f.path = crawl(f.y); f.pt = 0; } else if (f.path) { f.path = f.gait ? f.gait(f.y) : null; f.pt = 0; f.yaw = f.neck = f.tilt = 0; } f.far = 1; f.go = .3; back();
  }
  /** 다가올수록 빨라지는 심장. 시민과 괴물 똑같이 */
  function pulse() {
    if (g.shut && !g.grip || g.dark) return; const y = g.grip ? 0 : st.figs.reduce((a, f) => (f.on && !f.done && !f.cross && !f.peek && f.y > 0 ? Math.min(a, f.y) : a), 99); if (y > 6.5 || g.last) return;          // 마지막 나무 복도는 완전한 무음(음향팀)
    const k = 1 - y / 6.5; if (clock - hb < 1 - .52 * k) return; hb = clock; A.pulse ? A.pulse(k) : A.play("heart", { vol: .35 + .6 * k, rate: 1.05 + .2 * k });
  }
  /** 다가오는 만큼 지나온 등이 하나씩 꺼짐. 시민과 괴물 똑같이. 한 번 꺼진 등은 그 층에서 다시 켜지지 않음 */
  function lamps() {
    if (g.unlit || g.i < TN.lamps || g.shut || g.dark || st.door < 1) return; const y = st.figs.reduce((a, f) => (f.on && !f.done && !f.cross && !f.peek && f.y > 0 ? Math.min(a, f.y) : a), 99); if (y > 7) return;
    const n = y < 3.6 ? 4 : y < 5.4 ? 3 : 2; if (n <= (g.lamp || 0)) return; g.lamp = n; if (n <= off) return; off = n; if (!g.last && n > 3) A.play("zap", { vol: .5 });
  }
  /** 태우고 나서(또는 아무도 없는 층에서) 문을 안 닫고 있으면 먼 쪽부터 등이 꺼져 옴. 꺼질 때마다 툭 */
  function dying() { if (g.unlit || !g.idle || g.shut || g.last) return; const n = TN.die.filter((s) => clock - g.idle > s).length; if (n > (g.idled || 0)) { g.idled = n; A.play("zap", { vol: .25 + .15 * n }); } }
  /** 이 층의 빠르기. 아래로 갈수록 빨라짐 */
  function pace(i) { const E = EV.EASY, q = Math.min(1, i / (E.L.stops - 1)), near = (TN.near[0] + (TN.near[1] - TN.near[0]) * q) * (E.quick = E.L.quick[0] + (E.L.quick[1] - E.L.quick[0]) * q), k = (near + (g.duo ? DU.near : 0)) / E.near; g.near = k; g.speed = 4.5 / (near + (g.duo ? DU.near : 0)) / .78; g.far = 1; /* 복도 끝에서도 같은 빠르기로 걸음(전에는 멀리서 빠르다가 문 앞에서 느려져 어색했음) */ }
  /** 문틈에 손가락이 끼일 때인지: 정해 둔 층(acts.pinch)에서 문 앞까지 온 괴물을 맞게 닫을 때만. 다른 사람이 복도에 있으면 안 함 */
  const pinchable = () => { if (!g.easy || soft || g.pinch || !g.acts || !g.acts.pinch) return false; const f = st.figs.filter((x) => x.y > 0 && !x.peek && !x.cross); return f.length === 1 && ["noface", "dup"].includes(f[0].kind) && f[0].y < 3.4; };
  function closeDoor() {
    if (!g || g.shut || !doorTo || paused || g.over) return;
    g.shut = true; st.closing = true; doorTo = 0; if (g.easy) EV.score.press(g, st.figs, SILL); const m = g.easy && st.figs.filter((f) => f.kind && !f.human && f.y > SILL && !f.biter && f.kind !== "feign" && !f.prey && !f.sneak && !f.peek && !f.done && !(f.tail && f.tail.done !== "in")).sort((a, b) => a.y - b.y)[0]; g.won = false; g.rushed = null; if (m && !(m.door && m.rv < .5)) m.horde && m.y > 2.8 ? 0 : charge(m); if (m && g.rushed && g.acts && g.acts.with) st.figs.filter((f) => f !== m && f.kind && !f.human && f.on && !f.done && !f.tail && f.y > SILL).forEach((f) => { f.pan = -m.pan; f.rush = { x: -m.rush.x, x0: f.x, d0: st.door, t: 0, v: Math.max(1.2, f.speed || 0), hit: false }; f.path = f.exit = f.cut = null; f.hold = false; f.turn = 1; f.lean = 0; });          // 겹쳐 온 귀신은 둘 다 달려들어 양쪽 창에. 문을 잡는 것은 앞의 하나
    if (g.rushed && g.rushed.near) EV.finger.arm(0); else if (pinchable()) { g.pinch = true; EV.finger.arm(clock); } else EV.finger.arm(0); if (g.easy) A.slide(EV.EASY.close); else A.play("close", { vol: 1 }); if (!g.easy) jolt(.35); btn(false); navigator.vibrate && navigator.vibrate(14);
  }
  /**
   * 두고 온 괴물이 문을 침(화면팀 5). 문이 다 닫힌 뒤 부르고, 끝나면 바로 내려가면 됨. f 창 앞에 선 괴물
   * 0.5초 조용 → 0 손 · .8 반대 손 · 1.5초 이마(가장 셈, 등은 그때 한 번만 어두워짐), 붙은 채로 1.1초 → 내려가면 손이 유리를 긁으며 끌려 올라감. 그림과 자리는 js/bang.js
   */
  async function pound(f) {
    if (f.box) return wait(1.9);          // 상자에서 나온 손이 침(js/parcel.js 의 strike)
    const me = g, kind = f.kind, slam = (n) => (A.slam ? A.slam(n, 0, kind) : A.play("bang", { vol: soft ? .35 : .55 + n * .2, rate: .8 })), sd = f.x > 0 ? 1 : -1, big = EV.EASY.people[f.rig]; await both(EV.bang.ready(f)); if (g !== me || g.over) return; f.bang = null; const t0 = clock + .55; EV.bang.start(f, sd * -PANE(), t0, { scrape: (still) => { if (!still) A.play("t_drag", { vol: soft ? .35 : .8, rate: 1.2 }); wait(1.7).then(() => until(() => g !== me || !EV.marks.busy)).then(() => { if (g === me) EV.marks.wash(0, 1.3); }); } }); 
    for (const [n, t, k] of [[0, 0, .6], [1, .8, .8], [2, 1.5, 1]]) {
      const run = until(() => { const u = clock - t0; if (EV.bang.FIST && big && n < 2) { const q = Math.max(0, 1 - Math.abs(u - t) / .4); EV.fx.claw(f, q, clock); } return g !== me || u >= t; }); await run; if (g !== me || g.over) return;
      EV.door.hit(clock, k, { x: n < 2 ? (EV.bang.fist(f) ? -sd : sd) : 0, dim: n === 2 && !calm, soft }); EV.bang.hit(f, n, soft); slam(n); if (n === 2) wait(.17).then(() => { if (g === me) EV.door.hit(clock, .4, { x: sd, soft }); }); if (!soft && navigator.vibrate) navigator.vibrate(n === 2 ? 60 : 35);
    }
    f.palms = null; await wait(1.15);
  }
  EV.finger.on({ jam() { A.pinch ? A.pinch(0) : A.play("groan", { vol: .5, rate: 1.5 }); }, snap() { EV.door.hit(clock, .55); A.pinch ? A.pinch(1) : A.slam && A.slam(0, .35); if (navigator.vibrate) navigator.vibrate(40); }, land() { A.pinch ? A.pinch(2) : A.play("step2", { vol: .3, rate: 1.6 }); } });
  const jolt = (v) => { st.shake = Math.max(st.shake, soft ? (g && g.easy ? 0 : v * .4) : v); };

  /* ---------- 층마다의 장면 ---------- */
  const ACT = {
    async H() { const f = human(); if (f) await come(f); },
    async M(kind) { await come(monster(pick(kind.split("|")))); },
    async F() {                                                          // 사람 뒤에 붙어 오는 것
      const f = human(), m = person(pick(["gaunt", "wet", "grin"]), { human: false, kind: "follow" }); if (f) { m.speed = f.speed; m.x = f.x + (f.x > 0 ? -.3 : .3); m.tx = f.tx; m.y = f.y + g.gap; come(f); }
      await come(m);
    },
    async ceil() {                                                       // 깜빡 → 빈 복도 → 천장
      await wait(.5); await dark(.5); const f = { who: "spider", rig: "spider", kind: "spider", ceil: true, h: .62, x: 0, y: 12.6, step: 0, hold: true, glow: 2, ph: 0 }; st.figs.push(f); A.play("whisper", { vol: .5 });
      for (const y of [12.6, 9.6, 7, 4.8, 3, 1.5]) { f.y = y; f.x = rnd(-.25, .25); f.tilt = rnd(-.12, .12); A.play("step" + pick([1, 2, 3]), { vol: .5, rate: 1.7 }); if (await shutIn(g.beat * (y > 9 ? 1.35 : 1))) return; await dark(.17); if (g.shut) return; }
      f.ceil && caught("spider");
    },
    async statue() {                                                     // 깜빡일 때마다 가까워짐
      const f = person("wet", { human: false, kind: "statue", hold: true, step: 0, x: 0, y: 14 }); f.on = false; st.figs.push(f); A.play("breath", { vol: .7 });
      for (const y of [14, 10.4, 7.2, 4.5, 2.4, .9]) { f.y = y; f.tilt = (14 - y) * .045; if (await shutIn(g.beat)) return; await dark(.17); if (g.shut) return; }
      caught("statue");
    },
    async dark() {                                                       // 먼 등부터 꺼짐
      await wait(.9); A.play("groan", { vol: .7 });
      for (let i = 1; i <= 5; i++) { if (await shutIn(i === 1 ? .9 : g.beat * 1.15)) return; off = i; A.play("zap", { vol: .3 + i * .13 }); A.play("bang", { vol: .1 + i * .1, rate: .7 }); }
      if (await shutIn(.45)) return; caught("dark");
    },
    async four() {                                                       // 멀쩡해 보이는 주민이 부탁함
      const f = person(mask(), { human: false, kind: "four" }); say("4층", "기다려요! 저도 태워 주세요. 저 사람이에요."); await come(f);
    },
  };
  const shutIn = async (s) => { const t = clock + s; await until(() => g.shut || g.over || clock >= t); return g.shut || g.over; };

  const look = (o) => { st.hall = o.hall || "h01"; st.tint = o.tint || [1, 1, 1]; };
  /** 한 층. 문이 닫힐 때까지 */
  async function floor(o) {
    g.speed = o.speed * g.rush; g.gap = 2.5; g.beat = 1.05 / g.rush; g.bad = (Math.random() * 5) | 0; g.over = false; off = 0; st.figs = []; look(o); g.now = o;
    A.play("ding", { vol: .8 }); await wait(.55); await openDoor(); if (g.over) return;
    const before = g.used.length;
    for (let i = 0; i < o.acts.length && !g.shut && !g.over; i++) {
      if (i) await shutIn(rnd(.5, 1)); if (g.shut || g.over) break;
      const [k, a] = o.acts[i].split(":"); await ACT[k](a);
    }
    if (g.over) return;
    if (!g.shut) { hint("문을 닫아 주세요"); await shutIn(4.5); hint(""); if (!g.shut) closeDoor(); }
    await until(() => st.door <= 0 || g.over); if (g.over) return;
    st.figs.filter((f) => f.y > 0).forEach((f) => blocked(f)); hint(""); say();
    const gone = g.used.slice(before).filter((h) => !g.aboard.includes(h));
    /* 문을 일찍 닫아 아예 나오지 못한 주민도 두고 온 것으로 셈 */
    let want = o.acts.filter((x) => x === "H" || x === "F").length - (g.used.length - before);
    while (want-- > 0) { const [h] = free(); if (!h) break; g.used.push(h); gone.push(h); }
    gone.forEach((h) => g.left.push(h)); off = 0;
    if (gone.length) { say("", gone.length > 1 ? `문밖에서 ${gone.length}명이 문을 두드려요` : `문밖에서 ${EV.PEOPLE[gone[0]][0]} 목소리가 들려요`); [0, .35, .7].forEach((t) => A.play("bang", { vol: .4, rate: 1.4, at: .5 + t, lp: 700 })); }
  }

  /* ---------- 보통(첫 난이도) ---------- */
  /** 괴물이 탐: 정해진 번째면 끝, 아니면 불이 나갔다 들어오고 알아보는 법을 알려 줌 */
  EV.jump.sound = (k) => { if (k === "hair") return A.shroud && A.shroud("ride"); if (A.jump) A.jump(k); }; EV.maw.sound = (k, n, who) => { if (k === "open") A.maw && A.maw(); else { A.gore && A.gore(n > 1, who); } };          // 문짝의 자국은 문이 다 열려 안 보일 때 fx.js 가 더함(함께 탄 주민의 비친 얼굴에 피가 겹치지 않게)
  /** 덮친 것을 두드려 몰아냄(js/fight.js). 몰아내면 문이 쾅 닫히고 생명력 한 칸이 줄어 true, 못 몰아내면 false(부른 쪽이 끝냄). o.f 걸어 들어온 몸 · o.h 문틀에 붙은 것(st.hang) · o.snd 덮치는 소리(없으면 소리 없이) */
  async function fight(o) {
    const me = g, F = EV.EASY.fight, { f, h } = o, x = Math.min(F.n.length, g.miss) - 1, unlit = f && f.rig === "doyun", novice = !localStorage.getItem("ev.fought"), gone = () => g !== me || g.over; g.fight = true; btn(false); hint(""); say(); g.idle = 0; g.nag = false; if (g.duo) { unpress(); g.halved = false; } EV.finger.arm(0); if (!h) st.hang = null; st.near = null;
    if (soft) o.snd && A.bad(1, false, true, o.snd); else { o.snd && A.pounce(o.snd); jolt(1.2); navigator.vibrate && navigator.vibrate([90, 40, 120]); } if (h && h.kind !== "limbs") document.body.classList.add("is-hang"); if (f) { g.dark = true; blink = 1; st.cab = unlit ? .1 : .62; }          // 걸어 들어온 몸: 복도 불이 나가고 얼굴만 떠 보임(콜린스 「얼굴만 하얗게 보이는 연출은 완전 좋아」). 팔을 들면 이음매가 벌어지므로 들지 않음. 학생 모습은 불이 다 나간 채로
    if (f) { f.wear = f.path = f.exit = f.rush = f.cut = f.snuff = f.tilt = null; f.free = f.hold = f.on = true; f.rv = 1; f.run = f.crouch = f.leap = 0; f.dimmed = null; f.y1 = f.y; }
    const m = EV.mash.on({ cue: { wait: novice ? .1 : .45, at: () => (h && h.kind === "limbs" ? EV.limbs.at(S.HW) : h ? [[-.42, 1.02], [.42, 1.2]] : [[-.36, 1.16], [.4, 1.3]]).map((p) => toScreen(...p)) }, n: Math.max(4, Math.round((novice ? F.easy : F.n[x]) * (soft ? F.soft : 1) * (g.duo ? DU.mash : 1))), each: g.duo ? DU.share : 0, sec: F.sec + (novice ? F.first : 0), hit(m) { A.clap && A.clap(m.c % 2, soft); if (m.c % 3 === 0 && A.strain) A.strain(m.q); jolt(.35); navigator.vibrate && navigator.vibrate(18); }, nudge() { A.strain && A.strain(.2); } }); let was = clock;
    await until(() => { const dt = Math.min(.05, clock - was); was = clock; if (gone()) return true;
      if (f) { const to = -.8 + .55 * m.q + .13 * m.kick - (soft ? 0 : .06 * (1 - m.left)); f.y += (to - f.y) * Math.min(1, dt * 18); f.x += ((soft ? 0 : .012 * Math.sin(m.t * 43)) + .05 * m.kick * (m.c % 2 ? 1 : -1) + (f.aim || 0) - f.x) * Math.min(1, dt * 18); f.amp = f.armF = f.fade = f.clear = 0; f.turn = 1; f.grim = 1; f.tilt = soft || f.kind === "gasp" ? 0 : .1 * Math.sin(m.t * 5) + .16 * m.kick * (m.c % 2 ? -1 : 1); }
      else { h.near = m.t < .08 ? 1 : m.t < .16 ? 2 : m.q > .8 ? 1 : m.q > .4 || m.kick > .75 ? 2 : 3; const s = m.c % 2 ? 1 : -1; h.kx = Math.round(s * 9 * m.kick + (soft ? 0 : 1.6 * Math.sin(m.t * 47))); h.kz = Math.round(13 * m.kick); }
      return m.done; });
    EV.mash.off(); if (h) h.kx = h.kz = 0; if (gone()) { document.body.classList.remove("is-hang"); return true; }
    if (!m.won) { g.fight = false; return false; }
    localStorage.setItem("ev.fought", "1"); if (h && h.kind === "limbs") h.let = clock; g.slam = g.shut = st.closing = true; g.won = true; g.rushed = null; doorTo = 0; A.slam(soft ? 0 : 2, 0, "slide"); jolt(1); navigator.vibrate && navigator.vibrate([60, 30, 40]);
    const y0 = f && f.y, x0 = f && f.x, X = f && paneOf(f), t0 = clock; await until(() => { const q = Math.min(1, (clock - t0) / .16); if (f) { f.x = x0 + (X - x0) * q; f.y = y0 + (.5 - y0) * q; f.grim = 1; } return g !== me || q >= 1 && st.door <= 0; }); if (g !== me) return true;
    document.body.classList.remove("is-hang"); if (h && h.kind === "limbs") h.n = 3; else if (h) st.hang = null; if (f) { g.dark = false; blink = 0; st.cab = 1; f.tilt = 0; f.done = "out"; f.fought = true; f.x = X; f.amp = f.armF = f.lean = 0; } EV.door.hit(clock, 1, { soft }); A.hush && A.hush(2.4);
    wound(); g.mon = null; g.pane = true; await wait(1.1); if (g === me) g.fight = false; return true;
  }
  function taken(f) { if (f.kind === "bend") { const me = g; drop(f); f.hold = true; seized(g, st.hang = { kind: "bend", soft }, TN.bend, "bend", "back").then(() => { if (g === me && !g.over) { f.done = "out"; f.fought = true; } }); return; } if (g.acts && g.acts.with) st.figs.forEach((x) => { if (x !== f && x.kind && !x.human && !x.done) { x.hold = true; x.amp = x.run = 0; } });          // 앞의 것을 몰아내는 동안 뒤의 것까지 들어오지 않음
    g.miss++; g.tailed = f.tail ? f.kind : null; if (g.miss < EV.EASY.miss && !f.over && !f.horde) { fight({ f, snd: f.kind }).then((won) => { if (won) return; f.hold = false; seize(f); }); return; } g.mon = [f.base || f.who, f.rig]; const leap = EV.EASY.pounce || (!soft && EV.pounce.own(f)); if (f.sure) return leap ? pounce(f) : seize(f); const max = EV.EASY.miss, end = g.miss >= max, plain = soft || f.rig === "doyun" || f.over; if (end && (f.rig === "doyun" || (plain && !EV.EASY.pounce))) return caught(f.kind); if (EV.EASY.pounce ? end || f.turned != null : f.turned != null || f.kind === "shade" || f.kind === "white" || /^dk/.test(f.kind) || NEW3[f.kind]) return leap ? pounce(f) : seize(f); f.done = "bad";
    if (g.miss >= max - 1 && !f.over) { f.mir = true; f.human = true; g.mir = { who: f.who, rig: f.rig, kind: f.kind, maw: plain ? 0 : end ? (max > 1 ? 2 : 3) : 1 }; if (end) closeDoor(); }          // 마지막 하나 전과 마지막: 조용히 탐 → 내려가는 동안 유리에 비친 입(maw.js). 학생 모습 · 덜 놀라게는 얼굴만 바뀜
    else { count(); f.on = false; } }
  /** 이미 괴물 모습으로 코앞에 온 것을 태움: 정적 없이 피가 튀고 암전, 바로 결과(덮치는 장면이 정해질 때까지) */
  async function seize(f) { if (g.over) return; const me = g; g.over = true; f.done = "bad"; f.hold = true; f.amp = f.run = 0; f.y = Math.max(f.y, .04); btn(false); hint(""); say(); document.body.classList.remove("is-ride"); A.quiet(); A.bgm(false); if (f.kind === "crawl" && !soft) { await surge(f); if (g !== me) return; } if (f.kind === "back" && !soft) { await barge(f); if (g !== me) return; } await gore(2, f); if (g !== me) return; st.figs = []; blink = 0; lose(f.kind); }
  /** 등을 보인 주민을 막지 못한 뒤: 문턱에서 서지 않고 뛰던 그대로 승강기 안, 코앞까지 들어옴(콜린스 「엘베 앞에서 제발 멈추지마」) */
  async function barge(f) {
    const me = g, t0 = clock, y0 = f.y, T = .62, to = -1.22; f.path = null; f.rv = 1; f.step = 0; st.door = 1; doorTo = 1;
    await until(() => { if (g !== me) return true; const u = Math.min(1, (clock - t0) / T), w = (y0 - (f.y = y0 + (to - y0) * (u * .8 + u * u * .2))) / .54, i = Math.floor(w); f.who = f.rig + "-r2" + (i % 2 ? "b" : "a"); f.turn = 1; f.lift = .045 * Math.sin(Math.PI * (w - i)) * (1 - u); f.x += (0 - f.x) * .2; f.lean = 0; if (i !== f.n) { f.n = i; EV.turn.foot(f); } return u >= 1; });
  }
  /** 낮게 달려오는 주민을 막지 못한 뒤에만: 문턱에서 화면 아래로 쑥 꺼짐 → 아무것도 없는 .15초 → 얼굴이 화면 가득 솟음(연구팀 17). 덜 놀라게는 없음 */
  async function surge(f) {
    const me = g, T = { sink: .15, gone: .16, up: .1, hold: .42 }, t0 = clock, y0 = f.y; f.path = null; f.palms = null; f.leap = 1; let hit = false; st.door = 1; doorTo = 1;
    await until(() => { const u = clock - t0; if (g !== me) return true;
      if (u < T.sink) { const q = u / T.sink; f.y = y0 - (y0 + .35) * q; f.sink = 2.4 * q * q; return false; }
      const e = u - T.sink - T.gone; f.x = 0; f.y = -1.42; f.rv = 1; f.glow = 1.15; if (e < 0) { f.rise = -9; return false; }
      if (!hit) { hit = true; jolt(1.4); A.slam && A.slam(1, 0, f.kind); }
      const q = Math.min(1, e / T.up), o = 1 - (1 - q) ** 3, s = Math.max(0, 1 - e / .4); f.rise = -.3 + 1.2 * o + .05 * Math.exp(-e * 9) * Math.sin(e * 38); f.x = .018 * s * Math.sin(e * 97); f.y = -1.4 - .09 * Math.min(1, e / (T.up + T.hold)); return e >= T.up + T.hold; });
  }
  /** 마지막 괴물을 태움(또는 문을 빼앗김): 정적 → 등이 나감 → 덮침 → 그대로 검붉게 멈춘 화면이 결과의 배경이 됨(js/pounce.js) */
  async function pounce(f) {
    if (g.over) return; const me = g, P = EV.pounce, T = P.T, turned = f.turned != null || f.sure || f.kind === "white", o = { kind: f.kind === "dup" && f.rig === "granny" ? "back" : f.kind, who: f.base || f.who, rig: f.rig, soft }, gone = () => g !== me; g.over = true; f.done = "bad"; f.hold = true; f.on = false; f.amp = f.run = 0; f.y = Math.max(f.y, .04); btn(false); hint(""); say(); document.body.classList.remove("is-ride"); A.quiet(); A.bgm(false); st.shake = 0; const load = both(Promise.resolve(P.ready(o)));
    const own = !soft && P.own(f); if (own) { blink = 1; st.cab = .05; if (A.pounce) A.pounce(f.kind, "leap"); await wait(P.LOOK[f.kind].T.dark); if (gone()) return; }          // 문턱을 넘은 뒤 등이 한 번 나감
    if (!turned && !own) { await wait(T.hush); if (gone()) return; } if (!turned && !own && !(P.LOOK[f.kind] || {}).act) { if (!calm) { blink = 1; st.cab = .05; } A.cut ? A.cut(T.dark) : A.play("zap", { vol: .55 }); await wait(T.dark); }          // 문 앞에서 변한 것(turn.js)은 이미 코앞에 서 있으므로 정적 · 암전 없이 바로
    await load; if (gone()) return; drop(f); blink = 0; st.cab = soft ? .4 : .8;
    if (!soft && !own && A.pounce && A.pounce.length > 1) A.pounce(f.kind, "leap"); P.start(Object.assign(o, { t: clock, onHit() { if (soft) return A.bad(g.miss, true, true, f.kind); (A.pounce || ((k) => A.gore(true, k)))(f.kind); jolt(1.2); navigator.vibrate && navigator.vibrate([90, 40, 220]); }, onRed() { st.cab = 0; blink = 1; } }));
    const tap = () => { if (!me.duo) P.skip(clock); }; addEventListener("pointerdown", tap); addEventListener("keydown", tap); await until(() => gone() || P.done(clock)); removeEventListener("pointerdown", tap); removeEventListener("keydown", tap); if (gone()) return P.clear(); st.figs = []; blink = 0; lose(f.kind);
  }
  /** 태운 괴물: 피가 튀고 0.3초 안에 암전, 불이 돌아오면 문짝에 자국만. 누가 다쳤는지는 보이지 않음. 덜 놀라게: 튀는 것 없이 암전만 */
  async function gore(k, f) {
    const me = g; if (soft) A.bad(g.miss, k > 1, true, f && f.kind); else { k > 1 && f && f.kind && A.pounce ? A.pounce(f.kind) : A.gore(k > 1, f && f.kind); st.spray = { t: clock, k }; jolt(k > 1 ? 1.2 : .8); navigator.vibrate && navigator.vibrate(k > 1 ? [60, 40, 160] : 60); await wait(.28); if (g !== me) return; }
    blink = 1; st.cab = 0; st.spray = null; if (f) drop(f); if (!soft) { st.blood = Math.min(3, (st.blood || 0) + 1); for (const s of ["L", "R"]) EV.marks.add("blood", { side: s, x: s === "L" ? .7 : .35, y: s === "L" ? .5 : .35, k: 1.1 }); } await wait(k > 1 ? 1.9 : 1.3); if (g !== me || k > 1) return; blink = 0; st.cab = 1;
  }
  const ruleOf = (k) => { const n = g && g.tailed === k ? 11 : EV.EASY.tell[k][1]; return typeof n === "string" ? n : EV.EASY.rules[n - 1]; };
  /** 수칙은 문장마다 줄을 바꿈 */
  const lines = (t) => esc(t).replace(/\. /g, ".<br>");
  const rulesHtml = (btn) => `<div class="paper"><p class="paper__k">월하맨션 관리실</p><h2>야간 근무 수칙</h2><ol>${EV.EASY.rules.map((t) => `<li>${lines(t)}</li>`).join("")}</ol><p class="paper__w">${esc(EV.EASY.warn)}</p><div class="paper__b">${btn}</div></div>`;
  /** 천장의 이웃: 기어 오다 멈추기를 되풀이. 문턱까지 걸리는 시간은 다른 사람과 같음 */
  function crawl(from) {
    const E = EV.EASY, P = .78, B = .44, near = E.near * (g.near || 1), R = E.start - 4.5, a = R * near / 4.5 / g.far, w = (t) => { const i = Math.floor(t / P), q = Math.min(1, (t - i * P) / B); return (i + q * q * (3 - 2 * q)) * P; }, t0 = from ? (E.start - from) * a / R : 0;
    return (t) => { const u = t0 + w(t); return { y: u < a ? E.start - R * u / a : 4.5 * (1 - (u - a) / near) - .05, ph: Math.floor(t / P) / 2 + .25, amp: Math.max(0, Math.sin(Math.PI * Math.min(1, (t % P) / B))), done: false }; };
  }
  const nearT = () => EV.EASY.near * (g.near || 1);
  function easyMonster(k) {
    if (EV.tale.list.includes(k)) return person(k, Object.assign({ human: false, step: null }, EV.tale.make(k, { i: g.i || 0, near: nearT(), far: (EV.EASY.time - EV.EASY.near) * g.near })));          // 세계 귀신 셋(js/tale.js)
    const m = { human: false, kind: k, step: null }, old = g.aboard.filter((h) => EV.twin.WHO.includes(h)), new0 = old.filter((h) => h !== g.dupe), d = old.length ? pick(new0.length ? new0 : old) : null; if (k === "dup") g.dupe = d;      // 학생 · 할머니 · 할아버지 · 경비원 모습의 괴물은 없음(콜린스)
    /* 새 괴물(캐릭터팀 3 · 4): 등이 꺼졌다 켜진 자리에서 시작. gait(시작 자리) 를 f.path 로 */
    const N3 = { rope: [2.2, (y) => EV.gait.haul({ from: y || 3.2 }), .7], sliver: [2, (y) => EV.gait.reed({ from: y || 3.6 })], crawl: [.95, (y) => EV.gait.dash({ from: y || 5 })] }[k]; if (N3) return person(k, Object.assign(m, { h: N3[0], x: 0, tx: 0, gait: N3[1], at: { rope: 3.2, sliver: 3.6 }[k], heavy: N3[2] }));
    if (k === "hand") return person("walker", Object.assign(m, { pet: "hand", wear: true, tx: 0, style: { arms: .35 } })); if (k === "ceil") return person("ceil", Object.assign(m, { x: rnd(-.12, .12), over: true, ceil: true, glow: 1.7, path: crawl() }));
    if (k === "hat") return person("hat", Object.assign(m, { duck: "hat-x", x: 0, tx: 0 }));          // 모자 쓴 길쭉한 여자의 귀신(캐릭터팀 13). 허리를 숙일 때까지 진짜(H:hat)와 똑같고, 단서는 챙 밑의 뒤집힌 얼굴 하나
    if (k === "white") return person("park", Object.assign(m, { kind: "white", h: 1.72, x: 0, tx: 0 }));          // 눈이 뒤집힌 남자(44): 언제나 다리부터 보임(js/red.js legs). 그림은 거기서 바꿈
    if (EV.held.SPEC[k]) return EV.held.make(person(k, Object.assign(m, { h: EV.held.SPEC[k].h, x: -.05, tx: -.08 })), k);          // arm 가방 대신 사람 팔 · case 여행 가방 속의 손가락(캐릭터팀 14)
    if (k === "parcel") return EV.parcel.make(person("parcel", Object.assign(m, { x: .1, tx: 0 })));          // 상자에 든 것이 튀어나오는 택배 기사(캐릭터팀 14). 단서는 상자의 들썩임
    if (k === "carry") return person("carry", Object.assign(m, { wear: true, x: 0, tx: 0 }));          // 업힌 친구(캐릭터팀 6): 업힌 사람이 고개를 들고 웃으며 빨라짐. 진짜(H:carry)는 끝까지 자고 있음
    if (k === "shade") return person("shade", Object.assign(m, { h: 1.76, x: 0, tx: 0 }));
    if (k === "grin" || (k === "dup" && !d)) return person("grin-calm", Object.assign(m, { kind: "grin", h: 1.72, tx: 0 })); if (k === "big") return person("cello-x", Object.assign(m, { h: 2.6, x: 0, tx: 0, sil: true, heavy: .55, gait: () => EV.gait.tall({ from: EV.EASY.start, near: nearT() * 1.25 }) })); if (k === "smile") return person("guard", Object.assign(m, { wear: true, who: "guard-x", gait: (y) => EV.gait.grin({ who: "guard-x", from: y || EV.EASY.start, stare: y && y < 3 ? 0 : .75, near: nearT(), far: (EV.EASY.time - EV.EASY.near) * g.near }) }));
    if (k === "bend") return person("bend", Object.assign(m, { h: 1.74, slow: true, x: rnd(-.2, .2), tx: 0 }));          // 천장을 보며 걸어오다가 걸으면서 뒤로 꺾임(js/fold.js)
    if (k === "mask") return person("mask", Object.assign(m, { h: 1.66, wear: true, x: 0, tx: 0, speed: Math.min(g.speed * .78, 1.2) }));          // 흰 마스크를 쓴 회사원(캐릭터팀 11). 단서는 마스크 한쪽 끝의 얼룩, 문 앞에서 마스크를 내림
    if (k === "nunas") return person("nun-p", Object.assign(m, { h: EV.PEOPLE.nun[1], wear: true, tx: 0, style: { arms: 0, sway: .25, head: 0 } }));          // 주민인 척하는 수녀(캐릭터팀 6). 단서는 소매 속에 든 손. 오면서 눈이 빔
    if (k === "feign") return person("feign", Object.assign(m, { h: EV.PEOPLE.mover[1], wear: true }));          // 사람인 척하다 달려드는 좀비(js/feign.js). 단서는 입가의 피
    if (k === "echo") return person("mover", Object.assign(m, { wear: true, x: .2, tx: .2 }));          // 앞사람 뒤에 붙어 발까지 똑같이 걷는 청년(기획팀 1, plan/첫판_네가지.md)
    if (k === "gasp") return person("gasp", Object.assign(m, { h: 1.74, x: .03, tx: .03, style: { arms: 0, sway: .8, bob: .9 } })); if (k === "drag") return person("drag-drop", Object.assign(m, { kind: "drag", h: 1.45, x: .05, tx: 0, step: 0 }));
    if (k === "dart") return person("dart", Object.assign(m, { h: 1.76, sure: true }));
    if (k === "blink") return person("blink", Object.assign(m, { h: 1.64, x: 0, tx: 0 }));
    if (/^twin-/.test(k)) { const h = k.slice(5), B = EV.back; return person(h, Object.assign(m, { kind: "twin", twin: true, wear: true, face: B.FACE[h], bangAs: EV.bang.LOOK[B.LOOK[h]] })); }          // 똑같은 두 사람 가운데 가짜(js/twin.js)
    if (/^ret-/.test(k)) { const h = k.slice(4), B = EV.back; return person(h, Object.assign(m, { kind: "ret", wear: true, face: B.FACE[h], bangAs: EV.bang.LOOK[B.LOOK[h]] })); }          // 두고 온 사람이 돌아옴(js/back.js)
    if (k === "dup") return person((g.first && ["jogger", "hood", "park"].find((h) => old.includes(h))) || d, Object.assign(m, { wear: true, face: EV.back.FACE[d] })); if (k === "back") return person("miss", Object.assign(m, { wear: true, who: "miss-w", h: 1.63, style: { face: -1 } })); if (k === "slide") return person("guard", Object.assign(m, { step: 0 }));
    return person("park", Object.assign(m, { who: "park-x", kind: "noface", style: { arms: 0, sway: .2, head: 0 } }));
  }
  /** 고개가 꺾인 주민(캐릭터팀 3, motion/src/k.js): 4.2m 에서 고개가 툭 → 웃는 얼굴. 멈추지 않고 걸어오면서(콜린스 「엘베 앞에서 제발 멈추지마」) */
  function snap(f, dt) {
    const W = EV.turn.walks(f); EV.turn.slower(f, dt); if (f.nk == null && f.y > Math.min(W ? EV.turn.spot(f) : 6, f.speed * EV.vary.gait(f) * (2.4 + (f.vl || 0)))) return; if (f.nk == null) { if (W) { f.vv = f.speed * EV.vary.gait(f); EV.turn.brake(f); } f.nk = 0; f.tw = 0; f.tilt = 0; A.neck && A.neck(f.y, f.x); } f.nk += dt; const goal = f.y < .9 ? 1.6 : 1.12;
    for (let i = 0; i < 6; i++) { f.tw += ((goal - f.tilt) * 420 - f.tw * 17) * dt / 6; f.tilt += f.tw * dt / 6; }
    if (f.nk > .08 && f.who === "grin-calm") { f.who = f.rig = "grin-wide"; f.style = { arms: .35 }; }
  }
  /** 캄캄한 복도 끝에 윤곽만 서 있다가 걸어오거나(sil) 뛰어옴(run) */
  async function darkStart(f, how) {
    const me = g; f.sil = f.hold = true; f.amp = 0;
    await shutIn(rnd(...EV.EASY.stand)); if (g !== me || g.over) return; f.hold = false; f.go = .05; if (how !== "run") return;
    if (soft) { f.far = 1.9; f.speed = 4.5 / EV.EASY.near / g.near; } else { f.jog = true; f.path = WALK.path({ mode: "through", from: f.y, to: f.human ? -1.36 : -.3, speed: EV.EASY.jog.v }); }     // 덜 놀라게: 같은 시간에 빠른 걸음으로
  }
  /** 떼 사이로 도망쳐 뛰어오는 주민. 어둡게 기다리지 않고 복도 끝에서 바로 뛰어옴 */
  function fleeStart(f) { f.y = 12; f.x = pick([-.3, .3]); if (soft) { f.far = 1.9; f.speed = 4.5 / EV.EASY.near / g.near; } else { f.jog = true; f.path = WALK.path({ mode: "through", from: f.y, to: -1.36, speed: EV.EASY.jog.v }); } }
  /** 새 괴물 셋(29 정비공 · 30 눌린 주민 · 31 달려오는 주민): 한눈에 괴물이라 걸어오지 않고, 빈 복도의 등이 꺼졌다 켜지면 앞에 서 있음. 문은 늘 한 번 잡음. 값은 A.grip 의 이름 */
  const NEW3 = { rope: "wrench", sliver: "squash", crawl: "dash" };
  async function popDark(f) {
    const me = g; f.on = false; f.hold = true; if (f.kind === "rope" && A.haul) { A.haul(9); wait(.75).then(() => g === me && !g.shut && !g.over && A.haul(6.5)); } else A.step(9, { x: 0, shoe: "slip" }); if (await shutIn(1.3)) return false;
    const d = calm ? 1 : .6; g.dark = true; blink = 1; A.cut ? A.cut(d) : 0; if (!calm) st.cab = .3; await wait(d); if (g !== me) return false; g.dark = false; blink = 0; if (g.over) return false; st.cab = 1; if (g.shut) return false;
    f.hold = false; { const p = f.gait(f.at), q = TN.fair; f.path = (t) => p(t / q); } f.pt = 0; f.y = f.path(0).y; f.far = 1; f.born = null; return true;
  }
  /** 낮게 달려오는 주민이 옆문을 박차고 나옴(M:crawl:popside). 손잡이가 덜컹 → 문이 벌컥 → 나온 때부터 문턱까지 tense.burst 초. 복도 가운데로 꺾어 들어오며 멈추지 않고 달려옴 */
  async function sideBurst(f) {
    const me = g, gone = () => g !== me || g.over || g.shut; f.on = true; f.hold = true; f.rv = 1; f.born = null; f.x = 9; await shutIn(lull(rnd(...TN.pop.wait), TN.pop.long)); if (gone()) return;
    const c = popClue("popside"), d = c.d; f.y = d.y; await until(() => clock - c.t0 >= c.sec || gone()); if (gone()) return; f.door = d; await wait(.05); if (A.burst) A.burst("door", d.y, d.s, soft); jolt(.8);
    const out = soft ? .5 : .3, run = EV.gait.dash({ from: d.y, time: TN.burst * EV.EASY.quick * (soft ? 1.3 : 1), burst: 1 }), wall = d.s * (S.WALL + .55 / S.KX); f.hold = false; f.go = 1; f.pt = 0; f.tx = 0;
    f.path = (t) => { const q = Math.min(1, t / out), e = 1 - (1 - q) ** 2, p = run(t); f.x = wall * (1 - e); f.lean = -d.s * .12 * (1 - e); if (Math.abs(f.x) < S.WALL - .3) f.door = null; return p; };
  }
  const LURK = (x) => /^[MS]:dart|^H:\w+:lurk$/.test(x || ""), DARK = (x) => /:(sil|run)$|^M:big(?!.*:pop)/.test(x), ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /* 옆문(화면팀 4 의 시간표). 시민과 괴물이 같은 문 · 같은 시간으로 나옴. 문은 st.doors, 각도는 d.f(지난 초) */
  const rattle = (t) => t < 0 || t > .7 ? 0 : .05 * Math.max(0, Math.sin(t * Math.PI / .22)) * (t < .22 || t > .44 ? 1 : 0);
  const swing = (t, sec, to) => { const q = Math.max(0, Math.min(1, t / sec)); return to * (q < .3 ? .16 * ss(q / .3) : .16 + .84 * ss((q - .3) / .7)); };
  const sideDoor = (n, f) => { let [s] = EV.EASY.doors[n]; if (!S.doors(st.hall).includes(s < 0 ? "L" : "R")) s = -s; const { y, h } = S.side, d = { s, y, h, a: 0, t: clock, f }; st.doors = (st.doors || []).filter((o) => o.y !== y || o.s !== s).concat(d); return d; };
  /** 손잡이가 덜컹 → 1.2초 뒤 문이 열림 → 나와서 이쪽으로 돌아섬 → 걸어옴 */
  /** 문 바로 옆에 숨어 있다가 얼굴부터 튀어나옴(기획팀 3, 콜린스 「대놓고 귀신 괴물은 갑자기 튀어나와야함」). 층 목록에 M:이름:pop
   *  빈 복도로 wait 초 → 문틀에 손끝이 걸림(clue 초) → out 초 만에 문 한가운데로 → hold 초 노려봄 → go 초에 문턱을 넘음. out 부터 go 까지가 누를 수 있는 시간. 값은 data.js 의 tense.pop */
  async function popStart(f, how = "pop") {
    const me = g, P = TN.pop, leash = f.pet === "hand"; if (leash) f.wear = false; const y0 = leash ? 1.9 : .8, tall = f.h > 1.95; if (how === "popceil" && !f.over) how = "pop"; if (how === "popside" && (S.flat(st.hall) || !S.doors(st.hall))) how = "pop";
    f.pop = true; f.hold = true; f.sil = false; f.rv = 1; f.tx = 0; f.amp = 0; f.born = null; f.y = y0; f.x = 9; f.drop = how === "popceil" ? -1.2 : 0; if (f.kind === "grin") { f.who = f.rig = "grin-wide"; f.style = { arms: .35 }; }
    await shutIn(g.first ? rnd(...P.wait) : lull(0, how === "pop" ? P.clue : P.long)); const gone = () => g !== me || g.over || g.shut; if (gone()) return;
    const spot = { pop: "frame", popside: "door", popceil: "ceil", poplamp: "lamp" }[how], c = popClue(how, leash ? "near" : null), s = c.s, side = c.d; f.x = how === "popceil" ? 0 : s * (tall ? 2.8 : 1.6); await until(() => { c.tick(clock - c.t0); return clock - c.t0 >= c.sec || gone(); }); if (gone()) return c.end();
    if (nearOf(f)) return nearPop(f, c, how);
    if (side) { f.door = side; await wait(.05); }
    c.end(); if (A.burst) A.burst(spot, side ? side.y : y0, side ? side.s : 0, soft); else { soft ? A.slam(0, .1, f.kind) : A.jump("face"); if (side) A.side("open", side.y, side.s); } jolt(1);
    const out = (soft ? .5 : P.out) * (side ? 2.4 : 1), go = P.go * (soft ? 1.35 : 1) * (tall ? 1.5 : 1), near = leash ? .1 : soft ? .3 : tall ? .35 : 1.8;          // 목줄 끝의 손은 얼굴이 아니라 줄 끝이 보여야 하므로 멀찍이 튀어나옴
   
    f.hold = false; f.go = 1; f.pt = 0; f.path = (t) => {
      const u = Math.min(1, t / out), e = 1 - (1 - u) ** 3, q = Math.max(0, t - out - P.hold) / go, r = Math.min(1, q), w = Math.max(0, 1 - Math.max(0, t - out) / .3), shake = soft ? 0 : .012 * Math.sin(t * 47) * w; let y = y0 - (y0 + .05) * q * q;
      f.loom = (near - (near > 1 ? .3 : 0) * r + (near > 1 ? .45 : 0) * w * w) * e; f.x = shake; f.lean = 0; f.tilt = tall ? 0 : s * (f.kind === "noface" ? .09 : f.kind === "sliver" ? .16 : .5 - .2 * r);
      if (how === "pop") { f.x += s * (1.5 * (1 - e) + (soft ? 0 : .08 * e * (1 - r)) - .05 * Math.sin(u * 3.1)); f.lean = -s * .16 * (1 - q) * (1 - .6 * e); }
      else if (side) { const a = s * (S.WALL + .55 / S.KX); f.x += a * (1 - Math.min(1, e * 1.25)); y += (side.y - y0) * (1 - e); f.loom *= e * e; f.lean = -s * .2 * (1 - e); if (Math.abs(f.x) < S.WALL - .3) f.door = null; }
      else if (how === "popceil") { f.x = shake; f.drop = -.45 * r * r + P.drop * (e + .22 * Math.sin(Math.min(1, Math.max(0, t - out) / .3) * 3.1) * w) - 1.1 * (1 - e); }
      return { y, ph: .12 + q * .9, amp: q > 0 ? .7 : .25, run: side && u < 1 ? 1 : q > 0 ? .4 : 0, fast: 1, crouch: .05 * e, armF: tall || leash ? 0 : .95 * e, breath: 0, state: "pop", done: false };
    };
  }
  /** 코앞 그림(img/near/이름.webp, 9:16, 문 너비를 채움)으로 튀어나오기. 콜린스 「튀어나오는건 좀 더 정교하게 해봐. 섬뜩한 이미지가 꼭 필요해여기선」.
      단서가 그침 → 아무 일 없는 빈 순간 → 단서의 반대편에서 두 장 만에 코앞 → 완전히 멈춤 → 등이 뚝 꺼졌다 켜지면 없고, 두 걸음 앞에 서 있던 괴물이 들어옴. 키우거나 마디로 자르지 않음. 그림이 없는 괴물은 예전 움직임(popStart) */
  const nearOf = (f) => S.near(f.kind) ? f.kind : null;
  async function nearPop(f, c, how) {
    const me = g, N = TN.card, gone = () => g !== me || g.over || g.shut; c.end(); if (c.d) c.d.f = () => 0; A.still && A.still(true); f.y = 3; f.x = 9; f.clear = 1; f.veil = true;
    if (await shutIn(rnd(...N.empty)) || gone()) return; if (await nearShow(f, c.s, how === "poplamp" ? "lamp" : how === "popceil" ? "ceil" : "frame")) return;
    f.veil = false; f.clear = 0; f.x = f.tx = 0; f.y = N.at; f.drop = 0; f.turn = 1; f.step = 1; f.rv = .5; if (await shutIn(soft ? .8 : N.stand) || gone()) return; f.hold = false; f.go = 1; f.pt = 0; const T = N.come * (soft ? 1.4 : 1);
    f.path = (t) => { const u = t / T, d = (N.at + .05) * (.3 * u + .7 * u * u); f.rv = Math.min(1, .5 + u); f.loom = .5 * Math.max(0, u - .6) * 2; return { y: N.at - d, ph: .25 + d / 1.7, amp: 1, run: .8, fast: 1, crouch: .05, armF: 0, breath: 0, state: "pop", done: false }; };
  }
  /** 코앞 그림 한 번. s = 단서가 있던 쪽(그 반대편에서 들어옴). 멈춘 사이에 문을 닫으면 닫힌 문에 쿵 부딪히고 어둠. 돌려주는 값: 문이 닫혔으면 true */
  async function nearShow(f, s, spot) {
    const me = g, N = TN.card, n = nearOf(f), I = N.cut[n] || {}, up = I.from === "up", low = I.from === "down", flat = I.from === "none", side = -s, slow = soft ? 5 : 1, F = st.near = { n, x: 0, z: 0, k: 1, wake: 0, flip: !up && !low && !flat && (I.from === "right" ? 1 : -1) !== side };
    const put = (q) => { F.x = up || low || flat ? 0 : side * q; F.z = up ? q * 1.6 : low ? -q * 1.6 : 0; F.wake = q; }; if (!flat) put(.52); if (A.burst) A.burst(spot, .2, side, soft); else soft ? A.slam(0, .1, f.kind) : A.jump("face"); jolt(.8);
    await wait(.034 * slow); if (g !== me) return true; put(flat ? 0 : .13); await wait(.034 * slow); if (g !== me) return true; put(0);
    const hold = soft ? N.hold * 1.6 : N.hold, t0 = clock; await until(() => { if (S.near(n + "-2") && clock - t0 > hold * .55) F.n = n + "-2"; return clock - t0 > hold || g.shut || g !== me || g.over; }); if (g !== me) return true;
    if (g.shut) { await until(() => st.door <= 0 || g !== me); if (g !== me) return true; A.slam(0, soft ? .5 : .1, f.kind); jolt(.6); F.k = .8; await wait(.05); F.z += .03; await wait(.3); if (g !== me) return true; dim(true); st.near = null; await wait(calm ? 1 : N.dark * 1.6); if (g !== me) return true; dim(false); if (f.rush) f.rush.hit = true; return true; }
    dim(true); A.cut && A.cut(N.dark); st.near = null; await wait(calm ? 1 : N.dark); if (g !== me) return true; dim(false); return g.shut || g.over;
  }
  /** 등이 꺼질 때마다 같은 자세로 가까워지다가, 마지막에는 등이 돌아오지 않은 채 전력으로 옴(M:이름:stalk). 끝까지 얼굴이 또렷하지 않음. 깜박임은 1초에 한 번도 안 됨 */
  async function stalkStart(f) {
    const me = g, K = TN.stalk, gone = () => g !== me || g.over || g.shut, end = () => { if (g === me) { g.dark = false; blink = 0; if (!g.over) st.cab = 1; } }, off = calm ? 1.1 : K.off;
    f.pop = true; f.hold = true; f.sil = false; f.born = null; f.cut = null; f.x = f.tx = 0; f.amp = f.run = f.armF = 0; f.ph = .25; f.style = { arms: .12, sway: .1, head: 0 }; f.rv = K.rv; f.y = K.at[0];
    if (await shutIn(K.stand[0])) return; if (gone()) return;
    for (let i = 1; i <= K.at.length; i++) {
      g.dark = true; blink = 1; if (!calm) st.cab = .12; f.rv = 0; A.cut ? A.cut(off) : 0; const last = i === K.at.length; A.closer && A.closer(last ? 2.6 : K.at[i], 0); await shutIn(last ? off * 1.5 : off); if (gone()) return end();
      if (last) break; f.y = K.at[i]; end(); f.rv = K.rv; if (await shutIn(K.stand[i])) return; if (gone()) return;
    }
    g.dark = false; st.cab = .8; soft ? 0 : A.burst ? A.burst("lamp", f.y, 0, soft) : A.jump("face"); f.hold = false; f.go = 1; f.pt = 0; const y0 = f.y, T = K.run * (soft ? 1.5 : nearOf(f) ? 1 : 1.35);          // 복도 등은 꺼진 채(blink) 승강기 불만
    if (nearOf(f)) wait(T * .86).then(async () => { if (gone()) return; f.hold = f.veil = true; f.clear = 1; blink = 0; if (await nearShow(f, 1, "lamp")) return; f.veil = f.hold = false; f.clear = 0; }); else wait(T + .6).then(() => { if (g === me && !g.grip) blink = 0; });
    f.path = (t) => { const u = t / T, d = (y0 + .05) * (.35 * u + .65 * u * u); f.rv = K.rv + (K.face - K.rv) * Math.min(1, u); f.loom = .5 * Math.max(0, u - .55) * 2; return { y: y0 - d, ph: .25 + d / 1.7, amp: 1, run: 1, fast: 1, crouch: .06, armF: 0, breath: 0, state: "stalk", done: false }; };
  }
  /** 또각또각(M:noface:heel · H:park:heel, 소리는 음향팀). 등이 나간 복도에서 구두 소리만 다가오다 뚝 멈춤 → 정적 → 등이 켜지며 다시 옴. 멈출 때까지는 주민과 괴물이 똑같고, 등이 켜진 뒤 괴물은 달려와 멈추지 않고 들어오고 주민은 걷거나 절반은 똑같이 뛰어옴 */
  async function heelStart(f) {
    const me = g, K = EV.vary.stand("heel", TN.heel), gone = () => g !== me || g.over || g.shut, y0 = f.y = K.from, T = K.steps * K.gap, L = K.lead, lit = () => { if (g === me) dim(false); };
    f.heel = true; f.hold = false; f.sil = false; f.born = null; f.cut = f.snuff = null; f.go = 1; f.pt = 0; f.tx = 0; f.x = 0; f.n = 0; dim(true); A.cut && A.cut(L + T + K.still);          // 첫 걸음은 등 꺼지는 소리에 묻히지 않게 0.4초쯤 뒤
    f.path = (t) => { const u = Math.max(0, Math.min(1, (t - L) / T)); return { y: y0 - (y0 - K.stop) * u, ph: .3 + u * K.steps / 2, amp: u > 0 && u < 1 ? .8 : 0, run: 0, fast: 0, crouch: 0, armF: 0, breath: 0, state: "come", done: false }; };
    if (await shutIn(L + T) || gone()) return lit(); A.hush && A.hush(K.still + .4); if (await shutIn(K.still) || gone()) return lit(); lit();
    if (!soft && (!f.human || Math.random() < .5)) { f.pt = 0; f.rv = 1; f.jog = true; f.path = WALK.path({ mode: "through", from: f.y, to: f.human ? -1.36 : -.3, speed: EV.EASY.jog.v }); } else { f.path = null; f.go = .3; f.far = 1; }
  }
  /** 튀어나오기 바로 앞의 단서. 괴물 없이 단서만 나오는 층(acts.clue)에도 씀. pop 문틀의 손끝 · popside 덜컥이는 손잡이 · popceil 떨어지는 먼지와 그림자 · poplamp 무거운 소리와 함께 꺼지는 등 */
  function popClue(how, at) {
    const me = g, P = TN.pop, lamp = how === "poplamp", sec = soft ? 2 : lamp ? (calm ? 1.1 : P.dark) : how === "pop" ? P.clue : P.long, s = pick([-1, 1]), c = { how, s, sec, t0: clock, tick() {}, end() {} };
    if (how === "popside") { const d = c.d = sideDoor(at || pick(["far", "near"]), (t) => rattle(t * .8) + 1.5 * Math.min(1, Math.max(0, t - sec) / (soft ? .5 : .1))); c.s = d.s; A.tell ? A.tell("door", d.y, d.s) : A.side("handle", d.y, d.s); }
    else if (how === "popceil") { st.crumb = { t: clock, x: rnd(-.12, .12), y: 1 }; A.tell ? A.tell("ceil", 1, st.crumb.x) : A.play("strain1", { vol: .3 }); c.end = () => { if (st.crumb) st.crumb.off = clock; }; }
    else if (lamp) { g.dark = true; blink = 1; if (!calm) st.cab = .3; A.cut ? A.cut(sec) : A.play("zap", { vol: .55 }); A.tell ? A.tell("lamp", 1, 0) : A.slam(0, .6, "slide"); c.end = () => { if (g === me) { g.dark = false; blink = 0; if (!g.over) st.cab = 1; } }; }
    else { A.tell ? A.tell("frame", .8, s) : A.neck && A.neck(1.4, s); c.tick = (t) => EV.finger.peep(Math.min(1, t / .35), s); c.end = () => EV.finger.peep(0); }
    return c;
  }
  /** 순간 어둠(콜린스 「배경이 순간적으로 어두워지는것도 좋은 연출인듯」). 뚝 꺼졌다 뚝 켜짐. 쓰임은 cues 의 snuff: none 등만 깜박(주민도) · pose 자세만 바뀜 · behind 뒤에 하나 더(다음 줄이 M:이름:tail) — 더 가까워짐은 cut · stalk, 아무도 없음은 clue: "gone" */
  const dim = (on) => { g.dark = on; blink = on ? 1 : 0; st.cab = on ? (calm ? .7 : .14) : 1; };
  async function snuff(f) {
    const me = g, how = f.snuff, d = calm ? 1 : TN.snuff.dark; f.snuff = null; if (how === "pose") f.hold = true; dim(true); A.cut && A.cut(d); await wait(d); if (g !== me) return; dim(false); if (g.over || g.shut) { f.hold = false; return; }
    if (how === "behind" && f.follow) f.follow.clear = 0;
    if (how === "pose") { f.tilt = pick([-1, 1]) * .42; f.neck = .06; f.amp = 0; await wait(.55); if (g === me) { f.hold = false; f.go = .3; } }
  }
  /** 괴물 없이 단서만 */
  async function popTease(how) { const me = g; if (how === "gone") { const f = { who: "cross", rig: "cross", cross: true, dir: pick([-1, 1]), look: 1, x: 0, y: 7.4, h: 1.8, ph: .28, step: 0, hold: true }; st.figs.push(f); await shutIn(1.7); if (g !== me || g.over || g.shut) return; const d = calm ? 1 : TN.snuff.dark; dim(true); A.cut && A.cut(d); await wait(d); if (g !== me) return; drop(f); dim(false); return; } await shutIn(rnd(...TN.pop.wait)); if (g !== me || g.over || g.shut) return; const c = popClue(how); if (c.d) c.d.f = (t) => rattle(t * .8); await until(() => { c.tick(clock - c.t0); return clock - c.t0 >= c.sec || g !== me || g.over || g.shut; }); c.end(); }
  async function sideStart(f, n) {
    const me = g, [, , open] = EV.EASY.doors[n], d = sideDoor(n, (t) => rattle(t) + swing(t - 1.2, open, 1.5)), gone = () => g !== me || g.over || g.shut;
    EV.vary.even(f); f.door = d; f.rv = 0; f.hold = true; f.y = d.y + .3; f.x = d.s * (S.WALL + .55 / S.KX); f.still = f.step === 0; f.amp = 0; A.side("handle", d.y, d.s);
    await shutIn(1.2); if (gone()) return; A.side("open", d.y, d.s); await shutIn(open * .7); if (gone()) return; f.exit = {};
  }
  /** 옆문에서 문턱까지 한 번에 이어지는 굽은 길. 비스듬히 나와 걸으면서 이쪽으로 돌고, 도중에 서지 않음. m 로 계산하고 f.x 만 KX 로 나눔
      빠르기는 다 드러난 곳(벽을 넘어 .7m)부터 문턱까지가 EV.EASY.near x g.near 초가 되게 정함 — 복도 끝에서 오는 사람과 같은 시간 */
  function curve(f) {
    const d = f.door, w = S.WALL * S.KX, P = [[d.s * (w + .55), d.y + .3], [d.s * .2 * w, d.y - .35], [(f.tx || 0) * S.KX, Math.max(.9, d.y - 1.9)]], n = 48, L = [], at = (q) => [0, 1].map((i) => (1 - q) ** 2 * P[0][i] + 2 * q * (1 - q) * P[1][i] + q * q * P[2][i]);
    let len = 0, wall = 0, p = P[0]; for (let i = 0; i <= n; i++) { const c = at(i / n); len += Math.hypot(c[0] - p[0], c[1] - p[1]); if (Math.abs(c[0]) > w) wall = len; L.push([len, ...c]); p = c; }
    return { L, len, wall, v: (len + P[2][1] - wall - .7) / (EV.EASY.near * (g.near || 1)) * (f.vk || 1) };
  }
  function exit(f, dt) {
    const d = f.door, e = f.exit.L ? f.exit : (f.exit = Object.assign(curve(f), { s: 0, t: 0 })), full = f.still ? 0 : AMP[f.rig] || 1, up = ss((e.t += dt) / .45), v = e.v * up * (full ? 1 - .1 * Math.cos(Math.PI * 4 * (f.ph - .1)) : 1), ds = Math.min(v * dt, e.len - e.s); e.s += ds;
    let i = 1; while (i < e.L.length - 1 && e.L[i][0] < e.s) i++; const a = e.L[i - 1], b = e.L[i], q = Math.min(1, Math.max(0, (e.s - a[0]) / (b[0] - a[0] || 1))); f.x = (a[1] + (b[1] - a[1]) * q) / S.KX; f.y = a[2] + (b[2] - a[2]) * q;
    const to = Math.atan2(b[1] - a[1], a[2] - b[2]), yaw = to * Math.min(1, .45 + .5 * Math.abs(to)); f.yaw = f.yaw == null ? yaw : f.yaw + (yaw - f.yaw) * Math.min(1, dt * 9); f.lean = .05 * Math.sin(f.yaw); /* 몸이 발보다 먼저 이쪽으로 돎 */ f.rv = ss((e.s - e.wall + .1) / .95);
    f.amp = full * up; if (full) { f.ph += ds / (WALK.stride(0, 0) * Math.max(f.amp, .35)); const k = Math.floor(f.ph * 2); if (k !== f.n) { f.n = k; A.step(f.y, { x: f.x, shoe: SHOE[f.rig] }); } } else f.ph = f.amp = 0;
    if (e.s >= e.len - .001 || (g.shut && Math.abs(f.x) < S.WALL - .3 / S.KX)) { f.exit = f.door = null; f.hold = false; f.rv = 1; f.step = f.still ? 0 : null; f.far = 1; f.go = 1; f.pull = 1.5; f.speed = e.v; if (f.gait && f.y > .9) { f.path = f.gait(f.y); f.pt = 0; } }          // 같은 빠르기 · 같은 걸음으로 이어짐
  }
  /** 문틈으로 이쪽을 보다가 쾅 */
  async function peek(rig) {
    const o = (t) => ss(t / 1.1) * (1 - ss((t - 3.2) / .28)), slit = .55 * Math.atan(S.WALL * S.KX / (S.side.y + 1.9)), d = sideDoor("near", (t) => slit * o(t)); d.f(0); A.side("open", d.y, d.s);
    const f = { who: rig, rig: rig.replace("-x", ""), h: EV.PEOPLE[rig.replace("-x", "")][1], x: d.s * S.WALL, y: d.y + d.h + .7, door: d, step: 0, ph: 0, turn: .9, room: .9, rv: .75, hold: true, peek: true }; f.at = (t) => { const k = ss((t - 1) / .8) * (1 - ss((t - 2.85) / .3)); f.x = d.s * (S.WALL + (-.45 + .62 * k) / S.KX); f.tilt = -d.s * .2 * k; f.lean = d.s * .12 * k; }; st.figs.push(f);
    if (!await shutIn(3.48)) { if (!soft) A.side("shut", d.y, d.s); } else return; drop(f); await shutIn(.6);
  }
  /** 문만 열리고 안은 비어 있음 */
  EV.unlit.bind({ A, until, get g() { return g; }, get calm() { return calm; }, get clock() { return clock; } });          // 불 꺼진 층
  EV.red.bind({ A, wait, until, dim, drop, shutIn: (s) => shutIn(s), get g() { return g; }, get soft() { return soft; }, get calm() { return calm; }, get clock() { return clock; } });          // 붉은 비상등 · 얼굴이 안 보이는 주민(js/red.js)
  const sneak = (who) => EV.sneak.play(who, { A, st, S, wait, until, person, sideDoor, curve, drop, board, caught, jolt, PANE, toScreen, shoe: (w) => SHOE[w], paused: () => paused, press: (v) => EV.duo.send("sneak", v), hit: async (f) => { g.miss++; if (g.miss < EV.EASY.miss && await fight({ f, snd: "horde" })) return true; if (!g.over) caught("sneak"); return false; }, get g() { return g; }, get soft() { return soft; }, get clock() { return clock; } });
  EV.flood.bind({ A, wait, until, dim, drop, shutIn: (s) => shutIn(s), get g() { return g; }, get soft() { return soft; }, get calm() { return calm; }, get clock() { return clock; } });          // 빨간 피(js/flood.js)
  async function empty() { const d = sideDoor("empty", (t) => swing(t, 1.6, 1.5)); A.side("open", d.y, d.s); await shutIn(1.9); }
  /** 먼 옆문에서 나온 검은 윤곽이 이쪽을 보지 않고 맞은편 문으로 들어감. 태울 수 없고 아무 수에도 세지 않음 */
  /** watch: 키 큰 윤곽이 가운데에서 멈춰 고개만 이쪽으로 돌리고 가만히 봄. 오지 않음, 등이 뚝 꺼졌다 켜지면 없음 */
  async function cross(watch) {
    const E = { ...EV.EASY.cross, ...S.side }, me = g, dir = pick([-1, 1]), o = (t0, t1) => (t) => 2.95 * ss((t - t0) / .75) * (1 - ss((t - t1) / .7)), one = (s, f) => { const d = { s, y: E.y, h: E.h, a: 0, t: clock, f }; st.doors = (st.doors || []).filter((x) => x.y !== E.y || x.s !== s).concat(d); return d; }, t1 = .45 + E.time;
    if (!S.aisle) { one(-dir, o(0, 1.5)); one(dir, o(E.time * .3, t1)); A.side("open", E.y, -dir); }          // aisle: 옆문 없이 가로 통로로 지나가는 곳(객석)
    const far = S.WALL + .75 / S.KX, f = { cross: true, who: "cross", rig: "cross", y: E.y - .05, x: -dir * far, dir, h: watch ? 2.02 : 1.72, ph: rnd(0, 1), step: 0, hold: true, look: 0 }; st.figs.push(f); let held = 0; const W = TN.watch;
    let t = -.45, n = null, was = clock; await until(() => { const D = clock - was; was = clock; if (watch && t >= E.time * .5 && held < W.stay) { held += D; f.look = ss((held - W.wait) / W.turn); return g !== me || g.shut || g.over; } t += D; if (watch && held >= W.stay) return true; const q = Math.max(0, Math.min(1, t / E.time)), x = dir * far * (2 * q - 1); f.ph += Math.abs(x - f.x) * S.KX / 1.35; f.x = x; const k = Math.floor(f.ph * 2); if (k !== n && q > 0 && q < 1) { n = k; A.step(E.y + 1.5, { x, shoe: "shoe" }); } return q >= 1 || g !== me || g.shut || g.over; });
    if (g !== me || g.shut || g.over) return; if (watch) { const d = calm ? 1 : TN.snuff.dark; dim(true); A.cut && A.cut(d); await wait(d); if (g !== me) return; drop(f); st.doors = []; dim(false); await shutIn(.8); return; } drop(f);
  }
  /** 쥐떼 · 바퀴벌레떼(X:rats · X:roaches, js/swarm.js, 판단 없음). 바닥이 뚫리고 쏟아져 나와 승강기 안까지 지나감. `X:rats:dark` 는 바닥이 멀쩡한 채 복도 끝 어둠에서 도망쳐 나옴: 뒤에 `M:` 를 두면 떼가 뜸해진 뒤 그것이 걸어옴 */
  /* 떼 뒤에는 늘 누가 옴(콜린스 「쥐 떼에 일반 시민이 뛰어오던가. 좀비나 괴물이 오던가 하자」). next 다음 줄: H:이름:flee 떼 사이로 같이 도망쳐 뛰어옴 · M:bite 떼를 쫓아 달려옴 · 그 밖의 M: 다 지나간 뒤 걸어옴 */
  async function swarming(kind, dark, next = "") {
    const me = g; if (!dark) st.breach = EV.breach.start("floor", clock, { soft, calm }); const w = st.swarm = EV.swarm.start(kind, clock, { soft, calm, from: dark ? "dark" : "hole" }), K = EV.swarm.T[kind], chase = /^M:bite/.test(next), flee = /:flee$/.test(next); g.skirt = dark ? 0 : pick([-1, 1]);
    if (!dark && await shutIn(EV.breach.len("floor"))) return; if (dark) { } else if (!calm) st.shake = soft ? .3 : .9; if (!dark && navigator.vibrate) navigator.vibrate(soft ? 20 : 60);
    if (flee || chase) return shutIn(w.flood + (flee ? (dark ? 1.1 : .7) : dark ? K.pour * .8 : 1) - (clock - w.t));
    await until(() => g !== me || g.shut || g.over || (g.duo ? clock - w.t > w.flood + K.pour + 1.5 : EV.swarm.thin(w))); if (g === me && !g.shut && !g.over) await shutIn(.5);
  }
  /** 바닥이 뚫린 층에서 구멍 옆으로 비켜 오는 자리(m) */
  const skirt = (y) => .74 * (g.skirt || 0) * ss((4.4 - y) / 1.5) * ss((y - .25) / .9);
  /** 떼를 쫓아 달려오는 좀비(M:bite, 캐릭터팀 7 그림 165-1, 뛰는 몸짓은 js/bite.js). 모습이 보인 뒤 문턱까지 2.1초 이상. 언제 닫아도 맞고, 닫으면 유리까지 와서 부딪힘 */
  async function chaser() {
    const me = g, B = EV.bite, len = soft ? 5.4 : 4.5, gone = () => g !== me || g.over, x0 = g.skirt ? 0 : pick([-.4, .4]), f = { who: "bite-4", rig: "bite-4", kind: "bite", biter: true, human: false, x: x0, x0, y: 13, h: B.H["bite-4"], ph: 0, step: 0, hold: true, on: false, rv: .4, glow: 1, noSmear: true }; st.figs.push(f); const t0 = clock;
    await until(() => { if (gone()) return true; const s = B.run(f, clock - t0, 13, -.05, len, x0, 0); f.x += skirt(f.y); veer(f); f.rv = .4 + .6 * ss((10 - f.y) / 2.5); if (s && f.y > .3 && f.k % 2) { A.step(Math.max(.4, f.y), { run: true, x: f.x, vol: 1 }); if (!soft && f.y < 4) jolt(.12); } if (g.shut && f.y < .55) { f.y = .55; return st.door <= .02; } return f.y <= SILL; }); if (gone()) return;
    if (!g.shut) { g.mon = ["bite-4", "bite-4"]; return caught("bite"); }
    g.pane = true; learn("bite"); await splat(f, gone);
  }
  /** 옆에서 나온 머리(X:hair, js/hair.js, 판단 없음 · 덮치지 않음). 셋(out · look · far)을 번갈아 뽑고, 왼쪽 · 오른쪽도 그때그때. 빠르게 나왔다 스스로 사라지고 잠깐 비운 뒤 그 층의 다음 순서로 넘어감 — "X:hair", "H:주민" 이면 놀라서 닫은 사람은 주민을 두고 온 것이 됨. 값은 data.js 의 tense.hair */
  const hairKind = () => { const was = localStorage.getItem("ev.hair"), k = soft ? "far" : pick(["out", "look", "far"].filter((x) => x !== was)); localStorage.setItem("ev.hair", k); return k; };
  const hairNew = (kind) => ({ hang: true, who: "hair", rig: "hair", s: pick([-1, 1]), step: 0, hold: true, done: "still", x: 0, y: kind === "far" ? TN.hair.far.y : TN.hair.y, win: kind === "far", lit: kind === "far" ? .95 : 1, veil: kind === "look", kind2: kind });
  async function hairy() {
    if (!EV.hair.ok) return; const me = g, K = TN.hair, gone = () => g !== me || g.over || g.shut; let f = st.figs.find((q) => q.hang); if (!f) { const k = g.hair && g.hair !== "far" ? g.hair : hairKind(); st.figs.push(f = hairNew(k)); } g.hair = null; const kind = f.kind2, far = kind === "far", snd = (n) => { if (A.hair) return A.hair(n, f.s * (far ? .1 : .5)); if (n === "out") A.lean("tilt", f.s * .5); else if (/far|eye|bare/.test(n) && A.passby) A.passby("hair"); };
    /* 놀라서 닫으면 그 순간 도로 홱 들어감: 유리 너머에는 뒤에 오던 주민만 남음 */
    const hide = () => { if (g === me && f.t0 != null && f.t1 == null) { f.t1 = clock + .12; snd("back"); } return true; }, stay = async (s) => (await shutIn(s)) && hide();
    const cut = async (end) => { const d = calm ? 1 : K.dark; dim(true); A.cut && A.cut(d); await wait(d); if (g !== me) return; end(); dim(false); };
    if (await shutIn(rnd(...(far ? K.far : K).wait))) return; f.t0 = clock; snd(far ? "far" : "out"); if (!far) { jolt(calm ? 0 : .35); navigator.vibrate && navigator.vibrate(40); }
    if (far) { f.look = clock; if (await stay(K.far.stay)) return; await cut(() => { f.t0 = f.t1 = null; }); }
    else if (kind === "look") { if (await stay(K.dash + K.look[0])) return; f.look = f.bare = clock; snd("bare"); if (await stay(K.slip + K.look[1])) return; await cut(() => drop(f)); }
    else { if (await stay(K.dash + K.out[0])) return; f.look = clock; snd("eye"); if (await stay(K.out[1])) return; f.t1 = clock; snd("back"); if (await stay(K.back + .05)) return; drop(f); }
    if (!gone()) await shutIn(rnd(...K.rest)); if (far && !gone()) f.t0 = null;
  }
  const known = () => { try { return JSON.parse(localStorage.getItem("ev.know")) || {}; } catch (e) { return {}; } }, know = () => Object.values(known()).some((n) => n > 1), learn = (k) => { const o = known(); o[k] = (o[k] || 0) + 1; localStorage.setItem("ev.know", JSON.stringify(o)); };
  const make = ([k, a], along) => { const f = k === "H" ? person(a, a === "case" ? { step: null, style: { arms: .3 } } : { step: null, duck: a === "hat" ? "hat-d" : null, ...(a === "hat" ? { x: 0, tx: 0 } : {}) }) : easyMonster(a); f.y = EV.EASY.start; f.far = g.far; if (along && f.kind === "ret") { f.wear = false; if (EV.body.has(f.face)) f.who = f.face; } if (f.wear && f.pet !== "hand" && !f.to) { f.wear = EV.turn.ready(f.rig, f.kind === "back", f.face); if (f.wear && f.kind !== "back" && EV.turn.soak(f.rig)) { f.slow = true; f.who = "turnm"; } } return EV.vary.dress(f); };          // 자리 · 걸음 · 변하는 때는 만날 때마다 다름(js/vary.js)
  /** 실루엣 층은 승강기가 닿기 전부터 복도에 서 있음(창으로도 보임). go 가 내려가기 전에 부름 */
  const early = (acts) => { if (acts && acts.dark) return null; const d = acts && acts[0].split(":"); if (acts && acts[0] === "X:hair") { g.hair = EV.hair.ok ? hairKind() : null; return g.hair === "far" ? hairNew("far") : null; } if (acts && LURK(acts[0])) return lurker(...d); if (!d || !/^[HM]$/.test(d[0]) || !DARK(acts[0])) return null; return Object.assign(make(d), { on: false, hold: true, sil: true, amp: 0, x: d[1] === "big" ? 0 : pick([-1, 1]) * .62 }); };
  /** 함께 오는 사람들: H:이름:with 바로 뒤(1초) · H:이름:late 뒤처짐(2.5초 더) · M:이름:tail 마지막 주민 3m 뒤의 괴물. 앞사람을 만들 때 모두 같이 만듦. M:이름:with · late 뒤에 같이 오는 귀신(헬). 변신 그림 자리가 한 층에 하나라 돌아온 사람은 뒤의 것이면 처음부터 변한 얼굴 */
  const PARTY = { with: 1, late: 2.5 };
  function company(acts, i, f) {
    let l = f, at = 0, n = 0; acts.with = {}; EV.vary.even(f); const v = f.speed * (f.far || 1), row = [[-.2], [-.36, .38], [-.38, .4, .02], [-.4, .4, -.14, .2]]; f.s0 = f.y;
    const N = []; for (let j = i + 1; /:(with|late|tail|ahead)$/.test(acts[j] || ""); j++) N.push(j); if (!N.length) return; const X = row[Math.min(3, N.filter((j) => !/:(tail|ahead)$/.test(acts[j])).length)]; f.x = f.tx = X[0];
    for (const j of N) {
      const [k, a, how] = acts[j].split(":"), b = EV.vary.even(make([k, a], how === "with")); b.born = clock; b.on = true;
      if (b.twin === true) { acts.tail = b; EV.twin.pair(f, b, how); }
      else if (how === "ahead") { acts.tail = b; const P = N.filter((x) => acts.with[x]), k = P.map((x) => /:late$/.test(acts[x])).lastIndexOf(true); EV.twin.among(P.slice(Math.max(0, k)).map((x) => acts.with[x]), b); }          // 무리 가운데의 귀신
      else if (how === "tail") { acts.tail = b; Object.assign(b, { tail: l, x: n ? .1 : .58, tx: .1, y: l.s0 + (b.kind === "echo" ? TAIL.echo : TAIL.gap) }); }
      else { at += PARTY[how]; b.s0 = b.y = EV.EASY.start + at * v; b.x = b.tx = X[++n]; b.speed = f.speed; if (how === "with") b.mate = f; acts.with[j] = b; l = b; }
      st.figs.push(b);
    }
  }
  /** 거꾸로 매달린 주민(캐릭터팀 4, 그림과 자리는 js/hang.js). 빈 층과 똑같이 시작 → 두 손이 문틀을 탁, 탁 → 등이 잠깐 꺼졌다 켜지면 이미 와 있음 → 꼼짝 않는 stay 초가 누를 시간(2.1초보다 길게) → 못 닫으면 덮침.
      닫으면 손이 문짝에 끌려오다 문틈으로 빠져나감. 값은 data.js 의 tense.hang */
  const lull = (w, cut = 0) => g.first ? w : rnd(...EV.EASY.lull.ghost) - cut;
  async function hanging() {
    const me = g, T = EV.vary.stand("hang", TN.hang), gone = () => g !== me || g.over; A.empty(); if (await shutIn(lull(T.wait, T.gap + T.stop + T.dark)) || gone()) return;
    const h = st.hang = { l: clock, r: clock + T.gap, soft }, tap = (n) => { A.clap && A.clap(n, soft); jolt(.35); if (!soft && navigator.vibrate) navigator.vibrate(18); }; tap(0); await wait(T.gap); if (gone()) return; if (!g.shut) tap(1);
    if (!await shutIn(T.stop)) { if (!calm) { dim(true); A.cut && A.cut(T.dark); await wait(T.dark); if (gone()) return; dim(false); } h.face = clock; await shutIn(soft ? T.soft : T.stay); } if (gone()) return;
    if (g.shut) { g.pane = true; if (h.face) { learn("hang"); upside("hang"); } return; }
    await seized(me, h, T, "hang", "ceil");
  }
  /** 치기로 정한 층(acts.pane "slam")이면 막은 거꾸로 · 꺾인 주민도 직접 창을 침(js/bang.js) */
  function upside(kind) { if (g.acts && g.acts.pane === "slam") st.figs.push({ kind, who: kind, rig: kind, shade: true, h: 1.75, x: PANE(), y: .2, step: 0, hold: true, done: "out" }); }
  /** 문틀 옆에서 들여다보는 주민(캐릭터팀 6, 콜린스 「연출 좋네」 「왼쪽에서도 나오고」). 빈 복도 → 손 하나가 문틀을 탁 → 등이 꺼졌다 켜지면 이미 들여다보고 있음 → 꼼짝 않다가 고개만 조금 더 → 덮침. 보인 때부터 2.48초. 왼쪽 · 오른쪽은 만날 때마다 무작위. 값은 tense.lean */
  async function leaning(who) {
    const me = g, T = EV.vary.stand("lean", TN.lean), gone = () => g !== me || g.over; A.empty(); if (await shutIn(lull(T.wait, T.stop + T.dark)) || gone()) return; const side = pick(["l", "r"]), x = side === "l" ? -.3 : .3;
    const h = st.hang = { kind: "lean", who, side, [side]: clock, soft }; A.lean("hand", x); jolt(.35); if (!soft && navigator.vibrate) navigator.vibrate(18);
    if (!await shutIn(T.stop)) { if (!calm) { dim(true); A.cut && A.cut(T.dark); await wait(T.dark); if (gone()) return; dim(false); } A.hush(2.6); h.face = clock; if (!await shutIn(T.still) && !gone()) { h.tip = clock; A.lean("tilt", x); await shutIn(soft ? T.soft : T.stay); } } if (gone()) return;
    if (g.shut) { g.pane = true; if (h.face) learn(who); return; }
    await seized(me, h, T, who, "smile");
  }
  /** 벽을 부수고(wall) · 난간 아래에서(rail) 튀어나옴(화면팀 16, js/burst.js). 튀어나와 멈춘 stay 초가 누를 시간(벽은 첫 쿵부터 4초, 난간은 첫 소리부터 4.2초). 못 닫으면 등이 꺼진 사이 문 앞에 와 덮침(seized). 값은 data.js 의 tense.smash */
  async function bursting(kind) {
    const me = g, T = EV.vary.stand(kind, TN.smash[kind]), W = kind === "wall", gone = () => g !== me || g.over, amp = soft ? .4 : 1; A.empty(); if (await shutIn(T.wait) || gone()) return;
    const b = { kind, hall: st.hall, s: T.s, lean: calm ? T.lean * .6 : T.lean, t: clock, gy: T.y, soft, hit: [Infinity, Infinity], blow: Infinity, grab: Infinity, up: Infinity }, snd = (n) => A.bursting && A.bursting(kind, n, undefined, soft);          // 소리는 sound.js 31판부터(음향팀)
    if (W) b.hit[0] = clock; st.burst = b;
    if (W) {
      snd(1); jolt(.3 * amp); if (await shutIn(T.gap) || gone()) return;
      b.hit[1] = clock; snd(2); jolt(.5 * amp); if (await shutIn(T.blow) || gone()) return;
      b.blow = clock; b.turn = clock + T.turn; snd(3); jolt(1.1);
    } else {
      snd(1); if (await shutIn(T.grab) || gone()) return;          // 난간 아래에서 소리 → 그쪽을 보게 된 뒤에 손이 탁
      b.grab = clock; snd(2); jolt(.25 * amp); if (await shutIn(T.up) || gone()) return;
      b.up = clock; snd(3); jolt(.7);
    }
    await shutIn(soft ? TN.smash.soft : T.stay); if (gone()) return; if (g.shut) { g.pane = true; learn(kind); return; }
    const N = TN.smash; dim(true); A.cut && A.cut(N.dark); await wait(N.dark); if (g !== me) return; st.burst = null; const h = st.hang = { kind, soft }; dim(false); await seized(me, h, N, kind, W ? "back" : "smile");
  }
  /** 닫히던 문틈을 두 손으로 벌리고 들이미는 괴물(화면팀 17, 그림과 자리는 js/pry.js). 빈 층과 똑같이 시작 → CLOSE 를 눌러 문이 거의 닫힌 순간 두 손이 모서리를 잡음 → 등이 깜박하면 문이 벌어져 있고 얼굴이 들어와 있음, 양쪽 창에도 같은 몸에 붙은 얼굴들 → CLOSE 를 여러 번 눌러 밀어 닫음.
      손이 보인 때부터 한 번도 안 눌러도 grace + from / drop = 2.65초, 얼굴이 보인 때부터는 2.18초. 값은 data.js 의 tense.pry */
  async function prise() {
    const me = g, T = EV.vary.stand("pry", TN.pry), gone = () => g !== me || g.over; g.idle = clock + 1.2; A.empty(); await shutIn(rnd(...EV.EASY.bare)); if (gone()) return; if (!g.shut) closeDoor(); await until(() => st.door <= T.at || gone()); if (gone()) return;
    const h = st.hang = { kind: "pry", t0: clock, soft, q: T.from, jerk: 0, side: { l: { eye: 0, hit: 1e9, len: 0 }, r: { eye: 0, hit: 1e9, len: 0 } } }; g.idle = 0; st.closing = false; g.grip = { h, q: T.from, t: 0, jerk: 0 }; A.hush && A.hush(1.2); A.pry("hands", soft); EV.door.hit(clock, .8, { soft }); jolt(.7); if (!soft && navigator.vibrate) navigator.vibrate(80); btn(true); say();
    await wait(T.peek); if (gone()) return; if (!h.won) { if (!calm) { dim(true); A.cut && A.cut(T.dark); await wait(T.dark); if (gone()) return; dim(false); } if (!h.won) { h.face = clock; EV.cue.on("tap", { size: .14, wait: .3, at: () => EV.cue.over("#close") }); A.pry("face", soft); if (!soft) jolt(.6); } }
    await until(() => h.won || h.lost || gone()); if (gone()) return A.pry(false); EV.cue.off(); if (h.won) { g.pane = true; learn("pry"); await until(() => { if (h.face) prySides(h); return clock - h.won > T.after || gone(); }); return; }
    h.near = 1; A.pry("lost", soft); await until(() => st.door >= 1 || gone()); if (gone()) return; await seized(me, h, T, "pry", soft ? "grin" : null);          // 덮치는 소리는 pr_lost 안에 있음
  }
  /** 문을 사이에 둔 힘겨루기. 누르면 밀리고, 손을 멈추면 벌어짐 */
  const pryLook = (h) => { const n = ["l", "r"].find((k) => !h.side[k].eye); if (n) h.side[n].eye = clock; };
  /** 양쪽 창의 얼굴: 눈을 뜨고, 저마다 다른 박자로 유리에 달려들어 짓눌림. 막은 뒤에는 유리에 붙은 채 이쪽을 봄 */
  function prySides(h) {
    const T = TN.pry; for (const [n, i] of [["l", 0], ["r", 1]]) {
      const a = h.side[n]; if (!a.eye && clock - h.face > T.eye[i]) a.eye = clock; if (!a.eye || clock - a.eye < T.wake || clock < a.hit + a.len + (h.won ? .1 : T.rest[i]) && a.len) continue; if (h.won && (a.stay || clock - h.won < T.stick[i])) continue;
      a.stay = !!h.won; a.hit = clock; a.len = h.won ? 99 : T.press; EV.marks.add("breath", { side: n.toUpperCase(), x: n === "l" ? .56 : .46, y: n === "l" ? .445 : .5, k: .55, a: .3 }); if (!soft) { EV.door.hit(clock, h.won ? .5 : .3, { soft }); jolt(h.won ? .35 : .18); } A.slam(0, soft ? .7 : h.won ? .35 : .5);
    }
  }
  function pryGrip(dt) {
    const p = g.grip, h = p.h, T = TN.pry; if (h.lost) { st.door = Math.min(1, st.door + dt / .09); if (st.door >= 1) g.grip = null; return; }
    p.t += dt; p.jerk = Math.max(0, p.jerk - dt * 7); if (p.t > T.grace) p.q -= T.drop * dt; h.q = Math.max(0, Math.min(1, p.q)); h.jerk = p.jerk; if (h.face) prySides(h);
    const to = h.face ? .07 + (T.wide - .07) * (1 - h.q) + (soft ? 0 : .008 * Math.sin(clock * 41)) - .03 * p.jerk : T.at + .012 * Math.sin(clock * 38); st.door += (to - st.door) * Math.min(1, dt * (h.face && clock - h.face < .2 ? 30 : 14));
    if (p.q >= 1) { h.won = clock; g.grip = null; g.won = true; btn(false); st.door = 0; A.pry("won", soft); A.gap(0); EV.door.hit(clock, 1, { soft }); jolt(.5); if (!soft && navigator.vibrate) navigator.vibrate([40, 30, 90]); }
    else if (p.q <= 0) { h.lost = clock; btn(false); }
  }
  /** 문으로 들어오는 촉수(캐릭터팀 15, 그림과 자리는 js/tentacle.js). 빈 복도 → 다섯이 차례로 문틀을 감아쥠 → 하나씩 눌러 떼고(pluck) → CLOSE. 남아 있는데 누르면 문이 걸렸다 도로 열림(jammed). 값은 tense.tent */
  async function feelers() {
    const me = g, X = EV.tentacle, V = EV.vary.tent(TN.tent, X.n), T = V.T, gone = () => g !== me || g.over; if (!X.ready()) return; A.empty(); if (await shutIn(T.wait) || gone()) return;
    const h = st.hang = { kind: "tentacle", T: [], tight: 0, t0: clock, soft, last: clock }; A.hush(1.2); off = 4;
    for (let w = 0; w < T.waves; w++) {
      const n = w ? T.again[0] : X.n, stay = (w ? T.again[1] : T.stay) + (soft ? T.soft - T.stay : 0) + (g.duo ? DU.tent[1] : 0), ids = w ? mixUp([...Array(X.n).keys()]).slice(0, n) : V.ids;
      h.T = ids.map((i, k) => ({ i, on: clock + T.at[k], hp: g.duo ? DU.tent[0] : 1 })); h.T.forEach((p, k) => wait(T.at[k]).then(() => { if (gone() || g.shut || st.hang !== h) return; A.tent ? A.tent("wrap", X.x(p.i), soft) : A.clap(k % 2, soft); jolt(.4); if (!soft && navigator.vibrate) navigator.vibrate(22); }));
      const t0 = clock + T.at[n - 1], end = t0 + stay; let slip = false, told = false; h.last = clock;
      await until(() => {
        if (gone()) return true; h.tight = Math.max(0, Math.min(1, (clock - t0) / stay)); if (!g.dark) st.cab = 1 - .45 * h.tight * h.tight;
        if (!told && clock > t0) { told = true; A.tent && A.tent("hang", 0, soft); EV.cue.on("tap", { size: .2, wait: .3, at: () => EV.tentacle.spots(S.px) }); }          // 남은 줄기마다 손자국이 돌아가며 찍힘
        if (!slip && !w && clock > t0 + T.show && h.last < t0) { slip = true; const p = h.T.find((p) => p.cut == null); if (p) { p.slip = clock; A.strain(.2); } }
        return !X.left() || clock > end && !g.jam;
      }); A.tent && A.tent(false); if (g === me) EV.cue.off(); if (gone()) return;
      if (X.left()) return seized(me, h, T, "tentacle", "hand");
      h.tight = 0; st.cab = 1; if (await shutIn(soft ? T.clear * 1.6 : T.clear) || gone()) break;
    }
    if (gone()) return; if (!g.shut) return seized(me, h, T, "tentacle", "hand"); g.pane = true; learn("tentacle"); await until(() => st.door <= 0 || g !== me); if (g === me && st.hang === h) st.hang = null;
  }
  /** 촉수를 누름 → act 의 pluck 에서 떼임. 함께 하기에서는 한 줄기를 두 번(누가 눌러도 됨): 처음에는 미끄러졌다 다시 잡음 */
  function pluck(e) {
    const h = st.hang; if (!g || paused || g.over || g.shut || !h || h.kind !== "tentacle" || h.near || document.body.dataset.mode !== "play" || e.target.closest("button, input, #modal, #over")) return; const [x, z, b] = S.spot(e.clientX, e.clientY), p = EV.tentacle.hit(x, z, b, clock); if (!p) return;
    if (navigator.vibrate) navigator.vibrate(16); EV.duo.send("pluck", p.i);
  }
  function plucked(i) {
    const h = st.hang, p = h && h.kind === "tentacle" && !h.near && !g.shut && h.T.find((p) => p.i === i && p.cut == null && clock >= p.on); if (!p) return; h.last = clock; const gone = --p.hp <= 0;
    const at = EV.tentacle.spots(S.px, p)[0]; if (at) EV.cue.poke(...at); if (gone) p.cut = clock; else p.slip = clock; if (!(gone && A.tent)) A.strain(gone ? .75 : .4); jolt(gone ? .25 : .15); if (gone && A.tent) A.tent("pluck", EV.tentacle.x(i), soft); else if (gone) A.play("sqout", { vol: soft ? .3 : .6, rate: 1.25 + .05 * (i % 4), pan: EV.tentacle.x(i) });
  }
  /** 촉수가 남아 있는데 CLOSE 를 누름: 문이 줄기에 걸려 떨다가 도로 열림 */
  function jammed(dt) {
    const j = g.jam, [at, hold, back] = TN.tent.jam, h = st.hang; j.t += dt; const run = (j.from - at) * EV.EASY.close;
    if (j.t < run) { st.door = j.from - j.t / EV.EASY.close; return; }
    if (!j.hit) { j.hit = true; h.jam = clock; if (A.tent) A.tent("jam", 0, soft); else { A.slam(0, soft ? .6 : .25); A.strain(1); } EV.door.hit(clock, .7, { soft }); jolt(.6); if (navigator.vibrate) navigator.vibrate(50); }
    if (j.t < run + hold) { st.door = at + .012 * Math.sin(clock * 60); return; }
    h.jam = null; st.door = at + (1 - at) * Math.min(1, (j.t - run - hold) / back); if (st.door >= 1) { st.door = 1; st.closing = false; g.jam = null; btn(true); }
  }
  const jamming = () => { if (g.jam || !doorTo) return; g.jam = { t: 0, from: st.door }; st.closing = true; btn(false); st.hang.last = clock; A.slide(EV.EASY.close); };
  document.addEventListener("pointerdown", pluck);
  /* ---------- 말 안 듣는 문(화면팀 22, 나이트메어. 층 뽑기 · 값 · 문짝 모양은 js/stiff.js) ---------- */
  const caught2 = (k) => { A.strain(k); A.play("rattle1", { vol: soft ? .12 : .25, rate: .85 }); EV.door.hit(clock, k, { x: g.stiff.side ? 1 : -1, soft }); jolt(soft ? 0 : k * .5); if (navigator.vibrate) navigator.vibrate(35); };
  /** CLOSE 를 누름. true 면 아직 닫히지 않음(첫 번째). 걸리기 전에 또 누르면 걸리자마자 마저 닫힘 */
  function sticking() {
    const s = g.stiff; if (!s || s.free || g.shut || !doorTo) return false; if (s.t == null) { Object.assign(s, { t: 0, from: st.door, first: clock }); for (const f of st.figs) if (f.kind && !f.human && f.y > 0) { nearly(f); f.y0 = f.y; f.near0 = f.near; f.near = false; } A.slide(EV.EASY.close); if (navigator.vibrate) navigator.vibrate(14); return true; }
    if (s.hit == null) { s.two = true; return true; } s.free = true; return false;
  }
  function stuck(dt) {
    const s = g.stiff, S1 = EV.stiff.T, run = Math.max(0, s.from - S1.at) * EV.EASY.close; s.t += dt; if (s.t < run) { st.door = s.from - s.t / EV.EASY.close; return; }
    if (s.hit == null) { s.hit = s.cue = clock; caught2(.8); if (s.two) { s.free = true; return closeDoor(); } } const u = clock - s.hit;
    if (g.duo) for (const n of [0, 1]) if (!pressing(n)) EV.duo.lamp(n, false);
    if (u < S1.hold) { st.door = S1.at + (soft ? .004 : .009) * Math.sin(clock * 50) * (.35 + Math.exp(-u * 4)); if (u > .55 && clock - s.cue > .5) { s.cue = clock; EV.button.cue(.16); } return; }
    st.door = S1.at + (1 - S1.at) * Math.min(1, (u - S1.hold) / S1.back); if (st.door >= 1) { st.door = 1; s.free = true; s.t = s.first = s.hit = null; s.loose = true; }          // 도로 열림. 이제 한 번에 닫힘
  }
  /** 못 닫았을 때(거꾸로 · 꺾인 주민): 석 장으로 덮치고 암전, 실패 화면. snd 는 덮치는 소리의 이름 */
  async function seized(me, h, T, kind, snd, why = kind) {
    g.miss++; if (g.miss < EV.EASY.miss && !h.fatal) { if (await fight({ h, snd })) return; }
    g.over = true; g.mon = null; btn(false); hint(""); say(); document.body.classList.remove("is-ride"); A.quiet(); A.bgm(false);
    if (kind === "peek" && !soft && EV.shroud.ok) { EV.shroud.start("full", clock); A.shroud ? A.shroud("full") : A.pounce(snd); jolt(.8); navigator.vibrate && navigator.vibrate(200); await wait(EV.shroud.FULL.len); if (g !== me) return; EV.shroud.stop(); }          // 젖은 머리 주민: 머리카락이 쏟아져 문 앞을 다 덮음
    else if (soft) A.bad(g.miss, true, true, snd); else { A.pounce(snd); jolt(1.2); navigator.vibrate && navigator.vibrate([90, 40, 220]); document.body.classList.add("is-hang"); for (h.near = h.near ? 3 : 1; h.near <= (T.face ? T.face.length : 3); h.near++) { await wait(T.face ? T.face[h.near - 1] : T.near); if (g !== me) return document.body.classList.remove("is-hang"); } }
    blink = 1; st.cab = 0; h.near = 4; await wait(T.black); document.body.classList.remove("is-hang"); if (g !== me) return; st.hang = st.breach = st.swarm = null; EV.pounce.still = kind === "tentacle" ? null : EV.hang.still($("#cv"), kind, h.art); blink = 0; lose(why);
  }
  /** 새까만 옆문에서 뻗은 팔(캐릭터팀 10, 그림은 js/limbs.js). 빈 복도 → 등이 꺼졌다 켜질 때마다 같은 소매의 팔이 하나씩 늘고, 넷째는 우리 문틀을 쥠. 둘째 팔부터 문틀을 쥘 때까지 2.16초가 그냥 닫을 시간.
   *  쥔 뒤에 누르면 문이 걸려 CLOSE 를 연달아 눌러야 떨어짐(문 잡는 손과 같은 힘 · 손자국 신호는 js/cue.js). 안 누르거나 놓치면 일반은 문틀을 쥔 손을 두드려 밀어내고 생명력 한 칸(fight), 하드코어와 마지막 칸은 캄캄해지고 끝. 1번 복도에서만. 값은 data.js 의 tense.limbs */
  async function limbing() {
    const me = g, T = EV.vary.limbs(TN.limbs), gone = () => g !== me || g.over; A.empty(); if (st.hall !== "h01") return; if (await shutIn(lull(T.wait, T.dark[0])) || gone()) return;
    const h = st.hang = { kind: "limbs", n: 0, at: clock, soft };
    for (let n = 1; n < 5; n++) {
      if (!calm) { h.dim = true; dim(true); A.cut && A.cut(T.dark[n - 1]); } n > 3 ? A.limb("long", 0, soft) : A.limb("cloth", n - 1, soft); if (!calm) { await wait(T.dark[n - 1]); if (gone()) return; h.dim = false; dim(false); } if (g.shut) break;
      h.n = n; h.at = clock; if (n > 3) { g.limb = h; jolt(.4); if (!soft && navigator.vibrate) navigator.vibrate(18); }
      if (await shutIn(T.stay[n - 1] * (soft ? T.soft : 1)) || gone()) break;
    }
    if (gone()) return; if (g.shut && h.n > 3) await until(() => g !== me || g.over || h.lost || !g.limb); if (gone()) return;
    if (g.shut && !h.lost) { g.pane = true; learn("limbs"); return; } await dragged(me, h, T);
  }
  /** 긴 팔이 문틀을 쥔 동안의 문. true 면 여기서 문을 움직임 */
  function limbDoor(dt) {
    const h = g.limb, T = TN.limbs, G = TN.grip, p = g.grip;
    if (h.let != null) { st.door = Math.max(0, st.door - dt / .9 - (clock - h.let > .08 ? dt / .12 : 0)); if (!st.door) { h.n = 3; g.limb = null; A.shut(); EV.door.hit(clock, .8, { soft }); jolt(.5); if (!soft && navigator.vibrate) navigator.vibrate([40, 30, 90]); } return true; }
    if (!p) { if (st.door > T.jam) return false; g.grip = { limb: h, q: G.from, t: 0, jerk: 0, last: clock }; st.closing = false; A.limb("jam", 0, soft); EV.door.hit(clock, .7, { soft }); jolt(.6); if (!soft && navigator.vibrate) navigator.vibrate(80); btn(true); if (EV.cue) EV.cue.on("tap", { size: .17, wait: .3, at: () => EV.cue.over("#close") }); return true; }
    p.t += dt; p.jerk = Math.max(0, p.jerk - dt * 7); if (p.t > G.grace) p.q -= G.drop * dt * (soft ? .7 : 1);
    const to = .08 + .42 * (1 - Math.min(1, p.q)) + (soft ? 0 : .008 * Math.sin(clock * 41)) - .03 * p.jerk; st.door += (to - st.door) * Math.min(1, dt * 14);
    if (p.q >= 1) { g.grip = null; g.won = true; h.let = clock; btn(false); EV.cue.off(); A.limb("off", 0, soft); }
    else if (p.q <= 0) { g.grip = g.limb = null; h.lost = true; btn(false); if (EV.cue) EV.cue.off(); g.shut = false; openT = EV.door.OPEN * .8; doorTo = 1; }          // 문이 벌컥 열림
    return true;
  }
  /** 문을 못 닫음: 등이 나가고 끝. 무엇이 들어오는지는 보이지 않음. 생명력이 남아 있으면 먼저 등이 한 번 나갔다 들어오고 fight 로 */
  async function dragged(me, h, T) {
    g.miss++; g.limb = g.grip = null; const end = g.miss >= EV.EASY.miss; btn(false); say(); if (end) { A.quiet(); A.bgm(false); } A.limb("lost", 0, soft); if (h.lost) { await wait(.12); if (g !== me) return; }
    if (!end) { if (!calm) { h.dim = true; dim(true); A.cut && A.cut(T.back); await wait(T.back); if (g !== me || g.over) return; h.dim = false; dim(false); } h.n = 4; if (await fight({ h })) return; if (g !== me) return; A.quiet(); A.bgm(false); A.limb("lost", 0, soft); }
    g.over = true; g.mon = null; hint(""); document.body.classList.remove("is-ride");
    h.dim = true; g.dark = true; blink = 1; st.cab = 0; jolt(1.2); if (!soft && navigator.vibrate) navigator.vibrate([90, 40, 220]); h.n = 0; await wait(T.black); if (g !== me) return; st.hang = null; g.dark = false; blink = 0; lose("limbs");
  }
  /** 몸이 뒤로 꺾인 주민(캐릭터팀 4). 빈 복도 → 등이 꺼졌다 켜질 때마다 먼 곳 · 중간 · 문 앞에 서 있음. 걷는 모습은 없음. 문 앞에서 얼굴이 처음 보이고 고개가 멎은 뒤 꼼짝 않는 stay 초가 누를 시간. 값은 data.js 의 tense.bend */
  async function bending() {
    const me = g, T = TN.bend, gone = () => g !== me || g.over; A.empty(); if (await shutIn(lull(T.wait, T.dark)) || gone()) return; const h = st.hang = { kind: "bend", soft };
    for (let n = 0; n < 3; n++) {
      if (calm) { dim(false); } else { dim(true); A.cut && A.cut(T.dark); await wait(T.dark); if (gone()) return; dim(false); }
      h.pose = n; if (n === 2) { h.face = clock; if (!soft) jolt(.35); } if (await shutIn(n < 2 ? T.stand[n] : soft ? T.soft : T.stay) || gone()) break;
    }
    if (gone()) return; if (g.shut) { g.pane = true; learn("bend"); if (h.pose === 2) upside("bend"); return; } await seized(me, h, T, "bend", "back");
  }
  /** 앞을 보고 선 수녀(캐릭터팀 6, 그림과 자리는 js/hang.js). M:nun 은 대놓고 빨리 오는 두 판을 반반: 등이 꺼질 때마다 가까워짐 · 그늘진 얼굴로 걸어오다 드러나며 빨라짐.
   *  M:nun:as 는 주민인 척 평범하게 걸어오다 눈이 비며 빨라짐(단서: 손이 소매 속에 있음). 드러난 뒤 문까지 2.1초보다 김. 값은 data.js 의 tense.nun */
  async function nunning(a, how) {
    const me = g, as = how === "as", R = EV.vary.nun(TN.nun, as ? TN.nun.as : TN.nun.go, as), T = Object.assign({}, TN.nun, { stand: R.stand }), G = R.go, gone = () => g !== me || g.over, off1 = async (d) => { if (calm) return; dim(true); A.cut && A.cut(d); await wait(d); if (!gone()) dim(false); };
    if (as) { if (await shutIn(rnd(...EV.EASY.late)) || gone()) return; } else { A.empty(); if (await shutIn(lull(T.wait, T.dark)) || gone()) return; } const h = st.hang = { kind: "nun", as, art: how, soft, G }; if (!as) { await off1(T.dark); if (gone()) return; }
    if (as || Math.random() < .5) {
      h.walk = clock; const t1 = (G.from - G.at) / G.v, all = t1 + (G.at - T.end) / G.v2; let n = 0;
      await until(() => { const e = clock - h.walk, k = Math.floor(Math.min(e, t1) / G.step + Math.max(0, e - t1) / G.step2); if (h.face == null && e >= t1 && !g.shut) { h.face = clock; if (as) off1(G.dark); } if (k !== n) { n = k; if (st.door > 0) A.step(Math.max(.3, (e < t1 ? G.from - G.v * e : G.at - G.v2 * (e - t1)) * 2.4 - 2), { shoe: "shoe" }); } return g !== me || g.over || g.shut || e >= all; });
    } else for (let n = 0; n < 3; n++) { if (n) { await off1(T.dark); if (gone()) return; } h.pose = n; if (n === 1) { h.face = clock; if (!soft) jolt(.35); } if (await shutIn(T.stand[n] * (soft && n ? T.soft : 1)) || gone()) break; }
    if (gone()) return; if (g.shut) { g.pane = true; learn("nun"); return; } if (!calm) { dim(true); A.cut && A.cut(T.out); await wait(T.out); if (g !== me) return; dim(false); } await seized(me, h, T, "nun", "nun", as ? "nunas" : "nun");
  }
  /** 멀리 떠 있는 수녀의 얼굴. 덮치지 않음. S:nun:gone 등이 깜박이면 사라지고 1.5~4초 뒤 주민이 옴 · S:nun 지켜보는 채로 주민이 오고, 주민 몸에 가린 사이 사라짐. 먼저 닫으면 뒤에 적은 주민을 두고 온 것 */
  async function nunFar(how) {
    const me = g, T = TN.nun, B = TN.blink, gone = () => g !== me || g.over, off1 = async (d) => { if (calm) return; dim(true); A.cut && A.cut(d); await wait(d); if (!gone()) dim(false); };
    A.empty(); if (await shutIn(rnd(.7, 1.3)) || gone()) return; const h = st.ghost = { on: false, side: !how }; dim(true); A.cut && A.cut(T.dark); await wait(calm ? .1 : T.dark); if (gone()) return; h.on = true; dim(false); A.hush && A.hush(1.6);
    if (await shutIn(how ? T.far : rnd(...B.late)) || gone() || !how) return; dim(true); A.cut && A.cut(.16); await wait(.16); if (gone()) return; st.ghost = null; dim(false); await shutIn(rnd(...B.after));
  }
  /** 깜박이면 와 있는 사람(기획팀 3, 콜린스 「깜박였다가 귀신이 앞에 뙇 나타나는」 「엘베 앞에서 제발 멈추지마」 2026-12-31). 빈 층과 똑같이 조용함 → 등이 깜박, 아무 일 없음(한두 번) → 또 깜박, 켜지는 순간 이미 와 있고 큰 소리는 그때 한 번.
   *  M:blink 바로 걸어와 멈추지 않고 문턱을 넘음 · M:blink:wall 벽 쪽에 서 있다가(stand 초) 걸어옴 · S:blink 끝까지 서 있기만 함(덮치지 않음, 콜린스 「대놓고 귀신이 나오더라도 안 덮치는 경우도」). 뒤에 적은 주민이 그 옆을 지나옴. 겁나서 닫으면 주민을 두고 온 것
   *  S:이름:gone 서 있다가 등이 한 번 더 깜박이면 사라지고 다시 안 나타남(콜린스 「그러다 사라지고 안나타나는거지」). 그 뒤에 주민이 오거나(H:) 빈 층으로 끝남(E:). S: 는 다른 괴물 이름도 됨
   *  M:blink:wake 서 있기만 하던 것이 주민이 탄 뒤 걸어옴. 단서는 하나: 이쪽으로 걸어오는가. 서 있는 모습과 소리는 셋이 똑같음. 걷기 시작해 문턱까지 time 초. 값은 data.js 의 tense.blink */
  async function blinking(k, a, how) {
    const me = g, T = EV.vary.stand("blink", TN.blink), d = calm ? 1 : T.dark, gone = () => g !== me || g.over, off1 = async () => { dim(true); A.cut && A.cut(d); await wait(d); }; let f = g.still;
    if (how === "wake" && f) { if (await shutIn(rnd(...T.wake)) || gone()) return; }
    else {
      A.empty(); if (await shutIn(rnd(...T.quiet)) || gone()) return;
      for (let n = g.first ? 1 : pick([1, 1, 2]); n > 0; n--) { await off1(); if (gone()) return; dim(false); if (await shutIn(rnd(...T.gap)) || gone()) return; }
      await off1(); if (gone()) return; if (g.shut) { dim(false); return; }
      const s = pick([-1, 1]), side = k === "S" || how; f = easyMonster(a); Object.assign(f, { x: side ? s * T.side : T.x, tx: 0, y: side ? T.far : T.from, hold: true, on: false, rv: 1, amp: 0, ph: .3, sure: true, done: k === "S" ? "still" : null, s }); st.figs.push(f); if (k === "S") g.still = f;
      dim(false); A.hush && A.hush(1.6); A.burst ? A.burst("door", f.y, 0, soft) : A.jump(); if (!soft) jolt(.5);
      if (k === "S") { if (await shutIn(rnd(...T.late)) || gone() || how !== "gone") return; await off1(); if (gone()) return; drop(f); g.still = null; dim(false); await shutIn(rnd(...T.after)); return; } if (how && await shutIn(rnd(...T.stand))) return; if (gone()) return;
    }
    f.done = null; f.hold = false; f.pull = 1.1; f.pt = 0; f.path = WALK.path({ mode: "walk", from: f.y, to: -.2, time: (soft ? T.soft : T.time) * (how ? 1.1 : 1) }); drop(f); await come(f); if (!gone() && f.done !== "bad") learn("blink");
  }
  /** 소리 없이 비명 지르는 남자(연구팀 19, 콜린스 「괜찮은데?」 2026-12-31). 빈 복도 → 등이 깜박이면 복도에 서서 입을 벌리고 있음, 아무 소리도 없음 → 한 번 더 깜박이면 문 앞에서 걸어 들어오는 중. 보인 때부터 문턱까지 2.6초. 값은 tense.gasp */
  async function gasping() {
    const me = g, T = EV.vary.stand("gasp", TN.gasp), slow = soft ? T.soft : 1, gone = () => g !== me || g.over, off1 = async () => { dim(true); A.cut && A.cut(calm ? 1 : T.dark); await wait(calm ? 1 : T.dark); }; A.empty(); if (await shutIn(lull(TN.hang.wait, T.dark)) || gone()) return;
    await off1(); if (gone()) return; dim(false); if (g.shut) return; const f = easyMonster("gasp"); Object.assign(f, { y: T.at, hold: true, on: false, rv: .8, glow: .95, amp: 0, ph: .1, sure: true }); st.figs.push(f); A.hush && A.hush(4);
    if (!await shutIn(T.stand * slow) && !gone()) { await off1(); if (gone()) return; dim(false); if (!g.shut) { const v = T.v / slow; Object.assign(f, { y: T.go, hold: false, rv: 1, glow: 1, pt: 0, path: (t) => ({ y: T.go - v * t, ph: .1 + v * t / 1.05, amp: .8, run: 0, fast: 0, crouch: 0, armF: 0, breath: 0 }) }); if (!soft) jolt(.35); drop(f); await come(f); } } if (!gone() && f.done !== "bad") learn("gasp");
  }
  /** 끊기며 기는 주민(연구팀 19). 등이 깜박이면 복도 끝에 구부정하게 섬 → 깜박, 바닥에 엎드려 있음 → 멈췄다가 다음 자리에 그냥 있음(사이를 채우지 않음). 멈춰 있을 때만 목소리가 남. 고개를 들고는 멈추지 않고 문턱을 넘음. 바닥에 있는 것이 보인 때부터 문턱까지 3.5초. 값은 tense.drag(엎드린 때가 0초) */
  async function dragging() {
    const me = g, T = TN.drag, slow = soft ? T.soft : EV.EASY.quick, gone = () => g !== me || g.over, off1 = async (d) => { dim(true); A.cut && A.cut(calm ? 1 : d); await wait(calm ? 1 : d); }; A.empty(); if (await shutIn(lull(TN.hang.wait, .6)) || gone()) return; A.croak && A.croak(0, 7); if (await shutIn(.6) || gone()) return;
    await off1(TN.gasp.dark); if (gone()) return; dim(false); if (g.shut) return; const f = easyMonster("drag"); Object.assign(f, { y: 7, hold: true, on: false, rv: .16, sure: true }); st.figs.push(f); if (await shutIn(T.drop) || gone()) return;
    wait(.05).then(() => { if (!gone()) A.croak && A.croak("fall"); }); await off1(T.dark); if (gone()) return; dim(false); prone(f, 0); f.y = T.from; f.rv = .57; if (g.shut) return;
    const t0 = clock, S0 = T.steps, E0 = T.edge; let n = 0, s = 0, e = 0, hush = false;
    await until(() => { if (gone() || g.shut) return true; const t = (clock - t0) / slow;
      while (S0[n] && t >= S0[n][0]) { f.y -= S0[n][1]; prone(f, ++n); if (!soft) jolt(.12); } if (!f.raw && f.y <= T.raw) { f.raw = pick(["far", "near", "ear"]); A.croak && A.croak(false); A.throat && A.throat(f.raw); } while (T.say[s] != null && t >= T.say[s]) { s++; if (!f.raw && A.croak) A.croak(s, f.y, f.x); }          // 문 가까이(raw m)부터는 목 긁는 소리 셋 가운데 하나(콜린스 「둘 다 새것으로」). 씨앗에서 뽑아 두 휴대폰이 같음
      if (t >= E0[0][0] - .1 && !hush) { hush = true; A.hush && A.hush(1.6); }
      while (E0[e] && t >= E0[e][0]) { prone(f, e, true); f.y = E0[e++][1]; if (!soft) jolt(.25); } f.rv = e ? 1 : .55 + .45 * ss((5.2 - f.y) / 2.5); return e >= E0.length; });
    if (gone()) return A.throat && A.throat(false); A.croak && A.croak(false); if (g.shut) { learn("drag"); return; } A.throat && A.throat(false); f.who = f.rig = "drag-edge"; f.lift = .5; taken(f); await until(() => gone() || f.done);          // 몰아내는 동안(fight)에는 몸을 일으켜 얼굴이 눈앞에 옴
  }
  /** 바닥에 엎드린 그림(n 이 바뀔 때마다 좌우를 뒤집음) · up 고개를 든 그림 */
  function prone(f, n, up) { f.rig = up ? "drag-edge" : "drag"; f.who = f.rig + (n % 2 ? "-m" : ""); f.h = up ? 1.02 : .86; f.x = up ? .02 : .06 * (n % 2 ? 1 : -1); f.plain = true; f.step = 0; f.glow = 1.05; }
  /** 닫기를 누르면 같은 끊김으로 빠르게 문 앞까지. 닫히면 창 아래에 그대로 멈춤 */
  function dragRush(f, dt) { const r = f.rush; r.t += dt; if (r.hit) return; if (st.door <= 0) { r.hit = r.hush = true; return; } const n = Math.floor(r.t / .12); if (n === r.n) return; r.n = n; f.y = Math.max(.2, f.y - .5); prone(f, n); f.x = r.x * Math.min(1, (n + 1) / 4); f.rv = 1; }
  /** 닫힌 뒤: 잠깐 조용하다가 창 아래에서 끊기며 올라와 이쪽을 봄 */
  async function climb(f) {
    const me = g, x = paneOf(f); g.pane = true; stand(f, x); f.rv = 1; f.y = .1; f.lift = -.35; prone(f, 0, true); f.x = x; await wait(.5); for (const [i, z] of [0, .12, .22, .3].entries()) { if (g !== me || g.over) return; prone(f, i, true); f.x = x; f.lift = z; A.tap && A.tap(0, 1); if (i === 0 && !f.raw) A.croak && A.croak(3, .3, x); await wait([.12, .5, .12, 0][i]); } prone(f, 0, true); f.x = x; f.glow = 1.7; A.hush && A.hush(2.6); await wait(1.7); if (f.raw && A.throat) A.throat(false);          // 닫힌 문 너머에서도 이어지다가 뚝
  }
  /** 윤곽만 서 있다가 후다다닥(기획팀 3, 콜린스 「실루엣만 보이다가 진짜 후다다다다닥 뛰어오는」 2026-12-31). 문이 열릴 때 이미 복도 끝 어두운 구석에 까만 윤곽이 서 있고, 등은 그대로 · 소리는 없음.
   *  M:dart 한참 뒤 갑자기 전속력으로 뛰어와 멈추지 않고 문턱을 넘음 · H:이름:lurk 같은 윤곽이 걸어 나오는 진짜 주민 · S:dart 끝까지 안 움직임 · S:dart:gone 등이 한 번 깜박이면 없음(뒤에 H: 나 E:). 서 있는 동안은 넷이 똑같음. 값은 data.js 의 tense.dart */
  function lurker(k, a) { const T = TN.dart, s = pick([-1, 1]); return Object.assign(k === "H" ? person(a, { step: null }) : easyMonster("dart"), { who0: a, x: s * T.side, tx: 0, y: T.at, s, on: false, hold: true, sil: true, rv: 0, amp: 0, ph: .3, lurk: true, done: k === "S" ? "still" : null }); }
  async function lurking(k, a, how, ready) {
    const me = g, T = TN.dart, gone = () => g !== me || g.over, f = ready || lurker(k, a); if (!st.figs.includes(f)) st.figs.push(f); A.empty(); A.hush && A.hush(T.stand[1]);
    if (await shutIn(rnd(...(k === "S" ? T.late : k === "H" ? T.walk : T.stand)))) { if (k === "M") learn("dart"); return k === "H" ? false : null; } if (gone()) return;
    if (k === "S") { if (how !== "gone") { g.still = f; return; } dim(true); A.cut && A.cut(calm ? 1 : T.dark); await wait(calm ? 1 : T.dark); if (gone()) return; drop(f); dim(false); await shutIn(rnd(...T.after)); return; }
    f.hold = false; f.lurk = false; f.pt = 0; f.pull = .8; drop(f); if (k === "H") { f.rv = null; f.go = .05; } else f.path = EV.gait.dart({ from: f.y, time: T.time * EV.EASY.quick * (soft ? T.soft : 1) });
    const was = await come(f); if (gone()) return; if (k === "H") return was; if (f.done !== "bad") learn("dart");
  }
  /** 뚫린 천장(js/breach.js) 밑으로 주민이 걸어옴(화면팀 15). 층 목록: "H:nurse", "M:이름:breakceil". 바로 나오는 판은 주민이 막 지나간 뒤에 뚫리며 나오고, 나중에 나오는 판은 먼저 구멍이 나고 주민이 그 밑을 지나옴.
     귀신은 주민이 구멍을 지난 뒤에만 나오므로 태울 수 있고, 태우고도 닫을 시간이 남음. 가끔은 주민이 탄 뒤에야 나옴. 어려 보이는 주민과 강아지 주인은 쓰지 않음. 태웠으면 true, 두고 왔으면 false(구멍만 보고 닫은 것도), 뚫리기도 주민이 보이기도 전에 닫았으면 null */
  async function broken(who, kind, from = "ceil") {
    const me = g, B = EV.breach, gone = () => g !== me || g.over; if (/^(doyun|walker)$/.test(who || "")) who = null; A.empty(); if (await shutIn(rnd(.5, 1.1)) || gone()) return null;
    const b = B.start(from, clock, { soft, calm }), lead = B.len(from), w = b.wait, look = B.look && B.look[kind]; let f = null; if (look) b.man = (R, k, o, top) => look(R, k, b, top);
    if (!who) { st.breach = b; await until(() => g.shut || gone() || clock >= b.grab); }
    else {
      f = EV.vary.even(make(["H", who])); f.balk = 0; f.x = rnd(-.2, .2); f.tx = 0; const v = f.speed * (f.far || 1), after = w > 0 && Math.random() < .2, y1 = after ? 0 : rnd(1.25, 1.85), walk = (f.y - y1) / v, late = rnd(.5, 1.2), never = B.never();          // never 셋 중 하나는 구멍만 나고 끝까지 아무도 안 내려옴(기획팀 1) · y1 주민이 여기까지 오면 나옴 · walk 거기까지 걸리는 초
      b.t = clock + Math.max(0, walk - lead - w); const born = clock + Math.max(0, lead + w - walk); b.wait = 1e9; b.out = b.grab = Infinity; st.breach = b; let shy = false, inAt = 0;
      await until(() => {
        if (gone()) return true; if (!f.on && !f.done && clock >= born && !g.shut) { f.on = true; f.born = clock; st.figs.push(f); } const open = clock >= b.t + lead;
        if (open && !shy) { shy = true; jolt(1); if (f.on && f.y > 2.2) f.go = .05; } if (f.done === "in" && !inAt) inAt = clock;          // 뚫리는 순간 멈칫
        if (open && !never && b.out === Infinity && !g.shut && (after ? inAt && clock >= inAt + late : f.y <= y1)) { b.wait = Math.max(0, clock - b.t - lead); b.out = clock; b.grab = clock + B.LATE.up + B.LATE.stay; if (f.y > 0) f.speed *= 1.2; }
        if (g.shut) return !!f.done || !f.on || st.door <= 0 && (f.y > 3.2 || f.hold); return !!f.done && (never || clock >= b.grab);
      });
    }
    if (gone()) return null; const seen = clock >= b.out && b.man, got = f && (f.born != null || clock >= b.t + lead) ? f.done === "in" : null; if (g.shut || !b.man || b.out === Infinity) { if (seen) { g.pane = true; learn("break" + from); } return got; }
    await burstIn(me, b, "break" + from); return got;
  }
  /** 뚫고 나온 것 앞에서 못 닫았을 때: 0.2초에 문을 넘어 들어옴 → 일반은 두드려 밀어내면 구멍 쪽으로 튕겨 나가고 생명력 한 칸(기획팀 6 의 fight), 못 밀어내거나 하드코어면 암전 */
  async function burstIn(me, b, kind) {
    const B = EV.breach; g.miss++; b.rush = clock; let hit = false;
    if (typeof fight === "function" && g.miss < EV.EASY.miss) { hit = true; b.push = () => EV.mash.now; if (await fight({ h: b, snd: "ceil" })) { if (g === me) st.breach = null; return; } if (g !== me) return; b.push = null; b.rush = clock; }
    g.over = true; g.mon = null; btn(false); hint(""); say(); document.body.classList.remove("is-ride", "is-hang"); A.quiet(); A.bgm(false);
    if (hit) { jolt(1); await wait(B.RUSH); } else if (soft) { A.bad(g.miss, true, true, "ceil"); await wait(.3); } else { A.pounce("ceil"); jolt(1); navigator.vibrate && navigator.vibrate([90, 40, 220]); await wait(B.RUSH); } if (g !== me) return;
    blink = 1; st.cab = 0; await wait(TN.hang.black); if (g !== me) return; st.breach = null; EV.pounce.still = B.still($("#cv"), b.kind, S.img(b.kind === "ceil" ? "br:drop" : "br:rise")); blink = 0; lose(kind);
  }
  /** 엉켜 붙은 주민들(캐릭터팀 9, 그림과 때는 js/clump.js). 빈 복도 → 굴러옴 → 마지막 등이 나가고 어둠에서 두 번 쿵 → 둘째 쿵에 문 앞 → 멈추지 않고 문턱을 넘음. 가까워진 것이 보이는 때(9m)부터 문턱까지 3초.
      일찍 닫아도 구르던 것은 제때 와서 문에 한 번 부딪힘. 값은 tense.clump */
  async function clumping() {
    const me = g, T = TN.clump, C = EV.clump, gone = () => g !== me || g.over; A.empty(); if (await shutIn(lull(T.wait)) || gone()) return; if (!C.ok) return;
    const h = st.hang = { kind: "clump", t0: clock, soft }, ev = C.THUD.map(([t, y]) => [t, () => { A.mass(y); jolt(.5 * Math.max(0, 1 - y / 9)); }]).concat(C.PAD.map((t, i) => [t, () => A.mass(9 - t * 1.6, "pad", i % 2 ? .4 : -.4)]));
    const thud = (v, z) => { A.mass(z); jolt(v); if (!soft && navigator.vibrate) navigator.vibrate(24); }; ev.push([C.OUT, () => { if (g.shut) return; if (!calm) dim(true); A.cut && A.cut(C.HERE - C.OUT); }], [C.HERE, () => { if (g.shut) return A.mass(3); dim(false); thud(.6, 1.6); }], [C.STEP, () => g.shut || thud(.5, 1.5)]); ev.sort((a, b) => a[0] - b[0]);
    let n = 0; await until(() => { if (gone()) return true; const s = clock - h.t0; while (n < ev.length && ev[n][0] <= s) ev[n++][1](); if (g.shut && g.dark && st.door < .5) dim(false); return s >= C.SILL + (g.shut ? 0 : T.sill); }); if (gone()) return;
    if (g.shut) { await until(() => gone() || st.door <= 0); if (gone()) return; g.pane = true; learn("clump"); EV.door.hit(clock, 1, { soft }); A.mass(0); jolt(soft ? .3 : .8); await wait(.5); return; }
    A.mass(0); await seized(me, h, T, "clump", "hand");
  }
  /** 떼도 승강기가 닿기 전부터 서 있음 */
  const crowd = (acts) => (g.pack = acts && /^Z/.test(acts[0]) ? EV.horde.pack(PANE() * lot("horde")) : null);
  /** 불 꺼진 층(js/unlit.js): 한 사람만 옴. 어둠 속에서 먼저 닫아도 뒤에 오던 주민은 두고 온 사람 */
  async function unlit(acts, gone) {
    const [k, a] = (acts.find((x) => /^[HM]:/.test(x)) || "").split(":"); if (!k) return; EV.unlit.begin(); await shutIn(rnd(...EV.EASY.late)); if (g.over) return; if (g.shut) { if (k === "H") gone.push(a); return; }
    const f = EV.unlit.make(person, a, k === "H"); EV.unlit.walk(f); EV.unlit.watch(f); const was = await come(f); if (g.over) return; if (k === "H" && !was) gone.push(a); if (k === "M" && !was && f.done !== "bad" && !f.fought) learn(f.kind);
    if (f.done === "bad" && !f.mir) { g.pane = true; closeDoor(); await stepIn(f); await gore(1, f); if (g.over) return; await wait(3.2); }
  }
  /** 한 층과 그 점수(js/score.js) */
  async function scored(acts) { const me = g; EV.score.start(g); await easyFloor(acts); if (g === me && !g.over) EV.score.end(g, acts); }
  async function easyFloor(acts) {
    if (acts.lie) acts = EV.waver.cast(acts);          // 헬: 믿던 단서가 가끔 거짓(js/waver.js)
    g.over = false; g.haze = false; g.nag = g.fight = g.slam = false; g.acts = acts; off = 0; g.lamp = 0; g.idle = g.idled = 0; g.bad = -1; st.figs = acts.deep ? acts.deep.figs.slice() : []; look({ hall: g.hall }); g.last = g.i === EV.EASY.L.stops - 1; g.stiff = g.stiffs && g.stiffs[g.i] != null && EV.stiff.fits(acts) ? EV.stiff.start(g.stiffs[g.i]) : null; g.nick = g.grip = g.limb = g.rushed = g.slit = g.jam = g.still = st.near = st.hang = st.ghost = st.breach = st.swarm = st.burst = null; g.won = g.dark = false; pace(g.i); g.unlit = !!acts.dark; g.dim = !acts.dark && acts.some(DARK); off = g.dim ? 3 : 0; if (/^Z/.test(acts[0])) { st.figs = g.pack || EV.horde.pack(PANE() * lot("horde")); g.pack = null; A.play("ding", { vol: .8 }); await wait(.55); await openDoor(); if (g.over) return; return horde(); } if (/^B/.test(acts[0])) { A.play("ding", { vol: .8 }); await wait(.55); await openDoor(); if (g.over) return; return bite(acts[0].split(":")[1]); } let ready = g.ready; g.ready = null; if (ready) { ready.speed = g.speed * .78 * (ready.vk || 1); st.figs = [ready]; }
    if (acts.deep) { const me = g, K = EV.abyss.KNOCK, F = acts.deep.figs; await wait(F.length ? K.still : .9); if (g !== me || g.over) return; F.forEach((f) => { f.low = true; }); if (F.length) await wait(K.hand); if (g !== me || g.over) return; } else A.play("ding", { vol: .8 }); if (g.i && !acts.deep) await wait(.55); await openDoor(g.i ? 0 : .6); if (g.over) return;
    if (!full) { const me = g; btn(false); await until(() => full || g !== me); if (g !== me || g.over) return; btn(true); if ((ready = early(acts))) { ready.speed = g.speed * .78 * (ready.vk || 1); st.figs = [ready]; } }          // 사람 그림이 아직이면 빈 복도 그대로. 그동안 닫기 단추는 안 눌림
    if (acts.ring && A.ring) { const me = g; wait(1).then(() => { if (g === me && !g.over && !g.shut && g.acts === acts) A.ring(); }); }
    if (acts.red) EV.red.walk(); const gone = []; if (acts.dark) { await unlit(acts, gone); if (g.over) return; }
    for (let i = 0; i < acts.length && !acts.dark; i++) {
      const [k, a, how] = acts[i].split(":"); const w = acts.with && acts.with[i]; if (w && k === "H") { if (!w.done && !g.shut) { drop(w); await come(w); if (g.over) return; } if (w.done !== "in") gone.push(a); continue; }          // 함께 오는 주민: 이미 걸어오고 있으므로 타기만 기다림
      if (w && !g.shut) { drop(w); await come(w); if (g.over) return; if (w.done !== "bad" && !w.fought) learn(a); continue; }          // 겹쳐 오는 귀신(헬)
      if (g.shut) { if (k === "H") gone.push(a); continue; }
      if (/^(tail|ahead)$/.test(how) && acts.tail) { const f = acts.tail; drop(f); await come(f); if (g.over) return; if (f.done === "bad" && !f.mir) { g.pane = true; closeDoor(); await gore(1, f); if (g.over) return; await wait(3.2); } else if (k === "H") { if (f.done !== "in") gone.push(a); } else if (f.done !== "bad") learn(a); continue; }
      if (k === "N") { if (!EV.EASY.sneak) continue; const r = await sneak(a); if (g.over) return; if (r === "left") { lost(a); EV.music.grief(); } break; }          // 좀비 몰래 주민 구하기(js/sneak.js). 혼자만 둠
      if (a === "tentacle") { await feelers(); if (g.over) return; continue; }
      if (how === "linger") { A.empty(); if (await shutIn(rnd(...EV.EASY.lull.late))) { if (g.over) return; gone.push(a); continue; } }          // 빈 복도인 줄 알았는데 늦게 옆문에서 나오는 진짜 주민. 나오기 전에 닫아도 두고 온 사람(콜린스 「무조건 닫아버리면 시민 구하지 못하는 걸로」). 창으로 달려와 두드림
      if (how === "breakfloor") { await broken(null, a, "floor"); if (g.over) return; continue; }          // 바닥은 주민 없이, 뚫리자마자 나옴
      if (how === "breakceil" || k === "H" && /:breakceil$/.test(acts[i + 1] || "")) { const h = k === "H" ? a : null, got = await broken(h, h ? acts[++i].split(":")[1] : a); if (g.over) return; if (h && got === false) gone.push(h); continue; }
      if (k === "M" && /^(hang|bend|lean|peek|nun|clump|limbs|pry)$/.test(a) && !(a === "bend" && EV.fold.has())) { await { pry: prise, clump: clumping, limbs: limbing, nun: nunning, hang: hanging, bend: bending, lean: leaning, peek: leaning }[a](a, how); if (g.over) return; continue; }
      if (k === "M" && /^(gasp|drag)$/.test(a)) { await (a === "gasp" ? gasping() : dragging()); if (g.over) return; continue; }
      if (LURK(acts[i])) { if (await lurking(k, a, how, !i && ready) === false) gone.push(a); if (g.over) return; continue; }
      if (k === "S" || a === "blink") { await (a === "nun" ? nunFar(how) : blinking(k, a, how)); if (g.over) return; continue; }
      if (k === "E" && acts.deep) { await shutIn(EV.abyss.KNOCK.stay); if (!g.shut && !g.over) closeDoor(); continue; }          // 지하: 두드리기만 하던 주민이 열린 문 앞에 가만히 서 있음
      if (k === "E") { g.idle = clock + (/^(soak|creep)$/.test(a) ? 9 : 1.2); A.empty(); const wet = /^(soak|creep)$/.test(a); if (a === "red") EV.red.far(); else if (wet) EV.flood[a](); else if (acts.clue) popTease(acts.clue); await shutIn(wet ? EV.flood.STAY[a] : acts.ring ? EV.EASY.ring : rnd(...EV.EASY.bare)); if (!g.shut) closeDoor(); continue; }
      await shutIn(how === "linger" ? 0 : !i && ready ? .15 : i && !/^[PDX]/.test(acts[i - 1]) ? .7 : i ? .2 : k === "X" ? .5 : rnd(EV.EASY.late[0], know() && Math.random() < .45 ? 3 : EV.EASY.late[1]) * (acts.soon ? .4 : 1)); if (g.shut) { i--; continue; }
      if (a === "bite") { await chaser(); if (g.over) return; continue; }
      if (k === "X" && a === "moth") { await mothy(); if (g.over) return; continue; }
      if (/[PDX]/.test(k) && (S.flat(st.hall) || S.doors(st.hall).length < (k === "X" ? 2 : 1)) && !(k === "X" && (S.aisle || /^(hair|rats|roaches|wall|rail)$/.test(a)))) continue; if (k === "P") { await peek(a); continue; } if (k === "D") { await empty(); continue; } if (k === "X") { await (a === "rats" ? swarming("rat", how === "dark", acts[i + 1]) : a === "roaches" ? swarming("roach", how === "dark", acts[i + 1]) : a === "hair" ? hairy() : /^(wall|rail)$/.test(a) ? bursting(a) : cross(a === "watch")); if (g.over) return; continue; }
      const f = !i && ready || make([k, a]); if (f === ready) drop(f); else f.born = clock; if (acts.deep && acts.deep.figs.length === 1) { const s = acts.deep.figs[0].x > 0 ? -1 : 1; f.x = f.tx = s * .3; f.pan = s; }          // 두드리는 주민에게 가려지지 않게 다른 쪽으로
      if (acts.cut && !NEW3[f.kind]) f.cut = true; else if (acts.snuff && !/^pop|stalk|heel/.test(how || "")) f.snuff = acts.snuff; if (k === "H") { if (st.ghost) { const G = st.ghost; f.x = f.tx = -.12; until(() => f.y < TN.nun.pass || st.ghost !== G).then(() => { if (st.ghost === G) st.ghost = null; }); } if (g.still) f.x = f.tx = -g.still.s * TN.blink.pass; company(acts, i, f); if (acts.clue && !i) popTease(acts.clue); } else if (/^M:.*:with$/.test(acts[i + 1] || "")) company(acts, i, f); if (f.snuff === "behind" && acts.tail) { f.follow = acts.tail; acts.tail.clear = 1; } if (EV.waver.start(f, how)) { } else if (how === "turn") { f.x = f.tx; f.y = 8; f.rv = f.kind ? .3 : f.dimmed = .3; f.path = EV.gait.back({ who: f.rig, look: f.kind && f.who, near: nearT() * (f.human ? 1 : 1.35), turn: f.human, peek: 0 }); } else if (f.kind === "crawl" && how === "popside" && S.doors(st.hall) && !S.flat(st.hall)) sideBurst(f); else if (/^pop/.test(how || "") && f.kind !== "crawl") popStart(f, how); else if (f.kind === "shade") EV.red.shade(f); else if (how === "legs" || f.kind === "white") EV.red.legs(f); else if (how === "stalk") stalkStart(f); else if (how === "heel") heelStart(f); else if (how === "flee") fleeStart(f); else if (EV.EASY.doors[how] && S.doors(st.hall) && !S.flat(st.hall)) sideStart(f, how); else if (EV.EASY.doors[how]) { }  else if (how && f.kind !== "crawl") darkStart(f, how); else if (NEW3[f.kind] && !soft) { if (!await popDark(f)) { if (g.over) return; learn(a); continue; } } else if (f.gait && !NEW3[f.kind]) { f.hold = false; f.path = f.gait(); f.y = f.path(0).y; } if (acts.both) amid(f, acts.both); const was = await come(f); if (g.over) return;
      if (k === "H" && !was) gone.push(a); if (k === "M" && !was && f.done !== "bad" && !f.fought) learn(a);
      if (f.done === "bad" && !f.mir) { g.pane = true;          // 바로 다음 이동에는 창문 연출이 없음
        closeDoor(); await stepIn(f); await gore(1, f); if (g.over) return;
 await wait(3.2);
      }
    }
    if (!g.shut) { g.idle = clock; g.nag = true; await shutIn(4.5); g.nag = false; if (!g.shut) closeDoor(); }
    await until(() => st.door <= 0 || g.over); if (g.over) return; if (acts.deep) acts.deep.figs.forEach((f) => { f.low = false; f.kn = clock + .9 + f.hs * .7; }); { const me = g, z = st.figs.find((f) => f.spr && !f.fought), out = () => g !== me || g.over; if (z) { await until(() => z.y <= .56 || out()); if (out()) return; z.spr.end = true; await splat(z, out); if (out()) return; z.kind = ""; z.on = false; z.done = "out"; g.pane = true; } } if (acts.includes("E:red") || acts.red === "pane" && !gone.length && !g.rushed && !st.figs.some((f) => f.y > 0)) { await EV.red.pane(); if (g.over) return; } if (acts.includes("E:sheet")) { await EV.flood.pane(); if (g.over) return; } if (g.rushed) { const r = g.rushed, t = clock + 1.6; await until(() => (g.won || r.rush && r.rush.hit) || clock > t); if (!acts.pane) await wait(.75); st.figs.forEach((f) => { f.rush = null; }); r.rush = null; g.rushed = null; g.pane = true; } st.figs.filter((f) => f.y > 0).forEach((f) => blocked(f)); if (gone.length) EV.music.grief(); gone.forEach(lost);
    if (gone.length) await plead(gone[0]); else if (st.figs.some((f) => f.kind && f.done === "out" && (acts.pane || EV.bang.WATCH.includes(f.kind)))) {
      const f = st.figs.find((x) => x.kind); if (acts.pane === "mutter" && await mutter(f)) return; await face(f, acts.pane === "slam" && !EV.bang.WATCH.includes(f.kind));
    }
  }
  /** 두고 옴. 같은 얼굴이 두 번 나오는 판이 있어 층은 모두 적음(이미 적은 것은 고치지 않음: g.kept 가 같은 것을 들고 있음) */
  const lost = (h) => { g.left.push(h); g.at = Object.assign({}, g.at, { [h]: [...((g.at || {})[h] || []), (g.num || [])[g.i]] }); };
  const PANE = () => (g && g.duo ? -g.duo.pane : -EV.fx.win().x);                                                    // 왼쪽 문짝 창의 가운데(m)
  /** 닫힌 문 너머의 것이 갈 창(m). 몸이 치우친 쪽, 한가운데면 층과 종류로 왼쪽 · 오른쪽을 정함(함께 하기의 두 휴대폰이 같게 주사위를 쓰지 않음). 한 번 정하면 그대로 */
  const lot = (k) => ([...String(k)].reduce((a, c) => a + c.charCodeAt(0), 0) + ((g.num || [])[g.i] || 0) + (g.i || 0)) % 2 ? 1 : -1;
  const paneOf = (f) => { const a = Math.abs(f.x), s = f.x > 0 ? 1 : -1; if (!f.pan) f.pan = a > .03 ? s : lot(f.kind || f.rig); else if (a > .15) f.pan = s; return -PANE() * f.pan; };
  /** 창 앞까지 발을 옮겨 옆으로 감. 멈춰 선 채 미끄러지거나 한 번에 옮겨 놓지 않음. 다 왔으면 true */
  function sidle(f, x, dt) { const d = x - f.x, v = Math.min(1.5, Math.abs(d) * 8 + .1), m = Math.min(Math.abs(d), v * dt); f.x += Math.sign(d) * m; if (f.step !== 0) { f.amp = Math.abs(d) < .02 ? 0 : Math.min(.6, v / 2); f.ph = (f.ph || 0) + m * S.KX / 1.1; } return Math.abs(d) < .001; }
  /** 달려오는 좀비: 문이 닫히는 만큼 창 쪽으로 꺾어 옴. 걸음마다의 흔들림은 남김. B.run 이 자리를 새로 놓은 뒤 부름 */
  const veer = (f) => { if (!g.shut) return; const X = paneOf(f), q = ss(1 - st.door), w = f.k % 2 ? .06 : -.06; f.x = (f.x - w) * (1 - q) + X * q + w * (1 - .5 * q); };
  /** 남은 길을 같은 빠르기로 마저 달려 유리에 닿음. at(그림) 마지막에 설 자리 */
  async function dashTo(f, at, gone) {
    const y0 = f.y, x0 = f.x, T = Math.max(.14, (y0 - .14) / 5.5), k0 = f.k || 0, who = (n) => ((k0 + n) % 2 ? "bite-5" : "bite-4"), N = Math.floor(T / .125), X = at(who(N)), t0 = clock; let k = 0;
    await until(() => { const t = clock - t0, q = Math.min(1, t / T), n = Math.min(N, Math.floor(t / .125)); f.who = f.rig = who(n); if (n !== k) { k = n; if (!A.horde) A.step(Math.max(.4, f.y), { run: true, x: f.x, vol: 1 }); } f.y = y0 + (.14 - y0) * q; f.x = x0 + (X - x0) * ss(q); f.lean = (f.lean || 0) * (1 - q); return q >= 1 || gone(); }); f.k = k0 + N; return X;
  }
  /** 유리 바로 앞에 세움 */
  const stand = (f, x) => { f.on = false; f.hold = true; f.path = f.exit = f.door = null; f.rv = null; f.sil = false; f.turn = 1; f.yaw = f.lean = f.tilt = f.armF = f.crouch = f.run = 0; f.x0 = x; f.loom = 0; f.palms = null; f.noArm = false; f.hits = 0; };
  /** 두고 온 주민(화면팀 5, 콜린스 「죄책감이 느껴지게」). 창으로 달려와 두드리다 점점 약해지고, 손을 내린 채 이쪽을 봄. 시간표는 fx.js 의 PLEAD */
  async function plead(who) {
    const me = g; let f = st.figs.find((x) => x.rig === who && !x.kind); if (!f) { f = person(who, { step: null, y: 4.5 }); st.figs.push(f); }
    let x = paneOf(f); if (st.figs.some((v) => v !== f && v.y > 0 && v.y < 1.4 && v.x * x > 0)) x = -x; const y0 = f.y, X0 = f.x, R = Math.min(1, Math.max(.25 + y0 / 7, Math.abs(x - f.x) / .9)), a0 = f.armF || 0; stand(f, x); g.side = x > 0 ? "R" : "L"; f.step = null; let t = 0, was = clock; const run = (fn) => until(() => { t += clock - was; was = clock; return g !== me || fn(); });
    await run(() => { const q = Math.min(1, t / R), e = q * q * (3 - 2 * q), y = y0 + (.13 - y0) * e; f.ph += (f.y - y) / 1.7; f.y = y; f.x = X0 + (x - X0) * e; if (q <= .55) f.armF = a0 * (1 - q); f.run = f.amp = Math.max(Math.min(1, y0 / 2), Math.min(.6, Math.abs(x - X0) * 2)) * (1 - ss((q - .7) / .3)); if (q > .55) EV.fx.reach(f, (q - .55) / .45); return q >= 1; }); if (g !== me) return;
    const i = g.pleads || 0, K = EV.taken.begin(f, i, g, !know(), soft), T = K.T, off0 = off, P = EV.EASY.people[who], name = P[0], c = $("#count"); g.pleads = i + 1; f.run = f.amp = 0; g.pane = true; t = 0; was = clock; let k = 0, told = 0, said = false; const M = EV.EASY.memo[who];
    /* 뒤에 붙어 온 것이 있었으면: 두드리는 동안 윤곽이 와서 서고, 등이 나간 사이에 없어지고 그 자리에서 눈빛과 손가락이 이어짐(taken.js). 학생이면 나오지 않음 */
    const bk = !K.safe && st.figs.find((x) => x.tail && x.tail.rig === who && x.done === "out"), by = bk ? bk.y : 0, bx = bk ? bk.x : 0; if (bk) { stand(bk, -x * .75); bk.rv = 0; }
    await run(() => {
      while (T.hit[k] && t >= T.hit[k][0]) { if (A.beg) A.beg(T.hit[k][1], k); else if (k === 0 || k === 6) A.tap(0, k ? 2 : 3); k++; }          // A.beg(세기, 몇 번째) 가 있으면 한 번 칠 때마다 부름
      if (t < T.yank) EV.fx.plead(f, t, T, i);
      if (bk) { const q = ss(t / (T.still - .15)), y1 = by + (.55 - by) * q; bk.ph += (bk.y - y1) / 1.7; bk.y = y1; bk.x = bx + (bk.x0 - bx) * q; bk.amp = q > 0 && q < .95 ? 1 : 0; if (t >= T.turn && !bk.fade) { bk.fade = 1; drop(bk); } }
      const lamps = EV.taken.tick(t, (step) => { if (A.taken) A.taken(K.kind, step, soft); else if (step === "yank") A.play("body1", { vol: soft ? .3 : .8, rate: .8 }); else if (step === "thud") A.play("slam3", { vol: .9, rate: .85 }); if (step === "thud") { EV.door.hit(clock, 1, { soft }); jolt(.6); } }); if (lamps != null) off = Math.max(off0, lamps);
      if (told < 1 && t >= T.tell - .4) { told = 1; c.classList.add("is-off"); }                                                             // 사람 수 창이 꺼졌다가 두고 온 수로 켜짐
      if (told < 2 && t >= T.tell) { told = 2; c.classList.remove("is-off"); c.classList.add("is-left"); c.innerHTML = `두고 옴 ${g.left.length}`; A.sorry && A.sorry(i); }
      if (!said && t >= T.still) { said = true; say(M[0], M[3]); }
      return t >= T.end;
    });
    if (g === me) { off = K.safe ? off0 : Math.max(off0, 2); st.cab = K.cab; st.glass = []; const h = clock; st.items.push({ n: M[4], t: clock }); A.drop && A.drop(/tangerine|receipt/.test(M[4]) ? 2 : 1); g.grief = { i, name, at: g.num[g.i] }; until(() => { const e = (clock - h) / 3; st.cold = Math.max(0, 1 - e); return g !== me || e >= 1; }).then(() => { c.classList.remove("is-left", "is-off"); if (g === me) { st.cold = 0; count(); } }); }
  }
  /** 맞게 닫은 괴물이 창 앞까지 옴. 치는 쪽(hit)과 보기만 하는 쪽이 여기까지는 똑같아서, 문을 닫고 나서도 어느 쪽일지 모름.
   *  보기만 하는 쪽: 칠 때가 되면 승강기 소리까지 뚝 끊기고, 유리에 닿을 만큼 다가와 승강기 안의 빛에 얼굴이 드러난 채 꼼짝 않고 이쪽을 봄 → 내려가면 층과 함께 위로 사라짐 */
  async function face(f, hit) {
    if (f.kind === "drag") return climb(f); const me = g; g.pane = true; if (f.kind === "back") { f.who = f.rig + (/-r2/.test(f.who) || f.who === f.rig ? "" : /1/.test(f.who) ? "-1" : "-b"); f.turn = 1; f.lift = 0; } await near(f, paneOf(f), .36, .3 + f.y * .12, true); if (g !== me) return;
    if (f.kind === "back") for (const w of [f.rig + "-1", f.rig]) if (f.who !== f.rig && f.who !== w) { await wait(.35); if (g !== me) return; f.who = w; f.step = null; EV.turn.sound("neck", f); }          // 유리 앞에서 고개가 마저 돌아옴
    f.rv = 1; if (hit) return pound(f);
    await wait(.55); if (g !== me || g.over) return; const y0 = f.y, t0 = clock; A.hush && A.hush(3.4); await until(() => { const q = ss((clock - t0) / .8); f.y = y0 + (.06 - y0) * q; f.glow = 1.05 + 1.15 * q; return g !== me || q >= 1; }); if (g !== me) return; await wait(1.7);
  }
  /** 유리 앞에서 치지 않고 중얼거림(js/mutter.js). 그림이 없는 괴물이면 false */
  async function mutter(f) {
    const me = g, x = paneOf(f), M = EV.mutter, T = M.T; if (f.kind === "back" || !M.ready(f, x > 0 ? 1 : -1)) return false; g.pane = true; const X0 = f.x, y0 = f.y, y1 = .17, L = Math.min(1.6, .55 + y0 * .3), arm = f.palms || f.armF; f.noLit = true; let t = 0, was = clock;
    stand(f, x); f.step = null; f.ghost = false; f.ph = f.ph || 0;
    await until(() => { t += clock - was; was = clock; const e = ss(t / L), y = y0 + (y1 - y0) * e; f.ph += Math.abs(f.y - y) / 1.7; f.y = y; f.x = X0 + (x - X0) * e; f.amp = Math.min(1, Math.max(Math.abs(y0 - y1), Math.abs(x - X0) * 2)) * (1 - ss((t / L - .7) / .3)); if (arm) { f.palms = null; f.noArm = false; f.armF = 0; if (t < .3) EV.fx.claw(f, 1 - t / .3, clock); } M.dim(f, t / L); f.x = M.put(f, f.x); return g !== me || t >= L; }); if (g !== me) return true;
    f.amp = 0; f.step = 0; f.palms = null; f.noArm = false; f.armF = 0; await wait(T.still); if (g !== me) return true; M.start(f, x, clock, soft); await wait(T.talk); return true;
  }
  /** 창 너머에 남은 것이 서 있던 자리에서 창 한쪽(x) 앞까지 정말 걸어옴(run 이면 뛰어옴). 갑자기 나타나거나 서서히 나타나지 않음 */
  async function near(f, x, y, T, run) {
    const me = g, X0 = f.x, y0 = f.y, side = Math.min(.6, Math.abs(x - X0) * 2); T = Math.min(run ? .8 : 2.2, Math.max(T, Math.abs(x - X0) / .9)); stand(f, x); f.step = null; f.ghost = false; f.ph = f.ph || 0; let t = 0, was = clock;
    await until(() => { t += clock - was; was = clock; const q = Math.min(1, t / T), e = q * q * (3 - 2 * q), v = y0 + (y - y0) * e; f.ph += Math.abs(f.y - v) / 1.7; f.y = v; f.x = X0 + (x - X0) * Math.min(1, e * 1.25); f.amp = Math.min(1, Math.max(Math.abs(y0 - y), side)) * (1 - ss((q - .75) / .25)); f.run = run ? f.amp : 0; return g !== me || q >= 1; }); f.amp = f.run = 0; f.step = 0;
  }
  const mixUp = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);
  /** 서는 층의 번호. 한 번에 여러 층 내려가는 길은 난이도의 way(data.js levels)에서 뽑아 한 층씩 가는 길과 섞음. 세 층 넘게 가는 길은 이웃하지 않고, 마지막에 서는 층은 2층. 4층은 없는 건물. 판마다 다름 */
  function stops(n) {
    const H = EV.EASY.L.half; if (H) for (;;) { const w = H.flatMap((m, k) => { const by = pick(EV.EASY.L.way[k]); for (;;) { const a = mixUp(by.concat(Array(m - by.length).fill(1))); if (!a.some((v, i) => v > 2 && a[i + 1] > 2)) return a; } }); if (w[H[0] - 1] > 2 && w[H[0]] > 2) continue; let v = EV.EASY.from; return [v].concat(w.map((k) => (v = EV.fx.label(v, k)))); }          // 심연: 30층에서 꼭 섬
    const by = pick(EV.EASY.L.way); for (;;) { const w = mixUp(by.concat(Array(n - 1 - by.length).fill(1))); if (w.some((v, i) => v > 2 && w[i + 1] > 2)) continue; let v = EV.EASY.from; return [v].concat(w.map((k) => (v = EV.fx.label(v, k)))); }
  }
  const cast = () => g && g.cast || EV.EASY.first, hallOf = (n) => "h" + String(n).padStart(2, "0");
  /** 떼(js/swarm.js)는 한 판에 하나만, 늘 뒤에 누가 옴. 판마다 돌아가며: 뛰어오는 주민(그 판의 :run 주민) → 쫓아오는 좀비(그 판의 crawl · grin 대신) → 다 지나간 뒤 걸어오는 괴물. 주민과 괴물 수는 그대로. 쥐 · 바퀴벌레는 판마다 번갈아. 바닥 구멍은 좀비와 괴물에게만. 층 표에는 따로 적지 않음. 끄기는 data.js 의 EASY.swarm */
  const BUSY = /M:(tentacle|pry|limbs|clump)|X:(moth|hair)|^[NZB]:/;          // 손이 바쁘거나 떼가 오는 층. 떼 · 승강기 안 이벤트 · 창을 덮는 머리카락은 이 옆에 두지 않음
  function swarmIn(list) {
    if (!EV.EASY.swarm || !EV.swarm || list.flat().some((x) => /^X:(rats|roaches)/.test(x))) return; const n = +localStorage.getItem("ev.runs") || 0, kind = n % 2 ? "X:rats" : "X:roaches";
    const at = (re) => pick(list.map((f, i) => i).filter((i) => i >= 2 && i < list.length - 1 && !list[i].hell && list[i].length === 1 && ![i - 1, i + 1].some((j) => BUSY.test(list[j].join())) && re.test(list[i][0]))), way = () => kind + (Math.random() < .5 ? ":dark" : "");
    const W = [() => { const i = at(/^H:\w+:run$/); if (i == null) return; list[i] = [kind + ":dark", list[i][0].replace(/run$/, "flee")]; return true; }, () => { const i = at(/^M:(crawl|grin)/); if (i == null) return; list[i] = [way(), "M:bite"]; return true; }, () => { const i = at(/^M:(noface|dup|smile|grin|nun|back)(:(turn|heel))?$/); if (i == null) return; list[i].unshift(way()); return true; }];
    for (let k = 0; k < 3; k++) if (W[(n + k) % 3]()) return;
  }
  /** 한 판의 층을 뽑음(js/deal.js). 첫 화면에 있는 동안 미리 뽑아 첫 복도 그림을 받아 둠. 첫 판에는 떼가 없음. 못 뽑으면 null: data.js 의 고정된 층 표를 씀. 최근 세 판에 나온 것은 localStorage 의 ev.seen */
  let ahead = null, loaded = false, full = false, hurry = null; const SEEN = () => { try { return JSON.parse(localStorage.getItem("ev.seen")) || {}; } catch (e) { return {}; } };
  const shuffle = () => { const first = !+localStorage.getItem("ev.runs") && EV.level.now === "normal"; for (let t = 0; t < 4; t++) { const r = EV.deal.run(SEEN(), { first, doors: (h) => S.doors(hallOf(h)), dress: first ? null : (l) => { if (EV.EASY.L.twin) EV.twin.dress(l); swarmIn(l); } }); if (r && (t > 2 || first || !EV.EASY.L.twin || r.list.flat().some((x) => /^M:twin/.test(x)))) return r; } return null; };
  const prep = (n = 2) => { ahead = ahead || shuffle(); (ahead ? ahead.halls : EV.EASY.halls).slice(0, n).forEach((n) => S.fetchHall(hallOf(n))); };
  /** 첫 화면에서 난이도를 바꿈: 미리 뽑아 둔 판을 버리고 다시 뽑음 */
  EV.level.on = () => { ahead = null; if (loaded) { sign(EV.EASY.from); S.size(); setTimeout(prep, 60, full ? 2 : 1); } else prep(1); };
  /** 심연에서 바로 앞 층에 귀신을 태웠으면 다음 길에 유리에 비친 입(go 의 mon 과 같음). d 그 길의 초 */
  const mirrored = (d) => { const m = g.mir; g.mir = null; if (!m) return { d, seen() {} }; const l = g.aboard.filter((h) => h !== m.rig); return { d: m.maw > 1 ? 20 : Math.max(d, 6.4), plain: false, kind: "mirror", mon: m, maw: m.maw, pal: pick(l.length ? l : [null]), seen() { count(); if (!m.maw) A.bad(g.miss, false, true, m.kind); } }; };
  /** 심연의 1층(js/abyss.js): 도착했는데 문이 안 열리고, 숫자가 꺼진 채 더 내려감. 끝까지 내려가면 true */
  async function ground(from = 2) {
    const me = g, B = EV.abyss, T = B.T, gone = () => g !== me || g.over, plain = { plain: true, kind: "", jump: "", inside: null, side: 1, maw: 0, hop: 0, mon: null, pal: null, trail: false, dim: false, figs: [] }, g0 = .55;
    const over = (sec, fn) => { const t0 = clock; return until(() => { const q = Math.min(1, (clock - t0) / sec); if (!gone()) fn(q); return gone() || q >= 1; }); };
    btn(false); await both(S.fetchHall(T.hall)); if (gone()) return false; g.hall = st.next = T.hall; A.corridor(25);
    const mr = mirrored(T.ride); await easyRide(Object.assign({}, plain, mr, { from, n: EV.fx.count(from, 1), light: base.map((v, j) => v * (1 - g0 * EV.EASY.tense.gloom.k[j])).concat(1.1), gloom: g0 })); if (gone()) return false; mr.seen();
    /* 다 왔다: 도착음, 복도가 밝아짐 */
    A.bgm(false); A.play("ding", { vol: .9 }); await over(T.warm, (q) => { g.gloom = st.gloom = g0 * (1 - B.ss(q)); st.grey = 1 - .7 * B.ss(q); }); await wait(T.hope); if (gone()) return false;
    /* 문이 열리려다 걸림 */
    A.strain && A.strain(.7); await over(T.catch[1], (q) => { st.door = T.catch[0] * B.ss(q / .35) * (q < .82 ? 1 + .18 * Math.sin(q * 60) * (calm ? 0 : 1) : 1 - B.ss((q - .82) / .1)); }); if (gone()) return false;
    st.door = 0; A.slam(soft ? 0 : 1, 0, "slide"); EV.door.hit(clock, .5, { soft }); jolt(soft ? .2 : .5); await wait(T.still);
    for (let i = 0; i < T.lamp.length; i++) { if (gone()) return false; off = i + 1; A.play("zap", { vol: .25 + i * .1 }); await wait(T.lamp[i]); }
    await wait(T.dark); if (gone()) return false;
    /* 숫자가 꺼짐 */
    for (const s of calm ? [] : T.flick) { st.blank = !st.blank; st.cab = st.blank ? .55 : 1; await wait(s); if (gone()) return false; }
    st.blank = true; $("#sign b").textContent = ""; st.cab = .55; A.play("cut", { vol: .5 }); await wait(T.off); if (gone()) return false;
    /* 더 내려감 */
    jolt(soft ? .4 : 1); A.play("groan", { vol: soft ? .2 : .45, rate: .7 }); EV.door.hit(clock, .4, { soft }); st.cab = .8; A.bgm(true); A.deep && A.deep(1);
    st.next = "h01";          // 지하에서는 로비가 다시 보이지 않게
    await easyRide(Object.assign({}, plain, { from: 1, n: T.down.n, d: T.down.d, light: B.DEEP[T.down.n], gloom: .9, scene: (P) => { for (let j = 1; j < T.down.n; j++) P[j] = { light: B.DEEP[j], figs: [], grey: 1 }; } })); return !gone();
  }
  /** 심연의 지하 층(js/abyss.js): 유리를 두드리기만 하는 주민과 덮치는 주민. 층 숫자는 꺼진 채. 다 지나가면 true */
  async function deep() {
    const me = g, B = EV.abyss, K = B.KNOCK, gone = () => g !== me || g.over, plan = B.cast(g.left, g.aboard), tap = (v, x) => (A.beg ? A.beg(v, 0) : A.tap(1, 2));
    st.blank = true; $("#sign b").textContent = ""; g.i = EV.EASY.L.stops - 1; g.num = []; g.stiffs = g.slams = null; g.deep = true; pace(g.i);
    for (let i = me.deepAt || 0; i < plan.length; i++) {
      mark(i + 1, { ground: "deep", deepAt: i }); const mr = mirrored(plan[i].d), o = Object.assign({}, plan[i], { d: mr.d }); await both(S.fetchHall(o.hall)); if (gone()) return false; st.next = o.hall;
      const figs = o.tap.map((h, j) => { const f = person(h, { step: 0, y: .15, meek: true, x: 0, hs: (i + j) % 2 }); f.pan = f.hs ? 1 : -1; stand(f, paneOf(f)); f.x = f.x0; f.rv = 1; f.amp = 0; f.kn = clock + o.d + .5 + j * .9; f.up = 1; return f; });
      /* 두드리는 몸짓: 닫힌 유리에서만. 문이 열리기 전에 손을 내리고, 다 닫히면 다시 올림 */
      figs.forEach((f) => { let was = clock; until(() => { const dt = clock - was; was = clock; if (gone() || f.dead) return true; f.up = Math.max(0, Math.min(1, f.up + (f.low || st.door > .02 ? -1 : 1) * dt / K.hand)); if (B.knock(f, clock - f.kn, f.up, f.hs) && !f.low && st.door <= .02) tap(st.move && clock < f.kn ? K.far : K.v); return false; }); });
      if (figs.length) for (const t of [K.early, K.early - .36]) wait(o.d - t).then(() => { if (!gone()) tap(K.far); });
      await easyRide({ plain: true, kind: "", maw: 0, mon: null, pal: null, ...mr, from: 1, n: o.n, d: o.d, jump: "", inside: null, side: 1, hop: 0, trail: false, dim: false, light: B.LAMP, gloom: B.GLOOM, figs, scene: (P) => { for (let j = 1; j < o.n; j++) P[j] = { light: B.DEEP[3 + j % 3], figs: [], grey: 1 }; } }); if (gone()) return false; mr.seen();
      g.hall = o.hall; const acts = o.take.length ? o.take.map((k, j) => "M:" + k + (j ? ":with" : "")) : ["E:"]; acts.deep = { figs }; await scored(acts); if (gone()) return false; if (figs.length) await wait(K.every); if (gone()) return false; figs.forEach((f) => wait(3).then(() => { f.dead = true; }));
    }
    g.deep = false; return true;
  }
  /** 심연의 맨 아래(js/abyss.js 의 END). 문을 닫지 않고 참으면 모두 타고 위로, 닫으면 계속 내려감. 끝 화면까지 감 */
  async function bottom() {
    const me = g, B = EV.abyss, E = B.END, K = B.KNOCK, ss = B.ss, gone = () => g !== me || g.over, W = Math.abs(PANE()), tap = (v) => (A.beg ? A.beg(v, 0) : A.tap(1, 2)), plain = { plain: true, kind: "", jump: "", inside: null, side: 1, maw: 0, hop: 0, mon: null, pal: null, trail: false, dim: false };
    const over = (sec, fn, out = gone) => { const t0 = clock; return until(() => { const q = Math.min(1, (clock - t0) / sec); if (out()) return true; fn(q); return q >= 1; }); };
    const put = (h, x, y, o) => { const f = person(h, { step: 0, x: 0, y }); stand(f, x); f.x = x; f.rv = 1; f.amp = 0; f.pet = ""; return Object.assign(f, o); };
    /** 걸어서 옮김. 멈추면 발도 멈춤 */
    const move = (f, x, y, sec, out = gone) => { const x0 = f.x, y0 = f.y; let k = Math.floor(f.ph * 2); f.step = null; return over(sec, (q) => { const e = ss(q), was = f.y; f.y = y0 + (y - y0) * e; f.x = x0 + (x - x0) * e; f.ph += Math.abs(was - f.y) / 1.4; f.amp = Math.min(1, 4 * q, 4 * (1 - q)); const n = Math.floor(f.ph * 2); if (n !== k) { k = n; A.step(Math.max(.3, f.y), { x: f.x, shoe: SHOE[f.rig] }); } }, out).then(() => { f.amp = 0; f.step = 0; }); };
    await both(S.fetchHall(E.hall)); if (gone()) return; st.blank = true; $("#sign b").textContent = ""; st.next = E.hall; g.acts = []; g.stiff = g.rushed = null; g.pinch = true;
    const figs = B.crowd(g.left, g.aboard).map((h, i) => put(h, B.ROW[i][0] * W, B.ROW[i][1], { hs: i % 2 ? 1 : 0, kn: clock + E.d + .4 + i * 1.1, up: i < 2 ? 1 : 0, tap: i < 2 })), boss = put("guard", 0, E.boss, { sil: true, rv: 0, boss: true });
    figs.filter((f) => f.tap).forEach((f) => { let was = clock; until(() => { const dt = clock - was; was = clock; if (gone() || f.dead) return true; f.up = Math.max(0, Math.min(1, f.up + (f.low || st.door > .02 ? -1 : 1) * dt / K.hand)); if (B.knock(f, clock - f.kn, f.up, f.hs) && !f.low && st.door <= .02 && !st.move) tap(K.v); return false; }); });
    /* 내려가는 동안부터 여럿이 두드리는 소리가 겹쳐 들림 */
    A.bgm(false); for (let t = E.d - E.early, k = 0; t < E.d; t += .62 - .03 * k, k++) wait(t).then(() => { if (!gone()) tap(K.far + .012 * k); });
    const mr = mirrored(E.d); if (mr.maw > 1) { await easyRide(Object.assign({}, plain, mr, { from: 1, n: E.n, light: E.lamp, gloom: E.gloom, figs: [] })); return; }          // 마지막 지하 층에서 귀신을 태움
    await easyRide(Object.assign({}, plain, { from: 1, n: E.n, d: E.d, light: E.lamp, gloom: E.gloom, figs: [boss, ...figs], scene: (P) => { for (let j = 1; j < E.n; j++) P[j] = { light: B.DEEP[2 + j], figs: [], grey: 1 }; } })); if (gone()) return; g.hall = E.hall;
    await wait(E.still); if (gone()) return; figs.forEach((f) => { f.low = true; }); await wait(K.hand + .4); if (gone()) return;
    await openDoor(); if (gone()) return; A.hush && A.hush(E.look); const shut = () => gone() || g.shut;
    /* 참는 동안: 등이 하나씩 꺼지고 그때마다 한 걸음 */
    await shutIn(E.look); for (let i = 0; i < 3 && !shut(); i++) { off = i + 1; A.play("zap", { vol: .25 + .08 * i }); figs.forEach((f, j) => wait(.25 + .07 * j).then(() => { if (!shut()) move(f, f.x * (j > 2 ? .88 : 1), j < 2 ? Math.max(.06, f.y - .04) : Math.max(.3 + .12 * j, f.y - E.near), E.step, shut); })); await shutIn(E.beat); }
    if (!shut()) { blink = 1; g.dark = true; A.play("cut", { vol: .5 }); if (!calm) st.cab = .05; figs.forEach((f, j) => { if (j < 2) { f.y = .03; f.loom = soft ? 0 : .12; f.tilt = (f.x > 0 ? -1 : 1) * .1; } else f.y = .16 + .1 * j; }); await shutIn(E.dark); blink = 0; g.dark = false; st.cab = 1; off = 3; await shutIn(E.stare); }
    if (gone()) return;
    if (g.shut) {
      /* 닫음 */
      st.cab = 1; blink = 0; g.dark = false; await until(() => st.door <= 0 || gone()); if (gone()) return; figs.forEach((f) => { f.loom = 0; f.y = Math.max(.15, f.y); }); A.hush && A.hush(4); await wait(1.5); if (gone()) return; off = 5; A.play("zap", { vol: .4 }); await wait(1.3); if (gone()) return; figs.forEach((f) => { f.dead = true; });
      st.next = "h01"; const light = [0, 0, 0, .1, .75, .5]; A.deep && A.deep(1); boss.y = 9.8; await easyRide(Object.assign({}, plain, { from: 1, n: E.down.n, d: E.down.d, light, gloom: .3, figs: [boss], scene: (P, u) => { st.cab = 1 - .45 * ss(u / E.down.d); for (let j = 1; j < E.down.n; j++) P[j] = { light: B.DEEP[Math.min(5, j)], figs: [], grey: 1 }; } })); if (gone()) return;
      g.hall = "h01"; g.unlit = false; const lamps = () => { st.light = light.slice(); }; until(() => { if (g !== me || g.finale) return true; lamps(); return false; }); await wait(1.2); if (gone()) return; await openDoor(); btn(false); if (gone()) return; A.hush && A.hush(E.last); await wait(E.last); if (gone()) return;
      A.play("zap", { vol: .5 }); light.fill(0); await wait(1.1); if (gone()) return; g.over = true; A.quiet(); st.cab = 0; blink = 1; await wait(.9); if (g === me) { g.finale = "down"; easyEnd(null); } return;
    }
    /* 참음: 한 사람씩 탐 */
    btn(false); figs.forEach((f) => { f.dead = true; f.palms = null; f.noArm = false; }); g.took = [];
    for (const f of figs) { wait(0).then(async () => { const y0 = f.y; f.loom = 0; f.tilt = 0; await move(f, f.x * .45, .02, Math.max(.35, (y0 - .02) / E.walk)); if (gone()) return; await over(.7, (q) => { f.y = .02 - .68 * ss(q); f.fade = .3 * q; f.x *= .97; f.ph += .012; f.amp = .6; f.step = null; }); if (gone()) return; drop(f); g.took.push(f.rig); const n = g.left.filter((h) => h === f.rig); g.left = g.left.filter((h) => h !== f.rig); g.aboard.push(...n); count(); }); await wait(E.gap); if (gone()) return; }
    await until(() => gone() || !figs.some((f) => st.figs.includes(f))); await wait(1.2); if (gone()) return;
    /* 전임 기사: 먼 등부터 켜지는 밑을 걸어와 마지막으로 탐. 어둠 속의 윤곽이 등 밑에서 그냥 지친 얼굴 */
    for (let i = 3; i--;) { off = i; A.play("zap", { vol: .2 }); await wait(.55); if (gone()) return; } boss.step = null; const s0 = boss.y; let k = 0; await over(s0 / E.walk, (q) => { const d = s0 * q; boss.y = s0 - d; boss.ph = d / 1.4; boss.amp = Math.min(1, q * 8); boss.rv = ss((5.6 - boss.y) / 2.6); const n = Math.floor(boss.ph * 2); if (n !== k) { k = n; A.step(Math.max(.3, boss.y), { x: 0, shoe: SHOE.guard }); } }); if (gone()) return; await stepIn(boss); if (gone()) return; drop(boss); await wait(.9); if (gone()) return;
    closeDoor(); btn(false); await until(() => st.door <= 0 || gone()); if (gone()) return; await wait(.8); if (gone()) return;
    /* 위로. 층은 거꾸로 지나가고(0 로비 ← n 맨 아래) 올라갈수록 밝아짐 */
    await both(S.fetchHall("h40")); if (gone()) return; EV.end.warm("good"); st.hall = "h40"; st.next = E.hall; st.up = true; A.deep && A.deep(0); const n = E.up.n, dawn = base.slice(0, 5).concat(1.1), dim = st.light.slice();
    await easyRide(Object.assign({}, plain, { from: 0, n, d: E.up.d, path: (u) => n * (1 - ss(u / E.up.d)), light: dim, gloom: E.gloom, figs: [], scene: (P, u, q) => { st.up = true; if (q < n - 1) st.next = "h40"; P[0] = { light: dawn, figs: [], grey: 0 }; for (let j = 1; j < n; j++) P[j] = { light: base.slice(0, 5).map((v) => v * (1 - j / n)).concat(1), figs: [], grey: j / n }; } })); if (gone()) return;
    g.gloom = st.gloom = 0; st.grey = 0; st.up = false; for (const s of calm ? [] : [.09, .12, .07]) { st.blank = !st.blank; if (!st.blank) sign(1); await wait(s); if (gone()) return; } st.blank = false; sign(1); A.play("ding", { vol: .9 }); await wait(1.4); if (gone()) return;
    g.over = true; A.quiet(); A.play("open", { vol: .9 }); doorTo = 1; openT = 0; await wait(1.5); if (g === me) { g.finale = "up"; easyEnd(null); }
  }
  /** 심연의 1층부터 끝까지(장면 → 지하 → 맨 아래). g.ground 는 어디서부터인지: true 1층 · "deep" 지하(deepAt 번째부터) · "end" 맨 아래
   *  1층에 닿으면 그때의 사람들을 g.low 에 적어 둠: 지하에서 죽으면 일반은 여기서부터 다시(콜린스 「둘 다 추천대로」), 하드코어는 처음부터 */
  async function low(from = 2) {
    const me = g, at = g.ground || true, here = () => ({ ground: true, aboard: g.aboard.slice(), left: g.left.slice(), cast: cast().slice(), pts: g.pts, at: g.at, back: {} }); g.odds = null; g.i = EV.EASY.L.stops - 1; const now = g.lowWas || here(); mark(0, { ground: at, deepAt: g.deepAt });
    if (at === true && !await ground(from) || g !== me || g.over) return; g.low = g.lowWas = now; if (at !== "end" && !await deep() || g !== me || g.over) return; mark(EV.abyss.FLOORS.length + 1, { ground: "end" }); await bottom();
  }
  /** 함께 하기: 두 화면이 어긋나면 이 자리부터 다시. 씨앗도 여기서 새로 */
  const mark = (k, o) => { if (!g.duo) return; const i = EV.EASY.L.stops + k; EV.duo.seed(g.duo.go.seed + i * 977); g.kept = Object.assign({ i, aboard: g.aboard.slice(), left: g.left.slice(), cast: cast().slice(), miss: g.miss, pts: g.pts, at: g.at, lowWas: g.lowWas }, o); };
  /** 확인용(EV.debug.odd): 이상해진 사람 골라내기만. 사이사이 빈 층에 서며 내려감 */
  async function odds() {
    const me = g, gone = () => g !== me || g.over; g.odds = EV.odd.plan([1, 4], [["guard", "x"], ["nurse", "b"]]); g.cast = g.aboard.slice(); count(); await until(() => full || gone()); await wait(.5);
    for (const [from, to] of [[24, 22], [22, 19], [19, 17], [17, 15], [15, 12], [12, 10], [10, 7]]) { if (gone()) return; g.hall = st.next = "h01"; A.corridor(1); await easyRide({ from, n: EV.fx.count(from, to), d: 7.5, plain: true, kind: "", jump: "", inside: null, side: 1, maw: 0, hop: 0, mon: null, pal: null, trail: false, dim: false, light: base.map((v, j) => v * (1 - .5 * EV.EASY.tense.gloom.k[j])).concat(1.1), gloom: .5, figs: [] }); if (gone()) return; await wait(1.4); } if (!gone()) home();
  }
  async function easy() {
    if (g.oddTest) return odds();
    if (g.ground) { const me = g; if (!EV.EASY.L.deep) EV.level.use("abyss"); count(); sign(2); await until(() => full || g !== me); if (g !== me) return; await wait(.6); if (g === me) await low(); return; }          // 1층부터 다시(지하에서 죽은 뒤) · 어긋나서 다시 · 확인용(EV.debug.ground · deep · bottom)
    if (g.duo) EV.duo.seed(g.duo.go.plan ?? g.duo.go.seed);          // 어긋나서 그 층부터 다시 할 때도 층 번호 · 창 연출 · 안 이벤트의 자리는 처음 정한 그대로
    const me = g, E = EV.EASY, first = g.first = !+localStorage.getItem("ev.runs") && EV.level.now === "normal" || g.test, run0 = g.duo ? g.duo.go.ahead && JSON.parse(JSON.stringify(g.duo.go.ahead)) : g.test ? null : g.dealt || ahead || shuffle(), fixed = !run0; if (!g.duo) ahead = null; if (fixed && E.L !== E.levels.normal) { EV.level.use("normal"); sign(E.from); }          // fixed: 확인용이거나 못 뽑아서 고정된 층 표를 쓰는 판
    let list = fixed ? E.floors.map((f) => f.slice(1)) : run0.list, halls = fixed ? E.halls.slice() : run0.halls, prev = g.i ? (E.floors[g.i - 1] || [E.from])[0] : E.from; /* 두 화면이 아직 안 맞는 장면은 함께 할 때만 다른 것으로(data.js EASY.duo.skip) */ if (g.duo && DU.skip.length) { const has = new Set(list.flat()), out = (x) => DU.skip.includes(x.split(":")[1]) && /^[A-Z]:/.test(x), spare = DU.spare.filter((x) => !has.has(x)); list = list.map((f) => { const l = f.map((x) => !out(x) ? x : /^M/.test(x) ? spare.shift() || "E:" : null).filter(Boolean); if (l.length === f.length && l.every((x, i) => x === f[i])) return f; return Object.assign(l.length ? l : ["E:"], Object.fromEntries(Object.entries(f).filter(([k]) => isNaN(k)))); }); } g.cast = list.flat().filter((x) => /^[HN]:/.test(x)).map((x) => x.split(":")[1]); if (fixed) g.cast = [...new Set(g.cast)]; count(); if (g.duo && DU.skip.length) { const has = new Set(list.flat()), out = (x) => DU.skip.includes(x.split(":")[1]) && /^[A-Z]:/.test(x), spare = DU.spare.filter((x) => !has.has(x)); list = list.map((f) => { const l = f.map((x) => !out(x) ? x : /^M/.test(x) ? spare.shift() || "E:" : null).filter(Boolean); if (l.length === f.length && l.every((x, i) => x === f[i])) return f; return Object.assign(l.length ? l : ["E:"], Object.fromEntries(Object.entries(f).filter(([k]) => isNaN(k)))); }); }          // 두 화면이 아직 안 맞는 장면은 함께 할 때만 다른 것으로(data.js EASY.duo)
    if (!fixed && !g.duo) localStorage.setItem("ev.seen", JSON.stringify(EV.deal.note(SEEN(), run0.mark)));
    halls.slice(0, full ? 3 : 1).forEach((n) => S.fetchHall(hallOf(n)));
    localStorage.setItem("ev.runs", (+localStorage.getItem("ev.runs") || 0) + 1); const odd = +localStorage.getItem("ev.runs") % 2; pace(0);
    const O = E.L.odd, odds0 = (i) => !!O && i >= O.at;          // 심연의 30층부터: 내려가는 동안은 이상해진 사람 골라내기만(다른 이동 연출과 겹치지 않음)
    const E0 = (i) => (list[i] || []).some((x) => /^[EZ]:/.test(x)), ok = (i) => i > 1 && !E0(i) && !E0(i - 1), run = (i) => (list[i] || []).some((x) => x.endsWith(":run")); let win = {}, hop = 0, was = false, hard = false, num = E.floors.map((f) => f[0]);
    if (first && !fixed) list[0].soon = true;
    if (fixed) { for (const i in E.cues) Object.assign(list[i], E.cues[i]); win = Object.assign({}, E.ride); if (soft) win = {}; g.lit = list.findIndex((f) => f.lit); }
    else {
      EV.hell.plan(list, run0.roles);          // 헬: 불 꺼진 층 · 거짓 단서 · 등 뒤의 일이 겹치는 층의 자리를 먼저 잡음
      /* 또각또각(기획팀 1 · 3): 한 판에 한 번, 회사원과 얼굴 없는 회사원 가운데 하나. 첫 층 · 마지막 층 · 뛰어오는 층의 옆은 피함. 회사원이면 주민 층의 순간 어둠을 이것으로 셈 */
      const hl = list.findIndex((f) => /:heel$/.test(f[f.length - 1]));
      /* 등이 나갔다 켜지는 층: 옆문에서 나오거나 뛰어오지 않는 시민 하나 · 괴물 하나. 첫 층과 둘이 오는 층은 뺌 */
      const one = (c) => mixUp(list.map((f, i) => i).filter((i) => i && !list[i].hell && list[i].filter((x) => /^[HM]/.test(x)).length === 1 && new RegExp("^" + c + ":(?!hang|bend|lean|peek|nun|blink|dart|tentacle|parcel|white|hat|arm|case|pry|limbs|drop|rise|gasp|drag|clump)\\w+(:turn)?$").test(list[i][list[i].length - 1])))[0]; if (TN.cut.on) { const m = one("M"), h = one("H"); if (list[m]) list[m].cut = true; if (list[h] && !(hl >= 0 && /^H/.test(list[hl][list[hl].length - 1]))) list[h].snuff = "none"; }
      /* 닫히는 틈의 얼굴 반쪽은 주민 혼자 타는 층 하나 */
      const rd = list.findIndex((f) => f.some((x) => /^E:(red|soak|creep)$/.test(x))); if (rd > 0) [rd - 1, rd + 1].forEach((i) => { if (list[i]) list[i].cut = list[i].snuff = null; });          // 붉은 비상등의 앞뒤 층은 등이 안 꺼짐
      const sl = mixUp(list.map((f, i) => i).filter((i) => i && i < list.length - 1 && !list[i].hell && !list[i].cut && !list[i].snuff && i !== hl && /^H:/.test(list[i][list[i].length - 1]) && list[i].filter((x) => /^[HM]/.test(x)).length === 1 && !E0(i + 1)))[0]; if (sl != null) list[sl].slit = "gaunt";
      /* 서는 층의 번호를 섞고, 창문 연출 둘(유리에 댄 얼굴 · 갑자기 뜨는 것)을 한 층만 지나가는 길에. 빈 층의 앞뒤, 뛰어오는 층의 앞뒤, 연달아는 피함 */
      let use; for (let t = 0; t < 300; t++) { num = stops(list.length); use = []; for (const i of mixUp(list.map((f, i) => i).filter((i) => ok(i) && !run(i) && !run(i - 1) && !odds0(i) && EV.fx.count(num[i - 1], num[i]) === 2))) if (use.length < 2 && use.every((v) => Math.abs(v - i) > 2)) use.push(i); if (use.length > 1) break; } (soft ? [] : ["jump"]).forEach((k, n) => { if (use[n] != null) win[use[n]] = k; });
      /* 맞게 닫은 괴물(기획: 연구반영.md 15 · 16 · 19번): 두 층은 문을 치고, 한 층은 유리 앞에 서 있고, 한 층은 손가락. 첫 괴물 · 빈 층 바로 앞 · 연달아는 안 됨 */
      const M0 = list.findIndex((f) => f.some((x) => x[0] === "M")), set = [], put = (o, c) => { const i = c.find((i) => set.every((v) => Math.abs(v - i) > 1)); if (i != null) { set.push(i); Object.assign(list[i], o); } }, lastM = (i, re) => re.test(list[i][list[i].length - 1] || ""), m = mixUp(list.map((f, i) => i).filter((i) => i !== M0 && !list[i].hell && !E0(i + 1) && !run(i + 1) && lastM(i, /^M:(?!hand|ceil|hang|bend|lean|peek|nun|blink|tentacle|parcel|white|hat|arm|case|pry|limbs|drop|rise|gasp|drag|clump)/)));
      put({ pinch: true }, m.filter((i) => lastM(i, /^M:(noface|dup)/))); const nb = m.filter((i) => !EV.bang.WATCH.some((k) => lastM(i, new RegExp("^M:" + k))) && !run(i) && i < list.length - 1); for (let k = 0; k < E.L.after[0]; k++) put({ pane: "slam" }, nb); for (let k = 0; k < E.L.after[1]; k++) put({ pane: "lurk" }, m.filter((i) => !run(i)));          // 치는 층 · 보기만 하는 층의 수는 난이도의 after
      /* 멀리서 가까워지는 휴대폰 벨(음향팀, A.ring): 한 판에 한 번. 끝까지 빈 층 · 늦게 나오는 진짜 · 귀신을 고르게 섞어 벨만 듣고는 답을 알 수 없게. 닫힌 뒤 4.8초 동안 소리가 이어지므로 바로 다음 길의 창문 장면은 뺌 */
      { const c = mixUp([/^E:$/, /:linger$/, /^M:(hang|lean|peek|nun|blink)\b/]).map((re) => list.findIndex((f, i) => i > 1 && i < list.length - 1 && f.length === 1 && re.test(f[0]))).find((i) => i > 0); if (c != null) { list[c].ring = true; delete win[c + 1]; } }
      EV.red.plan(list, win);          // 붉은 비상등이 켜진 채 사람이나 귀신이 걸어오는 층(js/red.js)
    }
    const bare = (f) => /^E:|^M:(hang|bend|lean|peek|nun|blink|dart|tentacle|pry|limbs|gasp|drag|clump)\b|^S:|^X:(hair|wall|rail)$|:linger$|:lurk$/.test((f || [])[0]) && !(f[0] === "M:bend" && EV.fold.has()), hung = list.findIndex((f) => /^M:(hang|lean)$/.test(f[0]));          // 빈 층처럼 시작하는 층(끌린 자국) · 거꾸로 매달린 주민의 층
    const dry = list.map((f, i) => i).filter((i) => bare(list[i]) && !/E:(red|soak|creep|sheet)/.test(list[i].join())), old1 = dry[num.reduce((a, n) => a + (+n || 0), 0) % (dry.length || 1)], scar = (i) => i === old1 && bare(list[i]);          // 바닥의 끌린 자국은 한 판에 한 층만(콜린스 「중복되더라 안 없어지고」), 피가 나오는 층은 빼고. 층 번호로 골라 함께 하기 · 다시 하기에서도 같은 층
    if (g.i && !fixed) prev = num[g.i - 1]; g.num = num; const trip = fixed ? {} : EV.ride.plan(num, E.from, (i) => odds0(i) || odds0(i + 1) && i > O.at - 1 || !!win[i] || !!win[i - 1] || !!(list[i - 1] || {}).ring || (list[i - 1] || {}).red === "pane" || /E:(red|soak|creep|sheet)/.test((list[i - 1] || []).join()), list);          // 여러 층을 내려가는 동안 생기는 일(js/ride.js)
    EV.passby.plan([E.from, ...num, 1], (i) => odds0(i - 1) || !!win[i - 1] || !!trip[i - 1] || /E:(red|soak|creep|sheet)/.test((list[i - 2] || []).join()) || !!(list[i - 2] || {}).ring || (list[i - 2] || {}).red === "pane", fixed, soft, list.flat().some((x) => x.startsWith("M:crawl")));
    /* 승강기 안 이벤트: 첫 판은 EASY.inside.at, 두 번째 판부터는 창문 연출과 지나가는 층이 없는 구간에서 둘을 떨어뜨려 고름. 그림이 있을 때만. 천장 뚫기(화면팀 15, breakceil)가 있는 판에는 천장 뚜껑을 넣지 않음 */
    const lastM0 = (i) => +/^M:/.test(list[i][list[i].length - 1]);          // 두 번 나오는 난이도에서는 귀신을 막은 바로 다음 길부터 고름
    /* 종류(콜린스 「더 다양하게」 2027-01-01): hatch 천장 뚜껑 · box 택배 상자 · rider 태운 사람이 변함 · creep 천장에서 내려온 것 · wall 모두 벽을 봄(막을 것 없음). 지난 판에 나온 종류는 뒤로. 한 층만 내려가는 길, 또는 창밖에 아무 일도 없는 두 층 이상의 길(js/ride.js 의 trip · js/passby.js 가 비운 길) */
    const calmWay = (i) => EV.fx.count(num[i - 1], num[i]) === 1 || !trip[i] && Array.from({ length: EV.fx.count(num[i - 1], num[i]) - 1 }, (_, j) => EV.passby.map[EV.fx.label(num[i - 1], j + 1)] || "gone").every((k) => /^(gone|empty)$/.test(k));
    const plan = fixed ? Object.assign({}, E.inside.at) : {}, turns = (i) => EV.inside.any(list.slice(0, i - 1).flat().filter((x) => /^H:/.test(x)).map((x) => x.split(":")[1])).length > 0, duo = !!g.duo;
    if (!fixed) {
      const near = (i) => E.L.both && [i, i - 1].some((j) => (list[j] || []).both), l = mixUp(list.map((f, i) => i).filter((i) => i > 2 && i < list.length - 1 && !win[i] && !odds0(i) && calmWay(i) && !near(i) && ![i, i - 1].some((j) => BUSY.test((list[j] || []).join())))); if (E.L.inside > 1) l.sort((a, b) => lastM0(b - 1) - lastM0(a - 1));          // 촉수 · 머리카락처럼 손이 바쁜 층 앞뒤는 피함
      const was = duo ? [] : (localStorage.getItem("ev.inside") || "").split(","), up = list.some((f) => f.some((x) => /:breakceil$/.test(x))), kinds = mixUp(["hatch", "box", "rider", "creep"]).filter((k) => EV.inside.has(k) && !(up && /hatch|creep/.test(k)) && !(E.L.both && /hatch|box/.test(k))).sort((a, b) => was.includes(a) - was.includes(b)), put = (k) => { const i = l.find((i) => !plan[i] && Object.keys(plan).every((x) => Math.abs(x - i) > 2) && (k !== "rider" || turns(i)) && (k !== "wall" || i > 5)); if (i != null) plan[i] = k; return i != null; };
      let n = 0; for (const k of kinds) if (n < E.L.inside && put(k)) n++; if (Math.random() < .4) put("wall"); if (!duo) localStorage.setItem("ev.inside", Object.values(plan).join());
    }
    const within = (i, n) => { const k = plan[i]; return E.inside.on && k && (n === 1 || calmWay(i)) && !win[i] && EV.inside.has(k) && (k !== "rider" || EV.inside.any(g.aboard).length) && (k !== "wall" || g.aboard.length > 2) ? k : null; };
    const go = async (i, to) => {
      const low = i >= list.length, fog = g.left.length * 2 > cast().length; if (!low) A.corridor(halls[i]); else { A.corridor(fog ? 26 : 25); A.bgm(false); } g.hall = st.next = low ? fog ? "h41" : "h40" : hallOf(halls[i]); if (low) { EV.end.warm(fog ? "bad" : "good"); await both(S.fetchHall(g.hall)); if (g !== me) return; }          // 1층은 처음부터 로비가 보임(끝 화면과 같은 그림)
       if (prev === to) { st.trail = scar(i); await both(S.fetchHall(g.hall)); st.hall = g.hall; S.hang(true); g.ready = full ? early(list[i]) : null; st.figs = g.ready ? [g.ready] : full && crowd(list[i]) || []; g.dim = false; g.unlit = !!(list[i] || []).dark; g.gloom = st.gloom = gloomAt(i); st.grey = g.gloom ? 1 : 0; lights(clock); return; }                // 출발 층: 내려가지 않고 바로 문이 열림
      A.deep && A.deep(1 - to / E.from);          // 내려갈수록 배경음이 깊어짐
      const n = EV.fx.count(prev, to), mon = g.mir, pane = g.pane, w = win[i], turn = odds0(i) && !mon, free = !mon && !turn && !g.grief && n > 1 && !was, kind = mon ? "mirror" : free && w === "press" ? w : "", jump = free && w === "jump" ? fixed ? "drop" : pick(["drop"].concat(EV.shroud.ok && !Object.values(EV.passby.map).includes("hair") && !list.flat().includes("M:peek") && ![i, i - 1].some((j) => BUSY.test((list[j] || []).join())) ? "hair" : []).filter((k) => k !== localStorage.getItem("ev.jump") && !(k === "drop" && hung >= 0 && hung <= i + 3))) || "" : "";          // 첫 판은 콜린스가 고른 거꾸로 주민
       if (jump) localStorage.setItem("ev.jump", jump); if (w && !kind && !jump && !mon && ok(i + 1) && !win[i + 1] && !run(i + 1)) win[i + 1] = w; was = !!(kind || jump); g.mir = null; g.pane = false;
      const pal = mon && pick(g.aboard.filter((h) => h !== mon.rig).concat(g.aboard.some((h) => h !== mon.rig) ? [] : [null]));
      const ev = !turn && !mon && !g.grief && !kind && !jump && (EV.ride.force || trip[i]) && EV.ride.make(EV.ride.force || trip[i], prev, n, EV.ride.force && EV.ride.opt) || null; EV.ride.force = null;
      const fast = !turn && !ev && !mon && !g.grief && !kind && !jump && EV.ride.quick(prev, n), long = turn ? O.d + (g.duo ? O.duo : 0) : ev ? ev.d : fast ? fast : mon && mon.maw > 1 ? 20 : kind === "pass" ? 4 : kind === "mirror" ? 6.4 : kind ? 5.4 : jump === "drop" ? EV.jump.DROP.len : jump === "hair" ? EV.shroud.RIDE.len : jump === "blink" ? 4.6 : Math.max(n > 1 ? Math.min(3, 2.1 + n * .7) : 2.8 + (hard ? 1 : 0), EV.passby.time(prev, n)); const by = { pass: 1.1, press: 1.6, mirror: 2.2 }[kind] || (jump ? 1.1 : 0); if (by) { EV.marks.wash(.1, by - .1); EV.glass.clean(.1, by - .1, clock); } else { EV.marks.wash(.5, Math.min(4.5, long - .9)); EV.glass.clean(.7, Math.min(3.4, long - 1.2), clock); }          // 내려가는 동안 유리가 다시 깨끗해짐(콜린스). 창에 얼굴이 뜨는 이동은 뜨기 전에 다 씻김
      const ins = !ev && !kind && !jump && !mon && !turn && !g.grief && within(i, n) || null, roll = !!ins && (n > 1 || Math.random() < .6);          // roll 멈추지 않고 내려가면서 일어남
      EV.music.ride(!!(kind || jump) || i === list.length - 1 || i >= list.length); await easyRide(Object.assign({ from: prev, n, turn, plain: !!g.grief, d: roll ? Math.max(long, { rider: 6, creep: 7 }[ins] || 3.8) : long, kind, jump, inside: ins, roll, side: pick([-1, 1]), maw: mon ? mon.maw : 0, hop: kind === "pass" ? hop++ : 0, mon, pal, trail: scar(i), unlit: !!(list[i] || []).dark, dim: !(list[i] || []).dark && (list[i] || []).some(DARK), light: (list[i] || []).dark ? EV.unlit.T.rest.slice() : lightAt(i, (list[i] || []).some(DARK)), gloom: gloomAt(i), figs: (g.ready = early(list[i])) ? [g.ready] : crowd(list[i]) }, ev)); if (g !== me || g.over) return;
      if (mon) { count(); if (!mon.maw) A.bad(g.miss, false, true, mon.kind); await wait(3); }
    };
    g.stiffs = g.duo && g.duo.go.keep && g.duo.go.keep.stiffs || EV.stiff.plan(list);          // 뻑뻑한 문(나이트메어만). 돌아올 사람을 넣기 전에 뽑아야 다시 시작해도 같음
    EV.back.put(list, g.back); g.list = list;          // 다시 시작한 판이면 이미 정해진 돌아올 사람을 되살림
    if (g.duo && g.duo.go.stuck >= 2 && g.duo.go.keep.i === g.i) { const i = g.i, out = list[i].filter((x) => /^[HN]:/.test(x)).map((x) => x.split(":")[1]); list[i] = ["E:"]; delete win[i]; delete plan[i]; out.forEach((h) => { const n = (a) => a.filter((x) => x === h).length; if (n(g.cast) > n(g.aboard) + n(g.left)) g.cast.splice(g.cast.lastIndexOf(h), 1); }); count(); }          // 이 층에서 두 번이나 어긋남: 빈 층으로
    for (let i = g.i || 0; i < list.length; i++) {
      const n0 = g.left.length; g.i = i; if (O && i >= O.at && !g.odds) g.odds = g.oddWas ? EV.odd.load(g.oddWas) : EV.odd.plan(EV.odd.when(list.length - O.at, O.n)); if (g.duo) { EV.duo.seed(g.duo.go.seed + i * 977); g.kept = { i, stiffs: g.stiffs, aboard: g.aboard.slice(), left: g.left.slice(), miss: g.miss, pts: g.pts, at: g.at, back: Object.assign({}, g.back), oddWas: g.odds && EV.odd.save(g.odds) }; } if (halls[i + 1]) [1, 2].forEach((k) => halls[i + k] && S.fetchHall(hallOf(halls[i + k]))); if (i === list.length - 2) ["h40", "h41"].forEach((n) => S.fetchHall(n));
      await go(i, num[i]); if (g !== me || g.over) return; hard = list[i].some((x) => x[0] === "M" || x.endsWith(":sil")); await scored(list[i]); if (g !== me || g.over) return; g.left.slice(n0).forEach((h) => { g.back = Object.assign(g.back || {}, EV.back.add(list, i, h, g.left)); }); prev = num[i]; if (EV.curse.due(g.left.length)) return cursed(i, prev); await wait(.7); if (g !== me) return;
    }
    if (E.L.deep) return low(prev);
    await go(list.length, 1); if (g === me && !g.over) { g.over = true; A.quiet(); A.play("ding", { vol: .9 }); await wait(.5); if (g !== me) return; A.play("open", { vol: .9 }); doorTo = 1; openT = 0; await wait(1.5); if (g === me) easyEnd(null); }
  }
  /** 창을 덮은 머리카락(js/shroud.js): 눈이 뜨면 승강기가 멎고, 문 어디든 빠르게 두드려야 물러감. 못 하면 짐. 처음 만났을 때는 알아챌 틈을 조금 더 줌 */
  const COMB = { sec: 3, first: 4.6 };
  async function combed(me, o) {
    const H = EV.shroud, G = S.geo, sh = (...a) => A.shroud && A.shroud(...a), met = localStorage.getItem("ev.comb") === "1", hit = (x, z) => { if (paused || g !== me) return; const n = H.tap(clock, x, z); if (n < 0) return; EV.cue.poke(...toScreen(x / S.HW, z)); A.shroud ? sh("tug", Math.max(0, n - 1)) : A.play("step1", { vol: .3, rate: 1.7 }); navigator.vibrate && navigator.vibrate(18); jolt(calm ? 0 : .22); };
    g.comb = hit; const tug = (x, z) => { if (!paused && g === me) EV.duo.send("comb", [+x.toFixed(2), +z.toFixed(2)]); }, down = (e) => { if (e.target.closest && e.target.closest("button")) return; const q = G(), x = (e.clientX - q.CX) / q.S, z = (q.CY - e.clientY) / q.S; if (Math.abs(x) < S.HW + .12 && z > -.35 && z < S.TOP + .25) tug(Math.max(-S.HW, Math.min(S.HW, x)), Math.max(.1, z)); }, key = (e) => { if (!e.repeat && (e.code === "Space" || e.code === "Enter")) tug(.2, 1.4); };
    addEventListener("pointerdown", down); addEventListener("keydown", key); const off = () => { removeEventListener("pointerdown", down); removeEventListener("keydown", key); me.comb = null; };
    await until(() => g !== me || !st.shroud && clock > o.t + 1 || H.opened(clock)); if (g !== me || !st.shroud) { off(); return g === me; }
    const sec = met ? COMB.sec : COMB.first; H.fight(clock, sec, g.duo && DU.comb); EV.cue.on("tap", { wait: met ? .5 : .25, size: .24, at: () => [[-.5, .55], [.6, .72]].map((p) => toScreen(...p)) }); sh("hold", sec); jolt(calm ? .15 : .6); let was = clock;
    await until(() => { const d = clock - was; was = clock; o.t += d; if (st.move) st.move.t += d; return g !== me || !!H.result(clock); }); off(); EV.cue.off(); if (g !== me) return false;          // 떼어 낼 때까지 내려가지 않음
    if (H.result(clock) === "free") { localStorage.setItem("ev.comb", "1"); sh("off"); jolt(calm ? .15 : .7); return true; }
    g.over = true; g.mon = null; A.quiet(); A.bgm(false); A.shroud ? sh("in") : A.pounce && A.pounce("peek"); navigator.vibrate && navigator.vibrate(220); jolt(calm ? 0 : .8); wait(.26).then(() => { if (g === me) document.body.classList.add("is-hair"); }); await until(() => g !== me || H.end(clock)); if (g !== me) return false; await wait(.8); if (g !== me) return false; EV.fx.stop(); H.stop(); st.figs = []; st.cab = 0; document.body.classList.remove("is-ride", "is-hair"); lose("shroud"); return false;
  }
  async function easyRide(o) {
    A.rideOn(.5); jolt(.3); document.body.classList.add("is-ride");
    if (g.grief) { const q = g.grief, me = g; g.grief = null; A.gone && A.gone(q.i); if (!q.i) wait(1.4).then(() => { if (g === me && !g.over) { A.phone ? A.phone() : A.play("radio", { vol: .35 }); say("인터폰", EV.EASY.call(q.at, q.name)); } }); }          // 두고 온 뒤 내려가는 동안. 인터폰은 한 판에 한 번
    const me = g; if (EV.curse.level(g.left.length) !== EV.curse.lv) wait(.9).then(() => { if (g === me && !g.over) { EV.curse.set(g.left.length); count(); } });          // 두고 온 뒤 내려가는 동안 검은 손자국이 번짐
    EV.fx.start(Object.assign(o, { t: clock })); if (o.kind && !o.maw) wait({ pass: o.d / 2 - .9, press: 1.9, mirror: o.d / 2 - .5 }[o.kind]).then(() => { if (g === me) A.pane(o.kind, o.hop); });
    if (o.maw > 1) { await wait(EV.maw.END[o.maw]); if (g !== me) return; g.over = true; A.quiet(); EV.fx.stop(); st.figs = []; st.cab = 0; blink = 1; await wait(.8); if (g !== me) return; blink = 0; document.body.classList.remove("is-ride"); return lose(o.mon.kind); }
    if (o.inside) { const m = st.move; await wait(o.d * (o.roll ? .2 : .46)); if (g !== me) return; const ok = await inside(o.inside, o.roll); if (g !== me || g.over || !ok) return; await until(() => g !== me || clock > m.t + o.d + .5); if (g !== me) return; }
    else { if (o.jump === "hair" && !await combed(me, o)) return; if (o.event && !await EV.ride.run(o)) { if (g === me) EV.ride.end(); return; } if (g.odds && (o.turn || g.oddTest)) { if (!await EV.odd.ride(me, o)) return; } else await wait(o.t + o.d + .5 - clock); if (g !== me) return; }
    st.hall = st.next; st.breach = st.flood = st.sheet = null; EV.glass.leave(); st.figs = o.figs || []; st.doors = []; st.trail = o.trail; st.fog = 0; g.unlit = !!o.unlit; g.dim = o.dim; off = o.dim ? 3 : 0; g.gloom = st.gloom = o.gloom; st.grey = o.gloom ? 1 : 0; g.idle = g.lamp = 0; lights(clock); EV.ride.end(); EV.fx.arrive(); A.stop(); document.body.classList.remove("is-ride"); await wait(.35);
  }
  /** 승강기 안 이벤트(js/inside.js). 층 사이에서 덜컹 멈추고, 막으면 다시 내려감. 못 막으면 그 판은 끝. 멈춘 동안 층 사이 벽은 거의 안 보임 */
  async function inside(kind, roll) {
    const me = g, m = st.move, wall = m && m.wall, had = g.miss; if (roll) jolt(.25); else { A.stop(); jolt(.9); frozen = true; if (m) m.wall = .12; document.body.classList.remove("is-ride"); } rolling = !!roll;          // roll: 멈추지 않음. 뒤를 보는 동안에만 창밖의 시간을 미룸(아래 tick)
    if (kind === "curse") { btn(false); say(); A.quiet(); A.bgm(false); await EV.inside.haunt(me, EV.curse.cast(me.left)); if (g !== me) return false; g.over = true; await wait(1.1); if (g !== me) return false; frozen = false; EV.inside.end(); st.figs = []; blink = 0; lose("curse"); return false; } const ok = await EV.inside.play(me, kind, roll); if (g !== me) return false; if (!ok) rolling = false;
    if (!ok) { if (g.over) return false; frozen = true; if (/^(box|creep)$/.test(kind) && ++g.miss < EV.EASY.miss) { wound(); await EV.inside.spare(me); if (g !== me) return false; } else { await caught(kind); if (g !== me) return false; frozen = false; EV.inside.end(); return false; } }          // 상자 · 기어 온 것은 생명력이 남았으면 한 칸 줄고 이어짐
    EV.score.inside(g, had); frozen = rolling = false; if (m) m.wall = wall; count(); if (!roll || !ok) { jolt(.5); A.rideOn(.4); } document.body.classList.add("is-ride"); return true;
  }
  /** 헬(콜린스 「더 복잡한 상황이 나오게」): 문을 연 채 누가 걸어오는 동안 등 뒤에서 안 이벤트가 같이 남. 돌아보고 막는 동안에도 발소리는 다가오고, 다시 돌아서면 바로 판단해야 함. 진짜 주민에게도 똑같이 나옴
   *  안 보이는 동안은 left 초 남은 자리까지만 다가옴(돌아서는 순간부터 다시 제 걸음이라 멈춘 모습은 보이지 않음). CLOSE 는 다시 돌아설 때까지 안 눌림 */
  const AMID = { at: 7.6, seen: { hatch: .75, box: 1.05 }, left: .75 };
  const amidst = (f) => { const a = g.amid; return a.f !== f || a.back || clock - a.t < a.seen ? 1 : Math.max(0, Math.min(.35, (f.y - a.y) * .28)); };
  async function amid(f, kind) {
    const me = g, gone = () => g !== me || g.over; await until(() => gone() || g.shut || f.done || f.y < AMID.at); if (gone() || g.shut || f.done || !EV.inside.has(kind)) return;
    g.amid = { f, t: clock, seen: AMID.seen[kind], back: false, y: f.speed * (AMID.left + EV.EASY.near * EV.EASY.quick) }; btn(false);
    const ok = await (kind === "box" ? EV.inside.box(me, false) : EV.inside.hatch(me, false)); if (g !== me) return;
    if (!ok) { if (g.over) return; if (kind === "box" && ++g.miss < EV.EASY.miss) { wound(); await EV.inside.spare(me); if (g !== me) return; } else { g.amid = null; st.figs = []; await caught(kind); if (g === me) EV.inside.end(); return; } }
    g.amid = null; count(); btn(true);
  }
  let frozen = false, rolling = false;
  /** 저주(js/curse.js): 정한 수째 두고 내려가던 길에 승강기가 멎고, 두고 온 사람들이 찾아옴. 막을 수 없음 */
  async function cursed(i, from) { const me = g; await wait(.5); if (g !== me) return; g.pane = false; EV.marks.wash(.3, 1.6); EV.glass.clean(.3, 1.6, clock); await easyRide({ from, n: 1, plain: true, d: 4.6, kind: "", jump: "", inside: "curse", side: 1, maw: 0, hop: 0, mon: null, pal: null, trail: false, dim: false, light: lightAt(i, false), gloom: gloomAt(i), figs: [] }); }
  /** 부르지 않은 층에서 문을 못 닫음(js/ride.js 의 call). 생명력이 남으면 한 칸 줄고 true, 없으면 그 판은 끝 */
  async function rideHurt(kind, f) {
    const me = g, y0 = f.y, t0 = clock, last = ++g.miss >= EV.EASY.miss; if (last) { g.over = true; A.quiet(); } if (!soft) await until(() => { const q = Math.min(1, (clock - t0) / .14); f.y = y0 + (.03 - y0) * q; f.loom = .9 * q; return g !== me || q >= 1; }); if (g !== me) return false;
    await gore(last ? 2 : 1, { kind }); if (g !== me) return false; if (!last) { wound(); A.slam(soft ? 0 : 1, 0, "slide"); count(); return true; }
    EV.ride.end(); EV.fx.stop(); st.figs = []; st.door = 0; frozen = false; await wait(.3); blink = 0; if (g === me) lose(kind); return false;
  }
  EV.ride.bind({ A, wait, until, jolt, toScreen: (...a) => toScreen(...a), hurt: rideHurt, freeze: (v) => { frozen = v; }, buzz: (v) => { if (v && navigator.vibrate) navigator.vibrate(v); }, get duo() { return g && g.duo ? DU : null; }, get g() { return g; }, get soft() { return soft; }, get calm() { return calm; }, get clock() { return clock; } });
  /** 이상해진 사람을 못 찾음(js/odd.js). 생명력이 남으면 한 칸 줄고 true, 없으면 그 판은 끝 */
  async function oddHurt(kind) { const me = g, last = ++g.miss >= EV.EASY.miss; if (last) { g.over = true; A.quiet(); } await gore(last ? 2 : 1, { kind }); if (g !== me) return false; if (!last) { wound(); count(); return true; } EV.inside.end(); EV.odd.stop(); EV.fx.stop(); st.figs = []; frozen = false; await wait(.3); blink = 0; if (g === me) lose(kind); return false; }
  EV.odd.bind({ both, send: (k, v) => EV.duo.send(k, v), get duo() { return !!(g && g.duo); }, A, wait, until, jolt, count: () => count(), rand: () => Math.random(), hurt: oddHurt, dim: (v) => { g.dark = v; blink = v ? 1 : 0; }, hold: (v) => { const m = st.move; frozen = v; if (v) { if (m) { m.wall0 = m.wall; m.wall = .12; } A.stop(); document.body.classList.remove("is-ride"); } else { if (m) m.wall = m.wall0; A.rideOn(.4); jolt(.4); document.body.classList.add("is-ride"); } }, get g() { return g; }, get soft() { return soft; }, get calm() { return calm; }, get clock() { return clock; }, get paused() { return paused; } }, EV.inside.kit);
  EV.inside.bind({ send: (n, v) => (EV.duo ? EV.duo.send(n, v) : EV.inside.act(0, n, v)), get g() { return g; }, get duo() { return !!(g && g.duo); }, get clock() { return clock; }, get soft() { return soft; }, get calm() { return calm; }, get paused() { return paused; }, A, wait, until, jolt, dim: (v) => { g.dark = v; blink = v ? 1 : 0; }, cctv: () => EV.hud.cctv(g) });
  function easyEnd(kind) {
        
        if (g.duo) { EV.duo.finish(); lent = null; [soft, calm] = g.duo.was; } A.bgm(false); /* 결말 네 갈래(기획: elevator/result/결말.md). 장면은 end.js */
    const again = !!kind && g.low && EV.EASY.miss > 1 ? g.low : null; if (!kind && EV.level.now === "hell") LS.setItem("ev.hell", "1"); g.keep = again && JSON.stringify(again);          // 헬을 깨면 심연이 열림(js/level.js)
    const ids = cast(), n = g.aboard.length, t = kind && EV.EASY.tell[kind], m = g.left.length; if (kind === "curse") EV.curse.set(0, true);
    const [k, h, sc] = kind === "curse" ? [t[0], t[2], "curse"] : t ? ["승강기 정지", t[2], "stop"] : g.finale === "up" ? ["모두 데리고 왔다", "맨 아래에 두고 온 사람들까지, 모두 새벽으로 걸어 나갔다.", "good"] : g.finale === "down" ? ["다음 기사", "승강기는 아직 내려가고 있다. 복도 끝에 선 사람은 나였다.", "last"]: n && n === ids.length - (g.turned ? 1 : 0) ? ["모두 집으로", "한 명도 두고 오지 않았다.", "good"] : m * 2 > ids.length ? ["다시 온 사람들", "두고 온 얼굴들이 문 앞에 서 있다.", "bad"] : ["1층 도착", "새벽 5시, 주민들이 밖으로 걸어 나갔다.", "good"];
    panel(`<canvas id="scene" aria-hidden="true"></canvas><div class="end${(sc === "good" && (n || g.finale)) || m ? " is-wait" : ""}"><h1>${k}${t && !g.low ? `<canvas id="led" aria-hidden="true"></canvas>` : ""}</h1><p>${esc(h)}${t ? `<br><small>${esc(ruleOf(kind) || "")}</small>` : ""}</p>${EV.score.html(g, !!kind)}<div class="end__n"><span><small>태운 주민</small><b>${n}</b></span><div class="faces${ids.length > 18 ? " is-many" : ""}">${ids.map((h, i) => `<figure class="${((k, a, l) => (k < a ? "" : k < a + l ? "no" : "yet"))(...[ids.slice(0, i), g.aboard, g.left].map((v) => v.filter((x) => x === h).length))}"><img src="img/dot/${h}.png?v=2" alt="${esc(EV.EASY.people[h][0])}"></figure>`).join("")}</div><span><small>두고 온 주민</small><b class="${m ? "hot" : ""}">${m}</b></span></div><div class="end__b"><button class="bt bt--t" data-go="home">처음으로</button><button class="bt bt--go" data-go="${g.duo ? "duo" : "easy"}"${again ? " data-low" : ""}>${again ? (g.duo ? "함께 1층부터" : "1층부터 다시") : g.duo ? "함께 다시 타기" : "다시 타기"}</button><button class="bt bt--t" data-rules>근무 수칙</button></div></div>`);
    $("[data-rules]").onclick = () => { const p = paused; sheet(rulesHtml(`<button class="bt" data-ok>닫기</button>`)).then(() => { paused = p; }); };
    const over = $("#over"), appear = () => { if (!t && over.style.opacity === "0") { over.style.transition = `opacity ${calm ? .3 : .8}s`; over.style.opacity = 1; } }; if (!t) { over.style.opacity = 0; setTimeout(appear, 1500); doorTo = 1; openT = 0; A.still(); A.loop("buzz", 0, .1); }                // 1층 로비 소리는 문이 열리는 만큼 들어옴
    const me = g; if (t) wait(EV.pounce.still ? 1 : 0).then(() => { if (g === me) EV.music.end("stop"); }); else if (sc === "good") EV.music.end(n === ids.length || g.finale ? "home" : "arrive");
    if (sc === "good" && (n || g.finale)) EV.end.leave($("#scene"), g.finale ? [...new Set([...(g.took || []), "guard", ...g.aboard])].slice(0, 9) : g.aboard.slice(), (y, x) => A.step(y + 1, { x, shoe: "shoe", vol: .5 }), () => memorial().then(shown), n === ids.length || !!g.finale).then(() => setTimeout(appear, 90));
    else { if (m) memorial().then(() => { shown(); if (g === me && !t) EV.music.end("left"); }); EV.end.draw($("#scene"), sc, g.aboard.slice(), g.left.slice(), g.mon).then(() => { EV.pounce.clear(); appear(); }); if (t && !g.low) { const c = $("#led"), d = EV.cab.digits(st.num, 2); c.width = d.width; c.height = d.height; c.getContext("2d").drawImage(d, 0, 0); c.style.width = `calc(var(--dot) * ${d.width})`; } }
  }
  const shown = () => { const e = $("#over .end"); e && e.classList.remove("is-wait"); };
  /** 결과 글자 앞에 두고 온 사람을 한 명씩. 2.4초마다 넘어가고 누르면 바로 다음 */
  async function memorial() {
    const me = g; if (!g.left.length) return; const box = document.createElement("div"); box.className = "memo"; box.setAttribute("role", "status"); $("#over").append(box); A.dawn();
    for (const h of new Set(g.left)) {
      const [name, thing, line] = EV.EASY.memo[h], at = ((g.at || {})[h] || []).filter(Boolean); box.innerHTML = `<div><img src="img/dot/${h}.png?v=2" alt=""><p class="memo__n">${esc(name)}${at.map((n) => ` · ${n}층`).join("")}</p><p>${esc(line)}</p><p class="memo__t">남은 물건 · ${esc(thing)}</p></div>`; const it = EV.left && EV.left.item(h); if (it) { it.className = "memo__i"; box.firstChild.insertBefore(it, box.firstChild.lastChild); }
      await new Promise((ok) => { const t = setTimeout(ok, 2600); box.onpointerdown = () => { clearTimeout(t); ok(); }; }); if (g !== me || !box.isConnected) { A.dawn(false); return; }
    }
    A.dawn(false);
    box.classList.add("is-out"); setTimeout(() => box.remove(), 500);
  }

  /* ---------- 내려가는 동안 ---------- */
  async function ride(from, to, sec) {
    A.loop("ride", .55, .5); A.loop("buzz", 0, .3); jolt(.5); document.body.classList.add("is-ride");
    const n = Math.max(1, from - to); st.move = { t: clock, d: sec, n }; if (Math.random() < .4) A.play("groan", { vol: .45, at: rnd(.4, 1.4) });
    for (let i = 1; i <= n; i++) { await wait(sec / n); sign(from - i); if (Math.random() < .12) { st.cab = .35; await wait(.12); st.cab = 1; } }
    st.move = null; st.figs = []; await wait(.35); jolt(.4); document.body.classList.remove("is-ride");
  }
  async function rule(f) {
    const i = EV.RULES.findIndex((r) => r[0] === f); if (i < 0) return;
    if (i < seen) { hint(EV.RULES[i][1]); wait(4).then(() => hint("")); return; }                        // 한 번 읽은 수칙은 짧게만
    A.play("radio", { vol: .7 });
    await sheet(`<div class="paper"><p class="paper__k">월하맨션 관리실</p><h2>야간 근무 수칙</h2><ol>${EV.RULES.slice(0, i + 1).map((r, j) => `<li${j === i ? ' class="new"' : ""}>${esc(r[1])}</li>`).join("")}</ol><button class="bt" data-ok>확인했어요</button></div>`);
    seen = i + 1; localStorage.setItem("ev.rules", seen);
  }
  const sheet = (html) => new Promise((ok) => { const m = $("#modal"); m.innerHTML = html; m.hidden = false; paused = true; m.querySelector("[data-ok]").onclick = () => { m.hidden = true; paused = false; A.play("step1", { vol: .3, rate: 1.6 }); ok(); }; });

  /* ---------- 진행 ---------- */
  async function run(from = 0) {
    const me = g; let prev = from ? EV.FLOORS[from - 1].f : 31;
    for (let i = from; i < EV.FLOORS.length; i++) {
      const o = EV.FLOORS[i]; g.i = i; if (!g.endless) g.keep = JSON.stringify({ used: g.used, left: g.left, aboard: g.aboard }); await rule(o.f); if (g !== me) return; await ride(prev, o.f, i === from ? 1.6 : 2.7); if (g !== me) return; await floor(o); if (g !== me || g.over) return; prev = o.f; await wait(.7); if (g !== me) return;
    }
    await ride(4, 1, 3.2); if (g === me) win();
  }
  /** 끝없는 밤: 장면을 이어 붙이며 점점 빨라짐 */
  async function endless() {
    const me = g; let f = 99; const pool = [["H"], ["H", "M:faceless|neck|tilt|ghost"], ["M:grin|gaunt|back|wet"], ["ceil"], ["F"], ["dark"], ["statue"], ["H", "M:dup"], ["H", "F"], ["H", "H"]]; let bag = [];
    for (let i = 0; ; i++) {
      if (!bag.length) bag = pool.slice().sort(() => Math.random() - .5); g.i = i; g.rush = Math.min(1.75, 1 + i * .035); if (HUMANS.length - g.used.length < 3) { g.used = []; g.total += g.aboard.length; g.aboard = []; g.left = []; count(); }
      const t = Math.min(1, i / 14), next = Math.max(1, f - 1 - ((Math.random() * 3) | 0)); await ride(f, next, 1.9); if (g !== me) return; f = next <= 3 ? 99 : next; const at = next;
      await floor({ f: at, acts: bag.pop(), speed: 2.5, hall: i % 8 > 3 ? "ruin" : "hall", tint: [1, 1 - .6 * t, 1 - .72 * t] }); if (g !== me || g.over) return; g.floors = i + 1; await wait(.5); if (g !== me) return;
    }
  }
  async function caught(kind) {
    if (g.over) return; const me = g; g.over = true; btn(false); hint(""); say(); document.body.classList.remove("is-ride"); A.quiet();
    const f = st.figs.find((x) => !x.human); st.cab = .5; if (g.easy && f && !f.over && !f.ceil) sink(1.6);
    if (f && !soft) { f.hold = true; f.on = false; if (!f.over) f.ceil = false; if (f.who === "spider") { f.h = 1.3; } f.tilt = 0; g.easy || A.play("sting", { vol: 1 }); const x0 = f.x, y0 = Math.min(f.y, .3); for (let t = 0; t < 1; t += .09) { f.y = y0 + (-1.32 - y0) * t * t; f.x = x0 * (1 - t) + (f.aim || 0) * t; jolt(1); await wait(.028); } }
    if (g.easy) { await gore(2, f || { kind }); if (g !== me) return; st.figs = []; await wait(.3); blink = 0; if (g !== me) return; lose(kind); return; }
    blink = 1; st.cab = 0; st.figs = [];
    if (!soft) { const b = $("#boo"); b.hidden = false; if (!g.easy) A.play("scream", { vol: .95 }); navigator.vibrate && navigator.vibrate([90, 40, 220]); await wait(.85); b.hidden = true; } else { g.easy ? A.bad(g.miss, true, true, kind) : A.play("sting", { vol: .4 }); await wait(.6); }
    if (g !== me) return; await wait(.7); blink = 0; if (g !== me) return; lose(kind);
  }

  /* ---------- 화면 글 ---------- */
  const sign = (n) => { if (st.blank) return; $("#sign b").textContent = n; S.sign(n); };          // st.blank 층 숫자가 꺼짐(js/abyss.js)
  const count = () => { if (g.easy) return EV.hud.draw(g, 1, cast().length); $("#count").innerHTML = g.endless ? `<b>${g.total + g.aboard.length}</b>명` : `<b>${g.aboard.length}</b> / 12`; };
  const hint = (t) => { const e = $("#hint"); e.classList.remove("low"); e.textContent = t; e.hidden = !t; };
  let sayT = 0; function say(n, t) { const e = $("#say"); clearTimeout(sayT); if (!t) { e.hidden = true; return; } e.innerHTML = (n ? `<b>${esc(n)}</b>` : "") + esc(t); e.hidden = false; sayT = setTimeout(() => { e.hidden = true; }, 3400); }
  const btn = (v) => { $("#close").setAttribute("aria-disabled", !v); st.btn = v ? 1 : 0; };
  function mode(m) { document.body.dataset.mode = m; S.size(); }
  function begin(endlessMode, from, easyMode, go) { delete document.body.dataset.pick; EV.pounce.forget(); EV.mash.off(); EV.cue.off();
    A.unlock(); cancel(); paused = false; const k = from && g && g.keep ? JSON.parse(g.keep) : null; const i = from ? g.i : 0;
    g = Object.assign({ used: [], left: [], aboard: [], rush: 1, close: 0, over: false, shut: true, total: 0, floors: 0, i, endless: !!endlessMode, easy: !!easyMode, miss: 0 }, k || {}, go ? go.keep || {} : {}); if (go) { lent = Object.assign({}, go.store); g.duo = { go, pane: go.pane, was: [soft, calm], press: [{ at: -9, held: false }, { at: -9, held: false }] }; soft = !!go.soft; calm = !!go.calm; clock = go.clock; hb = cueAt = -9; EV.breach.fresh(); } /* 모드(js/type.js 가 고름): 일반 = 생명력 · 하드코어 = 한 번에 끝. 함께 하기에서는 방장의 것 */ EV.ride.end(); EV.level.use(easyMode ? undefined : "normal"); EV.EASY.miss = EV.EASY.life[localStorage.getItem("ev.type") === "hard" ? "hard" : "normal"]; easyMode ? wound() : EV.hurt.set(0); EV.curse.set(easyMode ? g.left.length : 0, true); EV.marks.begin(soft); EV.glass.begin(); EV.touch.begin(); EV.finger.begin();
    frozen = rolling = false; g.amid = null; EV.odd.stop(); EV.inside.end(); document.body.classList.remove("is-hair"); st.burst = st.hang = st.red = st.back = st.low = st.moth = st.flood = st.sheet = st.shroud = st.breach = st.swarm = null; st.blank = false; st.items = []; st.marks = []; st.cold = 0; $("#count").className = ""; st.door = 0; doorTo = 0; st.cab = 1; blink = 0; off = 0; st.gloom = st.grey = 0; st.figs = []; EV.fx.stop(); st.doors = []; st.trail = false; st.blood = 0; st.spray = null; $("#over").hidden = true; $("#modal").hidden = true; $("#boo").hidden = true; hint(""); say(); btn(false); sign(easyMode ? EV.EASY.from : endlessMode ? 99 : from ? EV.FLOORS[Math.max(0, i - 1)].f : 31); if (easyMode) { g.gloom = st.gloom = gloomAt(g.i || 0); st.grey = 1; lights(clock); } count(); mode("play"); A.loop("drone", easyMode ? 0 : .42, easyMode ? 1 : 3); EV.music.start(); A.bgm(!!easyMode); easyMode ? easy() : endlessMode ? endless() : run(i);
  }
  function panel(html) { const o = $("#over"); o.style.cssText = ""; o.innerHTML = html; o.hidden = false; mode("over"); }
  function lose(kind) {
    if (g.easy) return easyEnd(kind);
    const m = EV.MONSTERS[kind] || EV.MONSTERS.follow, f = g.now.f; A.loop("drone", .3, 1);
    if (g.endless) { const n = g.floors, best = Math.max(n, +localStorage.getItem("ev.endless") || 0); localStorage.setItem("ev.endless", best);
      panel(`<p class="ov__k">${f}층에서 연락이 끊겼습니다</p><h1>${esc(m[0])}</h1><p>${esc(m[1])}</p><p class="ov__n"><b>${n}</b>층 버팀<small>최고 ${best}층</small></p><button class="bt bt--go" data-go="endless">다시 버티기</button><button class="bt" data-go="home">처음으로</button>`); }
    else panel(`<p class="ov__k">${f}층에서 연락이 끊겼습니다</p><h1>${esc(m[0])}</h1><p>${esc(m[1])}</p><button class="bt bt--go" data-go="again">${f}층부터 다시</button><button class="bt" data-go="new">처음부터</button><button class="bt bt--t" data-go="home">그만하기</button>`);
  }
  function win() {
    const n = g.aboard.length, best = Math.max(n, +localStorage.getItem("ev.best") || 0); localStorage.setItem("ev.best", best); g.over = true; A.quiet(); A.play("ding", { vol: .9 }); sign(1);
    const t = n >= 12 ? ["모두의 새벽", "열두 명이 전부 1층 문을 걸어 나갔어요. 뒤돌아보니 엘리베이터 표시판은 4를 가리키고 있었습니다."] : n >= 8 ? ["해가 뜨는 로비", `${n}명이 살아서 나왔어요. 위층에서 아직 누가 문을 두드립니다.`] : ["조용한 로비", n ? `${n}명만 내렸어요. 엘리베이터 안에 젖은 발자국이 더 많았습니다.` : "아무도 내리지 않았어요. 그런데 문은 한참 동안 닫히지 않았습니다."];
    panel(`<p class="ov__k">1층 · 새벽 5시 12분</p><h1>${t[0]}</h1><p>${t[1]}</p><p class="ov__n"><b>${n}</b> / 12명 구조<small>최고 ${best}명${g.close ? ` · 문 앞에서 막은 것 ${g.close}번` : ""}</small></p><div class="faces">${g.aboard.map((h) => `<img src="img/face/${h}.webp?v=1" alt="${esc(EV.PEOPLE[h][0])}">`).join("")}</div><button class="bt bt--go" data-go="new">한 번 더</button><button class="bt" data-go="endless">끝없는 밤</button><button class="bt bt--t" data-go="home">처음으로</button>`);
  }
  function home() { EV.ride.end(); if (g && g.duo && !g.over) { lent = null; [soft, calm] = g.duo.was; } if (EV.duo.on) EV.duo.leave(); eased(); frozen = rolling = false; EV.odd.stop(); EV.inside.end(); EV.mash.off(); EV.cue.off(); EV.hurt.set(0); EV.curse.set(0, true);
    document.body.classList.remove("is-hair"); st.burst = st.hang = st.red = st.back = st.low = st.moth = st.flood = st.sheet = st.shroud = st.breach = st.swarm = null; st.blank = false; st.items = []; st.marks = []; st.cold = 0; $("#count").className = ""; cancel(); A.bgm(false); A.corridor(0); EV.marks.begin(soft); EV.glass.begin(); EV.touch.begin(); EV.finger.begin(); EV.pounce.forget(); g = null; paused = false; blink = 0; off = 0; st.gloom = st.grey = 0; st.hall = "h01"; st.tint = [1, .92, .8]; st.cab = .75; EV.fx.stop(); st.doors = []; st.trail = false; st.blood = 0; st.spray = null; st.door = 1; doorTo = 1; st.figs = [{ who: "back", rig: "back", h: 1.62, x: 0, y: 9.4, step: 0, hold: true, ph: 0 }]; $("#over").hidden = true; $("#modal").hidden = true;
    const b = +localStorage.getItem("ev.best") || 0, e = +localStorage.getItem("ev.endless") || 0; $("#rec").textContent = [b && `최고 ${b} / 12명`, e && `끝없는 밤 ${e}층`].filter(Boolean).join(" · "); EV.level.use(); sign(EV.EASY.from); hint(""); say(); mode("home"); setTimeout(prep, 60, full ? 2 : 1); A.loop("ride", 0, .5); A.loop("buzz", .3, 1); A.loop("drone", 0, .5); EV.music.title(true);
  }
  /** 잠시 멈춤 판: 지금 층 · 태운 주민, 수칙 다시 보기, 소리. 수칙을 닫으면 이 판으로 돌아옴 */
  function stopped(m) {
    m.innerHTML = `<div class="plate"><p class="plate__k">잠시 멈춤</p><div class="plate__n"><span><small>지금 층</small><b>${st.num}</b></span><span><small>태운 주민</small><b>${g.aboard.length}<i>/${cast().length}</i></b></span></div><button class="bt bt--go" data-ok>계속하기</button><button class="bt" data-rule>근무 수칙</button><button class="bt" data-opt>설정</button><button class="bt bt--t" data-quit>그만하기</button></div>`;
    const on = (k, f) => { m.querySelector(`[data-${k}]`).onclick = f; };
    on("ok", () => { m.hidden = true; paused = false; A.pause(false); }); on("quit", () => { A.pause(false); home(); }); on("opt", () => settings(m, () => stopped(m)));
    on("rule", () => { m.innerHTML = rulesHtml(`<button class="bt" data-back>닫기</button>`); on("back", () => stopped(m)); });
  }
  function pauseMenu() {
    if (!g || g.over || document.body.dataset.mode !== "play" || !$("#modal").hidden) return; A.pause(true); EV.duo.pause(true);
    const m = $("#modal"); paused = true; m.hidden = false; const n = g.easy ? 1 : Math.max(1, EV.RULES.filter((r, i) => i < seen).length);
    if (g.easy) return stopped(m); m.innerHTML = `<div class="paper"><h2>잠시 멈춤</h2><ol>${EV.RULES.slice(0, n).map((r) => `<li>${esc(r[1])}</li>`).join("")}</ol><button class="bt" data-ok>계속하기</button><button class="bt bt--t" data-quit>그만하기</button></div>`;
    m.querySelector("[data-ok]").onclick = () => { m.hidden = true; paused = false; A.pause(false); }; m.querySelector("[data-quit]").onclick = () => { A.pause(false); home(); };
  }

  /* ---------- 매 장면 ---------- */
  function frame(ms) {
    requestAnimationFrame(frame); if (document.hidden) return;
    const busy = g && !paused && (!g.shut || EV.duo.on), gap = busy || (g && !paused && (st.door > 0 || (st.press && st.press.q))) ? 15 : 32; if (ms - last < gap) return;                    // 문이 닫혀 있을 때는 초당 30번만 그려 발열을 줄임
    const dt = Math.min(.05, (ms - last) / 1000); last = ms; st.press = EV.button.step(dt); const draw = () => { st.calm = calm; const back = S.fit(g && g.duo && g.duo.go.lens); try { S.draw(clock); } finally { back(); } EV.cue.draw(); EV.pounce.tick(clock); };
    if (EV.duo.on) { if (paused) draw(); else EV.duo.pump(dt).then((ok) => ok && draw()); return; } if (!paused) tick(dt); draw();
  }
  /** 판의 시간을 dt 만큼. 함께 하기에서는 js/duo.js 가 두 휴대폰에서 똑같이 부름 */
  function tick(dt) {
    clock += dt; if (rolling) frozen = EV.inside.away; if (frozen && st.move && g) { st.move.t += dt; EV.fx.hold(dt); } EV.mash.tick(dt); EV.cue.tick(dt, soft); EV.hurt.tick(clock, g && g.over ? 0 : dt, soft, (n) => { if (g && !g.over) A.hurt ? A.hurt(n) : A.play("heart", { vol: n > 1 ? .5 : .26 }); }); EV.curse.tick(dt, g && !g.over, g && g.shut && st.door <= 0, soft, (n, s) => A.play("breath", { vol: (.16 + .09 * n) * (s ? .5 : 1), rate: .72, lp: 1500, pan: n % 2 ? .3 : -.3 })); lights(clock, dt); door(dt); cue(); A.gap && A.gap(st.door);
    for (const d of st.doors || []) d.a = d.f(clock - d.t); for (const f of st.figs) if (f.at && f.door) f.at(clock - f.door.t); st.fog = Math.min(1, (st.fog || 0) + dt * 1.6) * (g && g.easy ? g.unlit ? 0 : g.dim || g.haze ? 1 : .55 : 0); st.shade = !!(g && g.easy); st.shake = Math.max(0, st.shake - dt * 2.4); if (!(g && g.easy) && document.body.classList.contains("is-ride")) st.shake = Math.max(st.shake, .1);
    if (g && !g.over) { for (const f of st.figs.slice()) { step(f, dt * (g.amid ? amidst(f) : 1)); if (g.over) break; } EV.relief.mood(st.figs, clock, dt, g.shut); }
    const due = timers.filter((t) => (t.fn ? t.fn() : clock >= t.at)); if (due.length) { timers = timers.filter((t) => !due.includes(t)); due.forEach((t) => t.ok()); }
    if (g && !g.over) { const m = st.figs.reduce((a, f) => (f.human === false || f.kind ? Math.min(a, f.y) : a), 99); g.easy ? (pulse(), lamps(), dying()) : beat(m); }
    EV.mutter.tick(clock, st); EV.fx.tick(clock, sign); EV.touch.frame(); EV.inside.tick(clock, dt); if (g && g.easy) { if (!g.sagAt) g.sagAt = clock + rnd(9, 16); else if (clock > g.sagAt) { g.sagAt = clock + rnd(14, 30); if (st.cab === 1 && !(EV.jump.last > clock - 1) && !blink && !st.closing && !g.over && !doorTo) { st.sag = clock; st.sag1 = false; } } }          // 승강기 등이 가끔 약해짐(js/rust.js)
  }
  let hb = 0; function beat(y) { if (!g.easy && y < 6 && !g.shut && clock - hb > .45 + y * .08) { hb = clock; A.play("heart", { vol: .75 - y * .08 }); } }

  /* ---------- 단추 ---------- */
  /* 혼자 · 함께를 누르면 화면이 난이도 화면(문이 닫힌 승강기 안, index.html #pick)으로 바뀌고, 난이도를 누르면 시작(콜린스 2027-01-01 「시작하면 화면이 바뀌면서 난이도를 설정하고. 그 다음 게임 시작」). 고르는 동안은 body[data-pick] */
  let resume = null;          // 함께 하기에서 1층부터 다시: 방장이 다음 판에 실어 보냄
  const setup = (k) => { document.body.dataset.pick = k; st.figs = []; st.door = 0; doorTo = 0; st.cab = .75; };
  const start1 = (k, b) => { const lower = b && "low" in b.dataset && g ? g.keep : null; resume = k === "duo" && lower ? JSON.parse(lower) : null; if (k === "easy" && lower) return begin(false, true, true); if (k === "duo") { if (g) home(); return EV.duo.lobby(); } if (k === "easy" && !loaded) { hurry = b; b.setAttribute("aria-busy", "true"); b.querySelector("small").textContent = "문이 열려요"; } else if (k === "easy") begin(false, false, true); else if (k === "new") begin(false); else if (k === "again") begin(false, true); else if (k === "endless") begin(true); else home(); };
  const calmGo = () => { if (hurry) { hurry.removeAttribute("aria-busy"); hurry.querySelector("small").textContent = EV.EASY.levels[hurry.dataset.level].from + "층"; hurry = null; } };
  EV.level.go = (b) => { calmGo(); start1(document.body.dataset.pick, b); };
  document.querySelectorAll("#home [data-pick]").forEach((b) => { b.onclick = () => { A.play("step1", { vol: .3, rate: 1.2 }); setup(b.dataset.pick); $("#level button").focus({ preventScroll: true }); }; });
  $("#unpick").onclick = () => { const k = document.body.dataset.pick; A.play("step1", { vol: .3, rate: .9 }); calmGo(); delete document.body.dataset.pick; if (loaded) home(); $(`#home [data-pick=${k}]`).focus({ preventScroll: true }); };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) start1(b.dataset.go, b); });
  function shutNow() { if (EV.tentacle.left()) return jamming(); if (sticking()) return; const m = g.easy && st.figs.filter((f) => f.kind && !f.human && f.y > 0).sort((a, b) => a.y - b.y)[0]; closeDoor(); if (m && !g.grip) A.leave(m.kind, m.y); }
  const push = EV.button.bind($("#close"), {
    down() { if (!g || paused || g.over || document.body.dataset.mode !== "play") return false; A.unlock(); if (EV.moth.plug(clock) >= 0) { EV.duo.send("moth", EV.moth.plug(clock)); return false; } if (g.duo) { A.press(st.btn ? 1 : .35); EV.duo.send("close"); return true; } if (g.grip && !g.grip.hands) { shove(); return true; } const yes = st.btn; A.press(yes ? 1 : .35); if (yes && !g.grip) shutNow(); },     // 닫을 수 없을 때도 눌리기는 함(작게)
    up() { A.release(); if (g && g.duo && !g.over) EV.duo.send("up"); },
  });
  addEventListener("keydown", (e) => { if (e.code === "Space" && document.body.dataset.mode === "play" && $("#modal").hidden) { e.preventDefault(); if (!e.repeat) push(); } if (e.code === "Escape") pauseMenu(); });
  $("#pause").onclick = pauseMenu;
  /* 저장 이름 끝의 2: 2026-12-31 콜린스 「설정은 기본적으로 무섭게해」로 예전 값을 한 번 기본값으로 되돌림 */
  /* 설정 창(화면팀 8): 첫 화면과 멈춤이 같이 씀. 항목은 SET 한 줄씩 [이름, 켜짐?, 바꾸기, 설명(켜짐, 꺼짐)] */
  const keep = (k, v) => localStorage.setItem("ev." + k, v ? "1" : "0"), glow = () => { st.gamma = [1.2, 1, .8][bright]; };
  const SET = {
    snd: ["소리", () => !A.muted, () => { A.unlock(); A.mute(!A.muted); }, "발소리로 누가 오는지 알 수 있어요.", "발소리도 들리지 않아요."],
    soft: ["덜 놀라게", () => soft, () => { soft = !soft; keep("soft2", soft); EV.marks.soft(soft); }, "놀라는 장면과 피가 줄어 덜 무서워요.", "놀라는 장면과 피가 그대로 나와요."],
    calm: ["깜박임 줄이기", () => calm, () => { calm = !calm; keep("calm2", calm); }, "불이 떨리지 않고 천천히 꺼져요.", "불이 떨리고 갑자기 꺼져요."],
  };
  /** 첫 화면에서 무서운 연출이 줄어 있으면 알리고, 누르면 원래대로 */
  const eased = () => { $("#eased").hidden = !(soft || calm); };
  $("#eased").onclick = () => { soft = calm = false; keep("soft2", 0); keep("calm2", 0); eased(); };
  function settings(m, back) {
    const row = ([k, [n]]) => `<button class="set" role="switch" data-set="${k}" aria-labelledby="set-${k}" aria-describedby="set-${k}-d"><span><b id="set-${k}">${n}</b><small id="set-${k}-d"></small></span><i></i><em aria-hidden="true"></em></button>`;
    m.innerHTML = `<div class="plate plate--set" role="dialog" aria-label="설정"><p class="plate__k">설정</p>${Object.entries(SET).map(row).join("")}<div class="set set--b"><span><b id="set-b">밝기</b><small>복도가 잘 안 보이면 밝게 하세요.</small></span><div role="radiogroup" aria-labelledby="set-b">${["어둡게", "보통", "밝게"].map((n, i) => `<button role="radio" data-b="${i}">${n}</button>`).join("")}</div></div><button class="bt bt--go" data-ok>닫기</button></div>`;
    const show = () => { for (const b of m.querySelectorAll("[data-set]")) { const o = SET[b.dataset.set], v = o[1](); b.setAttribute("aria-checked", String(v)); b.querySelector("em").textContent = v ? "켬" : "끔"; b.querySelector("small").textContent = o[v ? 3 : 4]; } for (const b of m.querySelectorAll("[data-b]")) b.setAttribute("aria-checked", String(+b.dataset.b === bright)); };
    m.querySelectorAll("[data-set]").forEach((b) => { b.onclick = () => { SET[b.dataset.set][2](); show(); }; });
    m.querySelectorAll("[data-b]").forEach((b) => { b.onclick = () => { bright = +b.dataset.b; localStorage.setItem("ev.bright2", bright); glow(); show(); }; });
    m.querySelector("[data-ok]").onclick = back; show(); m.hidden = false; m.scrollTop = 0;
  }
  document.addEventListener("pointerdown", () => A.unlock(), { once: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (g && !g.over && $("#modal").hidden) pauseMenu(); A.pause(true); } else if (!paused) A.pause(false); });
  document.addEventListener("contextmenu", (e) => e.preventDefault());

  /* 함께 하기: 기다리는 방 · 두 휴대폰을 잇는 것은 js/duo.js */
  const STORE = ["ev.runs", "ev.seen", "ev.jump", "ev.side", "ev.know", "ev.fought", "ev.comb", "ev.type", "ev.level", "ev.sneak", "ev.hole", "ev.float", "ev.vary", "ev.ride"];
  EV.duo.bind({ act, tick, clock: () => clock, full: () => full, unlock: () => A.unlock(), hush: (v) => A.pause(v || paused), paused: () => paused, quit: home,
    name(v) { if (v) LS.setItem("ev.name", v); return LS.getItem("ev.name") || ""; }, status: () => ({ f: full ? 1 : 0, soft: soft ? 1 : 0, calm: calm ? 1 : 0, c: Math.ceil(clock) }),
    /** 방장이 정하는 것: 저장값 · 층 순서 · 창의 자리 */
    make() { const store = {}; for (const k of STORE) if (LS.getItem(k) != null) store[k] = LS.getItem(k); ahead = ahead || shuffle(); const o = { store, ahead, pane: EV.fx.win().x, lens: { kx: S.KX, top: S.TOP } }; ahead = null; if (resume) o.keep = resume; resume = null; return o; },
    begin(go) { if (!go.keep) LS.setItem("ev.runs", (+LS.getItem("ev.runs") || 0) + 1); if (!go.keep && go.ahead) { let o = {}; try { o = JSON.parse(LS.getItem("ev.seen")) || {}; } catch (e) { o = {}; } LS.setItem("ev.seen", JSON.stringify(EV.deal.note(o, go.ahead.mark))); } if (g && g.duo) [soft, calm] = g.duo.was; begin(false, false, true, go); },
    lens: () => (g && g.duo ? g.duo.go.lens : null), stuck: () => { const o = g.duo.go; return o.stuck >= 2 && o.keep.i === g.kept.i; },
    keep: () => Object.assign({}, g.duo.go, { stuck: g.duo.go.keep && g.duo.go.keep.i === g.kept.i ? g.duo.go.stuck + 1 : 1, keep: g.kept, seed: g.duo.go.seed + 13, plan: g.duo.go.plan ?? g.duo.go.seed, run: undefined }), print: () => { let h = 7; const add = (v) => { h = (Math.imul(h, 31) + (typeof v === "number" ? Math.round(v * 1e3) : String(v).split("").reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7))) | 0; }; [clock, g.i, st.door, g.aboard.length, g.left.length, timers.length, off, blink, g.miss, EV.mash.count].forEach(add); for (const f of st.figs) [f.rig, f.x, f.y, f.ph].forEach((v) => add(v || 0)); return h; },
    /** 상대가 끊겨 혼자 이어 함 */
    solo() { if (g && g.duo) { lent = null; [soft, calm] = g.duo.was; g.duo = null; g.halved = false; EV.mash.alone(DU.mash); EV.moth.alone(clock); EV.inside.act(1 - EV.duo.me, "ilet"); if (st.shroud) st.shroud.need = EV.shroud.NEED; doorTo && (st.door = Math.max(st.door, .99)); } } });
  /* 19세 안내: 처음 한 번만(이 기기에 저장). 스스로 누르는 확인일 뿐임 */
  const gate = () => { if (localStorage.getItem("ev.adult") === "1") return; const m = $("#modal"); m.innerHTML = `<div class="paper paper--gate"><h2>19세 이상 게임</h2><p>피와 잔혹한 장면, 갑자기 놀라는 장면, 큰 소리가 나옵니다.</p><div class="paper__b"><button class="bt" data-ok>19세 이상입니다</button><button class="bt bt--t" data-out>나가기</button></div></div>`; m.hidden = false;
    m.querySelector("[data-ok]").onclick = () => { localStorage.setItem("ev.adult", "1"); m.hidden = true; }; m.querySelector("[data-out]").onclick = () => { const a = $(".hm__s a"); if (a) location.href = a.href; else { m.innerHTML = `<div class="paper"><h2>안녕히 가세요</h2><p>이 창을 닫아 주세요.</p></div>`; history.length > 1 && history.back(); } }; };
  glow(); eased(); const atHome = () => document.body.dataset.mode === "home"; EV.front.start($("#front"), atHome, () => calm, () => soft);
  $("#opt").onclick = () => settings($("#modal"), () => { $("#modal").hidden = true; eased(); $("#opt").focus({ preventScroll: true }); });
  /* 제목과 시작 단추는 열자마자. 다 받기 전에 시작을 누르면(hurry) 단추만 눌린 채로 있다가 받는 대로 곧바로 첫 문 */
  { const z = Math.min(2, devicePixelRatio || 1), n = Math.max(1, Math.round(Math.min(innerWidth, innerHeight) * z / 270)), d = n / z + "px", b = document.documentElement.style; b.setProperty("--dot", d); b.setProperty("--fd", d); document.body.dataset.mode = "home"; gate(); }
  const bad = (e) => { console.error(e); if (full) return; paused = true; g = null; cancel(); A.quiet(); $("#modal").hidden = true; document.body.dataset.mode = "load"; $("#load").className = "is-bad"; $("#load").innerHTML = "<p>그림을 불러오지 못했어요.</p><button class='bt' onclick='location.reload()'>다시 불러오기</button>"; };
  /* 두 번에 나눠 받음: 승강기와 첫 복도(0.5MB) → 문을 열 수 있음 → 사람과 나머지. 나머지가 늦으면 첫 층의 빈 복도가 그만큼 길어질 뿐(easyFloor) */
  const start = S.init($("#cv")); start.catch(() => 0); prep(1);
  start.then(() => { loaded = true; if (hurry) { calmGo(); begin(false, false, true); } else { const m = $("#modal").hidden, k = document.body.dataset.pick; home(); if (k) setup(k); $("#modal").hidden = m; } requestAnimationFrame(frame); EV.front.more();
    return S.rest([...Object.keys(EV.EASY.people), ...EV.EASY.looks, ...(EV.EASY.horde ? EV.horde.WHO : []), ...(EV.EASY.bite ? EV.bite.WHO : []), ...(EV.EASY.sneak ? EV.sneak.WHO : []), "back"]); })
    .then(() => EV.fx.looks()).then(() => EV.red.looks()).then(() => EV.flood.looks()).then(() => EV.jump.looks()).then(() => EV.shroud.looks()).then(() => EV.moth.looks()).then(() => EV.hair.looks()).then(() => EV.hang.looks()).then(() => EV.pry.looks()).then(() => EV.clump.looks()).then(() => EV.limbs.looks()).then(() => EV.fold.looks()).then(() => EV.tentacle.looks()).then(() => EV.passby.looks()).then(() => EV.haunt.looks()).then(() => EV.maw.looks()).then(() => EV.inside.looks()).then(() => EV.pounce.looks(!EV.EASY.pounce)).then(() => EV.taken.looks()).then(() => EV.finger.looks()).then(() => { full = true; $("#load").remove(); A.go(); new Image().src = "img/scream.webp?v=1"; })
    .catch(bad);
  if (/^(localhost|127\.)/.test(location.hostname)) EV.debug = { full: () => full, at: (level, i, aboard = []) => { LS.setItem("ev.level", level); ahead = null; g = { i, keep: JSON.stringify({ aboard }) }; begin(false, true, true); }, resume: (k) => { resume = k; }, bottom: (aboard = ["park", "case", "jogger", "doyun"], left = ["hood", "nurse", "cello"]) => { g = { i: 0, keep: JSON.stringify({ ground: "end", aboard, left }) }; begin(false, true, true); }, odd: (aboard = ["park", "nurse", "jogger", "guard", "walker", "hood"]) => { g = { i: 0, keep: JSON.stringify({ oddTest: true, aboard }) }; begin(false, true, true); }, deep: (at = 0, aboard = ["park", "case", "jogger", "doyun"], left = ["hood", "nurse"]) => { g = { i: 0, keep: JSON.stringify({ ground: "deep", deepAt: at, aboard, left }) }; begin(false, true, true); }, ground: (aboard = ["park", "nurse", "hood", "cello", "jogger", "case"]) => { g = { i: 0, keep: JSON.stringify({ ground: true, aboard }) }; begin(false, true, true); }, stiff: (i, side = 1) => { g.stiffs = g.stiffs || {}; g.stiffs[i] = side; }, inside: (k) => { const a = EV.EASY.inside.at; Object.keys(a).forEach((i) => delete a[i]); a[(g.i || 0) + 1] = k; }, get g() { return g; }, st, easy: (i) => { g = { i, keep: JSON.stringify({ test: true, aboard: EV.EASY.floors.slice(0, i).flatMap((f) => f.filter((x) => /^[HN]:/.test(x)).map((x) => x.split(":")[1])) }) }; begin(false, true, true); }, stops, mixed: () => { const d = shuffle(); return d && [d.list, d.halls, d.mark, d.roles]; }, deal: (d) => { ahead = d; }, floor: (i) => { g = { i }; begin(false, true); }, clock: () => clock, pound, close: closeDoor, end: easyEnd, lose, win, count, say, caught, freeze: (v) => { paused = v; } };   // 화면 확인용
})();
