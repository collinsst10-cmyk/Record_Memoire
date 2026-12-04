# HOME 감성 손질 (v3.2)

- 작업 AI: Claude
- 작업 일시: 2026-12-05
- 기준 커밋: main (PR #128 배포 직후)
- 작업 브랜치: claude/home-mood
- 수정 파일: `assets/js/views/home.js`, `assets/css/home-deck.css`, `assets/js/config.js`(v3.2), `index.html`(?v=), `AGENTS.md`, `CHANGELOG.md`, `WORK_STATUS.md`
- 주요 변경사항 및 목적: 사용자 요청 「홈화면을 좀 더 감성있게」(배포된 화면 휴대폰 스크린샷).
  - 표지: 「HOME · 우리의 공간」 페이지 머리를 빼고 청첩장 첫 장처럼 — 금빛 작은 머리글 OUR LITTLE ARCHIVE, 큰 이름 JUNHO / and / JOAN(AGENTS.md 의 홈 이름 글꼴 예외 그대로, PC 세 줄 · 모바일 가운데 한 줄), 날짜 · D+, 짧은 한 줄 글, 네모 버튼 대신 밑줄 링크 「우리의 이야기 →」 + 둥근 +.
  - ④ 둘러보기(메뉴 바로가기) 영역을 뺌 — 사용자 요청(「둘러보기는 빼」). HOME 은 표지 · 우리의 날들 · 최근 추억 세 영역.
  - 사진 뒤로 아주 옅은 햇살(Sunwashed 방사형).
  - 영역에 들어오면 글 · 카드가 차례로 살며시 나타남(`data-reveal`, 시간은 `--dur-slow` · `--motion-exit` · `--motion-shift` 토큰). 한 번 본 영역은 다시 숨기지 않음, 움직임 줄이기 설정이면 바로 보임.
  - 버그: 모바일에서 탭바 아래 · 뒤로 다음 영역 제목이 비침 → 화면 바닥을 바탕색으로 덮는 층(탭바 바로 아래 z-index). 아이폰 홈 화면 앱(PWA)은 헤더에 위쪽 안전 영역이 더해지는데 영역 높이 · 스냅 위치가 그걸 빼고 계산돼 있었음 → `--home-top` 으로 함께 계산.
- 테스트 결과: 로컬 `?preview` · Playwright — PC 1440×900 · 1280×720, iPhone 13(Safari 크기), 402×781(홈 화면 앱 크기 흉내), iPhone SE. 콘솔 오류 없음, `scripts/check.sh` 통과. 실제 아이폰 안전 영역(env)은 에뮬레이터에서 0 이라 실기기 확인 필요.
- 미완료 작업: 실제 사진이 들어간 화면 · 홈 화면 앱에서의 확인(준호 담당).
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기 (병합 · 배포는 사용자 승인 후)
