/**
 * CREW MARBLE — 소리: 효과음 · 배경음악 3곡 · 아나운서 (2026-12-26 지시서 PART 6 · 41절)
 * 화면 코드는 CM.sound.play("이름", 크기, 높이) 만 부르면 됨. 이름은 SFX, 파일은 assets/marble/audio/(출처 README), 굽기는 scripts/marble/sound.py
 *   같은 소리가 되풀이되면 높이 · 크기를 조금씩 다르게(VARY), 큰 장면은 울림(ROOM)을 더하고, 판 위의 일은 그 자리 쪽(왼쪽 · 오른쪽)에서 들림(at)
 *   event(e, view)  일어난 일 하나마다 app.js 가 부름 → 같은 이름이라도 상황에 맞는 소리로 바꾸고(SWAP) 없던 소리를 더함(ADD) · 아나운서
 *   state(s) · mood(이름)  음악은 게임 상태를 보고 스스로 바뀜. mood("final") 로 붙잡고 mood(null) 로 놓음
 *   get · set("bgm" | "sfx" | "voice" | "num", 0~1)  이 기기에만 저장 · duck(true/false)  말하는 동안 음악 낮춤(팀 음성은 cm:talk 이벤트)
 * 아이폰: 손가락을 뗀 순간에만 소리가 열리고 <audio> 의 음량은 못 바꾸므로 음악도 WebAudio 로 틀어 교차 전환 · 음량을 맞춤
 */
