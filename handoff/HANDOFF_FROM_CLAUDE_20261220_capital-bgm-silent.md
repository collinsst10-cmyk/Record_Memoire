# CAPITAL 배경음악: 실제 녹음 + 곡 고르기 + 무음 모드 (v6.3.5, 곡 파일 대기)

- 사용자 「합성한 노래 너무 별로」 「크리스마스 노래도 · 노래 선택」 → 합성 곡 삭제, `capital-sound.js` `TRACKS`(파일 재생 · `<audio>` + WebAudio 음량) + `views/capital.js` 곡 고르기 창(`openTunes`, 음표 단추 · 톱니 메뉴) + `capital.css` `.cap-tunes`.
- 무음 모드: 음악이 켜진 동안 `navigator.audioSession.type = "playback"`(iOS 17+), 음성대화의 `play-and-record` 는 안 건드림.
- **아직 병합 금지**: `assets/audio/capital/goldberg-aria.mp3` 가 없음(위키미디어가 작업 환경 주소를 429 로 막음). 파일을 넣고 README 표 · TRACKS 를 맞춘 뒤 배포. 캐럴은 사용자가 주는 파일 또는 CC0/PD 녹음.
- 확인: check.sh, 로컬에서 임시 소리 파일로 고르기 창 동작(끄기 · 고르기 · 닫기). 실제 아이폰 소리는 사용자 몫.
