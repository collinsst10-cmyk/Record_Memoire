# 일정 달력 수채화 손질 (v3.4)

- 작업 AI: Claude
- 작업 일시: 2026-12-05 (KST)
- 기준 커밋: fa06451 (PR #131 병합 · v3.3 배포 후 main)
- 작업 브랜치: claude/project-thread-qejizi
- 수정 파일: `assets/css/sched-deck.css`(맨 아래 「수채화 달력」 블록), `assets/js/views/schedule.js`(숨긴 SVG 번짐 필터 `#sd-wc` 한 덩이), `assets/js/config.js`(3.4), `index.html`(?v=), `AGENTS.md`, `CHANGELOG.md`, `WORK_STATUS.md`
- 주요 변경사항 및 목적: 사용자 요청 「달력이 안 이쁘다. 감성있게 · 트렌디하면서 미니멀하고 수채화 인상파 그림 같은 느낌」.
  - 격자선 · 칸 테두리 · 네이비 선택 테두리를 없앰
  - 달력 판 = 종이 색 + 모서리에 옅은 하늘 · 버터 물감 번짐(radial-gradient) + 아주 옅은 종이 결(SVG 잡음 data URI)
  - 숫자는 가는 굵기(fw-2)로 가운데, 토 = Morning Breeze · 일 = 옅은 로즈, 다른 달 날짜는 아주 옅게
  - 오늘 = 버터 물감 방울, 고른 날 = 하늘 물감 방울, 둘이 겹치면 두 물감이 섞임. 가장자리는 feTurbulence + feDisplacementMap 필터로 번진 모양
  - 일정 = 작은 물감 점(휴대폰), PC 는 점 + 제목(굵은 색 막대 대신). 사람 색은 PC 에 있던 색(함께 골드 · 준호 블루 · 조안 로즈)으로 휴대폰도 맞춤
  - 색은 팔레트 안에서 투명도만 바꿈. 장식 그림은 넣지 않음(번짐은 효과)
- 테스트 결과: 로컬 `?preview` PC 1440×900 · iPhone 13, 오늘 · 고른 날 · 일정 점 확인. `scripts/check.sh` 통과. 전후 캡처: 프로젝트 파일 schedule/watercolor/
- 미완료 작업: 로그인 후 실제 데이터 확인(준호 담당)
- 주의사항: 굵은 격자 · 테두리 선택 표시로 되돌리지 말 것. 조안 로즈 점은 원래 PC 일정 색 그대로
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
