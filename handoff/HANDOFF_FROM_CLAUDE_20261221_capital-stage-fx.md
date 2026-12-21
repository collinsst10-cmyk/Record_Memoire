# CAPITAL 장기전 단계 전환 연출 · 단계별 판 빛 (v6.7.2)

- 작업 AI: Claude
- 작업 일시: 2026-12-21
- 기준 커밋: origin/main 14f9c2f (v6.7.1)
- 작업 브랜치: claude/capital-stage-fx
- 수정 파일: `assets/js/views/capital.js`, `assets/css/capital-map.css`(맨 아래 블록), `index.html`(?v=), `assets/js/config.js`(version), `WORK_STATUS.md`, `CHANGELOG.md`
- 주요 변경사항 및 목적 (사용자 2026-12-21 「성장기-호황기-과열기로 넘어갈 때 전환 이펙트 · 단계 올라갈수록 게임판이 어느 정도 변화」, 제안안 「이대로 진행」):
  - 전환 연출 `stageFx(stage)`: 로그의 `stage` 이벤트를 받으면 `S.stageQ` 에 담아 두고, 중앙은행 회수 화면(`showReserve`, ChatGPT v6.7.1)이 떠 있으면 그 화면이 끝난 뒤(`draw` 끝) 띄움. 판이 살짝 어두워지고 가운데 「Ⅱ 호황기」/「Ⅲ 과열기」가 크게 떴다 사라짐(약 2.1초, 줄임 모드 1.6초). `.cap-stagefx` 는 `pointer-events:none` 이라 누르기를 막지 않음. 두 사람 화면 모두(같은 로그). 처음 들어오거나 새로 고침하면 연출 없이 현재 단계 빛만.
  - 판 빛 `data-tone`(= 지금 보여 주는 단계, 전환 글자가 뜬 0.5초 뒤 새 단계로): 판(`.cap-tbl`) 안에 `.cap-tbl__aura` 한 층(장기전에만). 성장기 = 지금 판 그대로(빛 없음). 호황기 = 가장자리 금빛 · 위아래 따뜻한 조명 · 7초마다 빛 스침. 과열기 = 붉은 가장자리 · 붉은 테두리 그늘 · 2.6초 맥박. 움직임 줄임 설정이면 정지 빛만.
  - 회수 화면 · 기존 `data-stage` 황동 색 · 단계 알림 띠(flash)는 그대로. 카드 · 버튼 배치 그대로. 기본전은 층이 없음.
- 테스트 결과: `node --check`, `bash scripts/check.sh`, `node scripts/test-capital.js` 통과. 이 작업 환경에는 브라우저가 없어 실제 화면 확인은 판 배경만 따로 만든 미리보기 페이지로 함.
- 미완료 작업: 없음. 배포는 사용자 「배포」 후.
- 주의사항: 장기전 부동산 7종 제한 스레드와 `views/capital.js` · `config.js` · `index.html` ?v= 가 겹칠 수 있음 — 병합 직전 최신 main 의 버전보다 하나 큰 번호로.
- 서버(Apps Script) 재배포 필요: 아니오 (화면만)
- 인수인계 상태: 브랜치 푸시 (PR · 병합 · 배포 대기)
