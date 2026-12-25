// 복사본 — 고치지 말 것. 원본: assets/marble/js/order.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 선공 결정(경기 시작의 주사위 대결). 순수 함수, 서버와 한 기기가 같이 씀
 * 모두 공정한 주사위 두 개(전략가 능력 · 목표 숫자 보정 없음), 합이 높은 순서. 같은 합끼리만 다시 굴림
 * duel(인원, 팀전?, rnd) → { order: 차례 순서대로의 자리, rolls: [{ 자리: [눈, 눈] }] 굴린 순서대로 }
 *   팀전은 가장 높은 사람의 팀이 먼저, 두 팀이 번갈아, 팀 안에서는 높은 사람이 먼저(자리 0 · 2 BLUE, 1 · 3 RED)
 */
(function (root) {
  function duel(n, team, rnd) {
    const rolls = [], die = () => 1 + Math.floor(rnd() * 6);
    const rank = (list) => {
      if (list.length < 2) return list;
      const r = {}; list.forEach((k) => { r[k] = [die(), die()]; }); rolls.push(r);
      const sum = (k) => r[k][0] + r[k][1];
      return [...new Set(list.map(sum))].sort((a, b) => b - a).flatMap((v) => rank(list.filter((k) => sum(k) === v)));
    };
    const all = rank(Array.from({ length: n }, (_, k) => k)); if (!team) return { order: all, rolls };
    const us = all.filter((k) => k % 2 === all[0] % 2), them = all.filter((k) => k % 2 !== all[0] % 2);
    return { order: us.flatMap((k, i) => [k, them[i]]), rolls };
  }
  const X = { duel };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).order = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
