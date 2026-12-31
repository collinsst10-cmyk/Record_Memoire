/**
 * 심야 승강기 — 저주(기획팀 11, 콜린스 2026-12-31 「일정수 이상 못구하면 죽는걸로 하자. 저주때문에」)
 * 진짜 주민을 두고 갈 때마다 하나씩 쌓이고, EASY.curse 명째에 두고 온 사람들이 승강기로 찾아와 판이 끝남. 난이도가 따로 정하면 EASY.L.curse. 모드(일반 · 하드코어)와는 상관없음. 돌아온 귀신(js/back.js)을 막아도 줄지 않음
 * 쌓인 정도는 글 · 숫자 없이: 두고 내려가는 동안 등이 한 번 약해지고 → 검은 손자국과 그을음이 가장자리에서 번짐(생명력의 피는 붉고 심장에 맞춰 뛰지만 이것은 검고 가만히 있음) · 승강기 등이 어두워짐 · 등 뒤의 숨이 잦아짐 · 승객 화면 뒷줄에 두고 온 사람이 서 있음(hud.js)
 * 마지막 하나 전(lv 4)에는 손자국이 온 틀을 덮고 등이 자꾸 꺼질 듯함
 * 셈은 두고 온 사람 목록(g.left)의 길이뿐이라 함께 하기의 두 휴대폰에서 같음. 끝 장면은 js/inside.js 의 haunt
 */
