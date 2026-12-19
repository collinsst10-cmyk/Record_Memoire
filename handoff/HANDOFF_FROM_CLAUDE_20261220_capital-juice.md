# Claude → 다음 작업자 · CAPITAL 손맛 층 (v6.2)

- 사용자 「전반적으로 카드게임 개선 · 게임적인 요소 살려 · 재밌게 · UIUX 다듬고」. 다른 스레드가 맡은 곳(한 화면 맞춤 · 지불 · 방어 창 · 고르기 창 · 로비 · 푸시)은 안 건드림.
- 새 `capital-juice.js` · `capital-juice.css`: 감정 표현(내 얼굴 누름 → 말 8개 → 말풍선), 내 차례 · 세트 완성 띠, 은행 · 지불 +$/−$ 숫자와 동전, 승패 화면(VICTORY/DEFEAT · 메달 · 이 판 숫자 · 연승 · 한 판 더). 저장 없음.
- 서버: `capital-core.js` 명령 `emote`(RULES.emotes 8 · emoteGapMs) — 버전(ver)을 올리지 않고 이벤트만. Code.gs 복사본 갱신 → **Apps Script 배포 필요**(배포 전에는 말이 상대에게 안 감, 나머지는 됨).
- 확인: check.sh · test-capital 30개, `?preview#play--demo` 캡처 /mnt/project-files/capital/v6.2/. 두 기기 실제 확인은 준호.
- 추가(사용자 「극적 효과 더」): 선공 대결(VS) · 내 차례 금빛 숨 · 10초 남으면 가장자리 심장 박동 · MATCH POINT(세트 점 · 얼굴 테두리) · 큰 지불 흔들림 · 승부 난 순간 번쩍(「3 SETS」) 뒤 승패 화면. 방어 화면 · 메달 효과 · 액션 카드 발동 효과는 고도화 스레드 몫이라 안 넣음.
