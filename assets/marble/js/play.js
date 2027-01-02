/**
 * CREW MARBLE — 용원 미니게임의 화면: 놀이 정해지기(reel · spin) · 놀이(html · run) · 결과(result) · 구슬(marbles). 놀이의 이름과 셈은 games.js, 규칙은 yongwon.js, 무대와 효과는 play-stage.js, 모양은 css/play.css
 *   사용자 2027-01-02 「미니게임도 좀더 정교하게 만들고. 미니게임은 고르는게 아니고 랜덤으로 정해지게 해줘」 → 화면 전체를 쓰고, 놀이는 규칙이 뽑아(yongwon.js) 네 장이 돌다 멈추는 것으로 보여 줌. 사용자 2027-01-02 「미니게임 별로 진행하는 방식은 다르지? 손맛이 있게해줘」 「순간 승부도 게임성 있게 개선해봐」 → 놀이마다 손놀림이 다름: 기와 꾹 눌렀다 떼기 · 순간 승부 톡 · 홈런 옆으로 밀기 · 펀치 당겼다 놓기. 길어도 10초 안
 *   RUN.{놀이}(X, o) — X 무대, o = { seed 모두 같은 난수 씨, snd, me · foe 나와 상대 { char, seat }, ease(값) 놀이 성공 폭, end(값) } → 손놀림을 받는 것: 함수면 누르는 순간 부름, 아니면 { down(), move(dx, dy, fx) 누른 곳에서 움직인 만큼과 마지막 90ms 에 옆으로 움직인 만큼(무대 단위), up(), cancel(), key(눌림) }. end 는 한 번만. 「시작」 전(X.on 이 아님)에는 가만히 서 있는 모습
 *   창이 사라지면(시간이 지나 저절로 넘어감) 조용히 그만둠
 */
