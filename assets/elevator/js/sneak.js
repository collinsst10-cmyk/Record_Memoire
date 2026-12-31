/**
 * 심야 승강기 — 좀비 몰래 주민 구하기(기획팀 7, 콜린스 2026-12-31 「우리는 둘다 눈치를 봐야하는거지 … 폰 화면 조작으로 게임을 하는 것도 재밌을듯」)
 * 문이 열리면 좀비 둘이 이미 누군가를 뜯어먹고 있고, 그 뒤 옆문 틈에서 주민이 이쪽을 봄. 층 줄: "N:park"(혼자만 둠)
 * 화면을 꾹 누르고 있으면 주민이 살금살금 나오고, 떼면 그 자리에 얼어붙음. 씹는 소리와 어깨가 멈추면(cue) 곧 고개를 듦
 * 고개를 들었을 때 움직이면 들킴 → 주민은 저절로 뛰고 좀비가 달려옴 → 주민이 타자마자 CLOSE. 주민이 좀비보다 멀리 있었으면 잡힘
 * 씹는 동안에도 가만히 두면 주민의 숨이 새어 좀비가 고개를 듦. CLOSE 를 누르면 문소리에 바로 들킴. 떼가 문턱을 넘으면 끝
 * 값은 T 한 곳, 그림은 ART(460~466). 화면에 설명 글을 넣지 말 것(콜린스 「설명 글 넣으면 안됨」)
 */
