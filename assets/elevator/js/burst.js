/**
 * 심야 승강기 — 벽을 부수고 · 난간 아래에서 튀어나오기(화면팀 16). 콜린스 「벽 부수고 튀어나오는거 난간애서 튀어 올라오는것도 넣자」 2026-12-31
 * 금 · 떨어지는 타일 · 터지는 조각 · 먼지 · 구멍 · 흔들리는 난간은 코드로, 사람은 그림 285 · 286(벽) · 287(난간)을 옮기기만 함(늘이거나 비틀지 않음)
 * 조각의 앞면은 그 순간 화면에 그려진 벽을 그대로 떠서 씀 → 등이 꺼지거나 어두워져도 벽과 빛이 같음
 * st.burst = { kind "wall" | "rail", s 벽 쪽(-1 왼쪽 · 1 오른쪽), hit: [첫 쿵, 둘째 쿵], blow 터진 때, grab 난간이 잡힌 때, up 튀어 오른 때 } — 모두 시각(초). 값은 data.js 의 tense.smash, 진행은 game.js 의 bursting
 * 좌표는 stage.js 와 같음: x(화면 너비 m) · y 복도 깊이 · z 높이
 */
window.EV = window.EV || {};
EV.burst = (function () {
  const T = .2, Y0 = 1.9, Z0 = .6, NY = 9, NZ = 8, CY = 2.78, CZ = 1.4;                    // 타일 한 장 · 부서지는 칸의 시작 · 칸 수 · 구멍 가운데
  const V = `attribute vec4 p;attribute vec4 q;varying vec3 u;varying vec3 c;void main(){gl_Position=vec4(p.xyz,p.w);gl_Position.z=0.;u=vec3(q.xy,q.w);c=vec3(q.z);}`;
  const F = `precision highp float;varying vec3 u;varying vec3 c;uniform sampler2D a0;uniform sampler2D a1;void main(){vec3 t=u.z<.5?texture2D(a0,u.xy).rgb:u.z<1.5?texture2D(a1,u.xy).rgb:vec3(1.,1.02,.97);gl_FragColor=vec4(t*c,1.);}`;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd(), cl = (v) => Math.max(0, Math.min(1, v)), ss = (v) => { v = cl(v); return v * v * (3 - 2 * v); };
  /** 벽에서 나온 사람(285, 굽는 코드 scripts/elevator/burst.py). cut 그림에서 벽이 끝나는 자리 · size 그림 너비(m) · top 그림 맨 위 높이(m) · hand 벽을 쥔 손의 자리 · out 나오는 초 */
  const MAN = { cut: .25, size: 1.16, top: 1.92, hand: [.185, .4, .29, .56], out: .24 };
  const FM = `precision highp float;varying vec3 u;varying vec3 c;uniform sampler2D a0;uniform vec4 br;uniform vec4 fg;void main(){vec2 w=u.xy;w.y+=br.x*(1.-smoothstep(br.y,br.z,w.y))*smoothstep(br.w,br.w+.1,w.x)+fg.x*(1.-smoothstep(fg.z*.6,fg.z,abs(w.x-fg.y)))*smoothstep(fg.w-.015,fg.w+.01,w.y);vec4 q=texture2D(a0,w);if(q.a<.5)discard;gl_FragColor=vec4(mix(vec3(.016,.017,.016),q.rgb,c.x*mix(1.,smoothstep(.235,.4,u.x),u.z)),1.);}`;
  /** 난간 위에 웅크린 사람(287). size 그림 너비(m) · bar 그림 속 난간의 가운데 높이 · bz 난간 가운데의 진짜 높이(m) · tilt 난간이 화면에서 기운 만큼 가운데 따라감(1 = 똑같이) · up 튀어 오르는 초 · low 숨어 있던 깊이(m) · hand 두 손 */
  const GIRL = { size: 1.42, mid: .5, bar: .781, bz: 1.12, tilt: .7, up: .26, low: 1.15, hand: [[.395, .752, .5, .83], [.5, .752, .6, .83]], second: .16 };
  /** 멈춰 있는 동안: 어깨와 머리가 숨 쉬듯 두 점쯤 오르내리고(br: 만큼 · 다 움직이는 높이 · 안 움직이는 높이 · 안 움직이는 왼쪽) 손가락이 움찔함(fg: 만큼 · 가운데 · 반너비 · 시작 높이). 손과 발은 제자리. 값은 그림의 0~1 */
  const NONE = [0, 0, 1, -1]; let BR = NONE, FG = NONE;
  const breath = (e, k) => { if (e < 0) return 0; const p = e / 1.9 % 1, v = p < .38 ? ss(p / .38) : 1 - ss((p - .38) / .5); return k * v * cl(e / .4); };          // 짧게 들이쉬고 길게 내쉼
  const LIVE = { man: { br: [.017, .45, .8, .24], fg: [[.55, .885, .05, .615], [.85, .885, .05, .615], [1.9, .905, .03, .6], [2.35, .885, .05, .615]], up: .013 }, girl: { br: [.016, .42, .7, -1], fg: [[.85, .584, .011, .775], [.99, .566, .011, .775], [1.13, .548, .011, .775], [2.05, .584, .011, .775], [2.17, .566, .011, .775], [2.29, .548, .011, .775]], up: .015 } };
  function alive(k, e) { const L = LIVE[k], f = L.fg.find(([t]) => e >= t && e < t + .13); BR = [breath(e, L.br[0]), L.br[1], L.br[2], L.br[3]]; FG = f ? [L.up * Math.sin((e - f[0]) / .13 * 3.1416), f[1], f[2], f[3]] : NONE; }
  let PM, late = [], G, P, buf, D = [], brick, cells, sh, dust, sim = 0, was = null;

  /** 타일 뒤의 몰탈과 벽돌(붓으로 그린 듯 거칠게, 잿빛) */
  function under() {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); seed = 31; g.fillStyle = "#57524a"; g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { const x = i * 48 + (j % 2) * 24, y = j * 22, l = R(.72, 1.12); g.fillStyle = `rgb(${74 * l | 0},${62 * l | 0},${56 * l | 0})`; g.beginPath(); g.moveTo(x + R(1, 5), y + R(1, 4)); g.lineTo(x + 45 + R(-3, 1), y + R(1, 4)); g.lineTo(x + 45 + R(-3, 1), y + 19 + R(-3, 1)); g.lineTo(x + R(1, 5), y + 19 + R(-3, 1)); g.fill(); }
    for (let i = 0; i < 520; i++) { const l = R(30, 128) | 0; g.fillStyle = `rgb(${l} ${l * .97 | 0} ${l * .9 | 0}/${R(.08, .5)})`; const x = R(0, 256), y = R(0, 256), r = R(1, 13); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r, y + R(-r, r) * .5); g.lineTo(x + r * .6, y + r * .6); g.lineTo(x - r * .3, y + r * .4); g.fill(); }
    return c;
  }
  /** 구멍 모양: 각도마다의 반지름(m). 안쪽 검은 구멍 · 바깥 타일이 떨어져 나간 자리 */
  const N = 30; let hole;
  function build() {
    seed = 97; cells = []; sh = []; hole = []; for (let i = 0; i < N; i++) { const a = i / N * 6.2832; hole.push([Math.cos(a) * .5 * R(.8, 1.12), Math.sin(a) * .62 * R(.84, 1.12)]); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NY; i++) {
      const y = Y0 + i * T, z = Z0 + j * T, d = Math.hypot((y + T / 2 - CY) / .78, (z + T / 2 - CZ) / .84) + R(-.1, .1); if (d > 1) continue; const cut = d > .84 ? 1 + (rnd() * 4 | 0) : 0, c = { y, z, d, cut, early: d > .3 && rnd() < .13 }; cells.push(c);
      const q = [[0, 0], [T, 0], [T, T], [0, T]], m = [R(.3, .7) * T, R(.3, .7) * T]; let L; if (cut) { q.splice(cut - 1, 1); L = [q]; } else if (rnd() < .4) L = [q]; else if (rnd() < .5) L = [[q[0], q[1], m, q[3]], [q[1], q[2], q[3], m]]; else L = [[q[0], q[1], m], [q[1], q[2], q[3], m], [q[3], q[0], m]];
      c.poly = cut ? q : null; const cut2 = (q) => { const k = q.length > 3 ? 2 : 1, f = R(.35, .65), a = q[0], b = q[1], d = q[k], e = q[(k + 1) % q.length], m = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], n = q.length > 3 ? [d[0] + (e[0] - d[0]) * (1 - f), d[1] + (e[1] - d[1]) * (1 - f)] : q[2]; return q.length > 3 ? [[a, m, n, e], [m, b, d, n]] : [[a, m, n], [m, b, n]]; };
      L = L.flatMap((q) => rnd() < .55 ? cut2(q) : [q]); for (const poly of L) shard(poly.map((p) => [y + p[0], z + p[1]]), d, c.early);
    }
  }
  /** 조각 하나: o 벽에서의 모양(y, z) · 가운데 · 속도 · 돌기 */
  function shard(o, d, early, th = rnd() < .3 ? R(.04, .08) : R(.012, .03)) {
    const n = o.length, y = o.reduce((a, p) => a + p[0], 0) / n, z = o.reduce((a, p) => a + p[1], 0) / n, f = 1.15 - .6 * d; sh.push({ o, y, z, th, early, late: early ? R(0, .12) : R(0, .035), v0: early ? [R(.15, .5), R(-.4, .1), R(-.2, .3)] : [R(1.1, 3.9) * f, (y - CY) * 2.2 - R(.2, 2.3), (z - CZ) * 2.6 + R(-.2, 1.9)], w0: [R(-9, 9), R(-9, 9), R(-9, 9)], bulge: R(0, 1), tilt: [R(-1, 1), R(-1, 1)] });
  }
  /** 때마다 자리를 다시 셈(60분의 1초씩). 시각이 뒤로 가면 처음부터 */
  function step(b, t) {
    if (t < sim || b !== was) { was = b; if (b.kind === "wall") build(); else { sh = []; } sim = b.t; for (const s of sh) s.p = null; dust = []; seed = 1234; b.puff = 0; }
    const H = 1 / 60; for (; sim < t; sim += H) {
      const at = (e, n) => { if (e != null && sim >= e && !((b.puff >> n) & 1)) { b.puff |= 1 << n; return true; } return false; }, X = wall(b);
      if (b.kind === "wall") {
        if (at(b.hit[0], 0)) puffs(X, b, 16, .4, .1); if (at(b.hit[1], 1)) puffs(X, b, 30, .6, .16); if (at(b.blow, 2)) puffs(X, b, 74, 2.6, .4);
        for (const s of sh) { const go = (s.early ? b.hit[1] : b.blow) + s.late; if (!s.p) { if (b.blow == null && !s.early || !(sim >= go)) continue; s.p = [X, s.y, s.z]; s.v = s.v0.slice(); s.v[0] *= -b.s; s.r = [0, 0, 0]; s.w = s.w0.slice(); }
          if (s.rest) continue; s.v[2] -= 9.8 * H; for (let i = 0; i < 3; i++) { s.p[i] += s.v[i] * H; s.r[i] += s.w[i] * H; } if (Math.abs(s.p[0]) > X * -b.s + 9) s.rest = true;
          const far = wall({ s: 1 }); if (s.p[0] * -b.s > far - .05) { s.p[0] = -b.s * (far - .05); s.v[0] *= -.3; } if (s.p[1] < .3) { s.p[1] = .3; s.v[1] = Math.abs(s.v[1]) * .25; } if (s.p[2] < .03) { s.p[2] = .03; if (Math.abs(s.v[2]) < .9) { s.rest = true; s.r = [0, s.r[1] > 0 ? 1.5708 : -1.5708, s.r[2]]; } else { s.v[2] *= -.26; s.v[0] *= .5; s.v[1] *= .5; s.w = s.w.map((w) => w * .45); } } }
      } else { if (at(b.grab, 0)) grit(X, b, b.gy, 16); if (at(b.up, 1)) { grit(X, b, b.gy, 46); } }
      for (const d of dust) { d.e += H; const q = Math.exp(-H * d.drag); for (let i = 0; i < 3; i++) { d.v[i] *= q; d.p[i] += d.v[i] * H; } d.v[2] -= d.g * H; } dust = dust.filter((d) => d.e < d.life && d.p[2] > -.1);
    }
  }
  /** 먼지: 금과 구멍에서 뿜어 나와 가라앉음 */
  function puffs(X, b, n, v, r) { for (let i = 0; i < n; i++) { const a = R(0, 6.283), q = Math.sqrt(rnd()) * (n > 60 ? .8 : .5); dust.push({ p: [X, CY + Math.cos(a) * q, CZ + Math.sin(a) * q * 1.1], v: [-b.s * R(.1, 1) * v, R(-.7, .25) * v, R(-.3, .5) * v], e: -R(0, .05), life: R(.5, n > 60 ? 1.9 : 1.3), r: r * R(.4, 1), a: R(.16, .4) * (n > 60 ? .62 : .9), g: .16, drag: 3.4 }); } }
  function grit(X, b, y, n) { for (let i = 0; i < n; i++) dust.push({ p: [X - b.s * R(0, .05), y + R(-.35, .35), R(1.02, 1.14)], v: [-b.s * R(0, .5), R(-.3, .3), R(-.1, .5)], e: 0, life: 1.4, r: 0, dot: rnd() < .3 ? 2 : 1, a: R(.4, .9), g: 7, drag: .4 }); for (let i = 0; i < n / 2; i++) dust.push({ p: [X, y + R(-.3, .3), 1.05], v: [-b.s * R(0, .3), R(-.2, .2), R(-.2, .2)], e: 0, life: R(.5, 1.3), r: R(.05, .13), a: R(.06, .14), g: .25, drag: 3 }); }

  const wall = (b) => b.s * G.WALL, vert = (p, u, v, c, m) => { const [x, z, w] = G.proj(p[0], p[1], p[2]); D.push(x * w, z * w, 0, w, u, v, c, m); };
  const tri = (a, b, c) => { vert(...a); vert(...b); vert(...c); }, fan = (L) => { for (let i = 1; i < L.length - 1; i++) tri(L[0], L[i], L[i + 1]); };
  const area = (L) => { let a = 0; const q = L.map((p) => G.proj(p[0], p[1], p[2])); q.forEach((p, i) => { const n = q[(i + 1) % q.length]; a += p[0] * n[1] - n[0] * p[1]; }); return a; };
  const scr = (p) => { const [x, z] = G.proj(p[0], p[1], p[2]); return [x * .5 + .5, z * .5 + .5]; };                       // 떠 둔 화면에서의 자리
  function flush(a = "bs-w", P0 = P) {
    if (!D.length) return; const gl = G.gl, P = P0; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    G.bind(a, 0); G.bind("bs-b", 1); gl.uniform1i(P.u.a0, 0); gl.uniform1i(P.u.a1, 1); if (P0 === PM) { gl.uniform4f(P.u.br, ...BR); gl.uniform4f(P.u.fg, ...FG); } gl.drawArrays(gl.TRIANGLES, 0, D.length / 8); gl.disableVertexAttribArray(1); gl.activeTexture(gl.TEXTURE0); D = [];
  }
  const lum = (y) => { const l = G.lit(y); return Math.min(.62, Math.sqrt(l[1]) * .62); };

  function draw(t, g) {
    G = g; const b = g.st.burst, gl = g.gl; if (!P || P.gl !== gl || !gl.isProgram(P.p)) { P = g.prog(V, F); PM = g.prog(V, FM); P.gl = gl; buf = gl.createBuffer(); }
    if (!g.has("bs-b")) g.up("bs-b", brick || (brick = under())); g.copy("bs-w"); step(b, t); (b.kind === "wall" ? broken : rail)(b, t); flush(); if (b.kind === "wall") man(b, t); if (b.kind === "rail") woman(b, t); flush(); cloud();
  }
  /** 금 간 벽 → 구멍 */
  function broken(b, t) {
    const X = wall(b), s = b.s, blown = b.blow != null && t >= b.blow, L = (y) => lum(y), h1 = b.hit[0] != null ? cl((t - b.hit[0]) / .07) : 0, h2 = b.hit[1] != null ? cl((t - b.hit[1]) / .07) : 0; if (!h1) return;
    const on = (y, z, d = 0) => [X + s * d, y, z];
    if (blown || h2) for (const c of cells) {                                       // 타일이 떨어진 자리의 몰탈
      if (!blown && !c.early || c.early && !blown && t < b.hit[1] + .02) continue; const q = c.poly || [[0, 0], [T, 0], [T, T], [0, T]], sh_ = L(c.y) * (.8 - .22 * cl(1 - c.d)); fan(q.map(([y, z]) => [on(c.y + y, c.z + z), (c.y + y) * .8, (c.z + z) * .8, sh_, 1]));
      q.forEach(([y, z], i) => { const n = q[(i + 1) % q.length], M = [on(c.y + y, c.z + z), on(c.y + n[0], c.z + n[1])], dn = Math.abs(n[1] - z) < .01 && z > 0; if (dn) fan([[M[0], 0, 0, .05, 2], [M[1], 0, 0, .05, 2], [on(c.y + n[0], c.z + n[1] - .02), 0, 0, .06, 2], [on(c.y + y, c.z + z - .02), 0, 0, .06, 2]]); });      // 윗타일 그늘
    }
    if (blown) {
      const pt = hole.map(([y, z]) => [CY + y, CZ + z]); fan([[on(CY, CZ), 0, 0, .012, 2], ...pt.concat([pt[0]]).map(([y, z]) => [on(y, z), 0, 0, .012, 2])]);
      pt.forEach((p, i) => { const n = pt[(i + 1) % N], Q = [on(p[0], p[1]), on(n[0], n[1]), on(n[0], n[1], .2), on(p[0], p[1], .2)]; if (area(Q) * s > 0) return; const up = Math.abs(n[0] - p[0]) > Math.abs(n[1] - p[1]), k = L(p[0]) * (up ? p[1] < CZ ? 1.15 : .3 : .85), e = .5; fan([[Q[0], p[0] * 2, p[1] * 2, k, 1], [Q[1], n[0] * 2, n[1] * 2, k, 1], [Q[2], n[0] * 2 + .2, n[1] * 2, k * .12, 1], [Q[3], p[0] * 2 + .2, p[1] * 2, k * .12, 1]]); });      // 벽 두께
    }
    const S = sh.map((q) => [q, q.p ? q.p[1] : 99]).sort((a, c) => c[1] - a[1]); for (const [q, y] of S) if (blown && y < CY - .05) late.push(() => piece(q, X, s, b, t, h1, h2)); else piece(q, X, s, b, t, h1, h2); if (!blown) crack(b, X - s * .012, h1, h2);
  }
  /** 벽을 뚫고 나온 사람: 구멍 안쪽에서 옆으로 튀어나와 뚝 멈춤. 그림은 옮기기만 하고 늘이거나 비틀지 않음. 가까운 쪽 벽을 몸 위에 다시 덮고, 다 나온 뒤에 손이 그 벽을 쥠 */
  function man(b, t) {
    const X = wall(b), e = t - b.blow - .03, done = () => { late.forEach((f) => f()); late = []; }; if (!(e >= 0) || !G.has("bw-a")) return done();
    const q = 1 - (1 - cl(e / MAN.out)) ** 3, near = hole.filter(([y]) => y < .06).map(([y, z]) => [G.proj(X, CY + y, CZ + z), CZ + z]).sort((a, c) => a[1] - c[1]), o = G.proj(X, CY, MAN.top), r = G.proj(X + 1, CY, MAN.top - 1), mx = r[0] - o[0], mz = o[1] - r[1];
    const cut = Math.min(...near.filter((p) => p[1] > 1 && p[1] < 1.62).map((p) => p[0][0])), x = (u) => cut + ((u - MAN.cut) * MAN.size - (1 - q) * .66) * mx, z = (v) => o[1] - v * MAN.size * mz, l = Math.sqrt(cl(G.lit(CY).reduce((a, v, i) => a + v * [.3, .59, .11][i], 0) * 2.2)) * 1.12, pic = G.has("bw-b") && t >= b.turn ? "bw-b" : "bw-a";
    const raw = (L) => { for (const i of [0, 1, 2, 0, 2, 3]) { const p = L[i]; D.push(p[0], p[1], 0, 1, p[2], p[3], p[4], p[5]); } }, quad = ([u0, v0, u1, v1], dark) => { raw([[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v]) => [x(u), z(v), u, v, l, dark])); flush(pic, PM); };
    flush(); G.blob(X + .42 * q, CY, 0, .5, .09, 0, .55 * q); G.copy("bs-v"); alive("man", e - MAN.out - .15); quad([MAN.cut, 0, 1, 1], 1); BR = FG = NONE;
    for (let i = 0; i < near.length - 1; i++) { const a = near[i][0], c = near[i + 1][0], p = (x, z) => [x, z, x * .5 + .5, z * .5 + .5, 1, 0]; raw([p(-1, a[1]), p(a[0], a[1]), p(c[0], c[1]), p(-1, c[1])]); } flush("bs-v");
    if (e > MAN.out * .8) quad(MAN.hand, 0); done();
  }
  /** 금: 가운데에서 뻗는 꺾은 줄. 첫 쿵에 짧게, 둘째 쿵에 끝까지 */
  function crack(b, X, h1, h2) {
    seed = 55; const len = .4 * h1 + .62 * h2; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.283 + R(-.2, .2), y = CY, z = CZ, r = 0; const m = R(.6, 1); for (let k = 0; k < 9; k++) { const l = R(.07, .15), a1 = a + R(-.75, .75), y1 = y + Math.cos(a1) * l * .85, z1 = z + Math.sin(a1) * l, w = (.016 + .014 * h2) * (1 - k / 10) + .004; r += l; if (r > len * m) break; const dy = -(z1 - z) / l * w, dz = (y1 - y) / l * w, q = (o, c) => fan([[y - dy, z - dz], [y1 - dy * .8, z1 - dz * .8], [y1 + dy * .8, z1 + dz * .8], [y + dy, z + dz]].map(([Y, Z]) => [[X, Y + o, Z - o], 0, 0, c, 2])); q(.012, lum(y) * .5); q(0, .02); y = y1; z = z1; } }
  }
  /** 조각: 앞면은 떠 둔 벽, 옆면과 뒷면은 몰탈. 둘째 쿵 뒤에는 벽에 붙은 채 조금씩 들떠 있음 */
  function piece(q, X, s, b, t, h1, h2) {
    let p = q.p, r = q.r; if (!p) { if (!h2 || q.early && t > b.hit[1] + q.late) return; const e = cl((t - b.hit[1]) / .06), d = (1 - cl(Math.hypot(q.y - CY, q.z - CZ) / .8)) * e; if (d < .05) return; p = [X - s * d * (.012 + .02 * q.bulge), q.y, q.z]; r = [q.tilt[0] * .03 * d, q.tilt[1] * .1 * d, 0]; }
    const [a, c, e] = r, sa = Math.sin(a), ca = Math.cos(a), sc = Math.sin(c), cc = Math.cos(c), se = Math.sin(e), ce = Math.cos(e);
    const M = (x, y, z) => { let y1 = y * ca - z * sa, z1 = y * sa + z * ca, x1 = x * cc + z1 * sc, z2 = -x * sc + z1 * cc, x2 = x1 * ce - y1 * se, y2 = x1 * se + y1 * ce; return [p[0] + x2, Math.max(-1.2, p[1] + y2), Math.max(.004, p[2] + z2)]; };
    const f = q.o.map(([y, z]) => M(0, y - q.y, z - q.z)), k = q.o.map(([y, z]) => M(s * q.th, y - q.y, z - q.z)), uv = q.o.map(([y, z]) => scr([X, y, z])), L = lum(Math.max(.4, p[1]) - .2), n = q.o.length, face = area(f) * s < 0, lit = .62 + .4 * Math.abs(cc);
    if (!face) fan(k.map((v, i) => [v, q.o[i][0], q.o[i][1], L * .8, 1])); for (let i = 0; i < n; i++) { const j = (i + 1) % n, Q = [f[i], f[j], k[j], k[i]]; if (area(Q) * s > 0) fan(Q.map((v) => [v, 0, 0, L * (.15 + .13 * (i % 2)), 2])); }
    if (face) fan(f.map((v, i) => [v, uv[i][0], uv[i][1], q.p ? lit : 1.04 + .12 * q.tilt[1], 0]));
  }
  /** 난간: 잡힌 순간과 튀어 오른 순간에 눌렸다가 떨며 멎음. 떠 둔 화면의 난간을 몇 점 옮겨 덧그림 */
  const RAIL = [1.05, 1.19], sagAt = (b, y, t) => { let v = 0; for (const [e, k] of [[b.grab, .02], [b.up, .05]]) { if (e == null || t < e) continue; const q = t - e; v -= k * Math.exp(-q * 5) * Math.cos(q * 34) * (q < .02 ? q / .02 : 1); } return v * Math.exp(-(((y - b.gy) / 1.1) ** 2)); };
  function strip(b, z0, z1, off) { const X = wall(b), n = 16, a = 2, e = 5.6; for (let i = 0; i < n; i++) { const y0 = a + (e - a) * i / n, y1 = a + (e - a) * (i + 1) / n, q = [[y0, z0], [y1, z0], [y1, z1], [y0, z1]]; fan(q.map(([y, z]) => { const u = scr([X, y, z]); return [[X, y, z + off(y)], u[0], u[1], 1, 0]; })); } }
  function rail() { }
  /** 난간: 손이 먼저 난간을 쥠(그림 287의 손 그대로, 난간 위 끝부터라 손목은 난간 뒤) → 난간벽 뒤에서 솟아올라 난간 위에 웅크림. 그림은 옮기고 난간을 따라 조금 기울이기만 함 */
  function woman(b, t) {
    if (b.grab == null || t < b.grab) return; const ok = G.has("br-a"), e = t - b.up, q = !(e >= 0) ? 0 : 1 - (1 - cl(e / GIRL.up)) ** 3, on = e >= GIRL.up * .75; b.rise = ok && e >= 0 && !on;
    const X = wall(b), y0 = b.gy, o = G.proj(X, y0, GIRL.bz), r = G.proj(X + 1, y0, GIRL.bz + 1), mx = r[0] - o[0], mz = r[1] - o[1], a0 = G.proj(X, y0 - .4, GIRL.bz), a1 = G.proj(X, y0 + .4, GIRL.bz), a = Math.atan2((a0[1] - a1[1]) / mz, (a0[0] - a1[0]) / mx) * GIRL.tilt, ca = Math.cos(a), sa = Math.sin(a), l = Math.sqrt(cl(G.lit(y0).reduce((a, v, i) => a + v * [.3, .59, .11][i], 0) * 2.2)) * 1.12;
    const sag = sagAt(b, y0, t), quad = ([u0, v0, u1, v1], dz) => { const L = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v]) => { const x = (u - GIRL.mid) * GIRL.size, z = (GIRL.bar - v) * GIRL.size; return [o[0] + (x * ca - z * sa) * mx, o[1] + (x * sa + z * ca + dz) * mz, u, v]; }); for (const i of [0, 1, 2, 0, 2, 3]) D.push(L[i][0], L[i][1], 0, 1, L[i][2], L[i][3], l, 0); flush("br-a", PM); };
    flush(); if (b.rise) quad([0, 0, 1, 1], -GIRL.low * (1 - q)); front(b, t); flush(); if (!ok) return;
    if (on) { alive("girl", e - GIRL.up - .15); quad([0, 0, 1, 1], sag - GIRL.low * (1 - q)); BR = FG = NONE; return; } GIRL.hand.forEach((h, i) => { if (t >= b.grab + i * GIRL.second) quad(h, sag); });
  }
  /** 몸보다 앞에 있는 것: 아래 난간벽과 난간 */
  function front(b, t) { if (b.grab == null || t < b.grab) return; const s = Math.abs(sagAt(b, b.gy, t)) > .002; if (b.rise) strip(b, 0, RAIL[0], () => 0); if (s || b.rise) strip(b, RAIL[0], RAIL[1], (y) => sagAt(b, y, t)); }
  function cloud() {
    const L = Math.min(1, lum(2.6) * 1.05); for (const d of dust) { if (d.e < 0) continue; const [x, y, z] = d.p; if (d.dot) { G.blob(x, y, z, d.dot * .5 * G.px, d.dot * .5 * G.px, L * .75, d.a, true); continue; } const q = d.e / d.life, r = d.r * (.5 + 1.6 * Math.sqrt(q)); G.blob(x, y, z, r, r * .85, L * .72, d.a * ss(d.e / .06) * (1 - q) ** 1.4); }
  }
  return { draw, CY, CZ, PICS: [["bw-a", "img/who/burst-wall.webp"], ["bw-b", "img/who/burst-wall-b.webp"], ["br-a", "img/who/burst-rail.webp"]] };
})();
