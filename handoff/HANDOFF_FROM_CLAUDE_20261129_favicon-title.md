# 파비콘 · 브라우저 탭 제목

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: a38a644
- 작업 브랜치: claude/favicon-title
- 수정 파일: 새 `assets/img/favicon/`(PNG 16·32·48, ICO, README) · `assets/img/brand/app-icon-source.webp`(원본 보관), `index.html`, `assets/js/config.js` · `router.js`, `assets/js/views/` home · schedule · record · maji · admin, `scripts/build-artifact.sh`
- 주요 변경사항 및 목적 (사용자 요청):
  - 공식 파비콘(추억 기록장): 투명 여백 제거 · 정사각형 · 색과 디자인 그대로. 한 페이지(해시 라우터) 앱이라 `index.html` 한 곳으로 모든 메뉴에 적용. 상대 경로 + `?v=` 로 GitHub Pages 하위 주소 · 캐시 대응
  - 사이트 이름 `Record JJ` → `Record Mémoire`, 탭 제목은 모든 화면에서 「메뉴 — Record Mémoire」 (홈 예외 `fullTitle` 삭제). 관리자 · 마지 · 여행 계획은 하위 메뉴에서도 상위 메뉴 이름
  - 탭 제목만 바꿈: 일정 → 일정 관리, 새로운 추억 기록하기 → 추억 기록, Dear, Maji → 마지, D-Day 관리 · 관리자 → 관리자. 화면 메뉴 글자는 그대로
  - 마지는 ChatGPT 작업 화면이며 탭 제목 글자 하나만 바꿈 (전체 메뉴 일관 적용 요청)
- 그대로 둔 것: 구글 드라이브 폴더 이름 「Record JJ」(실제 저장 위치)와 관련 안내 문구, 서버 코드
- 테스트 결과: 로컬 `?preview` PC — 19개 주소의 탭 제목, 아이콘 4개 응답과 크기, 새로고침 · 뒤로 가기 유지, 콘솔 오류 없음
- 미완료 작업: 운영 사이트 로그인 후 확인(준호 담당)
- 주의사항: 파비콘을 바꾸면 `index.html` 의 파비콘 `?v=` 도 바꿀 것
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
