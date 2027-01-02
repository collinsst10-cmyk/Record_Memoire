/**
 * CREW MARBLE — 말에 걸린 것(사용자 2027-01-02 「얼리거나 재우거나 하면 말에 구현되게」 「상대 플레이어 말에게 영향 미치면 … 효과나 이펙트가 있어야죠」 「갈매기는 말 위에 … 날아다니게」)
 *   걸린 순간의 큰 장면은 strike.js · blow.js, 여기는 풀릴 때까지 말에 남는 모습. 서로 다른 자리를 써서 겹쳐도 다 보임:
 *   뒤 = 무잔의 검붉은 촉수(월급 없음) · 발밑 = 규타로의 독(돈 뺏기기) · 아랫몸 = 루이의 거미줄 · 온몸 = 도우마의 얼음 · 옆 = 시노부의 나비(다음 이용료 2배) · 머리 옆 = 엔무의 잠 · 머리 위 = 갈매기 · 가게 = 다키의 띠(건물 금지)
 *   그림체: 먹처럼 짙고 굵기가 변하는 테두리 + 납작하게 나눈 색 두세 겹. 사람의 옷 색을 가리지 않게 몸통 가운데는 비침
 *   CM.plight.back | front(q, k 자리, x, y 발밑, R 말 그림 한 변, st { nap ice web leech toxin nopay gull }, t 초) · tilt(st, t) 말의 기울기와 숨 · sash(q, x, y, s, t) · kick(k) 지금 아픈 순간
 */
