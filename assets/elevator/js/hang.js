/**
 * 심야 승강기 — 거꾸로 매달린 주민(그림 · 자리 · 박자 캐릭터팀 4, 넣기 화면팀 9). 콜린스 「훨씬낫네! 이런 느낌으로 여러 귀신을 만들자」 2026-12-31
 * img/hang/hang.webp: 268 x 583점 칸 일곱을 옆으로(팔 · 얼굴 · 왼손 · 오른손 · 덮칠 때 석 장). 점 하나 = 화면 점 하나, 키우지 않음(콜린스가 거인 같다고 함)
 * st.hang = { l · r 두 손이 문틀을 잡은 때, face 얼굴이 나타난 때, near 1~3 덮치는 석 장, soft }. 박자와 소리는 game.js 의 hanging, 값은 data.js 의 tense.hang
 */
window.EV = window.EV || {};
EV.hang = (function () {
  const W = 268, H = 583, MID = 102.5, HEAD = 12, NECK = [103, 115], IN = 174;          // 그림 속 문의 가운데 x · 문 위 끝 y · 고개를 돌리는 축 · 문 너비
  const FACE = [44, 0, 120, 236], HAND = { l: [0, 180, 24, 52], r: [183, 198, 26, 50] }, st = EV.stage.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let I = null, turned = null; const cut = (n, [x, y, w, h], f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; if (f) f(g); g.drawImage(I, n * W + x, y, w, h, 0, 0, w, h); return c; };
  const looks = () => new Promise((ok) => { const i = new Image(); i.onload = () => { I = i; ok(); }; i.onerror = ok; i.src = "img/hang/hang.webp?v=1"; });
  /** 손과 그 그림자(1점 옆 · 2점 아래, 검정 88%). 그림자가 없으면 붙인 티가 남 */
  function hand(k) {
    const R = HAND[k], a = cut(k === "l" ? 2 : 3, R), c = document.createElement("canvas"); c.width = R[2] + 2; c.height = R[3] + 2; const g = c.getContext("2d"); g.drawImage(a, 1, 2); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(0 0 0/.88)"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.drawImage(a, 0, 0); return c;
  }
  function tilt(e) { return e < .32 ? .3 * Math.exp(-e / .1) * Math.cos(e * 6.283 / .17) : 0; }
  /** 그림 속 (x, y) → 문 한가운데 아래가 0 인 점 자리. 아래 모서리의 높이 */
  const Z = (b, y, h) => b.top + HEAD - y - h;
  /** 문밖: 어두워진 복도 → 팔 → 얼굴. 문 안쪽으로 자름 */
  function back(t, b) {
    const h = st.hang; if (!I || h.face == null || h.near) return; if (!b.has("hg-a") || !b.has("hg-n")) { b.tex("hg-a", cut(0, [16, HEAD, IN, 240])); const n = document.createElement("canvas"); n.width = n.height = 1; n.getContext("2d").fillRect(0, 0, 1, 1); b.tex("hg-n", n); turned = null; }
    b.pic("hg-n", -b.hw, 0, b.hw * 2, b.top, 1, .34); b.pic("hg-a", -b.hw, b.top - 240, b.hw * 2, 240, 1);
    const a = h.soft ? 0 : Math.round(tilt(t - h.face) * 60) / 60; if (turned !== a || !b.has("hg-f")) { turned = a; b.tex("hg-f", cut(1, FACE, (g) => { if (a) { g.translate(NECK[0] - FACE[0], NECK[1] - FACE[1]); g.rotate(a); g.translate(FACE[0] - NECK[0], FACE[1] - NECK[1]); } })); }
    b.pic("hg-f", Math.round(FACE[0] - MID), Z(b, FACE[1] + HEAD, FACE[3] - HEAD), FACE[2], FACE[3] - HEAD, 1);
  }
  /** 문틀 위의 두 손. 들어올 때는 문 안쪽 16점 · 위 6점에서 미끄러져 옴. 문이 닫히면 문짝 끝에 걸린 채 끌려오다가, 마지막 틈으로 빠져나감 */
  function hands(t, b) {
    const h = st.hang; if (!I || h.near) return; for (const k of ["l", "r"]) {
      const e = t - h[k]; if (e < 0) continue; const n = "hg-" + k, s = k === "l" ? -1 : 1, R = HAND[k], w = R[2] + 2, hh = R[3] + 2; if (!b.has(n)) b.tex(n, hand(k));
      const q = h.soft ? 0 : 1 - ss(e / .04), v = b.o / b.hw, slip = v < .999 ? ss((.34 - v) / .26) : 0, edge = s * (b.hw - IN / 2), x = Math.round(R[0] - MID + edge - s * (b.hw - b.o) - s * (16 * q + 24 * slip)), z = Math.round(Z(b, R[1], hh) + 6 * q); if (slip >= 1) continue;
      const lim = v < .999 ? Math.round(s * Math.max(0, b.o - 4 * (1 - slip))) : null; let x0 = x, x1 = x + w; if (lim != null) { if (s < 0) x1 = Math.min(x1, lim); else x0 = Math.max(x0, lim); } if (x1 <= x0) continue;          // 틈보다 안쪽은 문밖이라 안 그림
      b.pic(n, x0, z, x1 - x0, hh, b.k, 1, (x0 - x) / w, (x1 - x) / w);
    }
  }
  /** 덮칠 때 석 장. 첫 장은 문 안쪽, 둘째 · 셋째는 화면 가득 */
  function over(t, b) {
    const h = st.hang, k = h.near; if (!I || !k) return; if (k > 3) { b.pic("hg-n", b.x0, b.z1 - b.h, b.w, b.h, 0); return; } const n = "hg-" + k; if (!b.has(n)) b.tex(n, cut(3 + k, k === 1 ? [16, HEAD, IN, H - HEAD] : [0, 0, W, H]));
    if (k === 1) { const c = b.top / (H - HEAD); b.pic(n, -b.hw, 0, b.hw * 2, b.top, 1, 1, 0, 1, Math.min(1, c)); return; } const s = Math.max(b.w / W, b.h / H); b.pic(n, b.x0 + (b.w - W * s) / 2, b.z1 - H * s, W * s, H * s, 1);
  }
  /** 실패 화면의 배경(둘째 장, 어둡게). 눈이 글 위에 오게 올림 */
  function still(cv) { if (!I) return null; const c = document.createElement("canvas"), g = c.getContext("2d"), s = cv.width / W; c.width = cv.width; c.height = cv.height; g.fillStyle = "#040505"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(I, 5 * W, 0, W, H, 0, -96 * s, W * s, H * s); g.fillStyle = "rgb(3 4 4/.42)"; g.fillRect(0, 0, c.width, c.height); return c; }
  return { looks, back, hands, over, still };
})();
