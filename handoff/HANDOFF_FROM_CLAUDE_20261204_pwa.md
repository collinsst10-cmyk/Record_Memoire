# 홈 화면 앱(PWA) 설치

- 작업 AI: Claude
- 작업 일시: 2026-12-04
- 기준 커밋: 27b5032 (origin/main)
- 작업 브랜치: claude/pwa
- 수정 파일: 새 `assets/manifest.webmanifest` · `assets/img/pwa/`(icon-192 · icon-512 · apple-touch-icon PNG, README) · `assets/img/brand/app-icon-jj-source.webp`(사용자 원본 보관), `index.html`(head 에 manifest · apple-touch-icon · 앱 메타 태그)
- 주요 변경사항 및 목적: 사용자 요청 — 웹사이트에 들어가지 않고 폰 홈 화면에 앱으로 설치. 아이콘은 사용자가 준 JJ 그림(크림 배경 · 네이비)을 줄이기만 함. 이름 Record Mémoire / 홈 화면 글자 Record JJ, 주소창 없이(standalone) 열림.
- 서비스 워커는 넣지 않음: deploy.yml 이 `index.html` · `assets/` 만 게시해서 루트(`/Record_Memoire/sw.js`)에 둘 수 없음. 크롬(안드로이드)과 아이폰 모두 설치에는 필요 없음. 오프라인 사용 · 「설치」 버튼(beforeinstallprompt) 안내가 필요해지면 deploy.yml 수정(사용자 승인)이 먼저.
- 테스트 결과: 로컬(localhost) — manifest 가 application/manifest+json 으로 읽히고 아이콘 3개(192 · 512 · 180) 모두 열림, start_url · scope 가 사이트 첫 화면. check.sh 통과(YAML 단계는 python 스텁 — GitHub Check 에서 확인).
- 미완료 작업 (준호 확인): 배포 후 실제 폰에서 설치 — 안드로이드 크롬 메뉴 「앱 설치/홈 화면에 추가」, 아이폰 Safari 공유 → 「홈 화면에 추가」. 홈 화면 앱에서 구글 로그인 팝업이 정상인지(아이폰 홈 화면 앱은 Safari 와 로그인 저장이 따로라 처음 한 번 다시 로그인).
- 주의사항: 아이콘을 바꾸면 `?v=` 를 바꿀 것, 이미 설치한 폰은 다시 추가해야 바뀔 수 있음.
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: main 반영 완료 (PR #112, 배포 3c7e416 — 공개 사이트에서 manifest · 아이콘 200 확인)
