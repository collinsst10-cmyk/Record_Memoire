# CREW MARBLE 우주맵 「태양계 탐험」 시험판
- 브랜치 `claude/space-map`. 병합 · 배포하지 않음(사용자의 「배포」를 기다림). 규칙은 `docs/marble/RULES.md` 의 우주맵 절.
- 새 파일 `js/space.js`(규칙, `functions/marble` 로 복사됨) · `js/space-ui.js` · `css/space.css` · `scripts/test-marble-space.js`. 나머지는 맵 이름이 space 일 때만 타는 몇 줄씩.
- 내보내기 전: `maps.js` 의 `test: true` 지우기, 온라인 함수 배포, 버전 · 업데이트 소식, 게임 방법(guide.js) 한 쪽.
- 임시 그림(코드로 그림): `cities/{천체}` 21 · `corners/` 넷 · `buildings/sp-*` · `board/sp-*` · `effects/sp-stack · sp-fly` · `ui/sp-coin`. 같은 자리에 진짜 그림을 넣으면 됨. 글꼴 `fonts/crew-bit.woff2` 는 ₿ 한 글자.
- 안 넣은 것: 핼리 혜성, 온라인, 영화 칸의 진짜 그림(지금은 `space-ui.js` 의 ART, 판과 창이 같이 씀).
- 확인: 규칙 시험 전부 통과, 세계 여행 · 용원의 자동 대전 결과가 고치기 전과 똑같음(시드 5, 3명 20판). 화면은 844×390 에서 확인, 실제 휴대폰은 못 해 봄.
