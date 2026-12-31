// 복사본 — 고치지 말 것. 원본: assets/marble/js/board.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 게임판 배치(세계 여행 40칸). 다른 맵은 maps.js 가 이 목록을 갈아 끼움(용원 36칸 — 칸 수는 늘 SIZE 로 읽을 것). 칸 순서는 여기서만 바꿈 · 화면 코드는 이 목록을 그대로 그림
 * 같은 색 도시는 면 안에서 연이어 둠(사용자 2026-12-26). 면을 넘겨 옮기면 라인 승리 구성이 달라지니 하지 말 것
 * 면마다 첫 칸은 모서리, 이어서 9칸. 도시 · 관광지의 이름과 값은 places.js, 가격 · 규칙 숫자는 economy.js
 */
(function (root) {
  const SIDES = [
    { id: "asia",    name: "아시아 여행",   tiles: ["start", "shanghai", "taipei", "chance", "ryokan", "osaka", "kyoto", "singapore", "casino", "uyuni"] },
    { id: "world",   name: "세계 여행",     tiles: ["resort", "tokyo", "istanbul", "chance", "universal-studios", "athens", "dubai", "sydney", "chance", "grand-canyon"] },
    { id: "europe",  name: "유럽 여행",     tiles: ["olympics", "prague", "vienna", "berlin", "chance", "jungfrau", "rome", "barcelona", "amsterdam", "chance"] },
    { id: "premium", name: "프리미엄 여행", tiles: ["airport", "paris", "london", "chance", "disneyland", "tax", "lofoten", "lucerne", "santorini", "new-york"] },
  ];
  // 칸 번호 → { i, id, side, k 면에서 몇 번째, n 그 면의 칸 수(모서리 포함), corner }
  const TILES = [], at = {}; // at: id → 칸 번호(찬스카드처럼 여러 칸이면 첫 칸)
  function lay() { // SIDES 대로 칸을 다시 놓음(배열은 그대로 두고 속만 바꿈)
    TILES.length = 0; Object.keys(at).forEach((k) => delete at[k]);
    SIDES.forEach((s, side) => s.tiles.forEach((id, k) => { TILES.push({ i: TILES.length, id, side, k, n: s.tiles.length, corner: k === 0 }); if (!(id in at)) at[id] = TILES.length - 1; }));
  }
  lay();
  const X = { SIDES, TILES, at, lay, get SIZE() { return TILES.length; } };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).board = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
