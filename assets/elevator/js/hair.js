/** 심야 승강기 — 옆에서 나온 머리(화면팀 13) 4판. 콜린스 「너무 오른쪽에 있다니깐. 안보여. 바로 가운데에 있어야지. 그리고 저 멀리 창문에서 보이는것도 해줘. 그리고 이쪽으로 쳐다보는 것도 있어야지. 이 속도면 바로 닫기 누르겠다」 2026-12-31
 *  문 옆에서 몸을 옆으로 눕혀 뻗은 여자. 머리가 화면 가운데까지 나오고 젖은 머리카락이 바닥까지 늘어짐. 덮치지 않고 태울 수도 없음
 *   out   홱 튀어나와 엉뚱한 데를 보다가, 눈동자만 뚝 이쪽으로 옴 → 도로 홱 들어감
 *   look  뒤통수처럼 머리카락에 다 덮인 채 나옴 → 머리카락이 옆으로 쓸려 열리며 이쪽을 보고 있는 얼굴이 드러남 → 등이 나갔다 켜지면 없음
 *   far   복도 끝 창문 너머에 비친 윤곽. 문이 열리기 전부터 창문은 있고, 옆에서 쓱 나옴 → 등이 나갔다 켜지면 빈 창문
 *  그림(img/hair): side-hair 뒤로 늘어진 머리카락 · side-body 머리와 몸 · side-veil 얼굴을 덮는 겹 · side-eyeA 딴 데를 보는 눈 · side-eyeB 이쪽을 보는 눈. 만드는 법 elevator/hair/src/side_art.py. 그림을 비틀지 않고 옮기기만 하되, 머리카락은 가로로 잘게 나눠 아래로 갈수록 늦게 따라와 출렁임
 *  박자와 자리는 data.js 의 tense.hair, 순서는 game.js 의 hairy, 그리기는 stage.js 의 hanger */
window.EV = window.EV || {};
EV.hair = (function () {
  const KEYS = ["hair", "body", "veil", "eyeA", "eyeB"], W = 1.9, H = 2.3, X0 = -.55, Z1 = 2.1, EYE = [-.012, 1.536, .088], FOLD = -.16; let ok = false;          // 그림 한 장이 차지하는 자리(m). 머리 가운데가 x 0
  const load = (n) => new Promise((yes) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => yes(null); i.src = `img/hair/side-${n}.webp?v=1`; });
  async function looks() { const a = await Promise.all(KEYS.map(load)); if (a.some((i) => !i)) return; KEYS.forEach((k, i) => EV.stage.put("side:" + k, a[i])); ok = true; }
  const C = (x) => Math.max(0, Math.min(1, x)), out = (q) => 1 - Math.pow(1 - C(q), 3);
  /** 머리가 있는 자리(m, 0 이 가운데, 나온 쪽이 +). f.t0 나오기 시작한 때 · f.t1 들어가기 시작한 때 */
  function place(f, t, far, T) { if (f.t0 == null || t < f.t0) return far; const u = (t - f.t0) / T.dash, a = u < 1 ? far * (1 - out(u)) - .05 * out(u) : -.05 * Math.exp(-(t - f.t0 - T.dash) * 9); return f.t1 != null && t > f.t1 ? a + far * Math.pow(C((t - f.t1) / T.back), 2) : a; }
  /** b {pic(그림, x0, z0, x1, z1, u0, u1, v0, v1, 밝기), px 화소(m), half 보이는 반 너비(m)} */
  function draw(f, t, b, T, still) {
    if (!ok) return; const far = b.half + .36, at = (q) => place(f, q, far, T), x = at(t); if (x > far - .02) return; const s = f.s, snap = (v) => Math.round(v / b.px) * b.px, L = f.lit || 1;
    const one = (n, X, k, x0 = X0, w = W, z0 = Z1 - H, h = H, v0 = 0, v1 = 1) => { let a = X + x0, c = a + w, u1 = 1; if (c > b.cut) { u1 = (b.cut - a) / w; c = b.cut; } if (u1 <= 0) return; b.pic("side:" + n, s * a, z0, s * c, z0 + h, 0, u1, v0, v1, k); };
    /* 아래로 갈수록 늦게 따라옴. 멎은 뒤에도 천천히 흔들림 */
    const drape = (n, k, q = 0) => { const N = f.win ? 24 : 96, h = H / N; for (let i = 0; i < N; i++) { const d = Math.max(0, i / N - .2), lag = at(t - d * (still ? .05 : .17)), e = f.t0 == null ? 9 : t - f.t0 - T.dash - d * .3, sw = still ? 0 : .13 * d * Math.exp(-Math.max(0, e) * 1.5) * Math.sin(Math.max(0, e) * 7) + .012 * d * Math.sin(t * 1.3 + d * 3), g = 1 - .9 * C(q * 1.35 - d * .35); one(n, snap(lag - sw), k, FOLD + (X0 - FOLD) * g, W * g, Z1 - (i + 1) * h, h, i / N, (i + 1) / N); } };
    const X = snap(x); drape("hair", L); one("body", X, L);
    one(f.look != null && t >= f.look ? "eyeB" : "eyeA", X, L * 1.05, EYE[0] - EYE[2] / 2, EYE[2], EYE[1] - EYE[2] / 2, EYE[2]);
    if (f.veil) { const e = f.bare == null ? 0 : (t - f.bare) / T.slip; if (e < 1) drape("veil", L, C(e) * C(e)); }          // 덮은 머리카락은 정수리 쪽으로 쓸려 모이며 열림
  }
  return { looks, draw, get ok() { return ok; } };
})();
