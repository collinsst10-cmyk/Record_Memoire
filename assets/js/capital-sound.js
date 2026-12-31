/**
 * MÉMOIRE CAPITAL — 효과음
 * v6.1 「효과음이 들어가면 좋겠다」 → 코드 합성. v6.3.9 (사용자 2026-12-20 「효과음 · 카드 낼 때 · 게임 전문가 관점」):
 * 실제 녹음(Kenney 효과음 묶음, CC0 — 목록 · 출처는 assets/audio/capital/README.md)으로 바꿈. 합성음은 파일을 못 읽었을 때만.
 *
 * 설계 원칙
 *  1) 자주 나는 소리(카드 집기 · 놓기)는 작고 짧게, 드문 순간(세트 완성 · 승패)만 크게 — 한 판 내내 들어도 피곤하지 않게.
 *  2) 같은 소리도 녹음 여러 개 중 하나 + 높이 ±5% — 기계처럼 똑같이 반복되지 않게.
 *  3) 손을 뗀 순간 바로 「휙」(내 기기 · 기다림 없음) → 판에 카드가 닿을 때 「탁」(1장 탁 · 2장 팍 · 3장 파팍).
 *  4) 상대가 한 일은 테이블 건너편 소리 — 작고 먹먹하게(저역 통과). 나를 노린 공격 · 돈 받기 · 내 차례만 또렷하게.
 *  5) 돈은 금액만큼 — 적으면 칩 하나, 많으면 동전 한 움큼.
 *  6) 짧은 피치카토(현악) 징글은 세트 완성 · 위험 · 승패에만 — 배경음악(바흐)과 어울리게.
 * 끄기는 경기 화면의 「소리」(이 기기에만 기억). 아이폰은 손가락을 뗀 순간(touchend · click)에만 소리를 깨울 수 있어서 그때 깨움.
 * 무음 스위치: 배경음악이 켜져 있으면(audioSession "playback") 효과음도 들리고, 음악이 꺼져 있으면 무음 스위치를 따름(게임 기본 예절).
 */
