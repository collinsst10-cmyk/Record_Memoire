# 캐피탈 딜 디자인 개편 (v6.16.0)

- 브랜치 claude/project-thread-wy0nvl · 기준 54ad6d0 · 상태 PR 대기 · 서버 재배포 필요 없음
- 새 `assets/css/capital-lux.css`(capital-map.css 뒤) + `assets/img/capital/lux/`. 카드 앞면 · 배치 · 규칙은 그대로.
- 되돌리려면 index.html 의 capital-lux.css 한 줄과 로고 · 문장 `<img>`(views/capital.js · capital-juice.js)만 빼면 됨.
- 시험: check.sh · test-capital · test-capital-bot · test-game-boot 통과, 휴대폰 가로/세로 · 아이패드 가로 · PC 캡처. 실제 기기는 사용자 확인.
