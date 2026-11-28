# WORK_STATUS — AI 작업 현황

작업을 **시작하기 전에** 아래 표에 한 줄을 추가하고, 끝나면 상태를 바꿉니다. 같은 파일 · 기능을 다른 AI 가 「진행 중」이면 사용자에게 먼저 알립니다.
(이 표만으로 충돌이 완전히 막히지는 않으니, 시작 전 `git fetch` 와 열린 PR 확인도 함께 합니다. 자세한 규칙: AGENTS.md 「멀티 AI 협업 · 배포 안정화 규칙」)

| 담당 AI | 상태 | 브랜치 | 기능 · 대상 파일 | 기준 커밋 | 충돌 가능성 | 완료 / 미완료 · 인수인계 |
| --- | --- | --- | --- | --- | --- | --- |
| Claude | 진행 중 | claude/deploy-stabilize | 협업 · 배포 안정화: `.github/workflows/deploy.yml` · `check.yml`, `scripts/deploy-apps-script.sh` · `check.sh`, AGENTS.md · WORK_STATUS.md · GEMINI.md | df58f12 | 배포 워크플로(ChatGPT 작성) 수정 — 사용자 승인 받음 | handoff/HANDOFF_FROM_CLAUDE_20261128_deploy-stabilize.md |
| Claude | 배포 대기 | (main 병합됨) | 신혼여행 계획 단계 · 국가/도시/장소 · 대표 이미지 (PR #8) | 0c321c8 | 없음 | 배포 실패(clasp) → 이번 작업으로 해결 후 배포 |
| ChatGPT | 열림 | chatgpt/multi-ai-handoff | 협업 문서 (PR #2) | — | AGENTS.md · CLAUDE.md · CHANGELOG.md 와 겹침 | 사용자 결정 대기 (Claude 는 손대지 않음) |
