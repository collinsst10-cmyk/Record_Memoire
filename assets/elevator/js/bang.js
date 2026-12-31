/**
 * 심야 승강기 — 막은 괴물이 직접 창을 침(화면팀 5, 콜린스 2026-12-31 「큰 귀신을 막았는데 사라지고는 창문을 때리더라. 그 괴물이 때리게 연출해야지」)
 * 서 있는 모습(A)과 유리에 부딪힌 모습(B)을 한 장면 만에 바꿈. B 는 이미 있는 그림의 얼굴 · 윗몸과 큰 손. 그림을 서서히 키우거나 마디로 자르지 않음
 *   start(f, x, t0)   x 창 가운데(m), t0 첫 번째로 치는 시각. 0 · .8 · 1.5 이마로 침(마지막은 그대로 붙어 이쪽을 봄). once 면 한 번만
 *   hit(f, n)         n 번째로 닿는 순간 game.js 가 부름. 금 · 피를 그려진 손 · 이마의 자리에 남김
 *   layers(f, t, up)  stage.js 가 그릴 것. up 그 층이 올라간 높이(m): 몸은 층과 함께 올라가고, 손은 유리를 긁으며 끌려 올라감
 * 새 괴물은 LOOK 에 한 줄: 그림 · 얼굴 가운데 [x, y] · 얼굴 폭(그림의 점) · big 창에 대한 얼굴 폭 · z 얼굴 높이(m)
 */
