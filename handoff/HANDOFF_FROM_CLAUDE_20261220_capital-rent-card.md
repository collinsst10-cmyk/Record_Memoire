# Claude → 다음 작업자 · CAPITAL 임대료 카드 (v6.1.1)

- 사용자가 실물 카드 사진을 주며 「렌트카드 이렇게 느낌나게」(2026-12-20) 요청 → 구성만 참고(상표 · 그림 없음).
- `views/capital.js` 의 `rentFace`: 가운데 큰 원 = 위 RENT · 가운데 두 도시 색 반반(만능은 10색 줄) + 돈다발(작은 SVG) · 아래 「A 또는 B」. 머리 배지 · 아래 효과 설명은 그대로. CSS 는 `capital.css` 맨 아래.
- 예전 대각선 도시 그림 + 열쇠 도장 규칙은 지움. 그림 슬롯 `rent/*.webp` 은 더 이상 쓰지 않음.
- 확인: check.sh · test-capital 29개 통과, 미리보기 `preview/capital-cards.html` · `#play--demo`.
