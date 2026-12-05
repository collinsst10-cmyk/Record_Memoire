# 「우리의 이야기」 → 앨범 (v3.22)

- 작업 AI: Claude
- 작업 일시: 2026-12-05
- 기준 커밋: 090ad39
- 작업 브랜치: claude/project-thread-i5gcdc
- 수정 파일: 새 `assets/js/gallery.js` · `assets/css/gallery.css`, `assets/js/views/story.js`(앨범 화면으로 교체), `router.js`(`/story/:id`), `cloud.js`(`JJ.gallery.attachCloud` 한 줄), `menu-tabs.js`(탭 이름 「앨범」), `views/home.js`(표지 링크 글자), `index.html`(메뉴 이름 · 로드 · ?v=), `apps-script/Code.gs`(gallery 구역 · settings 의 `galleryVersion: 1` · `galleryGet` / `galleryBulk` · 사진등록 보관함의 쓰임 찾기에 앨범 추가), `config.js`(v3.22), `AGENTS.md`
- 주요 변경사항 및 목적: 사용자 요청 「우리의 이야기는 그냥 앨범으로 바꾸자. 사진 찍은 거 올릴 수 있게. 모바일에서 앨범 골라서 볼 수 있게」
  - `#story` = 앨범 고르기(영역 ① 앨범 카드 ② 최근에 올린 사진), `#story/앨범id` = 앨범 하나(위 가로 앨범 고르기 줄 + 사진 격자, 휴대폰 3칸)
  - 크게 보기: 옆으로 밀어 넘김(PC 는 ← → 단추 · 키보드), 한 줄 설명, 대표 사진 정하기, 두 번 눌러 삭제
  - 앨범 만들기 · 이름 고치기 · 삭제(사진도 함께, 드라이브 휴지통 30일) — 팝업은 `JJ.knitUI.dialogKit`
  - 저장: 드라이브 `gallery.json` { albums, photos } — 사진 한 장 = 항목 하나, 바뀐 항목만 저장(잠금 안에서). 서버가 옛 버전이면 올리기를 막고 안내
  - 사진: `JJ.cloud.uploadPhoto(file, 480)` → `hydrate`. 촬영일은 EXIF(`JJ.photoBox.takenAt`), 없으면 「올린 사진」으로 표시만
  - 예전 이야기 화면은 따로 저장한 데이터가 없던 화면(추억 · 기념일 모음) — 그 자료는 #memories · #albums · 관리자 › D-Day 에 그대로
- 테스트 결과: 로컬 `?preview`(390×844 · 1440×900) — 앨범 만들기 → 사진 2장 올리기 → 크게 보기 밀어 넘기기 → 설명 저장 → 사진 삭제 → 앨범 삭제까지 확인, 페이지 오류 없음. `scripts/check.sh` 통과. 캡처: 프로젝트 파일 `album/`
- 미완료 작업: 실제 로그인 후 드라이브 저장 확인(준호 담당). 여러 장을 한 번에 올리면 사진마다 서버 저장 요청이 하나씩 나감(순서대로 처리) — 느리면 묶어 보내기로 개선 가능
- 주의사항: 예시 앨범을 넣지 말 것. 탭 이름은 「앨범」, 주소 · nav 키 `story` 는 그대로(메뉴 · 탭바 선택 표시가 이 키를 씀)
- 서버(Apps Script) 재배포 필요: 예 (deploy.yml 이 Code.gs 변경을 반영)
- 인수인계 상태: PR 대기
