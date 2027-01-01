/**
 * CREW MARBLE — 그림으로 움직이는 캡슐 연출(사용자 2027-01-02 「캡컷으로 만들어라 그럼」 「연출에 더 힘쓰자」). 그림 effects/cast-*.webp 열두 장(먹 테두리 · 납작한 색 · 우키요에 물결)을 저마다의 힘으로 움직임:
 *   솟구침(교메이 · 겐야) · 회오리로 자람(사네미 · 우로코다키 · 시노부) · 휘감아 조임(다키 · 루이) · 휘둘러 나감(렌고쿠 · 미츠리) · 돌며 날아감(규타로 · 한텐구) · 열림(나키메)
 *   부르는 법은 js/blow.js 와 같음(CM.strike.play). at 맞는 순간, h 맞은 뒤 초. 셰이더는 바닥의 빛과 먼지만
 */
(function (root) {
  const CM = root.CM, X = CM.strike, K = X.KIND, { art, clamp, mix, out, io, rnd, debris, spark, stone, make, TAU } = X.tool;
  const pop = (z, k = .18) => (z <= 0 ? 0 : z < 1 ? out(z) * (1 + k) : 1 + k * Math.exp(-(z - 1) * 2.6)); // 튀어 올랐다 제자리
  const glowFs = (y = 0) => `add(c2,exp(-length(u+vec2(0.,${y.toFixed(1)}))*.45)*.7*clamp(T/.2,0.,1.)*(H<0.?1.:exp(-H*1.6)));star(u+vec2(0.,${y.toFixed(1)}),H,13.,6.,5.,c2);`;
  const puff = `if(H>0.){vec2 e=vec2(u.x,(u.y-.7)/.5);float r=length(e),R0=7.*(1.-exp(-H*3.2)),m=fbm(vec2(atan(e.y,e.x)*2.6,r*.55-H*2.2))+.45*fbm(e*1.3+H),f=smoothstep(R0+1.6,R0-1.4,r)*smoothstep(R0-5.,R0-1.,r);over(mix(c1,c3,smoothstep(.6,1.1,m)),smoothstep(.5,1.05,m+f*.55)*f*smoothstep(1.,.25,H)*.85);}`;
  // 그림 한 장을 놓음. P 자리, c = { x y 그 자리에 올 그림 속의 점(몫), w 너비, a, rot, sx, sy, lit 그 위에 한 번 더 밝게, src [x0,y0,x1,y1] 그림의 일부만 }
  function put(q, n, P, c) {
    const im = art(n); if (!im.ok || !(c.a == null || c.a > .01)) return; const [x0, y0, x1, y1] = c.src || [0, 0, 1, 1], iw = im.naturalWidth * (x1 - x0), ih = im.naturalHeight * (y1 - y0), h = c.w * ih / iw; q.save(); q.translate(P[0], P[1]); if (c.rot) q.rotate(c.rot); q.scale(c.sx ?? 1, c.sy ?? 1);
    for (const [a, m] of [[c.a ?? 1, "source-over"], [(c.a ?? 1) * (c.lit || 0), "lighter"]]) { if (a <= .01) continue; q.globalAlpha = Math.min(1, a); q.globalCompositeOperation = m; q.drawImage(im, x0 * im.naturalWidth, y0 * im.naturalHeight, iw, ih, -c.x * c.w, -c.y * h, c.w, h); } q.restore();
  }
  // 세로로 나눠 가운데에서 먼 쪽부터 솟음
  function lift(q, n, P, c) {
    const im = art(n); if (!im.ok || c.sink >= 1) return; const iw = im.naturalWidth, ih = im.naturalHeight, k = c.w / iw, N = 90, shake = c.sink ? Math.sin(c.t * 90) * 7 * (1 - c.sink) : 0; q.save(); q.translate(P[0], P[1]); q.scale(k, k); q.translate(-c.x * iw, 0); q.globalAlpha = c.a ?? 1; if (c.lit) q.globalCompositeOperation = "lighter";
    for (let i = 0; i < N; i++) { const d = clamp(Math.abs((i + .5) / N - c.x) / .5), g = pop((c.t - c.at(d)) / c.ms, c.over) * (1 - c.sink * c.sink); if (g <= 0) continue; q.save(); q.scale(1, g); q.drawImage(im, i * iw / N, 0, iw / N + 1, ih, i * iw / N + shake, -c.y * ih, iw / N + 1, ih); q.restore(); } q.restore();
  }
  // 가로로 나눠 아래에서 위로 감겨 올라감. c.grow 0~1 자란 만큼, amp 흔들림, tw 비틀림(폭이 줄었다 늘었다: 도는 느낌), wide 위로 갈수록 벌어짐
  function twist(q, n, P, c) {
    const im = art(n); if (!im.ok || c.grow <= 0 || c.a <= .01) return; const iw = im.naturalWidth, ih = im.naturalHeight, k = c.w / iw, N = 80; q.save(); q.translate(P[0], P[1]); q.scale(k, k); if (c.lit) q.globalCompositeOperation = "lighter";
    for (let i = N - 1; i >= 0; i--) { const up = clamp((c.y - (i + .5) / N) / c.y), on = clamp((c.grow * 1.25 - up) / .25); if (on <= 0) continue; const s = (1 + (c.tw || 0) * Math.sin(up * 13 - c.t * 26)) * (.35 + .65 * out(on)) * (1 + (c.wide || 0) * up), dx = (c.amp || 0) * iw * Math.sin(up * 5 - c.t * 9) * up; q.globalAlpha = (c.a ?? 1) * Math.min(1, on * 1.6); q.drawImage(im, 0, i * ih / N, iw, ih / N + 1, -c.x * iw * s + dx, (i / N - c.y) * ih, iw * s, ih / N + 1); } q.restore();
  }
  // 왼쪽 끝에서 오른쪽 끝으로 휘둘러 나감. from ~ to 보이는 구간(끝은 부드럽게), 일렁임 amp
  function sweep(q, n, c) {
    const im = art(n); if (!im.ok) return; const iw = im.naturalWidth, ih = im.naturalHeight, N = 90; for (let i = 0; i < N; i++) { const f = (i + .5) / N, a = clamp((c.to - f) / .07) * clamp((f - c.from) / .16) * (c.a ?? 1); if (a <= .01) continue; q.globalAlpha = a; q.drawImage(im, i * iw / N, 0, iw / N + 1, ih, i * iw / N, (c.amp || 0) * ih * Math.sin(f * 9 - c.t * 15), iw / N + 1, ih); }
  }
  const fit = (P, w, x, y, ratio = 1) => Math.min(w, (P[1] - 6) / (y * ratio)); // 위쪽 줄에서도 그림 꼭대기가 잘리지 않게

  // 교메이: 땅이 빛나며 갈라지고 거대한 바위 기둥들이 바깥에서 가운데로 솟구침
  K.rocks = { at: .3, end: 1.55, power: 24, flash: "#ffd9a0", bits: () => make(30, 17, stone(["#55504c", "#a79c8c", "#26211f"], 9)).concat(make(20, 18, (r) => { const k = spark(["#ffd27a", "#ff9d3a", "#fff1cf"], 5)(r); k.s *= .8; k.vy -= 2; return k; })), fs: `
   vec2 e=vec2(u.x,(u.y-.9)/.5);float r=length(e),up=smoothstep(0.,.16,T),fade=smoothstep(1.5,1.15,T);add(vec3(1.,.52,.14),exp(-r*.55)*(.35*up+.9*exp(-max(H,0.)*6.)*step(0.,H))*fade);
   float cr=smoothstep(.09,.0,vor(e*.8+3.))*smoothstep(3.6*up,1.2*up,r)*up;over(vec3(1.,.74,.3),cr*fade*.95);
   if(H>0.){float R0=7.5*(1.-exp(-H*3.2)),m=fbm(vec2(atan(e.y,e.x)*2.6,r*.55-H*2.2))+.45*fbm(e*1.3+H),f=smoothstep(R0+1.6,R0-1.4,r)*smoothstep(R0-5.,R0-1.,r);float d=smoothstep(.5,1.05,m+f*.55)*f*smoothstep(1.,.25,H);over(mix(vec3(.5,.42,.34),vec3(.93,.86,.74),smoothstep(.6,1.1,m)),d*.9);}`, solid({ o, h, S, B, q }) {
    const t = o.t, sink = clamp((t - 1.2) / .3), P = [B[0], B[1] + S * .9], c = { x: .5, y: .81, w: fit(P, S * 11, .5, .73), t, sink }; lift(q, "block", P, { ...c, at: (d) => .08 + (1 - d) * .1, ms: .15, over: .16 });
    const fire = clamp((t - .28) * 6) * (1 - sink); if (fire > 0) lift(q, "block", P, { ...c, at: () => 0, ms: .01, over: 0, t: 9, a: fire * (.14 + .3 * Math.exp(-Math.max(0, h) * 7) + .1 * Math.sin(t * 24)), lit: 1 });
    debris(o, h, S, [P[0], P[1] - S]); } };
  // 렌고쿠: 큰 불길이 말 둘레를 낮게 휘돌아 머리 위로 치솟음
  K.blaze = { at: .24, end: 1.3, power: 13, flash: "#ffb44a", col: ["#8f1404", "#ff6a12", "#fff0a0"], bits: () => make(46, 2, spark(["#ffd24a", "#ff8a1e", "#fff3c0"], 8)), fs: glowFs(1) + puff, solid({ o, h, S, B, q }) {
    const im = art("dash"), t = o.t, w = S * 12 * (1 + .05 * Math.exp(-Math.max(0, h) * 8)), P = [B[0], B[1] + S * .7]; if (im.ok) for (const [a, m] of [[1, "source-over"], [h < 0 ? .25 : .2 + .5 * Math.exp(-h * 8), "lighter"]]) { q.save(); q.translate(P[0] - w * .5, P[1] - w * .78); q.scale(w / im.naturalWidth, w / im.naturalWidth); q.globalCompositeOperation = m; sweep(q, "dash", { from: io((t - .68) / .55) * 1.2 - .2, to: io(t / .3) * 1.1, amp: .012, t, a }); q.restore(); } debris(o, h, S, [B[0] + S * 3.4, B[1] - S * 3]); } };
  // 사네미: 초록 회오리가 말을 감싸고 점점 거세게 돎
  K.whirl = { at: .36, end: 1.35, power: 9, flash: "#c9ffe2", col: ["#04452f", "#2fbf7e", "#effff6"], bits: () => make(30, 6, spark(["#d9ffe9", "#6fe0aa"], 9)), fs: glowFs(1) + puff, solid({ o, h, S, B, q }) {
    const t = o.t, a = clamp((1.3 - t) * 3.4), P = [B[0], B[1] + S * .8], c = { x: .5, y: .96, w: fit(P, S * 10.5, .5, .92), t, amp: .035, tw: .07, wide: h > 0 ? h * .22 : 0, grow: io(t / .36) }; twist(q, "top", P, { ...c, a }); if (h > 0) twist(q, "top", P, { ...c, a: a * .6 * Math.exp(-h * 9), lit: 1 }); debris(o, h, S, [B[0], B[1] - S * 2]); } };
  // 우로코다키: 물기둥이 소용돌이치며 솟아 말을 태움
  K.surge = { at: .28, end: 1.3, power: 9, soft: 1, flash: "#d6f1ff", col: ["#0a4c9c", "#35a4ee", "#f2fbff"], bits: () => make(46, 12, (r) => ({ ...spark(["#ffffff", "#bfe9ff", "#69bff2"], 7)(r), g: 9 })), fs: glowFs(1) + puff, solid({ o, h, S, B, q }) {
    const t = o.t, a = clamp((1.26 - t) * 3.2), P = [B[0], B[1] + S * 1.1], c = { x: .5, y: .89, w: fit(P, S * 11, .5, .85), t, amp: .016, tw: .035, grow: pop(t / .28, .06) }; twist(q, "home", P, { ...c, a }); if (h > 0) twist(q, "home", P, { ...c, a: a * .5 * Math.exp(-h * 8), lit: 1 }); debris(o, h, S, [B[0], B[1] - S * 4]); } };
  // 시노부: 나비 떼를 실은 바람이 상대를 감고, 안으로 오므라들며 스밈
  K.swarm = { at: .6, end: 1.45, power: 8, soft: 1, flash: "#e5d4ff", col: ["#3c1f78", "#a57bff", "#ffffff"], bits: () => make(26, 31, spark(["#d9c6ff", "#8fe6ef", "#ffffff"], 6)), fs: glowFs(1) + puff, solid({ o, h, S, B, q }) {
    const t = o.t, sq = io((t - .42) / .2), P = [B[0], B[1] + S * .9], c = { x: .52, y: .96, w: fit(P, S * 10.5, .5, .92), t, amp: .03, tw: .05, wide: -.45 * sq, grow: io(t / .42) }, a = clamp((1.4 - t) * 3); twist(q, "toxin", P, { ...c, a }); if (h > 0) twist(q, "toxin", P, { ...c, a: a * .7 * Math.exp(-h * 7), lit: 1 }); debris(o, h, S, [B[0], B[1] - S]); } };
  // 다키: 넓은 띠가 크게 돌며 내려와 가게를 꽉 조임
  K.sash = { at: .44, end: 1.45, power: 13, flash: "#ffd0e4", col: ["#7a1f4f", "#ff8fc0", "#ffffff"], bits: () => make(26, 27, spark(["#ffd0e4", "#ffe9a0", "#ff5d9e"], 7)), fs: glowFs(1) + puff, solid({ o, h, S, B, q }) {
    const t = o.t, tight = io((t - .26) / .18), P = [B[0], B[1] + S * .9], a = clamp((1.4 - t) * 3.2), c = { x: .51, y: .9, w: fit(P, S * 10, .5, .84) * mix(1.45, .86 + .14 * Math.exp(-Math.max(0, h) * 7), tight), t, amp: .02 * (1 - tight), tw: .05 * (1 - tight) + .008, grow: io(t / .3) }; twist(q, "vban", P, { ...c, a }); if (h > 0) twist(q, "vban", P, { ...c, a: a * .7 * Math.exp(-h * 9), lit: 1 }); debris(o, h, S, [B[0], B[1] - S]); } };
  // 루이: 화면 가득한 붉은 거미줄이 상대 한 점으로 빨려 들며 꽉 조임
  K.threads = { at: .42, end: 1.4, power: 12, flash: "#ff6a7a", col: ["#8a0f2a", "#ff3a55", "#ffffff"], bits: () => make(30, 19, spark(["#ffffff", "#ff8a98", "#c4162c"], 8)), fs: glowFs(.5), solid({ o, h, S, B, q }) {
    const t = o.t, k = io(t / .42), w = S * mix(40, 11.5, k) * (h > 0 ? 1 + .08 * Math.exp(-h * 9) * Math.cos(h * 40) : 1), a = clamp(t * 9) * clamp((1.35 - t) * 3); put(q, "vweb", [B[0], B[1] - S * .5], { x: .61, y: .45, w, rot: mix(-.9, 0, k), a, lit: h > 0 ? .8 * Math.exp(-h * 8) : 0 }); debris(o, h, S, [B[0], B[1] - S * .5]); } };
  // 겐야: 뿌리가 땅을 뚫고 엮여 벽이 되고, 날아온 공격이 거기 부딪혀 터짐
  K.roots = { at: .5, end: 1.55, power: 13, soft: 1, flash: "#e6ff9a", col: ["#2c3a17", "#a6d94a", "#f4ffd0"], bits: () => make(18, 15, spark(["#dfff7a", "#eef7c6"], 7)).concat(make(20, 16, stone(["#6a4b2c", "#a9835a", "#2a1a0e"], 8))), fs: `
   float tt=clamp(T/.5,0.,1.);vec2 o=mix(A,B-vec2(0.,S*3.),tt*tt),v=(p-o)/S;float n=fbm(v*1.5+T*5.);ink((1.-length(v)/1.5+(n-.5)*.9)*step(H,0.)-step(0.,H)*9.,vec3(.2,.02,.12),vec3(.85,.16,.42),vec3(1.,.88,.94),1.);add(vec3(.9,.2,.5),exp(-length(v)*1.1)*.5*step(H,0.));` + glowFs(3) + puff, solid({ o, h, S, B, q }) {
    const t = o.t, sink = clamp((t - 1.25) / .28), P = [B[0], B[1] + S * .9], c = { x: .5, y: .92, w: fit(P, S * 10.5, .5, .83), t, sink }; lift(q, "mirror", P, { ...c, at: (d) => .06 + d * .14, ms: .2, over: .12 }); if (h > 0) lift(q, "mirror", P, { ...c, at: () => 0, ms: .01, over: 0, t: 9, a: .65 * Math.exp(-h * 6), lit: 1 }); debris(o, h, S, [B[0], B[1] - S * 3.5]); } };
  // 미츠리: 분홍 띠가 내 가게에서 물결치며 뻗어 상대를 감음
  K.ribbon = { at: .3, end: 1.3, power: 8, soft: 1, flash: "#ffd3e6", col: ["#b32668", "#ff86b8", "#ffffff"], bits: () => make(30, 16, spark(["#ffd0e4", "#ffffff", "#b7ec9a"], 7)), fs: glowFs(.5), solid({ o, h, S, A, B, q }) {
    const im = art("hand"), t = o.t; if (im.ok) { const a = [A[0], A[1] - S], b = [B[0], B[1] - S * .8], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.max(S * 6, Math.hypot(dx, dy)), w = L / .78, k = w / im.naturalWidth, back = dx < 0 ? -1 : 1, thick = clamp(S * 8 / (L * .5), .55, 1); q.save(); q.translate(b[0], b[1]); q.rotate(Math.atan2(dy, dx)); q.scale(k, k * back * thick); q.translate(-.84 * im.naturalWidth, -.46 * im.naturalHeight); sweep(q, "hand", { from: io((t - .5) / .55) * 1.1 - .2, to: io(t / .3) * 1.12, amp: .03 * (h < 0 ? 1 : Math.exp(-h * 3)), t }); if (h > 0 && h < .3) { q.globalCompositeOperation = "lighter"; sweep(q, "hand", { from: 0, to: 1.1, t, a: .6 * Math.exp(-h * 10) }); } q.restore(); } debris(o, h, S, [B[0], B[1] - S]); } };
  // 규타로: 독이 묻은 핏빛 낫날이 돌며 날아가 상대를 벰
  K.poison = { at: .34, end: 1.4, power: 14, flash: "#d9ff8a", col: ["#14300c", "#7fc32e", "#efffb0"], bits: () => make(40, 19, spark(["#c9ff5a", "#7fc32e", "#e03a4a"], 8)), fs: glowFs(.5) + puff, solid({ o, h, S, A, B, q }) {
    const t = o.t, k = clamp(t / .34), P = h < 0 ? [mix(A[0], B[0], k * k), mix(A[1], B[1], k * k) - S - Math.sin(k * Math.PI) * S * 2.5] : [B[0], B[1] - S]; for (let i = h < 0 ? 2 : 0; i >= 0; i--) { const u = clamp(k - i * .09), Q = h < 0 ? [mix(A[0], B[0], u * u), mix(A[1], B[1], u * u) - S - Math.sin(u * Math.PI) * S * 2.5] : P; put(q, "vleech", Q, { x: .5, y: .5, w: S * (h < 0 ? mix(4, 8, k) : 8 + 4 * (1 - Math.exp(-h * 9))), rot: -(t - i * .03) * (h < 0 ? 19 : 19 * Math.exp(-h * 2.2)), a: (i ? .28 : 1) * clamp((1.3 - t) * 3), lit: h > 0 ? .8 * Math.exp(-h * 9) : 0 }); } debris(o, h, S, P); } };
  // 한텐구: 네 분신(번개 · 바람 · 불 · 물)이 말 둘레에 모였다가 저마다 상대에게 날아가 터짐
  const SOUL = [[.07, .07, .47, .49], [.53, .05, .95, .48], [.06, .5, .48, .95], [.49, .5, .95, .96]], TINT = ["#ffe45c", "#4fc38a", "#ff6a2a", "#4f9bff"], soul = (q, i, P, w, rot, a, lit) => put(q, "vrain", P, { src: SOUL[i % 4], x: .68, y: .68, w, rot, a, lit });
  K.four = { at: .4, end: .62, power: 9, flash: "#ffffff", col: ["#3a2a5a", "#ffffff", "#ffffff"], fs: glowFs(1), solid({ o, S, B, q }) { const z = io(o.t / .34), up = clamp((o.end - o.t) * 6); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .5 + o.t * 7, r = S * mix(6.5, 3.1, z); soul(q, i, [B[0] + Math.cos(a) * r, B[1] - S * 1.6 + Math.sin(a) * r * .62], S * 4.2 * z, a + Math.PI / 2 - Math.PI / 4, up, .25 + .5 * Math.exp(-Math.abs(o.t - .4) * 12)); } } };
  K.comets = { at: .36, end: 1.2, power: 15, flash: "#ffffff", bits: () => make(18, 51, spark(["#ffffff"], 7)), fs: `add(vec3(.5,.6,.9),.0);`, solid({ o, S, A, pts, q }) {
    pts.slice(0, 4).forEach((E, i) => { const id = (i + (o.z || 0)) % 4, t0 = i * .07, u = (o.t - t0) / .32, h1 = o.t - t0 - .32, a = [A[0], A[1] - S * 2], e = [E[0], E[1] - S * .6], m = [mix(a[0], e[0], .5) + (i - 1.5) * S * 3.4, mix(a[1], e[1], .5) - S * (5 + i)], at = (z) => [0, 1].map((k) => (1 - z) ** 2 * a[k] + 2 * (1 - z) * z * m[k] + z * z * e[k]); if (u <= 0) return;
      if (u < 1) { const z = u * u, P = at(z), Q = at(Math.max(0, z - .04)), d = Math.atan2(P[1] - Q[1], P[0] - Q[0]); soul(q, id, P, S * mix(4, 6.4, z), d - Math.PI / 4, 1, .3); }
      else { const g = out(h1 / .25), f = clamp(1 - h1 / .5); for (let j = 0; j < 5; j++) soul(q, id, [e[0] + Math.cos(j * TAU / 5 + i) * S * 2.3 * g, e[1] + Math.sin(j * TAU / 5 + i) * S * 1.6 * g], S * (3.6 - 1.2 * g), j * TAU / 5 + i - Math.PI / 4, f, .9 * Math.exp(-h1 * 9)); debris({ bits: o.bits.map((b) => ({ ...b, col: TINT[id] })) }, h1, S, e); } }); } };
  // 나키메: 두 사람 발밑에 미닫이문이 쾅 열리고, 그 속으로 빨려 들어가 서로의 문으로 나옴
  K.doors = { at: .3, end: 1.3, power: 10, soft: 1, flash: "#ffd9a0", col: ["#3a1426", "#ffb45e", "#fff0cf"], fs: `
   float op=clamp((T-.06)/.18,0.,1.)*(1.-smoothstep(1.,1.25,T));for(int i=0;i<2;i++){if(float(i)>=M)break;vec2 v=(p-P[i])/S+vec2(0.,2.);add(c2,exp(-length(v)*.5)*.9*op);}`, solid({ o, h, S, pts, q }) { const t = o.t, g = pop((t - .04) / .2, .14) * (1 - io((t - 1.02) / .2)); if (g > 0) for (const P of pts.slice(0, 2)) put(q, "vswap", [P[0], P[1] + S * .9], { x: .375, y: .83, w: fit(P, S * 9.5, .5, .67, 1.33), sx: g, sy: .9 + .1 * Math.min(1, g), a: clamp(t * 12), lit: h > 0 ? .5 * Math.exp(-h * 6) + .06 * Math.sin(t * 20) : 0 }); } };
})(globalThis);
