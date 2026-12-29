# CREW MARBLE 아나운서 목소리 (2026-12-28, v8.5.2)

- 주사위 합 2~12 를 힘찬 캐스터 목소리로 바꾸고, 더블이면 숫자 바로 뒤 「더블!」(`sound.js` 의 `count` → `cry("double")`). 후보 파일과 만든 도구는 프로젝트 파일 `crew-marble/sound/announcer/`.
- 새 효과음: 지진의 땅 흔들림 `quake`, 비행접시 `ufo` · `ufo-off`. 올림픽 소리는 불꽃이 터지는 때에 맞춤. 강제 매각 · 환급 돈이 닿는 소리.
- v8.5.5: 통행료가 줄 때 · 점술가가 카드 두 장을 펼칠 때 소리를 더함. 지진 · 외계인 · 마카오 · 파산 · 승리 · 초읽기까지 소리가 나는 것을 확인함(귀로 듣는 확인은 사용자).
- v8.5.10(2026-12-29): 사용자 「[업무 라이브러리] 더빙 방법」대로 VoxCPM2 새 목소리로 숫자 · 「와! 더블!」(웃음) · 외침 아홉 가지를 바꿈. 켜는 곳은 `sound.js` 의 CRIES. `golden`(황금찬스)은 PR 376 의 `golden()` 에서 `CM.sound.cry("golden")` 을 불러야 소리가 남. 만든 도구 `/mnt/project-files/crew-marble/sound/announcer/voxcpm/`.
