# CREW MARBLE 규칙 통합

- 통합 지시서의 확정 규칙을 엔진 · 서버 · 화면에 넣음. 규칙 · 미확정 목록 · 자동 대전 결과: `docs/marble/RULES.md`.
- 규칙 파일을 고치면 `node scripts/sync-marble.mjs`(서버 복사본), 시험 `scripts/test-marble.js` · `test-marble-chance.js` · `functions/test/marble.test.js`.
- `database.rules.json` 의 marble 읽기 자리가 `rooms/{방}/j` 로 바뀜. 아직 게시하지 않음(온라인은 꺼져 있음).
- 남은 일: 마카오 · 나머지 미확정 규칙은 사용자 답 뒤에. 캐릭터 · HOT CITY 는 claude/project-thread-ubz5z2.
