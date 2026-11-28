# 멀티 AI 협업 안정화 · 배포 오류 수정

- 작업 AI: Claude (사용자 승인: 2026-11-28 「멀티 AI 협업 안정화 및 배포 오류 방지」 지시)
- 작업 일시: 2026-11-28
- 기준 커밋: df58f12
- 작업 브랜치: claude/deploy-stabilize
- 수정 파일: `.github/workflows/deploy.yml`(ChatGPT 작성 → 수정), `scripts/deploy-apps-script.sh`(ChatGPT 작성 → 수정), 새로 `.github/workflows/check.yml` · `scripts/check.sh` · `WORK_STATUS.md` · `GEMINI.md`, `AGENTS.md`(규칙 추가, 기존 내용 삭제 없음), `CLAUDE.md`, `CHANGELOG.md`
- **이번 오류 원인**: 실행 46149763442 로그 — `clasp pull` 직후 같은 초 안에 `prepare-apps-script.mjs` 가 Code.js 를 고치자 `clasp push --force` 가 「Script is already up to date」 로 업로드를 건너뜀 → 이전 코드로 새 버전이 만들어져 응답의 release SHA 가 맞지 않음 → 검증 실패 · 롤백 · 사이트 배포 생략. (PR #8 은 Code.gs 를 바꾸지 않았는데도 매번 서버를 다시 올리고 있었음)
- **수정**:
  - 업로드 전 파일 수정 시각을 뒤로(touch), 업로드 후 **새 폴더로 다시 pull 해서 이번 SHA 가 들어 있는지 확인** — 없으면 배포 ID 를 바꾸기 전에 실패(운영 영향 없음).
  - **선택적 배포**: prepare 에서 운영 서버 응답의 `release` 커밋과 이번 커밋의 `apps-script/Code.gs` 를 비교 → 같으면 server 건너뜀(운영 서버 정상 응답 확인), pages 는 server 가 성공 또는 건너뜀일 때 배포, 서버 실패 시 사이트 배포 안 함.
  - **배포 이력**: 성공 시 `deploy-YYYYMMDD-HHMM-커밋7` 태그 + 실행 요약(Apps Script 버전).
  - 기존 유지: concurrency(`record-memoire-production`, 진행 중 취소 안 함), 서버 실패 · 사이트 실패 시 이전 서버 버전 복구, 수동 롤백 입력, CONFIG 보존, clasp 3.4.1 고정, 배포 ID · URL 그대로. Pages 는 워크플로 배포만 사용(별도 자동 경로 없음 — API 로 확인: build_type=workflow).
  - **PR 자동 검증(Check)**: JS · Code.gs 문법, Code.gs CONFIG 에 실제 이메일 · ID 없음, index.html 참조 파일 존재, 고친 JS/CSS 의 `?v=` 갱신, 워크플로 YAML 형식, 신혼여행 최초 자료(경비 합계 = 시트 총계, id 형식 · 중복, 14일).
  - **작업 현황**: `WORK_STATUS.md`. 규칙: AGENTS.md 「멀티 AI 협업 · 배포 안정화 규칙」. GEMINI.md 는 AGENTS.md 참조만.
- 테스트 결과: Check 는 이 PR 에서 실제 실행으로 확인. 배포 수정은 병합 후 실제 실행으로 확인(서버 코드 변경 없음 → 서버 건너뜀 → PR #8 사이트 배포 예상).
- 미완료 · 제약: 「주요 기능 회귀」는 문법 · 참조 · 데이터 구조 수준(브라우저 자동 테스트 도구는 추가하지 않음). 브랜치 보호(필수 검사 Check)는 병합 후 저장소 설정으로 적용.
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: main 반영 완료 (PR #9, 배포 완료)
