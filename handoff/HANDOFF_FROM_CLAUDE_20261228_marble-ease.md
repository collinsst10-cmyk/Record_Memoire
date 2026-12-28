# CREW MARBLE 전체 점검에서 고친 것 (v8.4.1)

- 바탕: `claude/marble-play-polish`(c47eda15, 아직 배포 전). 이 PR 은 그 묶음을 포함함.
- 새 모양은 `assets/marble/css/ease.css` 한 파일(맨 마지막에 읽힘). PC 크기는 맨 아래 `min-width: 1100px` 묶음.
- 30분 경기: `economy.js` 의 `modes.HALF` · `rules-ui.js` 의 이름. 온라인은 `functions/marble` 도 배포돼야 고를 수 있음(예전 서버는 40분으로 바꿔 시작).
- 남은 시간은 `app.js` 의 `tick` 이 지금 열린 창에 붙임. 새 창을 만들면 자리를 따로 둘 필요 없음.
- 규칙 숫자는 그대로. 남은 것: 실제 두 기기 온라인 확인(준호), 캐릭터 「랜덤」 그림과 휴대폰 얼굴 자리는 그림 스레드.