(function (root) {
  const CM = root.CM, TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v)), INK = "#150d1e", hits = {};
  const kick = (k) => { hits[k] = performance.now(); }, sore = (k) => (hits[k] ? Math.exp(-(performance.now() - hits[k]) / 260) : 0);
  // 캡컷 그림(사용자 2027-01-02 「캡컷으로 필요한 작업 다하자」) effects/{이름}.webp. 아직 안 왔으면 null → 코드로 그린 모습
  const PIC = {}, pic = (n) => { let im = PIC[n]; if (!im) { im = PIC[n] = new Image(); im.src = `effects/${n}.webp?v=1`; im.decode().then(() => { im.ok = true; }).catch(() => {}); } return im.ok ? im : null; };
  // 그림을 가로로 얇게 나눠 위로 갈수록 크게 흔들리게. (x, y) 아래 끝 가운데, w 너비, from ~ to 그림의 세로 구간
  function sway(q, im, x, y, w, amp, t, from = 0, to = 1) { const N = 32, W = im.naturalWidth, H = im.naturalHeight, h = w * H / W; for (let i = Math.floor(from * N); i < Math.ceil(to * N); i++) { const u = 1 - (i + .5) / N; q.drawImage(im, 0, i * H / N, W, H / N, x - w / 2 + Math.sin(t * 1.6 + u * 3.4) * amp * u * u, y - h + i * h / N, w, h / N * 1.06); } }
  // 붓질: 점 p 를 따라 굵기 w(0~1)가 변하는 띠. 먹 테두리 → 몸 → 밝은 결
  function brush(q, p, w, body, lite, ink = .022, a = 1) {
    const n = p.length, N = p.map((_, i) => { const A = p[Math.max(0, i - 1)], B = p[Math.min(n - 1, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    const lay = (add, k, off, c) => { q.fillStyle = c; q.beginPath(); for (let i = 0; i < n; i++) { const z = w(i / (n - 1)), r = z * k + (z > 0 ? add : 0), x = p[i][0] + N[i][0] * (z * off + r), y = p[i][1] + N[i][1] * (z * off + r); i ? q.lineTo(x, y) : q.moveTo(x, y); } for (let i = n - 1; i >= 0; i--) { const z = w(i / (n - 1)), r = z * k + (z > 0 ? add : 0); q.lineTo(p[i][0] + N[i][0] * (z * off - r), p[i][1] + N[i][1] * (z * off - r)); } q.closePath(); q.fill(); };
    q.globalAlpha = a; lay(ink, 1, 0, INK); lay(0, 1, 0, body); if (lite) lay(0, .3, -.4, lite); q.globalAlpha = 1;
  }
  const curve = (f, n = 14) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), thin = (w) => (u) => w * Math.sin(Math.PI * Math.min(1, u * 1.15 + .12)) ** .7;
  const blob = (q, x, y, rx, ry, c, wob, t) => { q.fillStyle = c; q.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = 1 + wob * (Math.sin(a * 3 + t) * .6 + Math.sin(a * 5 - t * 1.4) * .4); i ? q.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r) : q.moveTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); } q.closePath(); q.fill(); };
  const wing = (q, s, m) => { q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(s * .2 * m, -s * 1.3 * m, s * 1.5 * m, -s * 1.35 * m, s * 1.25 * m, -s * .2 * m); q.quadraticCurveTo(s * .8 * m, s * .1 * m, s * .5 * m, s * .1 * m); q.bezierCurveTo(s * 1.1 * m, s * .3 * m, s * .95 * m, s * 1.15 * m, s * .42 * m, s * 1.1 * m); q.quadraticCurveTo(s * .12 * m, s * .6 * m, 0, 0); q.fill(); };
  function moth(q, x, y, s, an, f) { q.save(); q.translate(x, y); q.rotate(an); const im = pic("plight-toxin"); if (im) { const z = s * 3.7, W = im.naturalWidth, H = im.naturalHeight, c = .3 + .7 * Math.abs(f); for (const k of [0, 1]) q.drawImage(im, k * W / 2, 0, W / 2, H, k ? -.5 / W * z : -z / 2 * c, -z / 2, z / 2 * c + .5 / W * z, z); return q.restore(); } for (const k of [-1, 1]) { q.save(); q.scale(k * (.25 + .75 * Math.abs(f)), 1); q.fillStyle = q.strokeStyle = INK; q.lineWidth = s * .34; q.lineJoin = "round"; wing(q, s, 1); q.stroke(); q.fillStyle = "#5b36b8"; wing(q, s, 1); q.fillStyle = "#b48cff"; wing(q, s, .78); q.fillStyle = "#f3e9ff"; wing(q, s, .42); q.restore(); } q.fillStyle = INK; q.beginPath(); q.ellipse(0, s * .05, s * .13, s * .5, 0, 0, TAU); q.fill(); q.restore(); }
  // 나비 셋: 말 둘레를 저마다 돌며 앞뒤로 지나감
  const moths = (q, t, fore) => { for (let i = 0; i < 4; i++) { const a = t * (.75 + i * .09) + i * TAU / 4, z = Math.sin(a); if ((z > 0) !== fore) continue; moth(q, Math.cos(a) * .46, -.38 - .13 * i + Math.sin(t * 2.1 + i * 2) * .05, .074 + .014 * z, Math.sin(t * 1.7 + i) * .45, Math.sin(t * 11 + i * 1.7)); } };

  function back(q, k, x, y, R, st, t) {
    q.save(); q.translate(x, y); q.scale(R, R); const e = sore(k);
    const im = st.nopay && pic("plight-nopay"); if (im) { const w = 1.02 * (1 + .1 * e); sway(q, im, 0, .13, w, .07, t); } else if (st.nopay) { blob(q, 0, .0, .27, .085, INK, .1, t); blob(q, 0, .0, .23, .065, "#5c0a19", .1, t); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, r0 = .05 + .035 * i, h = .8 - .09 * i, sw = Math.sin(t * 1.5 + i * 1.3) * .05; // 발밑의 검은 피에서 솟아 등 뒤로 휘감는 촉수
      brush(q, curve((u) => [s * (r0 + .2 * Math.sin(u * 2.6) + .075 * Math.sin(u * 8 - t * 2.2 + i) * u) + sw * u, .015 - h * u], 18), (u) => .05 * clamp(u * 5 + .35) * (1 - u) ** .8 * (1 + e), i % 3 ? "#7d0f22" : "#3d0714", "#ff4a5c", .018); } }
    const ooze = st.leech && pic("plight-leech"); if (ooze) { const z = 1.04 * (1 + .035 * Math.sin(t * 2.4) + .12 * e); q.drawImage(ooze, -z / 2, .04 - z * .25, z, z * .5 * (1 - .05 * Math.sin(t * 2.4))); } else if (st.leech) { blob(q, 0, .01, .33, .12, INK, .11, t * 1.3); blob(q, 0, .008, .305, .104, "#234a10", .11, t * 1.3); q.save(); q.scale(1, .36); for (let i = 0; i < 6; i++) { const a0 = t * 1.1 + i * TAU / 6, r0 = i % 2 ? .25 : .17; brush(q, curve((u) => { const a = a0 + u * 1.25, r = r0 * (1 - .35 * u); return [Math.cos(a) * r, .03 + Math.sin(a) * r]; }, 9), (u) => .042 * Math.sin(Math.PI * clamp(u * .9 + .08)), i % 3 ? "#7fc32e" : "#c9273c", i % 3 ? "#dcff8a" : "#ff9a94", .012); } q.restore(); } // 소용돌이치는 독
    if (st.ice) { const c = pic("plight-ice"); if (c) frost(q, c, 0, .66); else chunk(q, [[-.3, .02, .5, 1], [.31, .0, .46, 0]], 1); }
    if (st.toxin) moths(q, t, false); q.restore();
  }
  // 얼음 그림: 높은 결정은 말 뒤, 앞쪽 받침은 말 앞
  const frost = (q, im, a, b) => { const W = im.naturalWidth, H = im.naturalHeight, w = .98; q.drawImage(im, 0, a * H, W, (b - a) * H, -w / 2, .17 - w + a * w, w, (b - a) * w); };
  // 도우마의 얼음 그림을 말에 둘러 세움
  function chunk(q, list, a) { const im = CM.strike && CM.strike.tool && CM.strike.tool.lump(); if (!im) return; for (const [x, y, w, f] of list) { const h = w * im.height / im.width; q.save(); q.translate(x, y); if (f) q.scale(-1, 1); q.globalAlpha = a; q.drawImage(im, -w / 2, -h * .84, w, h); q.restore(); } }
  function front(q, k, x, y, R, st, t) {
    const e = sore(k); q.save(); q.translate(x, y); q.scale(R, R);
    if (st.leech) for (let i = 0; i < 5; i++) { const u = (t * .55 + i * .21) % 1, bx = Math.sin(i * 2.4) * .3, r = (.045 + .018 * (i % 2)) * Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 + e), by = .03 - u * .42; q.fillStyle = INK; q.beginPath(); q.arc(bx, by, r + .02, 0, TAU); q.fill(); q.fillStyle = "#9ecb28"; q.beginPath(); q.arc(bx, by, r, 0, TAU); q.fill(); q.fillStyle = "#efffb0"; q.beginPath(); q.arc(bx - r * .3, by - r * .35, r * .32, 0, TAU); q.fill(); } // 끓어오르는 독 방울
    if (st.web) { // 발밑에 들러붙은 거미줄 + 다리를 감은 실
      const g = .03 * Math.sin(t * 2) + e * .05, C = [0, -.2], far = [[-.5, -.02], [-.34, .13], [0, .18], [.34, .13], [.5, -.02], [.4, -.36], [-.4, -.36]]; far.forEach((p) => brush(q, curve((u) => [C[0] + (p[0] - C[0]) * u, C[1] + (p[1] - C[1]) * u + Math.sin(u * Math.PI) * (.035 + g)], 8), (u) => .005 + .006 * u, "#ffffff", null, .008));
      for (const r of [.38, .62, .86]) for (let i = 0; i < 4; i++) { const A = far[i], B = far[i + 1], a = [C[0] + (A[0] - C[0]) * r, C[1] + (A[1] - C[1]) * r], b = [C[0] + (B[0] - C[0]) * r, C[1] + (B[1] - C[1]) * r]; brush(q, curve((u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * .03 + .02], 7), () => .0055, "#ffffff", null, .007); }
      for (let i = 0; i < 5; i++) brush(q, curve((u) => [-.19 + .38 * u, -.1 - i * .06 + Math.sin(u * Math.PI) * .05 + (u - .5) * (i % 2 ? .07 : -.07)], 9), thin(.011), "#ffffff", "#ffb8c2", .008);
    }
    if (st.ice) { const c = pic("plight-ice"); chunk(q, [[.0, .07, .82, 0]], c ? .34 : .44); if (c) frost(q, c, .62, 1); else chunk(q, [[-.25, .1, .3, 0], [.24, .11, .33, 1]], 1); const u = (t * .7) % 1; for (let i = 0; i < 3; i++) { const z = Math.sin(Math.PI * ((u + i / 3) % 1)) ** 3 * .075, sx = [-.2, .16, .02][i], sy = [-.5, -.34, -.72][i]; q.fillStyle = "#fff"; q.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, r = j % 2 ? z * .18 : z; q.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } q.fill(); } }
    else if (st.nap) { // 보랏빛 꿈 안개가 어깨를 감고, 숨 쉴 때마다 콧방울이 부풀고, 꿈이 피어오름
      const puff = [[-.3, .03, .1], [-.16, .07, .115], [.02, .085, .12], [.19, .065, .11], [.32, .025, .09]]; for (const [m, c, dy] of [[1, INK, 0], [.86, "#4a3a9e", 0], [.74, "#8f7fe6", -.016], [.42, "#cfc2ff", -.036]]) puff.forEach(([x0, y0, r0], i) => { q.fillStyle = c; q.beginPath(); q.ellipse(x0 + Math.sin(t * .9 + i) * .02, y0 + dy + Math.sin(t * 1.4 + i * 1.7) * .012, r0 * m * 1.35, r0 * m * .66, 0, 0, TAU); q.fill(); });
      const r = .075 + .04 * Math.sin(t * 2.2); q.fillStyle = INK; q.beginPath(); q.arc(.14 + r, -.47, r + .016, 0, TAU); q.fill(); q.fillStyle = "#bfe9ff"; q.beginPath(); q.arc(.14 + r, -.47, r, 0, TAU); q.fill(); q.fillStyle = "#fff"; q.beginPath(); q.arc(.14 + r * .7, -.47 - r * .4, r * .3, 0, TAU); q.fill();
      for (let i = 0; i < 3; i++) { const u = (t * .32 + i / 3) % 1, s = .06 + .07 * u, zx = .26 + .2 * u + Math.sin(t * 2 + i * 2) * .025, zy = -.58 - .44 * u, a = clamp(Math.sin(u * Math.PI) * 2.2); q.save(); q.translate(zx, zy); q.rotate(.18); q.lineJoin = q.lineCap = "round"; q.globalAlpha = a; q.beginPath(); q.moveTo(-s, -s); q.lineTo(s, -s); q.lineTo(-s, s); q.lineTo(s, s); q.strokeStyle = INK; q.lineWidth = s * 1.1; q.stroke(); q.strokeStyle = "#d9ccff"; q.lineWidth = s * .52; q.stroke(); q.restore(); }
    }
    if (st.toxin) moths(q, t, true); q.restore();
  }
  // 갈매기: 날개를 편 채 머리 위를 작게 빙글빙글 돎(사용자 2027-01-02 「말 위를 빙글빙글 돌게하자. 작게해서. 돈 뺏어갈때만 모션을 취하고」). side < 0 = 말 뒤로 도는 반 바퀴, > 0 = 앞으로 도는 반 바퀴. 내려꽂히는 것은 scene.js 의 dive(at 에서 이어짐)
  let bird = null; const at = {};
  function gull(q, k, x, y, R, t, side) {
    const a = t * 1.9, near = Math.sin(a); if ((near < 0) !== (side < 0)) return;
    if (!bird) { bird = new Image(); bird.src = CM.stall.pic("gull"); } if (!bird.complete || !bird.naturalWidth) return; const cw = bird.naturalWidth / 4, ch = bird.naturalHeight, dir = -near, W = R * .5 * (1 + .14 * near), H = W * ch / cw, px = x + Math.cos(a) * R * .4, py = y - R * .86 + near * R * .13, turn = (Math.sign(dir) || 1) * Math.max(.4, Math.min(1, Math.abs(dir) * 1.7)); at[k] = [px, py];
    q.save(); q.fillStyle = "rgba(12,26,52,.2)"; q.beginPath(); q.ellipse(px, y + near * R * .1, R * .09, R * .035, 0, 0, TAU); q.fill(); q.translate(px, py); q.scale(-turn, 1); q.rotate(-.1); q.imageSmoothingQuality = "high"; q.drawImage(bird, cw, 0, cw, ch, -W / 2, -H / 2, W, H); q.restore();
  }
  const tilt = (st, t) => (st.ice ? { rot: 0, sq: 0 } : st.nap ? { rot: .24 + .04 * Math.sin(t * 2.2), sq: .22 + .2 * Math.sin(t * 2.2) } : null);
  // 다키의 띠: 가게를 가로질러 묶은 분홍 오비. s = 가게 그림 너비
  function sash(q, x, y, s, t) {
    q.save(); q.translate(x, y); q.scale(s, s); const v = .012 * Math.sin(t * 1.8); for (const d of [1, -1]) brush(q, curve((u) => [-.42 + .84 * u, d * (.17 - .34 * u) - .16 + Math.sin(u * Math.PI) * .05 + v], 12), () => .042, "#f0719f", "#ffe0ec", .016);
    for (const d of [1, -1]) { brush(q, curve((u) => [d * (.02 + .2 * u), -.11 + .28 * u + Math.sin(u * 5 + t * 2.4) * .03], 10), (u) => .03 + .02 * u, "#d84d84", "#ffc2d8", .016); q.save(); q.translate(0, -.14); q.scale(d, 1); q.fillStyle = INK; q.beginPath(); q.ellipse(.1, -.01, .115, .08, -.35, 0, TAU); q.fill(); q.fillStyle = "#f0719f"; q.beginPath(); q.ellipse(.1, -.01, .097, .062, -.35, 0, TAU); q.fill(); q.fillStyle = "#8f2452"; q.beginPath(); q.ellipse(.09, 0, .05, .028, -.35, 0, TAU); q.fill(); q.restore(); }
    q.fillStyle = INK; q.beginPath(); q.arc(0, -.14, .056, 0, TAU); q.fill(); q.fillStyle = "#ffe0ec"; q.beginPath(); q.arc(0, -.14, .039, 0, TAU); q.fill(); q.restore();
  }
  // 네즈코의 불꽃: 지키는 가게 둘레에 낮게 일렁임
  function flames(q, x, y, s, t) {
    q.save(); q.translate(x, y); q.scale(s, s); const F = [[-.43, -.05, .24, -1], [.43, -.05, .24, 1], [-.33, .04, .36, -1], [.33, .04, .36, 1], [-.17, .11, .3, -1], [.17, .11, .3, 1], [0, .14, .25, 1]].map(([fx, fy, h0, d], i) => { const h = h0 * (1 + .2 * Math.sin(t * 6 + i * 2.1)); return [curve((u) => [fx + d * (.05 * Math.sin(u * 3) - .1 * u * u) + Math.sin(t * 5 + i + u * 4) * .03 * u, fy - h * u], 10), h0]; });
    for (const [m, ink, c] of [[1, .02, INK], [1, 0, "#d61f6b"], [.62, 0, "#ff7fa6"], [.3, 0, "#fff0d8"]]) for (const [p, h0] of F) { const n = Math.max(3, Math.round(p.length * (.45 + .55 * m))); brush(q, p.slice(0, n), (u) => h0 * .27 * m * clamp(u * 4 + .45) * (1 - u) ** .8, c, null, ink); } q.restore();
  }
  // 막힌 까닭을 크게 한 번: ban 띠 · rule 의사봉 대신 붓으로 그은 X · lock 불꽃 · ice · nap · web · nopay · book. no = 못 함(붓으로 그은 X 가 덮침), 아니면 막아 냄
  function motif(q, m, x, y, S, t) {
    if (m === "ban") return sash(q, x, y - S * .4, S * 4.4, t); if (m === "lock") return flames(q, x, y - S * .2, S * 4, t); if (m === "ice" || m === "nap" || m === "web" || m === "nopay") { const st = { [m]: 1 }; back(q, -1, x, y + S * .4, S * 4.2, st, t); return front(q, -1, x, y + S * .4, S * 4.2, st, t); }
    if (m === "rule") { q.save(); q.translate(x, y - S * 1.1); q.scale(S, S); q.lineJoin = "round"; for (const [w, c] of [[.28, INK], [0, "#fff3cf"]]) { q.fillStyle = q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.rect(-1, -1.25, 2, 2.4); q.fill(); if (w) q.stroke(); } for (let i = 0; i < 4; i++) brush(q, curve((u) => [-.68 + 1.36 * u, -.8 + i * .42], 5), thin(.07), "#8a6a3a", null, 0); q.restore(); return; }
    if (m === "book") { q.save(); q.translate(x, y - S * 1.1); q.scale(S, S); for (const d of [-1, 1]) for (const [k, c] of [[1, INK], [.9, "#fff6dc"]]) { q.fillStyle = c; q.beginPath(); q.moveTo(0, -.75 * k); q.quadraticCurveTo(d * .9, -1.25 * k, d * 1.75 * k, -.85 * k); q.lineTo(d * 1.75 * k, .7 * k); q.quadraticCurveTo(d * .9, .35 * k, 0, .85 * k); q.fill(); } for (const d of [-1, 1]) for (let i = 0; i < 4; i++) brush(q, curve((u) => [d * (.25 + 1.2 * u), -.55 + i * .28 - Math.sin(u * Math.PI) * .16], 7), thin(.045), "#b98a3a", null, 0); q.restore(); }
  }
  // 막아 냄: 푸른 방패가 튀어나와 불꽃을 튕김
  function guard(q, x, y, S, h) { const im = pic("deny-guard"); if (!im) return; const g = h < 0 ? clamp(1 + h / .14) : 1 + .22 * Math.exp(-h * 9) * Math.cos(h * 30), w = S * 3.9 * g; if (g > 0) q.drawImage(im, x - w / 2, y - w / 2, w, w); }
  function cross(q, x, y, S, h, col) { const im = pic("deny-x"); if (im) { if (h < -.1) return; const u = clamp((h + .1) / .12), w = S * 4.1 * (1 + 1.5 * (1 - u) ** 2 + .1 * Math.exp(-Math.max(0, h) * 10) * Math.sin(h * 50)); q.save(); q.globalAlpha = u; q.translate(x, y); q.rotate((1 - u) * -.35); q.drawImage(im, -w / 2, -w / 2, w, w); q.restore(); return; }
     q.save(); q.translate(x, y); q.scale(S, S); [[-1, 0], [1, .09]].forEach(([d, at]) => { const g = clamp((h - at) / .09); if (g <= 0) return; brush(q, curve((u) => [d * (-1.75 + 3.5 * u * g), -1.45 + 2.9 * u * g + Math.sin(u * 3) * .12], 16), (u) => .34 * clamp(u * 7 + .25) * (1 - u) ** .55 * (1 + .12 * Math.sin(u * 23)), col[0], col[1], .09); }); q.restore(); }
  let warm = 0; // 처음 쓸 때 늦지 않게 미리 받기(캡슐은 용원에만)
  const of = (s, k) => { if (!warm && s && s.map) { warm = 1; ["deny-x", "deny-guard", "plight-ice", "plight-nopay", "plight-toxin", "plight-leech", "bus-stop", "gull-dive", "gull-feathers", "trap-back", "trap-front", "trap-splash"].forEach(pic); } const p = s && s.players[k]; if (!p || !p.alive) return null; const o = { nap: p.nap, ice: p.ice, web: p.web, leech: p.leech, toxin: p.toxin, nopay: p.nopay, gull: s.gull && s.gull.on === k }; return Object.values(o).some(Boolean) ? o : null; };
  CM.plight = { back, front, gull, at, tilt, sash, flames, motif, cross, guard, pic, kick, of };
})(globalThis);