window.EV = window.EV || {};
EV.sneak = (function () {
  /* 초 · m. eat 씹는 시간(처음 · 뒤로 갈수록) · first 처음 배우는 층의 첫 시간 · cue 멈춘 뒤 고개를 들 때까지(보통, 덜 놀라게) · look 이쪽을 보는 시간 · feint 고개를 들려다 마는 비율(두 번째부터)
     creep 살금살금 빠르기 · grace 고개를 든 뒤 이만큼은 봐줌 · hush 씹는 동안 가만히 있을 수 있는 시간 · flee 주민이 뛰는 빠르기 · rise 좀비가 일어나는 시간 · rush 문턱까지 달려오는 시간(rise 와 더해 2.1초보다 길게) · let 주민이 비집고 들어올 수 있는 문틈 · bar 좀비를 막는 문틈 · most 이 뒤에는 저절로 들킴 */
  const T = { eat: [[2, 2.9], [1.3, 2]], first: 3.6, cue: [.6, .95], look: [1, 1.75], feint: .22, creep: .95, grace: .24, hush: 2.7, wait: 4.5, flee: 3.3, rise: .55, rush: [1.65, 2.1], let: .34, bar: .24, most: 20, y: 3.3 };
  /* 그림 → [너비/높이, 키(m)]. scripts/elevator/sneak.py 가 구움. eat · look · left 는 같은 네모로 잘라 고개만 움직임. 달려오는 몸은 165-1(bite-4 · 5) */
  const ART = { "sn-eat": [1.552, 1.04], "sn-look": [1.552, 1.04], "sn-left": [1.552, 1.04], "sn-bit": [.72, 1.5], "sn-peek": [.402, 1.64], "sn-peek-l": [.402, 1.64], "sn-step": [.431, 1.585], "sn-step2": [.431, 1.585], "sn-stop": [.356, 1.585], "bite-4": [.672, 1.76], "bite-5": [.672, 1.76] }, POSE = { eat: "sn-eat", cue: "sn-eat", look: "sn-look" }, WHO = Object.keys(ART);
  /* 몰래 움직이는 그림이 있는 주민. 없으면 보통 걷는 그림을 씀 */
  const SET = { jogger: 1 };
  for (const k of WHO) EV.RIG[k] = { w: ART[k][0], c: .5, neck: 1.2 };
  const cl = (x) => Math.max(0, Math.min(1, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);
  /** 뜯어먹는 어깨: 물고 당기는 짧은 경련. k 0 이면 뚝 멎음 */
  const gnaw = (f, t, k) => { t = Math.floor(t * 16) / 16; const j = Math.sin(t * 27) * Math.exp(-((t * 2.1) % 1) * 3) * k; f.lean = .045 * j; f.x = f.x0 + .022 * j; };
  /** 달려오는 몸: 두 장을 한 걸음마다 바꿈 */
  const STEP = .125, dash = (f, t, sec) => { const n = Math.floor(t / STEP + 1e-4) + f.odd, u = cl(t / sec); f.y = f.y0 * (1 - u * (.6 + .4 * u)); f.x = f.x0 + (f.x1 - f.x0) * ss(u) + (n % 2 ? .05 : -.05); f.who = f.rig = n % 2 ? "bite-5" : "bite-4"; if (n === f.k) return false; f.k = n; return true; };

  /** 한 층. o 는 game.js 가 주는 것들. 되돌리는 값: "in" 태움 · "left" 못 태움 · null 끝남 */
  async function play(who, o) {
    const { A, st, until, wait } = o, me = o.g, gone = () => o.g !== me || me.over, soft = o.soft, met = EV.store.getItem("ev.sneak") === "1", now = () => o.clock;
    const d = o.sideDoor("near", () => ang), s = d.s; let ang = 0;
    const F = (w, q) => { const f = Object.assign({ who: w, rig: w, kind: "sneak", sneak: true, human: false, h: ART[w][1], ph: 0, step: 0, hold: true, on: false, rv: .9, glow: 1.1, noSmear: true }, q); st.figs.push(f); return f; };
    const eat = F("sn-eat", { x: -s * .52, x0: -s * .52, y: T.y }), v = o.person(who, { x: 0, y: d.y + .3, tx: s * .24, rv: .8, step: 0, sneak: true }); Object.assign(v, { hold: true, on: false, door: d, amp: 0, ph: .25, room: .5, turn: 1 }); st.figs.push(v);
    const way = o.curve(v), L = way.L.slice(), end = L[L.length - 1]; L.push([end[0] + end[2], end[1], 0]); const len = end[0] + end[2], out = way.wall + .2, e0 = Math.max(0, way.wall - .1);          // e0 문틈에서 몸 반쪽이 보이는 자리
    const own = !!SET[who], tall = v.h, wear = (n) => { if (own) { v.who = v.rig = n || who; v.h = n ? ART[n][1] : tall; } };
    let e = e0, off = 0, vel = 0, mode = "eat", t0 = now(), span = met ? rnd(...T.eat[0]) : T.first, round = 0, idle = 0, moved = false, bad = 0, chew = 0, id = null, key = false, sent = false, sign = false, was = now(), start = now(), n = null, res = null, late = 0;
    /* 누름과 뗌은 EV.duo.send 를 거쳐 돌아옴(혼자면 바로). 함께 하기: 둘 다 눌러야 움직이고, 고개를 들었을 때 하나라도 누르고 있으면 들킴 */
    const H = [false, false], two = !!me.duo, press = () => { const h = id != null || key; if (h !== sent && !o.paused()) { sent = h; o.press(h); } }; me.sneak = (w, h) => { H[w] = !!h; };
    const down = (ev) => { if (id == null && !(ev.target.closest && ev.target.closest("button"))) id = ev.pointerId; press(); }, up = (ev) => { if (ev.pointerId === id) id = null; press(); }, clear = () => { id = null; key = false; press(); }, kd = (ev) => { if (ev.code === "Enter" || ev.code === "ArrowUp") { key = true; press(); ev.preventDefault(); } }, ku = (ev) => { if (ev.code === "Enter" || ev.code === "ArrowUp") { key = false; press(); } };
    const ear = [["pointerdown", down], ["pointerup", up], ["pointercancel", up], ["blur", clear], ["keydown", kd], ["keyup", ku]]; ear.forEach(([k, f]) => addEventListener(k, f)); const deaf = () => { ear.forEach(([k, f]) => removeEventListener(k, f)); me.sneak = null; if (sign) EV.cue.off(); sign = false; };
    /** 피 묻은 손자국(js/cue.js): 씹는 동안 손을 떼고 있을 때만, 주민의 발치 쪽 유리에. 고개를 들려 하면 바로 사라짐 */
    const spot = () => { const k = 1.9 / (1.9 + v.y); return [o.toScreen(v.x * o.S.KX * k / o.S.HW, 1.5 - 1.5 * k + .02)]; }, hint = (on) => { if (on === sign) return; sign = on; if (on) EV.cue.on("hold", { size: .19, wait: met || moved ? .75 : .35, at: spot }); else EV.cue.off(); };
    const to = (m) => { mode = m; t0 = now(); if (POSE[m]) eat.who = eat.rig = POSE[m]; };
    /** 길 위 e m 자리에 세움 */
    const place = () => { let i = 1; while (i < L.length - 1 && L[i][0] < e + off) i++; const a = L[i - 1], b = L[i], q = cl((e + off - a[0]) / (b[0] - a[0] || 1)); v.x = (a[1] + (b[1] - a[1]) * q) / o.S.KX; v.y = a[2] + (b[2] - a[2]) * q; const w = Math.atan2(b[1] - a[1], a[2] - b[2]); v.yaw = w * Math.min(1, .45 + .5 * Math.abs(w)) * cl((e - e0) / .4 + .3); v.exit = {}; v.rv = .8 + .2 * cl((e - e0) / .8); };
    const walk = (dt, k) => { e = Math.min(len, e + vel * dt); place(); v.amp = Math.min(1, vel / 1.1) * k; v.step = null; v.ph += vel * dt / (vel > 2 ? 1.9 : 1.05); const m = Math.floor(v.ph * 2); if (m !== n) { if (n != null && vel > .1) A.step(v.y, { x: v.x, run: vel > 2, vol: vel > 2 ? 1 : .22, shoe: o.shoe(who) }); n = m; } };
    /** 몰래 하는 동안의 몸: 문틈 · 두 걸음 · 숨 참기. 걸음마다 그림이 바뀌며 어깨가 조금씩 흔들림 */
    const sneaky = (home) => { if (!own) return; v.step = 0; v.crouch = 0; v.yaw = 0; const k = Math.floor(v.ph * 2) % 2; wear(home ? (s > 0 ? "sn-peek" : "sn-peek-l") : vel > .12 ? (k ? "sn-step2" : "sn-step") : "sn-stop"); v.lean = vel > .12 ? .012 * Math.sin(v.ph * Math.PI * 2) : 0; };
    const board = () => { wear(); res = "in"; v.sneak = false; v.hold = false; v.on = true; v.door = v.exit = null; v.y = -.01; v.crouch = v.yaw = 0; v.rv = 1; v.speed = 1.6; o.board(v); };
    const jolt = (k) => { if (!soft) o.jolt(k); };

    /* ---------- 몰래 ---------- */
    await until(() => {
      const t = now(), dt = Math.min(.05, t - was), q = t - t0; was = t; if (gone()) return true;
      const held = two ? H[0] && H[1] : H[0], any = H[0] || H[1], aboard = res === "in"; hint(mode === "eat" && !aboard && !(two ? H[EV.duo.me] : held));
      if (mode === "eat") {
        gnaw(eat, t, 1); if (t > chew) { chew = t + rnd(.3, .46); A.chew ? A.chew(eat.y, eat.x) : A.play("slip" + (1 + (Math.random() * 3 | 0)), { vol: .3, rate: rnd(.5, .66), lp: 1500, pan: eat.x, hall: true }); }
        if (q > span) { to("cue"); A.hush && A.hush(T.cue[+soft] + .5); gnaw(eat, 0, 0); }
      } else if (mode === "cue") { if (q > T.cue[+soft]) { if (met && round && !late && Math.random() < T.feint) { to("eat"); span = rnd(...T.eat[1]); } else { to("look"); span = rnd(...T.look); late = 0; bad = 0; A.lean ? A.lean("tilt", eat.x) : 0; } round++; } }
      else if (q > span && !aboard) { to("eat"); span = rnd(...T.eat[Math.min(1, (round / 3) | 0)]); idle = 0; }
      if (!aboard) {
        const want = held ? T.creep : 0; vel += (want - vel) * Math.min(1, dt * (want ? 7 : 14)); if (vel < .03) vel = 0; if (held && !moved) { moved = true; try { EV.store.setItem("ev.sneak", "1"); } catch (x) { } }
        /* 가만히 두면 숨이 샘: 어깨가 떨리고, 넘으면 좀비가 듣고 멈춤 */
        if (mode === "eat" && !vel) idle += dt; else if (vel) idle = 0; const lim = moved ? T.hush : T.wait + T.hush, g0 = cl((idle - lim * .5) / (lim * .5)); if (idle > lim && mode === "eat") { idle = 0; late = 1; A.play("breath", { vol: soft ? .3 : .6, pan: v.x, hall: true }); to("cue"); }
        walk(dt, .8); if (vel) v.tilt = 0; v.crouch = .16 + .05 * (mode === "look"); v.tilt = .03 * g0 * Math.sin(t * 38);
        /* 문틈: 씹는 동안에는 나올 듯 말 듯 몸을 내밀고(아직 안 눌렀을 때 더 크게), 고개를 들면 얼른 숨음 */
        { const home = e - e0 < .12 && !vel, to1 = !home ? 0 : mode === "eat" ? (moved ? .06 : .12 - .16 * Math.cos((t - start) * 2.6)) : -.26; off += (to1 - off) * Math.min(1, dt * (mode === "eat" ? 5 : 11)); if (home) v.tilt = own ? 0 : -s * .1 * cl(off / .25); sneaky(home); }
        const sl = .55 * Math.atan(o.S.WALL * o.S.KX / (d.y + 1.9)), a1 = Math.max(sl, .75) + (1.45 - Math.max(sl, .75)) * ss((e - e0) / .5); ang += (a1 - ang) * Math.min(1, dt * 6);
        if (mode === "look" && q > T.grace && (vel > .12 || two && any)) bad += dt; if (bad > .06) return true;
        if (v.y <= .06) board();
      } else if (mode === "look" && q > .3) return true;          // 다 탔는데 안 닫고 있으면 불빛을 보고 옴
      return me.shut || t - start > T.most;
    });
    deaf(); if (gone()) return null; v.tilt = 0;

    /* ---------- 들킴 ---------- */
    const seen = now(), T1 = T.rush[+soft], behind = res !== "in" && v.y > eat.y - .15, inside = e < out; off = 0; if (!inside && !behind) wear(); A.hush && A.hush(.4); eat.who = eat.rig = POSE.look; gnaw(eat, 0, 0); if (A.pounce && !soft) A.play("groan", { vol: .7, rate: .8, pan: eat.x }); jolt(.25);
    let run = null, bit = false; was = now();
    await until(() => {
      const t = now(), dt = Math.min(.05, t - was), q = t - seen; was = t; if (gone()) return true;
      if (res !== "in" && !bit) {
        if (inside) { vel = 0; e = Math.max(0, e - 2.2 * dt); place(); ang = Math.max(0, ang - dt * 4); if (!v.shut && ang < .05) { v.shut = true; A.side("shut", d.y, s); o.drop(v); } }          // 아직 문 안이면 도로 숨고 문을 닫음
        else if (!behind && q > .14) { vel += (T.flee - vel) * Math.min(1, dt * 9); v.crouch = Math.max(0, v.crouch - dt); v.run = cl((vel - 1.4) / 1.4); v.fast = 1; if (v.y > .06) walk(dt, 1); if (v.y <= .06) { if (st.door > T.let) board(); else { v.y = .12; vel = 0; v.amp = v.run = 0; } } }
      }
      if (!run && q > T.rise) {
        o.drop(eat); F("sn-left", { x: eat.x0, y: eat.y + .05 }); run = [0, 1].map((i) => F("bite-4", { x0: eat.x0 + (i ? .5 : -.2) * s, y0: eat.y + i * .5, x: eat.x0, y: eat.y, x1: (i ? .3 : -.24) * s, odd: i, lag: i * .16 })); A.horde && A.horde("run", T1, soft);
        if (behind && !inside) { bit = true; o.drop(v); o.drop(run[1]); run.length = 1; F("sn-bit", { x: v.x * .8, x0: v.x * .8, y: Math.max(v.y, eat.y) - .1, bite: true }); A.play("body1", { vol: soft ? .4 : 1, rate: .85 }); jolt(.4); }          // 하나는 주민에게, 하나는 이쪽으로
      }
      for (const f of st.figs) if (f.bite) gnaw(f, t, 1.5);
      if (run) for (const f of run) { const u = q - T.rise - f.lag; if (u < 0 || f.hit) continue; if (dash(f, u, T1) && !A.horde) A.step(Math.max(.4, f.y), { run: true, x: f.x, vol: 1 }); if (f.y < 2) jolt(.1); if (st.door < T.bar && f.y < .34) { f.y = .3; f.hit = true; const a0 = f.x, X = (f.x < 0 ? 1 : -1) * o.PANE(); until(() => { const e = ss((now() - t) / .15); f.x = a0 + (X - a0) * e; return e >= 1 || gone(); }); A.slam && A.slam(1, .05, "slide"); EV.door.hit(t, .9, { x: X < 0 ? -1 : 1, soft }); jolt(.8); } if (f.y <= .06 && st.door >= T.bar) { me.lostTo = f; for (const x of st.figs) if (x !== f) x.human = true; return true; } }
      return me.shut && st.door <= 0 && run && run.every((f) => f.hit);
    });
    if (gone()) return null; if (me.lostTo) { const last = me.lostTo; me.lostTo = null; if (!await o.hit(last) || gone()) return null; me.pane = true; return res === "in" ? "in" : "left"; }          // 일반은 두드려 밀어내고 생명력 한 칸, 하드코어는 바로 끝
    /* 닫힌 문을 몇 번 치다 멀어짐 */
    for (let i = 0; i < 3; i++) { await wait(.34 + .12 * i); if (gone()) return null; A.slam && A.slam(i % 2, .02, "slide"); EV.door.hit(now(), .5 - .1 * i, { x: i % 2 ? 1 : -1, soft }); }
    me.pane = true; return res === "in" ? "in" : "left";
  }
  return { WHO, ART, T, play };
})();
