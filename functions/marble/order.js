// 복사본 — 고치지 말 것. 원본: assets/marble/js/order.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 선공 결정(경기 시작의 카드 고르기). 순수 함수, 서버와 한 기기가 같이 씀
 * 뒤집어 놓은 카드 여섯 장(1~6, 한 장씩뿐이라 동점 없음)에서 한 장씩 고르고 번호가 작은 사람부터 출발. 캐릭터 능력은 관계없음
 * deal(인원, 팀전?, rnd, { 자리: 고른 카드 0~5 }) → { order: 차례 순서대로의 자리, deck: 카드마다 번호, picks: { 자리: 카드 } }
 *   안 고른 자리(컴퓨터 · 시간이 지난 사람)는 남은 카드에서 무작위. 번호는 모두 고른 뒤에 섞으므로 고르는 동안에는 어디에도 없음
 *   팀전은 가장 작은 번호의 팀이 먼저, 두 팀이 번갈아, 팀 안에서는 작은 번호가 먼저(자리 0 · 2 BLUE, 1 · 3 RED)
 */
(function (root) {
  const SIZE = 6;
  const mix = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function deal(n, team, rnd, chosen) {
    const picks = Object.assign({}, chosen), used = Object.values(picks), left = mix(Array.from({ length: SIZE }, (_, c) => c).filter((c) => !used.includes(c)), rnd), deck = mix(Array.from({ length: SIZE }, (_, c) => c + 1), rnd);
    for (let k = 0; k < n; k++) if (picks[k] == null) picks[k] = left.pop();
    const all = Array.from({ length: n }, (_, k) => k).sort((a, b) => deck[picks[a]] - deck[picks[b]]); if (!team) return { order: all, deck, picks };
    const us = all.filter((k) => k % 2 === all[0] % 2), them = all.filter((k) => k % 2 !== all[0] % 2);
    return { order: us.flatMap((k, i) => [k, them[i]]), deck, picks };
  }
  const X = { SIZE, deal };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).order = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
