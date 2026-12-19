/**
 * MÉMOIRE CAPITAL — 효과음 (사용자 요청 2026-12-19 v6.1 「효과음이 들어가면 좋겠다」)
 * 소리 파일 없이 브라우저(Web Audio)로 짧게 합성 — 내려받을 파일 · 비용 없음, 끄기는 경기 화면 위 「소리」 단추(이 기기에만 기억).
 * 연출 이벤트(capital:fx)에 맞춰 울림 + 화면 조작(카드 집기 · 놓기 · 안 되는 곳)은 JJ.capitalSound.play(이름).
 * 아이폰은 첫 터치 뒤에만 소리가 나므로 첫 pointerdown 에서 깨움.
 */
(function () {
  "use strict";
  const KEY = "jj.capital.sound";
  let ctx = null, master = null;
  let on = (() => { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } })();
  const reduce = () => false;   // 움직임 줄이기와 소리는 별개 — 끄기 단추로만

  function ac() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    return ctx;
  }
  function wake() { const c = ac(); if (c && c.state === "suspended") c.resume().catch(() => {}); }
  window.addEventListener("pointerdown", wake, { capture: true, passive: true });

  // 짧은 음 하나: 주파수 · 길이 · 모양 · 크기 · 시작(초 뒤)
  function tone(f, dur, type, vol, at, slideTo) {
    const c = ctx, t = c.currentTime + (at || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  // 종이 스치는 소리(카드): 걸러 낸 잡음
  function swish(dur, vol, at, hi) {
    const c = ctx, t = c.currentTime + (at || 0);
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = hi || 2400; bp.Q.value = 0.8;
    g.gain.setValueAtTime(vol || 0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(master);
    src.start(t);
  }

  const SOUNDS = {
    pick: () => swish(0.08, 0.18, 0, 3200),
    slam: () => { tone(120, 0.18, "sine", 0.45, 0.13, 60); swish(0.12, 0.28, 0.12, 900); tone(660, 0.12, "triangle", 0.1, 0.16); },
    drop: () => { swish(0.09, 0.22, 0, 1800); tone(180, 0.12, "sine", 0.25, 0.01); },
    nope: () => { tone(220, 0.09, "triangle", 0.18); tone(180, 0.12, "triangle", 0.16, 0.08); },
    draw: () => { swish(0.12, 0.22, 0, 2600); swish(0.12, 0.18, 0.09, 3000); },
    reshuffle: () => { for (let i = 0; i < 6; i++) swish(0.06, 0.15, i * 0.05, 2200 + i * 200); },
    coin: () => { tone(1318, 0.14, "triangle", 0.22); tone(1760, 0.22, "triangle", 0.2, 0.07); },
    place: () => { swish(0.08, 0.2, 0, 1600); tone(392, 0.16, "sine", 0.22, 0.02); },
    action: () => { tone(523, 0.12, "triangle", 0.2); tone(784, 0.18, "triangle", 0.2, 0.08); },
    pak: () => { tone(150, 0.16, "sine", 0.5, 0, 55); swish(0.07, 0.5, 0, 2600); tone(880, 0.07, "square", 0.07, 0.01); },   // 2장째: 팍
    papak: () => { [0, 0.11].forEach((t, i) => { tone(i ? 120 : 170, 0.2, "sine", 0.55, t, 48); swish(0.08, 0.55, t, i ? 1800 : 3000); }); tone(1175, 0.16, "triangle", 0.14, 0.13); },   // 3장째: 파팍
    set: () => { tone(90, 0.4, "sine", 0.6, 0, 40); swish(0.14, 0.5, 0, 1400); [659, 784, 988, 1318, 1568].forEach((f, i) => tone(f, i === 4 ? 0.6 : 0.14, "triangle", 0.22, 0.1 + i * 0.08)); tone(2093, 0.5, "sine", 0.1, 0.5); },
    build: () => { tone(262, 0.1, "square", 0.08); tone(392, 0.1, "square", 0.08, 0.09); tone(523, 0.2, "triangle", 0.18, 0.18); },
    attack: () => { tone(160, 0.28, "sawtooth", 0.14, 0, 90); tone(110, 0.32, "sine", 0.3, 0.02); },
    tick: () => tone(1046, 0.05, "square", 0.08),
    block: () => { tone(659, 0.08, "square", 0.1); tone(988, 0.16, "triangle", 0.2, 0.06); },
    hit: () => { tone(330, 0.12, "triangle", 0.18); tone(247, 0.22, "triangle", 0.18, 0.1); },
    pay: () => { tone(988, 0.1, "triangle", 0.18); tone(784, 0.1, "triangle", 0.16, 0.08); tone(659, 0.18, "triangle", 0.14, 0.16); },
    steal: () => { swish(0.18, 0.22, 0, 1200); tone(440, 0.16, "sawtooth", 0.08, 0.02, 220); },
    turn: () => { tone(880, 0.25, "sine", 0.18); tone(1320, 0.35, "sine", 0.12, 0.06); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.2, "triangle", 0.22, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, i === 2 ? 0.5 : 0.22, "triangle", 0.18, i * 0.15)),
    // 손맛 층(capital-juice.js, v6.2): 말풍선 · 상대 세트 경고
    pop: () => { tone(740, 0.07, "sine", 0.18, 0, 1100); tone(1175, 0.1, "triangle", 0.1, 0.05); },
    warn: () => { tone(466, 0.16, "triangle", 0.2); tone(440, 0.16, "triangle", 0.2, 0.18); tone(392, 0.3, "triangle", 0.18, 0.36); },
    start: () => { tone(523, 0.15, "triangle", 0.2); tone(784, 0.3, "triangle", 0.2, 0.12); },
  };
  function play(name) {
    if (!on || reduce() || !SOUNDS[name]) return;
    const c = ac();
    if (!c || c.state !== "running") { wake(); if (!c || c.state !== "running") return; }
    try { SOUNDS[name](); } catch (e) {}
  }
  // 연출 이벤트 → 소리 (두 기기에서 같은 순간에)
  function onFx(ev) {
    const d = ev.detail || {}, e = d.event || {}, g = d.view || {};
    const me = g.me;
    switch (e.type) {
      case "firstReveal": return play("start");
      case "draw": return play("draw");
      case "reshuffle": return play("reshuffle");
      case "bank": return play("coin");
      case "prop": case "arrange": return play("place");
      case "action": return play("action");
      case "build": return play("build");
      case "attack": return play("attack");
      case "defenseResult": return play(e.answer === "no" ? "block" : "hit");
      case "cancelled": return play("block");
      case "pay": return play("pay");
      case "steal": case "swap": case "buyout": return play("steal");
      case "turn": return e.seat === me ? play("turn") : undefined;
      case "win": return play(e.seat === me ? "win" : "lose");
      default: return undefined;
    }
  }
  window.addEventListener("capital:fx", onFx);

  /* ---------- 배경음악 (사용자 2026-12-20 「배경음악 넣을 수 있지?」 → 「골든베르크 변주곡 느낌」 v6.2.4) ----------
     파일 없이 직접 합성. 바흐 골트베르크 변주곡의 32마디 바탕 베이스(사장조 3/4, G F# E D B C D G …) 위에
     화음을 풀어 치는 잔잔한 건반 — 녹음 · 악보를 옮긴 것이 아니라 그 바탕 진행으로 새로 만든 반복.
     효과음과 따로 켜고 끔(이 기기에만 기억, 기본 켜짐). PLAY 화면(대기 화면 포함)에 있는 동안 울림
     (view 가 bgm.want(true/false)) · 앱을 내리면 멈춤. 아이폰은 첫 터치 뒤에 시작. */
  const BGM_KEY = "jj.capital.bgm";
  let bgmOn = (() => { try { return localStorage.getItem(BGM_KEY) !== "0"; } catch (e) { return true; } })();
  let bgmWant = false, bgmBus = null, bgmTimer = null, bgmNext = 0, bgmStep = 0;
  const BEAT = 60 / 56 / 2;   // 한 칸 = 8분음표 (♩ = 56)
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // 마디마다 [베이스, 오른손 화음 세 음] (MIDI 번호)
  const BARS = [
    [43, [67, 71, 74]], [42, [66, 69, 74]], [40, [67, 71, 76]], [38, [66, 69, 74]], [47, [67, 71, 74]], [48, [67, 72, 76]], [50, [66, 72, 74]], [43, [67, 71, 74]],
    [43, [71, 74, 79]], [42, [69, 74, 78]], [40, [67, 71, 76]], [45, [67, 73, 76]], [42, [69, 74, 78]], [43, [71, 76, 79]], [45, [69, 73, 79]], [38, [66, 69, 74]],
    [50, [66, 72, 74]], [47, [67, 74, 79]], [48, [69, 72, 76]], [47, [66, 71, 75]], [43, [67, 71, 76]], [45, [69, 72, 76]], [47, [69, 71, 75]], [40, [67, 71, 76]],
    [48, [67, 72, 76]], [47, [67, 74, 79]], [45, [69, 72, 76]], [50, [66, 72, 74]], [43, [71, 74, 79]], [48, [72, 76, 79]], [50, [66, 69, 72]], [43, [67, 71, 74]],
  ];
  // 오른손 무늬(화음 음 번호 0~2, 3 = 맨 아래 음의 한 옥타브 위, -1 = 쉼)
  const PAT = [[2, -1, 1, 0, 1, 2], [2, 1, 0, 1, 2, 1], [0, 1, 2, 3, 2, 1], [2, 1, 0, 1, 2, 1]];
  // 건반 한 음: 세모 + 한 옥타브 위 사인(빨리 사라짐) — 쳄발로와 피아노 사이의 맑은 소리
  function key(m, t, dur, vol) {
    const c = ctx, g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t + Math.min(0.25, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bgmBus);
    [["triangle", 1, 1], ["sine", 2, 0.28]].forEach(([type, mul, v]) => {
      const o = c.createOscillator(), og = c.createGain();
      o.type = type; o.frequency.value = hz(m) * mul; og.gain.value = v;
      o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  function beat(t, i) {
    const n = Math.floor(i / 6) % 32, e = i % 6, bar = BARS[n], ch = bar[1];
    const cad = n % 8 === 7;   // 여덟 마디마다 쉬어 가는 마침
    if (e === 0) { key(bar[0], t, BEAT * 5.6, 0.2); key(bar[0] + 12, t, BEAT * 5, 0.05); }   // 베이스(한 마디 내내)
    if (!cad && (e === 2 || e === 4)) key(ch[0] - 12, t, BEAT * 1.8, 0.045);                    // 둘째 · 셋째 박 안쪽 받침
    if (cad) {
      if (e === 0) { key(ch[1], t - 0.07, 0.12, 0.05); ch.forEach((m, k) => key(m, t + k * 0.03, BEAT * 5.4, k === 2 ? 0.1 : 0.06)); }   // 꾸밈음 뒤 긴 화음
      return;
    }
    const p = PAT[n % 4][e];
    if (p < 0) return;
    const m = p === 3 ? ch[0] + 12 : ch[p];
    if (n % 4 === 0 && e === 0) { key(ch[1], t - 0.07, 0.12, 0.05); key(m, t, BEAT * 2.6, 0.11); return; }   // 프레이즈 첫 음: 꾸밈음 + 길게
    key(m, t, BEAT * 1.7, e === 0 ? 0.1 : 0.075);
  }
  function bgmTick() {
    const c = ctx; if (!c) return;
    while (bgmNext < c.currentTime + 0.4) { beat(bgmNext, bgmStep++); bgmNext += BEAT; }
  }
  /* 아이폰 무음 스위치(사용자 2026-12-20 「노래 안들리는데」 — 무음 모드였음): 웹 소리는 기본이 「벨소리」 취급이라
     무음 모드에서 안 남. 배경음악을 켠 동안만 「재생」 종류로 바꿔 무음 모드에서도 들리게(iOS 17+).
     음성대화가 play-and-record 로 바꿔 둔 동안은 건드리지 않음. 음악을 끄면 원래대로. */
  function session(play) {
    try {
      const s = navigator.audioSession; if (!s) return;
      if (play && s.type === "auto") s.type = "playback";
      else if (!play && s.type === "playback") s.type = "auto";
    } catch (e) {}
  }
  function bgmStart() {
    if (bgmTimer || !bgmOn || !bgmWant || document.hidden) return;
    session(true);
    const c = ac(); if (!c) return;
    if (c.state !== "running") return;          // 첫 터치(wake) 뒤에 다시 부름
    bgmBus = c.createGain();
    bgmBus.gain.setValueAtTime(0.0001, c.currentTime);
    bgmBus.gain.exponentialRampToValueAtTime(0.55, c.currentTime + 2.5);   // 천천히 커짐
    bgmBus.connect(c.destination);
    bgmNext = c.currentTime + 0.1; bgmStep = 0;
    bgmTimer = setInterval(bgmTick, 120); bgmTick();
  }
  function bgmStop() {
    session(false);
    if (!bgmTimer) return;
    clearInterval(bgmTimer); bgmTimer = null;
    const bus = bgmBus, c = ctx; bgmBus = null;
    if (bus && c) { bus.gain.cancelScheduledValues(c.currentTime); bus.gain.setValueAtTime(bus.gain.value, c.currentTime); bus.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6); setTimeout(() => bus.disconnect(), 800); }
  }
  window.addEventListener("pointerdown", () => { if (bgmWant && bgmOn && !bgmTimer) setTimeout(bgmStart, 60); }, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) bgmStop(); else bgmStart(); });
  const bgm = {
    on: () => bgmOn,
    want(v) { bgmWant = !!v; if (bgmWant) bgmStart(); else bgmStop(); },
    toggle() { bgmOn = !bgmOn; try { localStorage.setItem(BGM_KEY, bgmOn ? "1" : "0"); } catch (e) {} if (bgmOn) { wake(); setTimeout(bgmStart, 60); } else bgmStop(); return bgmOn; },
  };

  window.JJ = window.JJ || {};
  JJ.capitalSound = {
    play, bgm,
    on: () => on,
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} if (on) { wake(); play("coin"); } return on; },
  };
})();