window.EV = window.EV || {};
EV.bang = (function () {
  const LOOK = { hat: { n: "who/hat-x", c: [.5, 104], w: 74 },
    noface: { fist: "park-x-z", n: "pounce/park-x-z", c: [186, 100], w: 146 }, grin: { fist: "grin-z", n: "pounce/grin-z", c: [100, 60], w: 74 }, smile: { fist: "guard-x-z", n: "pounce/guard-x-z", c: [102, 58], w: 76 }, slide: { fist: "guard-x-z", n: "pounce/guard-x-z", c: [102, 58], w: 76 }, back: { n: "who/miss", c: [150, 58], w: 52, big: .7 },
    big: { n: "pounce/cello-x-z", c: [160, 50], w: 74, big: .98, z: 1.78 }, rope: { n: "who/rope", c: [205, 62], w: 112, big: 1.12, z: 1.72, head: .5, lit: .85 }, sliver: { n: "who/sliver-face", c: [146, 175], w: 178, big: .95, z: 1.5 }, crawl: { fist: "crawl-reach", n: "who/crawl-reach", c: [180, 95], w: 118, big: .85 },
    white: { n: "pounce/white-z", c: [190, 108], w: 106, big: .78 },
    ceil: { n: "pounce/ceil-z", c: [384, 500], w: 130, big: .8, z: 1.4, head: -.7 }, hand: { n: "pounce/hand-up-z", c: [210, 240], w: 330, big: 1.05, z: 1.35, only: true },
    carry: { n: "who/carry-z", c: [84, 60], w: 74, lit: .8 }, mask: { n: "who/mask-m2", c: [114, 66], w: 74, lit: .7 }, echo: { n: "who/mover-m1", c: [128, 62], w: 74 }, blank: { n: "who/jogger-z", c: [102, 66], w: 74 },          // 다 변한 얼굴(캐릭터팀 5 · 11). blank 는 밤 운동 주민의 빈 얼굴
    hang: { n: "hang", sheet: true, c: [106, 240], w: 180, big: .95, z: 1.6, head: -.6 }, bend: { n: "bend", sheet: true, c: [124, 270], w: 210, big: .95, z: 1.6, head: -.6 },
  };
  /** 치지 않고 창 앞에 서서 보기만 하는 괴물: 등을 보이는 것, 주민인 척하는 것(빨간 마스크, 이사 온 청년), 큰 손바닥(hand), 머리가 거꾸로인 것(bend · hang, 이마로 치면 머리만 떠 보임). 새 괴물은 종류 이름만 더함 */
  const WATCH = ["gasp", "drag", "back", "mask", "blink", "echo", "hand", "bend", "hang", "dulla", "bolong", "chang", "ret", "twin", "dkhush", "dktilt", "dkpalm"];
  /** 주먹(콜린스 2026-12-31 「주먹이 아니고 손바닥이면 어색하지」): 몸 · 팔 · 주먹이 이어진 한 장의 그림 셋(scripts/elevator/fist.py). up 주먹을 뒤로 뺌 · hit 주먹이 유리에 · head 주먹을 댄 채 이마로.
      주먹은 얼굴과 다른 쪽 창을 침. LOOK 에 fist 가 없는 괴물은 손 없이 이마로만 세 번 침. x z 주먹 가운데(얼굴 폭의 배수) */
  const ARM = { "park-x-z": { x: -1.98 }, "grin-z": { x: -1.98 }, "guard-x-z": { x: -1.98 }, "crawl-reach": { x: -1.68 } }, ART = { u: 150, w: 780, h: 1330, cx: 500, cy: 215, z: .12, fw: 1.02, fh: 1.26, rot: .5 };
  const FIST = false, PLANT = .4, BACK = .84;
  const BLOW = [0, .8, 1.5], HOLD = .27, HAND = .235;
  const S = () => EV.stage, W = () => EV.fx.win(), im = {}, made = {}, ss = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const load = (n) => im[n] || (im[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(im[n] = i); i.onerror = () => ok(null); i.src = `img/${n}.webp?v=2`; }));
  const look = (f) => f.bangAs || (f.kind === "dup" && f.rig === "jogger" ? LOOK.blank : LOOK[f.kind]) || { n: "who/" + (f.base || f.who), c: [((EV.RIG[f.rig || f.who] || {}).c || .5), 58], w: 74, eyes: true };
  const POSE = ["up", "hit", "head"], fist = (f) => { const n = look(f).fist; return n && POSE.every((p) => im["bang/" + n + "-" + p] && im["bang/" + n + "-" + p].width) && im["bang/fist"] && im["bang/fist"].width ? n : null; };
  const fists = (f) => { const n = look(f).fist; return n ? Promise.all(["bang/fist"].concat(POSE.map((p) => "bang/" + n + "-" + p)).map(load)) : null; };
  /** 층에 들어갈 때 미리 받아 둠 */
  const ready = (f) => Promise.all([ready1(f), fists(f)]), ready1 = (f) => look(f).sheet ? Promise.resolve(im[look(f).n] = im[look(f).n] || EV.hang.cell(f.kind)) : Promise.resolve(load(look(f).n)).then((i) => { if (!i) { f.bangAs = LOOK.noface; return load(LOOK.noface.n); } });          // 그림을 못 받으면 얼굴 없는 회사원의 것

  /** 얼굴에서 멀수록 어둠에 묻힌 윗몸 */
  function body(f) {
    const L = look(f), key = "bang:" + L.n; if (made[key]) return made[key]; const I = im[L.n]; if (!I || !I.width) return null; if (L.sheet && !I.pad) { const P = 200, q = document.createElement("canvas"); q.width = I.width; q.height = I.height + P; q.pad = P; const h = q.getContext("2d"); h.drawImage(I, 0, 0, I.width, 1, 0, 0, I.width, P + 1); h.drawImage(I, 0, P); im[L.n] = q; return body(f); } const top = I.pad || 0;
    const c0 = L.c[0] <= 1 ? L.c[0] * I.width : L.c[0], c = document.createElement("canvas"); c.width = I.width; c.height = I.height; const g = c.getContext("2d"); { const q = L.w < 100 ? .5 : 1, m = document.createElement("canvas"); c.width = I.width / q; c.height = I.height / q; g.scale(1 / q, 1 / q); g.imageSmoothingQuality = "high"; if (q < 1) { m.width = I.width * .42; m.height = I.height * .42; const h = m.getContext("2d"); h.imageSmoothingQuality = "high"; h.drawImage(I, 0, 0, m.width, m.height); g.drawImage(m, 0, 0, I.width, I.height); g.globalAlpha = .22; g.drawImage(I, 0, 0); g.globalAlpha = 1; } else g.drawImage(I, 0, 0); }          // 얼굴이 작은 그림은 가까이서 네모 점이 도드라지지 않게 부드럽게
    g.globalCompositeOperation = "source-atop";
    if (L.eyes) for (const e of [-1, 1]) { const x = c0 + e * 14, G = g.createRadialGradient(x, 56, 2, x, 56, 15); G.addColorStop(0, "#020202"); G.addColorStop(.55, "rgb(2 2 2/.92)"); G.addColorStop(1, "rgb(2 2 2/0)"); g.fillStyle = G; g.fillRect(x - 16, 40, 32, 32); }          // 방금 태운 사람: 눈만 까맣게
    if (!L.only) { const r = L.w, G = g.createRadialGradient(c0, L.c[1] + top, r * .55, c0, L.c[1] + top, r * 2.3); G.addColorStop(0, "rgb(3 5 6/0)"); G.addColorStop(.45, "rgb(3 5 6/.42)"); G.addColorStop(1, "rgb(3 5 6/.86)"); g.fillStyle = G; g.fillRect(0, 0, c.width, c.height); }
    if (L.sheet) { const G = g.createLinearGradient(0, c.height * .72, 0, c.height * .97); G.addColorStop(0, "#000"); G.addColorStop(1, "rgb(0 0 0/0)"); g.globalCompositeOperation = "destination-in"; g.fillStyle = G; g.fillRect(0, 0, c.width, c.height); }
    S().put(key, c); return (made[key] = { key, w: I.width, h: I.height, cx: c0, cy: L.c[1] + top, s: 1 / L.w, big: L.big || .72, z: L.z || 1.62, only: L.only, lit: L.lit || 1, head: L.head || .72 });
  }
  /** 큰 손과 어둠으로 이어지는 팔. 손 그림은 touch.js 의 괴물 손과 같은 것이라 손자국 모양이 맞음 */
  function arm() {
    if (made.arm) return made.arm; const I = EV.touch.PICS.mon.img; if (!I) return null; const w = 150, h = Math.round(w * I.height / I.width), n = 430, c = document.createElement("canvas"); c.width = w; c.height = h + n; const g = c.getContext("2d", { willReadFrequently: true }), y0 = Math.round(h * .955);
    g.imageSmoothingQuality = "high"; g.drawImage(I, 0, 0, w, h); const row = g.getImageData(0, y0 - 1, w, 1).data; let a = 0, b = w; while (a < w && row[a * 4 + 3] < 120) a++; while (b > a && row[b * 4 - 1] < 120) b--; g.clearRect(0, y0, w, h); for (let y = y0; y < h + n; y++) { const q = (y - y0) / (h + n - y0), k = 1 + .5 * q, m = (a + b) / 2; g.drawImage(I, a / w * I.width, I.height * .93, (b - a) / w * I.width, 2, m - (b - a) / 2 * k, y, (b - a) * k, 1); }
    const D = g.getImageData(0, 0, c.width, c.height), d = D.data; for (let i = 0; i < d.length; i += 4) { const x = i / 4 % w, y = i / 4 / w | 0, e = Math.max(0, (y - y0 * .86) / (h * .55)), v = Math.pow((d[i] + d[i + 1] + d[i + 2]) / 3 / 200, 2) * (.7 + .3 * Math.min(1, y / h * 2.5)) * Math.max(.05, 1 - e * .85) * (1 - .55 * e * Math.pow(Math.abs(x - (a + b) / 2) / ((b - a) / 2 + 1), 2)); const E = Math.abs(x - (a + b) / 2) / ((b - a) / 2 * (1 + .5 * Math.max(0, y - y0) / n)), o = y < y0 ? 1 : (1 - ss((y - y0) / (n * .62))) * (1 - ss((E - .72) / .3) * Math.min(1, (y - y0) / 40)); d[i] = Math.max(3, 142 * v); d[i + 1] = Math.max(4, 145 * v); d[i + 2] = Math.max(4, 133 * v); d[i + 3] = d[i + 3] > 120 ? 255 * o : 0; } g.putImageData(D, 0, 0);
    const u = document.createElement("canvas"); u.width = c.width; u.height = c.height; const q = u.getContext("2d"); q.translate(0, c.height); q.scale(1, -1); q.drawImage(c, 0, 0); S().put("bang:arm", c); S().put("bang:claw", u); return (made.arm = { ratio: h / w, long: (h + n) / w });
  }
  /** 손 · 이마가 닿는 자리(창 너비에 대한 비율, m) */
  const at = (B, n) => [[[.27, 1.5, 1]], [[-.27, 1.3, 0]], [[.32, .9, 1], [-.32, 1.1, 0]]][n].map(([x, z, s]) => [B.x + x * B.sd * W().w * S().KX, z, B.sd > 0 ? s : 1 - s]);
  function start(f, x, t0, o = {}) { arm(); const b = body(f); if (!b) return false; const F = fist(f); if (F) { POSE.forEach((p) => { const k = "bang:" + F + p; if (!made[k]) { S().put(k, im["bang/" + F + "-" + p]); made[k] = true; } }); if (!EV.touch.PICS.fist) { const I = im["bang/fist"], c = document.createElement("canvas"); c.width = I.width; c.height = I.height; c.getContext("2d", { willReadFrequently: true }).drawImage(I, 0, 0); EV.touch.PICS.fist = { img: c, wrist: .86, mid: [.5, .45], pad: [95, 55] }; } } f.bang = Object.assign({ fist: F, x: x * S().KX, x0: f.x * S().KX, sd: x > 0 ? 1 : -1, t0, b, keys: [] }, o); return true; }
  const width = (f) => HAND * Math.min(1.35, Math.max(1, f.h / 1.75));
  /** 주먹이 닿는 자리(m)와 거기 남는 눌린 자국 */
  const unit = (B) => B.b.big * W().w * S().KX, knuckle = (B) => ({ x: B.x + ARM[B.fist].x * unit(B) * B.sd, z: B.b.z + ART.z * unit(B) });
  function print(B) { const key = "bangfist", p = knuckle(B), u = unit(B); B.keys.push(key); EV.touch.set(key, { pic: "fist", who: "mon", x: p.x, z: p.z - ART.fh * u * .56, w: ART.fw * u, h: ART.fh * u, rot: -ART.rot * B.sd, flip: B.sd < 0, k: .45, blood: true }); }
  /** 닿는 바로 그 순간 */
  function hit(f, n, soft) {
    const B = f.bang; if (!B) return; if (B.fist && n < 2) { const p = knuckle(B); if (n || B.once) { print(B); EV.marks.add("crack", Object.assign(EV.touch.spot(p.x, p.z - .42 * unit(B), p.x < 0 ? "L" : "R"), { level: 1 })); } return; }          // 두 번째부터는 주먹을 떼지 않음. 눌린 피 자국은 떼고 올라갈 때 보임
    const w = width(f), A = made.arm, side = B.x < 0 ? "L" : "R", M = EV.marks, spot = (x, z) => EV.touch.spot(x, z, side);
    if (!B.b.only) at(B, n).forEach(([x, z, s], i) => { if (!FIST) return; const key = "bang" + n + i + side; B.keys.push(key); EV.touch.set(key, { pic: "mon", who: "mon", x, z, w, h: w * A.ratio, rot: 0, flip: !s, k: n < 2 ? .45 : 1, blood: n === 2 && !i }); if (n < 2) wait1(B, key, HOLD); });
    const p = FIST && n < 2 && !B.b.only ? at(B, n)[0] : [B.x, B.b.z + (B.b.only ? (n < 2 ? 0 : .1) : .6 * B.b.head * B.b.big * W().w * S().KX)], c = FIST && n < 2 ? spot(p[0], p[1] + w * A.ratio * .35) : spot(p[0], p[1]); if (n) M.add("crack", Object.assign({}, c, { level: n + 1 })); else if (B.once) M.add("crack", c); if (n === 2) M.add("blood", Object.assign(spot(B.x + .1 * B.sd * W().w, B.b.z + B.b.head * B.b.big * W().w * S().KX), { k: soft ? .25 : .4, dir: -1.4 }));          // 피는 이마에: 눈과 입은 가리지 않음
  }
  const wait1 = (B, key, s) => { B.off = (B.off || []).concat([[S().st.t + s, key]]); };
  function layers(f, t, up) { const r = pose(f, t, up); if (f.shade) { const h = S().st.hang; if (h) h.off = !!r && !r.fig; if (r) r.fig = false; } return r; }          // shade: 서 있는 모습을 hang.js 가 그리는 괴물(거꾸로 · 꺾인 주민)
  /** 처음 유리에 붙는 순간: 서 있던 자리와 크기에서 LEAN 초 만에 이어짐(다른 자리에 불쑥 나타나지 않게) */
  const LEAN = .1, MAN = .74;
  function lean(B, t, p) { if (B.in == null) B.in = t; const q = ss((t - B.in + .017) / LEAN); if (q >= 1) return p; const k = MAN + (1 - MAN) * q, d = (B.x0 - B.x) * (1 - q), z = B.b.z - .06 * (1 - q); return Object.assign(p, { x0: B.x + d + (p.x0 - B.x) * k, x1: B.x + d + (p.x1 - B.x) * k, z0: z + (p.z0 - B.b.z) * k, z1: z + (p.z1 - B.b.z) * k }); }
  function pose(f, t, up) {
    const B = f.bang; if (!B) return null; const u = t - B.t0, T = S(), ride = !!T.st.move, w = width(f), A = made.arm, out = []; if (B.off) B.off = B.off.filter(([e, k]) => t < e || (EV.touch.off(k), false));
    if (B.fist) {
      if (u < -PLANT && !ride) return { fig: true, out }; const hot = BLOW.findLastIndex((b, i) => u >= b && (!B.once || !i)), v = u - (BLOW[hot] || 0), p = ride || hot === 2 ? (B.once ? "hit" : "head") : hot === 1 || (hot >= 0 && (v < HOLD || B.once)) ? "hit" : "up", m = unit(B) / ART.u, L = B.sd > 0 ? ART.cx : ART.w - ART.cx, j = hot >= 0 && v < .12 ? Math.sin(v * 90) * .012 * (1 - v / .12) : 0;
      out.push(lean(B, t, { n: "bang:" + B.fist + p, x0: B.x + j - L * m, x1: B.x + j + (ART.w - L) * m, z0: B.b.z - (ART.h - ART.cy) * m, z1: B.b.z + ART.cy * m, flip: B.sd < 0, k: B.b.lit * (hot >= 0 && v < .05 ? 1.12 : 1) }));
      if (ride && up > .03 && !B.drag) { B.drag = true; B.keys.forEach((q) => EV.touch.off(q)); B.keys = []; B.scrape && B.scrape(true); } return { fig: false, out };
    }
    let n = -1; BLOW.forEach((b, i) => { if (B.once && i) return; if (u >= b && (u < b + HOLD || (i === 2 && !B.once))) n = i; }); if (n < 0 && !ride && (FIST || B.b.only || u < -PLANT)) {
      const next = BLOW.findIndex((b, i) => (!B.once || !i) && u < b); if (next >= 0 && u > BLOW[next] - .1 && next < 2 && !B.b.only) at(B, next).forEach(([x, z, s]) => out.push({ n: "bang:arm", x, z: z + .1, w: w * .86, h: w * .86 * A.long, top: w * .86 * A.ratio, flip: !s, k: .42 })); return { fig: true, out };          // 치기 직전: 손을 뒤로 뺀 모습 한 장면
    }
    const away = !FIST && n < 0 && !ride && !(B.once && u >= 0); if (!FIST && !B.b.only) { if (away) n = 2; }
    if (n < 0) n = B.once ? 0 : 2; const v = away ? 9 : u - BLOW[FIST || ride || B.once ? n : Math.max(0, BLOW.findLastIndex((b) => u >= b))], b = B.b, m = b.big * W().w * T.KX * b.s * (away ? BACK : 1), j = v < .12 ? Math.sin(v * 90) * .012 * (1 - v / .12) : 0, dx = !FIST && !b.only ? 0 : (n === 0 ? -.05 : n === 1 ? .05 : 0) * B.sd, dz = away ? .05 : n === 2 || !FIST ? 0 : .05, cx = B.x + dx + j, cz = b.z + dz, k = b.lit * (away ? .72 : n === 2 || !FIST ? 1 : .82) * (v < .05 ? 1.12 : 1);
    out.push(lean(B, t, { n: b.key, x0: cx - b.cx * m, x1: cx + (b.w - b.cx) * m, z0: cz - (b.h - b.cy) * m, z1: cz + b.cy * m, k })); if (b.only) return { fig: ride, out };
    if (!FIST) { if (ride && up > .1 && !B.drag) { B.drag = true; B.scrape && B.scrape(true); } return { fig: false, out }; }          // 손이 없으면 몸만 층과 함께 올라감
    /* 내려감: 몸은 층과 함께 올라가고 한 손은 유리에 눌린 채 버티다가 끌려 올라감 */
    if (ride && up > .1) {
      const z = 1.0, lag = up + .16, h0 = Math.max(z, lag) + (lag > z ? .035 * Math.max(0, Math.sin(up * 38)) : 0), x = B.x + .12 * B.sd * W().w, key = "bangdrag"; B.keys.forEach((q) => EV.touch.off(q)); B.keys = []; const wz = W().z1 || 2.2;
      out.push({ n: "bang:claw", x, z: h0 - up, w, h: w * A.long, claw: true, flip: B.sd < 0, k: 1 }); if (!B.drag) { B.drag = true; B.scrape && B.scrape(); }
      if (h0 < wz - .1) { EV.touch.set(key, { pic: "mon", who: "mon", x, z: h0, w, h: w * A.ratio, rot: Math.PI, flip: B.sd < 0, k: 1, blood: true }); if (lag > z && h0 - (B.z1 || 0) > .3) { B.z1 = h0; EV.marks.add("scratch", Object.assign(EV.touch.spot(x, h0 + .16), { len: .34 })); } } else EV.touch.off(key);
      return { fig: false, out };
    }
    at(B, FIST ? n : 2).forEach(([x, z, s]) => out.push({ n: "bang:arm", x: FIST ? x + j : x, z, w, h: w * A.long, top: w * A.ratio, flip: !s, k: 1 })); return { fig: false, out };
  }
  return { LOOK, WATCH, FIST, fist, ready, start, hit, layers, BLOW, end() { EV.touch.off("bangdrag"); } };
})();
