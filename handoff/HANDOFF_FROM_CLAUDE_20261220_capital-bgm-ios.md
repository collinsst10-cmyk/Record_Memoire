# CAPITAL 배경음악 아이폰에서 안 들림 고침 (v6.3.6)

- 사용자 「노래안들려」(v6.3.5 배포 직후, 음성대화 대기 중 캡처). 원인 추정: WebAudio 경유(MediaElementSource) + pointerdown · setTimeout 안의 play() 를 아이폰이 막음, 원본이 조용함(평균 -30dB).
- `capital-sound.js`: 배경음악 = 그냥 `<audio>`(loop), click · touchend · keydown 처리 안에서 바로 play(), 곡 고르기도 누른 순간 바로. `bgm.playing()` 추가.
- `goldberg-aria.mp3` 를 -18 LUFS 로 다시 만듦(평균 -21dB).
- 확인: 자동재생 허용 없는 Chromium 에서 터치 → 재생, 끄기 · 다시 고르기. 실제 아이폰은 사용자 몫. 음성대화 중에는 iOS 가 소리를 수화기 쪽으로 돌릴 수 있음(미확인).
