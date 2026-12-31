/** 심야 승강기 — 옆에서 나온 머리(화면팀 13). 난간 너머에서 머리가 옆으로 누운 채 들어와 있고 긴 머리카락이 바닥까지 늘어짐
 *  새 그림 없이 가닥마다 선으로 그림. 얼굴은 보이지 않음. 머리는 전혀 움직이지 않고, 불이 꺼진 사이에 자리를 옮긴 뒤 머리카락만 흔들리다 멎음
 *  EV.hair.draw({neck 목 길이 m, sag 고개가 처진 각도, drag 바닥에 끌린 정도 0~1, sway(d) 머리에서 d m 아래가 옆으로 밀린 거리}) → 캔버스. 1m = PX 점, 머리 가운데가 (OX, OZ) */
window.EV = window.EV || {};
EV.hair = (function () {
  const PX = 300, W = 1.5, H = 2.5, OX = .62, OZ = 2, FL = .22;                    // OX 왼쪽 끝에서 머리 가운데까지 · OZ 바닥에서 머리까지 · FL 바닥 앞쪽으로 퍼지는 자리
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
  /* 가닥: a 머리에서 나는 곳(0 정수리 ~ 1 귀 뒤), 뭉치 c 로 모임. 뒤쪽 가닥부터 그림 */
  const C = [-.205, -.19, -.176, -.158, -.146, -.13, -.118, -.106, -.094, -.084, -.074, -.066].map((x) => ({ x: x + R(-.01, .01), w: R(.005, .015), len: rnd() < .3 ? R(.72, .9) : R(.96, 1.03), d: R(-.03, .022), wa: R(.004, .015), wf: R(1.6, 4.2), wp: R(0, 6.3), go: R(-1, 1), run: R(.12, .5) }));
  const L = Array.from({ length: 460 }, (_, i) => { const a = Math.pow(rnd(), .85), c = Math.min(C.length - 1, Math.max(0, Math.floor(a * C.length + R(-1.3, 1.3)))), stray = rnd() < .1; return { a, c: C[c], stray, r: R(-1, 1), k: R(.4, 1), len: stray ? R(.35, .95) : R(.9, 1.04), lift: R(0, .024), out: R(-1, 1), l: rnd(), w: R(1, 2.4), z: rnd(), wp: R(0, 6.3) }; }).sort((p, q) => p.z - q.z);
  let cv, g;
  function draw(o) {
    if (!cv) { cv = document.createElement("canvas"); cv.width = Math.round(W * PX); cv.height = Math.round((H + FL) * PX); g = cv.getContext("2d"); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(PX, 0, 0, PX, OX * PX, (H - OZ) * PX); g.lineCap = "round"; g.lineJoin = "round";       // 이제 (0,0) 이 머리 가운데, x 오른쪽 = 벽 쪽, y 아래
    const sag = o.sag || 0, cs = Math.cos(sag), sn = Math.sin(sag), HK = 1.14, P = (u, v) => [(-u * cs - v * sn) * HK, (u * sn - v * cs) * HK];      // u 정수리 쪽 · v 위쪽
    const line = (p) => { g.beginPath(); p.forEach((q, i) => i ? g.quadraticCurveTo(q[0], q[1], q[2], q[3]) : g.moveTo(q[0], q[1])); };
    /* 목: 벽 쪽에서 가로로 들어옴. 길수록 가운데가 조금 처짐 */
    const [jx, jy] = P(-.04, .03), nx = o.neck + .1, up = -.03 - o.neck * .02, dip = o.neck * .07, m = jx + (nx - jx) * .5, my = (jy + up) / 2 + dip, ed = (w, first) => { const q = w / .058, a = [jx, jy + w], z = [nx, up + q * (q < 0 ? .13 : .17)]; first ? g.lineTo(...a) : g.moveTo(...a); g.bezierCurveTo(jx + .1, jy + w, m - .08, my + w * 1.02, m, my + w * 1.12); g.bezierCurveTo(m + (nx - m) * .4, my + w * 1.26, nx - (nx - m) * .3, up + q * .082, ...z); };
    g.save(); g.beginPath(); ed(-.058); g.lineTo(nx, up + .17); g.bezierCurveTo(nx - (nx - m) * .3, up + .085, m + (nx - m) * .4, my + .073, m, my + .065); g.bezierCurveTo(m - .08, my + .059, jx + .1, jy + .058, jx, jy + .058); g.closePath(); g.fillStyle = "#0f100f"; g.fill(); g.clip();
    for (const [w, lw, c] of [[-.058, .05, "rgba(50,50,46,.4)"], [-.058, .02, "rgba(80,80,72,.5)"], [-.012, .009, "rgba(38,38,35,.55)"], [.022, .008, "rgba(30,30,28,.55)"]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); ed(w); g.stroke(); } g.restore();
    /* 뒤쪽 머리카락 → 머리 → 앞쪽 머리카락 */
    const hair = (from, to) => { for (let i = from; i < to; i++) strand(L[i]); };
    const strand = (h) => {
      const t = h.a, th = -.25 + t * 1.75, rx = .164, ry = .118, u = rx * Math.cos(th) - (t > .8 ? (t - .8) * .12 : 0), v = ry * Math.sin(th) * (h.z > .5 ? 1 : .8), root = P(u * .55, v * .75 + .01), top = P(u + h.lift, v + h.lift * .8);
      const x0 = h.c.x + h.r * .022 + (h.stray ? h.r * .05 : 0), full = OZ + (h.stray ? 0 : .01), len = full * h.len * h.c.len, on = !h.stray && h.c.len > .92 && h.len > .93, sw = o.sway || (() => 0);
      const X = (d) => { const q = Math.min(1, d / .42), w = q * q * (3 - 2 * q); return x0 * (1 - w) + (h.c.x * (1 + .12 * d) + h.c.d * d + h.r * h.c.w * (1.6 - 1.1 * Math.min(1, d / (OZ * h.c.len)))) * w + (h.stray ? h.r * .045 * d : 0) + (h.c.wa * Math.sin(d * h.c.wf + h.c.wp) + .005 * Math.sin(d * 6 + h.wp)) * Math.min(1, d * 1.5) + sw(d); };
      const end = on ? OZ + .012 + h.out * .03 : len, n = 9, p = [[root[0], root[1]]], a = [Math.min(top[0], X(.12) + .0), .12]; p.push([top[0], top[1], (top[0] + a[0]) / 2, (top[1] + a[1]) / 2 - .01]);
      let q = a; for (let i = 1; i <= n; i++) { const d = .12 + (end - .12) * i / n, b = [X(d), d]; p.push([q[0], q[1], (q[0] + b[0]) / 2, (q[1] + b[1]) / 2]); q = b; }
      if (on) { const pull = o.drag || 0, dir = h.c.go * (1 - pull * .45) + pull * .6 + h.r * .3, e = h.c.run * h.k * h.k * (1 + .5 * pull), dn = .02 + .11 * (h.wp / 6.3) + .05 * Math.abs(h.c.x + .06) / .13 + Math.abs(h.r) * .03; p.push([q[0], q[1] + .022, q[0] + dir * e * .3, q[1] + dn * .5]); p.push([q[0] + dir * e * .62, q[1] + dn * .95, q[0] + dir * e + .02 * Math.sin(h.wp), q[1] + dn * (1 + .5 * h.r * h.r)]); }          // 바닥에 닿은 끝은 뭉치마다 한쪽으로 눕고, 끌려 온 만큼 벽 쪽으로 남음
      else p.push([q[0], q[1], q[0] + .004, q[1] + .02]);
      const lit = h.l > .8 ? (h.l - .8) * 5 : 0, w = (h.stray ? .8 : h.w) / PX; g.lineWidth = w; const G = g.createLinearGradient(0, -.12, 0, OZ + .15), c = (k) => `rgb(${7 + k * 62 | 0},${8 + k * 63 | 0},${8 + k * 58 | 0})`; G.addColorStop(0, c(lit * .75)); G.addColorStop(.06, c(lit * .9 + .03)); G.addColorStop(.17, c(lit * .3)); G.addColorStop(.45, c(lit * .1)); G.addColorStop(.62, c(lit * .4)); G.addColorStop(.8, c(lit * .12)); G.addColorStop(1, c(lit * .5)); g.strokeStyle = G; line(p); g.stroke();
    };
    hair(0, 200);
    /* 옆얼굴: 정수리가 왼쪽, 얼굴이 바닥을 봄. 이마 → 코 → 입술 → 턱이 아래쪽 윤곽 */
    const face = () => { g.moveTo(-.075, .102); g.bezierCurveTo(-.05, .116, -.03, .118, -.012, .114); g.quadraticCurveTo(.002, .108, .008, .108); g.bezierCurveTo(.02, .118, .026, .138, .038, .143); g.bezierCurveTo(.052, .147, .06, .138, .06, .118); g.bezierCurveTo(.068, .128, .078, .128, .082, .116); g.bezierCurveTo(.09, .126, .1, .124, .106, .109); g.bezierCurveTo(.116, .126, .142, .128, .151, .103); g.quadraticCurveTo(.156, .082, .14, .06); };
    const skull = () => { g.beginPath(); face(); g.lineTo(.1, -.06); g.bezierCurveTo(.07, -.095, .03, -.114, -.01, -.116); g.bezierCurveTo(-.09, -.12, -.162, -.085, -.158, 0); g.bezierCurveTo(-.156, .06, -.12, .095, -.075, .1); };
    g.save(); g.rotate(-sag); g.scale(HK, HK); skull(); g.fillStyle = "#0a0b0a"; g.fill(); g.clip(); g.strokeStyle = "rgba(96,96,87,.5)"; g.lineWidth = .014; g.beginPath(); face(); g.stroke(); g.restore();          // 얼굴 윤곽만 뒤의 빛을 조금 받음
    hair(200, L.length);
    for (let i = 0; i < 11; i++) { const h = L[i * 9], x = jx + .27 + .34 * h.a * o.neck, y = jy + .02 + h.r * .02, e = .25 + 1.1 * h.k * (1 - h.a * .6); g.strokeStyle = h.l > .8 ? "#262724" : "#0a0b0b"; g.lineWidth = (.8 + h.l) / PX; g.beginPath(); g.moveTo(x - .03, y - .05); g.quadraticCurveTo(x, y - .04, x + h.r * .012, y + .12); g.quadraticCurveTo(x - .02 + h.c.wa, y + e * .6, x - .03 + h.r * .02 + (o.sway ? o.sway(e) : 0), y + e); g.stroke(); }
    return cv;
  }
  return { draw, PX, W, H, OX, OZ, FL };
})();
