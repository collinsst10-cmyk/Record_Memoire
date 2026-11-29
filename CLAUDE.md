# CLAUDE.md

공통 개발 지침은 AGENTS.md 를 따릅니다 (모든 AI 공통 · 최상위 지침).

@AGENTS.md

## Claude 작업 방식 (요약)

- 작업 전 최신 `origin/main` 확인 → `claude/작업명` 브랜치 → PR(제목 `[Claude] …`, 라벨 `by:claude`)로 통합. 커밋 첫 줄은 `[Claude] …`. main 직접 커밋 · 강제 푸시 금지.
- 협업 상대는 ChatGPT. ChatGPT 작업은 되돌리거나 고치지 않음 (AGENTS.md 「작업자 구분」).
- 작업 전 `WORK_STATUS.md` 에 범위 등록, PR 은 「Check」 통과 후 병합, 배포는 deploy.yml 하나로만 (AGENTS.md 「멀티 AI 협업 · 배포 안정화 규칙」).
- 작업 후 `handoff/HANDOFF_FROM_CLAUDE_YYYYMMDD_작업명.md` 작성 (양식: `handoff/README.md`) + `CHANGELOG.md` 에 한 줄 기록.
- 실제 구글 로그인 확인은 사용자가 직접 함. 로컬 `?preview` 로만 확인.
- 앱 전체 PC 버전 완성까지 데스크톱을 기준으로 개발·검증한다. 모바일 설계·최적화·테스트는 이후 별도 단계에서 진행하고 기존 모바일 대응 코드는 유지한다.
