# HANDOFF — MÉMOIRE CAPITAL 실시간(무료) + 카드 106장 (Claude, 2026-12-19, claude/project-thread-9an0la · PR #191)

- 실시간: 사용자 「무료로 가능하게」 → Blaze · Cloud Functions 없앰. 판정은 Apps Script `capital_` 그대로, `capitalPush_` 가 결과를 Firebase 무료 RTDB 에 PATCH(스크립트 속성 `CAPITAL_FB_URL` · `CAPITAL_FB_SECRET`), 화면은 `capital-fb.js` 구독. 켜기 `capital-config.js` enabled(지금 false). 설정 `CAPITAL_설정_안내.md`.
- 마감: 서버 타이머가 없어 기기가 마감 시각에 tick, 판정은 저장된 시각 기준. Apps Script 한쪽 지연만큼 방어 5초 중 실제로 누를 수 있는 시간이 줄어듦(0.7초면 약 4.6초).
- 카드: 106장 → 앞면 58종 + 뒷면, 매핑은 `capital-cards.js`(`design` · `manifest`). 부동산 · 액션 = 사용자 그림, 돈 · 와일드 = 코드, 만능 와일드 · 임대료 · 만능 임대료 · 뒷면 = 임시(그림 요청 목록 `assets/img/capital/README.md`). 미리보기 `preview/capital-cards.html`.
- 시험: `node scripts/test-capital.js`(26) · `tests/capital-live/`(에뮬레이터 10항목, LAG=700 도 통과).
- 미검증: 실기기 두 계정 · 실제 Apps Script 지연 · Firebase 콘솔 규칙 게시(사용자 단계).
