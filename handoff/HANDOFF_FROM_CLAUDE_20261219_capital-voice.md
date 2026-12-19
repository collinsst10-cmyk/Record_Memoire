# HANDOFF — CAPITAL 경기 중 음성대화 (Claude · 2026-12-19 · v6.0.4)

- 요청: 「음성대화 가능하게」 — 준호 · 조안이 경기 중 말로 대화.
- 구조: `assets/js/capital-voice.js` — 두 기기 직접 WebRTC 음성. 신호(`capital/voice/on/{키}` 켠 사람, `capital/voice/sig/{통화id}` 제안/응답 SDP 한 번씩)만 Firebase 무료 RTDB(별도 앱 이름 `memoire-voice`, 사이트 구글 토큰). 무료 STUN 만 — TURN 없음. 미리보기(연습 모드)는 BroadcastChannel.
- 화면: 경기 화면 맨 위 막대(`views/capital.js` playHtml 한 줄) · 로비 머리 「둘이 음성대화 켜기」. 화면을 떠나면 `stop()`.
- 사용자 할 일: Firebase 규칙에 `voice` 추가 게시(CAPITAL_설정_안내.md 1절). 게시 전에는 「음성 연결 규칙이 아직 없어요」 안내만.
- 검증: 두 탭(BroadcastChannel) · Firebase 에뮬레이터 + 규칙(남의 키 · 엉뚱한 경로 쓰기 거절)에서 연결 · 음소거 · 끊기 · 다시 잇기 확인. 실제 두 휴대폰(아이폰 마이크 허용 · LTE) 확인은 준호 담당.
- 남은 것: 막힌 망(LTE 대칭 NAT)용 중계는 유료라 안 넣음.
