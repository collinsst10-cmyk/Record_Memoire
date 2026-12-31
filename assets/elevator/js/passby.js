/**
 * 심야 승강기 — 서지 않고 지나가는 층(화면팀 3). 콜린스 「멈추지말고 지나가는층도 만들어줘. 지나갈때 창문쪽에 사람같은게 서있으면 또 무서워. 창문엘베에는 그런 불안감이 있거든」 2026-12-31
 * 내려가므로 다음 층은 창 아래에서 천장부터 올라오고, 사람은 머리부터 보이다가 발이 마지막으로 위로 사라짐. 대부분은 빈 복도. 소리는 따로 내지 않음
 *  far 복도 끝의 윤곽 · mid 복도 가운데 · near 창 바로 앞 · glass 유리에 붙음 · gone 아무도 없고 등이 꺼져 있음
 * 지나가는 층을 내려갈수록 같은 사람이 조금씩 가까워짐. 첫 판은 data.js 의 EASY.passby(층: 장면), 두 번째 판부터는 plan() 이 고름
 * 그림: face 앞을 본 사람(coat) · back 등을 돌린 사람(back). 바꿀 때 CAST 의 이름과 얼굴 자리만 고침(자리 재는 법은 mutter.js 의 FACE)
 */
window.EV = window.EV || {};
EV.passby = (function () {
  const T = EV.stage, W = () => EV.fx.win(), E = 1.9;
  const CAST = {
    face: { img: "coat", rig: "coat", h: 1.66, dark: .8, F: { eye: [.075, .141, .1825, .011], mouth: [.119, .162, .0116, 0], chin: .14, lit: [.75, .72] } },
    back: { img: "back", rig: "back", h: 1.64 },
  };
  /* y 문에서 거리(m) · glow 그림 밝기 · light 그 층의 등(가까운 등 → 먼 등) · x 창 가운데에서 벗어난 만큼(m) */
  const LOOK = {
    empty: { light: [0, .3, .5, .7, .8, .9] },
    far: { y: 10.5, glow: .05, light: [0, 0, .25, .5, 1.6, 1.4], x: .1 },
    mid: { y: 3.9, glow: .3, light: [0, .22, .5, .9, 1.4, 1.2] },
    near: { y: .85, glow: 1.6, light: [0, .12, .5, .9, 1.2, 1.1] },
    glass: { y: .06, loom: .62, glow: 1.6, light: [0, .06, .3, .6, .9, .9] },
    gone: { light: [0, 0, 0, 0, .12, .3] },
  };
  let map = {}, side = 1, who = "face";
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); return c; }, load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `img/who/${n}.webp?v=2`; });
  async function looks() {
    for (const k in CAST) { const c = CAST[k], I = await load(c.img); EV.RIG["pb-" + k] = EV.RIG[c.rig]; for (const s of c.F ? [1, -1] : [1]) T.put("w:pb-" + k + (s < 0 ? "-l" : ""), c.F ? EV.mutter.paint(I, c.F, 0, c.dark, s) : mk(I.width, I.height, (g) => { g.drawImage(I, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgb(6 7 7/.62)"; g.fillRect(0, 0, I.width, I.height); })); }
    EV.RIG["pb-face-l"] = EV.RIG["pb-face"];
  }
  /** 판을 시작할 때. stops [층...] 멈추는 층(출발 층부터 1층까지), busy(i) i 번째로 가는 길에 다른 창문 연출이 있으면 true */
  function plan(stops, busy, first, soft) {
    side = Math.random() < .5 ? -1 : 1; who = first || Math.random() < .6 ? "face" : "back"; map = {}; if (first) { for (const n in EV.EASY.passby) map[n] = EV.EASY.passby[n]; } else {
      const at = []; for (let i = 1; i < stops.length; i++) if (!busy(i)) for (let k = 1; k < EV.fx.count(stops[i - 1], stops[i]); k++) at.push(EV.fx.label(stops[i - 1], k));
      const seq = ["far", "mid", "near", Math.random() < .5 ? "glass" : "gone"], skip = Math.max(0, at.length - 1 - seq.length); let j = Math.min(1, at.length - seq.length > 0 ? 1 : 0), left = Math.max(0, skip); for (const s of seq) { if (j >= at.length) break; map[at[j]] = s; j++; if (left > 0 && Math.random() < .5) { j++; left--; } }          // 처음 지나가는 층은 늘 비어 있음
    }
    if (soft) for (const n in map) if (map[n] === "glass" || map[n] === "near") map[n] = "mid"; return map;
  }
  /** 그 층의 장면: fx.js 가 st.pass[j] 에 넣음 */
  function floor(n) {
    const k = map[n] || "empty", L = LOOK[k], C = CAST[who]; if (L.y == null) return { light: L.light, figs: [] };
    const x = side * W().x * (E + L.y - (L.loom || 0)) / E; return { light: L.light, figs: [{ who: "pb-" + who + (who === "face" && side < 0 ? "-l" : ""), rig: "pb-" + who, h: C.h, x: Math.max(-1.1, Math.min(1.1, x)), y: L.y, loom: L.loom || 0, step: 0, glow: L.glow, rv: 1, noLit: true }] };
  }
  const any = (from, n) => { for (let j = 1; j < n; j++) if ((map[EV.fx.label(from, j)] || "gone") !== "gone") return true; return false; };
  return { looks, plan, floor, any, LOOK, CAST, get map() { return map; } };
})();
