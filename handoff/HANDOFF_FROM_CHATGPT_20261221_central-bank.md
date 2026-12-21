# v6.7.1 장기전 중앙은행
- capital-core 및 서버 두 곳에 정산 전 잔액, 회수액, 공항 이용료와 서버 기준 종료 시각 제공. 경제 수치 유지.
- views/capital.js, capital-map.css, capital-sound.js, central-bank.png로 양쪽에 정산 내역과 효과음 제공. 일반 1.5초, 단계 진입 2.5초, 0이면 생략. config와 index 갱신.
- scripts/test-capital.js에서 공개 정보, 공항 분리, 선택 시간 검사. 실제 휴대폰 음향과 통신 지연은 미검증.