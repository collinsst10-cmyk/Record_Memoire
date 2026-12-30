/**
 * 심야 승강기 — 문 앞 변신(캐릭터팀 5, 콜린스 「숨겨서 올 때는 티가 안 나더라도 도착할 때쯤 괴물로 변신」 2026-12-31. 규칙은 plan/보통_첫판.md 끝)
 * 변신은 답이 아니라 늦게 누른 벌: 변하기 전에 괴물마다 단서가 하나 있고(data.js EASY.wear), 변하기 시작하면 눌러도 손이 문을 잡음
 * 얼굴은 셋: 변한 얼굴(그림 「이름-z」, 캐릭터팀 4. 없으면 지금 그림을 코드로 고침) → 입이 벌어짐 → 턱이 가슴까지. 그 층 앞에서 구워 turn1~3 으로 올리고, 자세는 POSE 를 뚝뚝 끊어 바꿈
 * 새 -z 그림은 img/who 에 넣고 stage.js 의 need 에 한 줄. 피는 없음(다가오는 동안 피를 쓰지 않는 규칙)
 */
window.EV = window.EV || {};
EV.turn = (function () {
  /* 키 640 그림에서 눈 · 입 · 턱 끝의 높이 */
  const FACE = { guard: [61, 90, 106], granny: [62, 90, 106], park: [59, 88, 104], hood: [61, 90, 107], jogger: [64, 94, 104], cello: [73, 103, 118], nurse: [53, 83, 99], mover: [59, 87, 105] };
  /* 초마다의 자세. 앞 자세에서 40ms 안에 튀고 다음까지 멈춰 있음. go 그 순간 앞으로 다가온 m · long 길어진 팔(왼쪽 · 오른쪽, 키에 대한 비율) */
  const POSE = [
    [0, { tilt: 0 }],
    [.17, { tilt: -.5, face: 1 }],
    [.31, { tilt: .8, face: 1, long: [.1, 0], go: .1 }],
    [.44, { tilt: .35, face: 2, long: [.17, .1], grow: 1.06, neck: .05, go: .15 }],
    [.58, { tilt: -.28, face: 3, long: [.24, .22], grow: 1.13, neck: .07, armF: .25, go: .2 }],
    [.72, { tilt: .1, face: 3, long: [.27, .27], grow: 1.2, neck: .1, armF: .75, crouch: .04, go: .2 }],
  ], END = .98;
  let now = "";
  /** 이 층에서 변할 사람의 얼굴 셋을 미리 구움(한 번에 한 사람 것만 올려 둠) */
  function ready(rig, back) {
    const F = FACE[rig], I = EV.stage.img("w:" + rig), id = rig + (back ? "-b" : ""); if (!F || !I) return false; if (now === id) return true; now = id;
    const z = EV.stage.img("w:" + rig + "-z"), J = back ? owl(z || pale(I, EV.RIG[rig], F), EV.RIG[rig], EV.stage.img("w:" + rig + "-b-z") || EV.stage.img("w:" + rig + "-b"), EV.RIG[rig + "-b"]) : z || pale(I, EV.RIG[rig], F), body = back ? rig + "-b" : rig;
    for (const n of [1, 2, 3]) { const k = "turn" + n; EV.RIG[k] = EV.RIG[body]; EV.body.CUT[k] = EV.body.CUT[body]; const c = gape(J, EV.RIG[body], z ? 90 : F[1], [0, 15, 42][n - 1]); EV.stage.put("w:" + k, c); EV.stage.put("b:" + k, EV.body.cut(k, c)); } return true;
  }
  /** 그림 없이 만드는 첫 얼굴: 살빛이 죽고 눈이 꺼지고 입이 찢어짐 */
  function pale(I, r, [ey, my, ch]) {
    const c = document.createElement("canvas"); c.width = I.width; c.height = 640; const g = c.getContext("2d", { willReadFrequently: true }), cx = Math.round(r.c * I.width), P = 3; g.drawImage(I, 0, 0);
    const im = g.getImageData(0, 0, c.width, 640), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const p = i / 4, y = p / c.width | 0, x = p % c.width; if (!d[i + 3]) continue; const R = d[i], G = d[i + 1], B = d[i + 2], skin = (y < ch + 22 || (y > 332 && y < 410 && Math.abs(x - cx) > 56)) && R > 60 && R > G * 1.1 && R > B * 1.22, L = .32 * R + .58 * G + .1 * B, k = skin ? L * (y < ch ? .95 - Math.abs(x - cx) / 90 : .8) : L * .62, m = skin ? 1 : .55;
      d[i] = (k * m + R * .62 * (1 - m)); d[i + 1] = k * 1.02 * m + G * .62 * (1 - m); d[i + 2] = k * .97 * m + B * .62 * (1 - m);
    } g.putImageData(im, 0, 0);
    const px = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.max(P, Math.round(w / P) * P), Math.max(P, Math.round(h / P) * P)); };
    for (const s of [-1, 1]) { for (let j = -8; j <= 8; j += P) { const q = 9 * Math.sqrt(1 - (j / 9) ** 2); px(cx + s * 13.5 - q, ey + 1 + j, q * 2, P, "#040404"); } for (let j = 0; j < 3; j++) px(cx + s * (8 + j * 5), ey + 8, P, 9 + (j * 7 % 5) * 3, "#1b1b1a"); px(cx + s * 13 - 1, ey, P, P, "#f1efe0"); }
    px(cx - 15, my - 5, 30, 12, "#040404"); for (let i = -2; i <= 2; i++) { px(cx + i * 6 - 1, my - 5, P, 3, "#8d8468"); px(cx + i * 6 - 1, my + 4, P, 3, "#8d8468"); } return c;
  }
  /** 뒤로 걷는 괴물: 등을 보인 몸에 이쪽을 보는 얼굴 */
  function owl(H, r, B, rb) { const c = document.createElement("canvas"); c.width = B.width; c.height = 640; const g = c.getContext("2d"), a = Math.round(r.c * H.width), b = Math.round(rb.c * B.width); g.drawImage(B, 0, 0); g.clearRect(b - 48, 0, 96, 84); g.drawImage(H, a - 48, 0, 96, 98, b - 48, 0, 96, 98); g.drawImage(H, a - 26, 98, 52, 12, b - 26, 98, 52, 12); return c; }
  /** 입 가운데(y)를 갈라 턱을 D 만큼 내림. 위아래 이는 그림 그대로, 사이는 그 줄의 볼 살이 늘어나고 속은 까맣게 */
  function gape(I, r, y, D) {
    const c = document.createElement("canvas"); c.width = I.width; c.height = 640; const g = c.getContext("2d"), cx = Math.round(r.c * I.width), W = 31, low = 19; g.imageSmoothingEnabled = false; g.drawImage(I, 0, 0); if (!D) return c;
    /* 볼은 살이 세로로 찢기며 늘어난 줄: 바깥은 어둡고 가운데 줄만 잿빛, 줄마다 굵기와 끊긴 자리가 다름 */
    const hash = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.2) * 43758.5; return v - Math.floor(v); };
    for (let j = 0; j < D; j += 3) {
      const q = (j + 1.5) / D, w = W * (.94 - .3 * Math.sin(Math.PI * Math.min(1, q * 1.05)) - .1 * q);
      for (const s of [-1, 1]) {
        const inn = w * (.5 + .1 * Math.sin(Math.PI * q)) + hash(j, s) * 4 + Math.sin(j * .33 + s * 2) * 2.5;
        for (let x = 0; x < w; x += 3) {
          const u = (x - inn) / (w - inn); let v; if (u < 0) v = null; else { const st = hash(Math.round(x / 3), s * 7), sh = Math.sin(Math.PI * Math.min(1, u * .8 + .12)); v = (34 + 74 * sh) * (.62 + .5 * st) * (.94 - .3 * q) * (.88 + .2 * hash(x, j + s)); if (st < .3 && q > .2 && q < .85) v *= .35; }
          g.fillStyle = v == null ? "#040404" : u < .22 ? `rgb(${40 + v * .25 | 0},${12 + v * .08 | 0},${11 + v * .07 | 0})` : `rgb(${v | 0},${v * 1.01 | 0},${v * .93 | 0})`; g.fillRect(cx + (s > 0 ? Math.round(x) : -Math.round(x) - 3), y + j, 3, 3);
        }
      }
    }
    const w = Math.round(W * .88); g.drawImage(I, cx - W, y, W * 2, low, cx - w, y + D, w * 2, low); return c;
  }
  /** 변하기 시작. f 는 EASY.wear 에 있는 괴물 */
  function start(f) { if (f.turned != null) return; f.turned = 0; f.h0 = f.h; f.pose = -1; f.base = f.who; f.cur = { tilt: f.tilt || 0, neck: 0, armF: f.armF || 0, crouch: 0, a: 0, b: 0, grow: 1, go: 0 }; f.cut = null; }
  /** dt 만큼 진행. 자세만 바꾸고 자리는 go 만큼. 다 변했으면 true. fast: 문이 닫히는 것을 보고 달려드는 동안(더 빨리 변함) */
  function step(f, dt, soft, fast) {
    f.turned += dt * (fast ? 2 : 1); let i = 0; while (i < POSE.length - 1 && f.turned >= POSE[i + 1][0]) i++; const p = POSE[i][1], c = f.cur;
    if (i !== f.pose) { for (let j = f.pose + 1; j <= i; j++) f.lead = (f.lead || 0) + (POSE[j][1].go || 0); f.pose = i; const n = p.face; if (n && EV.body.has("turn" + n)) { f.who = "turn" + (soft ? Math.min(2, n) : n); f.style = Object.assign({}, f.style, { arms: .3, head: 1 }); } if (EV.turn.sound) EV.turn.sound(i, f); }
    const k = 1 - Math.exp(-dt * 55), to = (n, v) => { c[n] += ((v || 0) - c[n]) * k; }; to("tilt", p.tilt); to("neck", p.neck); to("armF", p.armF); to("crouch", p.crouch); to("a", p.long && p.long[0]); to("b", p.long && p.long[1]); to("grow", soft ? 1 : p.grow || 1);
    const live = i > 0 ? Math.sin(f.turned * 47) * .035 : 0;                         // 멈춰 있는 동안에도 잘게 떪
    f.tilt = c.tilt + live; f.neck = c.neck; f.armF = c.armF; f.crouch = c.crouch; { const h = f.h0 * c.grow, q = f.turned > .72 ? Math.max(0, Math.min(1, (.62 - f.y) / .45)) : 0; f.h = h + (Math.min(h, 1.78) - h) * q; }          /* 코앞에서는 고개를 숙여 얼굴이 화면 안에 */
    f.style = Object.assign({}, f.style, { long: [c.a, c.b] }); f.glow = 1.05 + .3 * Math.min(1, f.turned / .6);
    const g = Math.min(f.lead || 0, dt * 6); f.lead -= g; if (!fast && f.turned < END) { f.y = Math.max(.35, f.y - g); f.amp = f.run = 0; }
    return f.turned >= END;
  }
  /** game.js step() 의 맨 앞에서. 변하는 동안이면 true(다른 움직임을 멈춤). 다 변하면 문턱으로 돌진하게 하고 넘김 */
  function run(f, dt, g, soft, turnTo) {
    const W = EV.EASY.wear; if (f.rush || f.hold || !f.on || f.done || (f.tail && !f.free) || g.dark || (f.turned == null && (f.y > W.at || f.y <= .1 || g.shut))) return false; if (f.turned == null) start(f);
    if (f.path || f.exit || f.door) { f.path = f.exit = f.door = null; f.rv = 1; f.far = 1; } turnTo(f, dt); if (!step(f, dt, soft)) return true; f.speed = W.dash; f.go = 1; f.step = null; return false;
  }
  /** 문이 닫히는 것을 보고 달려드는 동안 */
  function rush(f, dt, soft) { if (!f.wear || !f.on) return; start(f); step(f, dt, soft, true); }
  return { ready, start, step, run, rush, FACE, POSE, END };
})();
