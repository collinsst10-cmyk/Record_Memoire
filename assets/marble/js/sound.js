/**
 * CREW MARBLE — 소리: 효과음 · 배경음악 3곡 · 아나운서 (2026-12-26 지시서 PART 6 · 41절)
 * 화면 코드는 CM.sound.play("이름", 크기, 높이) 만 부르면 됨. 이름은 SFX, 파일은 assets/marble/audio/(출처 README), 굽기는 scripts/marble/sound.py
 *   event(e, view)  일어난 일 하나마다 app.js 가 부름 → 같은 이름이라도 상황에 맞는 소리로 바꾸고(SWAP) 없던 소리를 더함(ADD) · 아나운서
 *   state(s) · mood(이름)  음악은 게임 상태를 보고 스스로 바뀜. mood("final") 로 붙잡고 mood(null) 로 놓음
 *   get · set("bgm" | "sfx" | "voice" | "num", 0~1)  이 기기에만 저장 · duck(true/false)  말하는 동안 음악 낮춤(팀 음성은 cm:talk 이벤트)
 * 아이폰: 손가락을 뗀 순간에만 소리가 열리고 <audio> 의 음량은 못 바꾸므로 음악도 WebAudio 로 틀어 교차 전환 · 음량을 맞춤
 */
(function (root) {
  "use strict";
  const CM = root.CM, DIR = "audio/", V = "?v=1", FADE = 2.5, KEEP = 20000; // 음악 교차 전환(초) · 긴장 음악을 적어도 이만큼 유지(ms)
  // 이름 → [파일(여럿이면 번갈아), 크기]. 크기는 자주 나는 소리일수록 작게
  const SFX = {
    press: ["press", .5], release: ["release", .35], tap: ["tap", .5], tick: ["tap", .5], open: ["open", .5], close: ["close", .4],
    dice: [["dice-1", "dice-2"], 1.1], shake: ["shake", .8], double: ["double", .8], hit: ["hit", .9], hop: [["hop-1", "hop-2", "hop-3"], 1.5], arrive: ["arrive", .5], turn: ["turn", .8],
    coin: [["coin-1", "coin-2"], 1.2], coinBig: ["coin-big", 1.2], pay: ["pay", 1], payBig: ["pay-big", 1], salary: ["salary", .9], tax: ["tax", 1.3], refund: ["refund", 1.1],
    buy: ["buy", .9], build: ["build", .9], landmark: ["landmark", 1.1], fall: ["fall", .9], mono: ["mono", 1],
    card: [["card-1", "card-2"], 1.3], flip: ["flip", 1.2], shuffle: ["shuffle", 1.2], good: ["good", .9], bad: ["bad", .9], gold: ["gold", 1.3], attack: ["attack", 1.2], guard: ["guard", 1.1],
    levelup: ["levelup", 1], alert: ["alert", .9], plane: ["plane", .8], fly: ["plane", .8], waves: ["waves", 1.2], olympics: ["olympics", 1.2], firework: ["firework", .7],
    win: ["win", 1.1], lose: ["lose", 1], bankrupt: ["bankrupt", 1.3],
  };
  // 곡: 처음부터 b 까지 가면 a 로 되돌아감(초 — sound.py 가 알려 준 값. 파일 뒤에 여유가 있어 mp3 여백만큼 밀려도 이음매가 안 들림)
  const BGM = { tour: { name: "WORLD TOUR", a: 6.86, b: 117.18, vol: .8 }, compete: { name: "COMPETITION", a: 8.7, b: 100, vol: .85 }, final: { name: "FINAL MOMENT", a: 21.44, b: 59.42, vol: .95 } };
  const NEXT = { tour: "compete", compete: "final" }; // 다음에 쓸 곡을 미리 받아 둠
  const VOICE = ["start", "levelup", "landmark", "gold", "alert", "final", "over", "win", "lose", "tie"], NUM = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => "num-" + n); // num-2~12 = 주사위 합(「일곱!」)

  /* ---------- 저장값 ---------- */
  const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const vol = Object.assign({ bgm: .5, sfx: .8, voice: 0, num: .9 }, read("cm.vol", {})); let on = read("cm.sound", 1) !== 0; // 아나운서는 처음엔 꺼 둠(고르는 기능)
  const curve = (v) => v * v; // 귀는 제곱으로 들음

  /* ---------- 소리 길 ---------- */
  let ctx = null, bus = {}, duckN = null; const raw = {}, buf = {}, wait = {};
  function boot() {
    if (!ctx) {
      const C = root.AudioContext || root.webkitAudioContext; if (!C) return; ctx = new C();
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .18; lim.connect(ctx.destination); // 소리가 겹쳐도 찢어지지 않게
      for (const k of ["bgm", "sfx", "voice", "num"]) { bus[k] = ctx.createGain(); bus[k].gain.value = curve(vol[k]); }
      duckN = ctx.createGain(); bus.bgm.connect(duckN).connect(lim); bus.sfx.connect(lim); bus.voice.connect(lim); bus.num.connect(lim);
      Object.keys(SFX).forEach((k) => [].concat(SFX[k][0]).forEach((f) => load("sfx/" + f))); if (vol.num) loadNum(); if (vol.voice) loadVoice();
    }
    if (ctx.state !== "running" && !document.hidden) { ctx.resume().catch(() => {}); try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) {} }
    session(); tune();
  }
  // 음악을 켜 두면 아이폰 무음 스위치와 상관없이 들림. 마이크를 쓰는 중(play-and-record)이면 손대지 않음
  function session() { try { const a = navigator.audioSession; if (!a) return; if (on && vol.bgm > 0) { if (a.type === "auto") a.type = "playback"; } else if (a.type === "playback") a.type = "auto"; } catch (e) {} }
  ["pointerdown", "touchend", "click", "keydown"].forEach((k) => root.addEventListener(k, () => { if (!ctx || ctx.state !== "running") boot(); }, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });

  const fetchRaw = (f) => raw[f] || (raw[f] = fetch(DIR + f + ".mp3" + V).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).catch((e) => { delete raw[f]; throw e; }));
  const decode = (b) => new Promise((ok, no) => { const p = ctx.decodeAudioData(b.slice(0), ok, no); if (p && p.catch) p.catch(no); });
  const load = (f) => buf[f] ? Promise.resolve(buf[f]) : wait[f] || (wait[f] = fetchRaw(f).then(decode).then((b) => { buf[f] = b; delete raw[f]; return b; }).finally(() => { delete wait[f]; }));
  const quiet = (p) => p.catch(() => {}), loadVoice = () => VOICE.forEach((k) => quiet(load("voice/" + k))), loadNum = () => NUM.forEach((k) => quiet(load("voice/" + k)));

  /* ---------- 효과음 ---------- */
  const last = {}, turnOf = {}; let swap = {};
  const ready = () => on && ctx && ctx.state === "running" && !document.hidden;
  function play(k, v = .5, rate = 1) {
    if (swap[k]) { const s = swap[k]; [k, v, rate] = [s[0], s[1] || v, s[2] || rate]; }
    const x = SFX[k]; if (!x || !ready() || !vol.sfx) return; const t = ctx.currentTime; if (last[k] && t - last[k] < .04) return; last[k] = t; // 같은 소리가 한꺼번에 겹치지 않게
    const f = [].concat(x[0]), n = turnOf[k] = ((turnOf[k] || 0) + 1) % f.length, b = buf["sfx/" + f[n]]; if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v * x[1]; s.connect(g).connect(bus.sfx); s.start();
  }

  /* ---------- 아나운서: 말이 겹치면 뒤에 온 것만 ---------- */
  let mouth = null;
  const count = (n) => say("num-" + n, 0, "num"); // 주사위 합 읽기: 아나운서와 따로 켜고 끔
  function say(k, delay = 0, way = "voice") {
    if (!ready() || !vol[way]) return; const b = buf["voice/" + k]; if (!b) return; if (mouth) { try { mouth.stop(); } catch (e) {} }
    const s = mouth = ctx.createBufferSource(); s.buffer = b; s.connect(bus[way]); s.start(ctx.currentTime + delay); hold("say", true); s.onended = () => { if (mouth === s) { mouth = null; hold("say", false); } };
  }

  /* ---------- 배경음악 ---------- */
  let want = "tour", forced = null, now = null, tight = 0, late = false, game = null, asked = 0;
  const target = () => (on && vol.bgm > 0 ? forced || want : null);
  function fade(m, to, sec) { const g = m.g.gain, t = ctx.currentTime, a = m.at + (m.to - m.at) * Math.min(1, Math.max(0, (t - m.t0) / m.sec)); g.cancelScheduledValues(t); g.setValueAtTime(a, t); g.linearRampToValueAtTime(to, t + sec); Object.assign(m, { at: a, to, t0: t, sec }); }
  function drop(m, sec = FADE) { fade(m, 0, sec); setTimeout(() => { try { m.s.stop(); } catch (e) {} m.s.disconnect(); m.g.disconnect(); if (!now || now.k !== m.k) delete buf["bgm/" + m.k]; }, sec * 1000 + 200); } // 다 쓴 곡은 메모리에서 내림(한 곡 약 30MB)
  function tune() {
    if (!ctx) return; const k = target(); if ((now && now.k) === k || (!now && !k)) return;
    if (!k) { drop(now, .8); now = null; return; } const id = ++asked;
    load("bgm/" + k).then((b) => {
      if (id !== asked || target() !== k || (now && now.k === k)) return; const s = ctx.createBufferSource(), g = ctx.createGain(), m = BGM[k];
      s.buffer = b; s.loop = true; s.loopStart = m.a; s.loopEnd = m.b; g.gain.value = 0; s.connect(g).connect(bus.bgm); s.start(); const old = now; now = { k, s, g, at: 0, to: 0, t0: ctx.currentTime, sec: 1 };
      fade(now, m.vol, old ? FADE : 1.2); if (old) drop(old); if (NEXT[k] && game) quiet(fetchRaw("bgm/" + NEXT[k]));
    }).catch(() => {});
  }
  // 말하는 동안 음악을 낮춤: 이유(팀 음성 · 아나운서 · 큰 소리)가 하나라도 남아 있으면 낮은 채로
  const holds = new Set();
  function hold(why, v) { if (v) holds.add(why); else holds.delete(why); if (!duckN) return; const g = duckN.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(holds.size ? (holds.has("talk") ? .22 : .4) : 1, t, holds.size ? .12 : .5); }
  let dip = 0; const dipFor = (ms) => { hold("big", true); clearTimeout(dip); dip = setTimeout(() => hold("big", false), ms); };
  root.addEventListener("cm:talk", (e) => hold("talk", !!(e.detail && e.detail.on)));

  // 한 곳만 더 얻으면 이기는 편이 있는지(컬러 · 관광지 · 라인). 팀전은 같은 편의 땅을 합쳐 셈
  function near(s) {
    const G = CM.engine, R = CM.victory.RULES, P = CM.places, T = G.TILES.filter((t) => ["city", "nature", "premium"].includes(t.type)), side = (i) => (s.own[i] ? s.players[s.own[i].o].team : null);
    return [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))].some((t) => T.some((x) => {
      if (side(x.i) === t) return false; const owner = (i) => (i === x.i ? t : side(i));
      const h = { sides: [t, null], tiles: G.TILES, owner, groups: (q) => (q == null ? 0 : Object.keys(P.GROUPS).filter((g) => { const a = G.groupTiles(g); return a.length && a[0].type === "city" && a.every((y) => owner(y.i) === q); }).length) };
      return ["color", "tour", "line"].some((k) => R[k] && R[k].check(s, h, R[k].cfg || {}) === t);
    }));
  }
  const clock = () => (CM.app && CM.app.net ? CM.app.net.now() : Date.now());
  function state(s) { // 처음에는 WORLD TOUR → 중반부터 COMPETITION → 승부 직전 · 파산 위기 · 마지막 1분에 FINAL MOMENT
    if (!s || s.phase === "end") forced = null; // 판이 끝나거나 나가면 붙잡아 둔 음악을 놓음(승리 임박 알림이 켜진 채 끝날 수 있음)
    if (!s) { game = null; late = false; tight = 0; want = "tour"; return tune(); }
    if (game !== s.id) { game = s.id; late = false; tight = 0; } if (s.phase === "end") { want = null; return tune(); }
    const left = s.limit ? s.limit - clock() : Infinity, all = (CM.economy.modes[s.opt && s.opt.mode] || 0) * 60000, sold = Object.keys(s.own).length;
    if (!late && ((all && left < all * .65) || sold >= 14 || s.players.some((p) => p.laps >= 3))) late = true;
    let hot = s.last || left < 60000 || (s.pend && s.pend.k === "debt"); try { hot = hot || near(s); } catch (e) {}
    if (hot) tight = Date.now(); want = tight && Date.now() - tight < KEEP ? "final" : late ? "compete" : "tour"; tune();
  }
  setInterval(() => { if (ctx && !document.hidden) session(); /* 팀 음성이 마이크를 끄면 소리 설정이 처음 값으로 돌아가므로 다시 맞춤 */ const s = CM.app && CM.app.S; if (s && s.phase !== "end" && ctx && !document.hidden && !CM.app.busy) state(s); }, 5000); // 남은 시간은 상태가 안 바뀌어도 흐름

  /* ---------- 일어난 일 → 소리 ---------- */
  const big = (e) => e.amt >= 300, gold = (e) => { try { return CM.chance.face(e.id).grade === "gold"; } catch (x) { return false; } };
  const SWAP = { // 이 일을 연출하는 동안 이름을 바꿔 냄: [이름, 크기, 높이]. 연출이 다 끝나면 app.js 가 event({}) 로 비움
    dice: () => ({ good: ["hit", .6], mono: ["double", .55, 1] }), salary: () => ({ coin: ["salary", .6] }), jump: () => ({ fly: ["card", .5, .8] }),
    pay: (e) => (big(e) ? { pay: ["payBig", .7], coin: ["coinBig", .6] } : {}), acquire: (e) => (big(e) ? { pay: ["payBig", .7] } : {}), gain: (e) => (big(e) ? { coin: ["coinBig", .65] } : {}),
    tax: () => ({ bad: ["tax", .6] }), refund: () => ({ win: ["refund", .7] }), rest: () => ({ good: ["waves", .5] }), olympics: () => ({ landmark: ["olympics", .6] }), reshuffle: () => ({ card: ["shuffle", .6] }),
    chance: (e) => (gold(e) ? { good: ["gold", .6] } : {}), block: () => ({ good: ["guard", .65] }), guard: () => ({ good: ["guard", .65] }), fall: () => ({ build: ["fall", .65] }), bankrupt: () => ({ lose: ["bankrupt", .6] }),
  };
  const ADD = { aim: () => play("attack", .6), land: () => play("arrive", .4), lastround: () => play("alert", .5) };
  const SAY = { begin: () => "start", lastround: () => "final", chance: (e) => (gold(e) ? "gold" : ""), build: (e) => (e.lv === 4 ? "landmark" : ""), buy: (e) => (e.lv === 4 ? "landmark" : ""), bankrupt: () => "over", level: () => "levelup" };
  function event(e) { swap = SWAP[e.k] ? SWAP[e.k](e) : {}; if (ADD[e.k]) ADD[e.k](e); if (/^(mono|olympics|bankrupt)$/.test(e.k) || e.lv === 4) dipFor(2600); const w = SAY[e.k] && SAY[e.k](e); if (w) say(w, e.k === "begin" ? .3 : e.k === "chance" ? 1.1 : .7); }
  function finish(won, tie) { swap = {}; dipFor(3600); say(tie ? "tie" : won ? "win" : "lose", 1.2); } // 승패 소리(win · lose)는 화면이 냄. 음악은 state 가 멈춤

  CM.sound = {
    play, say, count, event, state, finish, hold, duck: (v) => hold("talk", v), near, BGM,
    mood(k) { forced = k && BGM[k] ? k : null; tune(); },
    get(k) { return vol[k]; },
    set(k, v) { if (!(k in vol)) return; vol[k] = Math.min(1, Math.max(0, +v || 0)); keep("cm.vol", vol); if (k === "voice" && vol.voice && ctx) loadVoice(); if (k === "num" && vol.num && ctx) loadNum(); if (bus[k]) bus[k].gain.setTargetAtTime(curve(vol[k]), ctx.currentTime, .03); session(); tune(); },
    get on() { return on; }, toggle() { on = !on; keep("cm.sound", on ? 1 : 0); if (!on && mouth) { try { mouth.stop(); } catch (e) {} } session(); tune(); return on; },
    get now() { return { bgm: now && now.k, want: target(), level: now && now.g.gain.value, duck: duckN && duckN.gain.value, state: ctx && ctx.state, files: Object.keys(buf) }; }, // 확인용
  };
})(globalThis);
