/* 심야 승강기 — 걷는 영상에서 만든 한 바퀴 그림판(img/walk/이름.webp)으로 걷는 사람(캐릭터팀 3).
   만드는 코드: 프로젝트 폴더 elevator/motion/src/vidsheet.py → vidfix.py(디딘 발이 밀리지 않게 고침). 얼굴은 원래 그림을 얹은 것이라 얼굴만 다른 괴물(-x)도 걸음이 똑같음.
   뛰기 · 손 뻗기 · 고개 꺾기 · 뒷모습은 여기에 없으므로 그때는 js/body.js 의 걸음으로 그림(한 번 넘어가면 그 사람은 끝까지 그대로) */
EV.vid = (function () {
  /* n 장수 · w h 한 장 크기 · cols rows 놓인 칸 · mid 두 다리 사이 · cx 몸 가운데 · ground 발바닥 · hip 다리를 늘이기 시작하는 곳(점) · contact 왼발이 닿는 장 · hand 장마다 두 손의 가운데(왼쪽 x y · 오른쪽 x y, 목줄을 쥐는 자리) */
  const NUN = {n: 8, w: 112, h: 288, cols: 4, rows: 2, mid: 56, cx: 56, ground: 280, hip: 284, contact: 0}, META = {nun: NUN, "nun-near": NUN, "nun-bow": NUN, carry: {n: 24, w: 156, h: 288, cols: 7, rows: 4, mid: 78.0, cx: 78.0, ground: 280.0, hip: 151.1, contact: 0}, doyun: {n: 27, w: 119, h: 288, cols: 7, rows: 4, mid: 55.5, cx: 55.5, ground: 280.0, hip: 158.0, contact: 12.4}, park: {n: 25, w: 116, h: 288, cols: 7, rows: 4, mid: 50.0, cx: 52.0, ground: 280.0, hip: 227.9, contact: 13.5}, granny: {n: 28, w: 131, h: 288, cols: 7, rows: 4, mid: 54.8, cx: 54.1, ground: 280.0, hip: 229.9, contact: 25.9}, hood: {n: 24, w: 124, h: 288, cols: 7, rows: 4, mid: 51.1, cx: 53.7, ground: 280.0, hip: 226.8, contact: 14.2}, guard: {n: 25, w: 111, h: 288, cols: 7, rows: 4, mid: 55.2, cx: 55.8, ground: 280.0, hip: 192.7, contact: 15.2}, walker: {n: 23, w: 117, h: 288, cols: 7, rows: 4, mid: 56.5, cx: 57.8, ground: 280.0, hip: 203.3, contact: 1.3, hand: [12,161,86,141,12,162,86,142,12,162,87,145,12,162,91,153,14,161,93,156,15,160,95,157,16,156,98,158,21,149,102,158,23,146,103,158,25,144,104,158,27,143,104,160,27,142,106,161,27,143,106,161,27,145,106,162,26,147,106,162,21,155,104,161,19,157,103,159,18,158,102,157,16,159,98,154,13,158,92,146,13,158,91,144,12,158,90,143,12,160,88,141]}};
  const EH = 1.5, buf = new Float32Array(36 * 8), of = (who) => META[who.replace(/-[xz]$/, "")], ready = {}; let n = 0;
  const other = (f) => f.run > .02 || f.armF > .02 || f.crouch > .02 || f.noArm || f.neck || Math.abs(f.tilt || 0) > .02 || (f.style && f.style.face === -1);
  /** 지금 이 사람을 그림판으로 그릴지 */
  const use = (f) => { if (!ready[f.who] || f.coded === f.who) return false; if ((EV.body.CUT[f.rig] || {}).whole) return !f.hold && (f.amp == null ? 1 : f.amp) > .05;/* 통째로 움직이는 사람은 달려들 때도 같은 걸음 */ if (other(f)) { f.coded = f.who; return false; } return true; };
  const put = (x, z, u, v, k, g) => { buf.set([x, z, u, v, k, 1, g, 0], n * 8); n++; };
  function mesh(f, X, K) {
    const m = of(f.who), h = f.h, q = h / (m.ground - 1.4), amp = Math.min(1, f.amp == null ? (f.step == null ? 1 : f.step) : f.amp), u0 = (f.ph || 0) * 2, st = (Math.floor(u0) + .5) / 2, ph = st + ((f.ph || 0) - st) * Math.min(1, amp * 1.4);          // 설 때(amp → 0) 두 발을 모음
    const i = Math.floor(((m.contact + ph * m.n + .5) % m.n + m.n) % m.n), cu = i % m.cols, cv = Math.floor(i / m.cols), k = K(0), t = (f.turn == null ? 1 : f.turn) * EV.body.wide(f.yaw || 0), L = m.h - m.hip, W = m.w * m.cols, H = m.h * m.rows;
    const e = [0, .5].map((a) => { const p = WALK.foot(ph + a, 1, 0, f.fast || 0).f; return (EH * (K(p) / k - 1) - p * .14) * amp; });          // 디딘 발이 바닥에 붙도록 다리만 조금 늘이고 줄임(m)
    const at = (u, v, dz) => { const z = (m.ground - v) * q, zz = z - dz * Math.max(0, (v - m.hip) / L); put(X + ((u - m.cx) * q + (f.lean || 0) * z / h) * t, zz, (cu * m.w + Math.max(.6, Math.min(m.w - .6, u))) / W, (cv * m.h + Math.max(.6, Math.min(m.h - .6, v))) / H, k, z / h); };
    const quad = (a, b, y0, y1, da, db) => { at(a, y0, da); at(b, y0, db); at(a, y1, da); at(b, y0, db); at(b, y1, db); at(a, y1, da); }, y = m.hip + L * .55, c = m.mid, d = 5; n = 0;
    quad(0, m.w, 0, m.hip, 0, 0); quad(0, c - d, m.hip, y, e[0], e[0]); quad(c - d, c + d, m.hip, y, e[0], e[1]); quad(c + d, m.w, m.hip, y, e[1], e[1]); quad(0, c, y, m.h, e[0], e[0]); quad(c, m.w, y, m.h, e[1], e[1]);
    const j = i * 4, hold = m.hand && [0, 2].map((o) => [X + ((m.hand[j + o] - m.cx) * q + (f.lean || 0) * .45) * t, (m.ground - m.hand[j + o + 1]) * q, 0]);
    return { data: buf.subarray(0, n * 8), n, tex: "v:" + f.who, hold };
  }
  return { META, use, mesh, has: (who) => !!of(who), ready };
})();
