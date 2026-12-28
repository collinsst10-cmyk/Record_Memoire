# CREW MARBLE 짧은 컷신과 추격전 1등 표시

- 작업 AI: Claude
- 작업 일시: 2026-12-28
- 기준 커밋: claude/marble-enamel-board fbb0d25 (추격전 · 소리 · 디자인 묶음 위)
- 작업 브랜치: claude/marble-cutscenes
- 수정 파일: 새 `assets/marble/js/cut.js` `css/cut.css` `scripts/marble/cutfilm.cjs`, 고침 `js/app.js`(trend · olympics · chase · cutMs · 미리 받기) `js/hud.js`(is-prey) `js/tempo.js`(cut) `js/stage.js`(누르면 넘김) `js/crew-ui.js` `css/crew.css` `css/enamel.css`(예전 HOT CITY 창 · 현상금 색 지움) `index.html`
- 주요 변경사항 및 목적: 인기 여행지 · 올림픽 · 1등 추격전이 정해지는 순간의 2초짜리 장면. 게임에 있는 그림만 씀. 한 경기에서 두 번째부터는 68% 길이. 추격전 끝 알림은 0.9초
- 테스트 결과: `test-marble*.js` 여섯 개와 `sync-marble --check` 통과. 컷신은 cutfilm.cjs(게임과 같은 그리기 함수)로 667x375 · 844x390(노치 47) · 932x430 · 1440x900 · 390x844, 1:1 · 4명 · 팀전, 열 글자 이름을 눈으로 확인. 시작 · 끝 · 누르면 걷힘 · 그림을 못 받을 때 글자로 대신함은 가짜 화면에서 확인
- 미완료 작업: 실제 브라우저 · 휴대폰에서 아직 못 봄(움직임의 부드러움, 현황판의 은백색 테와 이름표 자리). 온라인 두 화면 확인 전
- 주의사항: `is-top` 은 「1위 탈환」이 쓰는 이름이라 추격전 표시는 `is-prey`. `cut.css` 는 `enamel.css` 뒤에 읽혀야 함. `film()` 은 시각만 받는 순수 함수로 둘 것(cutfilm.cjs 가 씀)
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: 진행 중 (묶음 브랜치에 합치기 대기)
