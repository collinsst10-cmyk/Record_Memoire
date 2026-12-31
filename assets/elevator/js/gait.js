/* 심야 승강기 — 괴물마다의 걸음(캐릭터팀 3). f.path = EV.gait.tall({ from: 9.5, near: 2.4, far: 2 }) 처럼 넣으면 game.js 의 step 이 그대로 따라감.
   near: 문 앞 4.5m 를 오는 시간(초, 멈춤까지 넣은 값) · far: 그 앞을 오는 시간(초). 서 있거나 돌아서는 시간은 따로 더해짐(f.lead 초).
   돌려주는 값: y ph amp run fast crouch armF breath + 필요할 때만 who neck tilt yaw lean style, state */
EV.gait = (function () {
  const HZ = 1 / 120, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  /** 짧은 시간마다 계산해 둔 줄 → t(초)로 꺼내는 함수 */
  function tape(K, lead) {
    const last = K.length - 1, f = (t) => { const x = cl(t / HZ, 0, last), i = Math.floor(x), a = K[i], b = K[Math.min(last, i + 1)], o = Object.assign({}, a); for (const k in a) if (typeof a[k] === "number") o[k] = mix(a[k], b[k], x - i); o.done = false; return o; };
    f.total = last * HZ; f.lead = lead; return f;
  }
  const base = { amp: 0, run: 0, fast: 0, crouch: 0, armF: 0, breath: 0 };
  /** 18 너무 큰 주민: 천장에 머리를 댄 채 hold 초 서 있다가 고개와 어깨를 숙이고, 한 발씩 무겁게. 디딜 때 울림은 game.js 의 f.heavy */
  function tall({ from = 8.6, near = 2.4, far = 1.6, hold = 2, bow = .9, stride = 2.2 } = {}) {
    const K = []; let y = from, ph = .2, amp = 0, t = 0; const lead = hold + bow, v1 = (from - 4.5) / far, v2 = 4.5 / near;
    for (; y > -.06 && t < 20; t += HZ) {
      const b = ss((t - hold) / bow), go = ss((t - hold - bow * .6) / .5), w = Math.cos(4 * Math.PI * (ph - .06)), v = (y > 4.5 ? v1 : v2) * go * (1 - .55 * w); amp += (go * 1.0 - amp) * Math.min(1, HZ * 9);
      y -= v * HZ; ph += v * HZ / stride; const sink = Math.exp(-(((ph * 2) % 1) / .16)) * go;
      K.push({ ...base, y, ph, amp: amp * stride / WALK.STRIDE, crouch: .085 * b + .035 * sink, neck: -.075 * b - .02 * sink, tilt: .1 * b * Math.sin(2 * Math.PI * (ph - .2)), breath: .012 * (1 - b) * Math.sin(t * 2.4), style: { arms: .45, bob: .8, sway: 1.25 }, state: t < hold ? "stand" : b < 1 ? "bow" : "come" });
    }
    return tape(K, lead);
  }
  /** 3 웃는 경비원: 반 걸음마다 딱 멈춤. 등 밑(at m)에서 stare 초 서 있는 사이에 웃는 얼굴로 바뀌고, 다시 끊어 옴. 멈춤도 near 안에 들어 있어 도착하는 시간은 남과 같음 */
  function grin({ from = 9.5, near = 2.4, far = 2, at = 3.1, stare = .75, who = "guard", to = "guard-x" } = {}) {
    at = Math.min(at, from - 1); const K = [], G = .58, L = WALK.STRIDE / 2; let t = 0; const n1 = Math.round((from - at) / L), a = (from - at) / n1, n2 = Math.ceil((at + .06) / L), b = (at + .06) / n2;
    const T1 = (from > 4.5 ? far + near * (4.5 - at) / 4.5 : near * (from - at) / 4.5), T2 = Math.max(.9, near * at / 4.5 - stare), p1 = T1 / n1, p2 = T2 / n2, all = T1 + stare + T2;
    for (; t <= all + .05; t += HZ) {
      let y, ph, q, amp; if (t < T1) { const u = t / p1, j = Math.floor(u); q = ss((u - j) / G); y = from - a * (j + q); ph = (j + q) / 2 + .22; amp = 1; }
      else if (t < T1 + stare) { y = at; ph = n1 / 2 + .22; amp = 1; q = 1; } else { const u = (t - T1 - stare) / p2, j = Math.floor(u); q = ss((u - j) / G); y = at - b * (j + q); ph = (n1 + j + q) / 2 + .22; amp = 1; }
      const w = t - T1; K.push({ ...base, y, ph, amp, who: w > stare * .45 ? to : who, state: w < 0 ? "come" : w < stare ? "stare" : "grin" });
    }
    return tape(K, 0);
  }
  /** 29 승강기 줄을 감은 정비공: 등이 켜지면 고개를 떨군 채 서 있다가(hold) 머리를 들고, 쇠지레를 끌며 한 발씩. 쇠지레 쪽 발은 짧게 끌려옴. 끌리는 끝은 walk.js 의 drag 가 바닥에 붙임 */
  function haul({ from = 3.2, time = 1.9, hold = .55, stride = 2 } = {}) {
    const K = []; let y = from, ph = .3, t = 0; const n = Math.max(2, Math.round(from / (stride / 2))), D = from + .06, W = time;
    for (; t <= hold + W + .02; t += HZ) {
      const wake = ss((t - hold * .55) / .16), w = cl((t - hold) / W) * n, i = Math.min(n - 1, Math.floor(w)), q = ss((w - i) / .72), d = D * (i + q) / n, land = t > hold ? Math.exp(-(w - i) * 7) : 0, move = Math.sin(Math.PI * q);          // 디딘 뒤 잠깐 무게를 실었다가 다음 발
      K.push({ ...base, y: from - d, ph: ph + d / stride, amp: ss((t - hold) / .25) * stride / WALK.STRIDE, crouch: .03 + .05 * land + .02 * (1 - wake), neck: -.05 * (1 - wake) - .025 * land, tilt: .3 * (1 - wake) + .05 * Math.sin(Math.PI * (i + q)), lean: .03 * Math.cos(Math.PI * (i + q)), style: { arms: .3, sway: 1.7, bob: .7, armD: .1, sag: -.07 }, breath: .016 * Math.sin(t * 5) * (1 - move), state: t < hold ? "stand" : "come" });
    }
    return tape(K, hold);
  }
  /** 18 너무 큰 주민(등이 꺼졌다 켜진 뒤): 웅크리고 있다가(hold) 세 번에 나눠 천장까지 일어섬(rise) → 잠깐 내려다보고 → time 초에 문턱까지 */
  function loom({ from = 3.4, time = 1.6, hold = .35, rise = .75, stride = 2.2 } = {}) {
    const K = []; let ph = .25; const T = hold + rise, D = from + .06, n = Math.max(2, Math.round(from / (stride / 2)));
    for (let t = 0; t <= T + time + .02; t += HZ) {
      const q = cl((t - hold) / rise) * 3, j = Math.min(2, Math.floor(q)), up = (j + ss((q - j) / .55)) / 3, w = cl((t - T - .12) / (time - .12)) * n, i = Math.min(n - 1, Math.floor(w)), s = ss((w - i) / .75), d = D * (i + s) / n, go = ss((t - T - .12) / .2), land = go * Math.exp(-(w - i) * 7);
      K.push({ ...base, y: from - d, ph: ph + d / stride, amp: go * stride / WALK.STRIDE, crouch: .52 * (1 - up) + .05 * go + .04 * land, neck: -.12 * (1 - up) - .04 * go, tilt: .28 * (up - go * .75) , breath: .015 * Math.sin(t * 7) * (1 - go), style: { arms: .45, bob: .8, sway: 1.25 }, state: t < hold ? "stand" : t < T ? "rise" : "come" });
    }
    return tape(K, T);
  }
  /** 30 문틈에 눌린 주민: 얇은 몸이 바람에 흔들리는 종이처럼 옆으로 휘청이며 빠르게. 휘청인 끝마다 잠깐 걸림 */
  function reed({ from = 3.6, time = 1.5, hold = .4 } = {}) {
    const K = [], D = from + .06;
    for (let t = 0; t <= hold + time + .02; t += HZ) {
      const u = cl((t - hold) / time), k = 5, b = u * k, i = Math.floor(b), s = (i + ss((b - i) / .6)) / k, d = D * mix(u, s, .75), go = ss((t - hold) / .1), sw = Math.sin(Math.PI * (s * k + .5)) * go;
      K.push({ ...base, y: from - d, ph: .2 + d / .62, amp: .5 * go, lean: .13 * sw, tilt: -.34 * sw + (t < hold ? .5 * ss((t - hold * .5) / .05) : .5 * (1 - go)), crouch: 0, style: { sway: 1.5, bob: 1.6, head: 0 }, state: t < hold ? "stand" : "come" });
    }
    return tape(K, hold);
  }
  /** 31 낮게 달려오는 주민(그림판 beast.js 의 crawl): 네 발로 확 달리고 뚝 멈추기를 되풀이. 마지막에는 멈추지 않고 달려온 그대로 문 앞 leapAt m 에서 몸을 던짐(leap 0~1, 그림이 crawl-reach 로 바뀜) */
  function dash({ from = 5, time = 2, burst = 3, leapAt = 1.15, leap = .24 } = {}) {
    const K = [], D = from - leapAt, T = time - leap, P = T / burst;
    for (let t = 0; t <= time + .02; t += HZ) {
      const i = Math.min(burst - 1, Math.floor(t / P)), last = i === burst - 1, q = cl((t - i * P) / P / (last ? 1 : .58)), e = last ? q * .7 + q * q * .3 : q < 1 ? q * q * (3 - 2 * q) * .5 + q * .5 : 1, d = D * (i + e) / burst, L = cl((t - T) / leap), l = L * L * .4 + L * .6, stop = q >= 1 ? (t - i * P) / P - .58 : 0;
      K.push({ ...base, y: from - d - (leapAt + .06) * l, ph: d / 1.15, amp: t < T && q < 1 ? 1 : 0, tilt: stop > .1 && t < T ? .32 * (i % 2 ? -1 : 1) : 0, coil: t >= T ? 1 - L : last ? ss((q - .7) / .3) : ss((stop - .22) / .2) * .6, leap: L, state: L ? "leap" : q < 1 || last ? "dash" : "stop" });
    }
    return tape(K, 0);
  }
  /** 11 방금 태운 할머니: 굽은 몸으로 종종걸음을 치며 전속력으로 달려와 stop m 에서 우뚝 서서 hold 초 봄 → 다시 걸어 들어옴 */
  function hag({ from = 9.5, stop = 1.8, run = 1.5, hold = .8, last = 1.1 } = {}) {
    const K = [], D = from - stop, up = .3, dn = .22, v0 = D / (run - up / 2 - dn / 2); let y = from, ph = .3, amp = 0, t = 0, T = 0; const style = { arms: .7, bob: 1.1, sway: 1.7, head: .5 };
    const put = (v, r, x) => { const st = mix(WALK.STRIDE, 2.3, r); amp += ((v < .03 ? 0 : r > .1 ? .68 : .8) - amp) * Math.min(1, HZ * (v < .03 ? 16 : 20)); y -= v * HZ; ph += v * HZ / (st * Math.max(amp, .35)); K.push({ ...base, y, ph, amp, run: r, style, ...x }); t += HZ; };
    while (y > stop + .004 && t < 9) { const v = Math.min(v0 * ss(t / up), Math.sqrt(2 * v0 / dn * Math.max(0, y - stop)) + .03), r = ss((v - 1.2) / 1.6); put(v, r, { crouch: .1 + .03 * Math.sin(ph * 4 * Math.PI), neck: -.055, tilt: .07 * Math.sin(ph * 2 * Math.PI), fast: 1, state: "come" }); }
    for (T = t; t - T < hold;) { const q = t - T, j = ss((q - hold * .35) / .09); put(0, 0, { crouch: .1 + .05 * Math.exp(-q * 9) * Math.cos(q * 16), neck: -.055 + .02 * j, tilt: .3 * j, breath: .013 * Math.sin(q * 17), state: "stare" }); }          // 서서 보다가 고개를 툭 기울임
    for (T = t; y > -.06;) { const q = t - T; put(stop / last * 1.08 * ss(q / .15), 0, { crouch: .1, neck: -.035, tilt: .3, state: "cross" }); }
    return tape(K, run + hold);
  }
  /** 할머니가 등을 보이고 hold 초 서 있다가: turn true 면 돌아서서 걸어옴(시민), false 면 뒷걸음으로 caught m 까지 오다가 들켜서 charge(5 뒤로 걷는 할머니). 처음 hold 초는 둘이 똑같음 */
  function back({ from = 8, near = 2.4, far = 1.6, hold = 1.5, turn = true, spin = .9, who = "granny", look, peek = 0, caught = 3.1 } = {}) {
    const K = [], BS = { face: -1, dir: -1, sway: 1.35, arms: .7 }, S = WALK.STRIDE * .8, B = look || who + "-b", v1 = (from - 4.5) / far, v2 = 4.5 / near, bs = { face: -1 }; let y = from, ph = turn ? .25 : 40.25, amp = 0, t = 0;
    for (; y > -.06 && t < 20; t += HZ) {
      const q = t - hold, br = .005 * Math.sin(t * 2.2);
      if (turn) {                                                             // 제자리에서 작은 걸음으로 돌아섬. 옆을 지날 때 앞모습으로 바뀜. 고개가 몸보다 먼저
        const u = ss(q / spin), a = Math.PI * u, front = u > .5, go = ss((q - spin * .72) / .4), v = (y > 4.5 ? v1 : v2) * go; amp += ((q > 0 && u < 1 ? .42 : 0) * (1 - go) + .8 * go - amp) * Math.min(1, HZ * 12);
        y -= v * HZ; ph += Math.max(v * HZ / S, q > 0 && u < 1 ? HZ * 1.15 * (1 - go) : 0); K.push({ ...base, y, ph, amp, breath: br * (1 - go), who: front ? who : B, yaw: front ? a - Math.PI : a, style: front ? {} : bs, state: q < 0 ? "stand" : u < 1 ? "turn" : "come" });
      } else {                                                                // 뒤로 걷기 = 멀어지는 걸음을 거꾸로 돌린 것(dir -1 · ph 가 줄어듦): 발끝부터 뒤로 더듬어 딛고 무게를 옮김
        if (y <= caught) break;
        const go = ss(q / .45), c = Math.cos(4 * Math.PI * (ph + .12)), v = mix(v2 * .72, v1, cl((y - 4) / 3)) * go * (1 - .3 * c); amp += (go * .92 - amp) * Math.min(1, HZ * 9);
        y -= v * HZ; ph -= v * HZ / (WALK.STRIDE * Math.max(amp, .4)); K.push({ ...base, y, ph, amp, breath: br, who: B, yaw: .09 * Math.sin(2 * Math.PI * ph) * amp, crouch: .025 * go, pitch: .05 * go, tilt: 0, style: q < 0 ? bs : BS, state: q < 0 ? "stand" : "come" });
      }
    }
    if (!turn) { const w = charge(K[K.length - 1], { look: peek ? B + "-f" : null, peek }); for (let q = HZ; q <= w.total; q += HZ) { const k = w(q); delete k.done; K.push(k); } }
    return tape(K, hold + (turn ? spin : 0));
  }
  /** 5 들킨 뒤: 발을 든 채로 freeze 초 딱 멈춤(고개만 까딱) → 등을 보인 채 전력으로 뛰어옴. f 지금의 사람(y · ph · amp 를 이어받으니 뒷걸음 어디에서나 부를 수 있음)
      time 뛰는 초 · to 뛰어가 닿을 자리 · peek m 에서 머리만 돌아와 look 그림이 됨(look 을 비우면 끝까지 뒤통수) */
  function charge(f, { freeze = .55, time = .85, to = -.06, peek = 1.2, look = "granny-b-f" } = {}) {
    const K = [], from = f.y, D = from - to, a0 = f.amp || 0, st = { ...(f.style || {}), face: -1, dir: -1 }; let y = from, ph = f.ph || 40.25, amp = a0, seen = -1;
    for (let t = 0; t <= freeze + time + .04; t += HZ) {
      const q = t - freeze, on = ss(q / .16), u = cl(q / time), d = D * (u * u * .55 + u * .45);
      const ny = from - d, dy = y - ny, run = on; amp = mix(a0, .84, on); y = ny; ph -= dy / (WALK.stride(run, 0) * Math.max(amp, .4)); if (look && seen < 0 && y <= peek && q > 0) seen = t;
      const tick = ss((t - freeze * .45) / .05) * (1 - on), s = seen < 0 ? 0 : ss((t - seen) / .06), w = 2 * Math.PI * ph;
      K.push({ ...base, y, ph, amp, run, who: s > .5 ? look : f.who, crouch: mix(f.crouch || 0, .07, on), pitch: mix(f.pitch || 0, .3, on), yaw: mix(f.yaw || 0, .2 * Math.sin(w), on), lean: .035 * Math.sin(w) * on, tilt: .13 * tick + .1 * Math.sin(w * 2) * on * (1 - s) - .28 * s, neck: .03 * s, style: q < 0 ? st : { ...st, arms: .28, sway: 1.5, bob: 1, head: .4 }, state: q < 0 ? "caught" : "rush" });
    }
    return tape(K, 0);
  }
  /** 5 등을 보인 채 오는 주민(콜린스 「오면서 얼굴이 꺽이고 들어와야지. 엘베 앞에서 제발 멈추지마」): 한 번도 서지 않음. 뛰는 그림(이름-run, 발걸음마다 좌우를 바꿈)으로 v m/초로 오다가
      crack m 에서 고개가 반쯤 뚝(이름-r1a · r1b) → half 초 뒤 마저 뚝(이름-r2a · r2b) → 조금 빨라져(v2) 그대로 안으로. 고개가 꺾이기 시작한 때(marks.turn)부터 문턱까지 2.1초 이상이어야 함 */
  function owl(f, { who = "miss", v = 1.5, v2 = 1.85, crack = 3.95, half = .36, step = .54, to = .08 } = {}) {
    const K = [], from = f.y, jerk = (q) => Math.exp(-q * 13) * Math.cos(q * 40); let t = 0, y = from, w = 0, T = null, T2 = null, vv = v;
    while (y > to && t < 9) {
      if (T == null && y <= crack) T = t; if (T != null && T2 == null && t - T >= half) T2 = t; const i = Math.floor(w), q = w - i, odd = i % 2, h = T2 != null ? 2 : T != null ? 1 : 0, j = h ? jerk(t - (h === 2 ? T2 : T)) : 0;
      K.push({ ...base, y, who: h ? who + "-r" + h + (odd ? "b" : "a") : who + "-run", turn: h ? 1 : odd ? -1 : 1, step: 0, lift: .045 * Math.sin(Math.PI * q), lean: (odd ? 1 : -1) * .013 * Math.cos(Math.PI * q) + (h === 1 ? -.014 : .014) * j, ph: 100 + i / 2 + .01, amp: 0, run: 0, tilt: 0, neck: 0, yaw: 0, crouch: 0, pitch: 0, style: { face: -1 }, state: h === 2 ? "face" : h ? "turn" : "rush" });
      if (T2 != null) vv += (v2 - vv) * Math.min(1, HZ * 5); y -= vv * HZ; w += vv * HZ / step; t += HZ;
    }
    const tp = tape(K, 0); tp.marks = { turn: T, face: T2, end: t }; return tp;
  }
  /** 문 앞에서 본모습이 드러나는 순간: 걷던 자세 그대로 freeze 초 딱 멈춤(숨도 멈춤) → 고개만 툭(이때 who 가 to 로 바뀜) → 고개는 그대로 이쪽을 본 채, 어깨가 처지고 팔이 어긋난 걸음으로 확 들어옴
      f 지금의 사람(y · ph · amp · crouch · neck · tilt 를 이어받음) · time 문턱까지 남은 초(멈춤까지 넣은 값) · to 바뀔 그림 · look 뒤로 걷는 할머니의 머리만 돌아온 그림
      kind: snap 고개가 꺾임 · rise 굽은 몸이 펴지며 목이 늘어남(할머니) · tall 천장까지 일어섬(너무 큰 주민) · back 몸은 등을 보인 채 머리만 돌아옴. 안 적으면 그림 이름으로 고름 */
  function wake(f, { time = .85, freeze = .26, to = f.who, look = "granny-b-f", side = f.x > 0 ? 1 : -1, kind = /-b/.test(f.who) ? "back" : /^cello/.test(f.who) ? "tall" : /^granny/.test(f.who) ? "rise" : "snap" } = {}) {
    const K = [], from = f.y, D = from + .06, T = freeze + .2, B = Math.max(.25, time - T), n = Math.max(1, Math.round(D / .62)), s0 = { ph: f.ph || 0, amp: f.amp == null ? 1 : f.amp, crouch: f.crouch || 0, neck: f.neck || 0, tilt: f.tilt || 0 }, st0 = f.style || {};
    const goal = { snap: { tilt: .62 * side, neck: 0, crouch: .035 }, rise: { tilt: -.42 * side, neck: .11, crouch: 0 }, tall: { tilt: .3 * side, neck: .03, crouch: 0 }, back: { tilt: .24 * side, neck: .03, crouch: .02 } }[kind], long = kind === "rise" || kind === "tall";
    const jerk = (q) => { q = cl(q) * 3; const i = Math.min(2, Math.floor(q)); return (i + ss((q - i) / .4)) / 3; };          // 세 번에 나눠 뚝뚝
    for (let t = 0; t <= time + .1; t += HZ) {
      const q = t - freeze, on = q >= 0, a = long ? jerk(q / .24) : ss(q / .05), over = on ? .16 * Math.exp(-q * 16) * Math.cos(q * 46) * side : 0, u = cl((t - T) / B), go = ss((t - T) / .08);
      const w = n * u, i = Math.min(n - 1, Math.floor(w)), limp = (i + (1 - (1 - (w - i)) ** 1.9)) / n, d = D * mix(u, limp, .55), drag = Math.floor(w) % 2;          // 한 발은 확 딛고 한 발은 끌림
      K.push({ ...base, y: from - d, ph: s0.ph + d / 1.24, amp: mix(s0.amp, 1, go), run: .22 * go, crouch: mix(s0.crouch, goal.crouch + .05 * go * (long ? .5 : 1) + (go === 1 && drag ? .03 : 0), on ? Math.max(a, go) : 0), neck: mix(s0.neck, goal.neck, a), tilt: mix(s0.tilt, goal.tilt, on ? a : 0) + (long ? 0 : over), lean: .05 * go * side,
        who: !on ? f.who : kind === "back" && q > .1 ? look : to, style: on ? { ...st0, head: 0, arms: .55, limp: go, sway: 1.4 } : st0, state: !on ? "freeze" : t < T ? "wake" : "rush" });
    }
    return tape(K, 0);
  }
  /** 후다다닥(기획팀 3): 서 있던 자리에서 곧바로 전속력. 발은 사람보다 잘고 빠르게, 한 발 한 발 길이와 박자가 고르지 않고 어깨와 고개가 따로 흔들림. time 초에 문턱까지, 멈추지 않고 넘어감. R 은 무작위 0~1 */
  function dart({ from = 9.6, time = 2.4, R = Math.random } = {}) {
    const K = [], D = from + .3, up = .28, v0 = from / (time - up / 2), n = Math.ceil(D / .5), st = Array.from({ length: n + 4 }, (_, i) => .68 * (1 + (R() - .5) * .5) * (i ? 1 : .7)); let y = from, i = 0, d = 0, t = 0;
    for (; y > -.3 && t < 9; t += HZ) {
      const v = v0 * (t < up ? ss(t / up) : 1); y -= v * HZ; d += v * HZ; while (d > st[i] && i < st.length - 1) { d -= st[i]; i++; } const q = (i + d / st[i]) / 2, go = ss(t / .16), w = Math.sin(2 * Math.PI * q), odd = (st[i] - .68) * 1.8;
      K.push({ ...base, y, ph: .3 + q, amp: go * 1.3, run: go, crouch: .07 * go, pitch: go * (.3 + .06 * w), lean: go * (.08 * w + .07 * odd), tilt: go * (-.12 * w + .26 * odd), armF: 0, style: { arms: .5, sway: 1.7, bob: 1.8, head: .85 }, state: "come" });
    }
    return tape(K, 0);
  }
  return { dart, tall, grin, hag, back, charge, owl, wake, haul, loom, reed, dash };
})();
