# 도안 열람 아래 도구 바 정리 (v4.0.1)

- 작업 AI: Claude
- 작업 일시: 2026-12-08
- 기준 커밋: 45e000d (main, v4.0)
- 작업 브랜치: claude/knit-dock-trim
- 수정 파일: assets/js/views/knit-patterns.js, assets/css/knit-desk.css, assets/js/config.js, index.html, AGENTS.md
- 주요 변경사항 및 목적: 사용자 「이 부분 먼가 어색하고. 필요한거 말고는 삭제해」(아래 떠 있는 도구 바). 다른 곳에 같은 기능이 있는 버튼을 뺌 — 100%(확대 ± 는 왼쪽 막대) · 쪽 목록 · 정리본(왼쪽 막대) · 뜨개질 시작(머리 줄 · 오른쪽 카드). 쪽 넘기기만 남기고, 한 쪽짜리 도안이면 숨김. 네이비 덩어리 대신 가벼운 크림 알약, 터치 기기에서 눌린 뒤 hover 배경이 남지 않게 `@media (hover: hover)`.
- 테스트 결과: scripts/check.sh 통과. 아이패드 9세대 가로 1080 × 810(배율 2, Safari UA) 흉내로 4쪽 도안 열람 · 다음 쪽 이동 확인, 콘솔 오류 없음.
- 미완료 작업: 실기기 확인.
- 주의사항: ChatGPT PR #155 가 같은 파일(열람 상단)을 고치는 중 — 도구 바 부분만 바꿈.
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
