# C. STUDIO 일정 연동 — Memoire 쪽 (v6.15.0 · 2026-12-23 · Claude)

- 서버 `studioLink`(관리자 화면) · `studioSync`(C. STUDIO 가 연결 키로 부름): `apps-script/Code.gs`. 키는 해시만 스크립트 속성 `STUDIO_LINK` 에.
- 화면: 관리자 › C. STUDIO 연동 `views/admin-studio.js`, 일정 상세에서 `cs-` 일정은 보기만(`events.js` 의 `fromStudio`).
- 규격은 `docs/STUDIO_LINK.md`. C. STUDIO 쪽은 아직 만들지 않음(다른 프로젝트).
- 확인: `node scripts/test-studio-link.js`, 가짜 응답으로 화면 확인. 실제 로그인 · 서버 확인은 배포 뒤 사용자.
- 서버(Apps Script) 재배포 필요: 예 (deploy.yml 이 처리)