window.EV = window.EV || {};
EV.curse = (function () {
  const st = EV.stage.st, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], cl = (x) => Math.max(0, Math.min(1, x)), KID = ["doyun", "walker"];          // KID 끝 장면에 귀신으로 세우지 않는 주민(학생 · 강아지 주민)
  /* breath 숨 사이(초) · lamp 등이 어두워지는 정도 · dip 등이 약해지는 사이(초). 모두 lv 0~4 */
  const T = { breath: [0, 0, 17, 11, 6], lamp: [0, .07, .15, .24, .36], dip: [0, 0, 0, 0, 7] };
  /* 손자국 [나오는 lv, 가로, 세로(화면의 비율), 길이(화면 너비의 비율), 기울기, 뒤집기, 미끄러진 길이(손 길이의 배)] */
  const HAND = [[1, .035, .4, .25, .5, 0, .9], [2, .07, .63, .27, .9, 0, .5], [2, .3, .035, .25, 2.7, 1, 0], [3, .03, .2, .3, .25, 0, 1.4], [3, .6, .03, .28, -2.8, 0, 0], [3, .2, .97, .28, .2, 1, 0], [3, .985, .3, .2, -.7, 1, .6], [4, .1, .06, .33, 2.2, 1, 0], [4, .05, .82, .33, .7, 0, 0], [4, .1, .51, .29, .35, 1, 1.1], [4, .45, .985, .32, -.15, 0, 0], [4, .8, .025, .28, -2.5, 0, 0], [4, .985, .79, .22, -.9, 1, .4], [4, .44, .05, .3, 3, 0, 0]];
  let cv, g, lv = 0, v = 0, key = "", was = 0, puff = 0, dip = 0; const art = {};
  const limit = () => (EV.EASY.L && EV.EASY.L.curse) || EV.EASY.curse, due = (n) => n >= limit();
  /** 두고 온 수 → 0~4. 4 는 언제나 「하나만 더 두면 끝」 */
  const level = (n) => (n <= 0 ? 0 : n >= limit() - 1 ? 4 : Math.min(3, Math.ceil(n * 4 / (limit() - 1))));
  function paint(w, h, n) {
    const id = [w, h, n].join(); if (art[id]) return art[id]; let r = 77; const R = () => (r = r * 16807 % 2147483647) / 2147483647, G = Array.from({ length: 1024 }, R), q = (t) => t * t * (3 - 2 * t), a = new Float32Array(w * h);
    const nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = q(x - i), e = q(y - j), f = (p, s) => G[((j + s) & 31) * 32 + ((i + p) & 31)]; return (f(0, 0) * (1 - u) + f(1, 0) * u) * (1 - e) + (f(0, 1) * (1 - u) + f(1, 1) * u) * e; };
    const D = w * [0, .045, .07, .095, .125][n]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = nz(x / 31, y / 31) * .55 + nz(x / 10 + 5, y / 10) * .3 + nz(x / 3, y / 4) * .15, e = Math.min(x, (w - 1 - x) * 3.4, y * .75, (h - 1 - y) * .8); a[y * w + x] = cl((D * (.2 + 1.6 * m) - e) / (D * .8)) * .9; }          // 그을음: 가장자리에서 얼룩덜룩하게
    for (const [from, X, Y, L0, rot, flip, slip] of HAND) if (n >= from) { const L = L0 * w, cx = X * w, cy = Y * h, c = Math.cos(rot), s = Math.sin(rot), f = flip ? -1 : 1, Q = Math.ceil(L * .85), S = Math.round(slip * L);
      for (let i = -Q; i <= Q; i++) { let low = -1e4, k = 0; const col = .35 + .65 * nz(i / 1.7 + 40, from * 3); for (let j = -Q; j <= Q + S; j++) { const p = j <= Q ? EV.marks.press("man", (i * c + j * s) * f / L, (j * c - i * s) / L) : 0, x = Math.round(cx + i), y = Math.round(cy + j); let t = p * (.72 + .5 * nz(x / 2.3, y / 2.3)); if (p > .3) { low = j; k = p; } else if (j - low < S) t = Math.max(t, k * col * .8 * (1 - (j - low) / S)); if (t > .04 && x >= 0 && y >= 0 && x < w && y < h) a[y * w + x] = Math.max(a[y * w + x], Math.min(.97, t)); } } }          // 손자국: 위에서 아래로 끌림
    const c = document.createElement("canvas"); c.width = w; c.height = h; const k = c.getContext("2d"), I = k.createImageData(w, h), d = I.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = i * 4, z = B[(y & 3) * 4 + (x & 3)] / 16, t = a[i]; if (t < .06 || t < z * .6) continue; d[o] = 5; d[o + 1] = 6; d[o + 2] = 6; d[o + 3] = 255 * Math.min(.95, Math.ceil(t * 5) / 5); }
    k.putImageData(I, 0, 0); return (art[id] = c);
  }
  /** now: 판을 (다시) 시작할 때. 아니면 등이 약해진 사이에 번짐 */
  function set(n, now) { const to = level(n); if (now) { lv = to; v = T.lamp[lv]; was = 0; puff = 6; dip = 0; } else if (to !== lv) { st.sag = st.t; st.sag1 = true; was = .14; lv = to; puff = 3.2; dip = 2; } }
  /** live 판이 이어지는 중 · quiet 문이 닫힌 동안(숨은 이때만. 걸어오는 소리와 섞이지 않게) */
  function tick(dt, live, quiet, soft, breath) {
    const m = document.querySelector("#cv"); if (!cv) { cv = document.createElement("canvas"); cv.id = "curse"; cv.setAttribute("aria-hidden", "true"); m.after(cv); g = cv.getContext("2d"); }
    v += (T.lamp[lv] - v) * Math.min(1, dt * 4); st.curse = v; if (!lv) { if (key) { key = ""; cv.hidden = true; } return; } if (was > 0) { was -= dt; return; }
    const k = [m.width, m.height, lv].join(); if (k !== key) { key = k; cv.hidden = false; cv.width = m.width; cv.height = m.height; g.drawImage(paint(m.width, m.height, lv), 0, 0); } if (!live) return;
    if (T.breath[lv] && (puff -= dt) <= 0 && quiet) { puff = T.breath[lv]; breath(lv, soft); }
    if (T.dip[lv] && !st.calm && (dip -= dt) <= 0 && quiet) { dip = T.dip[lv]; st.sag = st.t; st.sag1 = false; }
  }
  /** 끝 장면에 설 사람. 앞에 설 사람이 맨 뒤: 변한 얼굴 그림이 있는 사람 > 어른 > 노인. 아이뿐이면 얼굴 없는 회사원 */
  function cast(left) { const F = EV.back.FACE, w = (h) => (F[h] ? 2 : /granny|grandpa/.test(h) ? 0 : 1), l = left.filter((h) => !KID.includes(h)).sort((a, b) => w(a) - w(b)); if (!l.length) l.push("park"); return l.map((h) => ({ n: h, x: F[h] || (h === "park" ? "park-x" : h) })); }
  return { set, tick, due, limit, level, cast, KID, get lv() { return lv; } };
})();
