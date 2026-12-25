# CREW MARBLE 찬스카드 37장 적용 (Claude · claude/marble-chance-full)
- #288(팀전) 위. 임시 10장(`TEST` · 면제권 · `deck` 옵션 · `?cards=draft`)을 없애고 24종 37장과 모든 효과를 켬. 저장 형식 `v: 5`(옛 저장판은 이어 하지 않음).
- 규칙 · 감소 순서 · 자동 대전 비교는 `docs/marble/CHANCE.md`. 「확인 필요」 두 가지(전염병 만료 · 감소 겹침)는 사용자 답 대기.
- `engine.js` 의 `swap` · `transfer(paid)` · `sellValue` 는 규칙 스레드(6절 자산 평가)의 같은 이름 함수가 들어오면 그쪽을 씀. `s.x2` 는 붙이는 카드가 없어졌지만 화면 파일에 남아 있음.
- 확인하지 않은 것: 실제 휴대폰, 온라인 대전.
