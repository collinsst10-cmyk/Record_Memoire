# JOANCOAN Batch 02 — 칸 세기 음성 제어 (v3.37)

- 작업 AI: Claude · 2026-12-08 · 기준 커밋 ea01ddf · 브랜치 claude/project-thread-5qel7x
- 수정 파일: 새 `assets/js/knit-voice.js` · `scripts/test-knit-voice.js`, `knit-count.js`(음성 부분 교체 · `act(이름, dry)` · 설정 › 음성), `joancoan-count.css`(마이크 상태 · 음성 설정), `index.html` · `config.js`, SKILL.md 6-1, AGENTS.md 한 줄
- 테스트: `node scripts/test-knit-voice.js` 61개 통과. Chromium + 가짜 인식기로 칸 세기 창에서 완료 · 중복 · 신뢰도 0 · 취소 · 대화 무시 · 터치+음성 겹침 · 확대(UI 크기 그대로) · 다시 연결 · 길게 누르기 · 테스트 모드(단 그대로) · 사용자 문장 · 기능 끄기 · 권한 거부(재시도 없음) · 듣기 그만 · 백그라운드(꺼지고 돌아와도 안 켜짐) 확인. 격자 시험 그대로(16/16, 10/12 — 원래 한계).
- 미검증(실기기): iPad Safari · 홈 화면 앱에서 인식 지원 여부, 다시 연결 시 사용자 동작 없이 `start()` 가 되는지, continuous 가 실제로 유지되는지, confidence 값(0 인지), PDF 와 함께 쓸 때 메모리. 설정 › 음성의 상태 칸에 그대로 보이니 그 값으로 판단.
- Batch 03: `ENGINES` 에 엔진 추가 · 설정의 `kws` · `speaker` 칸 사용(SKILL.md 6-1).
- PR #168(v3.36 위 줄)을 병합해 둠 — #168 먼저 병합
- 서버 재배포: 아니오 · 상태: PR 대기