(function () {
  "use strict";
  const KEY = "jj.capital.sound";
  const DIR = "assets/audio/capital/sfx/";
  let ctx = null, master = null, far = null;
  let on = (() => { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } })();

  function ac() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    // 상대 쪽 소리: 먹먹하게 · 작게
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600; lp.Q.value = 0.5;
    far = ctx.createGain(); far.gain.value = 0.55;
    far.connect(lp).connect(master);
    load();
    return ctx;
  }
  function wake() {
    const c = ac(); if (!c) return;
    if (c.state !== "running") {
      c.resume().catch(() => {});
      // 아이폰: 손가락을 뗀 순간 빈 소리를 한 번 내야 열림
      try { const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start(0); } catch (e) {}
    }
  }
  ["pointerdown", "touchend", "click", "keydown"].forEach((ev) => window.addEventListener(ev, wake, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });

  /* ---------- 녹음 파일 ---------- */
  const FILES = ["slide-1", "slide-2", "slide-3", "slide-4", "place-1", "place-2", "place-3", "place-4", "shove-1", "shove-2", "shove-3",
    "shuffle", "fan", "chips-1", "chips-2", "chips-3", "clink-1", "clink-2", "coins-in", "coins-out", "wood-heavy-1", "wood-heavy-2",
    "wood-1", "wood-2", "metal", "thud", "glass", "tick", "pluck", "error", "jingle-set", "jingle-win", "jingle-lose", "jingle-warn", "jingle-start",
    "knock-1", "knock-2", "stamp", "paper", "slap", "ching", "sparkle", "bell", "grab", "latch"];
  const BUF = {};
  let loadState = "";   // "" → "loading" → "ok" | "fail"
  function load() {
    if (loadState) return;
    loadState = "loading";
    let left = FILES.length, bad = 0;
    const done = () => { if (--left === 0) loadState = bad > FILES.length / 2 ? "fail" : "ok"; };
    FILES.forEach((n) => {
      fetch(DIR + n + ".mp3").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))   // 옛 사파리는 콜백 방식만
        .then((b) => { BUF[n] = b; done(); }, () => { bad++; done(); });
    });
  }
  // 한 겹: 파일(여러 개면 아무거나) · 크기 · 시작(초 뒤) · 높이
  function hit(names, vol, at, rate, bus) {
    const list = [].concat(names).filter((n) => BUF[n]);
    if (!list.length) return;
    const c = ctx, t = c.currentTime + (at || 0) + 0.005;
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = BUF[list[Math.floor(Math.random() * list.length)]];
    src.playbackRate.value = (rate || 1) * (0.95 + Math.random() * 0.1);
    g.gain.value = vol == null ? 0.7 : vol;
    src.connect(g).connect(bus || master);
    src.start(t);
  }
  const SLIDE = ["slide-1", "slide-2", "slide-3", "slide-4"], PLACE = ["place-1", "place-2", "place-3", "place-4"],
    SHOVE = ["shove-1", "shove-2", "shove-3"], CHIPS = ["chips-1", "chips-2", "chips-3"], CLINK = ["clink-1", "clink-2"],
    HEAVY = ["wood-heavy-1", "wood-heavy-2"], WOOD = ["wood-1", "wood-2"], KNOCK = ["knock-1", "knock-2"];

  // 이름 → 녹음 겹 (b = 상대 쪽이면 far 버스)
  const REC = {
    pick: (b) => hit(SLIDE, 0.32, 0, 1.15, b),                                   // 카드를 집음 · 메뉴 — 가볍게
    release: (b) => hit(SLIDE, 0.55, 0, 1.05, b),                                // 손을 뗀 순간 휙 — 판에 닿는 「탁」은 place
    slam: (b) => hit(SLIDE, 0.55, 0, 1.05, b),                                   // 예전 이름(손을 뗀 순간)
    drop: (b) => hit(PLACE, 0.5, 0, 1, b),
    nope: (b) => { hit("error", 0.28, 0, 0.9, b); hit(SLIDE, 0.25, 0.04, 0.8, b); },   // 놓을 수 없는 곳: 작은 「툭」 + 손패로 미끄러져 돌아감
    draw: (b) => { hit(SLIDE, 0.45, 0, 1, b); hit(SLIDE, 0.4, 0.11, 1.08, b); },     // 두 장 뽑기
    reshuffle: (b) => hit("shuffle", 0.6, 0, 1, b),
    start: (b) => { hit("fan", 0.65, 0, 1, b); hit("jingle-start", 0.45, 0.35, 1, b); },
    place: (b) => hit(PLACE, 0.75, 0, 1, b),                                     // 1장: 탁
    pak: (b) => { hit(PLACE, 0.85, 0, 0.95, b); hit(WOOD, 0.35, 0, 1.2, b); },        // 2장: 팍
    papak: (b) => { hit(PLACE, 0.8, 0, 1, b); hit(PLACE, 0.9, 0.09, 0.92, b); hit(WOOD, 0.45, 0.09, 1.1, b); },   // 3장째: 파팍
    set: (b) => { hit(PLACE, 0.9, 0, 0.9, b); hit(HEAVY, 0.4, 0, 1, b); hit("jingle-set", 0.7, 0.08, 1, b); hit(CHIPS, 0.35, 0.5, 1.1, b); },
    action: (b) => hit(SHOVE, 0.7, 0, 1, b),                                    // 액션 카드: 세게 밀어 냄
    build: (b) => { hit(WOOD, 0.6, 0, 1.05, b); hit(WOOD, 0.55, 0.16, 0.95, b); },   // 집 · 호텔: 망치 두 번
    attack: (b) => hit(SHOVE, 0.7, 0, 0.95, b),
    incoming: (b) => { hit(SHOVE, 0.75, 0, 0.9, b); hit("thud", 0.55, 0.12, 1, b); },   // 나를 노린 공격 — 쿵
    tick: (b) => hit("tick", 0.4, 0, 1, b),
    block: (b) => { hit("slap", 0.7, 0, 1, b); hit("metal", 0.6, 0.04, 1, b); },     // 거래거부로 막음: 탁 + 쨍
    hit: (b) => hit("thud", 0.6, 0, 1, b),                                      // 공격이 들어감
    // 돈이 생길 때(사용자 「돈 생기면 돈 소리도 딱」 v6.3.9): 「칭」(금속 종) + 반짝 + 동전 — 금액이 크면 동전 한 움큼
    cash: (b) => { hit("ching", 0.75, 0, 1, b); hit("sparkle", 0.22, 0.02, 1, b); hit(CHIPS, 0.55, 0.07, 1, b); },
    bank: (b) => { hit("ching", 0.6, 0, 1.05, b); hit(CHIPS, 0.6, 0.05, 1, b); },          // 내 돈을 은행에 = 칭 + 칩 쌓임
    bankOp: (b) => hit(CHIPS, 0.5, 0, 1, b),                                     // 상대가 은행에(건너편 · 칭 없음)
    reserveBell: (b) => hit("bell", .63, 0, .78, b),
    reserveMetal: (b) => hit("metal", .35, 0, 1.15, b),
    coin: (b) => { hit("ching", 0.6, 0, 1, b); hit(CHIPS, 0.5, 0.05, 1, b); },
    payIn1: (b) => { hit("ching", 0.8, 0, 1, b); hit("sparkle", 0.25, 0.02, 1, b); hit(CLINK, 0.6, 0.08, 1, b); },   // 돈 받기(적게): 칭!
    payIn2: (b) => { hit("ching", 0.85, 0, 0.94, b); hit("sparkle", 0.3, 0.02, 1, b); hit("coins-in", 0.75, 0.06, 1, b); hit(CHIPS, 0.45, 0.32, 1, b); },   // 돈 받기(많이): 칭 + 동전 와르르

    // 액션 카드마다 다른 소리 (사용자 「카드 내거나 액션카드 낼 때 그에 맞는 효과음」 v6.3.9)
    "act-rent": (b) => { hit(SHOVE, 0.55, 0, 1, b); hit(KNOCK, 0.7, 0.12, 1, b); hit(KNOCK, 0.65, 0.27, 1.06, b); hit(CLINK, 0.35, 0.42, 1, b); },   // 임대료: 똑똑 — 집세 받으러 왔어요
    "act-double": (b) => { hit(HEAVY, 0.55, 0, 1, b); hit("jingle-warn", 0.35, 0.05, 1.12, b); },          // 임대료 2배: 쿵 한 번 더
    "act-debt": (b) => { hit(SHOVE, 0.5, 0, 1, b); hit("paper", 0.55, 0.1, 1, b); hit("stamp", 0.8, 0.2, 1, b); },   // $5 청구: 서류 탁 + 도장 쾅
    "act-bday": (b) => { hit(SHOVE, 0.45, 0, 1.05, b); hit("paper", 0.5, 0.1, 1.05, b); hit(KNOCK, 0.6, 0.22, 1.1, b); },   // $2 청구: 가볍게 서류 + 똑
    "act-steal": (b) => { hit(SHOVE, 0.6, 0, 1.15, b); hit("grab", 0.7, 0.1, 1.05, b); },               // 강탈: 휙 낚아챔
    "act-swap": (b) => { hit(SLIDE, 0.5, 0, 1.1, b); hit("latch", 0.55, 0.16, 1, b); hit(SLIDE, 0.5, 0.26, 0.9, b); },   // 맞교환: 휙 · 찰칵 · 휙
    "act-buyout": (b) => { hit(SHOVE, 0.6, 0, 0.9, b); hit("bell", 0.6, 0.14, 1, b); hit("coins-out", 0.45, 0.3, 1, b); },   // 매수: 낙찰 종 땡 + 돈 건넴
    "act-draw2": (b) => hit("fan", 0.55, 0, 1.1, b),                             // 추가 2장: 카드 부채 촤라락(뽑는 소리는 draw)
    "act-house": (b) => { hit(WOOD, 0.6, 0, 1.05, b); hit(WOOD, 0.55, 0.16, 0.95, b); },   // 주택: 망치 두 번
    "act-hotel": (b) => { hit(WOOD, 0.6, 0, 1.05, b); hit(WOOD, 0.55, 0.14, 0.95, b); hit(WOOD, 0.6, 0.28, 1, b); hit("bell", 0.45, 0.42, 1.2, b); },   // 호텔: 망치 세 번 + 종
    // 새 액션 3종(2026-12-20, 같은 녹음만 섞음): 경매 = 종 땡 + 망치 탁 · 보험 = 쇠 덮개 · 철거 = 묵직한 쿵 두 번 + 무너짐
    "act-auction": (b) => { hit("bell", 0.6, 0, 1, b); hit(WOOD, 0.6, 0.18, 1.1, b); },
    "act-guard": (b) => { hit(PLACE, 0.5, 0, 1, b); hit("metal", 0.5, 0.08, 1.1, b); },
    "act-demolish": (b) => { hit(HEAVY, 0.7, 0, 0.9, b); hit(HEAVY, 0.6, 0.16, 0.8, b); hit("thud", 0.6, 0.3, 0.9, b); },
    "act-no": (b) => { hit("slap", 0.7, 0, 1, b); hit("metal", 0.6, 0.04, 1, b); },          // 거래거부: 탁 덮고 쨍
    payOut1: (b) => hit(CLINK, 0.4, 0, 0.9, b),                                 // 돈 내기 — 조금 낮게
    payOut2: (b) => hit("coins-out", 0.55, 0, 0.95, b),
    pay: (b) => hit("coins-in", 0.6, 0, 1, b),
    steal: (b) => { hit(SHOVE, 0.6, 0, 1.15, b); hit(SLIDE, 0.45, 0.12, 0.9, b); },   // 빼앗기 · 바꾸기: 휙 끌어옴
    plaque: (b) => hit(HEAVY, 0.55, 0, 1, b),                                    // 턴 종료 명판이 뒤집힘: 나무 쿵
    turn: (b) => { hit(HEAVY, 0.5, 0, 1, b); hit("glass", 0.45, 0.09, 1, b); },     // 내 차례: 명판 쿵 + 맑은 「띵」
    win: (b) => { hit("jingle-win", 0.8, 0, 1, b); [0.35, 0.47, 0.6, 0.72].forEach((t, i) => hit(i % 2 ? CHIPS : CLINK, 0.4, t, 1, b)); hit("coins-in", 0.55, 0.85, 1, b); },
    lose: (b) => hit("jingle-lose", 0.7, 0, 1, b),
    pop: (b) => hit("pluck", 0.45, 0, 1, b),                                    // 말풍선
    warn: (b) => hit("jingle-warn", 0.6, 0, 1, b),                              // 상대 세트 완성
    // 손맛 v6.7.4 (사용자 2026-12-21 「하스스톤처럼 효과음 · 타격감」 — 같은 CC0 녹음만 섞어 새로 만든 소리)
    whoosh: (b) => hit(SLIDE, 0.42, 0, 0.8, b),                                  // 덱에서 날아오는 카드: 낮은 휙
    land: (b) => { hit(PLACE, 0.6, 0, 0.92, b); hit("thud", 0.16, 0, 1.35, b); },   // 손패에 묵직하게 착지
    grab: (b) => hit("grab", 0.28, 0, 1.3, b),                                   // 손패 카드를 집음
    clunk: (b) => { hit(HEAVY, 0.55, 0, 0.8, b); hit("latch", 0.45, 0.02, 0.85, b); },   // 턴 종료 명판 누름: 묵직한 철컥
    // 턴 종료(사용자 2026-12-24 「턴이 끝났다는 느낌을 확실히」): 자물쇠가 잠기는 철컥 + 묵직한 쿵 → 건너가는 휙 → 상대 쪽에서 낮은 종
    endturn: (b) => { hit(HEAVY, 0.85, 0, 0.72, b); hit("latch", 0.7, 0.03, 0.8, b); hit("thud", 0.5, 0.05, 0.7, b); hit("metal", 0.22, 0.06, 0.7, b); hit(SLIDE, 0.5, 0.2, 0.7, b); hit("bell", 0.5, 0.64, 0.72, b); hit(WOOD, 0.35, 0.64, 0.8, b); },
    // 도시 완성 컷신: 문이 열리는 휙 → 울리는 종 · 현판 쿵 → 징글 · 동전 / 매치포인트: 낮은 북 두 번 → 종
    scene: (b) => { hit(SLIDE, 0.6, 0, 0.6, b); hit("bell", 0.6, 0.25, 1, b); hit("jingle-set", 0.8, 0.5, 1, b); hit(HEAVY, 0.9, 1.15, 0.75, b); hit("metal", 0.3, 1.16, 0.9, b); hit("bell", 0.45, 1.2, 1.35, b); hit(CHIPS, 0.4, 1.35, 1.1, b); hit("coins-in", 0.4, 1.5, 1, b); },
    match: (b) => { hit("thud", 0.9, 0, 0.6, b); hit(HEAVY, 0.7, 0, 0.6, b); hit("thud", 0.9, 0.3, 0.6, b); hit(HEAVY, 1, 0.62, 0.62, b); hit("metal", 0.4, 0.63, 0.7, b); hit("bell", 0.7, 0.66, 0.6, b); },
    // 받을 카드 고르기 · 풀기
    keep: (b) => { hit(PLACE, 0.8, 0, 0.95, b); hit(CLINK, 0.3, 0.02, 1.2, b); hit("glass", 0.32, 0.05, 1.12, b); },
    unkeep: (b) => { hit(SLIDE, 0.5, 0, 0.8, b); hit(PLACE, 0.35, 0.08, 0.8, b); },
    coinTick: (b) => hit(CLINK, 0.22, 0, 1.2 + Math.random() * 0.15, b),          // 동전 하나 도착: 짤랑
    impact: (b) => { hit("thud", 0.5, 0, 0.85, b); hit(HEAVY, 0.28, 0, 1.15, b); },   // 공격이 명판에 맞음
  };

  /* ---------- 합성 소리 (파일을 못 읽었을 때만) ---------- */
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
  const SYN = {
    pick: () => swish(0.08, 0.18, 0, 3200),
    release: () => swish(0.09, 0.22, 0, 1800),
    place: () => { swish(0.08, 0.2, 0, 1600); tone(392, 0.16, "sine", 0.22, 0.02); },
    nope: () => { tone(220, 0.09, "triangle", 0.18); tone(180, 0.12, "triangle", 0.16, 0.08); },
    coin: () => { tone(1318, 0.14, "triangle", 0.22); tone(1760, 0.22, "triangle", 0.2, 0.07); },
    set: () => [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.16, "triangle", 0.2, i * 0.08)),
    turn: () => { tone(880, 0.25, "sine", 0.18); tone(1320, 0.35, "sine", 0.12, 0.06); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.2, "triangle", 0.22, i * 0.12)),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, i === 2 ? 0.5 : 0.22, "triangle", 0.18, i * 0.15)),
    tick: () => tone(1046, 0.05, "square", 0.08),
  };
  const SYN_ALIAS = { slam: "release", drop: "place", draw: "pick", pak: "place", papak: "place", action: "place", attack: "place", incoming: "place",
    reserveBell: "turn", reserveMetal: "coin",
    steal: "release", build: "place", block: "coin", hit: "nope", bank: "coin", pay: "coin", payIn1: "coin", payIn2: "coin", payOut1: "coin", payOut2: "coin",
    plaque: "place", start: "turn", pop: "pick", warn: "lose", reshuffle: "pick", cash: "coin", bankOp: "coin",
    whoosh: "release", land: "place", grab: "pick", clunk: "place", coinTick: "coin", impact: "nope", endturn: "turn", scene: "set", match: "warn", keep: "place", unkeep: "release" };

  // 같은 소리가 한꺼번에 겹치지 않게(다시 그리기 · 이벤트가 같이 올 때)
  const last = {};
  function play(name, opt) {
    if (!on || !REC[name]) return;
    const c = ac();
    if (!c || c.state !== "running") { wake(); if (!c || c.state !== "running") return; }
    const now = c.currentTime;
    if (last[name] && now - last[name] < (name === "coinTick" ? 0.04 : 0.07)) return;
    last[name] = now;
    const bus = opt && opt.far ? far : null;
    try {
      if (loadState === "ok") REC[name](bus);
      else if (loadState === "fail") { const s = SYN[name] || SYN[SYN_ALIAS[name]] || (name.indexOf("act-") === 0 && SYN.place); if (s) s(); }
      // 읽는 중(첫 터치 직후 잠깐)에는 조용히 — 합성음이 섞여 들리지 않게
    } catch (e) {}
  }

  // 연출 이벤트 → 소리 (두 기기에서 같은 순간에). 내가 낸 카드의 「휙」은 손을 뗄 때 이미 났으므로 결과만.
  function onFx(ev) {
    const d = ev.detail || {}, e = d.event || {}, g = d.view || {};
    const me = g.me, mine = e.seat === me, op = { far: !mine };
    switch (e.type) {
      case "firstReveal": return play("start");
      case "draw": return mine ? play("draw") : play("draw", op);
      case "reshuffle": return play("reshuffle");
      case "bank": return mine ? play("bank") : (play("release", op), play("bankOp", op));
      case "prop": case "arrange": return undefined;      // 판에 닿을 때(탁 · 팍 · 파팍)는 화면이 냄
      case "guard": return play("act-guard", mine ? null : op);
      case "insured": return play("block");                                 // 보험이 막음 = 거래거부처럼 탁 + 쨍
      case "demolish": return play("act-demolish", e.from === me || mine ? null : op);
      case "auctionResult": return play(e.winner === me ? "payIn1" : "pop");
      case "action": case "build": return play(REC["act-" + e.act] ? "act-" + e.act : "action", mine ? null : op);   // 카드마다 제 소리
      case "attack": {   // 두 사람 중 하나는 늘 당사자라 또렷하게 — 나를 노리면 끝에 「쿵」
        const nm = REC["act-" + e.act] ? "act-" + e.act : "attack";
        play(nm);
        if (e.doubles && e.doubles.length) setTimeout(() => play("act-double"), 380);
        if (e.target === me) setTimeout(() => play("hit"), e.doubles && e.doubles.length ? 700 : 420);
        return undefined;
      }
      case "defenseResult": return play(e.answer === "no" ? "block" : "hit");
      case "cancelled": return play("block");
      case "pay": {
        const big = (e.total || e.amount || 0) >= 5;
        if (e.to === me) return play(big ? "payIn2" : "payIn1");
        if (e.from === me) return play(big ? "payOut2" : "payOut1");
        return play(big ? "payOut2" : "payOut1", { far: true });
      }
      case "steal": case "swap": case "buyout": return play("steal", e.seat === me ? null : (e.from === me ? null : { far: true }));
      case "win": return play(e.seat === me ? "win" : "lose");
      default: return undefined;   // 차례 바뀜은 턴 종료 명판이 냄(views/capital.js endBtn)
    }
  }
  window.addEventListener("capital:fx", onFx);

  /* ---------- 배경음악 (사용자 2026-12-20 「합성한 소리는 별로다」 「노래도 선택할 수 있음 좋을듯」 v6.3.5) ----------
     실제 녹음 파일(assets/audio/capital/ — 출처 · 라이선스는 그 폴더 README)을 골라 반복 재생.
     코드로 합성한 곡은 사용자가 싫어해서 뺌 — 다시 넣지 말 것. 곡을 늘리려면 TRACKS 에 한 줄 + 파일.
     효과음과 따로 켜고 끔 · 고른 곡은 이 기기에만 기억(기본 켜짐 · 첫 곡). PLAY 화면(대기 화면 포함)에 있는 동안 울림
     (view 가 bgm.want(true/false)) · 앱을 내리면 멈춤. 아이폰은 첫 터치 뒤에 시작.
     파일은 <audio> 로 흘려 들음(아래 v6.3.6 설명). */
  const BGM_KEY = "jj.capital.bgm", TRACK_KEY = "jj.capital.bgm.track", MODE_KEY = "jj.capital.bgm.mode", SET_KEY = "jj.capital.bgm.set";
  const TRACKS = [
    // 사용자 「판권없는 배경음악」(v6.4.2) · 「무료 bgm 더 많이 · 듣기 좋은 거 많이」(v6.7.5) — archive.org CC0 · 퍼블릭 도메인 연주, 출처는 README.
    // 종류별로 모아 둠(바흐 → 쇼팽 → 슈베르트 → 현악4중주 → 오케스트라). id 는 이 기기에 저장되므로 바꾸지 말 것.
    // 바흐 피아노
    { id: "aria", name: "골트베르크 변주곡 · 아리아", by: "바흐 · 피아노 Kimiko Ishizaka", src: "assets/audio/capital/goldberg-aria.mp3" },
    { id: "var1", name: "골트베르크 변주곡 · 1변주", by: "바흐 · 피아노 Kimiko Ishizaka", src: "assets/audio/capital/goldberg-var1.mp3" },
    { id: "var7", name: "골트베르크 변주곡 · 7변주 (지그)", by: "바흐 · 피아노 Kimiko Ishizaka", src: "assets/audio/capital/goldberg-var7.mp3" },
    { id: "var13", name: "골트베르크 변주곡 · 13변주", by: "바흐 · 피아노 Kimiko Ishizaka", src: "assets/audio/capital/goldberg-var13.mp3" },
    { id: "var14", name: "골트베르크 변주곡 · 14변주", by: "바흐 · 피아노 Kimiko Ishizaka", src: "assets/audio/capital/goldberg-var14.mp3" },
    { id: "var19", name: "골트베르크 변주곡 · 19변주", by: "바흐 · 피아노 Kimiko Ishizaka", src: "assets/audio/capital/goldberg-var19.mp3" },
    { id: "var30", name: "골트베르크 변주곡 · 30변주 쿼들리벳", by: "바흐 · 피아노 Kimiko Ishizaka", src: "assets/audio/capital/goldberg-var30.mp3" },
    // 쇼팽 피아노
    { id: "nocturne", name: "녹턴 Op.9 No.2", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-nocturne-op9-2.mp3" },
    { id: "nocturne91", name: "녹턴 Op.9 No.1", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-nocturne-op9-1.mp3" },
    { id: "nocturne151", name: "녹턴 Op.15 No.1", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-nocturne-op15-1.mp3" },
    { id: "nocturne55", name: "녹턴 Op.55 No.2", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-nocturne-op55-2.mp3" },
    { id: "waltz", name: "왈츠 Op.64 No.2", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-waltz-op64-2.mp3" },
    { id: "waltz641", name: "왈츠 Op.64 No.1 「강아지 왈츠」", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-waltz-op64-1.mp3" },
    { id: "waltz701", name: "왈츠 Op.70 No.1", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-waltz-op70-1.mp3" },
    { id: "waltz69", name: "왈츠 Op.69 No.1 「이별」", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-waltz-op69-1.mp3" },
    { id: "waltzb21", name: "왈츠 A♭장조 (유작)", by: "쇼팽 · 피아노 (Musopen)", src: "assets/audio/capital/chopin-waltz-b21.mp3" },
    // 슈베르트 피아노
    { id: "schubert1", name: "피아노 소나타 D.664 · 1악장", by: "슈베르트 · 피아노 (Musopen)", src: "assets/audio/capital/schubert-d664-allegro.mp3" },
    { id: "schubert", name: "피아노 소나타 D.664 · 안단테", by: "슈베르트 · 피아노 (Musopen)", src: "assets/audio/capital/schubert-d664-andante.mp3" },
    // 현악4중주
    { id: "lark1", name: "현악4중주 「종달새」 · 1악장", by: "하이든 · 현악4중주 (Musopen)", src: "assets/audio/capital/haydn-lark-allegro.mp3" },
    { id: "lark2", name: "현악4중주 「종달새」 · 2악장 아다지오", by: "하이든 · 현악4중주 (Musopen)", src: "assets/audio/capital/haydn-lark-adagio.mp3" },
    { id: "lark", name: "현악4중주 「종달새」 · 미뉴에트", by: "하이든 · 현악4중주 (Musopen)", src: "assets/audio/capital/haydn-lark-menuetto.mp3" },
    { id: "k465", name: "현악4중주 K.465 · 미뉴에트", by: "모차르트 · 현악4중주 (Musopen)", src: "assets/audio/capital/mozart-k465-menuetto.mp3" },
    { id: "dvorak", name: "현악4중주 「아메리카」 · 1악장", by: "드보르자크 · 현악4중주 (Musopen)", src: "assets/audio/capital/dvorak-american-allegro.mp3" },
    // 오케스트라
    { id: "figaro", name: "「피가로의 결혼」 서곡", by: "모차르트 · 오케스트라 (Musopen)", src: "assets/audio/capital/mozart-figaro-overture.mp3" },
    { id: "flute", name: "「마술피리」 서곡", by: "모차르트 · 오케스트라 (Musopen)", src: "assets/audio/capital/mozart-magic-flute-overture.mp3" },
    { id: "moz40", name: "교향곡 40번 · 1악장", by: "모차르트 · 오케스트라 (Musopen)", src: "assets/audio/capital/mozart-sym40-allegro.mp3" },
    { id: "italian", name: "교향곡 4번 「이탈리아」 · 1악장", by: "멘델스존 · 오케스트라 (Musopen)", src: "assets/audio/capital/mendelssohn-italian-allegro.mp3" },
    { id: "italian2", name: "교향곡 4번 「이탈리아」 · 2악장", by: "멘델스존 · 오케스트라 (Musopen)", src: "assets/audio/capital/mendelssohn-italian-andante.mp3" },
    { id: "brahms2", name: "교향곡 2번 · 3악장", by: "브람스 · 오케스트라 (Musopen)", src: "assets/audio/capital/brahms-sym2-allegretto.mp3" },
    { id: "brahms3", name: "교향곡 3번 · 3악장", by: "브람스 · 오케스트라 (Musopen)", src: "assets/audio/capital/brahms-sym3-allegretto.mp3" },
    { id: "tchaik", name: "교향곡 6번 · 2악장 (5/4 왈츠)", by: "차이콥스키 · 오케스트라 (Musopen)", src: "assets/audio/capital/tchaikovsky-sym6-waltz.mp3" },
    { id: "morning", name: "「페르 귄트」 · 아침", by: "그리그 · 오케스트라 (Musopen)", src: "assets/audio/capital/grieg-morning.mp3" },
    { id: "anitra", name: "「페르 귄트」 · 아니트라의 춤", by: "그리그 · 오케스트라 (Musopen)", src: "assets/audio/capital/grieg-anitra.mp3" },
  ];
  let bgmOn = (() => { try { return localStorage.getItem(BGM_KEY) !== "0"; } catch (e) { return true; } })();
  let bgmTrack = (() => { try { const v = localStorage.getItem(TRACK_KEY); return TRACKS.some((t) => t.id === v) ? v : TRACKS[0].id; } catch (e) { return TRACKS[0].id; } })();
  let bgmWant = false, bgmEl = null, bgmPlaying = false;
  /* 반복 방식 (사용자 2026-12-20 「전곡 반복, 선택곡 반복」, v6.4.2): "all" = 곡이 끝나면 목록의 다음 곡(마지막 뒤엔 첫 곡),
     "one" = 고른 곡만 계속. 이 기기에만 기억 · 기본은 전곡 반복. 바뀐 곡은 "jj:bgm" 이벤트로 알림(고르기 창 표시). */
  let bgmMode = (() => { try { return localStorage.getItem(MODE_KEY) === "one" ? "one" : "all"; } catch (e) { return "all"; } })();
  /* 고른 곡만 돌기 (사용자 「곡 여러개 선택하고 그 곡만 반복」): 목록 반복은 체크한 곡만 차례로. 기본 = 모든 곡 · 적어도 한 곡은 남김. */
  let bgmSet = (() => { try { const v = JSON.parse(localStorage.getItem(SET_KEY) || "null"); if (Array.isArray(v)) { const ok = v.filter((id) => TRACKS.some((t) => t.id === id)); if (ok.length) return ok; } } catch (e) {} return TRACKS.map((t) => t.id); })();
  const inSet = (id) => bgmSet.includes(id);
  const loopOne = () => bgmMode === "one" || (bgmSet.length < 2 && inSet(bgmTrack));
  function bgmNext() {
    if (bgmMode !== "all" || !bgmPlaying || !bgmEl) return;
    const i = TRACKS.findIndex((t) => t.id === bgmTrack);
    let t = null;
    for (let k = 1; k <= TRACKS.length; k++) { const c = TRACKS[(i + k) % TRACKS.length]; if (inSet(c.id)) { t = c; break; } }
    if (!t) t = TRACKS[i] || TRACKS[0];
    bgmTrack = t.id; keep(TRACK_KEY, t.id);
    bgmEl.loop = loopOne();
    bgmEl.src = t.src; bgmEl.dataset.id = t.id;
    bgmPlay();   // 이미 손가락으로 한 번 켠 같은 <audio> 라 아이폰도 이어서 재생
    try { window.dispatchEvent(new CustomEvent("jj:bgm", { detail: { track: t.id } })); } catch (e) {}
  }
  /* 아이폰(사용자 2026-12-20 「노래 안들려」, v6.3.6): WebAudio 로 흘리면 소리가 막히거나 아주 작아서
     그냥 <audio> 하나로 재생 — 파일 자체를 알맞은 크기(-18 LUFS)로 맞춰 둠, 아이폰은 audio.volume 을 무시.
     재생은 반드시 손가락을 뗀 순간(click · touchend)의 처리 안에서 바로 play() — setTimeout · pointerdown 은 아이폰이 막음. */
  function session(play) {
    try {
      const s = navigator.audioSession; if (!s) return;
      if (play && s.type === "auto") s.type = "playback";
      else if (!play && s.type === "playback") s.type = "auto";
    } catch (e) {}
  }
  /* 틀어도 되는 때: 게임 화면이 앞에 있고 로그인 화면이 덮지 않았을 때만 */
  const bgmMay = () => bgmOn && bgmWant && !document.hidden && !document.body.classList.contains("is-locked");
  /* 곡을 빨리 바꾸면 앞 곡의 play() 가 뒤늦게 실패하면서 「안 틀고 있음」으로 잘못 적혀, 앱을 꺼도 음악이 안 멈췄음(사용자 2026-12-31) → 마지막 play() 의 실패만 셈 */
  let bgmTry = 0;
  function bgmPlay() { const id = ++bgmTry, p = bgmEl.play(); if (p && p.catch) p.catch(() => { if (id === bgmTry) bgmPlaying = false; }); }
  function bgmStart() {
    if (bgmPlaying || !bgmMay()) return;
    session(true);
    const t = TRACKS.find((x) => x.id === bgmTrack) || TRACKS[0];
    if (!bgmEl) { bgmEl = new Audio(); bgmEl.preload = "auto"; bgmEl.setAttribute("playsinline", ""); bgmEl.volume = 0.7; bgmEl.addEventListener("ended", bgmNext); bgmEl.addEventListener("play", () => { if (!bgmMay()) bgmStop(); }); /* 잠금 화면의 재생 단추 등으로 뒤에서 다시 켜지지 않게 */ }
    bgmEl.loop = loopOne();
    if (bgmEl.dataset.id !== t.id) { bgmEl.src = t.src; bgmEl.dataset.id = t.id; }
    bgmPlaying = true;
    bgmPlay();   // 막히면 다음 터치에 다시
  }
  function bgmStop() {
    session(false);
    bgmPlaying = false; bgmTry++;
    if (bgmEl) bgmEl.pause();   // 표시(bgmPlaying)를 믿지 않고 늘 멈춤
  }
  const kick = () => { if (bgmWant && bgmOn && !bgmPlaying) bgmStart(); };
  ["click", "touchend", "keydown"].forEach((ev) => window.addEventListener(ev, kick, { capture: true, passive: true }));
  const bgmFit = () => { if (bgmMay()) bgmStart(); else bgmStop(); };
  document.addEventListener("visibilitychange", bgmFit); window.addEventListener("pagehide", bgmStop); window.addEventListener("pageshow", bgmFit);
  new MutationObserver(bgmFit).observe(document.body, { attributes: true, attributeFilter: ["class"] });   // 로그인 화면이 덮으면 멈추고, 다시 로그인하면 이어서
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const bgm = {
    on: () => bgmOn,
    tracks: () => TRACKS.map((t) => ({ id: t.id, name: t.name, by: t.by })),
    track: () => bgmTrack,
    playing: () => bgmPlaying && !!bgmEl && !bgmEl.paused,
    want(v) { bgmWant = !!v; if (bgmWant) bgmStart(); else bgmStop(); },
    toggle() { bgmOn = !bgmOn; keep(BGM_KEY, bgmOn ? "1" : "0"); if (bgmOn) bgmStart(); else bgmStop(); return bgmOn; },
    // 곡 고르기: 바로 그 곡으로(처음부터). 꺼져 있었으면 켬.
    pick(id) {
      if (!TRACKS.some((t) => t.id === id)) return;
      const same = id === bgmTrack && bgmOn;
      bgmTrack = id; bgmOn = true; keep(TRACK_KEY, id); keep(BGM_KEY, "1");
      if (same) { bgmStart(); return; }   // 막혀 있었으면 이 터치로 다시
      if (bgmPlaying && bgmEl) { bgmEl.pause(); bgmPlaying = false; }
      bgmStart();   // 누른 순간 바로(아이폰)
    },
    off() { if (bgmOn) bgm.toggle(); },
    mode: () => bgmMode,
    setMode(m) {
      bgmMode = m === "one" ? "one" : "all"; keep(MODE_KEY, bgmMode);
      if (bgmEl) bgmEl.loop = loopOne();
    },
    inSet,
    picked: () => bgmSet.length,
    // 목록에 넣기/빼기 — 마지막 한 곡은 뺄 수 없음(false). 순서는 TRACKS 순서 그대로.
    toggleSet(id) {
      if (!TRACKS.some((t) => t.id === id)) return false;
      if (inSet(id)) { if (bgmSet.length < 2) return false; bgmSet = bgmSet.filter((x) => x !== id); }
      else bgmSet = TRACKS.map((t) => t.id).filter((x) => x === id || inSet(x));
      keep(SET_KEY, JSON.stringify(bgmSet));
      if (bgmEl) bgmEl.loop = loopOne();
      return true;
    },
  };

  window.JJ = window.JJ || {};
  JJ.capitalSound = {
    play, bgm,
    on: () => on,
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} if (on) { wake(); play("coin"); } return on; },
  };
})();
