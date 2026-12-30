# 심야 승강기 (assets/elevator)

혼자 하는 공포 게임. 문이 열리면 누가 걸어오고, 사람이면 태우고 아니면 문턱을 넘기 전에 「문 닫기」. 사이트 다른 메뉴와 코드 · 데이터를 나누지 않는 독립 페이지.

| 파일 | 하는 일 |
| --- | --- |
| `js/data.js` | 주민 · 괴물 · 근무 수칙 · 층마다 일어나는 일(한 줄씩 추가) |
| `js/game.js` | 진행 · 걸음 · 문 · 장면(`ACT`) · 끝 화면 · 끝없는 밤 |
| `js/stage.js` | WebGL 그리기. 등마다 한 장인 복도 그림을 더하고, 앞모습 한 장을 꼭짓점 셰이더로 걷게 함 |
| `js/sound.js` | 소리 |
| `js/rig.js` · `img/` · `audio/` | 아래 코드가 만든 결과 — 직접 고치지 말 것 |

## 다시 만들기
- 복도 · 엘리베이터: `EV_FONT=한글글꼴.ttf python scripts/elevator/scene.py 폴더 hall|ruin|cab|doors 표본수 px/m`(Blender 의 bpy) → `python scripts/elevator/pack.py 폴더`
- 사람: 오려 낸 PNG 폴더 → `python3 scripts/elevator/people.py 폴더 괴성그림` (원본은 프로젝트 폴더 `elevator/source/`)
- 소리: `python3 scripts/elevator/sound.py 폴더`(아래 번호.mp3)
- 그림 · 소리를 바꾸면 각 js 의 `V` 와 `index.html` 의 `?v=` 를 바꿀 것

## 출처
- 주민 · 괴물 그림: Z-Image-Turbo(Apache 2.0, 허깅페이스 무료)로 말로 설명해 만든 그림. 실제 사람을 본뜨지 않음
- 소리: Freesound 의 CC0 1.0 녹음(2026-12-30 각 쪽에서 확인) — 588718 collierhs_colinlib · 434571 gamedog74 · 828119 Mihacappy · 841263 tonijsstrods · 864808 kkenny101 · 777053 kentspublicdomain · 193812 geoneo0 · 705784 Marvin_Chiriguaya · 366168 Unaxete · 879263 Qvantor · 636880 MathewHenry · 540213 Za-Games · 592449 Baconation · 496836 hinchinbrook · 878048 AyaDrevis · 264995 sethlind · 365412 RutgerMuller · 22440 Lunardrive

## 확인용
localhost 에서 `EV.debug.floor(번호)` 로 그 층부터 시작.
