// 복사본 — 고치지 말 것. 원본: assets/marble/js/games.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 용원 미니게임의 놀이 목록 (순수 함수, 판정 서버도 씀). 사용자 2027-01-01 「미니게임으로 하자」 「이기면 구슬을 모으는거야. 그럼 4개 모으면 끝!」 「간단한 미니게임으로 하자. 너무 오래걸리면 안되니」
 *   놀이 하나 = { name 이름 · how 하는 법 한 줄 · max 보낼 수 있는 가장 큰 값 · score(값) 높을수록 이김, 0 이면 실패 · fmt(값) 결과에 적을 기록 · bot(rnd, h) 컴퓨터의 값(h 는 난이도마다의 손 솜씨, com.js 의 hand.play · seed 그 판의 씨) }
 *   값(v)은 화면이 재어 보냄(js/play.js 의 RUN 에 같은 이름으로 화면 하나). 한 번에 끝나는 5초 안팎의 놀이만. 나올 수 있는 놀이는 economy.js 의 play.list(저절로 뽑힘)
 */
(function (root) {
  const norm = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()), r1 = (v) => Math.round(v * 10) / 10;
  const tiles = (v) => Math.max(v > 0 ? 1 : 0, Math.min(10, Math.floor((v + 5) / 10))), REACH = 220, fly = (err) => (err > REACH ? 0 : r1(Math.max(5, 150 * (1 - err / REACH)))); // 기와 장수 · 어긋난 시간(ms) → 날아간 거리
  // 순간 승부의 신호: 가짜 0~2번 뒤에 진짜. 모두 같은 씨(seed)라 같은 때에 같은 신호를 봄 → [{ t 시작 뒤 ms, fake }]
  const FAKE = 420, cues = (seed) => { let a = (seed * 2654435761 + 12345) >>> 0; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r(); const n = Math.floor(r() * 3), out = []; let t = 1000 + r() * 1100; for (let i = 0; i < n; i++) { out.push({ t: Math.round(t), fake: true, kind: Math.floor(r() * 2) }); t += FAKE + 480 + r() * 900; } out.push({ t: Math.round(t), fake: false }); return out; };
  const HAND = { off: 1, late: 325, miss: .08 };
  const GAMES = {
    // 넷 다 때를 맞추지만 손놀림이 서로 다름(사용자 2027-01-02 「미니게임 별로 진행하는 방식은 다르지? 손맛이 있게해줘」): 꾹 눌렀다 떼기 · 톡 누르기 · 옆으로 밀기 · 당겼다 놓기. 2027-01-02 「미니게임이 어렵다고 하네」 → 성공 폭을 넓힘(play.js 의 빠르기도 함께). bot 의 퍼짐은 손이 보통인 사람(때가 ±70ms 어긋남)이 어려움 셋과 겨뤄 넷 중 하나는 이기게 맞춘 값
    kiwa: { name: "기와 격파", how: "꾹 누르다가 꽉 차면 떼요!", max: 100, score: (v) => v, fmt: (v) => (v ? `기와 ${tiles(v)}장 · 힘 ${v.toFixed(1)}` : "못 침"), bot: (rnd, h = HAND) => (rnd() < h.miss ? r1(20 + rnd() * 25) : Math.max(1, r1(100 - Math.abs(norm(rnd)) * 14 * h.off))) },
    duel: { name: "순간 승부", how: "느낌표에 톡! 가짜에 속지 마세요!", max: 3000, score: (v) => (v ? 3001 - v : 0), fmt: (v) => (v ? `${(v / 1000).toFixed(3)}초` : "실패"), bot: (rnd, h = HAND, seed = 1) => (rnd() < h.miss * .5 + h.miss * .6 * (cues(seed).length - 1) ? 0 : Math.round(h.late + Math.abs(norm(rnd)) * 90 * h.off)) }, // 값 = 저마다의 기기에서 잰 반응 시간(ms)이라 통신이 느려도 손해가 없음. 컴퓨터도 가짜 신호가 많을수록 잘 속음
    homer: { name: "홈런 치기", how: "공이 올 때 옆으로 휙 밀어요!", max: 150, score: (v) => v, fmt: (v) => (v ? `${v.toFixed(1)}미터` : "헛스윙"), bot: (rnd, h = HAND) => (rnd() < h.miss ? 0 : fly(Math.abs(norm(rnd)) * 76 * h.off)) },
    punch: { name: "펀치 기계", how: "당겼다가 볼이 가운데 올 때 놓아요!", max: 100, score: (v) => v, fmt: (v) => (v ? `${Math.round(v * 9.99)}점` : "못 침"), bot: (rnd, h = HAND) => (rnd() < h.miss * 1.5 ? r1(3 + rnd() * 20) : Math.max(1, r1(100 - Math.abs(norm(rnd)) * 14 * h.off))) },
  };
  const has = (id) => Object.prototype.hasOwnProperty.call(GAMES, id), clean = (id, v) => (Number.isFinite(+v) && v != null ? Math.max(0, Math.min(GAMES[id].max, r1(+v))) : 0);
  // 성공 폭이 w 만큼 넓어짐(교실놀이부 · 에그박사): 가장 좋은 값에서 어긋난 만큼을 줄임. 실패(0)는 그대로
  const ease = (id, v, w) => (!v || !w ? v : id === "duel" ? Math.max(1, Math.round(v / (1 + w))) : r1(GAMES[id].max - (GAMES[id].max - v) / (1 + w)));
  const X = { ease, GAMES, has, clean, tiles, fly, cues, FAKE };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).games = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
