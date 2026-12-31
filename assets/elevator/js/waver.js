/**
 * 심야 승강기 — 가끔 거짓인 단서(기획팀 14, 헬 전용. 콜린스 2026-12-31 「1, 2번은 나이트메어, 3, 4번은 헬」)
 * 노말에서 믿던 단서가 보이는데 진짜 주민일 때가 있음. 가리는 길은 셋 모두 하나: **문 앞에 닿기 전에 이상한 것이 풀리면 주민, 그대로이거나 더 심해지면 귀신**
 *   tail   앞사람 뒤에 붙어 발까지 맞춰 옴(M:echo 와 같은 자리 · 걸음). 앞사람이 타기 직전에 발이 어긋나 제 걸음이 됨
 *   kink   걸어오다 고개가 툭 꺾임(M:grin 과 같은 때 · 소리). 웃지 않고, 고개를 도로 세움
 *   shadow 바닥에 드리운 그림자의 팔이 너무 길고 목이 꺾여 있음. 주민은 제 그림자로 돌아오고, 귀신은 더 길어짐
 * 층은 js/hell.js 가 고름(list[i].lie = true, 층에는 "H:이름" 하나 · "M:이름" 하나 · "H:이름" 둘). 여기서는 그 층을 어떻게 속일지만 정함. 글로 설명하지 말 것
 * 풀리는 때(left)는 귀신으로 보고 닫아도 늦지 않게 정함: 문턱까지 이만큼 남았을 때. 더 늦추지 말 것
 */
window.EV = window.EV || {};
EV.waver = (function () {
  /* left 이상한 것이 풀리기 시작하는 때(문턱까지 남은 초) · ease 풀리는 데 걸리는 초 · kink 고개가 꺾이는 때(남은 초)와 정도 · off 앞사람이 문에서 이만큼(m) 남았을 때 발이 어긋남 · gap 앞사람과의 거리(m, game.js TAIL.echo 와 같게) · long 그림자 길이(m) · wide 그림자 너비(m) */
  const T = { left: 1.6, ease: .45, kink: [2.6, .95], off: 1.3, gap: 2.3, long: 3.1, wide: 1.5 }, SILL = .06, N = 12;
  const NOT = /^(hat|carry|walker|nun|parcel|case|granny|grandpa)$/, FOE = /^(noface|grin|mask|nunas|dup|arm|bend)$/, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /** 이 층의 글자에 속이는 방식을 붙인 사본. 맞지 않는 층이면 그대로 */
  function cast(acts) {
    const A = acts.map((x) => x.split(":")), ok = (a) => a[0] === "H" && !a[2] && !NOT.test(a[1]); let to = null;
    if (A.length === 2 && A.every(ok)) to = [acts[0], acts[1] + ":tail"];
    else if (A.length === 1 && ok(A[0])) to = [acts[0] + ":" + ["kink", "shadow"][EV.vary.pick("waver", [1, 1])]];
    else if (A.length === 1 && A[0][0] === "M" && !A[0][2] && FOE.test(A[0][1])) to = [acts[0] + ":shadow"];
    return to ? Object.assign(to, Object.fromEntries(Object.entries(acts).filter(([k]) => isNaN(k)))) : acts;
  }
  /** 막 걸어오기 시작한 사람에게 붙임. 이 파일의 방식이 아니면 false */
  function start(f, how) { if (how !== "kink" && how !== "shadow") return false; f.lie = { how, w: how === "shadow" ? 1 : 0, v: 0 }; return true; }
  const eta = (f) => (f.y - SILL) / Math.max(.3, f.speed * EV.vary.gait(f));
  /** game.js step() 의 앞에서, 걸어오는 동안 매 장면 */
  function tick(f, dt, g) {
    const l = f.lie; if (!l || !f.on || f.hold || f.rush || g.shut) return; const s = eta(f), free = s < T.left;
    if (l.how === "shadow") { l.w = Math.max(0, Math.min(1.6, l.w + (free ? (f.human ? -1 : .6) * dt / T.ease : 0))); return; }
    if (l.t == null) { if (s > T.kink[0]) return; l.t = 0; EV.sound && EV.sound.neck && EV.sound.neck(f.y, f.x); }
    l.t += dt; if (free) { f.tilt *= Math.exp(-dt * 7); return; }
    for (let i = 0; i < 6; i++) { l.v += ((T.kink[1] - (f.tilt || 0)) * 420 - l.v * 17) * dt / 6; f.tilt = (f.tilt || 0) + l.v * dt / 6; }
  }
  /** 앞사람 뒤에서 발을 맞춰 걷는 진짜 주민(game.js follow). 발소리도 하나로 겹쳐 들림 */
  function follow(f) {
    const b = f.tail; if (!b.on && b.done !== "in") return;
    if (b.done === "in" || b.y < T.off) { f.free = true; f.far = f.go = 1; f.speed = b.speed; f.ph = (f.ph || 0) + .31; f.pull = 1.5; f.tx = .06; f.n = null; return; }
    f.y = b.y + T.gap; f.ph = b.ph; f.amp = b.amp; f.run = b.run; f.fast = b.fast; f.rv = b.rv;
  }
  /* ---- 그림자(stage.js 의 figure 가 부름) ---- */
  /** w 이상한 정도(0 제 그림자 ~ 1 팔이 바닥에 끌림 ~ 1.6). 머리가 위, 발이 아래 */
  function shade(w) {
    const c = document.createElement("canvas"); c.width = 128; c.height = 256; const q = c.getContext("2d"), L = (n, ...p) => { q.lineWidth = n; q.beginPath(); q.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.stroke(); };
    q.lineCap = q.lineJoin = "round"; q.filter = "blur(2.4px)"; const u = Math.min(1, w), m = (a, b) => a + (b - a) * w, hx = 64 + 15 * u, hy = 25 + 8 * u;
    L(13, 57, 146, 55, 200, 54, 254); L(13, 71, 146, 73, 200, 74, 254); q.beginPath(); q.moveTo(45, 60); q.quadraticCurveTo(64, 48, 83, 60); q.lineTo(78, 150); q.lineTo(50, 150); q.fill();
    L(12, 64, 58, 64 + 3 * u, 46, hx - 4 * u, hy + 6); q.save(); q.translate(hx, hy); q.rotate(1.05 * u); q.beginPath(); q.ellipse(0, 0, 11, 15, 0, 0, 7); q.fill(); q.restore();
    for (const s of [-1, 1]) { const X = (d) => 64 + s * d, ex = m(23, 33), ey = m(104, 128), wx = m(23, 42), wy = m(140, 205); L(9, X(18), 63, X(ex), ey, X(wx), wy); for (let i = -1; i < 2; i++) L(m(4, 3), X(wx), wy, X(wx + i * m(1.5, 6)), wy + m(9, 30)); }
    return c;
  }
  const key = (f) => Math.round(f.lie.w * N / 1.6), made = {}, image = (k) => made[k] || (made[k] = shade(k * 1.6 / N));
  return { cast, start, tick, follow, key, image, T };
})();
