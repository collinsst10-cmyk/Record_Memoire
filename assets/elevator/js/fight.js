/**
 * 심야 승강기 — 생명력과 몰아내기(기획팀 6). 콜린스 「생명력 시스템 넣을까? 귀신이 덮치면 터치로 몰아내는데 대신 생명력이 다는거지」 2026-12-31
 * 원칙: 문 앞에서 막으면(닫기 · 문 잡는 손 · 촉수 · 문틈) 생명력은 그대로. 덮친 뒤에 두드려 몰아내면 한 칸 줄어듦. 못 몰아내면 끝, 세 번째 덮침은 몰아낼 수 없음
 * 진행은 game.js 의 fight, 값은 data.js 의 EASY.miss(칸) · EASY.fight. 숫자 · 막대 · 글은 띄우지 않음
 *
 * EV.mash — 두드리기 하나로 쓰는 곳(머리카락 · 문틈도 이것을 씀). 진행 중인 것은 늘 하나
 *   const m = EV.mash.on({ n 횟수, sec 초, at(x, y) 맞은 자리인지(화면 px, 없으면 아무 데나), hit(m, x, y, who), each 함께 할 때 한 사람의 몫, cue { at, wait } 두드릴 자리의 손자국 신호(js/cue.js), nudge(m) 손을 안 댈 때 저 혼자 움찔 })
 *   await until(() => m.done) → m.won. 그리는 쪽은 m.q(0~1 몰아낸 정도) · m.kick(두드린 순간 1 → 0) · m.left(0~1 남은 시간)
 *   여러 손가락을 모두 셈. 시간은 게임 시계로만 흐르고 무작위가 없어 두 휴대폰에서 같게 움직임. 손가락 입력은 game.js 가 mash.route 에서 EV.duo.send → act → mash.tap 으로 돌림
 */
