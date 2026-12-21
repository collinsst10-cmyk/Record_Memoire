# CAPITAL 장기전 도시 7종 제한 · 매각 (v6.7.1)

- 작업 AI: Claude
- 작업 일시: 2026-12-21
- 기준 커밋: origin/main 49bdac2 (v6.7.0)
- 작업 브랜치: claude/capital-city-limit
- 수정 파일: `assets/js/capital-core.js`(+ `apps-script/Code.gs` · `functions/capital-core.js` 복사본), `assets/js/views/capital.js`, `assets/css/capital-map.css`(1줄), `scripts/test-capital.js`, `docs/CAPITAL_RULES.md`, `index.html`(?v=), `assets/js/config.js`(6.7.1)
- 주요 변경사항 및 목적 (사용자 2026-12-21 「7종으로 제한하자」 · 넘치는 카드는 「1번으로 하자」):
  - 장기전만: 한 사람 앞 도시(색) 7종(`RULES.cityMax`). 손에서 놓을 때(부동산 · 와일드 · 와일드 색 바꾸기)만 막음.
  - 매각 명령 `sell`: 행동 1번, 내 미완성 도시 하나를 통째로 은행에(카드 가치만큼). 완성 세트 불가.
  - 강탈 · 맞교환 · 지불 · 경매로 받은 8종째 카드는 받는 사람 손패로(`receive`). 8종째 세트 매수 = 카드 손패 · 건물 은행.
  - 놓을 곳 없는 부동산 · 와일드는 은행에 넣을 수 있음(사용자가 고른 「1번」 설명 「나중에 은행에 넣거나」).
  - 화면: 손패 선택지에서 8종째 색은 빠지고(놓을 곳이 없으면 은행만 + 안내 한 줄), 내 판 카드를 크게 볼 때 내 차례 · 미완성 도시면 왼쪽 위 「매각」 단추 → 금화 선택으로 확정. 기록 문구 `sell` · `toHand`.
- 테스트 결과: `node scripts/test-capital.js` 48개 통과(새 2개), `functions/test/judge.test.js` 8개, `scripts/check.sh` 통과. 브라우저 화면은 이 환경에 브라우저가 없어 직접 보지 못함 — 미리보기 둘러보기 판은 기본전이라 매각 단추가 안 보임.
- 미완료 작업: 실기기 확인(준호 담당).
- 주의사항: 기본전(classic)은 그대로. 이미 8종 이상인 예전 장기전 판도 새로 놓을 때만 막힘.
- 서버(Apps Script) 재배포 필요: 예 (Apps Script · Functions)
- 인수인계 상태: 브랜치 푸시 (PR · 병합 · 배포는 사용자 「배포」 후)
