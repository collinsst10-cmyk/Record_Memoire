/**
 * 심야 승강기 — 거꾸로 매달린 주민(그림 · 자리 · 박자 캐릭터팀 4, 넣기 화면팀 9). 콜린스 「훨씬낫네! 이런 느낌으로 여러 귀신을 만들자」 2026-12-31
 * img/hang/hang.webp: 268 x 583점 칸 일곱을 옆으로(팔 · 얼굴 · 왼손 · 오른손 · 덮칠 때 석 장). 점 하나 = 화면 점 하나, 키우지 않음(콜린스가 거인 같다고 함)
 * img/hang/bend.webp: 몸이 뒤로 꺾인 주민(그림 137-1). 같은 크기 칸 여섯(먼 윤곽 · 중간 윤곽 · 문 앞 · 덮칠 때 석 장)
 * img/hang/lean.webp: 문틀 옆에서 들여다보는 주민(그림 128e-4, 캐릭터팀 6). 앞의 아홉 칸은 오른쪽, 뒤의 아홉 칸은 왼쪽(몸 · 고개가 더 기우는 석 장 · 다 기운 몸 · 덮칠 때 석 장 · 손). 왼쪽 판은 따로 그린 것이라 뒤집지 말 것
 * img/hang/peek.webp: 같은 연출의 다른 사람(젖은 머리 주민, 그림 253-3). 칸 순서 같음. h.who "peek"
 * img/hang/nun.webp: 앞을 보고 선 수녀(그림 250-3, 캐릭터팀 6). 칸 마흔하나: 먼 얼굴 · 서 있는 셋 · 빈칸 · 걸음 여덟(그늘) · 걸음 여덟(눈이 빔) · 코앞 두 장 · 걸음 여덟(주민인 척, 새 그림 256) · 걸음 여덟(척의 빈 눈) · 척의 코앞 두 장.
 *   서 있는 판은 pose, 걸어오는 판은 walk(걷기 시작한 때). 박자와 자리는 공유 폴더 people/nun4/넘기기.md
 * img/hang/burst.webp: 벽(286) · 난간(287)에서 튀어나온 사람이 덮칠 때 석 장씩(화면팀 16, 굽는 코드 scripts/elevator/burst.py). h.kind "wall" · "rail"
 * st.hang = { kind "bend" 이면 꺾인 주민(pose 0~2 지금 선 자리, 얼굴이 보인 때는 face), l · r 두 손이 문틀을 잡은 때, face 얼굴이 나타난 때, near 1~3 덮치는 석 장, soft }. 박자와 소리는 game.js 의 hanging, 값은 data.js 의 tense.hang
 */
