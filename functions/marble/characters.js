// 복사본 — 고치지 말 것. 원본: assets/marble/js/characters.js · node scripts/sync-marble.mjs
/**
 * CREW MARBLE — 캐릭터 자료와 능력 계산 (2026-12-25 지시서로 확정 · 숫자는 초기 밸런스값이라 시험 뒤 사용자 승인으로만 바꿈)
 * 레벨은 저장하지 않고 바퀴차로 계산(1바퀴차 = Lv.1, 최대 Lv.4) → 매 경기 처음부터 · 두 번 오르는 일이 없음
 * 새 캐릭터 = CHARS 에 한 줄. kind 가 능력이 걸리는 자리: build 건설비 할인 | salary 월급 증가 | sight 관광지 구매 할인 | control 주사위 목표 보정(%p)
 *   deal 인수 비용 할인 | fee 내가 내는 통행료 할인 | luck 마카오 · 따라잡기 확률(%p) | omen 찬스카드를 두 장 뽑아 고를 확률   (2026-12-28 「직업 종류 더 다양하게」, [초기값])
 *   grow = 레벨마다의 값, 숫자는 economy.js 의 grow(여행가 · 전략가는 2026-12-26 자동 대전 뒤 사용자 승인으로 조정, 처음 값 10~16% · +5~11%p). 능력은 늘 이 값 하나만 보고, 땅의 값 · 통행료 · 단계는 바꾸지 않음
 */
(function (root) {
  const E = typeof module === "object" && module.exports ? require("./economy.js") : root.CM.economy;
  const MAX = E.grow.architect.length;
  const CHARS = {
    architect: { name: "건축가", en: "ARCHITECT", field: "도시 개발", ability: "건설비 할인", kind: "build", grow: E.grow.architect, color: "#E8874E", text: "건물을 싸게 올려 통행료를 빨리 키워요." },
    investor: { name: "투자자", en: "INVESTOR", field: "현금 관리", ability: "월급 증가", kind: "salary", grow: E.grow.investor, color: "#8A4F86", text: "월급을 더 받아 넉넉한 현금으로 버텨요." },
    traveler: { name: "여행가", en: "TRAVELER", field: "관광지 투자", ability: "관광지 할인", kind: "sight", grow: E.grow.traveler, color: "#1F9C93", text: "관광지를 싸게 사서 네 곳 독점을 노려요." },
    strategist: { name: "전략가", en: "STRATEGIST", field: "주사위 컨트롤", ability: "원하는 숫자 확률", kind: "control", grow: E.grow.strategist, point: true, color: "#4E56B0", text: "원하는 숫자를 더 잘 맞혀 골라서 도착해요." },
    negotiator: { name: "협상가", en: "NEGOTIATOR", field: "도시 인수", ability: "인수 비용 할인", kind: "deal", grow: E.grow.negotiator, color: "#B5483C", text: "남의 도시를 싸게 인수해 독점을 빼앗아요." },
    lawyer: { name: "변호사", en: "LAWYER", field: "통행료 방어", ability: "내는 통행료 할인", kind: "fee", grow: E.grow.lawyer, color: "#2F7A4C", text: "통행료를 덜 내서 끝까지 버텨요." },
    gambler: { name: "승부사", en: "GAMBLER", field: "한판 승부", ability: "마카오 · 따라잡기 확률", kind: "luck", grow: E.grow.gambler, point: true, color: "#C9982B", text: "마카오와 따라잡기에서 더 잘 이겨 한 번에 뒤집어요." },
    fortuneteller: { name: "점술가", en: "FORTUNE TELLER", field: "찬스카드", ability: "카드 두 장 볼 확률", kind: "omen", grow: E.grow.fortuneteller, flat: true, color: "#3A86C8", text: "찬스카드를 두 장 보고 마음에 드는 쪽을 골라요." },
  };
  const RULE = {
    dup: true, // [확정] 한 판에서 같은 캐릭터를 여러 명이 고를 수 있음
  };
  const has = (id) => Object.prototype.hasOwnProperty.call(CHARS, id);
  const level = (lap) => Math.min(Math.max(lap, 1), MAX);
  // 그 캐릭터가 그 바퀴차에 kind 자리에서 받는 값(없으면 0)
  const rate = (id, lap, kind) => (has(id) && CHARS[id].kind === kind ? CHARS[id].grow[level(lap) - 1] : 0);
  // 화면에 쓰는 값: 10% · +5%p · 할인은 앞에 −
  const show = (id, lv) => { const c = CHARS[id], n = Math.round(c.grow[lv - 1] * 1000) / 10; return c.point ? `+${n}%p` : c.flat ? `${n}%` : c.kind === "salary" ? `+${n}%` : `−${n}%`; };
  // 자리마다의 선택을 채움: 빈 자리는 아직 안 나온 캐릭터 가운데 무작위
  function fill(list, rnd) {
    const out = list.map(() => null), used = () => new Set(out.filter(Boolean));
    list.forEach((id, k) => { if (has(id) && (RULE.dup || !used().has(id))) out[k] = id; });
    return out.map((id, k) => { if (id) return id; const u = used(), a = Object.keys(CHARS).filter((x) => !u.has(x)), b = a.length ? a : Object.keys(CHARS); return (out[k] = b[Math.floor(rnd() * b.length)]); });
  }
  const X = { CHARS, RULE, MAX, has, level, rate, show, fill };
  if (typeof module === "object" && module.exports) module.exports = X;
  (root.CM = root.CM || {}).characters = X;
})(typeof globalThis !== "undefined" ? globalThis : this);
