# HANDOFF · Claude · 2026-12-20 · CAPITAL 부동산 카드 28종 새 디자인 (v6.2.5)

- 원본: 사용자 Property28-v2.zip (manifest.json 의 id = capital-cards.js 의 SETS id, 이름 · 금액 · 임대료 모두 같음 확인).
- 카드 앞면 = 그림 통째 `assets/img/capital/art/card/{id}.webp`(액션 카드와 같은 방식, `cap-pc--img`). 못 불러오면 예전 코드 앞면(onActionErr 가 부동산도 처리).
- `art/{id}.webp` 를 새 그림으로 교체 → 필드 메달 · 감정/승패 메달 · 와일드 반쪽이 같이 바뀜. tokens/ 는 자체 테두리가 있어 쓰지 않음(테두리 이중 방지).
- 메달 안에 숨긴 앞면은 통째 그림을 받지 않음(`bare`).
- 규칙 · 서버 · 다른 카드 디자인 변경 없음. 열린 #208 · #211 과 번호(v6.2.5)는 병합 순서에 따라 다시 맞출 것.