(function (root) {
  "use strict";
  const CM = root.CM, DIR = "audio/", V = "?v=4", FADE = 2.5, KEEP = 20000; // 음악 교차 전환(초) · 긴장 음악을 적어도 이만큼 유지(ms)
  // 이름 → [파일(여럿이면 번갈아), 크기]. 파일은 모두 같은 크기로 들리게 구워져 있어(sound.py 의 even) 크고 작음은 여기서만 정함
  //   dice · build · landmark · drop · pop 은 예전 소리 그대로(사용자 「주사위 던지는거랑 건물지을때 소리는 이전이 나은데」 2026-12-28) — 다시 굽지 말고, 높이 흔들기(VARY) · 울림(ROOM) · 좌우(PLAIN)도 걸지 않음
  //   단추 < 말 · 차례 < 카드 · 동전 · 알림 < 구매 · 건설 · 월급 < 부딪힘 · 공격 < 독점 · 랜드마크 · 잭팟 < 승리
  const SFX = {
    press: ["press", .32], release: ["release", .26], tap: ["tap", .55], tick: ["tap", .6], open: ["open", .5], close: ["close", .5], count: ["count", 1],
    dice: [["dice-1", "dice-2"], 1.1], shake: ["shake", .8], double: ["double", 1.1], hit: ["hit", 1.2], hop: [["hop-1", "hop-2", "hop-3"], 1.1], arrive: ["arrive", 1], turn: ["turn", 1.3], myturn: ["myturn", 1.2],
    coin: [["coin-1", "coin-2"], 1.25], coinBig: ["coin-big", 1.4], pay: ["pay", 1.15], payBig: ["pay-big", 1.15], salary: ["salary", 1.4], tax: ["tax", 1.3], refund: ["refund", 1.3],
    buy: ["buy", 1.15], build: ["build", .9], landmark: ["landmark", .92], drop: ["drop", .67], pop: ["pop", .59], fall: ["fall", 1.4], mono: ["mono", 1.7], thud: ["thud", 1.4], slam: ["slam", 1.7], stamp: ["stamp", 1.2], home: ["home", 1.4],
    card: [["card-1", "card-2"], 1], flip: ["flip", .8], shuffle: ["shuffle", .85], good: ["good", 1.2], bad: ["bad", 1.4], gold: ["gold", 1.5], attack: ["attack", 1.5], guard: ["guard", 1.4], cure: ["cure", 1.3], flag: ["flag", 1.2],
    omen: ["omen", 1.4], zap: ["zap", 1.5], wind: ["wind", 1.6], germ: ["germ", 1.5], beam: ["beam", 1.3], quake: ["quake", 1.4], ufo: ["ufo", 1.1], ufoOff: ["ufo-off", 1.1],
    lift: [["lift-1", "lift-2", "lift-3"], 1], clang: [["clang-1", "clang-2"], 1.3], plate: ["plate", 1.5], // 헬스 404: 들 때 · 바닥에 닿을 때 · 원판이 꽂힐 때
    nope: ["nope", 1], knock: ["knock", 1.1], rise: ["rise", 1], free: ["free", 1.2], unlock: ["unlock", 1.3], boarding: ["boarding", 1.2], whistle: ["whistle", 1],
    tile: [["tile-1", "tile-2"], 1.5], crumble: ["crumble", 1.8], bash: ["bash", 1.9], bat: ["bat", 1.8], swing: ["swing", 1.1], slash: ["slash", 1.5], // 미니게임
    levelup: ["levelup", 1.5], crown: ["crown", 1.4], catch: ["catch", 1.5], miss: ["miss", 1.2], half: ["half", 1.7], hot: ["hot", 1.4], alert: ["alert", 2],
    plane: ["plane", 1.4], bus: ["bus", 1.2], pluck: ["pluck", 1.9], fly: ["whoosh", 1.2], waves: ["waves", 1.3], olympics: ["olympics", 1.8], firework: ["firework", 1.3],
    heart: ["heart", 2.6], step: ["step", 1.2], step2: ["step2", 1.4], jackpot: ["jackpot", 1.8], sweep: ["sweep", 1.4],
    chase: ["chase", 1.7], chaseEnd: ["chase-end", 1.2], allin: ["allin", 1.6], bounty: ["bounty", 1.4], catchTop: ["catch-top", 1.7], tally: ["tally", 1.2], badge: ["badge", 1.2], join: ["join", 1.1], leave: ["leave", .9], ready: ["ready", 1], signal: ["signal", 1.1],
    win: ["win", 2.1], lose: ["lose", 1.6], bankrupt: ["bankrupt", 1.9],
  };
  // 공포맵에서만 받는 소리(심야 승강기의 CC0 녹음을 다듬음)
  const DARK = ["ghost", "whisper", "door", "handle", "doll", "lamp", "breath", "knock", "far", "slam", "note", "blow", "behind", "crack", "feet"]; DARK.forEach((k) => { SFX["hz-" + k] = ["hz-" + k, 1]; });
  const VARY = { swing: .05, lift: .03, clang: .05, press: .03, release: .03, tap: .03, tick: .03, hop: .035, arrive: .04, coin: .06, coinBig: .03, pay: .04, card: .05, flip: .04, thud: .04, firework: .1, stamp: .04, count: 0 }; // 높이를 ±이만큼 — 기계처럼 똑같이 되풀이되지 않게
  const ROOM = { pluck: .34, crumble: .22, bash: .16, bat: .24, slash: .3, tile: .08, clang: .14, plate: .2, slam: .3, thud: .16, half: .26, chase: .24, allin: .18, mono: .2, olympics: .2, jackpot: .18, crown: .18, gold: .2, fall: .24, firework: .3, levelup: .16, attack: .2, omen: .28, quake: .2, bankrupt: .24, win: .2, lose: .22, catchTop: .16, hot: .18, guard: .18, stamp: .1 }; // 울림으로 보내는 몫(나머지는 울림 없음)
  const PLAIN = { dice: 1, build: 1, landmark: 1, drop: 1, pop: 1 }; // 예전 소리 그대로 가운데에서
  // 곡: 처음부터 b 까지 가면 a 로 되돌아감(초 — sound.py 가 알려 준 값. 파일 뒤에 여유가 있어 mp3 여백만큼 밀려도 이음매가 안 들림)
  const BGM = { tour: { name: "WORLD TOUR", a: 6.86, b: 117.18, vol: .8 }, compete: { name: "COMPETITION", a: 8.7, b: 100, vol: .85 }, final: { name: "FINAL MOMENT", a: 21.44, b: 59.42, vol: .95 },
    "hz-tour": { name: "자정의 오르골", a: 4, b: 80.97, vol: .85 }, "hz-compete": { name: "아무도 없는 복도", a: 4, b: 100.97, vol: .9 }, "hz-final": { name: "누가 오고 있다", a: 4, b: 62.97, vol: 1 } }; // 공포맵(scripts/marble/horrorsound.sh)
  const NEXT = { tour: "compete", compete: "final", "hz-tour": "hz-compete", "hz-compete": "hz-final" }, dark = () => !!CM.maps && CM.maps.now === "horror"; // 다음에 쓸 곡을 미리 받아 둠
  const VOICE = ["start", "levelup", "landmark", "gold", "alert", "final", "over", "win", "lose", "tie"], NUM = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => "num-" + n); // num-2~12 = 주사위 합(「일곱!」)

  // 진행자(사용자 「더블이면 더블! 이런 소리도 넣고 싶긴한데」 2026-12-28): 큰 순간을 한마디로 외침. 이름 → [큰 말이면 1, 몇 ms 뒤에, 되풀이해도 되면 1]. 녹음 파일(voice/cry-이름.mp3)이 생긴 이름을 CRIES 에 적으면 그때부터 받아서 틀고 설정에 줄이 생김(비어 있으면 아무 일 없음)
  //   큰 말은 하던 말을 끊고 바로, 작은 말은 앞말이 끝나고 REST 뒤에만. 같은 말은 SAME 안에 다시 하지 않음(더블은 나올 때마다). 「더블!」은 주사위 합을 읽은 바로 뒤 — count 가 부름. 대사 목록과 한 판에 나오는 횟수는 docs/marble/SOUND.md
  const CRIES = ["double", "landmark", "mono", "chase", "half", "jackpot", "bankrupt", "win", "last", "golden"], CRY = { double: [1, 0, 1], landmark: [1, 700], mono: [1, 500], chase: [1, 500], half: [1, 300], allin: [1, 200], jackpot: [1, 300], bankrupt: [1, 600], win: [1, 1200], catch: [0, 250], top: [0, 200], last: [1, 300], golden: [1, 0], begin: [1, 300] }, REST = 3000, SAME = 12000;

  /* ---------- 저장값 ---------- */
  const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const vol = Object.assign({ bgm: .5, sfx: .8, voice: 0, num: .9, cry: .9 }, read("cm.vol", {})); let on = read("cm.sound", 1) !== 0; // 아나운서는 처음엔 꺼 둠(고르는 기능)
  const curve = (v) => v * v; // 귀는 제곱으로 들음

  /* ---------- 소리 길 ---------- */
  let ctx = null, end = null, away = false, bus = {}, duckN = null, sfxN = null; /* sfxN: 진행자가 말하는 동안 효과음도 살짝 낮춤 */ const raw = {}, buf = {}, wait = {};
  function boot() {
    if (!ctx) {
      const C = root.AudioContext || root.webkitAudioContext; if (!C) return; ctx = new C();
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .18; end = ctx.createGain(); lim.connect(end).connect(ctx.destination); away = false; beat(); // 소리가 겹쳐도 찢어지지 않게
      for (const k of ["bgm", "sfx", "voice", "num", "cry"]) { bus[k] = ctx.createGain(); bus[k].gain.value = curve(vol[k]); }
      duckN = ctx.createGain(); sfxN = ctx.createGain(); bus.bgm.connect(duckN).connect(lim); bus.sfx.connect(sfxN).connect(lim); bus.voice.connect(lim); bus.num.connect(lim); bus.cry.connect(lim);
      try { // 울림: 1.1초짜리 방 소리를 만들어 씀(파일 없음)
        const n = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += ((Math.random() * 2 - 1) - y) * (.55 - .4 * u); d[i] = y * Math.exp(-5.5 * u) * Math.min(1, i / (ctx.sampleRate * .008)); } }
        const v = ctx.createConvolver(), hp = ctx.createBiquadFilter(); v.buffer = ir; hp.type = "highpass"; hp.frequency.value = 180; bus.room = ctx.createGain(); bus.room.connect(v).connect(hp).connect(bus.sfx);
      } catch (e) { bus.room = null; }
      Object.keys(SFX).forEach((k) => { if (!/^hz-/.test(k)) [].concat(SFX[k][0]).forEach((f) => load("sfx/" + f)); }); if (dark()) loadDark(); if (vol.num) loadNum(); if (vol.voice) loadVoice(); if (vol.cry) loadCry();
    }
    if (away) back();
    if (ctx.state !== "running" && !away) { ctx.resume().catch(() => {}); try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) {} }
    session(); tune();
  }
  // 음악을 켜 두면 아이폰 무음 스위치와 상관없이 들림. 마이크를 쓰는 중(play-and-record)이면 손대지 않음
  function session() { try { const a = navigator.audioSession; if (!a) return; if (!away && on && vol.bgm > 0) { if (a.type === "auto") a.type = "playback"; } else if (a.type === "playback") a.type = "auto"; } catch (e) {} }
  ["pointerdown", "touchend", "click", "keydown"].forEach((k) => root.addEventListener(k, () => { if (!ctx || ctx.state !== "running") boot(); }, { capture: true, passive: true }));
  // 앱을 나가면 바로 조용히(사용자 「앱을 껐는데도 배경음악이 나옴」 2026-12-31, 「가끔 앱 꺼도 남는 이유가 뭐야」 2027-01-02). 나갔는지는 ../js/on-screen.js 가 알려 줌(아이폰은 알림을 빠뜨릴 때가 있음)
  // suspend 하나로는 멈추지 않을 때가 있어, 스피커로 가는 줄을 끊고 · playback 을 내려놓고 · suspend 까지 함께 함
  function gone() { if (!ctx || away) return; away = true; try { end.disconnect(); } catch (e) {} session(); ctx.suspend().catch(() => {}); }
  function back() { if (!ctx || !away || !root.onScreen.on) return; away = false; end.connect(ctx.destination); session(); ctx.resume().catch(() => {}); beat(); }
  root.onScreen.watch((v) => (v ? back() : gone()));
  // 마지막 안전줄: 코드가 통째로 얼면(앱이 꺼지는 중) 끄는 일도 못 하므로, 소리 길에 「4초 뒤 저절로 꺼짐」을 걸어 두고 살아 있는 동안만 1초마다 미룸
  function beat() { if (!ctx || away) return; const g = end.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.setValueAtTime(1, t + 4); g.linearRampToValueAtTime(0, t + 4.5); }
  setInterval(beat, 1000);

  const fetchRaw = (f) => raw[f] || (raw[f] = fetch(DIR + f + ".mp3" + V).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).catch((e) => { delete raw[f]; throw e; }));
  const decode = (b) => new Promise((ok, no) => { const p = ctx.decodeAudioData(b.slice(0), ok, no); if (p && p.catch) p.catch(no); });
  const load = (f) => buf[f] ? Promise.resolve(buf[f]) : wait[f] || (wait[f] = fetchRaw(f).then(decode).then((b) => { buf[f] = b; delete raw[f]; return b; }).finally(() => { delete wait[f]; }));
  const quiet = (p) => p.catch(() => {}), loadDark = () => DARK.forEach((k) => quiet(load("sfx/hz-" + k))), loadVoice = () => VOICE.forEach((k) => quiet(load("voice/" + k))), loadNum = () => NUM.forEach((k) => quiet(load("voice/" + k))), loadCry = () => CRIES.forEach((k) => quiet(load("voice/cry-" + k)));

  /* ---------- 효과음 ---------- */
  const last = {}, turnOf = {}; let swap = {};
  const ready = () => on && ctx && ctx.state === "running" && !away;
  let side = 0; const at = (x) => { side = Math.max(-1, Math.min(1, x || 0)) * .6; }; // at(-1 왼쪽 끝 ~ 1 오른쪽 끝): 지금 일이 벌어지는 자리. 0 이면 가운데
  function play(k, v = .5, rate = 1, pan = null) {
    if (swap[k]) { const s = swap[k]; [k, v, rate] = [s[0], s[1] || v, s[2] || rate]; }
    const x = SFX[k]; if (!x || !ready() || !vol.sfx) return; const t = ctx.currentTime; if (last[k] && t - last[k] < .04) return; last[k] = t; // 같은 소리가 한꺼번에 겹치지 않게
    const f = [].concat(x[0]), n = turnOf[k] = ((turnOf[k] || 0) + 1) % f.length, b = buf["sfx/" + f[n]]; if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; const w = VARY[k] || 0, r = () => Math.random() * 2 - 1; s.playbackRate.value = rate * (1 + r() * w); g.gain.value = v * x[1] * (w ? 1 + r() * .08 : 1); s.connect(g); let out = g;
    const p = PLAIN[k] ? 0 : pan == null ? side : Math.max(-1, Math.min(1, pan)) * .6; if (p && ctx.createStereoPanner) { const q = ctx.createStereoPanner(); q.pan.value = p; g.connect(q); out = q; } out.connect(bus.sfx);
    if (ROOM[k] && bus.room) { const m = ctx.createGain(); m.gain.value = ROOM[k]; out.connect(m).connect(bus.room); } s.start();
  }

  /* ---------- 아나운서: 말이 겹치면 뒤에 온 것만 ---------- */
  let mouth = null;
  // 주사위 합 읽기: 진행자와 따로 켜고 끔. 더블이면 「여덟!」이 끝나자마자 「더블!」(말이 떠나기 전, tempo.js 의 diceBig 안팎)
  let dbl = false; // 더블이면 숫자는 읽지 않고 「더블!」만(사용자 「더블은 숫자 말하지말고 그냥 떠블!」 2026-12-29). 외침을 꺼 두었거나 아직 못 받았으면 숫자를 읽음
  function count(n) { const d = dbl; dbl = false; if (d && cry("double")) return; say("num-" + n, 0, "num"); }
  function say(k, delay = 0, way = "voice") {
    if (!ready() || !vol[way]) return; const b = buf["voice/" + k]; if (!b) return; if (mouth) { try { mouth.stop(); } catch (e) {} }
    const s = mouth = ctx.createBufferSource(); s.buffer = b; s.connect(bus[way]); s.start(ctx.currentTime + delay); hold("say", true); if (way === "cry") sfxN.gain.setTargetAtTime(.45, ctx.currentTime + delay, .05);
    s.onended = () => { if (mouth === s) { mouth = null; hold("say", false); } if (way === "cry") sfxN.gain.setTargetAtTime(1, ctx.currentTime, .18); }; return b.duration + delay;
  }
  // 진행자 한마디. 말하면 true(그러면 같은 때의 영어 아나운서는 쉼)
  let quietAt = 0, cryT = 0; const saidAt = {};
  function cry(k) {
    const c = CRY[k], t = Date.now(); if (!c || !CRIES.includes(k) || !vol.cry || !ready() || !buf["voice/cry-" + k]) return false; if ((!c[2] && t - (saidAt[k] || 0) < SAME) || (!c[0] && t < quietAt + REST)) return false;
    saidAt[k] = t; quietAt = t + c[1] + buf["voice/cry-" + k].duration * 1000; clearTimeout(cryT); const go = () => say("cry-" + k, 0, "cry"); if (c[1]) cryT = setTimeout(go, c[1]); else go(); return true;
  }

  /* ---------- 배경음악 ---------- */
  let want = "tour", forced = null, now = null, tight = 0, late = false, game = null, asked = 0;
  const target = () => { const k = on && vol.bgm > 0 ? forced || want : null; return k && dark() && BGM["hz-" + k] ? "hz-" + k : k; };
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
  function hold(why, v) { if (v) holds.add(why); else holds.delete(why); if (!duckN) return; const g = duckN.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(holds.size ? (holds.has("hush") ? .03 : holds.has("talk") ? .22 : .4) : 1, t, holds.size ? .12 : .5); }
  let dip = 0; const dipFor = (ms) => { hold("big", true); clearTimeout(dip); dip = setTimeout(() => hold("big", false), ms); };
  root.addEventListener("cm:talk", (e) => hold("talk", !!(e.detail && e.detail.on)));

  // 한 곳만 더 얻으면 이기는 편이 있는지(컬러 · 관광지 · 라인). 팀전은 같은 편의 땅을 합쳐 셈
  function near(s) {
    const G = CM.engine, R = CM.victory.RULES, P = CM.places, T = G.TILES.filter((t) => ["city", "nature", "premium"].includes(t.type)), side = (i) => (s.own[i] ? s.players[s.own[i].o].team : null);
    return [...new Set(s.players.filter((p) => p.alive).map((p) => p.team))].some((t) => s.players.reduce((a, p) => a + (p.team === t ? p.marbles || 0 : 0), 0) >= CM.victory.goal(s) - 1 || T.some((x) => {
      if (side(x.i) === t) return false; const owner = (i) => (i === x.i ? t : side(i));
      const h = { sides: [t, null], tiles: G.TILES, owner, groups: (q) => (q == null ? 0 : Object.keys(P.GROUPS).filter((g) => { const a = G.groupTiles(g); return a.length && a[0].type === "city" && a.every((y) => owner(y.i) === q); }).length) };
      return ["color", "tour", "line"].some((k) => R[k] && R[k].check(s, h, R[k].cfg || {}) === t);
    }));
  }
  const clock = () => (CM.app && CM.app.net ? CM.app.net.now() : Date.now());
  function state(s) { // 처음에는 WORLD TOUR → 중반부터 COMPETITION → 승부 직전 · 파산 위기 · 마지막 1분에 FINAL MOMENT
    if (!s || s.phase === "end") forced = null; // 판이 끝나거나 나가면 붙잡아 둔 음악을 놓음(승리 임박 알림이 켜진 채 끝날 수 있음)
    if (!s) { game = null; late = false; tight = 0; want = "tour"; return tune(); }
    if (game !== s.id) { game = s.id; late = false; tight = 0; if (ctx && dark()) loadDark(); } if (s.phase === "end") { want = null; return tune(); }
    const left = s.limit ? s.limit - clock() : Infinity, all = (CM.economy.modes[s.opt && s.opt.mode] || 0) * 60000, sold = Object.keys(s.own).length;
    if (!late && ((all && left < all * .65) || sold >= 14 || s.players.some((p) => p.laps >= 3))) late = true;
    let hot = s.last || left < 60000 || (s.pend && s.pend.k === "debt"); try { hot = hot || near(s); } catch (e) {}
    if (hot) tight = Date.now(); want = tight && Date.now() - tight < KEEP ? "final" : late ? "compete" : "tour"; tune();
  }
  setInterval(() => { if (ctx && !away) session(); /* 팀 음성이 마이크를 끄면 소리 설정이 처음 값으로 돌아가므로 다시 맞춤 */ const s = CM.app && CM.app.S; if (s && s.phase !== "end" && ctx && !document.hidden && !CM.app.busy) state(s); }, 5000); // 남은 시간은 상태가 안 바뀌어도 흐름

  /* ---------- 일어난 일 → 소리 ---------- */
  const big = (e) => e.amt >= 300, gold = (e) => { try { return CM.chance.face(e.id).grade === "gold"; } catch (x) { return false; } };
  const mine = (e) => { const a = CM.app, n = a && a.net; return !!n && (n.mine == null ? !!a.S && (a.S.players[e.p] || {}).kind !== "com" : n.mine === e.p); }, OFF = ["", 0]; // OFF: 이 일을 하는 동안 그 소리는 내지 않음(더 맞는 소리가 대신 남)
  const FOE = { blackout: "zap", "yellow-dust": "wind", epidemic: "germ" }; // 공격 카드마다 다른 소리
  const SWAP = { // 이 일을 연출하는 동안 이름을 바꿔 냄: [이름, 크기(0 = 부른 크기 그대로), 높이]. 연출이 다 끝나면 app.js 가 event({}) 로 비움
    turn: (e) => (mine(e) ? { turn: ["myturn", .5] } : {}), dice: () => ({ good: ["hit", .6], mono: ["double", .55, 1] }), level: () => ({ good: ["levelup", .6] }), unlock: () => ({ good: ["unlock", .5] }),
    begin: () => ({ mono: ["hot", .55, 1] }), hot: () => ({ mono: ["hot", .55, 1] }), catch: (e) => ({ hit: e.top ? ["catchTop", .65] : ["catch", .65], gold: OFF, bad: ["miss", .45] }),
    salary: () => ({ coinBig: ["salary", .65] }), fly: () => (CM.maps && CM.maps.info(CM.maps.now).busFare ? {} : { fly: ["plane", .55] }), home: () => ({ landmark: ["home", .65] }),
    pay: (e) => (e.top ? { pay: ["bounty", .7], coin: ["coinBig", .6] } : big(e) ? { pay: ["payBig", .7], coin: ["coinBig", .6] } : {}), acquire: (e) => (big(e) ? { pay: ["payBig", .7] } : {}), gain: (e) => (e.amt >= 3000 ? { coin: ["jackpot", .7] } : big(e) ? { coin: ["coinBig", .65] } : {}), sell: () => ({ card: ["coin", .5] }),
    tax: (e) => ({ bad: e.amt ? ["tax", .6] : ["good", .4] }), refund: () => ({ win: ["refund", .7] }), rest: () => ({ bad: ["waves", .55] }), olympics: () => ({ landmark: ["olympics", .6] }), reshuffle: () => ({ card: ["shuffle", .6] }),
    chance: (e) => (gold(e) ? { good: ["gold", .6], bad: ["omen", .75] } : { bad: ["omen", .6] }), block: () => ({ good: ["guard", .65], hit: OFF }), cover: () => ({ good: ["guard", .6] }), cure: () => ({ good: ["cure", .55] }),
    party: () => ({ coin: ["coinBig", .65] }), cast: () => ({ gold: ["win", .4] }), slump: (e) => (e.off < 0 ? { bad: ["rise", .7] } : FOE[e.id] ? { bad: [FOE[e.id], .6] } : {}), fall: (e) => ({ build: e.id === "alien-invasion" ? ["beam", .5] : ["fall", .65] }), forcesell: () => ({ bad: ["flag", .7] }), seize: () => ({ flip: ["flag", .7], hit: ["thud", .5] }), rob: () => ({ hit: ["thud", .6], coin: ["coinBig", .65] }), swap: () => ({ buy: ["stamp", .6] }),
    casino: () => ({ good: ["step", .55], gold: ["step2", .6], win: ["jackpot", .75], bad: ["sweep", .6], hit: ["heart", 0, 1] }), bankrupt: () => ({ lose: ["bankrupt", .6] }),
  };
  const nope = () => play("nope", .45), knock = () => play("knock", .45); // 화면에만 뜨고 소리가 없던 일들
  let ufoAt = 0; const later = (ms, f) => setTimeout(f, ms);
  const ADD = {
    aim: () => play("attack", .6), mark: () => play("attack", .6), land: () => play("arrive", .4), lastround: () => play("alert", .5), toomany: () => play("whistle", .55), checkout: () => play("free", .5), cut: () => play("free", .35),
    fall: (e) => later(260, () => { if (e.id !== "alien-invasion") play("quake", .5); else if (Date.now() - ufoAt > 4000) play("ufo", .5); ufoAt = Date.now(); }), // 칸으로 다가간 뒤: 땅이 흔들림 · 비행접시가 나타남(여러 칸이면 처음 한 번) ticket: () => play("boarding", .5), friend: () => play("good", .4), visit: () => play("rise", .3), kept: () => play("card", .4),
    short: nope, poor: nope, nofare: nope, nocity: nope, nocard: nope, fizzle: nope, nobet: nope, stay: nope, auto: nope, nohelp: nope, aidask: knock, coverask: knock,
  };
  const SAY = { rise: (e) => (e.lv === 4 ? "landmark" : ""), begin: () => "start", lastround: () => "final", chance: (e) => (gold(e) ? "gold" : ""), build: (e) => (e.lv === 4 ? "landmark" : ""), buy: (e) => (e.lv === 4 ? "landmark" : ""), bankrupt: () => "over", level: () => "levelup" };
  const SHOUT = { rise: (e) => (e.lv === 4 ? "landmark" : ""), begin: () => "begin", lastround: () => "last", mono: () => "mono", chase: (e) => (e.on ? "chase" : ""), catch: (e) => (e.ok ? "catch" : ""), build: (e) => (e.lv === 4 ? "landmark" : ""), buy: (e) => (e.lv === 4 ? "landmark" : ""), bankrupt: () => "bankrupt", gain: (e) => (e.amt >= 3000 ? "jackpot" : ""), casino: (e) => (e.all && e.step === 1 ? "allin" : "") };
  function event(e) { if (e.k === "dice") dbl = !!e.dbl; const c = SHOUT[e.k] && SHOUT[e.k](e), told = !!c && cry(c); swap = SWAP[e.k] ? SWAP[e.k](e) : {}; if (ADD[e.k]) ADD[e.k](e); if (/^(mono|olympics|bankrupt)$/.test(e.k) || e.lv === 4 || (e.k === "chase" && e.on) || (e.k === "casino" && e.all)) dipFor(2600); const w = !told && SAY[e.k] && SAY[e.k](e); if (w) say(w, e.k === "begin" ? .3 : e.k === "chance" ? 1.1 : .7); }
  function finish(won, tie) { swap = {}; dipFor(3600); if (!tie && won && cry("win")) return; say(tie ? "tie" : won ? "win" : "lose", 1.2); } // 승패 소리(win · lose)는 화면이 냄. 음악은 state 가 멈춤

  // 내 차례가 10초 남으면 1초마다 똑, 마지막 3초는 높게(온라인만 시간이 있음)
  let sec = 0;
  setInterval(() => {
    const a = CM.app, s = a && a.S, n = a && a.net; if (!ready() || !s || !s.due || !n || s.phase === "end" || a.busy || n.mine == null || CM.engine.actor(s) !== n.mine) { sec = 0; return; }
    const left = Math.ceil((s.due - n.now()) / 1000); if (left === sec) return; sec = left; if (left > 0 && left <= 10) play("count", left <= 3 ? .8 : .5, left <= 3 ? 1.25 : 1);
  }, 200);

  CM.sound = { hush: (v) => hold("hush", v),
    play, at, say, cry, get cries() { return CRIES.length; }, count, event, state, finish, hold, duck: (v) => hold("talk", v), near, BGM,
    mood(k) { forced = k && BGM[k] ? k : null; tune(); },
    get(k) { return vol[k]; },
    set(k, v) { if (!(k in vol)) return; vol[k] = Math.min(1, Math.max(0, +v || 0)); keep("cm.vol", vol); if (k === "voice" && vol.voice && ctx) loadVoice(); if (k === "num" && vol.num && ctx) loadNum(); if (k === "cry" && vol.cry && ctx) loadCry(); if (bus[k]) bus[k].gain.setTargetAtTime(curve(vol[k]), ctx.currentTime, .03); session(); tune(); },
    get on() { return on; }, toggle() { on = !on; keep("cm.sound", on ? 1 : 0); if (!on && mouth) { try { mouth.stop(); } catch (e) {} } session(); tune(); return on; },
    get now() { return { bgm: now && now.k, want: target(), level: now && now.g.gain.value, duck: duckN && duckN.gain.value, away, state: ctx && ctx.state, files: Object.keys(buf) }; }, // 확인용
  };
})(globalThis);
