# CAPITAL 소리 파일

곡 목록은 `assets/js/capital-sound.js` 의 `TRACKS`, 효과음은 같은 파일의 `FILES` · `REC`. 저작권 걱정 없는 녹음(CC0 · 퍼블릭 도메인)이나 사용자가 준 파일만 넣고, 출처를 여기에 적는다.

## 배경음악

| 파일 | 곡 | 출처 · 라이선스 |
| --- | --- | --- |
| `goldberg-aria.mp3` (5분, 96kbps, -18 LUFS 로 맞춤) | 바흐 골트베르크 변주곡 아리아 · 피아노 Kimiko Ishizaka | Wikimedia Commons 「Kimiko Ishizaka - 01 - Aria.ogg」 · CC0 (Open Goldberg Variations) |
| `goldberg-var13.mp3` | 바흐 골트베르크 변주곡 13변주 · 피아노 Kimiko Ishizaka | archive.org `OpenGoldbergVariations` 「… - 14 Variatio 13 a 2 Clav..mp3」 · CC0 |
| `chopin-nocturne-op9-2.mp3` | 쇼팽 녹턴 Op.9 No.2 · 피아노 | archive.org `musopen-chopin` 「Nocturne Op. 9 no. 2 in E flat major.mp3」 · CC0 (Musopen) |
| `chopin-waltz-op64-2.mp3` | 쇼팽 왈츠 Op.64 No.2 · 피아노 | archive.org `musopen-chopin` 「Waltz Op. 64 no. 2 in C sharp minor.mp3」 · CC0 (Musopen) |
| `haydn-lark-menuetto.mp3` | 하이든 현악4중주 Op.64 No.5 「종달새」 3악장 미뉴에트 | archive.org `MusopenCollectionAsFlac` 「Haydn_StringQuartetInDMajorOp.64/…-03-MenuettoAllegretto.flac」 · Public Domain Mark (Musopen) |
| `mozart-figaro-overture.mp3` | 모차르트 「피가로의 결혼」 서곡 | archive.org `MusopenCollectionAsFlac` 「Mozart_MarriageOfFigaro/….flac」 · Public Domain Mark (Musopen) |

v6.3.13 다섯 곡은 원본 그대로 끝까지(자르지 않음) 스테레오 mp3 96k, 2패스 loudnorm 으로 -18 LUFS(아리아와 같은 크기). 메타데이터는 지움.

아리아는 사용자가 받아 준 원본(.ogg, 5,690,264 바이트 — Commons 파일과 같은 크기)을 mp3 로 바꿈(아이폰 호환).

## 효과음 `sfx/` (v6.3.9)

모두 Kenney(kenney.nl) 효과음 묶음 — **CC0**(표시 의무 없음, 「Kenney」 표기는 감사의 뜻). 앞뒤 무음을 자르고 최고점 -1dB · 모노 · mp3 96k 로 맞춤.

| 묶음 | 원본 → 파일 |
| --- | --- |
| Casino Audio 1.1 | card-slide-1~4 → `slide-1~4` · card-place-1~4 → `place-1~4` · card-shove-1/3/4 → `shove-1~3` · card-shuffle(1.6초로 자름) → `shuffle` · card-fan-1 → `fan` · chips-stack-1/3/4 → `chips-1~3` · chips-collide-1/2 → `clink-1~2` · chips-handle-5 → `coins-out` |
| RPG Audio | handleCoins → `coins-in` · bookPlace1 → `paper` · bookClose → `slap` · cloth1 → `grab` · metalLatch → `latch` |
| Impact Sounds | impactWood_heavy_000/002 → `wood-heavy-1~2` · impactWood_medium_000/002 → `wood-1~2` · impactMetal_light_001 → `metal` · impactSoft_heavy_000 → `thud` · impactWood_light_000/002 → `knock-1~2` · impactPunch_medium_003 → `stamp` · impactPlate_light_000 → `ching` · impactBell_heavy_003 → `bell` |
| Interface Sounds | glass_001 → `glass` · tick_002 → `tick` · pluck_001 → `pluck` · error_004 → `error` · glass_004 → `sparkle` |
| Music Jingles (Pizzicato) | PIZZI02 → `jingle-set` · PIZZI15 → `jingle-win` · PIZZI01 → `jingle-lose` · PIZZI05 → `jingle-warn` · PIZZI04 → `jingle-start` |
