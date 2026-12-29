// 복사본 — 고치지 말 것. 원본: assets/marble/js/dice.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 주사위 두 개와 목표 숫자 보정(컨트롤 B안). 순수 함수 · 확률은 economy.js 의 dice.control
 * 목표가 있으면 control 확률로 목표 합을 만드는 눈 가운데 하나를 고르게 뽑고, 나머지는 보통 주사위
 * 눈은 36가지(1-3 과 3-1 은 다른 눈)로 셈. 리조트 탈출은 목표 없이 부름
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const E = node ? require("./economy.js") : root.CM.economy;
  const die = (rnd) => 1 + Math.floor(rnd() * 6);
  const combos = (sum) => [1, 2, 3, 4, 5, 6].filter((a) => sum - a >= 1 && sum - a <= 6).map((a) => [a, sum - a]);
  const pull = (aim, control) => { const c = control == null ? E.dice.control : control; return aim === 2 || aim === 12 ? Math.max(0, c - E.dice.control + Math.min(E.dice.control, E.dice.edge)) : c; }; // 목표에 맞는 실제 보정 확률
  const lift = (aim) => (aim === 2 || aim === 12 ? 0 : E.dice.lift || 0); // 보정이 안 걸린 주사위의 합이 짝수면 같은 합의 더블로 바꿀 확률. 합은 그대로라 가는 칸의 확률은 안 바뀜(2 · 12 는 이미 더블이 잦아 제외)
  function roll(rnd, aim, control) { // control: 전략가처럼 보정이 다른 사람의 확률(없으면 기본)
    if (aim != null && rnd() < pull(aim, control)) { const c = combos(aim); return c[Math.floor(rnd() * c.length)]; }
    const a = die(rnd), z = die(rnd), n = a + z; return a !== z && n % 2 === 0 && rnd() < lift(aim) ? [n / 2, n / 2] : [a, z];
  }
  // 목표를 정했을 때의 실제 확률: { sum: { 2..12 }, dbl: { 합: 더블로 그 합이 나올 확률 }, double: 더블 전체 }
  function odds(aim, control) {
    const c = aim == null ? 0 : pull(aim, control), b = lift(aim), sum = {}, dbl = {}; let double = 0;
    for (let n = 2; n <= 12; n++) {
      const k = combos(n).length, even = n % 2 === 0; sum[n] = (1 - c) * k / 36 + (n === aim ? c : 0);
      dbl[n] = even ? (1 - c) * (1 + (k - 1) * b) / 36 + (n === aim ? c / k : 0) : 0; double += dbl[n];
    }
    return { sum, dbl, double };
  }
  const X = { roll, odds, combos };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).dice = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
