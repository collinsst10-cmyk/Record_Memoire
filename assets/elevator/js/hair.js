/** 심야 승강기 — 옆에서 나온 머리(화면팀 13). 난간 너머에서 어깨까지 옆으로 누운 채 들어와 있고, 얼굴은 이쪽을 보고, 긴 머리카락이 바닥까지 늘어짐
 *  새 그림 없이 가닥마다 선으로 그림. 머리는 전혀 움직이지 않고, 불이 꺼진 사이에 자리를 옮긴 뒤 머리카락만 흔들리다 멎음
 *  EV.hair.draw({sag 고개가 처진 각도, drag 바닥에 끌린 정도 0~1, sway(d) 머리에서 d m 아래가 옆으로 밀린 거리}) → 캔버스. 1m = PX 점, 머리 가운데가 (OX, OZ), 오른쪽이 난간 */
window.EV = window.EV || {};
EV.hair = (function () {
  const PX = 300, W = 1.5, H = 2.5, OX = .5, OZ = 1.92, FL = .22;                  // OX 왼쪽 끝에서 머리 가운데까지 · OZ 바닥에서 머리까지 · FL 바닥 앞쪽으로 퍼지는 자리
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
  /* 가닥: a 머리에서 나는 곳(0 정수리 ~ 1 아래쪽 귀), 뭉치 c 로 모임 */
  const C = Array.from({ length: 13 }, (_, i) => ({ x: -.165 + .235 * i / 12 + R(-.008, .008), w: R(.012, .024), len: rnd() < .22 ? R(.74, .9) : R(.96, 1.03), d: R(-.022, .022), wa: R(.004, .014), wf: R(1.6, 4.2), wp: R(0, 6.3), go: R(-1, 1), run: R(.12, .5) }));
  const L = Array.from({ length: 640 }, () => { const a = rnd(), c = Math.min(12, Math.max(0, Math.floor(a * 13 + R(-1.2, 1.2)))), stray = rnd() < .1; return { a, c: C[c], stray, r: R(-1, 1), k: R(.4, 1), len: stray ? R(.35, .95) : R(.9, 1.04), out: R(-1, 1), l: rnd(), w: R(1, 2.4), z: rnd(), wp: R(0, 6.3) }; }).sort((p, q) => p.z - q.z);
  const F = Array.from({ length: 26 }, (_, i) => ({ t: i < 19 ? R(0, .3) : R(.3, .62), r: R(-1, 1), len: R(.3, 1.5), w: R(1, 2.2), l: rnd(), wp: R(0, 6.3) }));          // 얼굴 앞을 지나 떨어지는 가닥
  let cv, g;
  const spot = (x, y, rx, ry, c, a, a1) => { g.save(); g.translate(x, y); if (a1) g.rotate(a1); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.55, `rgba(${c},${a * .62})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  /** 바로 선 얼굴(x 오른쪽 · y 아래, 가운데가 0). 부르는 쪽에서 눕힘. 눕히면 x 가 +인 쪽이 위(등 쪽)라 밝음 */
  const jaw = () => { g.beginPath(); g.moveTo(0, -.138); g.bezierCurveTo(.06, -.138, .094, -.095, .092, -.035); g.bezierCurveTo(.091, .005, .086, .035, .074, .066); g.bezierCurveTo(.062, .095, .034, .124, .004, .125); g.bezierCurveTo(-.03, .125, -.06, .096, -.072, .066); g.bezierCurveTo(-.086, .03, -.091, 0, -.092, -.035); g.bezierCurveTo(-.094, -.095, -.06, -.138, 0, -.138); g.closePath(); };
  function face() {
    g.save(); jaw(); const q = g.createLinearGradient(-.09, .02, .09, -.02); q.addColorStop(0, "#23231f"); q.addColorStop(.4, "#55544b"); q.addColorStop(.75, "#8d8a7b"); q.addColorStop(1, "#a7a392"); g.fillStyle = q; g.fill(); g.clip();
    spot(0, -.14, .13, .075, "8,9,8", .85); spot(-.075, .04, .05, .12, "12,12,11", .6); spot(.046, .062, .026, .045, "30,29,25", .55, .3); spot(-.04, .066, .026, .045, "20,20,18", .6, -.3);          // 이마의 머리 그늘 · 꺼진 볼
    for (const e of [-1, 1]) { spot(e * .038, -.012, .037, .031, "6,6,6", 1, e * .12); spot(e * .038, -.008, .026, .021, "0,0,0", 1); spot(e * .038, -.008, .026, .021, "0,0,0", 1); }
    spot(-.012, .03, .014, .04, "14,14,12", .6); spot(.005, .022, .008, .045, "176,171,152", .5); spot(0, .046, .017, .008, "6,6,6", .85);                                  // 코
    g.strokeStyle = "rgba(8,7,7,.92)"; g.lineWidth = .0065; g.beginPath(); g.moveTo(-.027, .08); g.quadraticCurveTo(0, .077, .028, .0815); g.stroke(); spot(.002, .096, .02, .008, "12,12,11", .45);
    g.restore();
  }
  function draw(o) {
    if (!cv) { cv = document.createElement("canvas"); cv.width = Math.round(W * PX); cv.height = Math.round((H + FL) * PX); g = cv.getContext("2d"); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(PX, 0, 0, PX, OX * PX, (H - OZ) * PX); g.lineCap = "round"; g.lineJoin = "round";       // 이제 (0,0) 이 머리 가운데, x 오른쪽 = 난간 쪽, y 아래
    const sag = o.sag || 0, cs = Math.cos(sag), sn = Math.sin(sag), HK = 1.22, P = (u, v) => [(-u * cs - v * sn) * HK, (u * sn - v * cs) * HK], sw = o.sway || (() => 0), RX = W - OX;      // u 정수리 쪽 · v 위쪽
    const strand = (h) => {
      const th = -1.05 + h.a * 3.1, u = .15 * Math.cos(th) + .012, v = -.112 * Math.sin(th), root = P(u * .7, v * .7 + .02), top = P(u, v), fs = h.stray ? 1 : 0, x0 = h.c.x + h.r * .02 + fs * h.r * .05, len = OZ * h.len * h.c.len, on = !fs && h.c.len > .92 && h.len > .93;
      const X = (d) => { const q = Math.min(1, d / .42), w = q * q * (3 - 2 * q); return (top[0] * .6 + x0 * .4) * (1 - w) + (h.c.x * (1 - .1 * d) + h.c.d * d + h.r * h.c.w * (1.6 - 1.1 * Math.min(1, d / (OZ * h.c.len)))) * w + fs * h.r * .045 * d + (h.c.wa * Math.sin(d * h.c.wf + h.c.wp) + .005 * Math.sin(d * 6 + h.wp)) * Math.min(1, d * 1.5) + sw(d); };
      const d0 = Math.max(top[1] + .07, .1), end = on ? OZ + .012 + h.out * .03 : len, n = 9, p = [root]; let q = [X(d0), d0]; p.push([top[0], top[1], (top[0] + q[0]) / 2, (top[1] + q[1]) / 2]);
      for (let i = 1; i <= n; i++) { const d = d0 + (end - d0) * i / n, b = [X(d), d]; p.push([q[0], q[1], (q[0] + b[0]) / 2, (q[1] + b[1]) / 2]); q = b; }
      if (on) { const pull = o.drag || 0, dir = h.c.go * (1 - pull * .45) + pull * .6 + h.r * .3, e = h.c.run * h.k * h.k * (1 + .5 * pull), dn = .02 + .11 * (h.wp / 6.3) + Math.abs(h.r) * .03; p.push([q[0], q[1] + .022, q[0] + dir * e * .3, q[1] + dn * .5]); p.push([q[0] + dir * e * .62, q[1] + dn * .95, q[0] + dir * e + .02 * Math.sin(h.wp), q[1] + dn * (1 + .5 * h.r * h.r)]); }          // 바닥에 닿은 끝은 뭉치마다 한쪽으로 눕고, 끌려 온 만큼 난간 쪽으로 남음
      else p.push([q[0], q[1], q[0] + .004, q[1] + .02]);
      const rim = Math.max(0, 1 - h.a * 4), lit = Math.max(h.l > .78 ? (h.l - .78) * 4.5 : 0, rim * h.l), G = g.createLinearGradient(0, -.14, 0, OZ + .15), c = (k) => `rgb(${8 + k * 92 | 0},${9 + k * 92 | 0},${9 + k * 82 | 0})`; for (const [t, k] of [[0, .8], [.07, 1], [.17, .5], [.42, .2], [.62, .45], [.8, .16], [1, .5]]) G.addColorStop(t, c(lit * k));          // 왼쪽 가장자리에 등 빛이 걸림
      g.lineWidth = (fs ? .8 : h.w) / PX; g.strokeStyle = G; g.beginPath(); p.forEach((q, i) => i ? g.quadraticCurveTo(q[0], q[1], q[2], q[3]) : g.moveTo(q[0], q[1])); g.stroke();
    };
    /* 어깨와 팔: 난간 쪽에서 옆으로 누운 채 들어옴. 옷은 거의 검고 어깨 윗선과 늘어진 손만 빛을 받음 */
    const [nx, ny] = P(-.1, 0), body = () => { g.beginPath(); g.moveTo(nx + .075, ny - .055); g.bezierCurveTo(nx + .1, ny - .085, nx + .1, ny - .15, nx + .135, ny - .2); g.bezierCurveTo(nx + .16, ny - .235, nx + .23, ny - .232, nx + .3, ny - .2); g.bezierCurveTo(nx + .42, ny - .165, RX - .12, -.17, RX, -.15); g.lineTo(RX, .24); g.bezierCurveTo(nx + .5, .2, nx + .38, ny + .19, nx + .275, ny + .24); g.bezierCurveTo(nx + .27, ny + .36, nx + .262, ny + .5, nx + .25, ny + .66); g.lineTo(nx + .165, ny + .655); g.bezierCurveTo(nx + .155, ny + .5, nx + .135, ny + .36, nx + .125, ny + .24); g.bezierCurveTo(nx + .115, ny + .17, nx + .1, ny + .1, nx + .075, ny + .05); g.closePath(); };
    const ax = nx + .206, ay = ny + .64, H1 = g.createLinearGradient(0, ay, 0, ay + .2); H1.addColorStop(0, "#0e0e0c"); H1.addColorStop(.3, "#4f4d44"); H1.addColorStop(1, "#36352e"); g.strokeStyle = H1; g.fillStyle = H1;          // 늘어진 손
    g.beginPath(); g.moveTo(ax - .02, ay); g.quadraticCurveTo(ax - .026, ay + .05, ax - .033, ay + .1); g.lineTo(ax + .03, ay + .105); g.quadraticCurveTo(ax + .03, ay + .05, ax + .022, ay); g.fill();
    for (const [x, l, d, y] of [[-.026, .082, .004, .095], [-.008, .1, .006, .098], [.01, .094, .008, .1], [.025, .072, .008, .1], [-.03, .062, -.016, .05]]) { g.lineWidth = .0135; g.beginPath(); g.moveTo(ax + x, ay + y); g.quadraticCurveTo(ax + x + d * 1.4, ay + y + l * .5, ax + x + d * .6, ay + y + l); g.stroke(); }
    g.save(); body(); const B = g.createLinearGradient(0, -.24, 0, .75); B.addColorStop(0, "#20201e"); B.addColorStop(.2, "#0f0f0e"); B.addColorStop(1, "#080808"); g.fillStyle = B; g.fill(); g.clip(); const E = g.createLinearGradient(0, -.24, 0, .6); E.addColorStop(0, "rgba(128,126,112,.7)"); E.addColorStop(.3, "rgba(70,69,62,.4)"); E.addColorStop(1, "rgba(48,48,44,.35)"); g.strokeStyle = E; g.lineWidth = .016; body(); g.stroke();
    for (const [x, y, u, v, z, w] of [[.2, -.2, .17, -.02, .2, .22], [.27, -.18, .3, 0, .24, .2], [.22, .2, .235, .4, .2, .6], [.4, -.15, .36, .02, .42, .17], [.13, -.1, .16, .02, .15, .16]]) { g.strokeStyle = "rgba(62,61,55,.4)"; g.lineWidth = .008; g.beginPath(); g.moveTo(nx + x, ny + y); g.quadraticCurveTo(nx + u, ny + v, nx + z, ny + w); g.stroke(); } g.restore();
    for (let i = 0; i < 360; i++) strand(L[i]);
    g.beginPath(); g.moveTo(nx - .05, ny - .05); g.bezierCurveTo(nx + .03, ny - .05, nx + .06, ny - .055, nx + .115, ny - .1); g.quadraticCurveTo(nx + .15, ny, nx + .115, ny + .09); g.bezierCurveTo(nx + .06, ny + .055, nx + .03, ny + .05, nx - .05, ny + .05); g.closePath(); const N = g.createLinearGradient(0, ny - .08, 0, ny + .08); N.addColorStop(0, "#7f7c6e"); N.addColorStop(.35, "#46453d"); N.addColorStop(1, "#121210"); g.fillStyle = N; g.fill(); g.strokeStyle = "rgba(10,10,9,.6)"; g.lineWidth = .009; g.beginPath(); g.moveTo(nx + .01, ny - .02); g.quadraticCurveTo(nx + .06, ny - .012, nx + .11, ny + .03); g.stroke(); spot(nx + .005, ny + .01, .06, .075, "5,5,5", .8);          // 목
    g.save(); g.rotate(-Math.PI / 2 - sag); g.scale(HK, HK); g.fillStyle = "#0a0b0a"; g.beginPath(); g.ellipse(0, -.05, .112, .118, 0, 0, 7); g.fill(); face(); g.restore();
    /* 머리 윗면을 덮고 정수리 너머로 떨어지는 가닥, 얼굴 앞을 지나는 몇 가닥 */
    for (let i = 360; i < L.length; i++) { const h = L[i]; if (h.a < .5) strand(h); }
    for (let i = 0; i < 90; i++) { const h = L[i * 5], e = .02 + .1 * h.a, a = P(.03 + .035 * h.r, .088 + .008 * h.k), b = P(.07 + .02 * h.r, .118 - .02 * h.a), c = P(.135 + .012 * h.r, .06 - e), k = h.l * .8; g.strokeStyle = `rgb(${10 + k * 80 | 0},${11 + k * 80 | 0},${10 + k * 72 | 0})`; g.lineWidth = h.w / PX; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...P(.15, -.02 - e)); g.stroke(); }
    for (const h of F) { const a = P(.125 - h.t * .3, .1 - Math.abs(h.t - .1) * .05), x = a[0] + h.r * .008, e = h.len; g.strokeStyle = h.l > .7 ? "#3b3b35" : "#0a0b0a"; g.lineWidth = h.w / PX; g.beginPath(); g.moveTo(a[0] + .02, a[1] - .004); g.quadraticCurveTo(x, a[1] + .01, x - .004, a[1] + .12); g.bezierCurveTo(x + h.r * .02, a[1] + .2 + e * .2, x - .03 + h.r * .02, e * .7, x - .03 + h.r * .03 + sw(e), e); g.stroke(); }
    return cv;
  }
  return { draw, PX, W, H, OX, OZ, FL };
})();
