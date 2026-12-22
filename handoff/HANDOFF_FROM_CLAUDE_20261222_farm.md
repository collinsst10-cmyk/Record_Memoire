# 조안이네 농장 (v6.9.0 · #farm) — Claude

- 새 파일만 추가하고 기존 화면은 놀이 공간 목록 · 라우터 · index.html · check.sh 에 줄만 더함. 서버(Code.gs) · Firebase 규칙 변경 없음(`memoire-game/farm`, `farm-online`).
- 모형 다시 만들기: `pip install bpy`(Python 3.13) → `python scripts/farm/build.py`(models.bin) · `… build.py icons 이름`(아이콘). 아이콘 이름은 `solo_작물` · `item_물건`.
- 검증: 규칙 시험(90일 무작위) · 두 휴대폰 잇기 시험(모의 Firebase) · 로컬 `?preview&as=0|1#farm`(`&hour=20&season=winter` 로 시각 · 계절, `&on=1` 상대 접속). 실제 Firebase · 실기기 확인은 준호 담당.
- 남은 것: 두 사람 사진을 받으면 `scripts/farm/models.py` 의 `person` 을 다듬기. 효과음은 캐피탈 딜 녹음을 같이 씀(물소리 · 동물 소리 파일은 아직 없음).
- 음식점: 규칙은 farm-engine.js(`open · cook · serve · pay · close · seats · pans · look`, 상태 `s.cafe`), 안 화면 farm-cafe.js, 모형 scripts/farm/cafe.py. 영업 중에는 둘이 같은 가게를 함께 봄(두 탭으로 확인).
