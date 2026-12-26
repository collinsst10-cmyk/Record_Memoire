/**
 * CREW MARBLE — 오로라: 사용자가 만든 그림 한 장(effects/aurora.webp)을 커튼처럼 흔들어 그림. 판의 로포텐 미니어처 뒤와 로포텐 장면이 같이 씀
 * 세로 줄마다 그림의 다른 자리를 가져와(주름이 옆으로 흐름) 아래 자락이 물결치고, 밝은 빛줄기가 커튼을 따라 지나감. 뒤에는 뒤집은 한 겹이 엇갈려 흐름
 */
(function (root) {
  const CM = (root.CM = root.CM || {}), bufs = {}; let q = null, W = 0;
  const wave = Math.sin;
  function layer(im, t, H, o) {
    const step = o.step, cw = im.width / W * step, pad = H * .12, h = H - pad * 2;
    for (let x = 0; x < W; x += step) {
      const u = x / W, edge = Math.min(1, u * 6, (1 - u) * 6), src = Math.max(0, Math.min(1, u + edge * (.05 * wave(u * 6.5 - t * 1.1 + o.ph) + .022 * wave(u * 15 + t * 1.7 + o.ph)))), sx = (o.flip ? 1 - src : src) * (im.width - cw);
      const k = 1 + .15 * wave(u * 5 + t * 1.3 + o.ph), y = pad + h * (1 - k) + wave(u * 5.5 - t * 1.6 + o.ph) * h * .075;
      const ray = Math.pow(.5 + .5 * wave(u * 7 - t * 2.1 + o.ph), 3); // 커튼을 따라 흐르는 빛
      q.globalCompositeOperation = "source-over"; q.globalAlpha = o.a * (.62 + .38 * ray); q.drawImage(im, sx, 0, cw, im.height, x, y, step, h * k);
      if (ray > .12) { q.globalCompositeOperation = "lighter"; q.globalAlpha = o.a * ray * .55; q.drawImage(im, sx, 0, cw, im.height, x, y, step, h * k); }
    }
  }
  // 크기마다 한 번만 만드는 준비물: 줄인 그림(매번 큰 그림을 줄이지 않게) + 흔든 모습을 그릴 칸
  function buffer(im, res) {
    if (bufs[res]) return bufs[res]; const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }), ih = Math.round(res * 1.25 * im.height / im.width), small = make(Math.round(res * 1.25), ih);
    const c = small.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, small.width, ih); return (bufs[res] = { small, cv: make(res, Math.round(res * im.height / im.width * 1.24)) });
  }
  // to 에 (x, y) 를 왼쪽 위로 해 너비 w 로 그림. sec = 흐른 시간(초), res = 그리는 세밀함
  function draw(to, im, x, y, w, sec, res = 200) {
    const b = buffer(im, res), H = b.cv.height; W = res; q = b.cv.getContext("2d"); q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; q.clearRect(0, 0, W, H);
    layer(b.small, sec * .7, H, { ph: 2.4, a: .38, flip: true, step: res > 300 ? 2 : 4 }); layer(b.small, sec, H, { ph: 0, a: 1, step: 2 }); q.globalAlpha = 1;
    to.drawImage(b.cv, x, y, w, w * H / W);
  }
  CM.aurora = { draw };
})(globalThis);
