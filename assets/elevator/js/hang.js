/**
 * 심야 승강기 — 거꾸로 매달린 주민(그림 · 자리 · 박자 캐릭터팀 4, 넣기 화면팀 9). 콜린스 「훨씬낫네! 이런 느낌으로 여러 귀신을 만들자」 2026-12-31
 * img/hang/hang.webp: 268 x 583점 칸 일곱을 옆으로(팔 · 얼굴 · 왼손 · 오른손 · 덮칠 때 석 장). 점 하나 = 화면 점 하나, 키우지 않음(콜린스가 거인 같다고 함)
 * img/hang/bend.webp: 몸이 뒤로 꺾인 주민(그림 137-1). 같은 크기 칸 여섯(먼 윤곽 · 중간 윤곽 · 문 앞 · 덮칠 때 석 장)
 * img/hang/blink.webp: 등이 깜박인 뒤 문턱 앞에 이미 서 있는 사람(기획팀 3). 칸 넷(문 앞 · 덮칠 때 석 장), 바닥(그림 속 y 532)에 맞춤. 새 그림은 같은 칸으로 바꿔 넣고 data.js 의 tense.blink.art 에 파일 이름을 적음. 만드는 법 공유 폴더 people/src/blink.py. st.hang.kind "blink"
 * st.hang = { kind "bend" 이면 꺾인 주민(pose 0~2 지금 선 자리, 얼굴이 보인 때는 face), l · r 두 손이 문틀을 잡은 때, face 얼굴이 나타난 때, near 1~3 덮치는 석 장, soft }. 박자와 소리는 game.js 의 hanging, 값은 data.js 의 tense.hang
 */
