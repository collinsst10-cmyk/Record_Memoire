/**
 * 심야 승강기 — 문 앞 변신(캐릭터팀 5, 콜린스 「숨겨서 올 때는 티가 안 나더라도 도착할 때쯤 괴물로 변신」 · 「만화 같은 느낌 줄이고 사실성 살려보자」 2026-12-31)
 * 변신은 답이 아니라 늦게 누른 벌: 변하기 전에 괴물마다 단서가 하나 있고(data.js EASY.wear), 변하기 시작하면 눌러도 손이 문을 잡음
 * 변하는 것은 보여 주지 않음: 문 앞에 뚝 섬 → 불이 나감 → 희미한 빛에 다른 것이 같은 자세로 서 있음 → 다시 나감 → 코앞. 그림을 늘리거나 돌리지 말 것(종이 인형 같아 보임)
 * 등을 보인 주민(back)만 다름(콜린스 「뒷모습이더라도 뛰는 모습은 일반사람하고 같던가」 「고개라도 뒤로 돌아가던가」): 등을 보인 채 뛰어오다가 오는 도중에 고개만 두 번에 뚝뚝 돌아오고, 문 앞에서 멈추지 않고 그대로 들어옴. 그림은 img/who/miss-b · miss-run · miss-r1a~r2b(뛰는 몸 + 돌아온 머리) · miss-1 · miss(유리 앞)
 * 그림은 파일만 바꾸면 됨: img/who/이름-z(변한 모습) · 이름-b-z(등을 보인 것) · 이름-zz(코앞, 없으면 -z). stage.js 의 need 에 한 줄. 너비가 다르면 rig.js 에 「이름-z」 한 줄
 */
