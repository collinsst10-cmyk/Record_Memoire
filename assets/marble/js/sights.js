/**
 * CREW MARBLE — 관광지마다 하나씩 있는 특수 효과(사용자 2026-12-26 「얘들은 오로라 처럼 그들만의 특수 효과를 줄까?」). 산 뒤 미니어처가 서면 보임
 * 로포텐 = 오로라(js/aurora.js) · 우유니 = 무지개와 소금 반짝임 · 캐니언 = 지는 해와 맴도는 독수리 · 융프라우 = 눈보라
 * 료칸 = 온천 김과 단풍잎 · 유니버설 = 조명 두 줄기와 도는 별빛 · 디즈니 = 불꽃놀이와 요정 가루. 도시에는 넣지 않음(관광지를 알아보는 표시)
 * back 은 미니어처 뒤, front 는 앞. big = 산 순간의 큰 장면(작을 때만 어울리는 독수리 · 단풍잎은 뺌). (q, x, y, s, t, big): (x, y) = 땅 가운데, s = 그림 한 변, t = 흐른 시간(초)
 */
(function (root) {
  const CM = (root.CM = root.CM || {}), { sin, cos, PI, floor, pow } = Math, TAU = PI * 2;
  const rnd = (i, k) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5453; return v - floor(v); }, bell = (u) => sin(Math.max(0, Math.min(1, u)) * PI);
  // 번지는 빛 알갱이: 색마다 한 번만 만들어 늘려 씀(매 장면 그러데이션을 만들지 않게)
  const dots = {}; function glow(q, x, y, r, col, a) {
    let c = dots[col]; if (!c) { c = dots[col] = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), n = parseInt(col.slice(1), 16), v = `${n >> 16},${(n >> 8) & 255},${n & 255}`, d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "#fff"); d.addColorStop(.22, `rgba(${v},.95)`); d.addColorStop(.5, `rgba(${v},.35)`); d.addColorStop(1, `rgba(${v},0)`); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }
    q.globalAlpha = a; q.drawImage(c, x - r, y - r, r * 2, r * 2);
  }
  function star(q, x, y, r, col, a) { q.globalAlpha = a; q.fillStyle = col; q.beginPath(); for (let k = 0; k < 8; k++) { const d = k % 2 ? r * .2 : r, w = k * PI / 4; q.lineTo(x + cos(w) * d, y + sin(w) * d); } q.closePath(); q.fill(); }
  const add = (q, f) => { q.save(); f(); q.restore(); }; // 하늘 · 바다가 밝아 더하기(lighter)로는 색이 날아가므로 그대로 덮음
  // 한 점에서 퍼지는 빛줄기
  function beam(q, x, y, a, len, w, col, al) { const g = q.createLinearGradient(x, y, x + cos(a) * len, y + sin(a) * len); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); q.fillStyle = g; q.beginPath(); q.moveTo(x, y); q.lineTo(x + cos(a - w) * len, y + sin(a - w) * len); q.lineTo(x + cos(a + w) * len, y + sin(a + w) * len); q.closePath(); q.fill(); }

  const FX = () => CM.fxart, pic = (q, i, x, y, s, o) => !!(FX() && FX().draw(q, "sight", i, x, y, s, o)), lit = (q, i, x, y, s, o) => !!(FX() && FX().draw(q, "light", i, x, y, s, o)); // 효과 그림(js/fxart.js). 아직 안 받았으면 false → 예전 모양
  const back = {
    uyuni(q, x, y, s0, t, big) { // 소금사막 위로 걸린 무지개. 판에서는 칸 안에 들게 작게(뒤 칸 「도쿄」 이름을 덮었음, 사용자 2026-12-29 「도쿄가 매번 잘 안보임」)
      const s = big ? s0 : s0 * .5; if (!big) y -= s0 * .02;
      if (pic(q, 0, x, y - s * .2, s * .92, { a: .86 + .14 * sin(t * .8) })) return; const r = s * .35, w = s * .019, al = .8 + .2 * sin(t * .8); q.save(); q.lineWidth = w * 1.25;
      ["#ff5f6d", "#ffa23f", "#ffe45c", "#5fd68a", "#54b4ff", "#a184f5"].forEach((c, i) => { q.strokeStyle = c; q.globalAlpha = al; q.beginPath(); q.arc(x, y - s * .02, r - i * w, PI * 1.04, PI * 1.96); q.stroke(); }); q.restore();
    },
    "grand-canyon"(q, x, y, s, t) { // 협곡 뒤로 지는 해의 옅은 빛(빛줄기는 봉우리를 가려 뺌, 2026-12-28)
      if (pic(q, 5, x + s * .02, y - s * .27, s * (.6 + .012 * sin(t * .9)), { a: .92 })) return; add(q, () => glow(q, x + s * .02, y - s * .26, s * (.3 + .01 * sin(t * .9)), "#ffcf6e", .6));
    },
    "universal-studios"(q, x, y, s, t) { // 밤하늘을 훑는 조명 두 줄기
      if (pic(q, 7, x - s * .2, y - s * .06, s * .8, { r: .42 * sin(t * .9), py: .94 }) && pic(q, 8, x + s * .2, y - s * .06, s * .8, { r: -.42 * sin(t * .9 + .7), py: .94 })) return; add(q, () => { beam(q, x - s * .2, y - s * .06, -PI / 2 + .42 * sin(t * .9), s * .85, .1, "120,225,255", .95); beam(q, x + s * .2, y - s * .06, -PI / 2 - .42 * sin(t * .9 + .7), s * .85, .1, "255,150,235", .95); });
    },
    disneyland(q, x, y, s, t) { // 성 위로 이어지는 불꽃놀이: 올라감 → 터짐 → 떨어지며 꺼짐
      const C = ["#ff6fae", "#ffd45e", "#6fd3ff", "#b58cff", "#7df0a8"];
      add(q, () => { for (let k = 0; k < 3; k++) { const T = t / 1.8 + k / 3, n = floor(T), u = T - n, id = n * 3 + k, fx = x + (rnd(id, 1) - .5) * s * .52, fy = y - s * (.5 + rnd(id, 2) * .16), col = C[floor(rnd(id, 3) * 5)];
        if (u < .25) { const v = u / .25, yy = y - s * .25 + (fy - y + s * .25) * (1 - pow(1 - v, 2)); glow(q, fx, yy, s * .034, col, .95); glow(q, fx, yy + s * .03, s * .014, col, .5); continue; }
        if (lit(q, [3, 4, 5, 6][floor(rnd(id, 3) * 4)], fx, fy + s * .06 * pow((u - .25) / .75, 2), s * .62 * (.15 + .9 * (1 - pow(1 - (u - .25) / .75, 3))), { a: Math.min(1, (1 - u) * 2.4), r: id })) continue; const v = (u - .25) / .75, R = s * .3 * (1 - pow(1 - v, 3)), a = pow(1 - v, .7); if (v < .16) glow(q, fx, fy, s * .13, col, 1 - v / .16);
        for (let i = 0; i < 16; i++) { const w = i * TAU / 16 + id, m = i % 2 ? 1 : .62; for (let j = 0; j < 2; j++) { const rr = R * m * (1 - j * .16); glow(q, fx + cos(w) * rr, fy + sin(w) * rr + s * .07 * v * v, s * (.045 - j * .014), col, a * (1 - j * .45)); } }
      } });
    },
  };
  const front = {
    uyuni(q, x, y, s, t) { // 소금 바닥에서 반짝이는 별빛
      for (let i = 0; i < 9; i++) { const T = t / 2.4 + rnd(i, 1), n = floor(T), u = bell((T - n) * 1.4), a = rnd(i + n * 9, 2) * TAU, d = Math.sqrt(rnd(i + n * 9, 3)) * .27; if (u > 0 && !lit(q, 2, x + cos(a) * d * s, y + sin(a) * d * s * .56, s * .17 * u, { a: u })) star(q, x + cos(a) * d * s, y + sin(a) * d * s * .56, s * .06 * u, "#fff", u); }
    },
    "grand-canyon"(q, x, y, s, t, big) { // 협곡 위를 맴도는 독수리 + 바닥을 따라가는 그림자
      if (big) return;
      const a = t * .75, px = x + cos(a) * s * .27, py = y - s * .5 + sin(a) * s * .085, near = .8 + .25 * sin(a), flap = sin(t * 5) * (sin(t * .9) > 0 ? 1 : .15), w = s * .13 * near, dir = -sin(a) >= 0 ? 1 : -1;
      q.save(); q.globalAlpha = .22; q.fillStyle = "#3a1c08"; q.beginPath(); q.ellipse(px, y + sin(a) * s * .1, w * .7, w * .2, 0, 0, TAU); q.fill();
      q.globalAlpha = 1; q.translate(px, py); q.scale(dir, 1); q.rotate(-.12 * cos(a)); q.fillStyle = "#4a2a14"; q.beginPath(); q.moveTo(-w, -w * .42 * flap - w * .12); q.quadraticCurveTo(-w * .45, -w * .42, 0, -w * .06); q.quadraticCurveTo(w * .45, -w * .42, w, -w * .42 * flap - w * .12); q.quadraticCurveTo(w * .45, w * .02, w * .12, w * .16); q.lineTo(0, w * .34); q.lineTo(-w * .12, w * .16); q.quadraticCurveTo(-w * .45, w * .02, -w, -w * .42 * flap - w * .12); q.fill(); q.fillStyle = "#fff"; q.beginPath(); q.arc(w * .03, -w * .13, w * .1, 0, TAU); q.fill(); q.restore();
    },
    jungfrau(q, x, y, s, t) { // 봉우리를 휘감는 눈보라: 바람결 + 크고 작은 눈송이
      let ok = 1; for (let k = 0; k < 3; k++) { const u = (t / 3.4 + k / 3) % 1; ok = pic(q, 2, x - s * .16 + u * s * .3, y - s * (.38 - k * .14), s * .52, { a: .95 * bell(u) }) && ok; }
      q.save(); q.lineCap = "round"; q.strokeStyle = "#fff"; if (!ok) for (let k = 0; k < 3; k++) { const u = (t / 3.4 + k / 3) % 1, yy = y - s * (.42 - k * .13), x0 = x - s * .36 + u * s * .3; q.globalAlpha = .75 * bell(u); q.lineWidth = s * .015; q.beginPath(); q.moveTo(x0, yy); q.bezierCurveTo(x0 + s * .12, yy - s * .07, x0 + s * .22, yy + s * .06, x0 + s * .36, yy - s * .02); q.stroke(); }
      q.fillStyle = "#fff"; for (let i = 0; i < 34; i++) { const u = (t / (2.6 + rnd(i, 1) * 1.8) + rnd(i, 2)) % 1; q.globalAlpha = Math.min(1, bell(u) * 1.6); glow(q, x + (rnd(i, 3) - .62) * s * .72 + u * s * .2 + sin(t * 2 + i) * s * .02, y - s * .56 + u * s * .66, s * (.012 + rnd(i, 4) * .02), "#ffffff", Math.min(1, bell(u) * 1.6)); } q.restore();
    },
    ryokan(q, x, y, s, t, big) { // 노천탕 김 + 흩날리는 단풍잎
      for (let i = 0; i < 4; i++) { const u = (t / 4.4 + i / 4) % 1; pic(q, 3, x + s * ((i % 2 - .5) * .22 + sin(u * 3 + i) * .02), y + s * (.05 - u * .3), s * (.3 + u * .22), { a: .9 * bell(u), sx: i % 2 ? 1 : -1 }); }
      if (!FX() || !FX().has("sight")) for (let i = 0; i < 7; i++) { const u = (t / 3.6 + i / 7) % 1; glow(q, x + s * ((rnd(i, 1) - .5) * .3 + sin(u * 4 + i) * .035), y + s * (.06 - u * .5), s * (.075 + u * .11), "#ffffff", .75 * bell(u)); }
      for (let i = 0; i < (big ? 0 : 11); i++) { const u = (t / (4.2 + rnd(i, 5)) + rnd(i, 6)) % 1, r = s * .034, lx = x + (rnd(i, 7) - .42) * s * .7 - u * s * .12 + sin(t * 1.6 + i) * s * .035, ly = y - s * .52 + u * s * .64; q.save(); q.globalAlpha = Math.min(1, bell(u) * 2); q.translate(lx, ly); q.rotate(t * 1.5 + i * 2); q.scale(1, .45 + .55 * Math.abs(cos(t * 1.8 + i))); q.fillStyle = ["#e0382b", "#f07a24", "#c42334"][i % 3]; q.beginPath(); for (let k = 0; k < 10; k++) { const w = k * PI / 5 - PI / 2, d = k % 2 ? r * .45 : r; q.lineTo(cos(w) * d, sin(w) * d); } q.closePath(); q.fill(); q.restore(); } q.globalAlpha = 1;
    },
    "universal-studios"(q, x, y, s, t) { // 지구본 둘레를 도는 별빛 고리
      pic(q, 4, x, y - s * .2, s * .62, { a: .75 + .15 * sin(t * 2.3) }); add(q, () => { for (let i = 0; i < 16; i++) { const a = t * 1.9 - i * .13, tail = 1 - i / 16; glow(q, x + cos(a) * s * .25, y - s * .2 + sin(a) * s * .075, s * (.018 + .034 * tail), "#ffd65c", tail * (sin(a) < 0 ? .45 : 1)); } }); const a = t * 1.9; star(q, x + cos(a) * s * .25, y - s * .2 + sin(a) * s * .075, s * .06, "#fff", sin(a) < 0 ? .6 : 1); q.globalAlpha = 1;
    },
    disneyland(q, x, y, s, t) { // 성을 넘어가는 요정 가루
      const T = t / 4.6, u = T - floor(T); pic(q, 1, x, y - s * .28, s * .78, { show: Math.min(1, u * 2), a: Math.min(1, (1 - u) * 2.2) }); add(q, () => { for (let i = 0; i < 26; i++) { const v = u * 1.5 - i * .018; if (v < 0 || v > 1) continue; const a = PI * (1 - v), k = 1 - i / 26; glow(q, x + cos(a) * s * .33, y - s * .08 - sin(a) * s * .42 + (rnd(i, 2) - .5) * s * .03 + i * s * .0014, s * (.014 + .03 * k), i % 3 ? "#ffe27a" : "#ffffff", k); } });
    },
  };
  CM.sights = { back, front };
})(globalThis);
