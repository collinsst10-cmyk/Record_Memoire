/**
 * 심야 승강기 — 문 앞 변신(캐릭터팀 5, 콜린스 「숨겨서 올 때는 티가 안 나더라도 도착할 때쯤 괴물로 변신」 · 「만화 같은 느낌 줄이고 사실성 살려보자」 2026-12-31)
 * 변신은 답이 아니라 늦게 누른 벌: 변하기 전에 괴물마다 단서가 하나 있고(data.js EASY.wear), 변하기 시작하면 눌러도 손이 문을 잡음
 * 문 앞에서 멈추지 않음(콜린스 2026-12-31 「엘베 앞에서 제발 멈추지마」): 걷거나 뛰던 걸음 그대로 오면서, 불이 한 번 나갔다 들어오면 이미 변해 있거나 스르르 변함. 변하기 시작해 문턱까지 2.1초 이상(T.lead). 그림을 늘리거나 돌리지 말 것(종이 인형 같아 보임)
 * 등을 보인 주민(back)만 다름(콜린스 「뒷모습이더라도 뛰는 모습은 일반사람하고 같던가」 「고개라도 뒤로 돌아가던가」): 등을 보인 채 뛰어오다가 오는 도중에 고개만 두 번에 뚝뚝 돌아오고, 문 앞에서 멈추지 않고 그대로 들어옴. 그림은 img/who/miss-b · miss-run · miss-r1a~r2b(뛰는 몸 + 돌아온 머리) · miss-1 · miss(유리 앞)
 * 그림은 파일만 바꾸면 됨: img/who/이름-z(변한 모습) · 이름-b-z(등을 보인 것) · 이름-zz(코앞, 없으면 -z). stage.js 의 need 에 한 줄. 너비가 다르면 rig.js 에 「이름-z」 한 줄
 */
