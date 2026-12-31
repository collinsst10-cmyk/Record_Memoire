/**
 * 심야 승강기 — 문 앞 변신(캐릭터팀 5, 콜린스 「숨겨서 올 때는 티가 안 나더라도 도착할 때쯤 괴물로 변신」 · 「만화 같은 느낌 줄이고 사실성 살려보자」 2026-12-31)
 * 변신은 답이 아니라 늦게 누른 벌: 변하기 전에 괴물마다 단서가 하나 있고(data.js EASY.wear), 변하기 시작하면 눌러도 손이 문을 잡음
 * 변하는 것은 보여 주지 않음: 문 앞에 뚝 섬 → 불이 나감 → 희미한 빛에 다른 것이 같은 자세로 서 있음 → 다시 나감 → 코앞. 그림을 늘리거나 돌리지 말 것(종이 인형 같아 보임)
 * 뒤로 걷는 할머니(back)만 다름(콜린스 「뒤로 걷는게 들키면 뛰어와야지」): 등이 드러나고 잠시 뒤, 또는 CLOSE 를 누르는 순간 뚝 멈췄다가 등을 보인 채 전력으로 뛰어옴 → 불이 나간 사이 얼굴이 이쪽을 보고 코앞에
 * 그림은 파일만 바꾸면 됨: img/who/이름-z(변한 모습) · 이름-b-z(등을 보인 것) · 이름-zz(코앞, 없으면 -z). stage.js 의 need 에 한 줄. 너비가 다르면 rig.js 에 「이름-z」 한 줄
 */
