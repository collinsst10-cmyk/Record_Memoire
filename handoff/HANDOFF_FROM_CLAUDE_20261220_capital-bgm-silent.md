# CAPITAL 배경음악: 아이폰 무음 모드에서도 들리게 (v6.3.4)

- 사용자 「노래 안들리는데」(캡처에 무음 모드 표시). 웹 소리는 무음 스위치에 막힘.
- `capital-sound.js` `session()`: 배경음악이 켜진 동안 `navigator.audioSession.type = "playback"`(iOS 17+), 끄면 `auto`. 음성대화의 `play-and-record` 는 건드리지 않음.
- 실제 아이폰 확인은 사용자 몫(여기서는 문법 · 로컬 미리보기 오류 없음만 확인).
