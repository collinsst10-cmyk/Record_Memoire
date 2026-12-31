/**
 * 심야 승강기 — 닫히던 문틈을 두 손으로 벌리고 얼굴을 들이미는 주민(화면팀 17). 콜린스 「이런 연출도 하자」 2026-12-31
 * 그림 410(문틈의 남자와 두 손) · 411(들이닥치는 순간) · 412(창밖에 선 두 사람). 만드는 법은 scripts/elevator/pry.py, 점 하나 = 화면 점 하나
 * st.hang = { kind "pry", t0 손이 문을 잡은 때, face 얼굴이 보인 때, q 0~1 문을 밀어 닫은 정도, jerk CLOSE 를 누른 순간 1, won 막은 때, near 1~3 덮치는 장, soft }
 * 층의 흐름은 game.js 의 prying, 값은 data.js 의 tense.pry. hang.js 가 kind 를 보고 여기로 넘김
 */
window.EV = window.EV || {};
EV.pry = (function () {
  /* CELL 은 pry.py 가 적어 줌: [x, y, w, h] pry.webp 안의 자리 */
  const CELL = /*cells*/{}/*end*/, st = EV.stage.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let I = null, N = null; const get = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/pry/${n}.webp?v=1`; }), looks = async () => { [I, N] = await Promise.all([get("pry"), get("near")]); };
  const cut = (J, [x, y, w, h], f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(J, x, y, w, h, 0, 0, w, h); if (f) f(g, w, h); return c; };
  const black = (b) => { if (!b.has("hg-n")) { const n = document.createElement("canvas"); n.width = n.height = 1; n.getContext("2d").fillRect(0, 0, 1, 1); b.tex("hg-n", n); } return "hg-n"; }, T = () => EV.EASY.tense.pry;
  const Z = (b, y) => b.top - T().top - y;                                  // 그림 속 y → 문턱에서 위로 잰 점
  /** 문 뒤: 어두워진 복도 → 양쪽 창의 두 사람 → 문틈의 남자. 문짝은 stage 가 이 위에 그림 */
  function back(t, b) {
    const h = st.hang; if (!I || h.near) return; b.pic(black(b), -b.hw, 0, b.hw * 2, b.top, 1, h.face ? .5 : .3); if (!h.face) return;
    for (const [n, x] of [["wl", -T().side], ["wr", T().side]]) { const R = CELL[n]; if (!b.has("pr-" + n)) b.tex("pr-" + n, cut(I, R)); b.pic("pr-" + n, Math.round(x - R[2] / 2), Z(b, T().look) - R[3], R[2], R[3], 1); }
    if (h.won) return; const R = CELL.body, C = CELL, push = h.soft ? 0 : Math.round(3 * (1 - (h.q || 0)) + 1.2 * Math.sin(t * 23) * (h.jerk > .1 ? 1 : .4)), come = h.soft ? 0 : Math.round(14 * (1 - ss((t - h.face) / .09)));
    if (!b.has("pr-body")) b.tex("pr-body", cut(I, R)); { const z = Z(b, R[5]) - R[3] - push + 1; if (z > 0) b.pic(black(b), R[4] - C.mid, 0, R[2], z, 1, .96); }          // 허리 아래는 어둠
    b.pic("pr-body", R[4] - C.mid + come, Z(b, R[5]) - R[3] - push, R[2], R[3], 1);
  }
  /** 문짝 모서리를 돌아 나온 손가락. 문짝에 붙어 함께 움직임. 막으면 문틈으로 빠져나감 */
  function hands(t, b) {
    const h = st.hang; if (!I || h.near) return; const e = t - h.t0, out = h.won ? ss((t - h.won) / .07) : 0; if (e < 0 || out >= 1) return;
    for (const [n, s, d] of [["l", -1, 0], ["r", 1, .06]]) {
      const u = e - d; if (u < 0) continue; const R = CELL[n], C = CELL, m = "pr-" + n; if (!b.has(m)) b.tex(m, cut(I, R));
      const edge = s < 0 ? C.el : C.er, lead = h.soft ? 0 : 1 - ss(u / .05), slip = Math.max(0, (h.q || 0) - .72) * 14 + (h.jerk || 0) * 1.5, x = R[4] - edge + s * b.o - s * Math.round(12 * lead + slip + 24 * out), z = Z(b, R[5]) - R[3] + Math.round(3 * lead);
      b.pic(m, Math.round(x), z, R[2], R[3], b.k);
    }
  }
  /** 못 막았을 때 석 장: 문이 벌컥 열린 자리 → 화면 가득 → 더 가까이(다른 그림) */
  function over(t, b) {
    const h = st.hang, k = h.near; if (!N || !k) return; b.pic(black(b), k > 1 ? b.x0 : -b.hw, k > 1 ? b.z1 - b.h : 0, k > 1 ? b.w : b.hw * 2, k > 1 ? b.h : b.top, k > 3 ? 0 : 1, k === 1 ? .55 : 1); if (k > 3) return; const R = CELL["n" + k], n = "pr-n" + k; if (!b.has(n)) b.tex(n, cut(N, R));
    if (k === 1) { b.pic(n, -b.hw, 0, b.hw * 2, Math.min(b.top, Math.round(R[3] * b.hw * 2 / R[2])), 1); return; } const s = Math.max(b.w / R[2], b.h / R[3]); b.pic(n, b.x0 + (b.w - R[2] * s) / 2, b.z1 - R[3] * s, R[2] * s, R[3] * s, 1);
  }
  function still(cv) { if (!N) return null; const R = CELL.n2, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = cv.width; c.height = cv.height; g.fillStyle = "#040505"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; const s = Math.max(c.width / R[2], c.height / R[3]); g.drawImage(N, R[0], R[1], R[2], R[3], (c.width - R[2] * s) / 2, 0, R[2] * s, R[3] * s); g.fillStyle = "rgb(3 4 4/.42)"; g.fillRect(0, 0, c.width, c.height); return c; }
  return { CELL, looks, back, hands, over, still };
})();
