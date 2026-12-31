/**
 * 심야 승강기 — 닫히던 문틈을 두 손으로 벌리고 들이미는 괴물(화면팀 17). 콜린스 「이런 연출도 하자」 「괴물에 사람 얼굴들이 붙은거였어」 2026-12-31
 * 그림 480(살덩이 몸 하나에 붙은 얼굴들) · 481(덮치는 순간) · 410(손만). 만드는 법은 scripts/elevator/pry.py, 점 하나 = 화면 점 하나
 * st.hang = { kind "pry", t0 손이 문을 잡은 때, face 얼굴이 보인 때, q 0~1 문을 밀어 닫은 정도, jerk CLOSE 를 누른 순간 1, won 막은 때, near 1~3 덮치는 장, soft }
 * 층의 흐름은 game.js 의 prise, 값은 data.js 의 tense.pry. hang.js 가 kind 를 보고 여기로 넘김
 */
window.EV = window.EV || {};
EV.pry = (function () {
  /* CELL 은 pry.py 가 적어 줌: [x, y, w, h] pry.webp 안의 자리 */
  const CELL = /*cells*/{"el": 89, "er": 226, "big": 1.42, "mon": [0, 0, 226, 271, 0, 30], "l": [228, 0, 45, 65, 62, 190], "r": [275, 0, 45, 68, 208, 297], "eyel": [0, 0, 86, 150, 0, 30], "eyer": [88, 0, 86, 150, 0, 30], "pressl": [176, 0, 86, 150, 0, 30], "pressr": [264, 0, 86, 150, 0, 30], "n1": [0, 0, 218, 388, 0, 0], "n2": [220, 0, 268, 583, 0, 0], "n3": [490, 0, 268, 583, 0, 0]}/*end*/, st = EV.stage.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let I = null, N = null, S = null; const get = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/pry/${n}.webp?v=5`; }), looks = async () => { [I, N, S] = await Promise.all([get("pry"), get("near"), get("side")]); };
  const cut = (J, [x, y, w, h], f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(J, x, y, w, h, 0, 0, w, h); if (f) f(g, w, h); return c; };
  const black = (b) => { if (!b.has("hg-n")) { const n = document.createElement("canvas"); n.width = n.height = 1; n.getContext("2d").fillRect(0, 0, 1, 1); b.tex("hg-n", n); } return "hg-n"; }, T = () => EV.EASY.tense.pry;
  const Z = (b, y) => b.top - T().top - y;                                  // 그림 속 y → 문턱에서 위로 잰 점
  /** 다리 아래를 삼키는 어둠: 위는 흐려지고 양옆은 번짐. x 가운데, w 너비, z 위 끝의 높이 */
  const sink = (b, x, w, z, a) => {
    if (!b.has("pr-sink")) { const n = document.createElement("canvas"); n.width = n.height = 64; const g = n.getContext("2d"), d = g.createImageData(64, 64); for (let i = 0; i < 4096; i++) d.data[i * 4 + 3] = 255 * ss((i >> 6) / 24) * ss((32 - Math.abs((i & 63) - 31.5)) / 14); g.putImageData(d, 0, 0); b.tex("pr-sink", n); }
    b.pic("pr-sink", Math.round(x - w / 2), 0, w, z, 1, a);
  };
  /** 문 뒤: 어두워진 복도 → 문틈과 양쪽 창에 걸친 괴물의 몸. 문짝은 stage 가 이 위에 그림 */
  function back(t, b) {
    const h = st.hang; if (!I || h.near) return; b.pic(black(b), -b.hw, 0, b.hw * 2, b.top, 1, h.face ? .5 : .3); if (!h.face) { if (t >= h.t0) b.pic(black(b), -b.o, 0, b.o * 2, b.top, 1, .94); return; }          // 손만 보일 때 문틈은 새까맣게: 팔이 어둠에서 이어짐
    const R = CELL.mon, push = h.soft || h.won ? 0 : Math.round(3 * (1 - (h.q || 0)) + 1.2 * Math.sin(t * 23) * (h.jerk > .1 ? 1 : .4)), come = h.soft ? 0 : Math.round(16 * (1 - ss((t - h.face) / .09))), z = Z(b, T().look + R[5]) - R[3] - push - come;
    if (!b.has("pr-mon")) b.tex("pr-mon", cut(I, R)); b.pic("pr-mon", Math.round(-R[2] / 2), z, R[2], R[3], 1);
    if (S && h.side) for (const [n, s] of [["l", -1], ["r", 1]]) {          // 양쪽 창의 얼굴: 눈을 뜨고(1) 유리로 달려들어 짓눌림(2). 띠의 안쪽 끝은 흐려져 몸에 이어짐
      const a = h.side[n]; if (!a.eye || t < a.eye) continue; const u = t - a.hit, on = u >= 0 && u < a.len, C = CELL[(on ? "press" : "eye") + n], m = "pr-" + (on ? "p" : "e") + n; if (!b.has(m)) b.tex(m, cut(S, C));
      const k = on && !h.soft ? 1 + .07 * ss(u / .05) + .012 * Math.sin(t * 31 + s) : 1, w = Math.round(C[2] * k), hh = Math.round(C[3] * k), x = s < 0 ? -R[2] / 2 - (w - C[2]) / 2 : R[2] / 2 - C[2] - (w - C[2]) / 2; b.pic(m, Math.round(x), Math.round(z + R[3] - C[3] - (hh - C[3]) * .45), w, hh, 1);
    }
    sink(b, 0, R[2] + 150, z + 100, .98);          // 한 몸이 문틈과 양쪽 창 뒤를 다 채움. 막아도 문 뒤에 그대로 있음
  }
  const mirror = (c) => { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; const g = o.getContext("2d"); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };
  /** [조각, 어느 문짝, 나오는 때(1 이상은 얼굴이 보인 때부터 d - 1초 뒤), 그림 속 높이, 밝기] */
  const HANDS = [["l", -1, 0, 174, 1], ["r", 1, .06, 200, 1], ["r", -1, 1.42, 256, .8], ["l", 1, 1.62, 282, .8]];
  /** 문짝 모서리를 돌아 나온 손가락. 문짝에 붙어 함께 움직임. 막으면 문틈으로 빠져나감 */
  function hands(t, b) {
    const h = st.hang; if (!I || h.near) return; const e = t - h.t0, out = h.won ? ss((t - h.won) / .07) : 0; if (e < 0 || out >= 1) return;
    for (const [n, s, d, y0, z0] of HANDS) {          // 먼저 두 손, 얼굴이 보인 뒤 다른 두 손이 보태짐
      const u = d < 1 ? e - d : h.face ? t - h.face - (d - 1) : -1; if (u < 0) continue; const R = CELL[n], C = CELL, flip = (n === "l") !== s < 0, m = "pr-" + n + (flip ? "f" : ""); if (!b.has(m)) b.tex(m, flip ? mirror(cut(I, R)) : cut(I, R));
      const off = n === "l" ? R[4] - C.el : -(R[4] + R[2] - C.er), lead = h.soft ? 0 : 1 - ss(u / .05), slip = Math.max(0, (h.q || 0) - .72) * 14 + (h.jerk || 0) * 1.5, q = off - b.o + -Math.round(-12 * lead - slip - 24 * out), z = Z(b, y0) - Math.round(R[3] / 2) + Math.round(3 * lead);
      b.pic(m, Math.round(s < 0 ? q : -q - R[2]), z, R[2], R[3], b.k * z0);
    }
  }
  /** 못 막았을 때 석 장: 문이 벌컥 열린 자리 → 화면 가득 → 더 가까이(다른 그림) */
  function over(t, b) {
    const h = st.hang, k = h.near; if (!N || !k) return; b.pic(black(b), k > 1 ? b.x0 : -b.hw, k > 1 ? b.z1 - b.h : 0, k > 1 ? b.w : b.hw * 2, k > 1 ? b.h : b.top, k > 3 ? 0 : 1, k === 1 ? .55 : 1); if (k > 3) return; const R = CELL["n" + k], n = "pr-n" + k; if (!b.has(n)) b.tex(n, cut(N, R));
    if (k === 1) { b.pic(n, -b.hw, 0, b.hw * 2, Math.min(b.top, Math.round(R[3] * b.hw * 2 / R[2])), 1); return; } const s = Math.max(b.w / R[2], b.h / R[3]); b.pic(n, b.x0 + (b.w - R[2] * s) / 2 + (h.kx || 0), b.z1 - R[3] * s + (h.kz || 0), R[2] * s, R[3] * s, 1);
  }
  function still(cv) { if (!N) return null; const R = CELL.n2, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = cv.width; c.height = cv.height; g.fillStyle = "#040505"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; const s = Math.max(c.width / R[2], c.height / R[3]); g.drawImage(N, R[0], R[1], R[2], R[3], (c.width - R[2] * s) / 2, 0, R[2] * s, R[3] * s); g.fillStyle = "rgb(3 4 4/.42)"; g.fillRect(0, 0, c.width, c.height); return c; }
  return { CELL, looks, back, hands, over, still };
})();
