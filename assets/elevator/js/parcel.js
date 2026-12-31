/**
 * 심야 승강기 — 택배 상자에서 튀어나오는 것(캐릭터팀 14, 콜린스 「택배물에서 괴물이 튀어나오는 것도 하자」 2026-12-31)
 * 기사는 끝까지 진짜 사람이고 단서는 상자 하나: 걸어오는 동안 상자가 안에서 두 번 짧게 들썩임 → 상자가 벌어지고 → 손 · 머리 · 온몸. 걸음은 한 번도 멈추지 않음
 * 진짜 기사(H:parcel)는 같은 그림에 상자가 끝까지 가만히 있음. 그림은 scripts/elevator/parcel.py 가 구움(parcel.webp 닫힌 상자 · parcel-s.webp 나머지 다섯 칸)
 */
window.EV = window.EV || {};
EV.parcel = (function () {
  /* seen 첫 들썩임이 시작되는 자리(m) · bump 들썩이는 때 [시작, 끝](초) · open 벌어지기 시작해 문턱까지의 초(turn.js 의 lead 와 같은 뜻, 2.1초보다 길게) · glass 막힌 뒤 상자에서 나온 손이 유리를 치는 때(초) · up 벌어진 뒤 그림마다 바뀌는 때(초) */
  const T = { seen: 5.15, bump: [[0, .12], [.3, .42]], open: 2.4, up: [0, .22, .3, .38], glass: [.4, 1.05, 1.5] }, N = 6;
  let set = null;
  const calc = (I, x, w) => { const c = document.createElement("canvas"); c.width = w; c.height = I.height; c.getContext("2d", { willReadFrequently: true }).drawImage(I, -x, 0); return c; };
  function ready() {
    const S = EV.stage, A = S.img("w:parcel"), B = S.img("w:parcel-s"); if (!A || !B) return false; if (set) { show(0, true); return true; }
    const w = B.width / (N - 1), k = "parcelm"; EV.RIG[k] = EV.RIG.parcel; EV.body.CUT[k] = EV.body.CUT.parcel; S.put("w:" + k, A);
    const at = [A]; for (let i = 0; i < N - 1; i++) at.push(calc(B, i * w, w)); const cut = at.map((i) => EV.body.cut(k, i)); if (cut.some((c) => !c || c.width !== cut[0].width)) return false; EV.body.cut(k, A);
    set = { cut, puff: EV.relief && cut.map((c) => EV.relief.map(c, 0)), i: 0 }; S.put("b:" + k, cut[0]); if (set.puff) S.put("nb:" + k, set.puff[0]); return true;
  }
  function show(i, force) { if (!set || (set.i === i && !force)) return; set.i = i; EV.stage.patch("b:parcelm", set.cut[i]); if (set.puff) EV.stage.patch("nb:parcelm", set.puff[i]); }
  /** easyMonster 가 만든 사람에 상자를 달아 줌 */
  function make(f) { f.box = { t: null }; if (ready()) f.who = "parcelm"; f.base = "parcel"; f.slow = true; return f; }
  function run(f, dt) {
    const b = f.box; if (!f.on || f.done && !f.rush) return; if (dt) { const v = ((b.y == null ? f.y : b.y) - f.y) / dt; b.v = b.v == null ? v : b.v + (v - b.v) * Math.min(1, dt * 5); } b.y = f.y;
    if (f.turned == null) {
      if (f.rush || f.y < Math.min(5, Math.max(1.4, (b.v || 1) * (T.open + (f.vl || 0))))) { f.turned = 0; b.n = 0; EV.parcel.sound && EV.parcel.sound("tear", f); show(1); return; }          // 문이 닫히는 것을 알면 바로 나옴
      if (b.t == null) { if (f.y > T.seen + Math.min(1.4, 1.3 * (f.vl || 0)) || f.sil) return; b.t = 0; b.k = 0; } else b.t += dt;
      const j = T.bump.findIndex(([s, e]) => b.t >= s && b.t < e); if (j >= b.k) { b.k = j + 1; EV.parcel.sound && EV.parcel.sound("bump", f); } show(j < 0 ? 0 : 1); return;
    }
    if (f.rush && EV.stage.st.door <= 0 && f.turned > T.up[3]) return strike(f, dt);
    f.turned += dt * (f.rush ? 1.6 : 1); const t = f.turned, n = T.up.filter((u) => t >= u).length;
    if (n > b.n) { if (n === 3) EV.parcel.sound && EV.parcel.sound("out", f); b.n = n; if (n === 4) b.next = t + .3; }
    if (n < 4) return show(n); if (t > b.next) { b.alt = !b.alt; b.next = t + (b.alt ? .08 + .1 * Math.random() : .14 + .3 * Math.random()); } show(b.alt ? 5 : 4);          // 다 나온 뒤에는 고르지 않은 박자로 허우적거림
  }
  /** 막혔을 때: 기사 손이 아니라 상자에서 나온 손이 유리를 침. 몸째 조금 물러났다가 부딪힘 */
  function strike(f, dt) {
    const b = f.box; if (b.g == null) { b.g = 0; b.h = 0; } b.g += dt; const t = T.glass[b.h]; if (t == null) return show(b.g % .9 < .12 ? 5 : 4);
    const u = b.g - (t - .16); if (u < 0) return show(4); if (u < .1) { show(5); f.y = Math.min(.42, f.y + dt * 3); return; } f.y = Math.max(.13, f.y - dt * 6); show(4);
    if (b.g >= t) { f.y = .13; EV.parcel.hit && EV.parcel.hit(f, b.h); b.h++; }
  }
  return { make, run, ready, show, T };
})();
