# 심야 승강기: 붉은 비상등 · 얼굴이 안 보이는 주민 (화면팀 14)
- 브랜치 `claude/project-thread-y4kql4`, 테스트판 77f74faa 위. PR · 배포 없음.
- 새 파일 `js/red.js` · `img/who/shade.webp` · `scripts/elevator/shade.py`. 고친 곳: stage.js(`st.red`), game.js(부르는 곳), data.js(`tell` · `looks`), body.js · rig.js(shade 한 줄씩), index.html.
- 켜는 법: 빈 층 `cues` 에 `red: true`, 괴물 층에 `M:shade`. 아직 어느 층에도 넣지 않음(화면팀 9).
- 확인: 393×852 세로에서 두 장면을 끝까지 돌림(닫기 · 태움 · 깜박임 줄이기 · 덜 놀라게). 실제 휴대폰과 소리는 확인 안 함.
- 소리: 음향팀 sound.js 27판의 `cut` · `red` · `palm` 을 순간마다 부름. 27판이 없으면 예전 소리로 나옴. sound.js 와 audio/ 는 화면팀 1이 넣음.
- 얼굴이 안 보이는 주민(shade)은 새 그림 296을 기다리는 중이라 그림 파일과 `looks` 이름을 빼 둠. 켜는 법은 README.
