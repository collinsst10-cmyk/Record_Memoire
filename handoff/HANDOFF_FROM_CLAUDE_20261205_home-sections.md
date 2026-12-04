# HOME 영역별 이동

- 작업 AI: Claude
- 작업 일시: 2026-12-05
- 기준 커밋: cb086c9
- 작업 브랜치: claude/project-thread-suklzr
- 수정 파일: `assets/js/views/home.js`, 새 `assets/css/home-deck.css`, `index.html`(home-deck.css 한 줄 · home.js ?v=), `AGENTS.md`, `CHANGELOG.md`, `WORK_STATUS.md`
- 주요 변경사항 및 목적: 사용자 요청 「HOME 은 스크롤 내리는 게 아니고 영역별로 이동」.
  - 네 영역: ① 표지(기존 구성 그대로, 한 화면 높이에 맞춤) ② 우리의 날들(D+ · 다음 100일 · 다음 주년 · 다른 기념일 2개 + 이번 주 일정 · 마지 최근 일상 링크) ③ 최근 추억 3개(기존 추억 카드) ④ 둘러보기(상단 메뉴를 읽어 만든 바로가기 칸, 아이콘은 하단 탭바 그림 재사용).
  - 이동: 휠/트랙패드 한 번 = 한 영역(관성 휠 무시), 키보드 ↑↓ · PageUp/Down · Space · Home/End, 오른쪽 점 메뉴(마우스를 올리면 영역 이름), 영역 아래 화살표. 휴대폰은 페이지 스크롤 + CSS 스크롤 스냅(손가락으로 밀면 한 영역씩 맞춰짐).
  - 페이지 스크롤을 그대로 쓰므로 주소창 · 당겨서 새로고침 · 라우터의 맨 위 이동과 충돌 없음. HOME 을 떠나면 `html.is-home-deck` 와 이벤트를 모두 정리.
  - 영역이 화면보다 길면(아주 낮은 화면) 그 영역 끝까지는 평소처럼 스크롤한 뒤 다음 영역으로 넘어감.
  - 예전 표지의 「이번 주 일정 알림」(닫기 ×, localStorage `jj.weekNote.hidden`)은 ② 영역의 고정 카드로 바뀜 — 닫기 없음.
- 테스트 결과: 로컬 `?preview` · Playwright — PC 1440×900 · 1280×720 · 1100×800, iPhone 13 · iPhone SE. 영역 높이 = 헤더 아래 한 화면(SE 는 ②③이 조금 길어 영역 안에서 스크롤). 휠 연속 30번 → 한 영역만 이동, 한 칸 휠 · PageDown · ArrowDown · Home · End 정상, 다른 메뉴로 이동하면 스냅 해제 확인. `scripts/check.sh` 통과.
- 미완료 작업: 실제 로그인 후 사진 · 일정이 들어간 화면 확인(준호 담당). 실제 아이폰 Safari 에서 손가락 넘김 느낌 확인.
- 주의사항: 새 메뉴는 index.html 의 `.site-nav` 에 넣으면 둘러보기에 저절로 나타남. 한 줄 소개는 home.js 의 `MENU_DESC`(data-nav 앞부분 → 문구). 메뉴 그림은 하단 탭바에 같은 주소가 있을 때만(없으면 화살표).
- 함께 고친 것: 일기장 PR(#126)이 모바일 하단 탭바에 열 번째 칸을 넣어 「조안코안」이 둘째 줄로 밀리던 것 → `calm.css` 의 `nav.tabbar` 칸 수를 10 으로. 맛집탐방은 탭바에 없어 둘러보기 그림을 `MENU_ART` 에 따로 둠.
- 병합 · 배포: 사용자 요청(「다되면 배포해」)으로 #125 → #126 → #127 → #128 순서로 병합, 사이트 버전은 하나로 **v3.0**. 공통 파일 충돌(index.html ?v= · router.js · cloud.js · Code.gs settings 줄 · CHANGELOG · WORK_STATUS)은 모두 합침.
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