window.EV = window.EV || {};
EV.hang = (function () {
  const W = 268, H = 583, MID = 102.5, HEAD = 12, NECK = [103, 115], IN = 174;          // 그림 속 문의 가운데 x · 문 위 끝 y · 고개를 돌리는 축 · 문 너비
  const FACE = [44, 0, 120, 236], HAND = { l: [0, 180, 24, 52], r: [183, 198, 26, 50] }, SIDE = { lean: { l: [0, 263, 20, 40], r: [187, 263, 19, 40] }, peek: { l: [1, 230, 17, 52], r: [188, 230, 17, 52] } }, st = EV.stage.st, ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let I = null, B = null, U = null, N = {}, turned = null; const cut = (n, [x, y, w, h], f, I0 = I) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; if (f) f(g); g.drawImage(I0, n * W + x, y, w, h, 0, 0, w, h); return c; };
  const get = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/hang/${n}.webp?v=2`; }), looks = async () => { [I, B, N.lean, N.peek, U, N.burst] = await Promise.all(["hang", "bend", "lean", "peek", "nun", "burst"].map(get)); };
  const dark = (b, a) => { if (!b.has("hg-n")) { const n = document.createElement("canvas"); n.width = n.height = 1; n.getContext("2d").fillRect(0, 0, 1, 1); b.tex("hg-n", n); } b.pic("hg-n", -b.hw, 0, b.hw * 2, b.top, 1, a); };
  /** 손과 그 그림자(1점 옆 · 2점 아래, 검정 88%). 그림자가 없으면 붙인 티가 남 */
  function hand(k, lean) {
    const R = (lean ? SIDE[lean] : HAND)[k], a = lean ? cut(k === "l" ? 17 : 8, R, null, N[lean]) : cut(k === "l" ? 2 : 3, R), c = document.createElement("canvas"); c.width = R[2] + 2; c.height = R[3] + 2; const g = c.getContext("2d"); g.drawImage(a, 1, 2); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(0 0 0/.88)"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.drawImage(a, 0, 0); return c;
  }
  const BU = { wall: 0, rail: 3 };          // burst.webp 에서 첫 칸
  function tilt(e) { return e < .32 ? .3 * Math.exp(-e / .1) * Math.cos(e * 6.283 / .17) : 0; }
  /** 그림 속 (x, y) → 문 한가운데 아래가 0 인 점 자리. 아래 모서리의 높이 */
  const Z = (b, y, h) => b.top + HEAD - y - h;
  /** 문밖: 어두워진 복도 → 팔 → 얼굴. 문 안쪽으로 자름 */
  function back(t, b) {
    const h = st.hang; if (h.off || BU[h.kind] != null) return; if (h.kind === "pry") return EV.pry.back(t, b); if (h.kind === "limbs") return EV.limbs.back(t, b); if (h.kind === "clump") return EV.clump.back(t, b, h); if (h.kind === "bend") return bent(t, b, h); if (h.kind === "nun") return nun(t, b, h); if (h.kind === "lean") return peer(t, b, h); if (!I || h.face == null || h.near) return; if (!b.has("hg-a")) { b.tex("hg-a", cut(0, [16, HEAD, IN, 240])); turned = null; }
    dark(b, .34); b.pic("hg-a", -b.hw, b.top - 240, b.hw * 2, 240, 1);
    const a = h.soft ? 0 : Math.round(tilt(t - h.face) * 60) / 60; if (turned !== a || !b.has("hg-f")) { turned = a; b.tex("hg-f", cut(1, FACE, (g) => { if (a) { g.translate(NECK[0] - FACE[0], NECK[1] - FACE[1]); g.rotate(a); g.translate(FACE[0] - NECK[0], FACE[1] - NECK[1]); } })); }
    b.pic("hg-f", Math.round(FACE[0] - MID), Z(b, FACE[1] + HEAD, FACE[3] - HEAD), FACE[2], FACE[3] - HEAD, 1);
  }
  /** 옆에서 들여다보는 주민. 문틀 쪽 9점은 문틀 그늘에 어두워짐. h.tip = 고개가 더 기울기 시작한 때(0.44초 동안 석 장을 거쳐) */
  function peer(t, b, h) {
    const J = N[h.who], c0 = h.side === "l" ? 9 : 0; if (!J || h.face == null || h.near) return; dark(b, .34); const q = h.tip == null ? 0 : ss((t - h.tip) / .44), i = q <= 0 ? 0 : q < .35 ? 1 : q < .65 ? 2 : q < .97 ? 3 : 4, n = "hg-" + h.who + h.side + i, H1 = 521;
    if (!b.has(n)) { const c = cut(c0 + i, [16, HEAD, IN, H1], null, J), g = c.getContext("2d"); g.globalCompositeOperation = "source-atop"; for (let x = 0; x < 9; x++) { g.fillStyle = `rgb(0 0 0/${.55 * (1 - x / 9)})`; g.fillRect(h.side === "l" ? x : IN - 1 - x, 0, 1, H1); } b.tex(n, c); }
    b.pic(n, h.side === "l" ? -b.hw : b.hw - IN, b.top - H1, IN, H1, 1);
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
  /** 앞을 보고 선 수녀. 걸어오는 판(h.walk 걷기 시작한 때, h.as 면 주민인 척): 거리 d(문 앞 1)만큼 줄이고 발 높이는 230 + 282 / d. 자리 at 까지는 v, 그 뒤는 v2(m 가 아니라 문 앞 1에 대한 비율, 초).
   *  대놓고 오는 것은 at 에서 턱부터 눈으로 잘라 올려 드러남(페이드 없음), 주민인 척은 at 에서 불이 꺼진 사이 눈이 빔. 걸음은 여덟 장이 두 걸음 */
  const nunT = (h) => { const N0 = EV.EASY.tense.nun, G = h.G || (h.as ? N0.as : N0.go); return Object.assign({ t1: (G.from - G.at) / G.v, all: (G.from - G.at) / G.v + (G.at - N0.end) / G.v2 }, G); };
  function nunAt(h, t) { const G = nunT(h), e = Math.max(0, t - h.walk), u = Math.max(0, e - G.t1); return { d: Math.max(EV.EASY.tense.nun.end - .02, G.from - G.v * Math.min(e, G.t1) - G.v2 * u), f: Math.min(e, G.t1) / G.step + u / G.step2, u, on: e >= G.t1, G }; }
  function nun(t, b, h) {
    if (!U || h.near || (h.walk == null && h.pose == null)) return;
    if (h.walk == null) { dark(b, [.06, .1, .26][h.pose]); const n = "hg-n" + h.pose; if (!b.has(n)) b.tex(n, cut(1 + h.pose, [16, HEAD, IN, 520], null, U)); b.pic(n, Math.round(16 - MID), 0, IN, 520, 1); return; }
    const p = nunAt(h, t), s = 1 / p.d, i = Math.floor(p.f * 4) % 8, q = !p.on ? 0 : h.as ? 1 : ss(p.u / p.G.rise), k = h.as ? Math.round((1 - ss((t - h.walk) / 1.1)) * 12) / 12 : 0, key = i + "/" + Math.round(s * 200) + "/" + Math.round(q * 30) + "/" + k; dark(b, (h.as ? 0 : .05) + .2 * Math.max(0, Math.min(1, 1.3 / p.d - .3)));
    if (nun.k !== key || !b.has("hg-nw")) {
      nun.k = key; const c = document.createElement("canvas"); c.width = IN; c.height = 520; const g = c.getContext("2d"), x = 103.5 * (1 - s) - 16, y = 230 + 282 * s - 512 * s - HEAD, put = (n, a) => { if (a < H) g.drawImage(U, n * W, a, W, H - a, x, y + a * s, W * s, (H - a) * s); }; g.imageSmoothingQuality = "high"; g.imageSmoothingEnabled = s < 1;
      if (q < 1) put((h.as ? 23 : 5) + i, 0); if (q > 0) { const a = Math.round(q >= 1 ? 0 : 168 - 80 * q); g.clearRect(0, y + a * s, IN, 520); put((h.as ? 31 : 13) + i, a); } if (k) { g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgb(4 5 5/${k})`; g.fillRect(0, 0, IN, 520); } b.tex("hg-nw", c);
    }
    b.pic("hg-nw", Math.round(16 - MID), 0, IN, 520, 1);
  }
  /** 멀리 떠 있는 수녀의 얼굴(st.ghost, 덮치지 않음). 사람들보다 먼저 그려서 걸어오는 주민의 몸에 가림 */
  function ghost(t, b) { const h = st.ghost; if (!U || !h.on) return; dark(b, .3); if (!b.has("hg-gh")) b.tex("hg-gh", cut(0, [16, HEAD, IN, 520], null, U)); b.pic("hg-gh", Math.round(16 - MID) - (h.side ? 15 : 0), 0, IN, 520, 1); }
  /** 문틀 위의 두 손. 들어올 때는 문 안쪽 16점 · 위 6점에서 미끄러져 옴. 문이 닫히면 문짝 끝에 걸린 채 끌려오다가, 마지막 틈으로 빠져나감 */
  function hands(t, b) {
    const h = st.hang, lean = h.kind === "lean" && h.who; if (h.kind === "pry") return EV.pry.hands(t, b); if (h.kind === "limbs") return EV.limbs.hands(t, b); if (!I || h.near || BU[h.kind] != null || h.kind === "bend" || h.kind === "nun" || h.kind === "clump") return; for (const k of lean ? [h.side] : ["l", "r"]) {
      const e = t - h[k]; if (e < 0) continue; const n = (lean ? "hg-s" + lean : "hg-") + k, s = k === "l" ? -1 : 1, R = (lean ? SIDE[lean] : HAND)[k], w = R[2] + 2, hh = R[3] + 2; if (!b.has(n)) b.tex(n, hand(k, lean));
      const q = h.soft ? 0 : 1 - ss(e / .04), v = b.o / b.hw, slip = v < .999 ? ss((.34 - v) / .26) : 0, edge = s * (b.hw - IN / 2), x = Math.round(R[0] - MID + edge - s * (b.hw - b.o) - s * (16 * q + 24 * slip)), z = Math.round(Z(b, R[1], hh) + 6 * q); if (slip >= 1) continue;
      const lim = v < .999 ? Math.round(s * Math.max(0, b.o - 4 * (1 - slip))) : null; let x0 = x, x1 = x + w; if (lim != null) { if (s < 0) x1 = Math.min(x1, lim); else x0 = Math.max(x0, lim); } if (x1 <= x0) continue;          // 틈보다 안쪽은 문밖이라 안 그림
      b.pic(n, x0, z, x1 - x0, hh, b.k, 1, (x0 - x) / w, (x1 - x) / w);
    }
  }
  /** 덮칠 때 석 장. 첫 장은 문 안쪽, 둘째 · 셋째는 화면 가득 */
  function over(t, b) {
    if (st.hang.kind === "pry") return EV.pry.over(t, b); if (st.hang.kind === "clump") return EV.clump.over(t, b, st.hang); const h = st.hang, k = h.near, bd = h.kind === "bend", ln = h.kind === "lean", nn = h.kind === "nun", bu = BU[h.kind], J = bu != null ? N.burst : nn ? U : ln ? N[h.who] : bd ? B : I; if (!J || !k || h.kind === "limbs") return; dark(b, 0); if (k > 3) { b.pic("hg-n", b.x0, b.z1 - b.h, b.w, b.h, 0); return; } if (nn) { const n = "hg-nf" + (h.as ? "p" : "") + k, s = Math.max(b.w / W, b.h / H); if (!b.has(n)) b.tex(n, cut((h.as ? 38 : 20) + k, [0, 0, W, H], null, U)); b.pic(n, b.x0 + (b.w - W * s) / 2, b.z1 - H * s, W * s, H * s, 1); return; } const n = (bu != null ? "hg-x" + h.kind : ln ? "hg-q" + h.who + h.side : bd ? "hg-c" : "hg-") + k; if (!b.has(n)) b.tex(n, cut((bu != null ? bu - 1 : ln ? h.side === "l" ? 13 : 4 : bd ? 2 : 3) + k, k === 1 ? [16, HEAD, IN, H - HEAD] : [0, 0, W, H], null, J)); if ((bd || ln) && k === 1) dark(b, .45);
    if (k === 1) { const c = b.top / (H - HEAD); b.pic(n, -b.hw, 0, b.hw * 2, b.top, 1, 1, 0, 1, Math.min(1, c)); return; } const s = Math.max(b.w / W, b.h / H); b.pic(n, b.x0 + (b.w - W * s) / 2 + (h.kx || 0), b.z1 - H * s + (h.kz || 0), W * s, H * s, 1);
  }
  /** 실패 화면의 배경(둘째 장, 어둡게). 눈이 글 위에 오게 올림 */
  function still(cv, kind, art) { if (kind === "pry") return EV.pry.still(cv); if (kind === "clump") return EV.clump.still(cv); const ln = N[kind], nn = kind === "nun", bu = BU[kind], J = bu != null ? N.burst : nn ? U : ln ? ln : kind === "bend" ? B : I; if (!J) return null; const c = document.createElement("canvas"), g = c.getContext("2d"), s = cv.width / W; c.width = cv.width; c.height = cv.height; g.fillStyle = "#040505"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(J, (bu != null ? bu + 1 : nn ? (art === "as" ? 39 : 21) : ln ? 6 : kind === "bend" ? 4 : 5) * W, 0, W, H, 0, (bu != null ? -70 : nn ? -60 : ln ? -110 : kind === "bend" ? -170 : -96) * s, W * s, H * s); g.fillStyle = "rgb(3 4 4/.42)"; g.fillRect(0, 0, c.width, c.height); return c; }
  return { cell: (kind) => { const J = kind === "bend" ? B : I; return J && cut(kind === "bend" ? 4 : 5, [0, 0, W, H], null, J); }, looks, back, ghost, hands, over, still };
})();
