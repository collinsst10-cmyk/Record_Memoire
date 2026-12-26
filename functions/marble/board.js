// 복사본 — 고치지 말 것. 원본: assets/marble/js/board.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 게임판 배치(40칸). 칸 순서는 여기서만 바꿈 · 화면 코드는 이 목록을 그대로 그림
 * 같은 색 도시는 면 안에서 연이어 둠(사용자 2026-12-26). 면을 넘겨 옮기면 라인 승리 구성이 달라지니 하지 말 것
 * 면마다 첫 칸은 모서리, 이어서 9칸. 도시 · 관광지의 이름과 값은 places.js, 가격 · 규칙 숫자는 economy.js
 */
(function (root) {
  const SIDES = [
    { id: "asia",    name: "아시아 여행",   tiles: ["start", "shanghai", "taipei", "chance", "ryokan", "osaka", "kyoto", "singapore", "casino", "uyuni"] },
    { id: "world",   name: "세계 여행",     tiles: ["resort", "tokyo", "istanbul", "chance", "universal-studios", "athens", "dubai", "sydney", "chance", "grand-canyon"] },
    { id: "europe",  name: "유럽 여행",     tiles: ["olympics", "prague", "vienna", "berlin", "chance", "jungfrau", "rome", "barcelona", "amsterdam", "chance"] },
    { id: "premium", name: "프리미엄 여행", tiles: ["airport", "paris", "london", "chance", "disneyland", "lofoten", "tax", "lucerne", "santorini", "new-york"] },
  ];
  // 칸 번호(0~39) → { i, id, side, corner }
  const TILES = SIDES.flatMap((s, side) => s.tiles.map((id, k) => ({ i: side * 10 + k, id, side, k, corner: k === 0 })));
  const at = {}; // id → 칸 번호(찬스카드처럼 여러 칸이면 첫 칸)
  TILES.forEach((t) => { if (!(t.id in at)) at[t.id] = t.i; });
  const X = { SIDES, TILES, at, SIZE: TILES.length };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).board = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