window.EV = window.EV || {};
EV.turn = (function () {
  /* 초. still 사람인 채 멈춰 섬 · dark 어둠 · stand 희미하게 서 있음(last 방금 태운 사람은 더 길게) · near 코앞에 서 있음 · y 코앞의 자리(m) */
  const T = { still: .5, dark: .3, stand: .7, last: 1.1, near: .4, y: .42, seen: .4, gone: 1.6 }, DIM = .42;
  let now = "";
  /** 이 층에서 변할 사람의 두 모습을 미리 올림(turn1 멀리 · turn2 코앞) */
  function ready(rig, back) {
    if (back) return !!EV.stage.img("w:" + rig + "-run"); const S = EV.stage, I = S.img("w:" + rig), id = rig + (back ? "-b" : ""); if (!I || !EV.RIG[rig]) return false; if (now === id) return true; now = id;
    const z = S.img("w:" + rig + "-z") ? rig + "-z" : null, set = (k, name, base, im) => { EV.RIG[k] = EV.RIG[name] || EV.RIG[base]; EV.body.CUT[k] = EV.body.CUT[name] || EV.body.CUT[base]; S.put("w:" + k, im); S.put("b:" + k, EV.body.cut(k, im)); };
    const front = z ? S.img("w:" + z) : dead(I, EV.RIG[rig]), b = back && S.img("w:" + rig + "-b-z"), zz = S.img("w:" + rig + "-zz");
    if (b) set("turn1", rig + "-b-z", rig + "-b", b); else set("turn1", rig + "-z", rig, front); set("turn2", zz ? rig + "-zz" : rig + "-z", rig, zz || front); return true;
  }
  /** 변한 그림이 아직 없는 주민: 색이 빠지고 눈과 얼굴 반쪽이 그늘에 잠김 */
  function dead(I, r) {
    const c = document.createElement("canvas"); c.width = I.width; c.height = I.height; const g = c.getContext("2d", { willReadFrequently: true }), cx = r.c * I.width, H = I.height; g.drawImage(I, 0, 0); const im = g.getImageData(0, 0, c.width, H), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const p = i / 4, y = (p / c.width | 0) / H, x = (p % c.width - cx) / H, L = .32 * d[i] + .58 * d[i + 1] + .1 * d[i + 2], eye = Math.exp(-(((y - .097) / .022) ** 2) - ((Math.abs(x) - .021) / .017) ** 2), k = (.62 - .4 * Math.min(1, y * 1.3)) * (1 - .95 * eye) * (y < .17 ? .78 - .32 * Math.tanh(x * 60) : 1); d[i] = L * k * .98; d[i + 1] = L * k; d[i + 2] = L * k * .96; }
    g.putImageData(im, 0, 0); return c;
  }
  /* plain: 얼굴은 보여 주지 않고 등을 보인 그대로(첫 판의 뒤로 걷는 할머니, 기획팀 1) */
  const wear = (f, n) => { if (!f.plain && EV.body.has("turn" + n)) f.who = "turn" + n; f.style = { face: f.plain ? -1 : 1, arms: 0, sway: 0, head: 0 }; f.neck = f.tilt = f.yaw = f.lean = f.pitch = 0; f.rv = 1; };
  const dark = (cab) => EV.turn.dark && EV.turn.dark(T.dark, cab);
  function start(f) { f.turned = 0; f.at = 0; f.base = f.who; f.h0 = f.h; f.cut = null; f.path = f.exit = f.door = null; if (f.kind !== "back") f.amp = f.run = f.crouch = 0; f.armF = 0; f.far = 1; }
  /** 때마다 한 번씩: 1 첫 어둠 · 2 어둠 속에서 바뀜 · 3 둘째 어둠 · 4 코앞으로 */
  function step(f, dt, soft) {
    f.turned += dt; const half = T.dark / 2, W = f.kind === "dup" ? T.last : T.stand, t = [T.still, T.still + half, T.still + T.dark + W, T.still + T.dark + W + half];
    while (f.at < 4 && f.turned >= t[f.at]) { f.at++; if (f.at === 1) dark(DIM); else if (f.at === 2) wear(f, 1); else if (f.at === 3) dark(1); else { wear(f, 2); f.y = soft ? .9 : T.y; f.x *= .3; f.tx = f.x; EV.turn.sound && EV.turn.sound("near", f); } }
    f.amp = f.run = 0; f.glow = f.at === 4 ? .95 : f.at > 1 ? .8 : 1.05; return f.at === 4 && f.turned >= t[3] + half + T.near;
  }
  /** 등을 보인 주민: 어둠 속에서 뛰어오다가 문 가까이에서 드러나며, 오는 도중에 고개만 두 번에 뚝뚝 돌아오고 멈추지 않고 들어옴. 몸짓은 캐릭터팀 3 의 EV.gait.owl. 불은 나가지 않음. 다 끝나면 true */
  function flee(f, dt, soft) {
    f.turned += dt; if (!f.dash) { f.dim = f.rv == null ? .3 : f.rv; f.dash = EV.gait.owl(f, soft ? { who: f.rig, v: 1.2, v2: 1.4 } : { who: f.rig }); }
    const p = f.dash(f.turned), was = f.look; for (const k of ["who", "y", "ph", "amp", "run", "crouch", "pitch", "yaw", "lean", "tilt", "neck", "style", "turn", "lift", "step"]) f[k] = p[k]; f.look = p.state; const q = Math.max(0, Math.min(1, (4.4 - f.y) / .55)); f.rv = f.dim + (1 - f.dim) * q; const n = Math.floor(f.ph * 2); if (n !== f.n) { f.n = n; EV.turn.foot && EV.turn.foot(f); }
    if (p.state !== was && (p.state === "turn" || p.state === "face")) EV.turn.sound && EV.turn.sound("neck", f); f.x += (f.tx * .3 - f.x) * Math.min(1, dt * 2); return f.turned >= f.dash.total;
  }
  /** game.js step() 의 맨 앞에서. 변하는 동안이면 true(다른 움직임을 멈춤). 다 변하면 문턱을 넘게 하고 넘김 */
  function run(f, dt, g, soft, turnTo) {
    const W = EV.EASY.wear; if (f.rush || f.hold || !f.on || f.done || (f.tail && !f.free) || (f.turned == null && (g.dark || f.y > (f.kind === "back" ? W.seen : W.at) || f.y <= .1 || g.shut))) return false; if (f.turned == null) start(f);
    turnTo(f, dt); if (!(f.kind === "back" ? flee : step)(f, dt, soft)) return true; f.speed = W.dash; f.go = 1; f.step = null; return false;
  }
  /** 문이 닫히는 것을 보고 달려드는 동안: 불이 한 번 나갔다 들어오면 이미 변해 있음 */
  function rush(f, dt) {
    if (!f.wear || !f.on) return; if (f.kind === "back") {          // 문이 닫히는 동안에도 등을 보인 채 뛰어오고, 고개가 두 번에 마저 돌아옴
      const v = ((f.py == null ? f.y : f.py) - f.y) / Math.max(dt, .001), m = f.who, R = f.rig; f.py = f.y; f.rv = 1; f.tilt = f.neck = f.pitch = f.crouch = 0; f.amp = f.run = 0; f.style = { face: -1 }; f.base = R + "-b"; f.step = 0;
      if (f.nk == null) f.nk = m === R || /-r2/.test(m) ? 1 : /-r?1/.test(m) ? .2 : f.y < 3 ? 0 : null; if (f.nk != null) f.nk += dt; const h = f.nk == null ? 0 : f.nk > .42 ? 2 : f.nk > .06 ? 1 : 0; if (f.hd != null && h > f.hd) EV.turn.sound && EV.turn.sound("neck", f); f.hd = h;
      f.gone = (f.gone || 0) + Math.max(0, v) * dt; f.idle = v > .3 ? 0 : (f.idle || 0) + dt; const w = f.gone / .62, i = Math.floor(w), odd = i % 2; f.lift = f.idle ? 0 : .055 * Math.sin(Math.PI * (w - i)); f.turn = 1;
      if (f.idle > .12 && f.y < 1) f.who = R + ["-b", "-1", ""][h]; else { f.who = R + (h ? "-r" + h + (odd ? "b" : "a") : "-run"); if (!h) f.turn = odd ? -1 : 1; } return; }
    if (f.turned == null) { const h = f.base; start(f); f.base = h || f.base; } if (f.at === 9) return; if (f.at < 4) { if (f.q == null) { f.q = 0; if (f.at !== 1 && f.at !== 3) dark(1); } f.q += dt; if (f.q < T.dark / 2) return; } wear(f, 2); f.glow = 1; f.at = 9;
  }
  return { ready, run, rush, T };
})();