window.EV = window.EV || {};
EV.mash = (function () {
  let m = null;
  const on = (o) => (m = Object.assign({ n: 10, sec: 3.4, c: 0, each: 0, by: [0, 0], q: 0, t: 0, kick: 0, left: 1, idle: 0, done: false, won: false }, o), m.cue && EV.cue.on("tap", Object.assign({ beat() { if (!m || m.done) return; m.kick = Math.max(m.kick, .55); m.nudge && m.nudge(m); } }, m.cue)), m), off = () => { if (m && m.cue) EV.cue.off(); m = null; };
  const end = (won) => { m.done = true; m.won = won; };
  const aim = (x, y) => !!m && !m.done && (!m.at || !!m.at(x, y));
  /** each 는 함께 할 때 한 사람이 적어도 맡을 몫(0~1). 한 사람 것은 n - 그만큼까지만 셈. 맞은 자리인지(aim)는 부르기 전에 봄 */
  function tap(x, y, who = 0) { if (!m || m.done) return false; const top = m.each ? m.n - Math.ceil(m.n * m.each) : m.n; m.c++; m.by[who]++; m.q = Math.min(1, (Math.min(top, m.by[0]) + Math.min(top, m.by[1])) / m.n); m.kick = 1; m.idle = 0; m.cue && EV.cue.poke(x, y); m.hit && m.hit(m, x, y, who); if (m.q >= 1) end(true); return true; }
  function tick(dt) {
    if (!m || m.done) return; m.t += dt; m.kick = Math.max(0, m.kick - dt * 6); m.left = Math.max(0, 1 - m.t / m.sec); m.idle += dt;
    if (!m.cue && m.idle > .55) { m.idle = .1; m.kick = Math.max(m.kick, .55); m.nudge && m.nudge(m); }          // 누르면 밀린다는 것을 글 없이 보여 줌
    if (m.t >= m.sec) end(false);
  }
  /** 상대가 끊겨 혼자 남음: 남은 몫을 혼자 몫으로 줄임 */
  const alone = (k) => { if (m && m.each) { m.by = [m.c / k, 0]; m.n = Math.max(4, Math.round(m.n / k)); m.each = 0; } };
  const api = { on, off, alone, tap, tick, aim, route: (x, y) => aim(x, y) && tap(x, y), get count() { return m ? m.c : -1; }, get now() { return m && !m.done ? m : null; } };
  const mine = (e) => document.body.dataset.mode === "play" && !(e.target.closest && e.target.closest("#pause, #modal, #over"));
  addEventListener("pointerdown", (e) => { if (api.now && mine(e)) api.route(e.clientX, e.clientY); }, true);
  addEventListener("keydown", (e) => { if (api.now && e.code === "Space" && !e.repeat && mine(e)) api.route(innerWidth * .4, innerHeight * .45); }, true);
  return api;
})();
/** 다친 정도: 화면 가장자리의 피(점으로 찍음) · 어두워지는 승강기 불(st.hurt, stage.js) · 심장. lv 0 멀쩡 · 1 · 2 */
EV.hurt = (function () {
  const st = EV.stage.st, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], cl = (x) => Math.max(0, Math.min(1, x));
  let cv, g, lv = 0, v = 0, beat = 9, key = ""; const art = {};
  const rnd = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  /** 가장자리에서 배어 들어온 피. 왼쪽 위 · 오른쪽 아래가 더 짙고, 위에서는 몇 줄기가 흘러내림. 가운데는 비워 둠 */
  function paint(w, h, n, soft) {
    const id = [w, h, n, soft].join(); if (art[id]) return art[id]; const c = document.createElement("canvas"); c.width = w; c.height = h; const k = c.getContext("2d"), I = k.createImageData(w, h), d = I.data, R = rnd(41), G = Array.from({ length: 1024 }, R), q = (t) => t * t * (3 - 2 * t);
    const nz = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = q(x - a), e = q(y - b), f = (i, j) => G[((b + j) & 31) * 32 + ((a + i) & 31)]; return (f(0, 0) * (1 - u) + f(1, 0) * u) * (1 - e) + (f(0, 1) * (1 - u) + f(1, 1) * u) * e; };
    const run = Array.from({ length: n > 1 ? 11 : 6 }, () => ({ x: R() < .5 ? R() * w * .3 : w * (.7 + R() * .3), l: h * (.06 + R() * (n > 1 ? .26 : .14)), r: 1 + R() * 1.8 })), D = n > 1 ? w * .21 : w * .12;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, (w - 1 - x) * 1.7, y * .8, (h - 1 - y) * .8), side = 1 + .5 * Math.cos((x / w - .1) * 3) * Math.cos(y / h * 3.4), m = nz(x / 26, y / 26) * .6 + nz(x / 9 + 7, y / 9) * .3 + nz(x / 3, y / 3 + 5) * .1; let a = cl((D * side * (.35 + 1.1 * m) - e) / (D * .7));
      if (!soft) for (const p of run) if (Math.abs(x - p.x - 1.5 * Math.sin(y / 17 + p.r * 9)) < p.r * (y > p.l - 4 ? 1.35 : 1) && y < p.l) a = Math.max(a, .8);
      const o = (y * w + x) * 4, z = B[(y & 3) * 4 + (x & 3)] / 16; if (a <= .02 || a < z * .55) continue; const l = Math.floor((.35 + .65 * m) * 4 + z * .8) / 4;
      if (soft) { d[o] = 4; d[o + 1] = 5; d[o + 2] = 5; } else { d[o] = 13 + 40 * l; d[o + 1] = 3 + 4 * l; d[o + 2] = 3 + 3 * l; } d[o + 3] = 255 * Math.min(.94, Math.ceil(a * 5) / 5);
    }
    k.putImageData(I, 0, 0); return (art[id] = c);
  }
  /** flash: 덮친 동안 가장자리가 조여 옴(0~1) */
  function tick(t, dt, soft, sound) {
    const m = document.querySelector("#cv"); if (!cv) { cv = document.createElement("canvas"); cv.id = "hurt"; cv.setAttribute("aria-hidden", "true"); m.after(cv); g = cv.getContext("2d"); }
    v += (lv - v) * Math.min(1, dt * 3); st.hurt = v; if (!lv) { if (key) { key = ""; cv.hidden = true; } return; }
    const k = [m.width, m.height, lv, !!soft].join(); if (k !== key) { key = k; cv.hidden = false; cv.width = m.width; cv.height = m.height; g.drawImage(paint(m.width, m.height, lv, soft), 0, 0); }
    beat += dt; const T = lv > 1 ? 1.05 : 1.9; if (beat > T) { beat = 0; sound && sound(lv); } cv.style.opacity = (lv > 1 ? .8 : .72) + .2 * Math.exp(-beat * 5);
  }
  const set = (n) => { lv = Math.max(0, Math.min(2, n)); if (!n) { v = 0; st.hurt = 0; } };
  return { set, tick, get lv() { return lv; } };
})();
