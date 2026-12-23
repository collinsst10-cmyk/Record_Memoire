# 조안이네 농장 (v6.9.0 · #farm) — Claude

- 새 파일만 추가하고 기존 화면은 놀이 공간 목록 · 라우터 · index.html · check.sh 에 줄만 더함. 서버(Code.gs) · Firebase 규칙 변경 없음(`memoire-game/farm`, `farm-online`).
- 모형 다시 만들기: `pip install bpy`(Python 3.13) → `python scripts/farm/build.py`(models.bin) · `… build.py icons 이름`(아이콘). 아이콘 이름은 `solo_작물` · `item_물건`.
- 검증: 규칙 시험(90일 무작위) · 두 휴대폰 잇기 시험(모의 Firebase) · 로컬 `?preview&as=0|1#farm`(`&hour=20&season=winter` 로 시각 · 계절, `&on=1` 상대 접속). 실제 Firebase · 실기기 확인은 준호 담당.
- 남은 것: 두 사람 사진을 받으면 `scripts/farm/models.py` 의 `person` 을 다듬기. 효과음은 캐피탈 딜 녹음을 같이 씀(물소리 · 동물 소리 파일은 아직 없음).
- 음식점: 규칙은 farm-engine.js(`open · cook · serve · pay · close · seats · pans · look`, 상태 `s.cafe`), 안 화면 farm-cafe.js, 모형 scripts/farm/cafe.py. 영업 중에는 둘이 같은 가게를 함께 봄(두 탭으로 확인).
- v6.9.1 그래픽: PBR 재질(알파 칸 = 재질 종류) · 하늘빛 환경광 · 틸트 시프트 후처리 · 2048 땅 그림. 아이콘은 Cycles 로 다시 구움.
- v6.11.0 밤샘 추가: 줍기 · 선물 풍선 · 오늘의 선물 · 비/무지개 · 도장판 · 과일나무 · 우리 집 꾸미기(farm-home.js) · 놀이(farm-play.js). 규칙 · 표는 farm-engine.js 「v6.10」 묶음, 모형 scripts/farm/home.py, 시험 scripts/test-farm.js(새 수 모두 90일 시험에 포함 · 옛 상태 호환). 미리보기 날씨는 `&wx=rain|rainbow`.
- 확인 못 한 것(준호 담당): 실제 두 휴대폰 · 실기기 속도(모형 파일 8.5MB).

- v6.12.1 (2026-12-23): 농장이 「No Firebase App [DEFAULT]」로 안 열리던 문제 — game-sync.js 가 `apps.length` 로 봐서 캐피탈 딜의 이름 붙은 앱이 먼저 있으면 기본 앱을 안 만들었음 → 기본 앱이 있는지로 확인. farm-scene.js: 마무리 효과를 못 그리는 기기는 효과 없이 그림.
- v6.14.1 (2026-12-23, PR 대기): 불러오기 막대(`.fm-ldbar`, farm-scene.js `onLoad`) · 모형을 눌러 담은 `models.bin.gz` 먼저 받기(kit.py `pack` 이 같이 만듦, 못 풀면 원본) · 터치 기기 MSAA 2 · 시험 `scripts/test-game-boot.js`(check.sh 에 추가).
- 이웃 이야기 = 대화 장면(사용자 2026-12-23 「그림이 뜨면서 대화창」): 큰 그림 `assets/farm/faces/이름.webp`(`build.py faces`) + 대화창 + 한 글자씩(`views/farm.js` `typeOut`), CSS 는 farm.css 맨 아래. 예전 창은 아이폰에서 `height: fit-content` + `flex: 1` 로 대사 칸이 0 이 됐음 — 대화 칸은 `flex: none`.
