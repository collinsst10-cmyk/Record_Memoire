// 복사본 — 고치지 말 것. 원본: assets/marble/js/hot.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 인기 여행지(HOT CITY) 선정. 순수 함수 · 숫자는 economy.js 의 hot
 * s.hot = { t: 지금 인기 도시 칸들, next: 다시 뽑을 라운드 }. 일반 도시에서만(주인 없는 도시 · 랜드마크 포함), 주인이 바뀌어도 도시에 남음
 * 라운드가 바뀌는 순간 한 번만 뽑고 next 를 같은 수 안에서 올림 → 재접속하거나 같은 요청이 두 번 와도 다시 뽑지 않음
 */
(function (root) {
  const node = typeof module === "object" && module.exports;
  const E = node ? require("./economy.js") : root.CM.economy;
  function pick(cities, before, rnd) {
    let a = cities.slice(); if (!E.hot.repeat && a.length - before.length >= E.hot.count) a = a.filter((i) => !before.includes(i));
    const out = []; while (out.length < E.hot.count && a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]);
    return out.sort((x, y) => x - y);
  }
  const open = (cities, rnd) => ({ t: pick(cities, [], rnd), next: 1 + E.hot.every });
  // 라운드 r 이 시작될 때. 바뀌었으면 { from, to }, 아니면 null
  function turn(hot, r, cities, rnd) {
    if (r < hot.next) return null;
    const from = hot.t; hot.t = pick(cities, from, rnd); hot.next = r + E.hot.every; return { from, to: hot.t };
  }
  const X = { open, turn };
  if (node) module.exports = X;
  (root.CM = root.CM || {}).hot = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
