# CAPITAL 장기전 규칙 · 가로 대기화면 (v6.12.0, Claude, 2026-12-22)

- 규칙 설명은 `docs/CAPITAL_RULES.md` 「장기전 단계 · 마지막 턴」. 숫자는 `capital-core.js` 의 `RULES` 만 고치고 `node scripts/sync-capital.mjs`.
- 도시 파괴: 7칸이 차면 내 미완성 도시 오른쪽 위에 작은 ×(사용자 — 크고 붉은 단추 금지), 놓을 수 없는 부동산을 누르면 「파괴 후 놓기」. 재확인 창(`razeAsk`)을 없애지 말 것(사용자).
- 가로 대기화면은 `capital.css` 맨 아래 — 휴대폰 가로는 화면 전체, 세로 화면은 그대로.
- 서버(Apps Script · Functions)도 바뀜. 배포 전에 시작한 장기전도 새 규칙으로 이어짐.
- 남은 확인: 실제 두 휴대폰 대전(준호).