(function (root) {
  const CM = root.CM, A = CM.assets, E = CM.economy, G0 = CM.games.GAMES, S0 = CM.playStage, { clamp, mix, out, pop, pic } = S0, ART = ["fist", "tile", "tile-half", "glove", "punchball", "bat", "sword", "bat-ready", "bat-hit", "sword-ready", "sword-cut", "pitching-machine", "hit-tile", "hit-bat", "hit-punch", "hit-slash", "punch-head", "tile-bits", "kiwa-block", "duel/sword"], esc = CM.cards.esc, LIMIT = 5000, rnd = (seed) => CM.engine.rng(seed), r1 = (v) => Math.round(v * 10) / 10;
  const marbles = (n, all = CM.victory.goal()) => all > 7 ? `<span class="mbs mbs--n" role="img" aria-label="구슬 ${n}개, ${all}개면 승리"><u class="mb is-on"></u>${n}<small>/${all}</small></span>` : `<span class="mbs" role="img" aria-label="구슬 ${n}개">${Array.from({ length: Math.max(all, n) }, (_, i) => `<u class="mb${i < n ? " is-on" : ""}"></u>`).join("")}</span>`;
  let quietHand = false; const buzz = (v) => { try { if (!quietHand && navigator.vibrate) navigator.vibrate(v); } catch (e) {} };
  const word = (p) => (p >= 97 ? "완벽!" : p >= 85 ? "훌륭해요!" : p >= 60 ? "좋아요!" : "아쉬워요!"); // p = 100 점 만점
  // 방망이 · 칼을 쥔 내 두 손(그림 한 장). x · y 는 쥔 곳이 놓일 자리, a 기울기. GRIP = [그림 안에서 쥔 곳 가로 · 세로(0~1), 그릴 너비]
  const GRIP = { "bat-ready": [.49, .745, 257], "bat-hit": [.263, .35, 300], "sword-ready": [.551, .755, 194], "sword-cut": [.347, .19, 280] };
  const grip = (X, name, x, y, a, { tint, k = 1 } = {}) => { const i = X.art(name); if (!i) return false; const q = X.q, [gx, gy, w] = GRIP[name], h = w * i.naturalHeight / i.naturalWidth; q.save(); q.translate(x, y); q.rotate(a); q.scale(k, k); q.drawImage(tint ? X.tint(i, tint) : i, -w * gx, -h * gy, w, h); q.restore(); return true; };
  const TITLE = [[220, "번개 검객!"], [280, "바람 검객!"], [350, "재빠른 검객!"], [450, "동네 검객!"], [1e9, "거북이 검객"]]; // 순간 승부의 칭호: 반응 시간(ms)이 여기까지면
  const LOOK = { kiwa: { bg: "play/bg-kiwa.webp", sky: ["#ffe9c4", "#f7c98a"] }, duel: { bg: "play/bg-duel.webp", sky: ["#2b2354", "#f3a35c"] }, homer: { bg: "play/bg-homer.webp", sky: ["#7cc6f5", "#dff3ff"] }, punch: { bg: "play/bg-punch.webp", sky: ["#1b2c5e", "#4a3b8f"] } };

  // 내 손. 그림(play/, 오리기 scripts/marble/playart.py)을 아직 못 받았을 때는 코드로 그린 손. 주먹: x · y 는 마디 끝(맨 아래), glow 힘이 찼을 때 · red 못 깨고 얼얼함
  function fist(X, x, y, sx = 1, sy = 1, { glow, red = 0 } = {}) {
    const q = X.q, art = X.art("fist"); q.save(); q.translate(x, y); q.scale(sx * 1.24, sy * 1.24); if (glow > .02) { const a0 = q.globalAlpha; q.globalAlpha = a0 * glow; const g = q.createRadialGradient(0, -22, 8, 0, -22, 62); g.addColorStop(0, "#ffd23ecc"); g.addColorStop(1, "#ffd23e00"); q.fillStyle = g; q.fillRect(-70, -90, 140, 140); q.globalAlpha = a0; }
    if (art) { const w = 72, h = w * art.naturalHeight / art.naturalWidth; q.drawImage(art, -w * .566, -h, w, h); }
    else {
      X.shape((c) => { c.moveTo(-13, -62); c.lineTo(-15, -36); c.lineTo(15, -36); c.lineTo(13, -62); c.closePath(); }, X.grad(-15, 0, 15, 0, [0, "#ffe3cb"], [.6, "#f5c19c"], [1, "#cf8f69"]), 2.4);
      X.shape((c) => { c.moveTo(-20, -240); c.lineTo(-29, -66); c.quadraticCurveTo(0, -54, 29, -66); c.lineTo(20, -240); c.closePath(); }, X.grad(-29, 0, 29, 0, [0, "#ffffff"], [.55, "#eef2fb"], [1, "#b4bfd8"]), 2.6); q.strokeStyle = "#8c9abb"; q.lineWidth = 2; q.beginPath(); q.moveTo(-28, -75); q.quadraticCurveTo(0, -63, 28, -75); q.moveTo(8, -72); q.quadraticCurveTo(3, -105, 9, -140); q.moveTo(-9, -72); q.quadraticCurveTo(-14, -95, -10, -118); q.stroke();
      X.shape((c) => { c.moveTo(-21, -38); c.quadraticCurveTo(-26, -20, -23, -7); c.quadraticCurveTo(-21, 1, -12, 0); c.lineTo(13, 0); c.quadraticCurveTo(22, 0, 24, -8); c.quadraticCurveTo(26, -22, 20, -38); c.quadraticCurveTo(0, -46, -21, -38); c.closePath(); }, X.ball(-4, -22, 34, [0, "#fff0e0"], [.5, "#f9cba6"], [1, "#c9835c"]), 2.6);
      q.strokeStyle = "#9c5a3c"; q.lineWidth = 1.8; q.beginPath(); [-11.5, 0, 11.5].forEach((d) => { q.moveTo(d, -1); q.quadraticCurveTo(d + 1, -8, d * .9, -14); }); q.stroke(); q.strokeStyle = "#ffffffb0"; q.beginPath(); [-17, -6, 6, 17].forEach((d) => { q.moveTo(d - 3, -15); q.quadraticCurveTo(d, -18, d + 3, -15); }); q.stroke();
      X.shape((c) => { c.moveTo(-21, -33); c.quadraticCurveTo(-31, -24, -27, -13); c.quadraticCurveTo(-22, -7, -16, -12); c.quadraticCurveTo(-15, -24, -21, -33); c.closePath(); }, "#f6c39e", 2);
    }
    if (red > .02) { q.strokeStyle = "#ff3d2e"; q.globalAlpha = Math.min(1, red * 2); q.lineWidth = 3; q.lineCap = "round"; [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => { const a = -.5 + i * .5; q.beginPath(); q.moveTo(s * (32 + Math.cos(a) * 2), -20 + Math.sin(a) * 16); q.lineTo(s * (42 + Math.cos(a) * 5), -20 + Math.sin(a) * 27); q.stroke(); })); } q.restore();
  }
  // 글러브(등 쪽에서 봄): x · y 는 가운데, z 크기
  function glove(X, x, y, a, z, glow) {
    const q = X.q, art = X.art("glove"); q.save(); q.translate(x, y); q.rotate(a); q.scale(z, z); if (glow > .02) { const a0 = q.globalAlpha; q.globalAlpha = a0 * glow; const g = q.createRadialGradient(0, 0, 20, 0, 0, 74); g.addColorStop(0, "#ffd23ed0"); g.addColorStop(1, "#ffd23e00"); q.fillStyle = g; q.fillRect(-80, -80, 160, 160); q.globalAlpha = a0; }
    if (art) { const w = 84, h = w * art.naturalHeight / art.naturalWidth; q.drawImage(art, -w / 2, -42, w, h); return q.restore(); }
    X.shape((c) => { c.moveTo(-15, 50); c.lineTo(-22, 190); c.lineTo(28, 190); c.lineTo(17, 50); c.closePath(); }, X.grad(-20, 0, 24, 0, [0, "#ffe3cb"], [.6, "#f3bd97"], [1, "#c98a63"]), 2.6); X.shape((c) => c.roundRect(-23, 30, 47, 30, 6), X.grad(-23, 0, 24, 0, [0, "#ffffff"], [.6, "#e7ecf7"], [1, "#a9b4cc"]), 2.6); q.fillStyle = "#c02029"; q.fillRect(-21, 41, 43, 6);
    X.shape((c) => { c.moveTo(-24, 33); c.bezierCurveTo(-40, 10, -37, -32, -12, -39); c.bezierCurveTo(10, -46, 36, -36, 36, -6); c.bezierCurveTo(36, 14, 30, 26, 25, 34); c.quadraticCurveTo(0, 40, -24, 33); c.closePath(); }, X.ball(0, -6, 44, [0, "#ff9a86"], [.4, "#e5352f"], [.8, "#b31a26"], [1, "#7b0f1c"]), 3); X.shape((c) => { c.moveTo(-27, 18); c.bezierCurveTo(-48, 10, -50, -17, -36, -20); c.bezierCurveTo(-25, -21, -23, -8, -21, 4); c.quadraticCurveTo(-21, 14, -27, 18); c.closePath(); }, X.ball(-36, -4, 20, [0, "#ff8a76"], [.5, "#dd2f2c"], [1, "#8f1420"]), 2.6);
    q.strokeStyle = "#7b0f1ca0"; q.lineWidth = 2; q.beginPath(); q.moveTo(-14, -24); q.quadraticCurveTo(8, -32, 29, -18); q.stroke(); q.fillStyle = "#ffffff95"; q.beginPath(); q.ellipse(6, -27, 15, 4.5, .1, 0, 7); q.fill(); q.restore();
  }
  // 나무 칼: x · y 는 쥔 곳, a 기울기
  function sword(X, x, y, a, tint) {
    const q = X.q, art = !tint && X.art("sword"); q.save(); q.translate(x, y); q.rotate(a); if (art) { const w = 84, h = 1.3 * w * art.naturalHeight / art.naturalWidth; q.drawImage(art, -14, -h / 2, w, h); return q.restore(); }
    X.shape((c) => { c.moveTo(-12, -2.6); c.lineTo(14, -2.6); c.quadraticCurveTo(44, -5, 68, -10); c.lineTo(70, -6.5); c.quadraticCurveTo(44, 1.5, 14, 3); c.lineTo(-12, 3); c.closePath(); }, tint || X.grad(0, -8, 0, 4, [0, "#e9b679"], [.5, "#b9793c"], [1, "#7c4a1e"]), tint ? 1 : 1.9); if (!tint) { X.shape((c) => c.roundRect(11, -5, 4, 10.5, 2), "#5d3615", 1.5); q.fillStyle = "#2a3c6e"; q.fillRect(-10, -1.9, 19, 4.2); } q.restore();
  }

  const tell = (X, t, x, y, k = 1) => X.say(t, x, y, 22 * k, "#fff", 1 + Math.sin(X.i / 130) * .04, clamp(X.t / 300)); // 아직 손을 대지 않았을 때
  // 맞는 순간의 크기: 잘했을 때만 크게 터짐(60 아래 둔하게 멈칫만 · 60~85 절반 · 85 부터 모두). p = 100 점 만점
  const boom = (X, p, x, y, size, art, flat) => { const g = p >= 85 ? 1 : p >= 60 ? .5 : 0; X.stop(g ? 60 + p * .9 * g + 20 * g : 45); X.shake(3 + 11 * g); X.punch(1.04 + .18 * g); X.star(x, y, g ? size : size * .7, art); if (!g) return; X.dark(x, y, .35 + .4 * g, 340); X.ring(x, y, 60 + p * g, ...(flat ? [flat, "#fff3c4"] : [])); X.flash(.1 + .35 * g); if (g === 1) X.lines(x, y, 400, "#ffe9a0"); };
  const SLIP = 120; // 순간 승부에서 한 번 속은 벌(ms)
  const RUN = {
    // 기와 격파: 내 주먹이 위에서 기다리다가, 누르는 순간 내리꽂힘. 힘만큼 위에서부터 한 장씩 뚫고 내려감(사용자 2027-01-02 「격파는 캐릭터 나올 필요없을 것 같은데. 오히려 손이 나와야 재밌지」)
    kiwa(X, o) {
      const { q, W } = X, cx = W / 2, N = 10, P = 7.5, HW = Math.min(104, W * .29), BED = 163, top = (i) => BED - (N - i) * P, RISE = 1150, FALL = 700, PRE = 70, HIT = 125, GAP = 52, r = rnd(o.seed + 7), jag = Array.from({ length: N }, () => [r() * 10 - 5, r() * 8 - 4, r() * 10 - 5, r()]), shard = ["#9aa8bb", "#5d6c83", "#39445a", "#b98b6a", "#d8b08a"]; let hit = null, v = 0, n = 0, broke = 0, p = 0, held = 0, lit = 0, hint = 0, shine = 0, down = false, soft = false, sting = false, arm = null; const at = [], force = (ms) => { const u = ms % (RISE + FALL); return u < RISE ? Math.pow(u / RISE, 1.6) : 1 - (u - RISE) / FALL; }, strike = (w) => { p = w; hit = X.t || 1; held = 0; v = o.ease(Math.max(1, r1(p * 100))); n = CM.games.tiles(v); o.snd("swing", .7, .9); o.end(v, HIT + n * GAP + 1450); };
      // 기와 한 장(side 0) 또는 갈라진 반쪽(-1 왼쪽 · 1 오른쪽). 바깥 끝을 축으로 안쪽이 내려앉음
      const slab = (i, side, a = 0, dx = 0, dy = 0) => {
        const T = P + 2.4, B = 11, J = jag[i], y = top(i) + P; q.save(); q.translate(cx + side * HW + dx, y + dy); q.rotate(-side * a); q.translate(-side * HW, 0); const art = X.art(side ? "tile-half" : "tile");
        if (art) { const w = side ? HW : HW * 2, h = w * art.naturalHeight / art.naturalWidth * .62; if (side < 0) q.scale(-1, 1); q.drawImage(art, side ? 0 : -HW, -h + 2, w, h); return q.restore(); }
        const bow = (u) => -B * (1 - u * u) * .5, l = side > 0 ? J[0] : -HW, e = side < 0 ? J[0] : HW, arc = (k, c) => q.quadraticCurveTo((l + e) / 2, 2 * bow((l + e) / 2 / HW) - (bow(l / HW) + bow(e / HW)) / 2 - c, k, bow(k / HW) - c);
        X.shape((p) => { p.moveTo(l, bow(l / HW) - T); arc(e, T); if (side < 0) { p.lineTo(J[1], bow(0) - T * .6); p.lineTo(J[2], bow(0) - T * .3); } p.lineTo(e, bow(e / HW)); arc(l, 0); if (side > 0) { p.lineTo(J[2], bow(0) - T * .3); p.lineTo(J[1], bow(0) - T * .6); } p.closePath(); }, X.grad(0, -B / 2 - T, 0, 1, [0, "#a3b1c4"], [.22, "#66758c"], [.6, "#434f65"], [1, "#272f40"]), 1.8);
        q.strokeStyle = "#e9f1fb90"; q.lineWidth = 1.3; q.beginPath(); q.moveTo(l + 5, bow((l + 5) / HW) - T + 2.3); arc(e - 5, T - 2.3); q.stroke();
        if (side) { q.strokeStyle = "#c89a76"; q.lineWidth = 3; q.beginPath(); q.moveTo(J[0] + side, bow(0) - T + 2); q.lineTo(J[1] + side * 1.6, bow(0) - T * .6); q.lineTo(J[2] + side * 1.6, bow(0) - 2); q.stroke(); } q.restore();
      };
      const block = (bx) => { X.shade(bx, 184, 24); const art = X.art("kiwa-block"); if (art) { return q.drawImage(art, bx - 23, BED - 3, 46, 188 - BED); } X.shape((p) => p.roundRect(bx - 17, BED, 34, 20, 2), X.grad(0, BED, 0, 184, [0, "#d9d2c6"], [1, "#9c9284"]), 2); q.fillStyle = "#0000001f"; q.fillRect(bx - 16, BED + 6, 32, 6); };
      const close = Math.min(HW - 24, 78);
      return (X.run({
        scene(dt) {
          if (hit == null && X.on) { p = held ? force(X.t - held) : 0; const s = Math.floor(p * 6); if (s > lit) { o.snd("tick", .35, .7 + s * .14); buzz(8); } lit = s; if (held && X.t - held > 5600) strike(p); else if (!held && X.t > LIMIT + 1000) { hit = -1; soft = true; o.snd("bad", .4); setTimeout(() => o.end(0), 700); } }
          const k = hit > 0 ? X.t - hit : 0, all = n === N, c = p, deep = down ? Math.min(n, (k - HIT) / GAP) : 0, rest = top(0) + deep * P + (all && deep >= N ? 6 : 0);
          // 주먹 끝의 높이: 힘이 모일수록 높이 들고 떨림 → 당겼다가 → 꽂힘 → 뚫고 내려감(다 못 깨면 튕겨 나옴)
          let fy, sy = 1, sx = 1, tx = 0, end = false; if (!hit || hit < 0) { fy = 68 - 20 * c + Math.sin(X.i / 260) * 1.5 * (held ? 0 : 1); if (held) { tx = Math.sin(X.i / 11) * 2.6 * c * c; sx = 1 + .06 * c; if (c > .55 && Math.random() < dt * .03 * c) X.bits(cx + (Math.random() - .5) * HW * 1.5, top(0), 1, shard, { a: -1.57, fan: .6, v: .35, g: -60, l: .7, r: .7 }); } } else if (k < PRE) { fy = mix(48, 30, out(k / PRE)); sy = .94; sx = 1.05; } else if (k < HIT) { const u = (k - PRE) / (HIT - PRE); fy = mix(30, top(0), u * u); sy = 1.14; sx = .94; } else { const s = k - HIT - n * GAP; end = s >= 0; fy = rest - (end && !all ? Math.abs(Math.sin(clamp(s / 260) * Math.PI)) * 16 + 3 * clamp(s / 260) : 0) - (all ? 0 : 0); const b = Math.exp(-(k - HIT) / 70); sy = 1 - .1 * b; sx = 1 + .12 * b; if (end && !all) tx = Math.sin(s / 16) * 2.4 * Math.exp(-s / 260); }
          block(cx - close); block(cx + close); X.shade(cx, 185, HW, .7);
          if (k >= HIT && !down) {
            down = true; o.hush(420); X.look(1, cx); boom(X, v, cx, top(0) + 2, 26 + v * .22, "hit-tile", .34); X.kick(0, 6 + v / 5); o.snd("bash", .55 + v / 200); buzz(n ? [45, 25, ...Array.from({ length: n * 2 - 1 }, (_, i) => (i % 2 ? GAP - 18 : 18)), 40] : 60);
          }
          while (down && broke < n && k - HIT >= broke * GAP) { const y = top(broke); at[broke] = X.t; X.bits(cx, y, 12, shard, { art: "tile-bits", v: 1.1 + v / 200, floor: 186, l: 1.4, r: 1.25 }); X.puff(cx, y + 4, 3, "#cfc6b6", { w: 30 }); X.kick(0, 4 + broke * .5); o.snd("tile", .55 + broke * .04, .86 + broke * .05); broke++; if (broke === N) { X.stop(80); X.slowmo(.35, 420); X.shake(14); X.kick(0, 16); X.flash(.3); X.puff(cx, 180, 18, "#e2d3b8", { w: 90, v: 150 }); X.bits(cx, 150, 26, shard, { art: "tile-bits", v: 1.5, floor: 186, l: 1.8, r: 1.6 }); X.ring(cx, 182, 170, .2, "#fff3c4"); o.snd("crumble", .9); } }
          if (end && !all && !sting) { sting = true; X.kick(0, -7); o.snd("thud", .55, 1.2); X.puff(cx, top(n), 3, "#cfc6b6", { w: 20 }); }
          const back = () => { const jolt = down && broke < 2 ? X.jolt() : 0; q.save(); q.translate(jolt, 0); paint(); q.restore(); }, paint = () => { for (let i = N - 1; i >= 0; i--) { if (i >= broke) { slab(i, 0, 0, 0, down && i === broke ? Math.abs(Math.sin((k - HIT) / 26)) * 2 * Math.exp(-(k - HIT) / 160) : 0); continue; } const u = (X.t - at[i]) / 200, b = u < 1 ? out(u) : 1 - Math.sin(clamp((u - 1) * 1.6) * Math.PI) * .1, lean = all ? .2 + jag[i][3] * .05 : .05 + .012 * (n - i); [-1, 1].forEach((s) => slab(i, s, lean * b, s * b * (all ? 17 + jag[i][3] * 8 : 7 + (n - i) * 1.5 + jag[i][3] * 5), all ? 0 : -1)); } };
          back(); if (!down && !soft) { const s = hit > 0 ? .5 + .5 * clamp(k / HIT) : .4 + .25 * c; q.globalAlpha = s; X.shade(cx, top(0) - 4, 15 + 9 * s); q.globalAlpha = 1; } // 주먹 그림자
          arm = () => { if (hit > 0 && k >= PRE && k < HIT) [3, 2, 1].forEach((g) => { q.globalAlpha = .16; fist(X, cx, fy - g * 13, 1, 1.1); q.globalAlpha = 1; });
          shine = mix(shine, !soft && ((held && c > .8) || (hit > 0 && v > 84 && !down)) ? 1 : 0, .16); fist(X, cx + tx, fy, sx, sy, { glow: shine, red: end && !all ? .5 * Math.abs(Math.sin((k - HIT) / 120)) * Math.exp(-(k - HIT - n * GAP) / 500) : 0 }); };
          if (X.on && !hit) X.look(1 + .1 * c, cx, 104, .03);
        },
        front() { arm(); },
        ui() {
          // 힘 막대: 누르고 있는 동안 차올랐다가 넘치면 빠짐. 오른쪽 끝이 가장 셈
          const gw = Math.min(W * .62, 300), gx = cx - gw / 2, gy = 188; if (X.on) {
            X.shape((p) => p.roundRect(gx - 5, gy - 5, gw + 10, 17, 8.5), "#12204a", 1.6); q.save(); q.beginPath(); q.roundRect(gx, gy, gw, 7, 3.5); q.clip(); q.fillStyle = X.grad(gx, 0, gx + gw, 0, [0, "#3f7fe0"], [.4, "#5fc6c0"], [.68, "#ffd23e"], [.86, "#ff8a2a"], [.94, "#ff3b3b"], [1, "#ff3b3b"]); q.globalAlpha = .28; q.fillRect(gx, gy, gw, 7); q.globalAlpha = 1; const f = hit > 0 ? v / 100 : p; q.fillRect(gx, gy, gw * f, 7); q.fillStyle = "#ffffff59"; q.fillRect(gx, gy, gw * f, 2.5); q.restore(); q.fillStyle = "#fff"; q.fillRect(gx + gw * .945, gy - 2, 1.6, 11);
            const m = gx + gw * f, done = hit > 0, z = done ? 1 + .6 * (1 - out((X.t - hit) / 200)) : 1; q.save(); q.translate(m, gy + 3.5); q.scale(z, z); X.shape((p) => { p.moveTo(-7, -16); p.lineTo(7, -16); p.lineTo(7, -11); p.lineTo(2.2, -5); p.lineTo(2.2, 7); p.lineTo(-2.2, 7); p.lineTo(-2.2, -5); p.lineTo(-7, -11); p.closePath(); }, X.grad(0, -16, 0, 7, [0, "#ffffff"], [1, done ? "#ffd23e" : "#cfe0ff"]), 1.8); q.restore();
          }
          if (down) X.verdict(word(v), n ? `${n}장!` : "0장", cx + Math.min(W * .29, 150), 62, X.t - hit - HIT - n * GAP - 60, v >= 85, W < 390 ? 36 : 46);
          if (soft) X.say("시간이 지났어요!", cx, 110, 28); else if (X.on && !hit && !held) tell(X, hint && X.t - hint < 900 ? "더 꾹 눌러요!" : "꾹 눌러요!", cx, 138); else if (X.on && !hit) tell(X, "꽉 차면 떼요!", cx + Math.min(W * .3, 150), 62);
        },
      }), { down() { if (hit == null && !held) { held = X.now() || 1; o.hush(5200); o.snd("press", .4); } }, up() { if (!held || hit != null) return; const ms = X.now() - held; if (ms < 130) { held = 0; hint = X.t; o.hush(0); return; } strike(force(ms)); }, cancel() { held = 0; o.hush(0); }, key(on) { this[on ? "down" : "up"](); } });
    },

    // 순간 승부: 해 질 녘 부두, 내 손에 쥔 나무 칼 너머로 상대가 서 있음. 노란 느낌표가 뜨는 순간 벰. 그 전에 가짜 신호(파란 물음표 · 상대의 헛걸음)가 0~2번 섞임(games.js 의 cues). 먼저 누르면 실패
    duel(X, o) {
      const { q, W } = X, CUES = CM.games.cues(o.seed), FAKE = CM.games.FAKE, WAIT = CUES[CUES.length - 1].t, C = W / 2, G = 180, TALL = 124, CUT = 240, FALL = 640; let shown = 0, hit = null, v = 0, late = false, beat = 0, thump = 0, fell = false, split = false, bam = false, next = 0, sham = null, fooled = false, land = false, drop = false, calmed = false, slip = 0;
      const leaf = Array.from({ length: 13 }, () => [Math.random() * W, Math.random() * 170, .5 + Math.random(), Math.random() * 6, ["#e8542f", "#f4a13a", "#c93a3a"][Math.floor(Math.random() * 3)]]);
      const stand = (p, ...a) => X.foil(o.foe, p, ...a) || X.man(o.foe, ...a);
      // 내 두 손과 칼(오른손잡이): u 0 왼쪽 아래에서 겨눔 → 1 오른쪽 아래로 다 벰
      const mine = (u, dx = 0, dy = 0, tint) => { if (X.art("sword-ready") && X.art("sword-cut")) { const x = C - Math.max(95, Math.min(112, C - 60)) + dx + Math.sin(u * Math.PI) * 18, y = mix(160, 128, u) - Math.sin(u * Math.PI) * 14 + dy; return u < .5 ? grip(X, "sword-ready", x, y, u * 1.43, { tint, k: 1 + .12 * u }) : grip(X, "sword-cut", x - 30 * u, y, (u - 1) * 1.43, { tint, k: .88 + .12 * u }); } const x = mix(C + 92, C - 118, u) + dx, y = mix(180, 164, u) - Math.sin(u * Math.PI) * 34 + dy, a = mix(-2.06, -3.62, u); q.save(); q.translate(x, y); q.scale(2.05, 2.05); sword(X, 0, 0, a, tint); q.restore(); const c = Math.cos(a), s = Math.sin(a); [-19, 7].forEach((d) => { const hx = x + c * d, hy = y + s * d; if (tint) { q.strokeStyle = tint; q.lineWidth = 26; q.lineCap = "round"; q.beginPath(); q.moveTo(hx, hy); q.lineTo(hx + 44 + d, 250); q.stroke(); return X.shape((p) => p.arc(hx, hy, 14, 0, 7), tint, 0); } X.arm(o.me, hx + 4, hy + 5, hx + 46 + d, 252, 24); X.fist(hx, hy, 13.5); q.strokeStyle = "#9c5a3c"; q.lineWidth = 1.6; q.beginPath(); [-5, 0, 5].forEach((k) => { q.moveTo(hx + c * k - s * 2, hy + s * k + c * 2); q.lineTo(hx + c * k - s * -9, hy + s * k + c * -9); }); q.stroke(); }); };
      // 신호: 진짜는 노란 별에 빨간 느낌표, 가짜는 둥근 파란 바탕에 흰 물음표(색을 가리기 어려워도 모양으로 앎)
      const sign = (u, fake, a) => {
        const z = (u < 90 ? 2 - out(u / 90) : 1 + Math.sin(u / 45) * .03) * .84; q.save(); q.globalAlpha = a; q.translate(C + Math.min(116, W * .32), 72); q.scale(z, z); q.rotate(-.08); if (fake) { X.shape((p) => p.ellipse(0, 0, 58, 50, 0, 0, 7), "#4f8fe8", 3); q.restore(); return X.say("?", C + Math.min(116, W * .32), 72, 66 * z, "#fff", 1, a); }
        X.shape((p) => { for (let i = 0; i < 28; i++) { const b = i / 28 * 6.2832, m = i % 2 ? 42 : 62 + (i % 3) * 7; p.lineTo(Math.cos(b) * m * 1.05, Math.sin(b) * m * .86); } p.closePath(); }, "#ffd23e", 3); X.shape((p) => { p.moveTo(-11, -38); p.lineTo(11, -38); p.lineTo(5.5, 11); p.lineTo(-5.5, 11); p.closePath(); }, "#e5202f", 3); X.shape((p) => p.arc(0, 25, 8, 0, 7), "#e5202f", 3); q.restore();
      };
      return (X.run({
        scene(dt) {
          const t = X.t, k = hit ? t - hit : 0, win = v > 0 && v <= 450;
          if (X.on && !calmed) { calmed = true; o.hush(WAIT + 5000); } if (hit && calmed !== 2) { calmed = 2; o.hush(v ? CUT + 200 : 300); }
          if (X.on && !hit) { X.look(1 + .16 * clamp(t / 3400), C, 112, .02); if (!shown && CUES[next].fake && t >= CUES[next].t) { sham = CUES[next++]; o.snd("swing", .5, 1.5); X.punch(1.035); X.kick(0, -3); buzz(12); } if (!shown && t >= beat) { beat = t + Math.max(420, 900 - t * .16); thump = t; X.punch(1.018); o.snd("heart", .5 + Math.min(.4, t / 9000)); } }
          // 벤 순간: 세상이 두 색만 남음
          if (v && k < CUT) {
            if (k > CUT - 90) X.keep = true; q.fillStyle = X.grad(0, X.top, 0, 200, [0, "#b3142a"], [1, "#ea4a2c"]); q.fillRect(-60, X.top - 60, W + 120, 320 - X.top); q.fillStyle = "#ffe9b8"; q.beginPath(); q.arc(C, 92, 72, 0, 7); q.fill(); q.fillStyle = "#1a1020"; q.fillRect(-60, G - 3, W + 120, 60);
            stand("ready", C, G, TALL, { tint: "#1a1020", air: 1, r: -.06 }); const u = out(k / 110); mine(u, 0, 0, "#1a1020");
            const x1 = -20, x2 = mix(-20, W + 30, u), y = (x) => 82 + (x / W) * 44, th = 11 * (1 - k / CUT) + 2, ink = X.art("hit-slash"); if (ink) { const L = Math.hypot(W + 60, 46), h = L * ink.naturalHeight / ink.naturalWidth * (.36 + .34 * (1 - k / CUT)), z = ink.naturalWidth; q.save(); q.translate(-30, y(-30)); q.rotate(Math.atan2(44, W)); q.drawImage(ink, 0, 0, z * u, ink.naturalHeight, 0, -h / 2, L * u, h); q.restore(); return; } q.fillStyle = "#fff"; q.beginPath(); q.moveTo(x1, y(x1)); q.quadraticCurveTo((x1 + x2) / 2, y((x1 + x2) / 2) - th, x2, y(x2)); q.quadraticCurveTo((x1 + x2) / 2, y((x1 + x2) / 2) + th, x1, y(x1)); q.fill(); return;
          }
          if (v && !split) { split = true; X.split(82, 126, 16, 430); o.snd("slash", .45, 1.35); }
          const calm = Math.sin(X.i / 300) * .012, ms = shown && !hit ? performance.now() - shown : 0, hop = ms ? Math.sin(clamp(ms / 180) * Math.PI) * 9 : 0, down = win ? clamp((k - FALL) / 340) : 0, feint = sham && !v ? Math.sin(clamp((t - sham.t) / FAKE) * Math.PI) : 0, lunge = late ? out(k / 130) : sham && sham.kind ? .42 * feint : 0, laugh = hit && !v && !late ? Math.abs(Math.sin(k / 110)) * 7 * (k > 260 ? 1 : 0) : 0;
          if (win && down > 0 && !fell) { fell = true; X.star(C, G - 62, 54, "hit-bat"); X.stop(100); X.shake(9); X.kick(-10, -4); X.dark(C, G - 60, .6); o.snd("bash", .95, 1.05); buzz([45, 40, 40]); }
          if (late && k > 110 && !bam) { bam = true; X.star(C, 110, 70, "hit-bat"); X.stop(80); X.shake(14); X.dark(C, 110, .8, 420); o.snd("bash", .8, .9); buzz(60); }
          const wob = v && !win ? Math.sin(k / 40) * .1 * Math.exp(-k / 400) : 0, size = TALL * (1 + .5 * lunge - .12 * down);
          // 맞으면 목검을 놓치고 뒤로 붕 떴다가 그 모습 그대로 엉덩방아. 목검은 따로 돌며 날아가 옆에 떨어짐
          const sit = down > .72 ? k - FALL - 245 : -1, e = sit < 0 ? 0 : Math.exp(-sit / 90) * Math.cos(sit / 32), fly = Math.sin(Math.min(1, down * 1.4) * Math.PI), daze = sit > 300 ? Math.sin((sit - 300) / 260) * .035 * clamp((sit - 300) / 300) : 0; if (sit >= 0 && !land) { land = true; o.snd("thud", .7); X.puff(C - 30, G - 2, 11, "#d8a488", { w: 50, v: 110 }); X.shake(6); }
          stand(down ? "fall" : "ready", C + (down && down < .1 ? X.jolt() : 0) - Math.min(1, down * 1.4) * 30, G + 26 * lunge, size, { sy: 1 - calm - .2 * e, dy: -hop - laugh - (sham && !sham.kind ? 5 * feint : 0) - fly * 34 + .09 * size * e + 12 * clamp(down * 1.4), r: down ? -.42 * out(down * 1.4) + daze : wob, sx: down ? 1 + .16 * Math.exp(-down * 9) + .14 * e : 1 });
          const wood = down && X.art("duel/sword"); if (wood) { const u = clamp((k - FALL) / 560), d = clamp((k - FALL - 560) / 190), h = 74, w = h * wood.naturalWidth / wood.naturalHeight, x = mix(C + 22, C + 74, u) + 7 * d; if (u === 1 && !drop) { drop = true; o.snd("thud", .3, 1.9); X.puff(x, G + 4, 3, "#d8a488", { w: 20 }); } X.shade(x, G + 5, 30 * u); q.save(); q.translate(x, mix(G - 62, G + 4, u * u) - Math.sin(u * Math.PI) * 46 - Math.sin(d * Math.PI) * 7); q.rotate(mix(.5, 1.5 + Math.PI * 2, u) + .05 * Math.sin(d * Math.PI)); q.drawImage(wood, -w / 2, -h / 2, w, h); q.restore(); }
          leaf.forEach((p) => { p[0] -= dt * .035 * p[2]; p[1] += dt * .018 * p[2]; p[3] += dt * .003; if (p[0] < -10) p[0] = W + 10; if (p[1] > 190) p[1] = X.top; q.save(); q.translate(p[0], p[1]); q.rotate(p[3]); q.scale(1, .4 + .6 * Math.abs(Math.sin(p[3] * 1.7))); q.fillStyle = p[4]; q.beginPath(); q.moveTo(-4 * p[2], 0); q.quadraticCurveTo(0, -4 * p[2], 5 * p[2], 0); q.quadraticCurveTo(0, 4 * p[2], -4 * p[2], 0); q.fill(); q.restore(); });
          // 기다리는 동안 둘레가 어두워지고, 심장 소리에 맞춰 조여 옴
          if (X.on && !hit && !shown) { const a = .5 * clamp(t / 2200) + .16 * Math.exp(-(t - thump) / 160), g = q.createRadialGradient(C, 112, 60, C, 112, W * .6); g.addColorStop(0, "#14061400"); g.addColorStop(1, `rgba(20,6,20,${a})`); q.fillStyle = g; q.fillRect(-60, X.top - 60, W + 120, 340); }
        },
        front() {
          const t = X.t, k = hit ? t - hit : 0; if (v && k < CUT) return; if (v) return mine(1, 0, 92 * out((k - CUT) / 420)); if (hit && !late) { const u = out(k / 130); return mine(u * .8, 0, 60 * clamp((k - 200) / 300) + Math.sin(k / 30) * 3 * Math.exp(-k / 200)); }
          const grip = X.on && !hit ? clamp(t / 2600) : 0; mine(late ? 0 : -.03 * grip, Math.sin(X.i / 13) * .9 * grip + 60 * clamp(k / 200), Math.sin(X.i / 420) * 2.5 + 50 * clamp(k / 200));
        },
        ui() {
          const t = X.t, k = hit ? t - hit : 0, bar = X.on ? 13 * out(t / 400) * (hit ? 1 - out((k - 300) / 300) : 1) : 0; if (bar > 0) { q.fillStyle = "#0a0714"; q.fillRect(0, X.top, W, bar); q.fillRect(0, 200 - bar, W, bar + 1); }
          if (X.on && !hit && !shown && t >= WAIT) { shown = performance.now(); o.snd("alert", .8); X.flash(.4); X.lines(C, 100, 420, "#fff2c8"); X.punch(1.1); X.kick(0, -6); }
          if (sham && !hit && !shown && t - sham.t < FAKE) sign(t - sham.t, true, clamp((FAKE - (t - sham.t)) / 110));
          if (shown && !hit) {
            const u = performance.now() - shown; sign(u, false, 1);
            if (u > 1500) { hit = X.t; late = true; o.snd("swing", .8); setTimeout(() => o.snd("nope", .5), 300); o.end(0, 1250); }
          }
          if (slip && !hit && !shown && t - slip < 1100) X.say("앗! 한 번 더 기회!", C, 34, 28, "ice", pop((t - slip) / 260));
          if (v) X.verdict(TITLE.find((x) => v <= x[0])[1], `${(v / 1000).toFixed(3)}초`, C + Math.min(W * .28, 122), 62, k - CUT - 60, v <= 330, W < 390 ? 34 : 42); else if (hit) X.say(late ? "늦었어요!" : fooled ? "속았어요!" : "너무 빨랐어요!", C, 34, fooled ? 38 : 32, "ice", pop((k - (late ? 200 : 0)) / 260));
        },
      }), () => { if (hit) return; if (!shown && !slip) { slip = X.now() || 1; X.kick(8, 3); o.snd("nope", .5); buzz(30); return; } fooled = !shown && !!sham && X.now() - sham.t < FAKE + 300; const ms = shown ? performance.now() - shown : 0; hit = X.t || 1; v = shown ? o.ease(Math.max(1, Math.round(ms) + (slip ? SLIP : 0))) : 0; if (v) { X.look(1, C, 100, .05); X.shake(8); X.stop(50); X.kick(16, 5); o.snd("slash", 1); buzz([30, 30, 45]); } else { X.look(1, C); o.snd("swing", .6, .9); setTimeout(() => o.snd("nope", .5), 240); } o.end(v, v ? 2300 : 1500); });
    },

    // 홈런 치기: 내 눈으로 봄(방망이를 쥔 두 손, 사용자 2027-01-02 「야구부분 팔이랑 주어지는 캐릭터랑 또 어색한건 아니고?」 → 타자 · 투수 인물을 뺌). 기계가 던진 공이 다가와 고리가 겹치는 순간에 누름. 어긋난 만큼 덜 날아감
    homer(X, o) {
      const { q, W } = X, r = rnd(o.seed), WIND = 700 + r() * 900, FLY = 750 + r() * 250, AT = WIND + FLY, B = { x: W * .5 + 6, y: 128 }, M = { x: W * .5 + 6, y: 150 }, H = { x: M.x, y: 92 }, GO = 1150, SW = 85, lane = r() * 2 - 1; let hit = null, v = 0, from = null, met = false, shot = false, back0 = 0, side = 0, over = false, boomed = false, land = false, trail = [], ready = 0, hint = 0, lead = 0;
      const near = (u) => { const a = 1 / (1 + 3.6 * (1 - u)), a0 = 1 / 4.6; return (a - a0) / (1 - a0); }; // 멀리서는 천천히, 가까이서는 훅 커짐
      const ball = (x, y, z, spin) => { X.shape((p) => p.arc(x, y, z, 0, 7), X.ball(x, y, z, [0, "#ffffff"], [.7, "#f0ece4"], [1, "#bdb6ab"]), Math.min(1.8, z * .22)); if (z < 4) return; q.save(); q.beginPath(); q.arc(x, y, z * .95, 0, 7); q.clip(); q.translate(x, y); q.rotate(spin); q.strokeStyle = "#dd3b36"; q.lineWidth = z * .13; [-1, 1].forEach((s) => { q.beginPath(); q.arc(s * z * 1.15, 0, z * .85, 0, 7); q.stroke(); }); q.restore(); };
      const END = () => (v < 110 ? { x: B.x + side * W * .3, y: mix(168, 134, v / 110), up: 20 + v * .5 } : { x: B.x + side * W * .2 + lane * W * .12, y: 92, up: 70 + (v - 110) * .5 });
      const bat = (x, y, a, blur) => {
        if (blur > 0) { q.save(); q.globalAlpha = .7 * blur; q.fillStyle = "#fff8dc"; q.beginPath(); q.ellipse(x, y, 66, 40, 0, a - 1.5, a); q.ellipse(x, y, 34, 20, 0, a, a - 1.5, true); q.fill(); q.restore(); }
        q.save(); q.translate(x, y); q.rotate(a); const art = X.art("bat"); if (art) { const w = 82, h = 1.55 * w * art.naturalHeight / art.naturalWidth; q.drawImage(art, -12, -h / 2, w, h); return q.restore(); } X.shape((p) => { p.moveTo(-9, -3.6); p.quadraticCurveTo(-12, 0, -9, 3.6); p.lineTo(-6, 2.3); p.lineTo(18, 3); p.quadraticCurveTo(40, 7.6, 60, 7); p.quadraticCurveTo(69, 0, 60, -7); p.quadraticCurveTo(40, -7.6, 18, -3); p.lineTo(-6, -2.3); p.closePath(); }, X.grad(0, -7, 0, 7, [0, "#f9d79b"], [.45, "#dd9f52"], [1, "#9a5f26"]), 2); q.fillStyle = "#7c4a1e"; q.fillRect(-4, -2.2, 15, 4.6); q.strokeStyle = "#fff3d0b0"; q.lineWidth = 1.5; q.beginPath(); q.moveTo(26, -3.4); q.lineTo(56, -4.4); q.stroke(); q.restore();
      };
      return (X.run({
        scene() {
          const t = X.t, k = hit ? t - hit - SW : 0, u = X.on ? (t - WIND) / FLY : -1;
          // 마운드 · 홈
          X.shape((p) => p.ellipse(M.x, M.y + 1, 36, 6.5, 0, 0, 7), X.grad(0, M.y - 5, 0, M.y + 7, [0, "#dcab74"], [1, "#b57f49"]), 0); q.fillStyle = "#fff"; q.fillRect(M.x - 6, M.y - 1.5, 12, 1.8);
          q.strokeStyle = "#fffdf4cc"; q.lineWidth = 2; q.beginPath(); q.moveTo(B.x - 84, 200); q.lineTo(B.x - 66, 176); q.lineTo(B.x - 24, 176); q.lineTo(B.x - 30, 200); q.moveTo(B.x + 30, 200); q.lineTo(B.x + 24, 176); q.lineTo(B.x + 66, 176); q.lineTo(B.x + 84, 200); q.stroke(); X.shape((p) => { p.moveTo(B.x - 14, 180); p.lineTo(B.x + 14, 180); p.lineTo(B.x + 17, 187); p.lineTo(B.x, 195); p.lineTo(B.x - 17, 187); p.closePath(); }, "#fffdf6", 1.5);
          // 공 던지는 기계: 떨다가 퉁 하고 내보냄
          const w = X.on ? clamp((t - WIND + 420) / 420) : 0, rec = X.on && t > WIND ? Math.exp(-(t - WIND) / 110) : 0, jig = w > 0 && w < 1 ? Math.sin(X.i / 9) * .9 * w : 0, mac = X.art("pitching-machine"); X.shade(M.x, M.y, 22);
          if (mac) { const mh = 72 * (1 - .07 * rec), mw = 72 * mac.naturalWidth / mac.naturalHeight * (1 + .05 * rec); q.drawImage(mac, M.x - mw / 2 + jig, M.y - mh, mw, mh); } else { X.shape((p) => { p.moveTo(M.x - 4, 116); p.lineTo(M.x - 15, M.y); p.moveTo(M.x + 4, 116); p.lineTo(M.x + 15, M.y); }, null, 3); [-9, 9].forEach((d) => X.shape((p) => p.ellipse(M.x + d + jig, H.y, 6, 11, 0, 0, 7), "#2c3f73", 2)); }
          if (!shot && X.on && t >= WIND) { shot = true; o.hush(FLY + 500); o.snd("thud", .5, 1.5); X.puff(H.x, H.y, 3, "#ffffff", { w: 5, v: 26 }); }
          if (hit && v && !met && k >= 0) { met = true; o.hush(420); boom(X, v / 1.5, B.x, B.y, 24 + v * .17, "hit-bat"); if (v >= 90) X.slowmo(.35, 200); X.kick(4 + v / 11, -(3 + v / 17)); X.bits(B.x, B.y, 14, ["#ffd23e", "#fff", "#ff9b3d"]); o.snd("bat", .55 + v / 220, v >= 120 ? .96 : 1.12); if (v >= 120) o.snd("slam", .4); buzz(v >= 120 ? [55, 30, 80] : 35); }
          const gone = met, far = gone && k > 200;
          // 날아가는 공
          const fly = () => { const e = END(), f = clamp(k / GO), g = 1 - Math.pow(1 - f, 1.7), x = mix(B.x, e.x, g), y = mix(B.y, e.y, g) - Math.sin(Math.PI * Math.min(1, g)) * e.up, z = mix(11, v < 110 ? 2.6 : 1.5, Math.pow(g, .55)); if (f < 1) { trail.push([x, y, z]); if (trail.length > 22) trail.shift(); } else trail.shift(); trail.forEach(([a, b, c], i) => { q.fillStyle = `rgba(255,${v >= 120 ? 190 : 240},${v >= 120 ? 50 : 200},${i / 34})`; q.beginPath(); q.arc(a, b, c * (.3 + i / 30), 0, 7); q.fill(); });
            if (f < 1 || v < 110) ball(x, y - (f >= 1 ? Math.abs(Math.sin((k - GO) / 90)) * 5 * Math.exp(-(k - GO) / 160) : 0), z, k / 40); X.look(v >= 110 ? 1.22 : 1.1, x, y + 14, .006); if (f >= 1 && !land) { land = true; if (v < 110) { X.puff(x, y, 4, "#cfe2a0", { w: 8, v: 30 }); o.snd("hop", .4); } } };
          if (far) fly();
          // 오는 공과 겹쳐야 할 고리
          if (u >= 0 && !gone) { const g = near(Math.min(u, 1.25)); let x = mix(H.x, B.x, g), y = mix(H.y, B.y, g) - Math.sin(Math.PI * clamp(u)) * 7 + Math.max(0, u - 1) * 90, z = mix(2.4, 11.5, g); if (hit && v) { from = from || [x, y, z]; const e = clamp(1 + k / SW); x = mix(from[0], B.x, e); y = mix(from[1], B.y, e); z = mix(from[2], 11.5, e); } if (u < 1.3 || from) { if (!hit && !over) { const c = mix(62, 15, clamp(u)); q.lineWidth = 3.4; q.strokeStyle = u > .86 && u < 1.14 ? "#ffd23e" : "#ffffffe0"; q.beginPath(); q.arc(B.x, B.y, Math.max(13, c), 0, 7); q.stroke(); } ball(x, y, z, t / 50); } }
          if (!hit && !over) { q.strokeStyle = "#1a2c58"; q.lineWidth = 4.2; q.beginPath(); q.arc(B.x, B.y, 15, 0, 7); q.stroke(); q.strokeStyle = "#fff"; q.lineWidth = 2; q.stroke(); }
          if (gone && !far) fly();
          if (v >= 120 && k > GO - 80 && !boomed) { boomed = true; o.snd("firework", .6); [0, 190, 380].forEach((ms, i) => setTimeout(() => { const x = W * [.3, .72, .5][i], y = [44, 38, 62][i]; X.bits(x, y, 26, [["#ffd23e", "#fff"], ["#ff6b5e", "#ffe08a"], ["#7fe3ff", "#fff"]][i], { g: 120, v: .8, l: 1.3 }); X.ring(x, y, 46, 1, "#fff6c9"); X.shake(3); }, ms)); }
          if (!hit && !over && X.on && t > AT + 300) { over = true; X.over = t; o.snd("bad", .4); o.end(0, 900); }
        },
        front() {
          // 내 두 손(오른손잡이): 왼쪽에 세워 들고 있다가 → 살짝 뒤로 → 오른쪽으로 휘두름(가운데에서 공과 만남) → 끝까지 돌리고 내려감
          const t = X.t, s = hit ? clamp((t - hit) / SW) : 0, k = hit ? t - hit - SW : 0, thru = k > 0 ? out(k / 260) : 0, gone = k > 0 ? clamp((k - 170) / 300) : 0, sway = hit ? 0 : Math.sin(X.i / 300), load = X.on && !hit ? .1 * clamp((t - WIND) / FLY) + .12 * out((X.i - ready) / 160) * (ready ? 1 : 0) : 0;
          if (hit) back0 = mix(back0, 0, .3); else back0 = mix(back0, load, .25); if (gone >= 1) return; const e = s * s * (3 - 2 * s), rx = mix(B.x - 118 - back0 * 50, B.x - 160, e), ry = mix(168 + sway * 1.5, 153, e);
          if (s > .25) { q.save(); q.globalAlpha = .4 * (k > 0 ? 1 - clamp(k / 90) : s); q.fillStyle = X.grad(rx, 0, rx + 220, 0, [0, "#fffbe600"], [1, "#fffbe6"]); q.beginPath(); const a0 = -1.3, a1 = mix(-1.3, -.12, e) + thru * .4; q.ellipse(rx, ry, 222, 196, 0, a0, a1); q.ellipse(rx, ry, 130, 104, 0, a1, a0, true); q.fill(); q.restore(); }
          if (X.art("bat-ready") && X.art("bat-hit")) { if (s < .5) grip(X, "bat-ready", rx, ry, 1.24 * e - back0 * .9 + sway * .012, { k: 1 + .26 * e }); else grip(X, "bat-hit", rx + thru * 24, ry + thru * 10 + gone * gone * 190, -1.24 * (1 - e) + thru * .42, { k: .79 + .21 * e }); return; }
          const a = mix(-1.45 - back0, -.12, e) + thru * .6; q.save(); q.translate(rx + 40, ry + gone * 90); q.scale(1.9, 1.9); bat(0, 0, a, 0); q.restore(); [0, 16].forEach((d) => X.fist(rx + 40 + Math.cos(a) * d, ry + gone * 90 + Math.sin(a) * d, 12));
        },
        ui() {
          const k = hit ? X.t - hit - SW : 0; if (met) X.verdict(v >= 120 ? "홈런!" : v >= 75 ? "멀리 갔어요!" : "안타!", `${(v * out(k / GO)).toFixed(1)}미터`, W * .5 + Math.min(W * .25, 112), 84, k - 260, v >= 120, W < 390 ? 33 : 40);
          if (X.on && !hit && !over && (!ready || X.t - hint < 700)) tell(X, hint && X.t - hint < 700 ? "누르지 말고 옆으로 밀어요!" : "옆으로 휙 밀어요!", W / 2, 34);
          if ((hit && !v) || over) X.say("헛스윙!", W / 2 + Math.min(W * .26, 110), 74, 38, "ice", pop((hit ? k - 60 : X.t - X.over) / 260));
        },
      }), { down() { ready = X.i; lead = X.now(); }, move(dx, dy, fx) { const n = X.now(); if (Math.abs(fx) < 2) lead = n; if (Math.abs(fx) > 7 || Math.abs(dx) > 30) this.swing(Math.min(n, Math.max(lead, n - 90))); }, up() { ready = 0; if (!hit && !over) hint = X.t; }, cancel() { ready = 0; }, key(on) { if (on) this.swing(); }, swing(at = X.now()) { if (hit || over || X.now() < 120) return; const err = at - AT; /* 밀기 시작한 때로 잼: 알아채는 데 걸린 만큼 늦게 치지 않게 */ hit = X.t || 1; side = clamp(err / 75, -1, 1); v = o.ease(CM.games.fly(Math.abs(err))); o.snd("swing", .8, 1.1); o.end(v, v ? SW + GO + 950 : SW + 1000); } });
    },

    // 펀치 기계: 내 눈으로 봄. 힘이 차올랐다가 끝에서 뚝 떨어짐. 갈수록 빨라짐. 글러브가 펀치볼에 꽂히면 볼이 저 뒤로 날아갔다 돌아옴
    punch(X, o) {
      const { q, W } = X, bx = W * .5, BEAT = 2200, SWAY = 62, HIT = 75, SEG = 15, gx = Math.min(W - 24, bx + 172); let hit = null, v = 0, p = 0, done = false, lit = 0, soft = false, arm = null;
      // p 당긴 만큼 0~1 · off 볼이 가운데에서 벗어난 만큼 -1~1 · 놓는 순간의 off 로 세기가 정해짐
      let off = 0, want = 0, held = false, hint = 0, side = 1, shine = 0; const swing = (t) => Math.sin(t / BEAT * 6.2832 + 1.2) * clamp(t / 400);
      const shoot = () => { off = swing(X.now()); hit = X.t || 1; held = false; v = o.ease(Math.max(1, r1((100 - Math.abs(off) * 60) * (p > .9 ? 1 : .35 + .65 * p)))); o.snd("swing", .8, .85); setTimeout(() => o.snd("tally", .5), HIT + 360); o.end(v, 2050); };
      // 숫자판: 켜진 획만 밝음
      const SEGS = ["1110111", "0010010", "1011101", "1011011", "0111010", "1101011", "1101111", "1010010", "1111111", "1111011"];
      const digit = (x, y, n, on) => { const w = 15, h = 13; [[2, 0, w, 0], [0, 2, 0, h], [w + 2, 2, w + 2, h], [2, h + 2, w, h + 2], [0, h + 4, 0, 2 * h + 2], [w + 2, h + 4, w + 2, 2 * h + 2], [2, 2 * h + 4, w, 2 * h + 4]].forEach(([a, b, c, d], i) => { const l = n != null && SEGS[n][i] === "1"; q.strokeStyle = l ? on : "#ffffff12"; q.lineWidth = 3.6; q.lineCap = "round"; q.beginPath(); q.moveTo(x + a, y + b); q.lineTo(x + c, y + d); q.stroke(); }); };
      const ball = () => {
        const art = X.art("punchball"); if (art) { const h = 112, w = h * art.naturalWidth / art.naturalHeight; q.drawImage(art, -w / 2, -58, w, h); return; }
        X.shape((c) => { c.moveTo(-9, -50); c.bezierCurveTo(-18, -41, -42, -16, -42, 10); c.bezierCurveTo(-42, 37, -21, 52, 0, 52); c.bezierCurveTo(21, 52, 42, 37, 42, 10); c.bezierCurveTo(42, -16, 18, -41, 9, -50); c.closePath(); }, X.ball(-4, 4, 54, [0, "#ffb39c"], [.35, "#ee4a3a"], [.75, "#c02029"], [1, "#7b0f1c"]), 3); q.strokeStyle = "#5e0b16b0"; q.lineWidth = 1.7; q.beginPath(); q.moveTo(0, -49); q.bezierCurveTo(-19, -24, -19, 27, 0, 51); q.moveTo(0, -49); q.bezierCurveTo(19, -24, 19, 27, 0, 51); q.stroke(); q.fillStyle = "#ffffffa6"; q.beginPath(); q.ellipse(-18, -12, 6, 16, .42, 0, 7); q.fill(); X.shape((c) => c.roundRect(-12, -57, 24, 11, 3), "#39445f", 2.2);
      };
      return (X.run({
        scene() {
          const t = X.t; if (X.on && hit == null) { off = swing(t); p = mix(p, want, .45); if (t > LIMIT + 2500) { if (p > .3) shoot(); else { hit = -1; soft = true; o.snd("bad", .4); o.end(0, 700); } } const s = Math.floor(p * 6); if (s > lit) { o.snd("tick", .35, 1.2 - s * .09); buzz(8); } lit = s; if (Math.sign(off) !== side && Math.abs(off) < .5) { side = Math.sign(off); o.snd("tap", .28, .8); } } else if (!X.on) off = Math.sin(X.i / 700) * .35;
          const k = hit > 0 ? t - hit : 0, after = k > HIT ? (k - HIT) / 1000 : 0; if (X.on && hit == null) X.look(1 + .05 * p, bx, 112, .02);
          if (k >= HIT && !done) { done = true; o.hush(420); X.look(1, W / 2, 100, .005); boom(X, v, bx + off * SWAY * .5, 108, 24 + v * .34, "hit-punch"); X.kick(-4, -(5 + v / 4.5)); X.bits(bx, 112, 12 + v / 5, ["#ffd23e", "#fff", "#ff6b5e"], { v: .9 + v / 110 }); if (v > 84) setTimeout(() => X.slowmo(.4, 260), 0); o.snd("bash", .6 + v / 180, 1.08 - v / 700); if (v > 84) setTimeout(() => o.snd("slam", .5), 60); buzz(v > 84 ? [60, 30, 90] : [35]); }
          // 볼: 저 뒤로 젖혀지면 작아지며 올라가고, 돌아올 때는 훅 커짐
          const th = done ? Math.sin(after * 8.4) * Math.exp(-after * 1.7) * (.3 + v / 90) : 0, far = Math.max(0, th), nearer = Math.max(0, -th), flat = done ? Math.exp(-after * 20) * (.16 + v / 420) : 0, z = 1 - .42 * Math.min(1.15, far) + .2 * nearer, by0 = 96 - 44 * Math.min(1.2, far) + 10 * nearer, bax = bx + off * SWAY * (done ? Math.exp(-after * 1.2) * Math.cos(after * 5) + Math.sin(after * 7) * .7 * Math.exp(-after * 1.6) : 1), lift = Math.abs(off) * 7 * (done ? Math.exp(-after * 2) : 1), by = by0 - lift, on = !hit && X.on && Math.abs(off) < .22;
          X.shade(bax, 182, 36 * z, .8); if (X.on && !(hit > 0 && k > HIT)) { q.strokeStyle = on ? "#ffd23e" : "#ffffff66"; q.lineWidth = on ? 4 : 2; q.setLineDash(on ? [] : [6, 6]); q.beginPath(); q.ellipse(bx, 104, 52, 60, 0, 0, 7); q.stroke(); q.setLineDash([]); } q.lineCap = "round"; [["#221a2c", 11], ["#a9b3c6", 7]].forEach(([c, l]) => { q.strokeStyle = c; q.lineWidth = l; q.beginPath(); q.moveTo(bx, X.art("punch-head") ? 31 : 18); q.lineTo(bax - (bax - bx) * .33 * z, by - 48 * z); q.stroke(); }); q.save(); q.translate(bax + (done && after < .02 ? X.jolt() : 0), by); q.rotate(-(bax - bx) / 150); q.scale(z * (1 + flat), z * (1 - flat * .8)); ball(); q.restore();
          const head = X.art("punch-head"); if (head) { const h = 176 * head.naturalHeight / head.naturalWidth * .8; q.drawImage(head, bx - 88, 40 - h, 176, h); } else { X.shape((c) => c.roundRect(bx - 66, X.top - 70, 132, 96 - X.top, 12), X.grad(0, -4, 0, 26, [0, "#e03a34"], [1, "#a81622"]), 2.8); X.shape((c) => c.roundRect(bx - 22, 22, 44, 9, 4), "#39445f", 2.2); [-52, 52].forEach((d) => X.shape((c) => c.arc(bx + d, 16, 3.2, 0, 7), "#ffd88a", 1.3)); q.fillStyle = "#ffffff40"; q.fillRect(bx - 58, 22.5, 30, 1.6); }
          // 글러브: 아래에서 힘이 찰수록 뒤로 당겨져 떨리고, 누르면 멀어지며 꽂힘
          const go = hit > 0 ? (k < HIT ? Math.pow(k / HIT, 2.2) : 1 - out((after - .09) / .42)) : 0, pull = hit > 0 && k >= HIT ? 0 : p, jx = held && p > .7 ? Math.sin(X.i / 12) * 2.2 * p : 0, at = (g) => [mix(bx + 26 + jx, bx + 5, g), mix(158 + pull * 34 + Math.sin(X.i / 300) * 2, 106, g), mix(-.12, -.05, g), mix(.98 + pull * .42, .86, g)];
          arm = () => { if (go > .1 && k < HIT) [3, 2, 1].forEach((g) => { q.globalAlpha = .22; glove(X, ...at(Math.max(0, go - g * .16))); q.globalAlpha = 1; }); shine = mix(shine, held && p > .9 ? 1 : 0, .16); glove(X, ...at(go), shine); };
        },
        front() { arm(); },
        ui() {
          const f = hit > 0 ? v / 100 : p, y0 = 172, gh = 8.2, n = Math.round(f * SEG), k = hit > 0 ? X.t - hit - HIT : -1, sh = Math.round(v * 9.99 * out(k / 600)), face = k >= 0 ? sh : 0;
          // 힘 눈금
          X.shape((c) => c.roundRect(gx - 15, y0 - SEG * gh - 7, 30, SEG * gh + 13, 9), "#0c1330", 2.2); for (let i = 0; i < SEG; i++) { const c = i > 12 ? "#ff3d3d" : i > 8 ? "#ffb02e" : i > 4 ? "#ffe14d" : "#58c8ff"; q.globalAlpha = i < n ? 1 : .16; q.fillStyle = c; q.beginPath(); q.roundRect(gx - 10, y0 - (i + 1) * gh + 1.2, 20, gh - 2.4, 2); q.fill(); q.globalAlpha = 1; }
          // 점수판
          const sx = Math.max(48, bx - 140), sy = 50; if (X.on) { X.shape((c) => c.roundRect(sx - 42, sy - 14, 94, 52, 9), "#0c1330", 2.4); q.strokeStyle = "#ffc93c"; q.lineWidth = 1.6; q.beginPath(); q.roundRect(sx - 38.5, sy - 10.5, 87, 45, 7); q.stroke(); const blink = v > 90 && k > 620 && Math.floor(k / 110) % 2, on = v > 90 ? (blink ? "#fff3b0" : "#ffc93c") : "#ff5a4a"; for (let i = 0; i < 3; i++) digit(sx - 31 + i * 27, sy - 3, hit > 0 || !X.on ? Math.floor(face / Math.pow(10, 2 - i)) % 10 : null, on); }
          if (k > 560) X.say(word(v), sx + 5, sy + 58, W < 390 ? 23 : 27, v >= 85 ? "hot" : "ice", pop((k - 560) / 240)); if (soft) X.say("시간이 지났어요!", W / 2, 60, 28); else if (X.on && !hit && !held) tell(X, hint && X.t - hint < 900 ? "더 당겨요!" : "아래로 당겨요!", Math.max(W * .2, X.sl + 136), 158); else if (X.on && !hit && p > .85) tell(X, "가운데 오면 놓아요!", Math.max(W * .2, X.sl + 150), 158, .9);
        },
      }), { down() { if (hit == null) { held = true; o.hush(9000); } }, move(dx, dy) { if (held && hit == null) want = clamp((Math.max(0, dy) + Math.abs(dx) * .3) / 48); }, up() { if (!held || hit != null) return; held = false; p = Math.max(p, want); if (p < .3) { hint = X.t; want = 0; o.hush(0); return; } shoot(); }, cancel() { held = false; want = 0; o.hush(0); }, key(on) { if (hit != null) return; if (on) { held = true; want = 1; } else if (held) { p = want; shoot(); } } });
    },
  };

  /* ---------- 놀이 정해지기: 네 장에 불이 돌다가 하나에서 멈춤(정하는 것은 규칙. 모두 같은 놀이를 봄) ---------- */
  const early = () => ART.forEach((n) => pic(`play/${n}.webp`)); // 놀이를 뽑는 동안 그림을 미리 받음
  const reel = (list) => `<article class="cs rl"><header><small>이기면 구슬 하나</small><h2>어떤 놀이가 나올까요?</h2></header><div class="rl__c">${list.map((id) => `<figure data-id="${id}" style="--bg:url(${new URL(LOOK[id].bg, location.href)})"><figcaption>${G0[id].name}</figcaption></figure>`).join("")}</div></article>`;
  async function spin(box, game, { snd = () => {}, rate = 1, brief } = {}) {
    early();
    const all = [...box.querySelectorAll("figure")], end = all.findIndex((f) => f.dataset.id === game), wait = (ms) => new Promise((ok) => setTimeout(ok, ms / rate)); if (end < 0) return; const n = (brief ? 0 : 2) * all.length + end + 1; // 몇 번 켜질지
    for (let i = 0; i < n && box.isConnected; i++) { all.forEach((f, k) => f.classList.toggle("is-on", k === i % all.length)); snd("tick", .5, .9 + i * .03); await wait(50 + 190 * Math.pow((i + 1) / n, 3)); }
    if (!box.isConnected) return; box.classList.add("is-set"); box.querySelector("h2").textContent = G0[game].name + "!"; snd("good", .6); buzz(20); await wait(brief ? 500 : 850);
  }

  const face = (s, k) => `<span class="vt__f">${A.face(k, s.players[k].char)}</span>`, row = (s, k, more, cls = "", css = "") => `<li class="${cls}" data-p="${k}" style="--c:${A.SEATS[k].color};${css}">${face(s, k)}<b>${esc(s.players[k].name)}</b>${more}</li>`;
  const state = (q, k) => (q.wait.includes(k) ? "하는 중" : "끝!");
  const TAP = !navigator.vibrate && navigator.maxTouchPoints > 0 ? '<input class="tap" type="checkbox" switch tabindex="-1" aria-hidden="true">' : ""; // 아이폰 진동(stall.js 와 같은 방법)
  // 시작 전 시범(사용자 2027-01-02 「미니게임들이 많은 편이라 이해하기가 어려운가봐」): 실제 무대에서 손가락이 먼저 해 보임. 소리 · 진동 없이 「시작」을 누를 때까지 되풀이. 놀이마다 [씨, [때(ms), 손놀림, 값…]]. 손가락은 조작 자리(.pl__k) 위에 있음
  const HAND = '<svg class="gd" viewBox="0 0 96 80" aria-hidden="true"><circle class="gd__r" cx="44" cy="22" r="19"/><path class="gd__f" d="M39 46V25a5.500 5.500 0 0 1 11 0v13l13 3.500c4 1.100 6 4 5.500 8L66.500 64c-.5 4-3.500 6-7 6H47c-3 0-5-1-7-3.500L29.500 53c-2.500-3.500 1.500-8 5.500-5.500z"/></svg>';
  const SHOW = {
    kiwa: () => [3, [[700, "down"], [1830, "up"]]],
    duel: () => { let n = 1; while (CM.games.cues(n).length !== 2) n++; return [n, [[CM.games.cues(n)[1].t + 230, "down"], [CM.games.cues(n)[1].t + 420, "up"]]]; },
    homer: () => { const r = rnd(5), at = 700 + r() * 900 + 750 + r() * 250; return [5, [[at - 600, "down"], [at - 10, "move", 0, 0], [at, "move", 60, 0], [at + 160, "up"]]]; },
    punch: () => [3, [[700, "down"], ...[12, 24, 36, 48, 56].map((y, i) => [800 + i * 90, "move", 0, y]), [1780, "up"]]],
  };
  // 조작 자리(사용자 2027-01-02 「어디에서 조작해야할지 모르잖아」): 놀이마다 누를 단추를 아래에 늘 보여 줌. 밀기 · 당기기는 갈 길도 그리고 손가락을 따라 움직임. 화면의 다른 곳을 눌러도 똑같이 됨
  const PAD = { kiwa: "꾹", duel: "톡", homer: "밀기", punch: "당기기" }, REACH = { homer: [60, 0], punch: [0, 48] };
  const padHtml = (id) => `<div class="pl__k"><span></span><b>${PAD[id]}</b><div class="pl__d">${HAND}</div></div>`;
  function knob(box, id) { const el = box.querySelector(".pl__k"), [rx, ry] = REACH[id] || [0, 0]; return (n, dx = 0, dy = 0) => { if (n === "down") el.classList.add("is-down", "is-used"); else if (n !== "move") el.classList.remove("is-down"); const on = n === "move"; el.style.setProperty("--x", on && rx ? clamp(dx / rx) : 0); el.style.setProperty("--y", on && ry ? clamp(dy / ry) : 0); }; }
  function demo(box, q, o) {
    const room = box.querySelector(".pl__s"), fin = box.querySelector(".pl__d"), look = { ...LOOK[q.game] }, [seed, steps] = SHOW[q.game](), pad = knob(box, q.game); let live = true;
    (function round() {
      if (!live || !box.isConnected) return; quietHand = true; room.querySelectorAll("canvas").forEach((c) => c.remove()); fin.className = "pl__d"; pad("up"); const X = S0(room, look), at = steps.slice(); let over = false;
      const act = RUN[q.game](X, { hush() {}, ease: (v) => v, seed, snd() {}, me: o.me, foe: o.foe, end: (v, ms = 0) => { if (over) return; over = true; setTimeout(round, ms + 700); } }), H = typeof act === "function" ? { down: act } : act; X.go();
      (function tick() { if (!live || !box.isConnected || (over && !at.length)) return; while (at.length && X.now() >= at[0][0]) { const [, n, ...a] = at.shift(); if (n === "down") fin.classList.add("is-down"); if (n === "up") fin.classList.remove("is-down"); pad(n, ...a); if (H[n]) H[n](...a, a[0] || 0); } requestAnimationFrame(tick); })();
    })();
    return () => { live = false; quietHand = false; pad("up"); box.querySelector(".pl__k").classList.remove("is-used"); room.querySelectorAll("canvas").forEach((c) => c.remove()); };
  }
  // k = 지금 하는 자리. 한 기기에서 여럿이 하면 누구 차례인지 적음
  const html = (s, q, k, many) => `<article class="pl" data-game="${q.game}" style="--c:${A.SEATS[k].color};--bg:url(${new URL(LOOK[q.game].bg, location.href)})"><div class="pl__s"></div>${padHtml(q.game)}<header><small>${many ? `${esc(s.players[k].name)} 차례` : "미니게임"}</small><h2>${G0[q.game].name}</h2></header><ul class="pl__p">${q.all.filter((x) => s.players[x].alive || (q.ghost || []).includes(x)).map((x) => row(s, x, `<em>${state(q, x)}</em>`)).join("")}</ul><span class="clk"></span><div class="pl__g"><p><small>이렇게 해요</small>${G0[q.game].how}</p><span class="kpad"><button class="bt bt--go pl__b" type="button">시작</button>${TAP}</span></div><div class="pl__t"><i></i>${TAP}</div></article>`;
  const marks = (box, q) => q.all.forEach((k) => { const e = box.querySelector(`.pl__p [data-p="${k}"] em`); if (e) e.textContent = state(q, k); }); // 다른 사람이 끝냄: 표시만 바꿈
  const KEY = "cm.play.", tried = (id) => { try { return !!localStorage.getItem(KEY + id); } catch (e) { return true; } };
  // 「시작」을 누르면 놀이가 흐르고, 그다음부터는 화면 어디를 눌러도 됨(조작 자리는 길잡이) → 끝나면 done(값)
  function run(box, q, o) { // o = { snd, me · foe { char, seat }, done }
    const btn = box.querySelector(".pl__b"), pad = box.querySelector(".pl__t"), tag = box.querySelector("header small"), first = !o.real && !tried(q.game); let over = false, dead = false; if (first) { tag.dataset.was = tag.textContent; tag.textContent = "처음이니 연습 한 번"; btn.textContent = "연습하기"; } S0.warm(o.me); S0.warm(o.foe); early(); let X = { on: false }, H = {}; const stop = demo(box, q, o);
    const wide = ((q.wide || []).find((x) => x[0] === o.me.seat) || [0, 0])[1], end = (v, ms = 0) => { if (over) return; over = true; box.classList.add("is-over"); setTimeout(() => { if (!box.isConnected) return; if (first) again(); else o.done(v); }, ms + 250); };
    // 이 기기에서 처음 하는 놀이: 기록에 넣지 않는 연습이 끝나면 무대를 새로 깔고 진짜를 시작함
    const again = () => { dead = true; try { localStorage.setItem(KEY + q.game, 1); } catch (e) {} const b = btn.cloneNode(true); b.textContent = "진짜 시작!"; btn.replaceWith(b); pad.replaceWith(pad.cloneNode(true)); box.querySelector(".pl__s").replaceChildren(); tag.textContent = tag.dataset.was; box.classList.remove("is-over", "is-go"); run(box, q, { ...o, real: true }); };
    // 치기 직전 음악을 낮춰 타격음이 살아나게 함(0 이면 바로 되돌림)
    let quiet = 0; const hush = (ms) => { const S = CM.sound; if (!S || !S.hold) return; clearTimeout(quiet); S.hold("play", ms > 0); if (ms > 0) quiet = setTimeout(() => S.hold("play", false), ms); };
    const begin = () => { stop(); box.classList.add("is-go"); X = S0(box.querySelector(".pl__s"), LOOK[q.game]); const act = RUN[q.game](X, { hush, ease: (v) => CM.games.ease(q.game, v, wide), seed: first ? q.seed + 1 : q.seed, snd: (...a) => { if (box.isConnected) o.snd(...a); }, me: o.me, foe: o.foe, end }); H = typeof act === "function" ? { down: act } : act; X.go(); };
    btn.addEventListener("click", () => { if (X.on) return; o.snd("tap", .5); btn.blur(); begin(); });
    // 손놀림: 손가락 하나만 따라감. 화면 가장자리에서 시작한 손짓은 사파리의 「뒤로 가기」가 되지 않게 막음
    const call = (n, ...a) => { if (!X.on) return; ctl(n, ...a); if (!over && H[n]) H[n](...a); }, unit = () => Math.min(2.2, box.querySelector("canvas").getBoundingClientRect().height / 200), ctl = knob(box, q.game); let p = null, mash = false;
    pad.addEventListener("pointerdown", (e) => { if (!e.target.matches("input.tap")) e.preventDefault(); if (p || e.button > 0) return; p = { id: e.pointerId, x: e.clientX, y: e.clientY, u: unit(), log: [] }; try { pad.setPointerCapture(e.pointerId); } catch (x) {} call("down"); });
    pad.addEventListener("pointermove", (e) => { if (!p || e.pointerId !== p.id) return; const n = performance.now(); p.log = p.log.filter((l) => n - l[0] < 90); p.log.push([n, e.clientX]); call("move", (e.clientX - p.x) / p.u, (e.clientY - p.y) / p.u, (e.clientX - p.log[0][1]) / p.u); });
    for (const n of ["pointerup", "pointercancel"]) pad.addEventListener(n, (e) => { if (!p || e.pointerId !== p.id) return; p = null; call(n === "pointerup" ? "up" : "cancel"); });
    pad.addEventListener("touchstart", (e) => { const x = e.touches[0].clientX; if (e.cancelable && (x < 30 || x > innerWidth - 30)) e.preventDefault(); }, { passive: false }); pad.addEventListener("contextmenu", (e) => e.preventDefault());
    const key = (e) => { if (dead || !box.isConnected) { removeEventListener("keydown", key); return removeEventListener("keyup", key); } if (!X.on || (e.key !== " " && e.key !== "Enter")) return; e.preventDefault(); const on = e.type === "keydown"; if (on === mash) return; mash = on; if (H.key) call("key", on); else if (on) call("down"); }; addEventListener("keydown", key); addEventListener("keyup", key);
  }

  // 결과: 잘한 순서로, 꼴찌부터 차례로 나타나고 막대가 참. e = 기록의 match
  const part = (id, v) => (!v ? 0 : id === "duel" ? clamp(1 - (v - 150) / 700, .06) : clamp(v / G0[id].max, .06));
  function result(s, e) {
    const g = G0[e.game], list = e.who.slice().sort((a, b) => (b.p === (e.ghost ?? e.won)) - (a.p === (e.ghost ?? e.won)) || g.score(b.v) - g.score(a.v)), w = e.won, last = list.length - 1;
    return `<article class="cs rs${w == null ? " is-none" : ""}" style="--bg:url(${new URL(LOOK[e.game].bg, location.href)});--c:${w == null ? "#8fa3c4" : A.SEATS[w].color};--end:${last * .22 + .35}s">${w == null ? "" : `<img class="rs__w" src="${A.pose(s.players[w].char || "architect", "joy", w)}" alt="">`}<div class="rs__m"><header><small>${g.name}</small><h2>${w == null ? (e.ghost != null ? `${esc(s.players[e.ghost].name)}, 구슬을 막았다!` : "아무도 못 이겼어요") : e.ghost != null ? `${esc(s.players[e.ghost].name)}의 선물, 구슬 하나!` : `${esc(s.players[w].name)}, 구슬 하나!`}</h2></header><ul>${list.map((x, n) => row(s, x.p, `<em>${g.fmt(x.v)}</em><i class="rs__b"><i></i></i>${marbles(s.players[x.p].marbles || 0, CM.victory.goal(s))}`, x.p === (e.ghost ?? w) ? "is-won" : "", `--v:${part(e.game, x.v)};--d:${(last - n) * .22}s`)).join("")}</ul></div></article>`;
  }
  CM.play = { RUN, LIMIT, reel, spin, html, run, marks, result, marbles };
})(globalThis);
