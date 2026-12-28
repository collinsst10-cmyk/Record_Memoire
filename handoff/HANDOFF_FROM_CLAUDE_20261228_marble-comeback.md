# CREW MARBLE v8.4.0 — 추격전 · 올인 · 소리 · 게임 방법 · 새 디자인 (2026-12-28, claude/marble-comeback-sights)

- 담긴 것: PR #365(내 랜드마크 통행료 2배) + 추격전 + 마카오 올인 + 효과음 전체 + 게임 방법 · 명장면 · 땅 알아서 고르기 + 디자인(claude/marble-enamel-board).
- 규칙이 바뀌므로 functions/marble 도 같이 배포됨(`node scripts/sync-marble.mjs`). 진행 중인 온라인 방은 시작할 때의 숫자를 그대로 씀(pack.js).
- 소리: 주사위 · 건물(`dice-*` · `build` · `landmark` · `drop` · `pop`)은 예전 파일 그대로(사용자 확정), 나머지 40가지는 새 소리로 확정(2026-12-28). 굽기 `sound.py` 의 `AS_IS` · `SFX` · `MIX`.
- 진행자 목소리는 자리만 있음: `audio/voice/cry-이름.mp3` 를 넣고 `sound.js` 의 `CRIES` 에 이름을 적으면 켜짐. 대사는 docs/marble/SOUND.md.
- `s.hi` 는 결과 명장면용 기록. 예전 판에는 없어도 됨.
- 남은 일: 직업 넷 더하기(claude/marble-jobs), 실제 휴대폰에서 소리 · 화면 확인.
