# CAPITAL v6.7.0
- assets/js/capital-core.js 규칙 변경 및 scripts/sync-capital.mjs로 functions와 Apps Script 동기화. 기존 게임은 economy.draft와 birthdayDraw가 없어 종전 규칙 유지.
- 장기전 새 판은 서로 다른 세 종류 공개 후 후공부터 한 장씩 배치. 5장 지급 후 3장 중 두 장 확정. 15초 경과 시 앞에서 자동 선택. 일반 드로우 외 빈손·추가 드로우 예외 유지.
- 147장 유지. 기습 6, 교환 5, 강제 매입 3, 거부 4, 보험 3, 추가 드로우 12. 세트당 한 장 감소 및 완성 임대료 유지. 다른 5색 승리. 호황 합계 3, 과열 합계 6 또는 개인 4. 채권 5/6/7. 두 모드 모두 생일 방어 실패 시 한 장 추가. 최종 무드로우 라운드 예외.
- views/capital.js 및 capital-map.css에 선택 화면, 차감액, 매치포인트, 가로 잠금 요청과 해제. config.js, index.html 갱신.
- scripts/test-capital.js 모의 경기와 선택 비공개·시간 만료·생일·기존 방 검사. 로컬은 미디어 파일 검사 제외. 서버 judge 8건, Chromium 터치 3개 해상도, 회전 API 모의 확인. 실제 기기 회전과 로그인 대전은 미확인.
