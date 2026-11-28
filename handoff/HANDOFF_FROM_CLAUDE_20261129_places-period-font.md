# 여행장소 — 방문 기간 글꼴 · 날짜 양식

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: 4a5b082 (main, PR #26 병합 직후)
- 작업 브랜치: claude/places-period-font
- 수정 파일: `assets/js/views/honeymoon.js`(stayWhen · termHtml), `assets/css/travel.css`(.pl-city__term), `assets/css/tokens.css`(--font-date), `index.html`(글꼴 · ?v=20261129-datefont), AGENTS.md(글꼴 예외), WORK_STATUS.md, CHANGELOG.md
- 주요 변경사항 (사용자 요청)
  - 날짜 양식 「5. 14.(금) ~ 5. 16.(일)」, 요일은 조금 작게. 삭제 확인 문구도 같은 양식
  - 글꼴 Gowun Batang(Google Fonts, 무료) — 날짜에 쓰는 글자만 받음(text=). 여행장소 방문 기간에만 쓰는 예외, 토큰 `--font-date`
  - 글자가 길어져 크기는 남는 너비에 맞춰 17~26px (1440px 에서 오사카 · 교토면 약 24px, 「바르셀로나」 + 두 자리 달이면 17px)
- PC(881px 이상)만. 모바일 날짜 모양은 그대로
- 테스트 결과 (로컬 `?preview`): 1440 · 1280 · 1024 · 900px 가로 스크롤 없음, 나란한 줄에서 좌우 여백 같음, 글꼴 불러옴, 드래그 중 기간 · 요일 미리보기와 취소 복원 정상
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
