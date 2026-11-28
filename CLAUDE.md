# CLAUDE.md

공통 개발 지침은 AGENTS.md 를 따릅니다 (모든 AI 공통 · 최상위 지침).

@AGENTS.md

## Claude 작업 방식 (요약)

- 작업 전 최신 `origin/main` 확인 → `claude/작업명` 브랜치 → PR 로 통합. main 직접 커밋 · 강제 푸시 금지.
- 작업 후 `handoff/HANDOFF_FROM_CLAUDE_YYYYMMDD_작업명.md` 작성 (양식: `handoff/README.md`) + `CHANGELOG.md` 에 한 줄 기록.
- 실제 구글 로그인 확인은 사용자가 직접 함. 로컬 `?preview` 로만 확인.
