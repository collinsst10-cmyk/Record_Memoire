/**
 * 심야 승강기 — 내려가다가 유리창에 갑자기 뜨는 것(화면팀 3). 콜린스 「내려가다가 갑자기 유리창에 귀신이나 괴물 뜨는것도 무서울듯」 2026-12-31
 * 여느 이동과 똑같이 시작해서 미리 알 수 없음. EV.fx.start({..., jump: "face" | "hang" | "blink"})
 *  face  콘크리트를 지날 때 창이 까매지고 얼굴이 두 창에 걸쳐(창마다 눈 하나) 떴다 사라짐(내려가는 층 수와 관계없음)
 *  hang  위에서 거꾸로 매달린 것이 훅 내려왔다 올라감(관계없음)
 *  blink 지나가는 층 저 끝에 서 있다가, 등이 한 번 꺼졌다 켜지면 바로 유리 앞(두 층 이상)
 * 어두워졌다 밝아지는 것은 한 번씩만. 소리는 A.jump 가 있으면 냄
 */
window.EV = window.EV || {};
EV.jump = (function () {
  const T = EV.stage, st = T.st, C = (x) => Math.max(0, Math.min(1, x)), P = .328;
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, img = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=2`; });
  /* 임시 그림. 새 그림이 오면 여기만 바꿈: jface 정면 얼굴, jhang 거꾸로 매달린 머리와 늘어진 머리카락(위 = 몸) */
  async function looks() {
    const F = await img("gaunt"), W = await img("wet");
    T.put("jblack", mk(4, 4, (g) => { g.fillStyle = "#020303"; g.fillRect(0, 0, 4, 4); }));
    T.put("jface", mk(208, 256, (g) => { g.filter = "contrast(1.25) brightness(1.2)"; g.drawImage(F, 60, 0, 86, 106, 0, 0, 208, 256); g.globalAlpha = .5; g.globalCompositeOperation = "lighten"; g.translate(208, 0); g.scale(-1, 1); g.drawImage(F, 60, 0, 86, 106, 0, 0, 208, 256); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = "none"; g.globalCompositeOperation = "destination-in"; const q = g.createLinearGradient(0, 190, 0, 254); q.addColorStop(0, "#000"); q.addColorStop(1, "rgb(0 0 0/0)"); g.fillStyle = q; g.fillRect(0, 0, 208, 256); }));
    T.put("jhang", mk(240, 640, (g) => {
      g.save(); g.translate(0, 470); g.scale(1, -1); g.filter = "contrast(1.2) brightness(1.35)"; g.drawImage(W, 35, 0, 140, 274, 0, 0, 240, 470); g.restore(); g.globalCompositeOperation = "source-atop"; { const q = g.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, "rgb(4 6 7)"); q.addColorStop(.55, "rgb(8 11 12/.93)"); q.addColorStop(1, "rgb(8 11 12/0)"); g.fillStyle = q; g.fillRect(0, 0, 240, 470); } g.globalCompositeOperation = "source-over"; g.fillStyle = "#040607"; let r = 5; const R = () => (r = r * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) { const a = R() * 2 - 1, x = 120 + a * 62, y = 462 - a * a * 62 - R() * 10, L = (1 - Math.abs(a) * .45) * (90 + R() * 80), b = 10 + R() * 22 | 0; g.strokeStyle = `rgb(${b} ${b + 3} ${b + 4})`; g.lineWidth = 2 + R() * 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + a * 10, y + L * .5, x + a * 4 + R() * 12 - 6, y + L); g.stroke(); }
      g.globalCompositeOperation = "destination-in"; const q = g.createLinearGradient(0, 0, 0, 90); q.addColorStop(0, "#000"); q.addColorStop(1, "#000"); g.fillStyle = q; g.fillRect(0, 0, 240, 640);
    }));
  }
  const at = { face: () => .5, hang: (n) => (n > 1 ? .95 : .5), blink: () => 1 }, hit = (e) => (e > 0 ? .016 * Math.exp(-e * 9) * Math.sin(e * 38) : 0);
  /** o 는 fx.start 에 준 것, u 이동을 시작한 뒤의 초, q 내려간 층 수. fx.tick 이 st.pass 를 정한 다음에 부름 */
  function tick(o, u, q) {
    const k = o.jump, s = o.side || -1; if (o.j0 == null && q >= at[k](o.n)) { o.j0 = u; if (EV.jump.sound) EV.jump.sound(k); } const e = o.j0 == null ? -1 : u - o.j0; st.glass = null; st.cab = 1;
    if (k === "blink") {
      const off = e >= 0 && e < .17, near = e >= .17, L = [.62, .95, .8, .9, .7, 1.1]; if (st.pass) st.pass[1] = { light: off ? [0, 0, 0, 0, 0, 0] : L, figs: [near ? { who: o.who || "park-x", rig: "park", h: 1.76, x: s * P, y: .1, step: 0, rv: 1, glow: .95 } : { who: o.who || "park-x", rig: "park", h: 1.76, x: s * .95, y: 4.6, step: 0, rv: .04 }] };
      if (off) st.cab = .4; if (near) st.jy += hit(e - .17); return;
    }
    if (e < 0) return;
    if (k === "face") {
      if (e > .66) return; const on = e > .1 && e < .56, z = .94 + .2 * (1 - Math.exp(-(e - .1) * 14)), w = 2.35 * z, h = w * 256 / 208; st.cab = .45; st.jy += hit(e - .1);
      st.glass = [-1, 1].map((i) => ({ n: "jblack", x: i * P, z: -1, w: .9, h: 5, a: 1 })); if (on) st.glass.push({ n: "jface", x: 0, z: 1.52 - h * .56, w, h, k: 1.15, a: 1 });
    }
    if (k === "hang") {
      const dn = 1 - Math.pow(1 - C(e / .13), 3), up = C((e - .72) / .14), y = 1.25 + (1 - dn) * 2.6 + up * up * 2.6 - .07 * Math.exp(-(e - .13) * 7) * Math.sin(Math.max(0, e - .13) * 22); if (up >= 1) return;
      st.jy += hit(e - .1); st.glass = [{ n: "jblack", x: s * P + .012 * Math.sin(e * 9), z: y + 1.6, w: .5, h: 2, a: 1 }, { n: "jhang", x: s * P + .012 * Math.sin(e * 9), z: y - .5, w: .8, h: 2.13, k: 1.1, a: 1 }];
    }
  }
  return { looks, tick };
})();