window.EV = window.EV || {};
EV.turn = (function () {
  /* 초. still 사람인 채 멈춰 섬 · dark 어둠 · stand 희미하게 서 있음(last 방금 태운 사람은 더 길게) · near 코앞에 서 있음 · y 코앞의 자리(m) */
  const T = { still: .5, dark: .3, stand: .7, last: 1.1, near: .4, y: .42, seen: .4, gone: 1.6 }, DIM = .42;
  /** 밤 운동 주민: 불이 다시 들어온 뒤 한 걸음에 얼굴부터 문 앞으로. from · to 문에서 거리(m) · t 걸리는 초 · hold 얼굴을 들이민 채 멎는 초 · pitch 몸을 앞으로 숙임(머리가 발보다 가까워짐) */
  const LUNGE = { from: 1.45, to: .28, t: .24, hold: .42, pitch: 1.25 };
  let now = "";
  /** 빈 얼굴 [위에서 가운데까지, 옆 반지름, 위아래 반지름(키에 대한 비율)]: 그림의 옅은 붓 자국이 주름으로 불거지지 않게 매끈한 달걀 모양의 그늘만 */
  const EGG = { "jogger-z": [.1, .056, .078] };
  function egg(m, w, c, [z, rx, ry]) { const H = m.height, W = m.width, o = m.data; for (let y = 0; y < H * .2; y++) for (let x = 0; x < w / 2; x++) { const a = (x - c * w / 2) / H / rx, b = (y / H - z) / ry, e = Math.hypot(a, b); if (e > 1.15) continue; const k = Math.min(1, (1.15 - e) / .25), i = (y * W + x) * 4; o[i] += (127.5 + 85 * a - o[i]) * k; o[i + 1] += (127.5 - 60 * b - o[i + 1]) * k; } }
  /** 이 층에서 변할 사람의 두 모습을 미리 올림(turn1 멀리 · turn2 코앞) */
  function ready(rig, back) {
    const S = EV.stage, I = S.img("w:" + rig), id = rig + (back ? "-b" : ""); if (!I || !EV.RIG[rig]) return false; if (now === id) return true; now = id;
    const z = S.img("w:" + rig + "-z") ? rig + "-z" : null, set = (k, name, base, im) => { EV.RIG[k] = EV.RIG[name] || EV.RIG[base]; EV.body.CUT[k] = EV.body.CUT[name] || EV.body.CUT[base]; S.put("w:" + k, im); const b = EV.body.cut(k, im); S.put("b:" + k, b); if (EV.relief) { const m = EV.relief.map(b, 0); if (EGG[name]) egg(m, b.width / 5, EV.RIG[k].c, EGG[name]); S.put("nb:" + k, m); } };
    const front = z ? S.img("w:" + z) : dead(I, EV.RIG[rig]), b = back && S.img("w:" + rig + "-b-z"), zz = S.img("w:" + rig + "-zz");
    if (b) set("turn1", rig + "-b-z", rig + "-b", b); else set("turn1", rig + "-z", rig, front); set("turn2", zz ? rig + "-zz" : rig + "-z", rig, zz || front); return true;
  }
  /** 변한 그림이 아직 없는 주민: 색이 빠지고 눈과 얼굴 반쪽이 그늘에 잠김 */
  function dead(I, r) {
    const c = document.createElement("canvas"); c.width = I.width; c.height = I.height; const g = c.getContext("2d", { willReadFrequently: true }), cx = r.c * I.width, H = I.height; g.drawImage(I, 0, 0); const im = g.getImageData(0, 0, c.width, H), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const p = i / 4, y = (p / c.width | 0) / H, x = (p % c.width - cx) / H, L = .32 * d[i] + .58 * d[i + 1] + .1 * d[i + 2], eye = Math.exp(-(((y - .097) / .022) ** 2) - ((Math.abs(x) - .021) / .017) ** 2), k = (.62 - .4 * Math.min(1, y * 1.3)) * (1 - .95 * eye) * (y < .17 ? .78 - .32 * Math.tanh(x * 60) : 1); d[i] = L * k * .98; d[i + 1] = L * k; d[i + 2] = L * k * .96; }
    g.putImageData(im, 0, 0); return c;
  }
  /* ---- 스르르(콜린스 2026-12-31 「불꺼지면서 변하는것도 있지만 스르르 변하는것도 있어야지」) ----
     같은 자리에 그린 단계 그림 셋(이름 처음 · 이름-m1 중간 · 이름-m2 끝, characters/변신_프롬프트.md)을 정한 자리부터 번지듯 그 부분만 갈아 끼움. 흐리게 겹치거나 비틀지 않음
     초: skin 나머지가 번지는 때 · head 끝 얼굴로 바뀌는 때 · end 움직이기 시작 · clean 이 안에 누르면 손이 문을 잡지 않음. at 멈추는 자리(m) */
  const M = { at: 2, clean: 1.2, skin: [1, 2.1], head: 2.3, end: 2.9 };
  /** 먼저 변하는 자리 [그림 위에서, 가운데에서 옆으로, 반지름(키에 대한 비율), 시작, 끝]. 눈이 하나씩, 둘째 눈은 작은 소리가 나는 1.45초에. 새 그림이 오면 자리를 다시 잼 */
  const SPOT = { mover: [[.092, -.0235, .021, .1, .25], [.092, .0235, .021, .5, .65]] };
  /** 걸음을 멈추지 않고 걸어오는 채로 변하는 사람: 나머지가 번지는 때, 끝 얼굴로 바뀌는 때. 앞사람이 다 탄 순간부터 잼(연구팀 17: 머리 하나만 1초 안에, 그 뒤 문까지 2초 넘게) */
  const STRIDE = { mover: { skin: [.3, .9], head: .95 } };
  /** 퍼지지 않고 쓸리듯 바뀌는 사람 [중간 그림: 시작, 끝, 방향], [끝 그림: 시작, 끝, 방향]. 방향 -1 아래에서 위로(손이 올라옴) · 1 위에서 아래로(마스크가 내려감) */
  const WIPE = { mask: [[.3, 1.2, -1, .06, .5], [1.35, 2.2, 1, .06, .2]] };                                    // 뒤의 둘은 그림 위에서부터의 자리(키에 대한 비율)
  /** 중간 · 끝 그림에서 손을 얼굴로 올린 쪽(1 화면 오른쪽 · -1 왼쪽). 그 팔은 따로 떼어 흔들지 않고 몸에 붙여 둠 */
  const UP = { mask: 1 };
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
    melt = { rig, A, T, T2, end: V ? V[1][1] : K.head, out: new ImageData(new Uint8ClampedArray(A[0].data), A[0].width, H), t: 0, last: false }; S.put("w:" + k, I[0]); S.put("b:" + k, melt.out);
    if (EV.relief) { melt.R = A.map((a) => EV.relief.map(a, 0)); const r = melt.R[0]; melt.puff = new ImageData(new Uint8ClampedArray(r.data), r.width, r.height); S.put("nb:" + k, melt.puff); } return true;          // 빛과 그늘(js/relief.js)도 단계마다 따로. 처음 그림의 주름이 바뀐 자리에 남지 않게
  }
  /** 빛과 그늘 그림(반 크기)을 t 초의 모습으로 */
  function puff(t) {
    const m = melt; if (!m.R) return; const o = new Uint32Array(m.puff.data.buffer), R = m.R.map((a) => new Uint32Array(a.data.buffer)), w = m.puff.width, W = m.out.width;
    for (let i = 0; i < o.length; i++) { const j = (i / w | 0) * 2 * W + (i % w) * 2; o[i] = R[t >= m.end || m.T2[j] <= t ? 2 : m.T[j] <= t ? 1 : 0][i]; } EV.stage.patch("nb:turnm", m.puff);
  }
  /** t 초의 모습으로. 바뀐 점만 옮겨 적음 */
  function paint(t, reset) {
    const m = melt, o = new Uint32Array(m.out.data.buffer); if (reset) { o.set(new Uint32Array(m.A[0].data.buffer)); m.t = 0; m.last = false; EV.stage.patch("b:turnm", m.out); puff(-1); return; }
    if (m.last) return; if (t >= m.end) { o.set(new Uint32Array(m.A[2].data.buffer)); m.last = true; } else { if (t - m.t < .05) return; const [, B, C] = m.A.map((a) => new Uint32Array(a.data.buffer)), T = m.T, U = m.T2; for (let i = 0; i < o.length; i++) if (U[i] <= t) { if (U[i] > m.t) o[i] = C[i]; } else if (T[i] <= t && T[i] > m.t) o[i] = B[i]; }
    m.t = t; EV.stage.patch("b:turnm", m.out); puff(t);
  }
  function ooze(f, dt) { const was = f.turned; f.turned += dt; f.amp = f.run = 0; paint(f.turned); if (!was) EV.turn.sound && EV.turn.sound("slow", f, WIPE[f.rig] ? "breath" : "bone"); return f.turned >= M.end; }
  /* plain: 얼굴은 보여 주지 않고 등을 보인 그대로(첫 판의 뒤로 걷는 할머니, 기획팀 1) */
  const wear = (f, n) => { if (!f.plain && EV.body.has("turn" + n)) f.who = "turn" + n; f.style = { face: f.plain ? -1 : 1, arms: 0, sway: 0, head: 0 }; f.neck = f.tilt = f.yaw = f.lean = f.pitch = 0; f.rv = 1; };
  /** 강아지 주인인 척하던 것: 불이 들어오면 사람은 없고 목줄을 끄는 손만 있음 */
  const vanish = (f) => f.pet === "hand" && (f.none = true);
  const dark = (cab) => EV.turn.dark && EV.turn.dark(T.dark, cab);
  function start(f) { f.turned = 0; f.at = 0; f.base = f.slow ? f.rig : f.who; f.h0 = f.h; f.cut = null; f.path = f.exit = f.door = null; if (f.kind !== "back") { f.crouch = 0; if (f.slow) f.amp = f.run = 0; } f.armF = 0; f.far = 1; }
  /** 때마다 한 번씩: 1 첫 어둠 · 2 어둠 속에서 바뀜 · 3 둘째 어둠 · 4 코앞으로 */
  function step(f, dt, soft) {
    f.turned += dt; const half = T.dark / 2, W = f.kind === "dup" ? T.last : T.stand, t = [T.still, T.still + half, T.still + T.dark + W, T.still + T.dark + W + half];
    while (f.at < 4 && f.turned >= t[f.at]) { f.at++; if (f.at === 1) dark(DIM); else if (f.at === 2) vanish(f) || wear(f, 1); else if (f.at === 3) dark(1); else { f.t4 = f.turned; vanish(f) || wear(f, 2); f.y = f.kind === "dup" ? LUNGE.from : soft ? .9 : T.y; f.x *= .3; f.tx = f.x; EV.turn.sound && EV.turn.sound("near", f); } }
    const e = f.at ? 0 : Math.exp(-dt * 26); f.amp = (f.amp || 0) * e; f.run = (f.run || 0) * e; f.glow = f.at === 4 ? .95 : f.at > 1 ? .8 : 1.05;
    if (f.at === 4 && f.kind === "dup") { const L = LUNGE, u = Math.max(0, Math.min(1, (f.turned - t[3] - half) / (soft ? L.t * 2 : L.t))), e = 1 - (1 - u) ** 2; if (f.ph0 == null) f.ph0 = Math.floor((f.ph || 0) * 2) / 2 + .02; f.y = L.from + ((soft ? .9 : L.to) - L.from) * e; f.ph = f.ph0 + .48 * e; f.amp = u < 1 ? 1 : .45; f.pitch = (soft ? .3 : L.pitch) * e; f.crouch = .07 * e; if (u > .8 && !f.trod) { f.trod = true; EV.turn.foot && EV.turn.foot(f); } }
    return f.at === 4 && f.turned >= t[3] + half + (f.kind === "dup" ? LUNGE.t + LUNGE.hold : T.near);
  }
  /** 뒤로 걷다 들킴: 멈춤 → 등을 보인 채 뜀 → 어둠 → 코앞의 얼굴. 다 끝나면 true */
  function flee(f, dt, soft) {
    f.turned += dt; const W = EV.EASY.wear;
    f.rv = Math.min(1, Math.max(f.rv || 0, f.turned * 3)); if (!f.at) {                                    // 뛰는 몸짓은 캐릭터팀 3 의 EV.gait.charge
      if (!f.dash) f.dash = EV.gait.charge(f, { freeze: T.seen, time: (f.y - T.gone + .5) / W.run, to: T.gone - .5, look: null });
      const p = f.dash(f.turned); for (const k of ["y", "ph", "amp", "run", "crouch", "pitch", "yaw", "lean", "tilt", "neck", "style"]) f[k] = p[k]; const n = Math.floor(f.ph * 2); if (p.state === "rush" && n !== f.n) { f.n = n; EV.turn.foot && EV.turn.foot(f); }
      if (f.y > T.gone && !p.done) return false; f.at = 1; f.q = 0; dark(1); return false;
    }
    f.q += dt; if (f.at === 1) { const p = f.dash(f.turned); f.y = p.y; f.ph = p.ph; if (f.q >= T.dark / 2) { f.at = 4; wear(f, 2); f.y = soft ? .9 : T.y; f.x *= .3; f.tx = f.x; f.amp = f.run = 0; f.glow = .95; EV.turn.sound && EV.turn.sound("near", f); } return false; }
    f.amp = f.run = 0; return f.q >= T.dark + T.near * .7;
  }
  /** CLOSE 를 눌러 들킨 순간의 정적. 멈춰 있으면 true(game.js 가 달려들기를 미룸) */
  function caughtOut(f, dt) { if (f.kind !== "back" || f.turned != null || f.y < 1.2) return false; f.fz = (f.fz || 0) + dt; f.amp = f.run = 0; return f.fz < .3; }
  /** game.js step() 의 맨 앞에서. 변하는 동안이면 true(다른 움직임을 멈춤). 다 변하면 문턱을 넘게 하고 넘김 */
  function run(f, dt, g, soft, turnTo) {
    const W = EV.EASY.wear;
    if (f.slow && f.kind === "echo") { if (f.rush || !f.on || f.done || !f.free) return false; if (f.turned == null) { if (f.tail.done !== "in" || f.tail.y > -.75) return false;          /* 앞사람 몸이 비켜 얼굴이 보일 때부터 */  f.turned = 0; f.base = f.rig; } f.turned += dt; paint(f.turned); return false; }          // 걸음은 그대로
    if (f.rush || f.hold || !f.on || f.done || (f.tail && !f.free) || (f.turned == null && (g.dark || f.y > (f.kind === "back" ? W.seen : f.slow ? M.at : W.at) || f.y <= .1 || g.shut))) return false; if (f.turned == null) start(f);
    turnTo(f, dt); if (!(f.kind === "back" ? flee : f.slow ? ooze : step)(f, dt, soft)) return true; f.speed = W.dash; f.go = 1; f.step = null; return false;
  }
  /** 문이 닫히는 것을 보고 달려드는 동안: 불이 한 번 나갔다 들어오면 이미 변해 있음 */
  function rush(f, dt) {
    if (!f.wear || !f.on) return; if (f.kind === "back" && !f.at && f.y > 1.6) { const d = f.ph - (f.pp == null ? f.ph : f.pp); f.ph -= 2 * d; f.pp = f.ph; f.pitch = .3 * (f.run || 0); f.style = { face: -1, dir: -1, sway: 1.5, arms: .28, head: .4 }; return; } if (f.turned == null) { const h = f.base; start(f); f.base = h || f.base; } if (f.at === 9) return; if (f.slow) { f.turned = Math.max(f.turned, .3) + dt * 7; paint(f.turned); if (f.turned >= melt.end) f.at = 9; return; } if (f.at < 4) { if (f.q == null) { f.q = 0; if (f.at !== 1 && f.at !== 3) dark(1); } f.q += dt; if (f.q < T.dark / 2) return; } vanish(f) || wear(f, 2); f.glow = 1; f.at = 9;
  }
  return { ready, soak, run, rush, caughtOut, T, M };
})();
