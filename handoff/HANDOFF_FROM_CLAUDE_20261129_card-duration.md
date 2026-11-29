# 일정 카드 — 소요시간을 일정명 아래로 (PC)

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: 4f5fbdd (main, PR #35 병합 직후)
- 작업 브랜치: claude/card-duration
- 원래 작업: ChatGPT PR #35 (카드에 소요시간 추가) — 사용자 요청으로 위치만 변경
- 수정 파일: `assets/js/views/honeymoon.js`(itemHtml), `assets/css/travel.css`(.hm-tile__duration), `index.html`(?v=), WORK_STATUS.md, CHANGELOG.md
- 변경: 시간 → 일정명 → 소요시간 → 구분선 → 장소. 장소가 없으면 구분선도 없음. 소요시간 계산은 그대로
- 주의: 열린 PR #37(전체개요)도 honeymoon.js · travel.css · index.html 을 고침 — 다른 부분이라 나중에 병합하는 쪽에서 `?v=` 만 맞추면 됨
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