window.EV = window.EV || {};
EV.turn = (function () {
  /* 초. lead 변하기 시작해 문턱까지(걸음 빠르기에 맞춰 시작하는 자리가 정해짐) · dark 어둠 · near y 코앞에 서 있는 초와 자리(m, 뒤로 걷다 들킨 것만) */
  const T = { lead: 2.32, dark: .3, near: .4, y: .42, seen: .4, gone: 1.6 };
  let now = "";
  /** 제 발로 똑바로 걸어오는 사람인지(뛰어오거나 옆문에서 나오거나 앞사람을 따라온 것, 변한 뒤 빨라지는 것은 아님) */
  const walks = (f) => !f.path && !f.exit && !f.tail && !f.twin && !HASTE[f.rig] && f.kind !== "feign";
  /** 이 층에서 변할 사람의 두 모습을 미리 올림(turn1 멀리 · turn2 코앞) */
  function ready(rig, back, face) {
    if (back) return !!EV.stage.img("w:" + rig + "-run"); const S = EV.stage, I = S.img("w:" + rig), id = rig + (back ? "-b" : "") + (face || ""); if (!I || !EV.RIG[rig]) return false; if (now === id) return true; now = id;
    const z = face && S.img("w:" + face) ? face : S.img("w:" + rig + "-z") ? rig + "-z" : null, set = (k, name, base, im) => { EV.RIG[k] = EV.RIG[name] || EV.RIG[base]; EV.body.CUT[k] = EV.body.CUT[name] || EV.body.CUT[base]; S.put("w:" + k, im); const b = EV.body.cut(k, im); S.put("b:" + k, b); if (EV.relief) { const m = EV.relief.map(b, 0); S.put("nb:" + k, m); } };
    const front = z ? S.img("w:" + z) : dead(I, EV.RIG[rig]), b = back && S.img("w:" + rig + "-b-z"), zz = S.img("w:" + rig + "-zz");
    if (b) set("turn1", rig + "-b-z", rig + "-b", b); else set("turn1", rig + "-z", rig, front); set("turn2", zz ? rig + "-zz" : rig + "-z", rig, zz || front); return true;
  }
  /** 변한 그림이 아직 없는 주민: 색이 빠지고 눈과 얼굴 반쪽이 그늘에 잠김 */
  function dead(I, r) {
    const c = document.createElement("canvas"); c.width = I.width; c.height = I.height; const g = c.getContext("2d", { willReadFrequently: true }), cx = r.c * I.width, H = I.height; g.drawImage(I, 0, 0); const im = g.getImageData(0, 0, c.width, H), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const p = i / 4, y = (p / c.width | 0) / H, x = (p % c.width - cx) / H, L = .32 * d[i] + .58 * d[i + 1] + .1 * d[i + 2], eye = Math.exp(-(((y - .097) / .022) ** 2) - ((Math.abs(x) - .021) / .017) ** 2), k = (1 - .4 * Math.min(1, y * 1.3)) * (1 - .95 * eye) * (y < .17 ? .78 - .32 * Math.tanh(x * 60) : 1); d[i] = L * k * .98; d[i + 1] = L * k; d[i + 2] = L * k * .96; }
    g.putImageData(im, 0, 0); return c;
  }
  /* ---- 스르르(콜린스 2026-12-31 「불꺼지면서 변하는것도 있지만 스르르 변하는것도 있어야지」) ----
     같은 자리에 그린 단계 그림 셋(이름 처음 · 이름-m1 중간 · 이름-m2 끝, characters/변신_프롬프트.md)을 정한 자리부터 번지듯 그 부분만 갈아 끼움. 흐리게 겹치거나 비틀지 않음
     초: skin 나머지가 번지는 때 · head 끝 얼굴로 바뀌는 때 · clean 이 안에 누르면 손이 문을 잡지 않음 */
  const M = { clean: 1.2, skin: [.3, .9], head: .95 };
  /** 먼저 변하는 자리 [그림 위에서, 가운데에서 옆으로, 반지름(키에 대한 비율), 시작, 끝]. 눈이 하나씩, 둘째 눈은 작은 소리가 나는 1.45초에. 새 그림이 오면 자리를 다시 잼 */
  const SPOT = { "nun-p": [[.089, -.025, .024, .06, .2], [.089, .025, .024, .06, .2]], mover: [[.089, -.0215, .019, .1, .22], [.089, .0215, .019, .5, .62]], feign: [[.089, -.0215, .019, .04, .12], [.089, .0215, .019, .2, .28]] };
  /** 걸음을 멈추지 않고 걸어오는 채로 변하는 사람: 나머지가 번지는 때, 끝 얼굴로 바뀌는 때. 앞사람이 다 탄 순간부터 잼(연구팀 17: 머리 하나만 1초 안에, 그 뒤 문까지 2초 넘게) */
  const STRIDE = { "nun-p": { skin: [.12, .3], head: .34 }, mover: { skin: [.3, .8], head: 1.15 }, feign: { skin: [.15, .4], head: .5 } };
  /** 퍼지지 않고 쓸리듯 바뀌는 사람 [중간 그림: 시작, 끝, 방향], [끝 그림: 시작, 끝, 방향]. 방향 -1 아래에서 위로(손이 올라옴) · 1 위에서 아래로(마스크가 내려감) */
  const WIPE = { mask: [[0, .45, -1, .06, .5], [.5, 1, 1, .06, .2]] };                                    // 뒤의 둘은 그림 위에서부터의 자리(키에 대한 비율)
  /** 중간 · 끝 그림에서 손을 얼굴로 올린 쪽(1 화면 오른쪽 · -1 왼쪽). 그 팔은 따로 떼어 흔들지 않고 몸에 붙여 둠 */
  const UP = { mask: 1 };
  /** 멈추지 않고 걸어오면서 변해 그대로 들어오는 사람(콜린스 2026-12-31 「엘베 앞에서 제발 멈추지마」): 변하기 시작해 문턱까지 걸리는 시간(초). 빨리 걷는 층에서는 그만큼 멀리서 시작해 닫을 시간이 줄지 않음 */
  const WALKS = { mask: 2.25, carry: 3.15 };
  /** 변한 모습도 걷는 그림판(img/walk/이름-z)이 있고 변한 뒤 걸음이 빨라지는 사람: 몇 배. WALKS 는 빨라진 만큼 멀리서 시작 */
  const HASTE = { carry: 1.35 };
  /** 다 드러난 뒤 한 번 더 심하게 변함(이름-m3). at 시작하는 때 · step 뜯기는 세 번의 때(음향팀 rip 과 같음) · mouth 입 [위, 아래, 가운데에서 끝까지] · 나머지(눈 · 피)는 마지막 번에 */
  const RIP = { mask: { at: 1.12, step: [0, .46, .86], mouth: [.098, .17, .042] } };
  let melt = null;
  function soak(rig) {
    const S = EV.stage, I = ["", "-m1", "-m2"].map((n) => S.img("w:" + rig + n)); if (!I[2]) I[2] = I[1]; if (I.some((i) => !i) || !(SPOT[rig] || WIPE[rig])) return false; if (melt && melt.rig === rig) { paint(0, true); return true; }
    const k = "turnm", r = EV.RIG[k] = EV.RIG[rig]; EV.body.CUT[k] = EV.body.CUT[rig];
    const cut = (n) => { EV.body.CUT[k] = n && UP[rig] ? Object.assign({}, EV.body.CUT[rig], { up: UP[rig] }) : EV.body.CUT[rig]; return EV.body.cut(k, I[n]); }, A = [2, 1, 0].map(cut).reverse(); if (A.some((a) => !a || a.width !== A[0].width)) return false;          // 마지막에 자른 것(m0)이 몸 조각의 자리로 남음
    const w = A[0].width / 5, H = A[0].height, N = A[0].width * H, T = new Float32Array(N), T2 = new Float32Array(N).fill((STRIDE[rig] || M).head), P = SPOT[rig] || [], V = WIPE[rig], K = STRIDE[rig] || M, c = r.c * w;
    for (let y = 0; y < H; y++) for (let X = 0; X < A[0].width; X++) {
      const x = (X % w - c) / H, z = y / H, n = Math.sin(X * 12.99 + y * 78.23) * 43758.5, q = (n - Math.floor(n)) * .05 + .05 * Math.sin(X * .19 + 2 * Math.sin(y * .13));
      if (V) { [T, T2].forEach((o, l) => { const [a, b, d, z0, z1] = V[l], k = Math.min(1, Math.max(0, (z - z0) / (z1 - z0) + q * .4)); o[y * A[0].width + X] = a + (b - a) * (d > 0 ? k : 1 - k); }); continue; }
      let v = null; for (const p of P) { const e = Math.hypot(x - p[1], z - p[0]) / p[2]; if (e < 1) v = p[3] + (p[4] - p[3]) * Math.min(1, Math.max(0, e + q)); }
      T[y * A[0].width + X] = v == null ? K.skin[0] + (K.skin[1] - K.skin[0]) * Math.min(1, Math.max(0, Math.hypot(x, z - .11) / .42 + q)) : v;
    }
    const TT = [T, T2], Q = RIP[rig], I3 = Q && S.img("w:" + rig + "-m3");
    if (I3) { EV.body.CUT[k] = Object.assign({}, EV.body.CUT[rig], { up: UP[rig] }); const a = EV.body.cut(k, I3); EV.body.CUT[k] = EV.body.CUT[rig]; if (a && a.width === A[0].width) { A.push(a); EV.body.cut(k, I[0]);          // 조각의 자리는 처음 그림의 것으로 되돌림
      const [m0, m1, mw] = Q.mouth; TT.push(T.map((_, i) => { const y = i / A[0].width | 0, X = i % A[0].width, x = Math.abs((X % w - c) / H), z = y / H, j = z > m0 && z < m1 ? Math.min(2, Math.floor((x / mw + .16 * Math.sin(y * .9 + X * .4)) * 2.2)) : 2; return Q.at + Q.step[Math.max(0, j)]; })); } }
    melt = { rig, A, T: TT, end: TT[2] ? Q.at + Q.step[2] : V ? V[1][1] : K.head, out: new ImageData(new Uint8ClampedArray(A[0].data), A[0].width, H), t: 0, last: false }; S.put("w:" + k, I[0]); S.put("b:" + k, melt.out);
    const G = S.img("w:" + rig + "-grab"); if (G) { EV.body.CUT[k] = EV.body.CUT[rig]; melt.G = EV.body.cut(k, G); if (!melt.G || melt.G.width !== A[0].width) melt.G = null; }          // 문을 잡으러 달려들 때의 모습(올렸던 손을 내림). 조각의 자리는 처음 그림과 같음
    if (EV.relief) { melt.R = A.map((a) => EV.relief.map(a, 0)); const r = melt.R[0]; melt.puff = new ImageData(new Uint8ClampedArray(r.data), r.width, r.height); S.put("nb:" + k, melt.puff); } return true;          // 빛과 그늘(js/relief.js)도 단계마다 따로. 처음 그림의 주름이 바뀐 자리에 남지 않게
  }
  /** 이 점이 t 초에 몇 번째 그림인지 */
  const level = (j, t) => { const m = melt; if (t >= m.end) return m.T.length; for (let k = m.T.length; k > 0; k--) if (m.T[k - 1][j] <= t) return k; return 0; };
  /** 빛과 그늘 그림(반 크기)을 t 초의 모습으로 */
  function puff(t) {
    const m = melt; if (!m.R) return; const o = new Uint32Array(m.puff.data.buffer), R = m.R.map((a) => new Uint32Array(a.data.buffer)), w = m.puff.width, W = m.out.width;
    for (let i = 0; i < o.length; i++) { const j = (i / w | 0) * 2 * W + (i % w) * 2; o[i] = R[level(j, t)][i]; } EV.stage.patch("nb:turnm", m.puff);
  }
  /** t 초의 모습으로. 바뀐 점만 옮겨 적음 */
  function paint(t, reset) {
    const m = melt, o = new Uint32Array(m.out.data.buffer); if (reset) { o.set(new Uint32Array(m.A[0].data.buffer)); m.t = 0; m.last = false; EV.stage.patch("b:turnm", m.out); puff(-1); return; }
    if (m.last) return; if (t >= m.end) { o.set(new Uint32Array(m.A[m.T.length].data.buffer)); m.last = true; } else { if (t - m.t < .05) return; const P = m.A.map((a) => new Uint32Array(a.data.buffer)); for (let i = 0; i < o.length; i++) o[i] = P[level(i, t)][i]; }
    m.t = t; EV.stage.patch("b:turnm", m.out); puff(t);
  }
  /** 달려드는 순간: 얼굴로 올렸던 손을 내려, 문을 잡는 두 손과 겹쳐 셋으로 보이지 않게 */
  function drop(f) {
    const m = melt; f.freed = true; if (!m || !m.G) return; const late = f.turned > .3, g = EV.relief && EV.relief.map(m.G, 0); const all = (L, G) => L.map((a, i) => i === m.T.length || (i && late) ? G : L[0]); m.A = all(m.A, m.G); if (g && m.R) m.R = all(m.R, g);
    m.last = false; m.t = -1; if (late) { const t = f.turned; m.out.data.set(m.A[0].data); paint(t); }
  }
  /** 변하는 동안 때마다 소리: 마스크를 내림 · 입이 더 찢어짐 */
  function cues(f, was) { const V = WIPE[f.rig], Q = RIP[f.rig], hit = (t) => was < t && f.turned >= t; if (!EV.turn.cue) return; if (V && hit(V[1][0])) EV.turn.cue("lower", f); if (Q && melt.T[2] && hit(Q.at)) EV.turn.cue("rip", f); }
  /* plain: 얼굴은 보여 주지 않고 등을 보인 그대로(첫 판의 뒤로 걷는 할머니, 기획팀 1) */
  const wear = (f, n) => { if (!f.plain && EV.body.has("turn" + n)) f.who = "turn" + n; f.style = { face: f.plain ? -1 : 1, arms: 0, sway: 0, head: 0 }; f.neck = f.tilt = f.yaw = f.lean = f.pitch = 0; f.rv = 1; };
  /** 강아지 주인인 척하던 것: 불이 들어오면 사람은 없고 목줄을 끄는 손만 있음 */
  const vanish = (f) => f.pet === "hand" && (f.none = true);
  const dark = (cab) => EV.turn.dark && EV.turn.dark(T.dark, cab);
  function start(f) { f.turned = 0; f.at = 0; f.base = f.slow ? f.rig : f.who; f.h0 = f.h; f.cut = null; f.path = f.exit = f.door = null; if (f.kind !== "back") f.crouch = 0; f.armF = 0; f.far = 1; }
  /** 걸음은 game.js 가 그대로 옮김. 여기서는 모습만: 1 불이 나감 · 4 어둠 속에서 바뀜. 소리는 불이 들어와 보이는 순간에(음향팀) */
  function step(f, dt) {
    if (!f.at) { f.at = 1; dark(1); } f.turned += dt;
    if (f.at === 1 && f.turned >= T.dark / 2) { f.at = 4; if (f.to) EV.tale.swap(f); else if (!vanish(f) && EV.body.has("turn1")) f.who = HASTE[f.rig] ? f.rig + "-z" : "turn1"; if (HASTE[f.rig]) f.speed *= HASTE[f.rig]; f.rv = 1; }
    if (f.none && !f.drew && f.turned >= T.dark) { f.drew = true; EV.turn.sound && EV.turn.sound("leash", f); } if (!f.saw && f.turned > M.clean && f.y < 1.5) { f.saw = true; EV.turn.sound && EV.turn.sound("near", f); }
  }
  /** 등을 보인 주민: 어둠 속에서 뛰어오다가 문 가까이에서 드러나며, 오는 도중에 고개만 두 번에 뚝뚝 돌아오고 멈추지 않고 들어옴. 몸짓은 캐릭터팀 3 의 EV.gait.owl. 불은 나가지 않음. 다 끝나면 true */
  function flee(f, dt, soft) {
    f.turned += dt; if (!f.dash) { f.dim = f.rv == null ? .3 : f.rv; f.dash = EV.gait.owl(f, soft ? { who: f.rig, v: 1.2, v2: 1.4, crack: f.crack } : { who: f.rig, crack: f.crack }); }
    const p = f.dash(f.turned), was = f.look; for (const k of ["who", "y", "ph", "amp", "run", "crouch", "pitch", "yaw", "lean", "tilt", "neck", "style", "turn", "lift", "step"]) f[k] = p[k]; f.look = p.state; const q = Math.max(0, Math.min(1, (4.4 - f.y) / .55)); f.rv = f.dim + (1 - f.dim) * q; const n = Math.floor(f.ph * 2); if (n !== f.n) { f.n = n; EV.turn.foot && EV.turn.foot(f); }
    if (p.state !== was && (p.state === "turn" || p.state === "face")) EV.turn.sound && EV.turn.sound("neck", f); f.x += (f.tx * .3 - f.x) * Math.min(1, dt * 2); return f.turned >= f.dash.total;
  }
  /** 변하기 시작해 문턱까지의 초. 뒤의 vl 은 만날 때마다 다르게 앞당기는 초(js/vary.js) */
  const lead = (f) => f.lead || (WALKS[f.rig] || T.lead) * EV.EASY.quick + (f.vl || 0);
  /** 걸어오는 사람이 변하기 시작하는 자리(m). 보통 얼굴이 다 드러난 뒤(stage.js NEAR · data.js show)여야 함: 전에는 4.4~5.2m 의 어둠 속에서 이미 변해 버려 「시민인 척하다 변하는 것」이 안 보였음(콜린스 2027-01-01 「일반 시민인척하다가 괴물로 변하는건 없나?」)
   *  그 대신 변하는 동안 걸음이 늦춰져 문턱까지의 초(lead)는 그대로. 멈추지는 않음 */
  const AT = [2.9, 3.5], EASE = .4;
  const spot = (f) => Math.min(AT[1], AT[0] + .4 * (f.vl || 0));
  function brake(f) { const v0 = f.vv > .3 ? f.vv : f.speed, sec = f.lead || (WALKS[f.rig] || T.lead) * EV.EASY.quick; f.ramp = null; f.far = f.go = 1; f.brake = { t: 0, v0, v1: Math.min(v0, Math.max(.5, (f.y - .06 - v0 * EASE / 2) / (sec - EASE / 2))) }; f.speed = v0; }
  function slower(f, dt) { const b = f.brake; if (!b || b.t >= EASE) return; b.t += dt; f.speed = b.v0 + (b.v1 - b.v0) * Math.min(1, b.t / EASE); }
  /** 옆문에서 굽은 길로 나오는 사람: 몸이 문 밖으로 나왔고 남은 길이 lead 초 안인지 */
  const out = (f) => { const e = f.exit, end = e.L[e.L.length - 1][2]; return e.s > e.wall + .3 && (e.len - e.s + end) / e.v <= lead(f); };
  /** game.js step() 의 맨 앞에서. 등을 보인 주민이 뛰어오는 동안만 true(다른 움직임을 멈춤). 걸어오며 변하는 것은 늘 false */
  function run(f, dt, g, soft, turnTo) {
    if (f.rush || (f.hold && !(f.exit && f.exit.v && f.kind !== "back")) || !f.on || f.done || (f.tail && !f.free)) return false;
    if (f.kind === "back") { const W = EV.EASY.wear; if (f.turned == null) { if (g.dark || f.y > (f.crack ||= EV.vary.crack()) + W.seen - 3.95 || f.y <= .1 || g.shut) return false; start(f); } turnTo(f, dt); if (!flee(f, dt, soft)) return true; f.speed = W.dash; f.go = 1; f.step = null; return false; }
    if (dt) { const v = ((f.yy == null ? f.y : f.yy) - f.y) / dt; f.vv = f.vv == null ? v : f.vv + (v - f.vv) * Math.min(1, dt * 5); } f.yy = f.y;
    if (f.turned == null) {
      if (g.shut || f.y <= .1 || (f.twin ? g.dark || !EV.twin.due(f) : f.kind === "echo" ? f.tail.done !== "in" || f.tail.y > -.75 : f.kind === "ret" && f.tail ? false : f.tail ? g.dark || f.tail.y > -.45 : g.dark || (f.to && f.path ? f.path.total - (f.pt || 0) > f.lead : f.exit && f.exit.v ? !out(f) : f.y > (walks(f) ? Math.min(spot(f), Math.max(.9, f.vv * lead(f))) : Math.min(7, Math.max(.9, f.vv * lead(f))))))) return false; if (walks(f)) brake(f);          /* echo 는 앞사람 몸이 비켜 얼굴이 보일 때부터 */
      f.turned = 0; f.at = 0; f.base = f.slow ? f.rig : f.who; if (f.slow) EV.turn.sound && EV.turn.sound("stride", f, WIPE[f.rig] ? "breath" : "bone");
    }
    slower(f, dt); if (f.slow) { const was = f.turned; f.turned += dt; paint(f.turned); cues(f, was); } else step(f, dt); return false;
  }
  /** 문이 닫히는 것을 보고 달려드는 동안: 불이 한 번 나갔다 들어오면 이미 변해 있음 */
  function rush(f, dt) {
    if (!f.wear || !f.on) return; if (f.kind === "back") {          // 문이 닫히는 동안에도 등을 보인 채 뛰어오고, 고개가 두 번에 마저 돌아옴
      const v = ((f.py == null ? f.y : f.py) - f.y) / Math.max(dt, .001) + Math.abs((f.px == null ? f.x : f.px) - f.x) * EV.stage.KX / Math.max(dt, .001), m = f.who, R = f.rig; f.py = f.y; f.px = f.x; f.rv = 1; f.tilt = f.neck = f.pitch = f.crouch = 0; f.amp = f.run = 0; f.style = { face: -1 }; f.base = R + "-b"; f.step = 0;
      if (f.nk == null) f.nk = m === R || /-r2/.test(m) ? 1 : /-r?1/.test(m) ? .2 : f.y < 3 ? 0 : null; if (f.nk != null) f.nk += dt; const h = f.nk == null ? 0 : f.nk > .42 ? 2 : f.nk > .06 ? 1 : 0; if (f.hd != null && h > f.hd) EV.turn.sound && EV.turn.sound("neck", f); f.hd = h;
      f.gone = (f.gone || 0) + Math.max(0, v) * dt; f.idle = v > .3 ? 0 : (f.idle || 0) + dt; const w = f.gone / .62, i = Math.floor(w), odd = i % 2; f.lift = f.idle ? 0 : .055 * Math.sin(Math.PI * (w - i)); f.turn = 1;
      if (f.idle > .12 && f.y < 1) f.who = R + ["-b", "-1", ""][h]; else { f.who = R + (h ? "-r" + h + (odd ? "b" : "a") : "-run"); if (!h) f.turn = odd ? -1 : 1; } return; }
    if (f.turned == null) { const h = f.base; start(f); f.base = h || f.base; } if (f.at === 9) return; if (f.slow) { if (!f.freed) drop(f); f.turned = Math.max(f.turned, .3) + dt * 7; paint(f.turned); if (f.turned >= melt.end) f.at = 9; return; } if (f.at < 4) { if (f.q == null) { f.q = 0; if (f.at !== 1 && f.at !== 3) dark(1); } f.q += dt; if (f.q < T.dark / 2) return; } if (f.to) { EV.tale.swap(f); f.rv = 1; } else if (HASTE[f.rig]) { f.who = f.rig + "-z"; f.rv = 1; } else vanish(f) || wear(f, 2); f.glow = 1; f.at = 9;
  }
  return { ready, soak, run, rush, spot, brake, slower, walks, T, M, show: (t) => melt && paint(t) };          // show: 스르르 변하는 그림을 t 초의 모습으로(js/horde.js 의 맨 앞사람)
})();
