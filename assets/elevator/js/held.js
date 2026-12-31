/**
 * 심야 승강기 — 든 것이 이상한 주민(캐릭터팀 14, 콜린스 「손에 들고 있는 가방이 아니고 사람 손이라던지」 2026-12-31)
 * 얼굴도 걸음도 보통 사람이고 든 것 하나만 이상함. 단서는 처음부터 보이고, 문이 가까워지면 걸음 그대로 변함(멈추지 않음)
 *  arm  가방 대신 소매째 잘린 팔 → 등이 한 번 깜박인 사이 그 팔을 얼굴 옆으로 들어 남의 손으로 인사함
 *  case 여행 가방 지퍼 틈의 손가락 넷 → 지퍼가 벌어지고 얼굴 반쪽과 팔이 나옴. 여자는 그쪽을 내려다보기만 함
 * 그림: scripts/elevator/held.py 가 구운 이름.webp(처음) · 이름-s.webp(나머지를 옆으로 붙임)
 */
window.EV = window.EV || {};
EV.held = (function () {
  /* first 처음 그림(0 은 진짜 주민 H:case 의 닫힌 가방) · h 키(m) · lead 변하기 시작해 문턱까지의 초 · idle 변하기 전에 가끔 보이는 그림 · seq 변한 뒤 되풀이하는 [그림, 초] · up 변한 그림에서 몸에 붙은 팔 · dark 바뀌는 순간 등이 깜박임 · hit 막히면 유리를 치는 자리 [옆 m, 높이 m] */
  const SPEC = {
    arm: { h: 1.77, n: 4, lead: 2.4, up: 1, dark: .1, from: .05, seq: [[1, .3], [2, .17], [3, .19], [2, .17], [3, .19], [1, .42]], hit: [.34, 1.5], sound: "stride" },
    case: { h: 1.64, n: 5, lead: 2.4, first: 1, idle: 2, seq: [[3, .36], [4, .1], [3, .14], [4, .24], [3, .5]], sound: "tear" },
  };
  let set = null;
  const part = (I, x, w) => { const c = document.createElement("canvas"); c.width = w; c.height = I.height; c.getContext("2d", { willReadFrequently: true }).drawImage(I, -x, 0); return c; };
  function ready(id) {
    const S = EV.stage, A = S.img("w:" + id), B = S.img("w:" + id + "-s"), s = SPEC[id], k = "heldm"; if (!A || !B) return false; if (set && set.id === id) { show(0, true); return true; }
    const w = B.width / (s.n - 1), at = [A]; for (let i = 0; i < s.n - 1; i++) at.push(part(B, i * w, w)); EV.RIG[k] = EV.RIG[id];
    const cut = at.map((im, i) => { EV.body.CUT[k] = s.up && i ? Object.assign({}, EV.body.CUT[id], { up: s.up, bag: null }) : EV.body.CUT[id]; return EV.body.cut(k, im); }); if (cut.some((c) => !c || c.width !== cut[0].width)) return false; EV.body.CUT[k] = EV.body.CUT[id]; EV.body.cut(k, A);
    set = { id, cut, puff: EV.relief && cut.map((c) => EV.relief.map(c, 0)), i: 0 }; S.put("w:" + k, A); S.put("b:" + k, cut[0]); if (set.puff) S.put("nb:" + k, set.puff[0]); return true;
  }
  function show(i, force) { if (!set || (set.i === i && !force)) return; set.i = i; EV.stage.patch("b:heldm", set.cut[i]); if (set.puff) EV.stage.patch("nb:heldm", set.puff[i]); }
  function make(f, id) { f.box = { m: EV.held, id, t: 0 }; if (ready(id)) { f.who = "heldm"; show(SPEC[id].first || 0, true); } f.base = id; f.slow = true; if (id === "case") f.style = { arms: .3 }; return f; }
  function run(f, dt) {
    const b = f.box, s = SPEC[b.id]; if (!f.on || f.done && !f.rush) return; if (dt) { const v = ((b.y == null ? f.y : b.y) - f.y) / dt; b.v = b.v == null ? v : b.v + (v - b.v) * Math.min(1, dt * 5); } b.y = f.y; b.t += dt;
    if (f.turned == null) {
      if (f.rush || f.y < Math.min(5, Math.max(1.4, (b.v || 1) * (s.lead + (f.vl || 0))))) { f.turned = 0; b.k = 0; b.q = 0; if (s.dark && EV.turn.dark) EV.turn.dark(s.dark, 1); if (s.sound === "tear") EV.parcel.sound && EV.parcel.sound("tear", f); else EV.turn.sound && EV.turn.sound(s.sound, f, "bone"); }
      else return show(s.idle && f.y < 7 && b.t % 1.1 < .13 ? s.idle : s.first || 0);
    }
    f.turned += dt; if (f.turned < (s.from || 0)) return;
    if (s.hit && f.rush && EV.stage.st.door <= 0) { b.g = (b.g || 0) + dt; const T = [.4, 1.05, 1.5], n = b.h || 0; if (T[n] != null) { const u = b.g - T[n]; if (u > -.14 && u < 0) { f.y = Math.min(.36, f.y + dt * 2.4); return show(2); } if (u >= 0) { f.y = .13; b.h = n + 1; show(3); EV.parcel.hit && EV.parcel.hit(f, n, s.hit); return; } return show(3); } }
    b.q += dt; while (b.q > s.seq[b.k][1]) { b.q -= s.seq[b.k][1]; b.k = (b.k + 1) % s.seq.length; } show(s.seq[b.k][0]);
  }
  return { make, run, show, ready, SPEC };
})();
