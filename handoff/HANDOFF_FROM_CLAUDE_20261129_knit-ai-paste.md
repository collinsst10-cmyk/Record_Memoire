# 도안 정리본 — 다른 AI 결과 붙여넣기

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: ee1f9cd
- 작업 브랜치: claude/knit-ai-paste
- 수정 파일: `assets/js/knit-doc.js`(prompt · adopt), `assets/js/views/knit-patterns.js`, `assets/css/knit-patterns.css`, `index.html`(?v=), `도안AI_설정_안내.md`
- 주요 변경사항 및 목적: 무료 API 키가 등록되지 않아 AI 정리가 안 됨 → 키 없이도 쓸 수 있게
  - 「AI 결과 붙여넣기」: 지시문 복사 → ChatGPT · Gemini 등에 도안과 함께 → 결과(글 · 파일)를 넣음. 자동 정리와 같은 검사(모양 정리 · 쪽 범위 · 숫자 대조)를 거치고, 이미 정리본이 있으면 따로 둠
  - 키가 없을 때 화면에 등록 방법을 펼쳐 볼 수 있게
- 테스트 결과: 실제 도안(모니별스웨터 15쪽, 글자 없는 그림형)을 Claude 가 읽어 만든 결과로 넣기 · 쪽 이동 · 빈칸/잘린 결과/다른 글 오류 · 기존 정리본 유지 확인. 도안과 결과 파일은 저장소에 넣지 않음
- 미완료 작업: Gemini 자동 정리 실제 시험(키 등록 후), 로그인 후 확인(준호)
- 주의사항: 지시문은 `knit-doc.js` 의 RULES 와 Code.gs 의 `knitAiPrompt_` 두 곳 — 고칠 때 같이 고칠 것
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
