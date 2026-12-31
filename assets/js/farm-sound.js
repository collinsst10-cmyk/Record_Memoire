/**
 * 조안이네 농장 — 소리. 효과음 · 배경음악 모두 캐피탈 딜과 같은 실제 녹음 파일을 같이 씀(assets/audio/capital/README.md — 출처 · 라이선스)
 * 코드로 합성한 소리는 쓰지 않음(사용자 결정). 켜고 끔은 이 기기에만 기억
 * 아이폰: 소리는 손가락을 뗀 순간에 시작해야 하므로 첫 터치에서 unlock
 */
window.JJ = window.JJ || {};
JJ.farmSound = (function () {
  const DIR = "assets/audio/capital/", KEY = "jj.farm.sound";
  const FX = { plant: ["place-1", "place-3"], harvest: ["pluck"], coin: ["coins-in"], heart: ["sparkle"], order: ["jingle-set"], level: ["jingle-win"], pop: ["pluck", "place-1"], note: ["paper"], wood: ["wood-1", "wood-2"], tap: ["tick"] };
  const VOL = { plant: .5, harvest: .9, coin: .45, heart: .3, pop: .5, order: .45, level: .5, note: .5, wood: .5, tap: .35 };
  const SONGS = ["chopin-nocturne-op9-2", "goldberg-aria"];
  let on = (() => { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } })();
  let ctx = null, song = null, want = false, turn = 0;
  const bufs = {};
  function buffer(n) {
    if (!bufs[n]) bufs[n] = fetch(`${DIR}sfx/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => new Promise((y, z) => ctx.decodeAudioData(b, y, z))).catch(() => { delete bufs[n]; return null; });
    return bufs[n];
  }
  function play(k) {
    if (!on || !ctx || !FX[k]) return;
    const l = FX[k];
    buffer(l[Math.floor(Math.random() * l.length)]).then((b) => {
      if (!b || !on) return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = VOL[k] || .5; s.connect(g).connect(ctx.destination); s.start();
    });
  }
  const may = () => on && want && !document.hidden && !document.body.classList.contains("is-locked");   // 앱을 나가거나 로그인 화면이 덮으면 조용히
  function music() {
    if (!may()) { if (song) song.pause(); return; }
    if (!song) { song = new Audio(`${DIR}${SONGS[0]}.mp3`); song.volume = .5; song.setAttribute("playsinline", ""); song.addEventListener("ended", () => { turn = (turn + 1) % SONGS.length; song.src = `${DIR}${SONGS[turn]}.mp3`; music(); }); song.addEventListener("play", (e) => { if (!may()) e.target.pause(); }); }
    if (song.paused) { const p = song.play(); if (p) p.catch(() => {}); }
  }
  function unlock() {
    if (!on) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    music();
  }
  document.addEventListener("visibilitychange", () => { music(); if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
  window.addEventListener("pagehide", () => { if (song) song.pause(); }); window.addEventListener("pageshow", music);
  new MutationObserver(music).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  return {
    play, unlock, on: () => on,
    enter() { want = true; },
    leave() { want = false; if (song) { song.pause(); song = null; } },
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} if (on) unlock(); else music(); return on; },
  };
})();
