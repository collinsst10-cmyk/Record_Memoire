/** 심야 승강기 — 복도를 가로질러 지나가는 검은 옆모습(기획: plan/연구반영.md 14번). 그림 없이 코드로 그림. ph 한 걸음 주기 0~1, 오른쪽을 봄 */
window.EV = window.EV || {};
EV.cross = (function () {
  const c = document.createElement("canvas"); c.width = 128; c.height = 192; const x = c.getContext("2d"), K = 180, HIP = 188 - K * .5;
  const line = (p, w) => { x.lineWidth = w; x.beginPath(); p.forEach((v) => x.lineTo(...v)); x.stroke(); }, to = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];
  /** 다리 하나. 뒤에서 앞으로 나올 때만 무릎을 굽힘 */
  function leg(q, off) {
    const s = Math.sin(q * 2 * Math.PI), v = Math.cos(q * 2 * Math.PI), a = .46 * s + .04, b = a - .1 - .85 * Math.max(0, v) ** 1.4, H = [60 + off, HIP], N = to(H, a, K * .245), F = to(N, b, K * .235);
    line([H, N], 19); line([N, F], 13); line([F, [F[0] + 11 * Math.cos(b * .7), F[1] + 1 - 11 * Math.sin(b * .7)]], 9);
  }
  function arm(q, off) { const a = .42 * Math.sin(q * 2 * Math.PI), S = [63 + off, HIP - K * .29], E = to(S, a - .05, K * .165), F = to(E, a + .28, K * .15); line([S, E], 12); line([E, F], 9); line([F, to(F, a + .3, 5)], 9); }
  return function (ph) {
    x.clearRect(0, 0, 128, 192); x.fillStyle = x.strokeStyle = "#fff"; x.lineCap = x.lineJoin = "round"; const q = ((ph % 1) + 1) % 1, up = Math.abs(Math.cos(q * 2 * Math.PI)) * 3; x.save(); x.translate(0, 3 - up);
    arm(q, -1); leg(q + .5, 0); leg(q, 0);
    x.beginPath(); x.moveTo(54, HIP - K * .33); x.quadraticCurveTo(46, HIP - K * .16, 48, HIP + 14); x.lineTo(75, HIP + 13); x.quadraticCurveTo(80, HIP - K * .17, 73, HIP - K * .31); x.quadraticCurveTo(64, HIP - K * .37, 54, HIP - K * .33); x.fill();          // 앞으로 조금 굽은 몸
    line([[65, HIP - K * .32], [70, HIP - K * .385]], 13); x.beginPath(); x.ellipse(72, HIP - K * .43, 12, 14, .18, 0, 7); x.fill(); x.beginPath(); x.moveTo(82, HIP - K * .45); x.lineTo(87, HIP - K * .415); x.lineTo(81, HIP - K * .385); x.fill();          // 고개를 조금 숙임
    arm(q + .5, 1); x.restore(); return c;
  };
})();
