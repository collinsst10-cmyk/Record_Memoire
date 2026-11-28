# handoff/ — AI 작업 인수인계

ChatGPT · Claude · Gemini 가 서로의 작업을 이어받기 위한 문서를 둡니다.
작업 하나가 끝날 때마다 문서 하나를 추가하고, `CHANGELOG.md` 에도 한 줄 기록합니다.

**파일 이름**: `HANDOFF_FROM_<AI>_YYYYMMDD_작업명.md`
(예: `HANDOFF_FROM_CLAUDE_20261128_collab-scaffold.md`, `HANDOFF_FROM_GEMINI_20261201_album-edit.md`)

## 양식

```markdown
# 작업명

- 작업 AI:
- 작업 일시:
- 기준 커밋: (작업을 시작한 main 커밋)
- 작업 브랜치:
- 수정 파일:
- 주요 변경사항 및 목적:
- 테스트 결과: (데스크톱 / 모바일 375~1280px)
- 미완료 작업:
- 주의사항:
- 서버(Apps Script) 재배포 필요: 예 / 아니오
- 인수인계 상태: 진행 중 / PR 대기 / main 반영 완료
```

이미 반영된 작업은 상태만 「main 반영 완료」로 바꾸고 문서는 지우지 않습니다.
