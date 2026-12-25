// 복사본 — 고치지 말 것. 원본: assets/marble/js/victory.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 승리 조건. TODO: 독점 승리의 정확한 기준은 미확정이라 기본은 꺼 둠(방 만들 때 시험용으로 켤 수 있음)
 * 새 조건 = RULES 에 하나. check(s, h, cfg) → 이긴 편(team) 번호 또는 null
 *   h: { sides(살아 있는 편 목록), ownedBy(편, 칸 조건) → 가진 칸 수, tiles, groups(편) → 독점한 색 그룹 수, worth(편) }
 */
(function (root) {
  const RULES = {
    bankrupt: { name: "상대 모두 파산", on: true, fixed: true, check: (s, h) => (h.sides.length === 1 ? h.sides[0] : null) },
    color: { name: "컬러 독점", on: false, cfg: { groups: 3 }, check: (s, h, c) => h.sides.find((t) => h.groups(t) >= c.groups) ?? null },
    line: { name: "라인 독점", on: false, cfg: { types: ["city", "nature", "premium"] }, // 한 면의 살 수 있는 칸을 모두
      check: (s, h, c) => h.sides.find((t) => [0, 1, 2, 3].some((side) => { const a = h.tiles.filter((x) => x.side === side && c.types.includes(x.type)); return a.length && a.every((x) => h.owner(x.i) === t); })) ?? null },
    tour: { name: "관광지 독점", on: false, cfg: { types: ["nature"] },
      check: (s, h, c) => h.sides.find((t) => h.tiles.filter((x) => c.types.includes(x.type)).every((x) => h.owner(x.i) === t)) ?? null },
    rounds: { name: "제한 라운드 뒤 자산 비교", on: true, fixed: true,
      check: (s, h) => { if (!s.opt.rounds || s.round <= s.opt.rounds) return null; return h.sides.slice().sort((a, b) => h.worth(b) - h.worth(a))[0]; } },
  };
  const X = { RULES };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).victory = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
