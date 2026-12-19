# Claude → 다음 작업자 · CAPITAL 로딩 화면 · 배경음악 (v6.1.3)

- 로딩(사용자 「로딩화면 제대로」「기다리는 느낌」): `views/capital.js` lobby() 의 `!rv` 자리 — 카드 뒷면 5장 부채꼴이 한 장씩 들썩 · 뒤 빛 · 점 세 개, 5초 뒤 「서버가 깨어나는 중」 한 줄(CSS 지연만). CSS `capital.css` 맨 아래 「로딩 화면」.
- 배경음악(사용자 「배경음악 넣을 수 있지?」): `capital-sound.js` 의 `bgm` — 파일 없이 합성한 라운지 반복(84 BPM, Fmaj7-Em7-Dm7-Cmaj7). 경기 화면 mount 때 want(true), 떠나면 false, 앱을 내리면 멈춤. 켜고 끄기 = 음표 단추(머리 줄 · 경기 위 막대), localStorage `jj.capital.bgm`(기본 켜짐).
- 확인: check.sh · test-capital 29개 통과, 캡처 /mnt/project-files/capital/v6.1.3/.
