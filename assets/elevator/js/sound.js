/** 심야 승강기 — 소리(WebAudio). 파일 audio/이름.mp3 · 쓰는 법과 출처: 쓰는법.md
 *  소리는 두 갈래: 승강기 안(cab)과 복도(hall). 복도 소리는 문틈(gap 0~1)만큼만 들림.
 *  예전 함수 unlock · play · loop · quiet · mute · pause · muted 는 그대로 쓸 수 있음 */
window.EV = window.EV || {};
EV.sound = (function () {
  const V = "?v=46", HALL = { buzz: 1, drip: 1, far: 1, breath: 1, whisper: 1 };                                   // 복도에서 나는 소리
  const FILES = ["ding", "open", "ride", "buzz", "zap", "scream", "sting", "bang", "breath", "groan", "radio", "whisper", "drone", "heart", "close", "press", "slide", "shut", "drip", "far", "rise", "step1", "step2", "step3", "run1", "run2", "run3", "slip1", "slip2", "slip3", "snk1", "snk2", "snk3", "boot1", "boot2", "boot3",
    "board1", "board2", "board3", "pressB", "pressC", "stop", "knock1", "knock2", "handle", "sideopen", "sideshut", "tick", "slam1", "slam2", "slam3", "slam4", "body1", "body2", "tap1", "tap2", "tap3", "w_pass1", "w_pass2", "w_pass3", "w_press", "w_mirror", "beg1", "beg2", "beg3", "beg4", "sorry", "missfar", "note", "drop1", "drop2", "drop3", "phone", "dawn", "j_face", "j_hang", "j_blink", "blood1", "blood2", "finger", "maw", "neck", "pinch0", "pinch1", "pinch2", "write", "pulse", "grab", "strain1", "strain2", "strain3", "cut", "haul1", "haul2", "haul3", "drag1", "drag2", "drag3", "drag4", "wedge", "pry1", "pry2", "pry3", "unpry", "paw1", "paw2", "paw3", "paw4", "ram", "skid", "sqin", "sq1", "sq2", "sq3", "sqout", "sink1", "sink2", "sink3", "pass1", "pass2", "behind", "behind2", "near", "p_wrench", "p_noface", "p_back", "p_ceil", "p_smile", "p_hand", "p_grin", "p_big", "p_slide", "p_dup", "p_squash", "p_dash", "p_pre1", "p_pre2", "rattle1", "rattle2", "p_horde", "hcue", "retch1", "retch2", "t_gasp", "t_grab", "t_yank", "t_away", "t_thud", "t_drag", "b_door", "b_ceil", "b_lamp", "b_frame", "b_wall", "mutter", "c_door", "c_ceil", "c_lamp", "c_frame", "c_wall"];
  ["shoe", "boot", "bare", "snk", "heel"].forEach((k) => [1, 2, 3, 4].forEach((i) => FILES.push("r_" + k + i)));                          // 뛰는 발. heel 은 또각또각(걷기에도 씀)
  FILES.push("d_cl1", "d_cl2", "d_cl3", "d_br1", "d_br2", "d_br3", "d_br4", "d_off1", "d_off2", "d_off3"); FILES.push("o_near", "ch_1", "ch_2", "ch_3", "ch_4", "ch_5", "lm_cloth1", "lm_cloth2", "lm_cloth3", "lm_long", "lm_jam", "lm_nail1", "lm_nail2", "lm_nail3", "lm_nail4", "lm_off", "lm_lost", "o_hum", "o_land1", "o_land2", "o_land3", "o_wake1", "o_wake2", "o_hit1", "o_hit2", "o_hit3", "o_off1", "o_off2", "o_full", "pr_hands", "pr_face", "pr_push1", "pr_push2", "pr_push3", "pr_side1", "pr_side2", "pr_rest", "pr_won", "pr_lost", "bx_bump1", "bx_bump2", "bx_tear", "bx_out", "tn_wrap1", "tn_wrap2", "tn_wrap3", "tn_pluck1", "tn_pluck2", "tn_pluck3", "tn_jam", "tn_hang", "z_ring1", "z_ring2", "z_ring3", "z_ring4", "z_box", "z_th1", "z_th2", "z_th3", "neck1", "neck2", "w_sink", "p_crawl", "y_rat1", "y_rat2", "y_rat3", "y_bug1", "y_bug2", "y_bug3", "u_hurt1a", "u_hurt1b", "u_hurt2a", "u_hurt2b", "v_hold1", "v_hold2", "v_tug1", "v_tug2", "v_tug3", "v_tug4", "v_off", "v_in", "w_eye", "w_cr1", "w_cr2", "h_roof1", "h_roof2", "h_lift", "h_peek", "h_pull1", "h_pull2", "h_pull3", "h_slam", "h_claw1", "h_claw2", "h_land", "h_choke", "h_shove", "h_burst", "h_fall", "p_hatch", "p_rider", "q_gr1", "q_gr2", "q_gr3", "q_out", "k_claw1", "k_claw2", "k_claw3", "k_claw4", "k_leash1", "k_leash2", "k_low", "k_rip", "p_mask", "p_pre4", "k_cr1", "k_cr2", "k_cr3", "k_cr4", "k_cr5", "k_cr6", "v_ride", "v_full", "q_wall1", "q_wall2", "q_wall3", "q_rail1", "q_rail2", "q_rail3", "p_nun", "q_ceil1", "q_ceil2", "q_floor1", "q_floor2", "s_bone", "s_breath", "n_hum", "n_frame", "n_tilt", "n_grip1", "n_grip2", "n_palm1", "n_palm2", "n_palm3"); [1, 2, 3, 4].forEach((i) => FILES.push("n_mass" + i, "n_pad" + i));
  FILES.push("hrun", "hglass", "p_pre3", "x_br1", "x_br2", "x_sc1", "x_sc2", "x_mu1", "x_mu2");
  const WHO = ["noface", "back", "slide", "dup", "hand", "ceil", "mask"]; WHO.forEach((k) => FILES.push("g_" + k, "m_" + k));       // 괴물마다 두 개: g_ 닫히는 문틈으로 · m_ 태운 뒤
  /* 아직 장면이 없거나 꺼 둔 소리. 테스트판은 파일 512개까지라 올리지 않음. 장면을 넣으면 여기서 빼고 파일도 같이 올릴 것 */
  const OFF = /^(n_(grip|mass|pad)\d?|w_pass\d|t_tick|t_thud|[gm]_slide|j_hang|hglass|hcue|retch\d|haul\d|wedge|pry\d|unpry|sqin|sq\d|sqout|p_big|p_squash|p_wrench|[gm]_ceil)$/;
  /* 값은 모두 여기서 바꿈 */
  const K = {
    step: { near: 1, far: .24, pow: 1.5, lp: [1000, 9000], wet: [.7, .12], max: 9.5 },      // far 복도 끝의 크기 · lp 먹먹함(1000 아래로 내리면 휴대폰에서 안 들림) · wet 울림
    ride: .55, buzz: .4, cut: .012,                                                        // cut 기계음이 끊기는 빠르기(초). 0 으로 하면 '틱' 소리가 남
    muffle: 500, pressFile: "pressB", press: .98, tick: .42, slide: .32, shut: .25, rattle: .5,                                         // 콜린스가 고른 버튼 견본 2번 「딸깍」의 크기
    leave: .7, inside: .8,                                                                 // 괴물 소리: 닫히는 문틈으로 · 태운 뒤
    slam: .34, tap: .5, win: .8, miss: .9, jump: 1, gore: .9, turn: .85, pounce: 1, horde: .6, taken: .9, tell: 1.3, burst: 1, mutter: .8, pulse: .7, grab: .8, cut2: .8,                                                                    // 닫힌 문을 괴물이 치는 소리 · 시민이 유리를 두드리는 소리
    bgm: "metal", bgmRide: .34, bgmOpen: .11,                                                // 배경음: 이름(cello · box · metal, 끄려면 "") · 내려가는 동안 · 문이 열려 있을 때의 크기
    inside2: 1, claw: .9, mask: 1, croak: 1, shroud: 1, breach: 1, pry: 1, moth: 1, limb: 1, chew: 1.25, parcel: 1, tent: 1, ring: 1, throat: 1.5, swarm: .8, red: .8, palm: .8, lean: .9, mass: 1.15,                                                 // 붉은 비상등 · 유리에 닿는 손 · 옆에서 들여다봄 · 구르는 덩어리
    dash: .5, closer: .9, tok: .8,                                                 // 혼자 달려오는 소리 · 등이 꺼질 때마다 가까워지는 소리 · 또각또각
    scare: 2,                                                                               // 배경음을 더 무섭게: 0 예전 그대로 · 1 은근하게 · 2 세게
    hall: .4, little: .6, lamp: .5,                                                        // 복도 분위기 · 그 층의 작은 일 · 분위기가 있을 때 형광등을 줄이는 비율
  };
  let ctx, out, hall, hallLp, wetBus, on = localStorage.getItem("ev.mute") !== "1", g = 1, foot = 0, last = "", spot = 0, buf = {}, loops = {}, raw = {}, quietTo = 0;
  /* 첫 층에 필요한 소리만 먼저, 나머지(5MB)는 그림을 다 받은 뒤 go() 부터. 한꺼번에 받으면 첫 문이 그만큼 늦게 열림 */
  const FIRST = /^(ding|open|buzz|close|press[BC]?|slide|shut|tick|(step|slip|snk|boot|board)\d)$/; let go; const later = new Promise((ok) => { go = ok; });
  /** 소리 하나 받기. 테스트판은 짧은 소리를 두 덩어리로 묶어 둠(scripts/elevator/soundpack.py 가 만든 js/pack.js). 없으면 파일 하나씩 */
  const packs = {}, bytes = (s) => fetch(s).then((r) => (r.ok ? r.arrayBuffer() : null)), pull = (n) => { const K0 = EV.pack, p = K0 && K0.at[n]; return (!p ? bytes(`audio/${n}.mp3${V}`) : (packs[p[0]] = packs[p[0]] || bytes(`audio/pack${p[0]}.mp3?v=${K0.v}`)).then((b) => b && b.slice(p[1], p[1] + p[2]))).catch(() => { if (p) delete packs[p[0]]; return null; }); };
  FILES.filter((n) => !OFF.test(n)).forEach((n) => { raw[n] = (FIRST.test(n) ? Promise.resolve() : later).then(() => pull(n)); });
  const SHOE = { shoe: "step", slip: "slip", snk: "snk", boot: "boot" };                                             // 구두 · 슬리퍼 · 운동화 · 작업화
  const mix = (a, b, t) => a + (b - a) * t, cl = (v) => Math.max(0, Math.min(1, v));
  function room(sec, k) { const n = ctx.sampleRate * sec, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / ctx.sampleRate * k); return b; }   // 복도 울림(잔향 모양만)
  function build(c) {
    ctx = c; out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.attack.value = .002;
    const m = ctx.createGain(); out.connect(m); m.connect(ctx.destination); out.master = m; m.gain.value = on ? 1 : 0;
    hall = ctx.createGain(); hallLp = ctx.createBiquadFilter(); hallLp.type = "lowpass"; hallLp.frequency.value = 18000; hall.connect(hallLp); hallLp.connect(out);
    const cv = ctx.createConvolver(); cv.buffer = room(1.4, 4.5); wetBus = ctx.createGain(); wetBus.connect(cv); cv.connect(hall); gap(g, true);
    return Promise.all(Object.keys(raw).map((n) => raw[n].then((b) => b && new Promise((ok) => ctx.decodeAudioData(b.slice(0), (d) => { buf[n] = d; if (loops[n]) start(n); ok(); }, ok)))));
  }
  function unlock() {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A({ latencyHint: "interactive" }); try { if (navigator.audioSession && on) navigator.audioSession.type = "playback"; } catch (e) {} build(c); }
    if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
  }
  /** 덮침처럼 갑자기 나는 소리의 크기(콜린스 「덮치는 소리 너무 큰데」, 35판). 소리마다 잰 크기로 맞춤: 이어폰 -18, 휴대폰 -23을 넘지 않음 */
  const LOW = { p_wrench: 0.39, p_noface: 0.38, p_ceil: 0.37, p_smile: 0.37, p_hand: 0.39, p_grin: 0.38, p_big: 0.38, p_slide: 0.37, p_dup: 0.38, p_squash: 0.38, p_dash: 0.37, p_horde: 0.39, p_nun: 0.37, p_mask: 0.37, p_hatch: 0.37, p_rider: 0.38, p_pre1: 0.62, p_pre2: 0.56, p_pre3: 0.50, p_pre4: 0.60, v_full: 0.36, maw: 0.78, blood1: 0.45, blood2: 0.36, h_burst: 0.41, h_slam: 0.39, j_hang: 0.38, j_blink: 0.46, t_thud: 0.40, ram: 0.36, v_in: .70, t_yank: .70, sting: .35, zap: .45, scream: .45, bang: .50, retch1: .7, retch2: .7, slam3: .85, m_noface: .5, m_back: .7, m_slide: .6, m_dup: .5, m_hand: .7, m_ceil: .5, m_mask: .7, z_th3: .8 };
  function play(n, o = {}) {
    if (!ctx || !buf[n] || !on) return null;
    const t = ctx.currentTime + (o.at || 0), s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = o.rate || 1; const vol = (o.vol == null ? 1 : o.vol) * (LOW[n] || 1); if (o.soft) { v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + o.soft); } else v.gain.value = vol; s.connect(v);
    let e = v; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp; e.connect(f); e = f; }
    if (o.wet) { const w = ctx.createGain(); w.gain.value = o.wet; e.connect(w); w.connect(wetBus); }
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.35, Math.min(.35, o.pan)); e.connect(p); e = p; }   // 좌우는 살짝만(스피커 하나로도 같은 뜻)
    e.connect(o.hall || HALL[n] ? hall : out); s.start(t);
    return { stop(d = .3) { try { v.gain.setTargetAtTime(0, ctx.currentTime, d / 3); s.stop(ctx.currentTime + d * 2); } catch (x) {} } };
  }
  function start(n) {
    const l = loops[n]; if (l.src || !buf[n]) return; l.src = ctx.createBufferSource(); l.g = ctx.createGain(); l.src.buffer = buf[n]; l.src.loop = true;
    l.src.loopStart = .03; l.src.loopEnd = buf[n].duration - .06;                                                // mp3 앞뒤 빈 곳은 건너뜀
    l.g.gain.value = 0; l.src.connect(l.g); l.g.connect(HALL[n] || n[0] + n[1] === "a_" ? hall : out); l.src.start(0, .03); l.g.gain.setTargetAtTime(l.vol, ctx.currentTime, l.sec / 3);
  }
  function loop(n, vol, sec = 1) {
    const l = loops[n] || (loops[n] = {}); if (l.vol === vol) return; l.vol = vol; l.sec = sec; if (!ctx) return; if (!l.src) start(n); else { l.g.gain.cancelScheduledValues(ctx.currentTime); if (vol && ctx.currentTime < quietTo) l.g.gain.setTargetAtTime(0, ctx.currentTime, .01); l.g.gain.setTargetAtTime(vol, Math.max(ctx.currentTime, vol ? quietTo : 0), Math.max(.001, sec / 3)); }
  }
  /** 문틈 0(닫힘)~1(열림). 매 장면마다 st.door 를 넣으면 됨. 좁아질수록 먹먹하고, 닫히면 복도 소리가 없음 */
  function gap(v, now) {
    v = cl(v); if (v === g && !now) return; g = v; if (!ctx) return; const t = ctx.currentTime, s = Math.sqrt(v);
    hall.gain.setTargetAtTime(v < .02 ? 0 : mix(.35, 1, s), t, .02); hallLp.frequency.setTargetAtTime(K.muffle * Math.pow(18000 / K.muffle, s), t, .02);
  }
  /** 복도의 y m 앞에서 나는 소리. 멀수록 작고 먹먹하고 울림 */
  function from(n, y, o = {}) {
    const k = K.step, p = 1 - cl(y / k.max);
    return play(n, { vol: mix(k.far, k.near, Math.pow(p, k.pow)) * (o.vol || 1), rate: o.rate || 1, at: o.at, lp: k.lp[0] * Math.pow(k.lp[1] / k.lp[0], p), wet: mix(k.wet[0], k.wet[1], p), pan: (o.x || 0) * p, hall: true });
  }
  /** 발이 바닥에 닿을 때마다 한 번. y 문턱까지 남은 m · run 뛰기 · x 좌우 · shoe 신발(shoe slip snk boot) · vol 사람마다의 무게(기본 1). 나갈 때도 y 만 커지게 넣으면 점점 작아짐
   *  짝이 되는 시민과 괴물은 반드시 같은 shoe · 같은 vol 을 넣을 것(소리로 정답을 알 수 없게) */
  const RUN = { shoe: "r_shoe", slip: "r_bare", bare: "r_bare", snk: "r_snk", boot: "r_boot", heel: "r_heel" }; let runs = [], runN = 0;
  const runCut = (d = .015) => { runs.forEach((a) => a && a.stop(d)); runs = []; };
  function dash(y, o) {   // 가까울수록 크고 또렷하고 울림이 줄고, 옷과 숨이 붙음. 배경음은 달리는 동안 비움
    const p = 1 - cl(y / K.step.max), v = K.dash * (o.vol || 1) * (.94 + Math.random() * .12), r = (o.rate || 1) * (.96 + Math.random() * .08), pan = (o.x || 0) * p, lp = 1500 * Math.pow(12000 / 1500, p), wet = mix(.75, .02, Math.pow(p, .7));
    foot = (foot + 1 + (Math.random() < .3 ? 1 : 0)) % 4; runN++; hushAll(.9);
    const l = [play((RUN[o.shoe] || "r_shoe") + (foot + 1), { vol: v * mix(.2, 1.15, Math.pow(p, 1.8)), rate: r, lp, wet, pan, hall: true })];
    if (y < 0) l.push(play("board" + (runN % 3 + 1), { vol: .3 }));
    if (p > .3) l.push(play("d_cl" + (runN % 3 + 1), { vol: v * 1.1 * Math.pow(p, 2), rate: r * 1.05, lp, pan, at: .05, hall: true }));
    if (p > .4 && runN % 2) l.push(play("d_br" + ((runN >> 1) % 4 + 1), { vol: v * 1.25 * Math.pow(p, 2), rate: o.rate || 1, lp, pan, at: .03, hall: true }));
    runs = runs.concat(l).slice(-8); return l[0];
  }
  /** 등이 하나 꺼질 때마다 한 번. 그때 서 있는 자리 y 를 넣으면 가까울수록 또렷함 */
  const closer = (y, x) => { hushAll(1.4); foot = (foot + 1) % 3; return from("d_off" + (foot + 1), y, { x, vol: K.closer * mix(1, 2.2, cl(y / 10)) }); };
  /** 또각또각 한 걸음. where 없음 복도 · "up" 위층 · "win" 창밖 층. 멈추는 것은 부르지 않으면 됨(정적은 hush 로) */
  const tok = (y, o = {}) => {
    foot = (foot + 1 + (Math.random() < .3 ? 1 : 0)) % 4; const n = "r_heel" + (foot + 1), r = .97 + Math.random() * .06, v = K.tok * (o.vol || 1);
    if (o.where) return play(n, { vol: v * (o.where === "up" ? .55 : .45) * mix(.5, 1, 1 - cl(y / K.step.max)), rate: r * .92, lp: o.where === "up" ? 1500 : 2200, wet: .25, pan: o.x });
    const p = 1 - cl(y / 13); return play(n, { vol: v * mix(.28, .95, p), rate: r, lp: 2200 * Math.pow(5, p), wet: mix(.75, .2, p), pan: (o.x || 0) * p, hall: true });
  };
  const hush = (sec = 1) => { runCut(.03); hushAll(sec); };
  function step(y, o = {}) {
    if (o.run) return dash(y, o);
    if (o.shoe === "heel") return tok(y, o);
    foot = (foot + 1 + (Math.random() < .3 ? 1 : 0)) % 3;
    from((o.run ? "run" : SHOE[o.shoe] || "step") + (foot + 1), y, { x: o.x, vol: (o.vol || 1) * (.93 + Math.random() * .14), rate: (o.rate || 1) * (1 + (Math.random() - .5) * .12) });
  }
  /** 승강기 안에 발을 들임: 쇠바닥이 울림 */
  const board = () => { foot = (foot + 1) % 3; play("board" + (foot + 1), { vol: .5 }); };
  /** 옆문: handle 손잡이가 먼저 움직임 · open 열림 · shut 닫힘. y 는 그 문까지의 거리, x 는 -1 왼쪽 ~ 1 오른쪽 */
  const side = (what, y, x) => from({ handle: "handle", open: "sideopen", shut: "sideshut" }[what], y, { x, vol: { handle: .8, open: .8, shut: .45 }[what], rate: .95 + Math.random() * .1 });
  const press = (k = 1) => play(K.pressFile, { vol: K.press * k, rate: k < 1 ? 1.1 : 1 });                                                           // 손을 댄 순간
  const release = () => play("tick", { vol: K.tick, rate: 1.1 });                                                // 손을 뗀 순간
  /** 복도 소리. 그 층으로 내려가기 시작할 때(문이 닫힌 동안) 복도 번호로 부르면 그 복도 소리만 받아 둠. 번호가 없거나 소리가 없는 복도는 형광등만 */
  const BED = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26], EVENT = BED.filter((i) => i < 25).concat(1);   // 1 형광등만 · 19 소리 없음 · 25 1층 새벽 로비 · 26 푸른 안개 로비
  function need(n) { if (!raw[n]) raw[n] = pull(n); if (ctx && !buf[n]) return raw[n].then((b) => b && new Promise((ok) => ctx.decodeAudioData(b.slice(0), (d) => { buf[n] = d; if (loops[n] && loops[n].vol) start(n); ok(); }, ok))); return raw[n]; }
  function corridor(i) {
    Object.keys(loops).forEach((n) => { if (n[0] === "a" && n[1] === "_") { const l = loops[n]; if (l.src) try { l.src.stop(); } catch (e) {} delete loops[n]; } });
    spot = i; const l = []; if (EVENT.includes(i)) l.push(need("e_" + i)); if (BED.includes(i)) l.push(need("a_" + i)); return Promise.all(l);
  }
  /** 그 층의 작은 일이 화면에서 일어나는 순간 한 번. y 는 거기까지 거리(m), x 는 좌우 */
  const little = (y = 4, x = 0) => (EVENT.includes(spot) ? from("e_" + spot, y, { x, vol: K.little }) : null);
  const slide = (sec = .95) => play("slide", { vol: K.slide, rate: .98 / sec });                                 // 문이 닫히는 시간에 맞춤
  const shut = () => { if (ringing()) ring("cut"); if (slowS) slowS.stop(.02); slowS = null; gap(0); runCut(); if (packNow) packNow.stop(.02); packNow = null; play("shut", { vol: K.shut, soft: .02 }); };                                                 // 두 문짝이 맞물린 순간
  /** 배경음. bgm(true) 한 판 시작 · bgm(false) 끝(결과 화면 · 첫 화면) · bgm("box") 다른 곡으로. 문이 열리고 닫힐 때의 크기는 still · rideOn 이 알아서 바꿈 */
  let tune = "", grief = false;
  /* 깊이 0(맨 위층)~1(1층)에 따라 쇠 울음이 낮아지고 거친 겹(b_deep 37초)과 활 긋는 겹(b_bow 31초)이 올라옴. 셋의 길이가 달라 같은 되풀이로 안 들림 */
  let depth = 0, mur = 0, murAt = 0, humV = 0; const SC = [{ low: 0 }, { low: .12, deep: 1.1, bow: .35, x: .75, gap: [10, 20], cut: .3 }, { low: .22, deep: 1.7, bow: 1.7, x: 1, gap: [6, 13], cut: .45 }];
  const scare = () => (tune === "metal" ? SC[K.scare] || SC[0] : SC[0]);
  const hum = (v, sec) => {
    if (!tune) return; humV = v; const c = scare(); loop("b_" + tune, v * (c.low ? 1 - .25 * depth : 1), sec);
    if (c.deep) loop("b_deep", v * c.deep * (.15 + .85 * depth), sec); if (c.bow) loop("b_bow", v * c.bow * Math.max(0, depth * 1.3 - .3), sec);
    ["b_" + tune, "b_deep", "b_bow"].forEach((n) => { const l = loops[n]; if (ctx && l && l.src && c.low) l.src.playbackRate.setTargetAtTime(1 - c.low * depth, ctx.currentTime, 2); });
  };
  /** 깊이 0~1. 부르지 않아도 한 층 내려갈 때마다 저절로 깊어짐 */
  const deep = (k) => { depth = cl(k); if (humV && ctx && ctx.currentTime > holTill) hum(humV, 3); };
  /** 배경음만 sec 초 뚝 끊었다가 천천히 돌아옴. 위험 앞에서도, 아무 일 없는 층에서도 부를 것(정적이 정답이 되지 않게) */
  let holTill = 0; const hollow = (sec = 2) => { if (!ctx) return; const t = ctx.currentTime; holTill = t + sec + 2; ["b_" + tune, "b_deep", "b_bow"].forEach((n) => { const l = loops[n]; if (l && l.g && l.vol) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .012); l.g.gain.setTargetAtTime(l.vol, t + sec, .9); } }); };
  /* 가끔 아주 작게: 숨 · 긁힘 · 웅얼거림. 문이 닫혀 내려가는 동안에만(문이 열린 동안의 단서와 헷갈리지 않게). 같은 것이 잇달아 나오지 않음 */
  const XS = ["x_br1", "x_sc1", "x_mu1", "x_br2", "x_sc2", "x_mu2"];
  function whisperOnce(pan) { const c = scare(); if (!c.x || lips) return null; mur = (mur + 1 + ((Math.random() * 4) | 0)) % XS.length; return play(XS[mur], { vol: c.x * (.6 + .4 * depth), rate: .92 + Math.random() * .1, pan: pan == null ? Math.random() * .7 - .35 : pan, lp: 3500 }); }
  const lurk = (go) => { clearTimeout(murAt); const c = scare(); if (!go || !c.gap) return; murAt = setTimeout(() => { if (humV === K.bgmRide && !grief) whisperOnce(); lurk(true); }, 1000 * mix(c.gap[0], c.gap[1], Math.random())); };
  function bgm(n) {
    if (typeof n === "string") K.bgm = n; const t = n === false ? "" : K.bgm; if (t === tune) return; const old = tune; if (old) { hum(0, 1.5); ["b_deep", "b_bow"].forEach((x) => loops[x] && loop(x, 0, 1.5)); } lurk(false); tune = t; depth = 0;
    if (t) { need("b_" + t); if (scare().deep) { need("b_deep"); need("b_bow"); } hum(K.bgmRide, 4); lurk(true); }
  }
  const bed = (v, sec) => { if (BED.includes(spot)) loop("a_" + spot, v, sec); };
  const rideOn = (sec = .5) => { bed(0, .05); if (tune) depth = Math.min(1, depth + .05); hum(grief ? 0 : K.bgmRide, 3); loop("buzz", 0, .05); loop("ride", K.ride * (grief ? .6 : 1), sec); if (!grief && tune && Math.random() < (scare().cut || 0)) hollow(1.2 + Math.random() * 1.6); };
  /** 문이 다 열린 순간: 기계음이 뚝 끊기고 형광등과 그 복도의 소리만. hush 면 아무것도 없는 완전한 무음(한 판에 한 번, 마지막 멈추는 층) */
  const still = (hush) => { grief = false; loop("ride", 0, K.cut); loop("drone", 0, K.cut); loop("buzz", hush ? 0 : K.buzz * (BED.includes(spot) ? K.lamp : 1), hush ? K.cut : .15); bed(hush ? 0 : K.hall, hush ? K.cut : .6); hum(hush ? 0 : K.bgmOpen, hush ? K.cut : 1); };
  /** 아무도 없는 층: 조용함 · 물방울 · 먼 문소리 중 하나. 바로 앞 판과 다른 것 */
  function empty(kind) {
    const c = kind || (() => { const l = ["none", "drip", "far"].filter((x) => x !== last); return l[(Math.random() * l.length) | 0]; })(); last = c;
    if (c === "drip") { play("drip", { vol: .4, at: 1.4, wet: .5 }); play("drip", { vol: .34, at: 3.1, rate: .97, wet: .5 }); } else if (c === "far") play("far", { vol: .5, at: 1.6, wet: .4 });
    return c;
  }
  /** 괴물이 문턱을 넘음. n 몇 번째 · last 끝나는 번(가장 큼) · soft 「덜 놀라게」 · who 괴물 이름(WHO). 큰 소리가 지나간 뒤 그 괴물의 소리가 승강기 안에서 남 */
  function bad(n, last, soft, who) {
    if (WHO.includes(who)) play("m_" + who, { vol: K.inside * (soft ? .5 : 1), at: soft ? 1.6 : last ? 1.5 : .6 });
    if (soft) return play("rise", { vol: last ? .75 : .55 });
    if (last) { play("sting", { vol: .6 }); return play("scream", { vol: .72, at: .25 }); }
    if (n % 2) { play("sting", { vol: .5 }); play("zap", { vol: .5 }); } else { play("bang", { vol: .5, rate: .8 }); if (!WHO.includes(who)) play("groan", { vol: .5, at: .15 }); }
  }
  /** 괴물을 두고 문을 닫는 중: CLOSE 를 누른 뒤에만 부를 것(먼저 부르면 정답이 새어 나감). 문틈이 좁아지면 저절로 먹먹해지고 끊김. y 는 괴물까지 거리 */
  const leave = (who, y = 1) => (WHO.includes(who) ? play("g_" + who, { vol: K.leave * (1 - .5 * cl(y / 9.5)), at: .12, wet: .2, hall: true }) : null);
  /** 닫힌 문을 밖에서 침. away 0 바로 앞 ~ 1 승강기가 내려가 멀어짐(작고 먹먹해짐). 둘 다 문이 닫힌 뒤에만
   *  slam 괴물이 철문을 쾅: 한 번 부르면 한 번 침. 문짝이 밀리는 그 장면에. i 몇 번째(0 1 2, 갈수록 셈) · who "slide" 면 몸 전체로 부딪히는 소리
   *  tap  두고 온 시민이 유리를 두드림: 한 번 부르면 빠르게 네다섯 번 */
  let hit = 0;
  const door = (n, vol, away) => play(n, { vol: vol * (1 - .75 * cl(away)), lp: 9000 * Math.pow(.09, cl(away)), rate: .97 + Math.random() * .06 });
  const slam = (i = 2, away = 0, who) => { hit = (hit + 1 + ((Math.random() * 3) | 0)) % 4; door("rattle" + (1 + hit % 2), K.rattle * [.7, .82, 1][Math.max(0, Math.min(2, i))], away); return door(who === "slide" ? "body" + (1 + hit % 2) : "slam" + (hit + 1), K.slam * [.7, .82, 1][Math.max(0, Math.min(2, i))], away); };
  /** 손이 문틀을 탁 잡음(거꾸로 매달린 주민): 문 치는 소리의 앞부분만 짧게 */
  const clap = (n = 0, soft) => { const p = play(n ? "slam3" : "slam1", { vol: K.slam * (soft ? .35 : .75), rate: n ? 1.42 : 1.3 }); if (p) setTimeout(() => p.stop(.05), 90); return p; };
  const tap = (away = 0, n = 1 + ((Math.random() * 3) | 0)) => door("tap" + n, K.tap, away);
  const knock = (away) => tap(away);                                                                              // 예전 이름. 이제 유리 두드림
  /** 시민을 두고 닫음(죄책감). 셋을 차례로
   *  beg(세기 0~1) 손이 유리에 닿을 때마다 한 번. 약할수록 작고 먹먹함
   *  sorry() 손이 유리를 미끄러져 내려가기 시작할 때: 스치는 소리와 숨. 배경음과 형광등이 함께 사라져 조용해짐
   *  gone(몇 번째인지 0부터) 내려가기 시작할 때 rideOn() 바로 뒤: 위에서 아주 작게 두 번, 첫 번째면 낮은 피아노 한 음. 기계음은 작고, 배경음은 다음 문이 열릴 때 돌아옴 */
  let plea = 0;
  let begNow = null;
  const beg = (v = 1) => { v = cl(v); plea = (plea + 1 + ((Math.random() * 3) | 0)) % 4; return begNow = play("beg" + (plea + 1), { vol: K.miss * (.12 + .88 * v * v), lp: 900 * Math.pow(9, v), rate: .92 + .1 * v + Math.random() * .05 }); };
  const sorry = () => {
    grief = true; const p = play("sorry", { vol: K.miss }); if (ctx) Object.keys(loops).forEach((n) => { const l = loops[n]; if (l.g && l.vol) { l.vol = 0; l.g.gain.cancelScheduledValues(ctx.currentTime); l.g.gain.setTargetAtTime(0, ctx.currentTime, .35); } }); return p;
  };
  const gone = (nth = 0) => { grief = true; const first = !nth; play("missfar", { vol: K.miss, at: .7 }); if (first) play("note", { vol: K.miss, at: 2.3 }); };
  /** 남은 물건이 바닥에 떨어짐. 1 딸깍(단단한 것) · 2 툭(종이 · 귤 · 꽃) · 3 톡 토독(공) */
  const drop = (k = 1) => play("drop" + Math.max(1, Math.min(3, k)), { vol: K.miss });
  /** 인터폰이 켜지는 지직 */
  const phone = () => play("phone", { vol: K.miss });
  /** 결과 화면에서 이름이 나오는 동안의 새벽 바람 */
  const dawn = (v) => loop("dawn", v === false ? 0 : 1, 1.5);
  /** 창문 연출. 화면에 보이는 순간에 한 번: "pass" 창밖의 사람이 지나감(i 0 멀리 · 1 가까이 · 2 바로 앞) · "press" 얼굴이 유리에 닿음(손바닥은 0.4초 뒤) · "mirror" 비친 얼굴이 바뀜 */
  const pane = (kind, i = 0) => play(kind === "pass" ? "w_pass" + (1 + Math.max(0, Math.min(2, i))) : "w_" + kind, { vol: K.win });
  /** 내려가다 유리창에 갑자기 뜸: "face" · "hang" · "blink". EV.jump.sound 가 불리는 순간에. 승강기 소리와 배경음이 뚝 끊겼다가 저절로 돌아옴 */
  function jump(kind) {
    if (ctx) { const t = ctx.currentTime, back = { face: 1.3, hang: 1.6, blink: 1.5 }[kind] || 1.3; Object.keys(loops).forEach((n) => { const l = loops[n]; if (l.g && l.vol) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .01); l.g.gain.setTargetAtTime(l.vol, t + back, .5); } }); }
    return play("j_" + kind, { vol: K.jump });
  }
  /** 19금 연출. 모두 답을 고른 뒤에만(neck 만 예외)
   *  gore(끝나는 번인지, who) 피가 튀는 순간. 암전 동안의 소리까지 들어 있음(1.5초 · 끝날 때 3초). bad() 대신 부름
   *  finger() 손가락이 문틈에 끼임. 0.62초 뒤 문턱에 떨어짐 · maw() 유리에 비친 입이 벌어지기 시작함(3초) · neck(거리, 좌우) 고개가 꺾임 */
  const hushAll = (back) => { if (!ctx) return; const t = ctx.currentTime; Object.keys(loops).forEach((n) => { const l = loops[n]; if (l.g && l.vol) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .02); l.g.gain.setTargetAtTime(l.vol, t + back, .6); } }); };
  const gore = (last, who) => { hushAll(last ? 5 : 2); if (WHO.includes(who)) play("m_" + who, { vol: K.inside * .55, at: last ? 1.1 : .5 }); return play(last ? "blood2" : "blood1", { vol: K.gore }); };
  const finger = () => play("finger", { vol: K.gore });
  /** 같은 장면을 셋으로 나눈 것: pinch(0) 문이 손가락에 걸려 버팀(0.62초) · 1 마저 닫힘 · 2 문턱에 떨어짐. write() 유리에 손가락으로 글이 써짐(2.5초, 아주 작게) */
  const pinch = (n = 0) => play("pinch" + Math.max(0, Math.min(2, n)), { vol: K.gore }), write = () => play("write", { vol: K.gore });
  const maw = () => { hushAll(3.6); return play("maw", { vol: K.gore }); };
  /* 목이 꺾임. 처음 부르면 짧고 마른 것, 0.9초 안에 다시 부르면 더 깊고 큰 것 */
  let nkT = -9, nkS = null;
  const neck = (y = 4.8, x = 0) => { if (!ctx) return null; const t = ctx.currentTime, two = t - nkT < .9; nkT = two ? -9 : t; if (nkS) nkS.stop(.02); return nkS = from(two ? "neck2" : "neck1", y, { x, vol: two ? 1.35 : 1.2 }); };
  /** 쥐떼 · 바퀴벌레떼(js/swarm.js). swarm("rat" · "roach", "scout" 첫 한두 마리 · "flood" 쏟아짐(쥐 4.9초, 바퀴벌레 4.5초) · "shut" 문이 다 닫힌 순간, 덜 놀라게). shut 은 앞의 소리를 끊고 먹먹한 바깥 소리로 바꿈(쥐 2.4초, 바퀴벌레는 유리를 톡톡 6초). swarm(false) 뚝 */
  let swS = null;
  const swarm = (kind, part, soft2) => {
    if (!ctx) return null; if (swS) swS.stop(part === "flood" ? .1 : .05); swS = null; if (!kind) return null; const i = { scout: 1, flood: 2, shut: 3 }[part]; if (!i) return null; if (i === 2) hushAll(4.6);
    return swS = play("y_" + (kind === "rat" ? "rat" : "bug") + i, { vol: K.swarm * (soft2 ? .5 : 1), hall: i < 3 });
  };
  /** 문틈을 벌리는 얼굴 괴물(pry.js). "hands" 두 손이 0.06초 사이로 턱, 턱 · "face" 여러 목의 낮은 신음(가운데 몸, 양쪽 창의 얼굴은 왼쪽 · 오른쪽에서)과 살덩이가 문을 미는 소리(7초까지) · "push" CLOSE 를 누를 때마다 · "won" 0.1초 뒤 쾅, 0.6초부터 유리 너머 먹먹한 신음 2.8초 · "lost" 벌컥 0.04초, 여러 목의 고함 0.1초, 덮침 0.32초 · false 뚝. 둘째 값 덜 놀라게 */
  let prS = [], prN = 0;
  const pryIn = (what, soft2) => {
    if (!ctx) return null; const one = (n, o) => play(n, { ...o, vol: K.pry * (soft2 ? .5 : 1) * (o && o.vol || 1), lp: soft2 ? 3500 : 0, soft: soft2 ? .04 : 0 });
    if (what === "push") return one("pr_push" + (prN++ % 3 + 1), { rate: .95 + .1 * Math.random() });
    prS.forEach((p) => p && p.stop(what ? .015 : .03)); prS = []; if (!what) return null;
    if (what === "face") { prS = [0, 3.5].flatMap((at) => [one("pr_face", { vol: .8, at }), one("pr_side1", { vol: 1.1, at: at + .1, pan: -.6 }), one("pr_side2", { vol: 1.1, at: at + .25, pan: .6 })]); return prS[0]; }
    if (what === "won" || what === "lost") hushAll(what === "won" ? 1.8 : 2.4); if (what === "won") prS = [one("pr_rest", { at: .6 })]; return one({ hands: "pr_hands", won: "pr_won", lost: "pr_lost" }[what] || "pr_hands");
  };
  /** 큰 나방(moth.js). "hum" 다가오는 날갯짓(4.2초, 갈수록 커짐) · "near" 눈앞에서 여러 마리가 퍼덕임(이어서 돎, 다시 부르면 세기만 바뀜. false 나 full 에서 멈춤) · "land" · "wake" 날개를 펴고 0.34초에 짧게 욺 · "hit" 두드릴 때 · "off" 날아감 · "full" 눈앞을 덮음(1초). 둘째 값 세기 0~1. false 뚝. 벌레 기는 소리는 쓰지 않음 */
  let moS = null, moN = 0;
  const moth = (what, f = 1, x = 0) => {
    if (!ctx) return null; if (what === false) { if (moS) moS.stop(.04); moS = null; loop("o_near", 0, .08); return null; } const v = K.moth * (.45 + .55 * cl(f)), c = { land: 3, wake: 2, hit: 3, off: 2 }[what];
    if (what === "hum") { if (moS) moS.stop(.05); return moS = play("o_hum", { vol: v, pan: x * .3, hall: true }); }
    if (what === "near") { loop("o_near", v, .9); return true; }
    if ((what === "land" || what === "full") && moS) { moS.stop(.05); moS = null; } if (what === "full") { loop("o_near", 0, .05); hushAll(2); return play("o_full", { vol: v }); }
    return c ? play("o_" + what + (moN++ % c + 1), { vol: v, pan: x * .3, rate: .95 + .1 * Math.random() }) : null;
  };
  /** 좀비가 씹는 소리 한 번(sneak.js, 0.3~0.46초마다). 0.18~0.24초이고 울림 꼬리 없이 끊김. 같은 것이 이어 나오지 않음 */
  let chN = 0;
  const chew = (y = 4, x = 0) => { if (!ctx) return null; chN = (chN + 1 + ((Math.random() * 4) | 0)) % 5; const d = cl(y / 9); return play("ch_" + (chN + 1), { vol: K.chew * mix(1, .6, d) * (1 + .4 * Math.min(1, Math.abs(x))), lp: mix(9000, 4000, d), pan: Math.max(-.6, Math.min(.6, x * .5)), rate: .94 + .12 * Math.random(), wet: 0 }); };
  /** 옆문에서 뻗은 팔(game.js limbing). 목소리 없음. "cloth" 앞의 세 번, 등이 나가는 순간(둘째 값 0~2, 왼쪽) · "long" 네 번째 등이 나가는 순간(0.28초 뒤 손바닥과 손톱이 문틀에 닿음, 오른쪽) · "jam" 문이 팔에 걸림 · "nail" 버티는 동안 CLOSE 를 누를 때마다 · "off" 손이 떨어져 끌려 나감(0.2초 뒤 shut) · "lost" 옷감이 확 다가와 0.46초에 뚝 끊기고 정적. 셋째 값 덜 놀라게 */
  let lmN = 0;
  const limb = (what, n = 0, soft2) => {
    if (!ctx) return null; const i = Math.max(0, Math.min(2, n)), last = what === "lost", f = { cloth: "lm_cloth" + (i + 1), long: "lm_long", jam: "lm_jam", nail: "lm_nail" + (lmN % 4 + 1), off: "lm_off", lost: "lm_lost" }[what]; if (!f) return null;
    if (what === "nail") lmN++; if (last) hushAll(2.4); const x = { cloth: [-.6, -.5, -.42][i], long: .4, jam: .2, nail: .3, off: -.15 }[what] || 0;
    return play(f, { vol: K.limb * (1 + .45 * Math.abs(x)) * (soft2 ? .6 : 1), pan: x, lp: soft2 && last ? 3500 : 0, soft: soft2 && last ? .05 : 0, hall: what === "cloth", wet: what === "cloth" ? [.35, .28, .2][i] : last ? 0 : .06 });
  };
  /** 택배 상자. "bump" 안에서 한 번 툭(두 번 부르면 됨) · "tear" 테이프와 골판지 0.42초 · "out" 튀어나옴. y 는 거리(m), x 는 -1~1, 넷째 값 덜 놀라게 */
  let bxN = 0;
  const parcel = (what, y = 1.5, x = 0, soft2) => {
    if (!ctx) return null; const n = { bump: "bx_bump" + (bxN % 2 + 1), tear: "bx_tear", out: "bx_out" }[what]; if (!n) return null; if (what === "bump") bxN++;
    const d = cl((y - 1) / 7), o = what === "out" && soft2; return play(n, { vol: K.parcel * (o ? .4 : what === "out" ? .85 : 1) * mix(1, .45, d), lp: o ? 3500 : mix(14000, 3200, d), soft: o ? .05 : 0, pan: x * .3, hall: true, wet: .05 + .2 * d });
  };
  /** 촉수(tentacle.js). "wrap" 한 줄기가 문틀을 감을 때마다 · "pluck" 떼일 때(0.13초에 쑥 빠짐) · "jam" 문이 줄기에 걸림 · "hang" 매달려 조여 옴(6.4초, 갈수록 커짐). hang 은 닫히거나 끝날 때 tent(false). 둘째 값 x -1~1, 셋째 덜 놀라게 */
  let tnS = null, tnN = 0;
  const tent = (what, x = 0, soft2) => {
    if (!ctx) return null; if (what === false || what === "hang") { if (tnS) tnS.stop(.06); tnS = null; if (!what) return null; }
    const v = K.tent * (soft2 ? .6 : 1); if (what === "hang") return tnS = play("tn_hang", { vol: v }); if (what === "jam") return play("tn_jam", { vol: v });
    return play("tn_" + (what === "pluck" ? "pluck" : "wrap") + (tnN++ % 3 + 1), { vol: v * (1 + .3 * Math.abs(x)), pan: x * .7, rate: .93 + .14 * Math.random() });
  };
  /** 휴대폰 벨소리. ring() 복도에서 네 번 되풀이하며 가까워지다(3.2초마다) 11.2초에 뚝 → 2.1초 정적 → 바로 뒤에서 오르골이 남은 두 음. 그 전에 문이 닫히면(shut) 거기서 뚝 끊기고 같은 정적과 두 음이 이어짐
   *  ring("cut") 직접 끊음 · ring(false) 두 음도 없이 멈춤 · 우는 동안 ringing() 은 true. 거리의 울림은 소리 안에 들어 있음 */
  let rgS = [], rgEnd = 0, bxS = null, bxT = 0;
  const silence = (sec) => { hushAll(sec); quietTo = ctx.currentTime + sec; }, ringing = () => !!ctx && ctx.currentTime < rgEnd;
  const ring = (what, x = 0) => {
    if (!ctx) return null; const live = ringing(); rgS.forEach((p) => p && p.stop(.012)); rgS = []; rgEnd = 0; clearTimeout(bxT);
    if (what === false) { if (bxS) bxS.stop(.05); bxS = null; return null; } const box = (at) => (bxS = play("z_box", { vol: K.ring * 1.4, at, pan: -.35 }));
    if (what === "cut") { if (!live) return null; if (bxS) bxS.stop(.01); silence(4.8); return box(2.1); }
    const L = 13 * .245; rgEnd = ctx.currentTime + 3 * L + 1.67; for (let i = 0; i < 4; i++) rgS.push(play("z_ring" + (i + 1), { vol: K.ring, at: i * L, pan: x * .3, hall: true }));
    bxT = setTimeout(() => { if (ctx.currentTime >= rgEnd - .2 && rgS.length) silence(4.6); }, (3 * L + 1.67) * 1000); box(3 * L + 1.67 + 2.1); return rgS[0];
  };
  /** 목 긁는 소리(콜린스가 고른 것). throat("far") 긴 계단 끝 · ("near") 3m 앞 · ("ear") 둘레가 뚝 끊기고 1.5초 뒤 들숨과 바로 귀 옆에서 길게(9.5초) · throat(false) 뚝 */
  let thS = null;
  const throat = (what) => {
    if (!ctx) return null; if (thS) thS.stop(.02); thS = null; if (!what) return null; if (what === "ear") silence(9);
    return thS = play({ far: "z_th1", near: "z_th2", ear: "z_th3" }[what] || "z_th2", { vol: K.throat, at: what === "ear" ? 1.5 : 0, pan: what === "ear" ? .35 : what === "far" ? -.25 : .15, hall: what !== "ear" });
  };
  /** 생명력이 줄었을 때 심장 한 번에 거친 숨. hurt(1) 1.9초마다 · hurt(2) 1.05초마다 부를 것 */
  let hN = 0;
  const hurt = (lv = 1) => play("u_hurt" + (lv > 1 ? 2 : 1) + ((hN = 1 - hN) ? "a" : "b"), { vol: 1, rate: .97 + Math.random() * .06 });
  /** 긴박함. 시민과 괴물에게 똑같이 부를 것
   *  pulse(가까움 0~1) 심장 한 번. 부르는 간격은 게임에서(멀 때 1초쯤, 문 앞에서 0.45초쯤)
   *  grab(덜 놀라게) 닫히던 문을 손이 덥석 잡음 · strain(세기 0~1) 버티는 쇳소리, 버튼을 누를 때마다 · cut(초) 등이 툭 나감. 그동안 배경음까지 조용했다가 돌아옴 */
  let creak = 0, beatNow = null, packNow = null;
  const pulse = (k = 0) => { k = cl(k); return beatNow = play("pulse", { vol: K.pulse * mix(.22, 1, k), lp: mix(1500, 5000, k), rate: mix(.94, 1.08, k) }); };
  const grab = (soft) => play("grab", { vol: K.grab * (soft === true ? .35 : 1), lp: soft === true ? 2500 : 0 });
  const strain = (k = .5) => { creak = (creak + 1 + (Math.random() < .5 ? 1 : 0)) % 3; return play("strain" + (creak + 1), { vol: K.grab * mix(.45, 1, cl(k)), rate: mix(.92, 1.12, cl(k)) + Math.random() * .05 }); };
  const cut = (sec = .6) => { if (ctx) { const t = ctx.currentTime; Object.keys(loops).forEach((n) => { const l = loops[n]; if (l.g && l.vol) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .012); l.g.gain.setTargetAtTime(l.vol, t + sec, .06); } }); } return play("cut", { vol: K.cut2 }); };
  /** 보기만 해도 위험한 괴물 29~31. 윤곽이 곧 정답이라 다가오는 동안 소리가 달라도 됨
   *  haul(y) 29 정비공의 발이 닿을 때마다: 무거운 걸음과 쇠지레 끌림 · paw(y) 31 이 달려올 때 손이나 발이 하나 닿을 때마다
   *  grip(누구, "in" 문을 잡음 | "hold" 버튼을 누를 때마다 | "out" 놓침, 세기 0~1, 덜 놀라게). 누구: "wrench" 29 · "squash" 30 · "dash" 31 · 그 밖은 덥석 잡는 손 */
  let turn = 0;
  const haul = (y, o = {}) => { turn = (turn + 1 + (Math.random() < .3 ? 1 : 0)) % 12; from("haul" + (turn % 3 + 1), y, { x: o.x, vol: .95, rate: .97 + Math.random() * .06 }); from("drag" + (turn % 4 + 1), y, { x: o.x, vol: .9, at: .12, rate: .95 + Math.random() * .1 }); };
  const paw = (y, o = {}) => { turn = (turn + 1 + (Math.random() < .3 ? 1 : 0)) % 12; from("paw" + (turn % 4 + 1), y, { x: o.x, vol: .6 + Math.random() * .2, rate: .92 + Math.random() * .16 }); };
  const GRIP = { wrench: ["wedge", "pry", "unpry"], squash: ["sqin", "sq", "sqout"], dash: ["ram", "strain", "skid"] };
  const grip = (who, when, k = .5, soft) => {
    const f = GRIP[who]; if (when === "hold") { if (!f) return strain(k); turn = (turn + 1 + (Math.random() < .5 ? 1 : 0)) % 12; return play(f[1] + (turn % 3 + 1), { vol: K.grab * mix(.5, 1, cl(k)) * (soft ? .6 : 1), rate: mix(.92, 1.1, cl(k)) + Math.random() * .05 }); }
    if (!f) return when === "in" ? grab(soft) : null;
    return play(f[when === "in" ? 0 : 2], { vol: K.grab * (soft ? .35 : 1), lp: soft ? 2500 : 0 });
  };
  /** 승강기에 탐. sink(무게 .6~1.6) 문틈을 넘어 바닥을 딛는 순간: 쇠바닥 소리와 줄이 당겨지며 내려앉는 소리 · 1.3부터는 더 깊고 긴 소리
   *  pass(0 시민 | 1 괴물) 왼쪽을 스치는 옷자락, .5초 뒤 등 뒤에서 멈추는 한 걸음. 둘 다 태운 뒤에만 나므로 달라도 됨. board() 와 함께 부르지 말 것 */
  const sink = (w = 1) => { w = Math.max(.6, Math.min(1.6, w)); turn = (turn + 1) % 12; const big = w >= 1.3; return play(big ? "sink3" : "sink" + (turn % 2 + 1), { vol: big ? mix(.6, .75, cl((w - 1.3) / .3)) : mix(.35, .6, cl((w - .6) / .7)), rate: big ? mix(1.05, .92, cl((w - 1.3) / .3)) : mix(1.12, .94, cl((w - .6) / .7)) }); };
  const pass = (k = 0) => { turn = (turn + 1) % 12; const m = k >= .5; const a = play("pass" + (turn % 2 + 1), { vol: .9, pan: -.35, rate: m ? .85 : 1 }); play(m ? "behind2" : "behind", { vol: m ? .55 : .42, at: m ? .62 : .5, pan: -.08, lp: 3800, wet: .06 }); return a; };
  /** 문 앞에서 조용히 변함(js/turn.js). turn("dark") 불이 나갈 때마다: 툭 끊기고 1.1초 동안 배경음까지 정적(두 번 부르면 이어짐) · turn("near") 코앞에 나타난 순간: 낮은 숨 한 번. 큰 소리는 덮침에만 */
  let dim = 0;
  /* 불을 켠 채 스르르: 둘레의 웅웅거림이 1.2초에 걸쳐 빠지고 1.45초에 아주 작은 소리 하나. one "bone" 마디 · "breath" 숨 · "none" 없음(멈칫하는 주민. 똑같이 빠졌다가 2초쯤 뒤 돌아옴) */
  let slowS = null;
  const fadeOut = (sec, back) => { const t = ctx.currentTime; Object.keys(loops).forEach((n) => { const l = loops[n]; if (l.g && l.vol) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, sec / 4); l.g.gain.setTargetAtTime(l.vol, t + back, .8); } }); };
  /* stride: 걸음을 멈추지 않고 변함. 변하기 시작한 순간에 한 번, 둘레가 0.45초에 비고 작은 소리는 0.5초에. 발소리는 그대로 부름 */
  /** 바닥에 손톱이 닿을 때마다 claw(y, x). 진짜 강아지의 발과 가짜의 손이 같은 소리 · leash(y, x) 줄이 바닥에 끌림 한 번(0.8초) */
  const claw = (y, x) => { turn = (turn + 1 + (Math.random() < .3 ? 1 : 0)) % 12; return from("k_claw" + (turn % 4 + 1), y, { x, vol: K.claw, rate: .92 + Math.random() * .16 }); };
  const leash = (y, x) => { turn = (turn + 1) % 12; return from("k_leash" + (turn % 2 + 1), y, { x, vol: K.claw }); };
  const turned = (what, y, x = 0, one = "bone") => {
    if (what === "slow") { if (!ctx) return null; fadeOut(1.2, one === "none" ? 1.6 : 7); if (slowS) slowS.stop(.02); return slowS = one === "none" ? null : play(one === "breath" ? "s_breath" : "s_bone", { vol: K.turn, at: 1.45, pan: x * .3, hall: true }); }
    if (what === "stride") { if (!ctx) return null; fadeOut(.45, 4); if (slowS) slowS.stop(.02); return slowS = one === "none" ? null : play(one === "breath" ? "s_breath" : "s_bone", { vol: K.turn, at: .5, pan: x * .3, hall: true }); }
    if (what === "fold") { if (!ctx) return null; if (one === 1) fadeOut(.8, 5); return play("s_bone", { vol: K.turn * (.8 + .2 * one), rate: 1.12 - .08 * one, pan: x * .3, hall: true }); }          // 디딜 때마다 마디 하나(js/fold.js, 1~3 갈수록 낮고 크게)
    if (what === "near") return play("near", { vol: K.turn });
    if (what !== "dark" || !ctx) return null; hushAll(1.1); dim = 1 - dim; return play("cut", { vol: K.cut2 * .9, rate: dim ? 1 : .88 });
  };
  /** 마지막 괴물이 덮침(js/pounce.js 가 부딪히는 순간에). 괴물마다 다른 소리이고 이 게임에서 가장 큼. 0.62초에 울림까지 뚝, 그 뒤는 무음
   *  kind: wrench 29 · noface 1 · back 5 · ceil 13 · smile 웃는 경비원 · hand 12 · grin 28 · big 18 · slide 6 · dup 11 · squash 30 · dash 31. 없는 이름이면 dup
   *  pounce(kind, "leap") 달려들기 시작할 때(부딪히기 0.26초 앞): 천장은 손톱, 손은 바닥 두드림. 나머지는 소리 없음. 「덜 놀라게」에서는 부르지 말고 bad(n, last, true) */
  const LEAP = ["wrench", "noface", "back", "ceil", "smile", "hand", "grin", "big", "slide", "dup", "squash", "dash", "horde", "nun", "mask", "hatch", "rider", "crawl"];
  const pounce = (kind, when) => {
    if (/^(bite|feign|sneak|bite-\d)$/.test(kind)) kind = "horde"; else kind = { trio: "dup", carry: "grin", doll: "noface", lanyard: "smile", hood: "smile", dullahan: "noface", sundel: "back", changgui: "slide" }[kind] || kind;                                                     // 쫓아오는 좀비 · 몰래 구하기의 좀비는 떼와 같은 목소리
    if (kind === "crawl" && when === "sink") { runCut(); hushAll(5); return play("w_sink", { vol: K.pounce }); }   // 낮게 달려오는 주민이 화면 아래로 꺼짐(0.24초 뒤 정적)
    hushAll(when === "leap" ? 2.5 : 5); if (when === "leap") return kind === "ceil" ? play("p_pre1", { vol: K.pounce }) : kind === "hand" ? play("p_pre2", { vol: K.pounce }) : kind === "noface" ? play("p_pre3", { vol: K.pounce }) : kind === "mask" ? play("p_pre4", { vol: K.pounce }) : null;
    runCut(); return play("p_" + (LEAP.includes(kind) ? kind : "dup"), { vol: K.pounce });
  };
  /** 좀비 떼(js/horde.js). horde("cue") 등이 꺼지는 동안 발소리가 하나, 둘, 여럿 · horde("run", 초) 문턱에 닿을 때까지 걸리는 초. 발과 목소리가 쉬지 않고 커짐
   *  horde("glass") 유리에 매달린 뒤 너머의 목 끓는 소리 한 번(4.5초). 문이 닫히면(shut) · 멈추면(quiet) 달려오는 소리는 저절로 뚝. 셋째 값 덜 놀라게
   *  retch(덜 놀라게) 유리에 토함. 이미 닫힌 문 너머라 조금 먹먹함 */
  const horde = (what, sec = 1.9, soft) => {
    if (packNow) packNow.stop(what === "run" ? .15 : .02); packNow = null; const v = K.horde * (soft ? .45 : 1);
    if (what === "cue") return packNow = play("hcue", { vol: v, hall: true, wet: .4, lp: 5000 });
    if (what === "run") return packNow = play("hrun", { vol: v, hall: true, rate: 1.9 / sec });
    return what === "glass" ? play("hglass", { vol: v }) : null;
  };
  const retch = (soft) => { turn = (turn + 1) % 12; return play("retch" + (turn % 2 + 1), { vol: K.horde * (soft ? .3 : .9), lp: soft ? 1800 : 6500, rate: .95 + Math.random() * .1 }); };
  /** 두고 온 주민이 당함(js/taken.js). kind "snatch" 어른 · "gone" 학생과 강아지 주민(다치는 소리 없음). what: grip 정적 · touch 두 손이 덮쳐 입을 막음 · yank 유리에서 뜯김 · drag 바닥에서 끌려감(1초, 저절로 뚝) · back 빈 복도(무음). thud · face 는 이제 안 씀 */
  let gripAt = 0;
  const taken = (kind, what, soft) => {
    if (!ctx) return null; const t = ctx.currentTime, calm = soft || kind === "gone", v = K.taken * (soft ? .5 : 1);
    if (what === "grip") { gripAt = t; if (begNow) begNow.stop(.01); begNow = null; hushAll(2.4); const a = play("cut", { vol: K.cut2 * .7, rate: .92 }); if (!calm) play("t_gasp", { vol: v, at: .06 }); return a; }
    if (what === "touch") { hushAll(2.4); return calm ? null : play("t_grab", { vol: v }); }
    if (what === "yank") { hushAll(2.2); return play(calm ? "t_away" : "t_yank", { vol: v }); }
    if (what === "thud") { hushAll(1.6); return play("t_thud", { vol: v }); }
    if (what === "drag") { hushAll(1.8); return calm ? null : play("t_drag", { vol: v, rate: t - gripAt > .7 ? 1 : 1.25 }); }   // 첫 번째는 grip 뒤 0.76초, 두 번째부터는 0.66초
    if (what === "face") { hushAll(1.6); return play("near", { vol: K.turn * .8, lp: 3200, rate: .92 }); }
    if (what === "back") { hushAll(1.2); return null; }                                    // 빈 복도: 아무 소리 없음
    return null;
  };
  /** 불쑥 나옴. where: door 옆문 · ceil 천장 · lamp 꺼졌던 등 아래 · frame 문 바로 옆 · wall 벽의 얼룩
   *  tell(where, y, x) 단서. 나오기 0.6~1.2초 앞에 한 번. 단서만 나고 아무 일도 없는 층에도 똑같이 · burst(where, y, x, 덜 놀라게) 나온 순간. 단서와 사이 0.2~0.5초는 비우기 */
  const SPOT = ["door", "ceil", "lamp", "frame", "wall"];
  const tell = (where, y = 3, x = 0) => (SPOT.includes(where) ? from("c_" + where, y, { x, vol: K.tell }) : null);
  const burst = (where, y = 1, x = 0, soft) => (SPOT.includes(where) ? play("b_" + where, { vol: K.burst * (soft ? .3 : mix(1, .75, cl(y / 9.5))), lp: soft ? 2000 : 0, pan: x, hall: true, soft: soft ? .08 : 0 }) : null);
  /** 유리 너머 경비원의 중얼거림(화면팀 3). mutter(true) 시작, 끌 때까지 돎 · mutter(0~1) 승강기가 내려가 멀어지는 정도 · mutter(false) 멈춤. quiet() 에서도 멈춤 */
  /** 붉은 비상등. red(true) 등이 나간 뒤 붉게 켜지는 순간: 웅웅거림만 남고 나머지는 비움 · red(true, true) 문이 닫힌 채(유리 너머라 작음) · red(false) 뚝 꺼지고 앞의 소리로 돌아감 · palm() 유리에 손이 하나 닿는 순간 */
  let nn = 0, redOn = null;
  const red = (on2, shut2) => {
    if (!on2) { if (redOn) { const o = redOn; redOn = null; loop("n_hum", 0, .012); play("tick", { vol: K.tick }); hum(o.hum, 2); loop("buzz", o.buzz, .05); loop("ride", o.ride, .3); } return null; }
    const v = (n) => (loops[n] && loops[n].vol) || 0; if (!redOn) redOn = { hum: humV, buzz: v("buzz"), ride: v("ride") }; hum(0, .012); loop("buzz", 0, .012); loop("ride", 0, .012); loop("n_hum", K.red * (shut2 ? .62 : 1), .02); return play("tick", { vol: K.tick, rate: .8 });
  };
  const palm = () => { nn = (nn + 1) % 3; return play("n_palm" + (nn + 1), { vol: K.palm, rate: .95 + Math.random() * .1 }); };
  /** 옆에서 들여다보는 주민. lean("hand") 손이 문틀을 탁(그 뒤 정적) · lean("tilt") 고개가 더 기울기 시작할 때 옷깃(0.5초) */
  const lean = (what, x = .3) => { hushAll(what === "hand" ? 3 : 1.4); return play(what === "hand" ? "n_frame" : "n_tilt", { vol: K.lean, pan: x }); };
  /** 구르는 덩어리. mass(y) 털썩 닿는 순간마다 · mass(y, "pad", x) 손이나 발이 바닥을 짚는 순간마다 · mass(0, "grip", x) 문틀을 잡는 손마다 */
  const mass = (y, what, x = 0) => {
    nn = (nn + 1 + ((Math.random() * 2) | 0)) % 4; if (what === "grip") return play("n_grip" + (1 + nn % 2), { vol: K.mass * .34, rate: .92 + Math.random() * .2, pan: x });
    const p = 1 - cl((y - 1.5) / 12), v = mix(what === "pad" ? .1 : .2, what === "pad" ? .45 : 1, Math.pow(p, 1.7)); if (what !== "pad") hushAll(1.2);
    return play((what === "pad" ? "n_pad" : "n_mass") + (nn + 1), { vol: K.mass * v, rate: what === "pad" ? .85 + Math.random() * .4 : .94 + Math.random() * .1, lp: 1500 * Math.pow(6, p), wet: mix(.7, .08, p), pan: x * p, hall: true });
  };
  /** 천장 · 바닥이 뚫림(js/breach.js). kind "ceil" · "floor". part "tell" 예고 시작(소리 안의 때는 장면과 같음) · "hush" 뚝 그침(배경음까지) · "burst" 터지는 순간. 셋째 값 덜 놀라게 */
  let brk = null;
  const breach = (kind, part, soft2) => {
    if (!ctx) return null; if (brk) brk.stop(part === "tell" ? .05 : .012); brk = null; if (part === "hush") { hushAll(1.6); return null; }
    const n = "q_" + (kind === "floor" ? "floor" : "ceil"); if (part === "tell") return brk = play(n + 1, { vol: K.breach * (soft2 ? .6 : 1), hall: true, wet: .12 });
    hushAll(7); return brk = play(n + 2, { vol: K.breach * (soft2 ? .32 : 1), lp: soft2 ? 3500 : 0, soft: soft2 ? .06 : 0, hall: true, wet: soft2 ? .2 : .1 });
  };
  /** 등이 꺼질 때마다 작은 딸깍 하나와 함께 둘레의 소리가 한 겹씩 빠짐. i 0 거친 배경음과 복도 · 1 쇠 울음 · 2 형광등(이제 정적) · 3 딸깍만. 다시 켜져도 돌아오지 않고, 문이 닫혀 내려가면 돌아옴 */
  const snuff = (i = 0) => {
    const c = Math.max(0, Math.min(3, i)); if (c >= 0) { loop("b_deep", 0, .02); loop("b_bow", 0, .02); bed(0, .02); } if (c >= 1) { hum(0, .02); } if (c >= 2) Object.keys(loops).forEach((n) => loop(n, 0, .02));
    return play("tick", { vol: K.tick * [.5, .55, .6, .75][c], rate: [1.1, 1, .92, .84][c], hall: true, wet: [.35, .25, .12, .05][c], lp: [4500, 6000, 8000, 10000][c] });
  };
  /** 벽 · 난간에서 튀어나옴(game.js bursting). kind "wall" · "rail", n 1 첫 소리 · 2 더 센 쿵이나 손이 탁(여기서 배경음까지 비워 정적) · 3 터짐이나 튀어 오름. x 는 -1~1, 비우면 벽 왼쪽 · 난간 오른쪽. 넷째 값 덜 놀라게 */
  const bursting = (kind, n = 1, x, soft2) => {
    if (!ctx) return null; if (brk) brk.stop(n > 1 ? .02 : .05); const k = kind === "rail" ? "rail" : "wall", i = Math.max(1, Math.min(3, n)), last = i === 3; if (i > 1) hushAll(last ? 2.4 : 1.4);
    return brk = play("q_" + k + i, { vol: K.breach * 1.4 * (soft2 ? (last ? .32 : .6) : 1), pan: x == null ? (k === "rail" ? .4 : -.4) : x, lp: soft2 && last ? 3500 : 0, soft: soft2 && last ? .06 : 0, hall: true, wet: [.2, .08, .12][i - 1] });
  };
  /** 빨간 마스크. mask("lower") 마스크가 내려가기 시작할 때(0.4초 뒤 입이 떨어지고 0.6초에 끝남) · mask("rip") 입이 더 찢어지기 시작할 때(1.35초, 뜯기다 멎기를 세 번). 확 다가올 때는 pounce("mask", "leap"), 부딪힐 때 pounce("mask") */
  let lipS = null;
  const mask = (part = "lower", x = 0) => { if (lipS) lipS.stop(.02); return lipS = play(part === "rip" ? "k_rip" : "k_low", { vol: K.mask, pan: x * .3, hall: true, wet: .05 }); };
  /** 끊기며 기는 주민의 목소리. croak(i 0~5, y) 멈춰 있는 동안 한 번. 길이 0.40 · 0.35 · 0.45 · 0.50 · 0.40 · 0.45초이고 울림 없이 끊김. 다음 것을 부르면 앞의 것은 멈춤 · croak(false) 뚝 · croak("fall") 몸이 떨어지는 둔한 소리 */
  let thr = null;
  const croak = (i = 0, y = 3, x = 0) => { if (thr) thr.stop(.006); thr = null; if (i === false) return null; const d = cl(y / 7); if (i === "fall") return play("body1", { vol: .26, lp: 2500, hall: true }); return thr = play("k_cr" + (Math.max(0, Math.min(5, i)) + 1), { vol: K.croak * mix(1, .4, d), lp: mix(9000, 2600, d), pan: x * .3, hall: true }); };
  /** 젖은 머리카락(js/shroud.js). "ride" 덮이기 시작해 눈이 뜰 때까지(눈은 4.65초) · ("hold", 3 또는 4.5) 덜컥 멈추고 갈수록 조여 옴 · ("tug", 0~6) 두드릴 때마다, 뒤로 갈수록 셈
   *  "off" 떼어 내서 위로 빨려 올라감(hold 는 바로 끊기고 1초 뒤 둘레의 소리가 돌아옴) · "in" 못 떼어 안으로 쏟아짐(0.35초에 다 덮임) · "full" 눈앞으로 쏟아짐(1.5초). ride 부터 off 까지 둘레는 비어 있음 */
  let shr = null, tg = 0;
  const shroud = (kind, a = 0) => {
    if (!ctx) return null; const v = K.shroud;
    if (kind === "tug") { tg = (tg + 1 + ((Math.random() * 3) | 0)) % 4; const u = cl(a / 6); return play("v_tug" + (tg + 1), { vol: v * mix(.55, 1.1, u), rate: mix(1.06, .88, u) * (.96 + Math.random() * .08) }); }
    if (shr) shr.stop(.02); shr = null; const t = ctx.currentTime, back = (at, sec) => Object.keys(loops).forEach((n) => { const l = loops[n]; if (l.g && l.vol) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .03); l.g.gain.setTargetAtTime(l.vol, t + at, sec); } });
    if (kind === "full" || kind === "in") { runCut(); hushAll(5); return shr = play(kind === "in" ? "v_in" : "v_full", { vol: v }); }
    if (kind === "hold") { back(9, .6); return shr = play(a > 3.7 ? "v_hold2" : "v_hold1", { vol: v }); }
    if (kind === "off") { back(1, .5); return play("v_off", { vol: v }); }
    Object.keys(loops).forEach((n) => { const l = loops[n]; if (l.g && l.vol) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(l.vol * .3, t + .7, .15); l.g.gain.setTargetAtTime(0, t + 3.85, .06); l.g.gain.setTargetAtTime(l.vol, t + 12, .6); } });
    return shr = play("v_ride", { vol: v });
  };
  /** 지나가는 층의 귀신(js/passby.js). passby("hair") 눈을 뜨는 순간 아주 작게 · passby("crawl", 0) 처음 보일 때 · 6 유리 앞에서 고개를 든 때(0.5초). 1~5 는 뭉쳐서 소리 없음 */
  const passby = (kind, n = 0) => (kind === "hair" ? play("w_eye", { vol: 1 }) : n === 0 ? play("w_cr1", { vol: 1 }) : n === 6 ? play("w_cr2", { vol: 1 }) : null);
  /** 구멍만 난 채 기다리다 늦게 나옴. breachLate(kind, "grain") 부스러기 몇 알, 앞과 다른 것 · (kind, "out", 덜 놀라게) 쑥 나오는 순간. 터진 뒤 7초까지 배경음은 비어 있음 */
  let gn = 0;
  const breachLate = (kind, what, soft2) => {
    if (!ctx) return null; if (what === "grain") { gn = (gn + 1 + ((Math.random() * 2) | 0)) % 3; return play("q_gr" + (gn + 1), { vol: K.breach, rate: .9 + Math.random() * .2, hall: true, wet: .15 }); }
    if (brk) brk.stop(.02); hushAll(4); return brk = play("q_out", { vol: K.breach * (soft2 ? .32 : 1), rate: kind === "floor" ? .92 : 1, lp: soft2 ? 3500 : 0, soft: soft2 ? .06 : 0, hall: true, wet: .1 });
  };
  /** 승강기 안에서 일어나는 일(js/inside.js). 승강기 안의 울림이 소리에 들어 있음
   *  천장 뚜껑 "roof1" 살짝 밟음 · "roof2" 세게 · "lift" 뚜껑이 들림 · "peek" 얼굴이 나옴 · "pull" 끌어내리는 동안 34px 마다 · "slam" 쾅 · "claw" 닫힌 뒤 위에서 긁음 · "land" 어둠 속에서 내려섬
   *  변한 사람 "choke" 떨며 숨이 막힘(1.5초) · "shove" 밀침 · "burst" 문이 터지듯 열림 · "fall" 한참 아래로 떨어짐(1.1초 뒤 바닥, 3.3초). inside(false) 뚝 · 셋째 값 덜 놀라게 */
  let insN = 0, insS = null;
  const inside = (what, soft2) => {
    if (insS && what !== "pull" && what !== "claw") { insS.stop(.02); insS = null; } if (!what) return null; insN = (insN + 1) % 6;
    const n = "h_" + (what === "pull" ? "pull" + (insN % 3 + 1) : what === "claw" ? "claw" + (insN % 2 + 1) : what), p = play(n, { vol: K.inside2 * (soft2 ? .5 : 1), rate: what === "pull" ? .95 + Math.random() * .1 : 1 }); if (what === "choke" || what === "lift" || what === "fall") insS = p; return p;
  };
  let lips = null;
  const mutter = (v) => {
    if (v === false) { if (lips) { const l = lips; lips = null; l.v.gain.setTargetAtTime(0, ctx.currentTime, .04); l.s.stop(ctx.currentTime + .3); } return null; }
    if (!ctx || !buf.mutter || !on) return null; const t = ctx.currentTime, k = typeof v === "number" ? cl(v) : 0;
    if (!lips && v === true) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf.mutter; s.loop = true; f.type = "lowpass"; f.frequency.value = 3000; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 4); lips = { s, f, v: g }; }
    if (!lips) return null; lips.v.gain.setTargetAtTime(K.mutter * (1 - k) * (1 - k), t, .05); lips.f.frequency.setTargetAtTime(3000 * Math.pow(.15, k), t, .05); return lips;
  };
  /** 승강기가 멈추며 덜컹(도착음 바로 앞) */
  const stop = () => play("stop", { vol: .4 });
  const quiet = () => { runCut(); quietTo = 0; ring(false); throat(false); pryIn(false); moth(false); tent(false); [lipS, thr, shr, insS, swS].forEach((p) => p && p.stop(.02)); lipS = thr = shr = insS = swS = null; if (brk) brk.stop(.02); brk = null; if (slowS) slowS.stop(.02); slowS = null; humV = 0; redOn = null; if (lips) mutter(false); if (packNow) packNow.stop(.02); packNow = null; if (beatNow) beatNow.stop(.02); beatNow = null; Object.keys(loops).forEach((n) => loop(n, 0, .15)); };
  function mute(v) { on = !v; localStorage.setItem("ev.mute", v ? "1" : "0"); if (out) out.master.gain.value = on ? 1 : 0; try { if (navigator.audioSession) navigator.audioSession.type = on ? "playback" : "auto"; } catch (e) {} }
  /** 앱을 나가 있는 동안에는 누가 pause(false) 를 불러도 켜지 않음. 아이폰은 suspend 만으로 안 멎을 때가 있어 스피커로 가는 줄도 끊음 */
  const seen = () => (window.onScreen ? onScreen.on : !document.hidden); let held = false;
  const pause = (v, by) => { if (!by) held = !!v; if (!ctx) return; v = !!v || !seen(); try { if (out) { if (v) out.master.disconnect(); else out.master.connect(ctx.destination); } if (navigator.audioSession && on) navigator.audioSession.type = v ? "auto" : "playback"; } catch (e) {} (v ? ctx.suspend() : ctx.resume()).catch(() => {}); };
  if (window.onScreen) onScreen.watch((v) => pause(!v || held, 1));   // 나갔는지는 ../js/on-screen.js 가 알려 줌(아이폰은 알림을 빠뜨릴 때가 있음)
  return { go: () => go(), K, clap, passby, swarm, hurt, pry: pryIn, moth, limb, chew, parcel, tent, ring, ringing, throat, WHO, inside, breachLate, claw, leash, mask, croak, shroud, bursting, snuff, breach, red, palm, lean, mass, deep, hollow, whisperOnce, closer, tok, hush, need, pulse, grab, strain, cut, haul, paw, grip, sink, pass, turn: turned, pounce, horde, retch, taken, tell, burst, mutter, gore, finger, pinch, write, maw, neck, jump, beg, sorry, gone, drop, phone, dawn, pane, slam, tap, bgm, corridor, little, release, leave, board, side, from, stop, unlock, play, loop, gap, step, press, slide, shut, rideOn, still, empty, bad, knock, quiet, mute, pause, _build: build, get muted() { return !on; } };
})();
