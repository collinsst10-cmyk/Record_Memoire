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
  const T = EV.stage, st = T.st, C = (x) => Math.max(0, Math.min(1, x));
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, img = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=2`; });
  /* jface 유리 가득 얼굴(두 눈 가로 26 · 74%, 세로 46%) · jhang 거꾸로 매달린 귀신(위에서 옷이 잘림, 눈 세로 50%). 캐릭터팀 1 */
  async function looks() {
    const F = await img("glass-face"), W = await img("glass-hang"), one = (I) => mk(I.width, I.height, (g) => g.drawImage(I, 0, 0));
    T.put("jblack", mk(4, 4, (g) => { g.fillStyle = "#020303"; g.fillRect(0, 0, 4, 4); })); T.put("jface", one(F)); T.put("jhang", one(W));
  }
  const wideDoor = () => !EV.door.WIN;
  const at = { face: () => .5, hang: (n) => (n > 1 ? .95 : .5), blink: () => 1 }, hit = (e) => (e > 0 ? .016 * Math.exp(-e * 9) * Math.sin(e * 38) : 0);
  /** o 는 fx.start 에 준 것, u 이동을 시작한 뒤의 초, q 내려간 층 수. fx.tick 이 st.pass 를 정한 다음에 부름 */
  function tick(o, u, q) {
    const P = EV.fx.win().x, k = o.jump, s = o.side || -1; if (o.j0 == null && q >= at[k](o.n)) { o.j0 = u; if (EV.jump.sound) EV.jump.sound(k); } const e = o.j0 == null ? -1 : u - o.j0; st.glass = null; st.cab = 1;
    if (k === "blink") {
      const off = e >= 0 && e < .17, near = e >= .17, L = [.62, .95, .8, .9, .7, 1.1]; if (st.pass) st.pass[1] = { light: off ? [0, 0, 0, 0, 0, 0] : L, figs: [near ? { who: o.who || "park-x", rig: "park", h: 1.76, x: s * P, y: .1, step: 0, rv: 1, glow: .95 } : { who: o.who || "park-x", rig: "park", h: 1.76, x: s * .95, y: 4.6, step: 0, rv: .04 }] };
      if (off) st.cab = .4; if (near) st.jy += hit(e - .17); return;
    }
    if (e < 0) return;
    if (k === "face") {
      if (e > .66) return; const on = e > .1 && e < .56, z = .88 + .12 * (1 - Math.exp(-(e - .1) * 14)), w = P / .24 * T.KX / Math.min(1, T.KX * .72) * z * (wideDoor() ? 1 : 1.13), h = w * 640 / 421; st.cab = .45; st.jy += hit(e - .1);
      st.glass = [-1, 1].map((i) => ({ n: "jblack", x: i * P, z: -1, w: .9, h: 5, a: 1 })); if (on) st.glass.push({ n: "jface", x: 0, z: 1.5 - h * (wideDoor() ? .54 : .58), w, h, k: 1, a: 1 });
    }
    if (k === "hang") {
      const dn = 1 - Math.pow(1 - C(e / .13), 3), up = C((e - .72) / .14), y = 1.25 + (1 - dn) * 2.6 + up * up * 2.6 - .07 * Math.exp(-(e - .13) * 7) * Math.sin(Math.max(0, e - .13) * 22); if (up >= 1) return;
      const F = Math.min(1, T.KX * .72), W = EV.fx.win(), z1 = W.z1 || T.TOP * .918, h = (z1 - (W.z0 || T.TOP * .3)) * .84 / F, x = s * P + .012 * Math.sin(e * 9);          // 옷이 잘린 위 끝이 늘 창 위 틀보다 위에 있음
      st.jy += hit(e - .1); st.glass = [{ n: "jhang", x, z: 1.4 + (z1 + .09 - 1.4) / F - h + (y - 1.25) / F, w: h * 361 / 640, h, k: 1, a: 1 }];
    }
  }
  return { looks, tick };
})();
