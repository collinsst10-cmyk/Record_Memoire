# 사이트 버전 표시 (v1.0)

- 작업 AI: Claude
- 작업 일시: 2026-12-04
- 기준 커밋: b3b12b6 (origin/main)
- 작업 브랜치: claude/site-version
- 수정 파일: `assets/js/config.js`(`version: "1.0"`), `assets/js/views/admin.js`(관리 메뉴 아래 「Record Mémoire v1.0」), `assets/css/riviera.css`(`.admin-ver`), `index.html`(?v=), `AGENTS.md`(「4-1. 사이트 버전」 규칙), `WORK_STATUS.md`, `CHANGELOG.md`
- 주요 변경사항 및 목적: 사용자 요청 — 큰 변화는 v1 → v2, 작은 변화는 v1.1 → v1.2. 시작은 v1.0(조안코안 컬렉션 PR #114 까지 배포된 상태). 버전은 config.js 한 곳에만 두고 관리자 화면에 표시. 파일 캐시용 `?v=날짜` 는 그대로.
- 테스트 결과: 로컬 `?preview` PC 1200px — 관리자 화면 관리 메뉴 아래에 「Record Mémoire v1.0」 표시 확인. 모바일(가로 메뉴)에서는 메뉴 끝에 한 줄로 붙음. check.sh 통과(YAML 단계는 python 스텁).
- 미완료 작업: 없음. 다음 작업부터 AGENTS.md 「4-1」 대로 버전을 올림.
- 주의사항: 여러 AI 가 동시에 버전을 올리면 번호가 겹칠 수 있음 — 병합 직전 최신 main 의 버전을 확인.
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: main 반영 완료 (PR #116 병합, 2026-12-04 배포 성공 — 공개 사이트 config.js version 1.0 확인)