window.EV = window.EV || {};
EV.hang = (function () {
  const W = 268, H = 583, MID = 102.5, HEAD = 12, NECK = [103, 115], IN = 174;          // 그림 속 문의 가운데 x · 문 위 끝 y · 고개를 돌리는 축 · 문 너비
  const FACE = [44, 0, 120, 236], HAND = { l: [0, 180, 24, 52], r: [183, 198, 26, 50] }, st = EV.stage.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let I = null, B = null, K = {}, turned = null; const cut = (n, [x, y, w, h], f, I0 = I) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; if (f) f(g); g.drawImage(I0, n * W + x, y, w, h, 0, 0, w, h); return c; };
  const get = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/hang/${n}.webp?v=1`; }), looks = async () => { [I, B] = await Promise.all([get("hang"), get("bend")]); for (const n of EV.EASY.tense.blink.art) K[n] = await get(n); };
  const dark = (b, a) => { if (!b.has("hg-n")) { const n = document.createElement("canvas"); n.width = n.height = 1; n.getContext("2d").fillRect(0, 0, 1, 1); b.tex("hg-n", n); } b.pic("hg-n", -b.hw, 0, b.hw * 2, b.top, 1, a); };
  /** 손과 그 그림자(1점 옆 · 2점 아래, 검정 88%). 그림자가 없으면 붙인 티가 남 */
  function hand(k) {
    const R = HAND[k], a = cut(k === "l" ? 2 : 3, R), c = document.createElement("canvas"); c.width = R[2] + 2; c.height = R[3] + 2; const g = c.getContext("2d"); g.drawImage(a, 1, 2); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(0 0 0/.88)"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.drawImage(a, 0, 0); return c;
  }
  function tilt(e) { return e < .32 ? .3 * Math.exp(-e / .1) * Math.cos(e * 6.283 / .17) : 0; }
  /** 그림 속 (x, y) → 문 한가운데 아래가 0 인 점 자리. 아래 모서리의 높이 */
  const Z = (b, y, h) => b.top + HEAD - y - h;
  /** 문밖: 어두워진 복도 → 팔 → 얼굴. 문 안쪽으로 자름 */
  function back(t, b) {
    const h = st.hang; if (h.kind === "bend") return bent(t, b, h); if (h.kind === "blink") return stood(b, h); if (!I || h.face == null || h.near) return; if (!b.has("hg-a")) { b.tex("hg-a", cut(0, [16, HEAD, IN, 240])); turned = null; }
    dark(b, .34); b.pic("hg-a", -b.hw, b.top - 240, b.hw * 2, 240, 1);
    const a = h.soft ? 0 : Math.round(tilt(t - h.face) * 60) / 60; if (turned !== a || !b.has("hg-f")) { turned = a; b.tex("hg-f", cut(1, FACE, (g) => { if (a) { g.translate(NECK[0] - FACE[0], NECK[1] - FACE[1]); g.rotate(a); g.translate(FACE[0] - NECK[0], FACE[1] - NECK[1]); } })); }
    b.pic("hg-f", Math.round(FACE[0] - MID), Z(b, FACE[1] + HEAD, FACE[3] - HEAD), FACE[2], FACE[3] - HEAD, 1);
  }
  /** 문턱 앞에 서 있는 사람. 움직이지 않음 */
  function stood(b, h) {
    const J = K[h.art]; if (!J || h.face == null || h.near) return; dark(b, .34); const n = "hg-s-" + h.art; if (!b.has(n)) b.tex(n, cut(0, [16, HEAD, IN, 506], null, J)); b.pic(n, Math.round(16 - MID), 14, IN, 506, 1);          // 문턱 쇠(14점)는 가리지 않음
  }
  /** 몸이 뒤로 꺾인 주민. 등이 꺼질 때마다 다음 자리에 서 있음. 문 앞에서는 고개만 흔들리다 멎음. 발이 바닥에 닿게 문 아래 끝(그림 속 y 532)에 맞춤 */
  const AT = [[76, 200, 56, 124], [54, 190, 100, 206], [16, 208, IN, 312]], HD = [98, 368, 29, 44, 102, 324];          // 자리마다 그림이 있는 칸 · 고개(가운데 x y, 반지름 둘, 도는 축)
  function bent(t, b, h) {
    if (!B || h.pose == null || h.near) return; dark(b, [.05, .2, .34][h.pose]); const R = AT[h.pose], n = "hg-b" + h.pose;
    if (h.pose < 2) { if (!b.has(n)) b.tex(n, cut(h.pose, R, null, B)); }
    else { const a = h.soft || h.face == null ? 0 : Math.round(tilt(t - h.face) * .87 * 60) / 60; if (bent.a !== a || !b.has(n)) { bent.a = a; b.tex(n, neck(a, R)); } }
    b.pic(n, Math.round(R[0] - MID), 532 - R[1] - R[3], R[2], R[3], 1);
  }
  function neck(a, R) {
    const c = cut(2, R, null, B); if (!a) return c; const g = c.getContext("2d"), oval = (g) => { g.beginPath(); g.ellipse(HD[0] - R[0], HD[1] - R[1], HD[2], HD[3], 0, 0, 7); }, e = document.createElement("canvas"), q = e.getContext("2d"); e.width = c.width; e.height = c.height; oval(q); q.clip(); q.drawImage(c, 0, 0);
    g.fillStyle = "#070807"; oval(g); g.fill(); g.imageSmoothingEnabled = false; const x = HD[4] - R[0], y = HD[5] - R[1]; g.translate(x, y); g.rotate(a); g.translate(-x, -y); g.drawImage(e, 0, 0); return c;
  }
  /** 문틀 위의 두 손. 들어올 때는 문 안쪽 16점 · 위 6점에서 미끄러져 옴. 문이 닫히면 문짝 끝에 걸린 채 끌려오다가, 마지막 틈으로 빠져나감 */
  function hands(t, b) {
    const h = st.hang; if (!I || h.near || h.kind) return; for (const k of ["l", "r"]) {
      const e = t - h[k]; if (e < 0) continue; const n = "hg-" + k, s = k === "l" ? -1 : 1, R = HAND[k], w = R[2] + 2, hh = R[3] + 2; if (!b.has(n)) b.tex(n, hand(k));
      const q = h.soft ? 0 : 1 - ss(e / .04), v = b.o / b.hw, slip = v < .999 ? ss((.34 - v) / .26) : 0, edge = s * (b.hw - IN / 2), x = Math.round(R[0] - MID + edge - s * (b.hw - b.o) - s * (16 * q + 24 * slip)), z = Math.round(Z(b, R[1], hh) + 6 * q); if (slip >= 1) continue;
      const lim = v < .999 ? Math.round(s * Math.max(0, b.o - 4 * (1 - slip))) : null; let x0 = x, x1 = x + w; if (lim != null) { if (s < 0) x1 = Math.min(x1, lim); else x0 = Math.max(x0, lim); } if (x1 <= x0) continue;          // 틈보다 안쪽은 문밖이라 안 그림
      b.pic(n, x0, z, x1 - x0, hh, b.k, 1, (x0 - x) / w, (x1 - x) / w);
    }
  }
  /** 덮칠 때 석 장. 첫 장은 문 안쪽, 둘째 · 셋째는 화면 가득 */
  function over(t, b) {
    const h = st.hang, k = h.near, bd = h.kind === "bend", bl = h.kind === "blink", J = bd ? B : bl ? K[h.art] : I; if (!J || !k) return; dark(b, 0); if (k > 3) { b.pic("hg-n", b.x0, b.z1 - b.h, b.w, b.h, 0); return; } const n = (bd ? "hg-c" : bl ? "hg-s-" + h.art : "hg-") + k; if (!b.has(n)) b.tex(n, cut((bd ? 2 : bl ? 0 : 3) + k, k === 1 ? [16, HEAD, IN, H - HEAD] : [0, 0, W, H], null, J)); if ((bd || bl) && k === 1) dark(b, .5);
    if (k === 1) { const c = b.top / (H - HEAD); b.pic(n, -b.hw, 0, b.hw * 2, b.top, 1, 1, 0, 1, Math.min(1, c)); return; } const s = Math.max(b.w / W, b.h / H); b.pic(n, b.x0 + (b.w - W * s) / 2, b.z1 - H * s, W * s, H * s, 1);
  }
  /** 실패 화면의 배경(둘째 장, 어둡게). 눈이 글 위에 오게 올림 */
  function still(cv, kind, art) { const bl = kind === "blink", J = kind === "bend" ? B : bl ? K[art] : I; if (!J) return null; const c = document.createElement("canvas"), g = c.getContext("2d"), s = cv.width / W; c.width = cv.width; c.height = cv.height; g.fillStyle = "#040505"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(J, (kind === "bend" ? 4 : bl ? 2 : 5) * W, 0, W, H, 0, (kind === "bend" ? -170 : bl ? -110 : -96) * s, W * s, H * s); g.fillStyle = "rgb(3 4 4/.42)"; g.fillRect(0, 0, c.width, c.height); return c; }
  return { looks, back, hands, over, still };
})();
