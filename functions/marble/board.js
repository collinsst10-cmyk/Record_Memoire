// 복사본 — 고치지 말 것. 원본: assets/marble/js/board.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 게임판 배치(40칸). 칸 순서는 여기서만 바꿈 · 화면 코드는 이 목록을 그대로 그림
 * 면마다 첫 칸은 모서리, 이어서 9칸. 도시 · 관광지의 이름과 값은 places.js, 가격 · 규칙 숫자는 economy.js
 */
(function (root) {
  const SIDES = [
    { id: "asia",    name: "아시아 여행",   tiles: ["start", "shanghai", "taipei", "chance", "osaka", "ryokan", "kyoto", "casino", "singapore", "uyuni"] },
    { id: "world",   name: "세계 여행",     tiles: ["resort", "tokyo", "chance", "istanbul", "athens", "universal-studios", "dubai", "chance", "sydney", "grand-canyon"] },
    { id: "europe",  name: "유럽 여행",     tiles: ["olympics", "prague", "vienna", "chance", "berlin", "rome", "jungfrau", "barcelona", "chance", "amsterdam"] },
    { id: "premium", name: "프리미엄 여행", tiles: ["airport", "paris", "london", "chance", "lucerne", "disneyland", "santorini", "lofoten", "tax", "new-york"] },
  ];
  // 칸 번호(0~39) → { i, id, side, corner }
  const TILES = SIDES.flatMap((s, side) => s.tiles.map((id, k) => ({ i: side * 10 + k, id, side, k, corner: k === 0 })));
  const at = {}; // id → 칸 번호(찬스카드처럼 여러 칸이면 첫 칸)
  TILES.forEach((t) => { if (!(t.id in at)) at[t.id] = t.i; });
  const X = { SIDES, TILES, at, SIZE: TILES.length };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).board = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
