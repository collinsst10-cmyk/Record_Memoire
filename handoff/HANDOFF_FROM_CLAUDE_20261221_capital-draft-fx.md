# CAPITAL 장기전 드로우 3장 중 2장 고르기 연출 (v6.7.4)

- 작업 AI: Claude
- 작업 일시: 2026-12-21
- 기준 커밋: origin/main e1e85ae (v6.7.3)
- 작업 브랜치: claude/capital-draft-fx
- 수정 파일: `assets/js/views/capital.js`, `assets/css/capital-map.css`(맨 아래 블록), `index.html`(?v=), `assets/js/config.js`(version), `WORK_STATUS.md`, `CHANGELOG.md`
- 주요 변경사항 및 목적 (사용자 2026-12-21 「드로우할 때 카드 3장이 나오고 2장 선택인데 이펙트가 있음 좋겠다」):
  - 고르기 창(`draftHtml`, pending.kind `draft`)에 `is-draft` 클래스 — 시작 부동산 고르기(`opening`)는 그대로.
  - `draftIn()`: 고르기 창이 보이는 순간(중앙은행 회수 화면 · 단계 전환 글자가 끝난 뒤) 덱에서 한 장씩 날아와 자리에 앉음(`.cap-dealfly` 재사용, 0.15초 간격). 사용자 「날라오는 것만 해도 충분 · 날라와서 또 한 바퀴 도니깐 별로」 → 뒤집기 · 돌기 · 빛 스침 없이 앞면 그대로. 상대 화면은 뒷면 그대로 날아옴. 고르기 창마다 한 번(`S.draftInKey`).
  - 고를 때: 카드가 톡 튀어 오르며 금빛 고리가 퍼지고 체크 표시가 튀어나옴(CSS).
  - `draftOut(keep)`: 확정 누르는 순간 안 고른 카드는 흐려지며 가라앉아 사라짐(복사본), 고른 두 장의 자리를 `S.draftFrom` 에 적어 두면 `dealIn` 이 덱 대신 그 자리에서 앞면 그대로 손패로 날려 보냄(8초 안).
  - 움직임 줄임 설정이면 연출 없이 예전 그대로.
- 테스트 결과: `node --check`, `bash scripts/check.sh`, `node scripts/test-capital.js` 통과. 이 작업 환경에는 브라우저가 없어 연출만 따로 만든 미리보기 페이지로 확인.
- 미완료 작업: 없음. 배포는 사용자 「배포」 후.
- 주의사항: 없음
- 서버(Apps Script) 재배포 필요: 아니오 (화면만)
- 인수인계 상태: 브랜치 푸시 (PR · 병합 · 배포 대기)
