# 캐피탈 딜 마감 그림 (v6.16.0)

힉스필드로 글 설명만 넣어 만든 그림을 잘라 webp 로 줄인 것. 쓰는 곳은 `assets/css/capital-lux.css`(로고 · 문장은 `views/capital.js` · `capital-juice.js`).
카드 앞면(도시 · 액션 · 돈 · 임대료 · 와일드)은 여기 없음.

- `board-21` · `board-16` · `board-4` 판 전체(금고 · 도시 · 여행가방 둘레, 휴대폰 가로 · PC · 아이패드 비율), `-boom` · `-heat` 는 호황기 · 과열기, `-field` 는 가운데 네이비 자리 마스크 · `hero` 얼굴 액자 — `capital-hero.css`
- `panel` 창 · `plate` 네이비 단추/현황판 · `btn` 금 단추 — 모두 9조각(border-image)
- `ring` 도시 색을 입히는 메달 테(회색 원본) · `ring-gold` 완성 세트 메달 테
- `end` 턴종료 명판 · `coin` · `coin-blank` 금화 · `token` 색을 입히는 동그란 단추 · `round` 톱니 단추
- `logo` 제목 · `city-wide` · `city-tall` 대기 화면 · 승패 화면 배경 · `seat` 사람 카드 · `frame` 컴퓨터 상대 테두리 · `crest` 승패 문장
- 단계 전환: `boom-city` · `heat-city`(전환 배경) · `stage-boom` · `stage-heat`(문장)
- 중앙은행 회수: `bank-hall`(배경) · `vault-open`(열린 금고) · `vault-door`(닫힌 문, 왼쪽 경첩으로 회전)
- `deck` 비스듬히 내려다본 카드 더미 여섯 칸(빈 상자 → 가득, `card-back.webp` 를 three.js 로 찍은 것) · `tile-me` · `tile-op` 기록 타일 테(파랑 = 나 · 빨강 = 상대)
- `board-*` 의 틀에는 기록 칸(왼쪽) · 턴종료 자리와 덱 칸(오른쪽) · 완성 도시 진열 칸(아래 = 나 · 위 = 상대)이 파여 있음 — 자리는 `capital-hero.css` 의 `--zn* --ze* --zd* --zt* --zu*`(화면 %)
- `end-in` 턴종료 금 단추 · `immune` 보험 = 면역 빛줄기 · `burst` 보험이 공격을 튕기는 순간
- `tray` 예전 덱 상자(지금은 안 씀)
- `plaque-me.webp` · `plaque-op.webp` 알림 명패(내 차례 · 받은 돈 / 상대 차례 · 낸 돈), `side.webp` 휴대폰 노치 쪽 나무 옆판 (힉스필드, v6.18.5)
- `side-boom` · `side-heat` 황금기 · 과열기 옆판, `crest-mp` 매치포인트 문장, 도시 완성 컷신 그림은 `../scene/` (모두 힉스필드, v6.18.6)
