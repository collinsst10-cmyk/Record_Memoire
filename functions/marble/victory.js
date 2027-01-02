// 복사본 — 고치지 말 것. 원본: assets/marble/js/victory.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 승리 조건 (2026-12-25 통합 지시서로 확정 · 모든 모드에서 늘 켜짐). 건물 단계는 보지 않음
 * 새 조건 = RULES 에 하나. check(s, h, cfg) → 이긴 편 번호 · 공동 승리면 편 번호 목록 · 아직이면 null. 위에서부터 봄
 *   h: { sides(살아 있는 편 — 지금 차례인 편이 먼저), owner(칸) → 편, tiles, groups(편) → 독점한 색 그룹 수, worth · cash · marks(랜드마크 수) · tilesOf(칸 수) (편) }
 * [확정 2026-12-26] 팀전은 컬러 · 관광지 · 라인 · 총자산 모두 두 사람 것을 합쳐 셈. 파산한 팀원도 이긴 편에 함께 들어감
 */
(function (root) {
  const E = typeof module === "object" && module.exports ? require("./economy.js") : root.CM.economy;
  const BUY = ["city", "nature", "premium"];
  const holds = (h, t, a) => a.length > 0 && a.every((x) => h.owner(x.i) === t);
  const goal = (s) => { const p = E.play || {}, m = (s && s.opt && s.opt.mode) || E.mode, g = p.goals && p.goals[m], n = s && s.players ? s.players.length : (s && s.n) || 3; return (Array.isArray(g) ? g[n === 4 && s && s.opt && s.opt.team ? 3 : Math.max(0, Math.min(2, n - 2))] : g) || p.goal || 7; }; // 이 판에서 모을 구슬: 시간과 시작한 인원(파산해도 그대로). 방을 만들기 전에는 { opt, n }. 예전 숫자 묶음은 시간마다 숫자 하나이거나 goals 가 없음
  const RULES = {
    bankrupt: { name: "마지막 생존", check: (s, h) => (h.sides.length === 1 ? h.sides[0] : null) },
    color: { name: "컬러 독점", cfg: { groups: E.win.colorGroups }, check: (s, h, c) => h.sides.find((t) => h.groups(t) >= c.groups) ?? null },
    tour: { name: "관광지 독점", check: (s, h) => h.sides.find((t) => holds(h, t, h.tiles.filter((x) => x.type === "nature"))) ?? null },
    marble: { name: "구슬 완성", check: (s, h) => (h.marbles && h.sides.find((t) => h.marbles(t) >= goal(s))) ?? null }, // 용원 미니게임. 개수는 게임 시간과 인원마다 다름(economy.js 의 play.goals). 팀전은 둘의 구슬을 합침
    line: { name: "라인 독점", check: (s, h) => h.sides.find((t) => [0, 1, 2, 3].some((side) => holds(h, t, h.tiles.filter((x) => x.side === side && BUY.includes(x.type))))) ?? null },
    asset: { name: "자산 승리", // 시간이 끝난 라운드 뒤: 총자산 → 현금 → 랜드마크 수 → 소유 지역 수 → 공동 승리
      check(s, h) {
        if (!s.over) return null; let a = h.sides.slice();
        for (const f of [h.worth, h.cash, h.marks, h.tilesOf]) { const top = Math.max(...a.map(f)); a = a.filter((t) => f(t) === top); }
        return a;
      } },
  };
  const X = { RULES, goal };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).victory = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
