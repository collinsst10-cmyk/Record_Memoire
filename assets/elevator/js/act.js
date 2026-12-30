/**
 * 심야 승강기 — 영상으로 덮침(화면팀 10, 연구팀 16의 방법 1: elevator/research/덮치기-연구.md)
 * 사람 그림은 어느 장이든 같은 크기로 그림. 키우거나 잘라 이어 붙이지 말 것(콜린스 「그냥 커진 느낌」 · 「덮치는 연출이 왜이래」). 움직이는 것은 승강기뿐
 * 0초 = 승강기 안 등이 나간 순간. 가만히 → 어깨가 들썩이고 가방을 놓음(문 안쪽) → 두 손이 문틀 앞으로 나와 짧게 멈춤(소리) → 승강기가 넘어감 → 한 번에 암전
 * 장은 img/pounce/이름/번호.webp (834 × 1112, 캐릭터팀 3이 walk-faceless.mp4 에서 오림. 번호 = 영상의 장, 초당 24장)
 */
window.EV = window.EV || {};
EV.act = (function () {
  const T = { go: .5, hit: .71, stop: .08, out: 1.0, still: 1.8 }, OUT = .2;          // go 움직이기 시작 · hit 덮치는 소리 · stop 부딪힌 멈춤 · out 암전 · still 결과 배경
  const CLIP = { clerk: { n: [72, 73, 74, 76, 77, 78, 80, 81, 82], hit: 78, foot: 1094, head: 176, c: 427, tall: 1.75, bag: [555, 820] } };
  const at = (c, u) => { if (u < T.go) return 72; if (u < T.hit) return [73, 74, 74, 76, 77][Math.min(4, Math.floor((u - T.go) * 24))]; if (u < T.hit + T.stop) return 78; const e = (u - T.hit - T.stop) / (T.out - T.hit - T.stop); return e < .3 ? 80 : e < .62 ? 81 : 82; };
  const names = (k) => [...CLIP[k].n.map((n) => k + "/" + n), k + "/bag"];
  /** 앞으로 나온 손은 불 꺼진 승강기 안에 있으니 아래로 갈수록 어둡게, 얼굴과 손끝만 남김 */
  const dim = {};
  function shade(k, n, I) { const id = k + n; if (dim[id]) return dim[id]; const q = document.createElement("canvas"); q.width = I.width; q.height = I.height; const b = q.getContext("2d"); b.drawImage(I, 0, 0); b.globalCompositeOperation = "source-atop"; const G = b.createLinearGradient(0, 480, 0, 860); G.addColorStop(0, "rgb(2 4 5/0)"); G.addColorStop(.6, "rgb(2 4 5/.3)"); G.addColorStop(1, "rgb(2 4 5/.72)"); b.fillStyle = G; b.fillRect(0, 0, I.width, I.height); return (dim[id] = q); }
  /** 승강기 그림. 기울어도 빈 데가 보이지 않게 네 가장자리의 벽을 밖으로 늘여 둠 */
  function wall(g, bg, w, h) { const W = bg.width, H = bg.height, m = h * .6, e = Math.max(2, W * .012); g.drawImage(bg, 0, 0, e, H, -m, 0, m + 1, h); g.drawImage(bg, W - e, 0, e, H, w - 1, 0, m, h); g.drawImage(bg, 0, 0, W, e, 0, -m, w, m + 1); g.drawImage(bg, 0, H - e, W, e, 0, h - 1, w, m); g.drawImage(bg, 0, 0, w, h); }
  /** o {g, w, h, u, k 이름, im(파일), bg, door{x, w, floor, ppm}}. true 를 돌려주면 다 보여 줌 */
  function draw(o) {
    const { g, w, h, u, im, bg, door: D } = o, c = CLIP[o.k], s = c.tall * D.ppm / (c.foot - c.head), n = at(c, u), I = im(o.k + "/" + n), b = n >= c.hit, e = Math.max(0, u - T.hit), f = Math.max(0, e - T.stop) / (T.out - T.hit - T.stop);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); if (u >= T.out) return true;
    /* 부딪힘: 승강기만 덜컥 기울고, 멈춤이 끝나면 뒤로 넘어가며 떨어짐. 처음이 가장 빠름 */
    const j = b ? Math.exp(-e * 22) * Math.cos(e * 95) : 0, q = 1 - Math.pow(1 - Math.min(1, f), 2), r = b ? .045 + .2 * q + j * .012 : 0, x = b ? w * .02 + j * w * .02 : 0, y = b ? h * (.012 + .15 * q) + j * h * .008 : 0;
    g.save(); g.translate(w / 2 + x, h / 2 + y); g.rotate(-r); g.scale(b ? 1.12 : 1, b ? 1.12 : 1); g.translate(-w / 2, -h / 2); wall(g, bg, w, h); g.restore(); if (b) { g.fillStyle = "rgb(1 2 2/.34)"; g.fillRect(0, 0, w, h); }
    if (!I || !I.width) return false; const cx = D.x + D.w / 2 - (b ? -w * .2 : 0), X = cx - c.c * s, Y = D.floor - c.foot * s; g.save();
    if (!b) { g.beginPath(); g.rect(D.x, 0, D.w, h); g.clip(); } else { g.translate(cx, h * .6); g.rotate(-.07 - .1 * q); g.translate(-cx + j * w * .008, -h * (.6 + .13 * q)); }          // 내가 아래로 떨어지니 몸은 위로 올라감(크기는 그대로)
    if (n > 78) { const x = cx, y = Y + 860 * s, R = 330 * s, G = g.createRadialGradient(x, y, R * .3, x, y, R); G.addColorStop(0, "rgb(1 2 2/.96)"); G.addColorStop(1, "rgb(1 2 2/0)"); g.fillStyle = G; g.fillRect(x - R, y - R, R * 2, R * 2); }          // 굽힌 몸 아래는 어둠(영상에 다리가 안 보이는 장)
    if (b) g.filter = "brightness(1) contrast(1.08)"; g.drawImage(b ? shade(o.k, n, I) : I, X, Y, I.width * s, I.height * s); g.filter = "none"; g.restore(); return false;
  }
  /** 결과 화면의 배경: 바닥에 쓰러져 옆으로 본 버튼 판과 문턱, 떨어진 가방. 괴물은 없음 */
  function fallen(o) {
    const { g, w, h, im, bg, door: D } = o, c = CLIP[o.k], B = im(o.k + "/bag"), s = c.tall * D.ppm / (c.foot - c.head); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w * .5, h * .27); g.rotate(-1.27); g.scale(1.5, 1.5); g.translate(-(D.x + D.w * .8), -(D.floor - h * .1)); wall(g, bg, w, h); if (B) { g.translate(D.x + D.w * .7, D.floor - 40 * s); g.rotate(1.1); g.filter = "brightness(2)"; g.drawImage(B, -120 * s, -150 * s, B.width * s, B.height * s); g.filter = "none"; } g.restore();
    const G = g.createLinearGradient(0, h * .2, 0, h * .7); G.addColorStop(0, "rgb(2 3 4/0)"); G.addColorStop(1, "rgb(2 3 4/.94)"); g.fillStyle = G; g.fillRect(0, 0, w, h);
  }
  return { T, CLIP, names, draw, fallen };
})();
