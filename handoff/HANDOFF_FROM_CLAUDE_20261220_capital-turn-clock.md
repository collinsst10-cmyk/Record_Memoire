# HANDOFF · Claude · 2026-12-20 · CAPITAL 차례 시계 (v6.4.1)

- 요청: 「시간이 흐르는 거 텍스트로만 표현 · 게임 느낌 나게」.
- 변경: 턴 종료 명판 위 「45초」 글자 → 황동 회중시계(`DIAL` SVG: 금빛 호가 바늘을 따라 줄어듦, 상대 차례 은색, 마지막 10초 붉게 + 숫자가 초마다 톡). 마지막 20초(`FUSE_MS`)는 명판 왼쪽 도화선이 위에서 아래로 타들어 감(불똥). 공격 · 지불로 멈추면 흐리게.
- 파일: `views/capital.js`(DIAL · fuse 마크업 · turnClock 100ms), `capital-map.css`(턴 종료 블록 아래 「차례 시계」), 그림 · 서버 · 규칙 변경 없음.
- 확인: `#play--demo` 에서 turn.deadline 을 넣어 캡처(project files capital/v6.4.1/). 실제 기기 검증은 사용자.
