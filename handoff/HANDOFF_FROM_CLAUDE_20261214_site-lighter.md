# HANDOFF · Claude · 2026-12-14 · 사이트 속도 · 용량 (v4.2.6)

- 브랜치 `claude/project-thread-m0krbb`, 기준 origin/main 9ba6a02. 화면 동작은 바꾸지 않음.
- 그림: `assets/travel-items/` 스티커 13장 PNG 1254px(28MB) → WebP 528px(1.4MB, 칸 44px 의 3배). `assets/img/menu/` 22장 PNG → WebP(1.2MB → 0.25MB, 크기 그대로, `VER` 3). 로고 900px → 602px(60KB → 39KB). 원본 PNG 는 git 기록에 있음.
- 서버 읽기: 로그인 때 `list` · `settings` 동시 요청, 일정이 같은 `settings` 를 또 읽지 않음, 홈 대문 사진은 1분 안에 받은 설정이면 다시 묻지 않음.
- 저장소(family · diary · gallery · wedding · eats · cafes · knit · travel): 이미 서버와 맞춘 뒤 저장만 할 때는 `…Get` 없이 `…Bulk` 하나(응답이 전체 자료). 앱 복귀 다시 읽기는 `JJ.cloud.onReturn(refresh)` — 30초 안에 또 돌아오면 건너뜀. 새 저장소도 이것을 쓸 것.
- 검증: check.sh 통과, 로컬 ?preview 에서 그림 13 + 22장 로드 · 오류 없음, 모의 서버로 저장 = 요청 1번 확인. 로그인 후 실제 동작은 준호 확인.
- 남은 제안: 첫 로드 JS 97개(압축 약 670KB) · CSS 54개(약 190KB)를 메뉴를 열 때 불러오도록 나누면 더 줄지만 index.html · router.js 구조 변경이라 하지 않음.
