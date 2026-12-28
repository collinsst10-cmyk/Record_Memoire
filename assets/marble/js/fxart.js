/**
 * CREW MARBLE — 효과 그림(사용자 2026-12-28 「특히 게임 효과 부분도 개선할데 많다」): 동그라미 · 선으로 그리던 불꽃 · 먼지 · 충격파 · 꽃가루를 그림으로 바꿈
 * 그림은 캡컷으로 만든 시트를 scripts/marble/fxart.py 로 구운 것. 칸 번호는 왼쪽 위부터 0
 *   light 0 번쩍 · 1 충격파 고리 · 2 반짝 별 · 3 빨강 불꽃 · 4 파랑 · 5 초록 · 6 금빛 버들 · 7 금가루 · 8 은은한 빛
 *   dust  0~2 먼지 뭉치 · 3 왼쪽으로 밀린 먼지 · 4 오른쪽 · 5 흩어짐 · 6 돌이 튀는 큰 먼지 · 7 말려 오름 · 8 사라짐
 *   bits  0~3 금박 · 4 남색 · 5 금 · 6 아이보리 · 7 빨강 리본 · 8 별 · 9 옆 별 · 10 보석 · 11 남색 별 · 12 돌 · 13 벽돌 · 14 널빤지 · 15 볼트
 *   sight 0 무지개 · 1 요정 가루 · 2 눈바람 · 3 온천 김 · 4 별 고리 · 5 해 · 6 소금 결정 · 7 하늘색 조명 · 8 분홍 조명
 * draw 는 canvas 어디서나 씀. 아직 안 받았으면 false — 부르는 쪽이 예전 모양으로 그림
 */
(function (root) {
  const CM = root.CM || (root.CM = {}), V = "?v=1", S = { light: [3, 320], dust: [3, 256], bits: [4, 128], sight: [3, 320] }, img = {};
  const load = (k) => { if (img[k]) return img[k].ready; const m = new Image(); img[k] = { m, ok: false, ready: null }; m.src = `effects/fx-${k}.webp` + V; return (img[k].ready = m.decode().then(() => { img[k].ok = true; }, () => {})); };
  // (x, y) = 가운데, s = 한 변. o = { a 투명도, r 기울기, sx · sy 늘임, py 기준점(0 위 ~ 1 아래, 기본 .5), show 왼쪽부터 보일 비율 }
  function draw(q, k, i, x, y, s, o = {}) {
    const p = img[k]; if (!p || !p.ok) { load(k); return false; } const a = o.a == null ? 1 : o.a; if (a <= .004 || s <= 0) return true;
    const [n, z] = S[k], w = o.show == null ? 1 : Math.max(0, Math.min(1, o.show)), py = o.py == null ? .5 : o.py; if (!w) return true;
    q.save(); q.translate(x, y); if (o.r) q.rotate(o.r); if (o.sx != null || o.sy != null) q.scale(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy); q.globalAlpha *= Math.min(1, a); q.drawImage(p.m, i % n * z, Math.floor(i / n) * z, z * w, z, -s / 2, -s * py, s * w, s); q.restore(); return true;
  }
  CM.fxart = { draw, load, ready: () => Promise.all(Object.keys(S).map(load)), has: (k) => !!(img[k] && img[k].ok) };
})(globalThis);
