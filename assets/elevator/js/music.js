/** 심야 승강기 — 배경 노래. sound.js 다음에 불러옴. 소리는 모두 EV.sound(소리 끄기 · 멈춤이 그대로 먹음). 파일 audio/n_이름.mp3 · 쓰는 법: 배경노래.md */
window.EV = window.EV || {};
EV.music = (function () {
  const A = EV.sound;
  const K = { title: .8, end: .9, bit: .35, from: 2, gap: 3, max: 3 };                 // 크기 셋 · 게임 중 조각: 몇 번째 이동부터(0부터) · 사이에 비우는 이동 수 · 한 판에 많아야
  const END = { home: 0, arrive: 0, left: .4, stop: 3 };                                // 결말마다 시작까지 기다리는 초(stop 은 비명이 지나간 뒤)
  let now = null, bitNow = null, turn = 0, n = 0, last = -9, used = 0, sad = 0;
  const cut = (sec) => { turn++; if (now) now.stop(sec); now = null; }, hush = (sec = .4) => { if (bitNow) bitNow.stop(sec); bitNow = null; };
  /** 첫 화면. title(true) 들어올 때 · title(false) 나갈 때 */
  function title(v) { if (v === false) return A.loop("n_intro", 0, 1.2); cut(1); hush(); A.need("n_intro"); A.loop("n_intro", K.title, 2); }
  /** 결말. home 모두 집으로 · arrive 1층 도착 · left 다시 온 사람들 · stop 승강기 정지. 한 번만 흐르고 끝남 */
  function end(kind) { title(false); hush(); cut(.5); const me = turn, t = performance.now(); return A.need("n_" + kind).then(() => { if (me === turn) now = A.play("n_" + kind, { vol: K.end, at: Math.max(0, END[kind] - (performance.now() - t) / 1000) }); }); }
  /** 한 판 시작. 조각을 미리 받아 둠 */
  function start() { title(false); cut(.5); hush(); n = used = sad = 0; last = -9; ["m1", "m2", "m3", "m4"].forEach((k) => A.need("n_" + k)); }
  /** 층에서 층으로 내려가기 시작할 때마다 한 번. quiet 이면 세기만 하고 내지 않음(창문 연출 · 신발 복도로 가는 길 · 1층으로 가는 길) */
  function ride(quiet) {
    const i = n++; hush(); if (sad === 2) { sad = 1; return; } if (quiet) return;          // 두고 온 바로 그 이동은 음향팀의 정적(gone)
    if (sad === 1) { sad = 0; last = i; bitNow = A.play("n_m4", { vol: K.bit, at: .3 }); return; }
    if (i < K.from || i - last <= K.gap || used >= K.max) return; last = i; bitNow = A.play("n_m" + (1 + used++ % 3), { vol: K.bit, at: .3 });
  }
  /** 주민을 두고 문이 닫혔을 때 한 번. 그 이동은 조용하고, 다음 이동에서 가락이 부르기만 하고 답이 없음 */
  const grief = () => { sad = 2; };
  const still = A.still; A.still = (h) => { hush(.35); return still(h); };                 // 문이 열리면 조각도 끊김(정적 규칙)
  ["jump", "gore", "maw"].forEach((k) => { const f = A[k]; if (f) A[k] = (...a) => { hush(.05); return f(...a); }; });   // 갑자기 뜨는 장면 · 피 튀는 장면에서는 조각을 바로 끊음
  return { K, title, start, ride, grief, end, off: (sec = .8) => { title(false); cut(sec); hush(); } };
})();
