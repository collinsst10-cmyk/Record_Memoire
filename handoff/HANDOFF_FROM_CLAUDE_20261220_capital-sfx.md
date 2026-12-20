# CAPITAL 효과음 = 실제 녹음 (v6.3.9)

- 사용자 「효과음들 넣을 수 있나? 카드 낼때라던지. 게임 전문가 관점에서」 + 합성 소리를 싫어함 → Kenney 효과음 묶음(CC0)에서 35개를 골라 다듬어 `assets/audio/capital/sfx/*.mp3`(앞뒤 무음 자름 · 최고점 -1dB · 모노 96k, 합계 약 300KB). 출처 표는 `assets/audio/capital/README.md`.
- `capital-sound.js` 효과음 부분: 파일을 WebAudio 로 미리 읽어(첫 터치 때) 겹쳐 재생, 여러 녹음 중 하나 + 높이 ±5%, 같은 소리 70ms 안 중복 막음, 상대가 한 일은 `far` 버스(작게 · 저역 통과). 파일을 못 읽으면 예전 합성음. 이름 → 소리는 `REC`, 이벤트 → 이름은 `onFx`.
- `views/capital.js`: 카드를 놓은 순간 `release`(휙) → 판에 닿을 때 place/pak/papak(상대는 far), 세트 완성 소리는 내 세트만(상대는 손맛 층 warn), 턴 종료 명판이 뒤집힐 때 내 차례 `turn`(나무 쿵 + 띵) · 상대 차례 `plaque`. `onFx` 의 turn 소리는 뺌(명판이 냄).
- 아이폰: pointerdown 외에 touchend · click 에서도 깨우고 빈 소리 한 번. 무음 스위치는 배경음악이 켜져 있으면(playback) 들리고, 꺼져 있으면 따름 — 세션 코드는 안 바꿈.
- 확인: check.sh 통과, 로컬 크로미움에서 35개 파일 200 · 디코드 · 소리 이름 29개 재생 오류 없음. 귀로 들은 확인과 실제 아이폰은 사용자 몫. 들어 보기 파일 /mnt/project-files/capital/v6.3.9/효과음-들어보기.mp3.
