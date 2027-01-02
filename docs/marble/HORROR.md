# CREW MARBLE 공포맵 (일반 버전)

36칸 · 돈 단위 만원. 사용자 기획안과 결정의 원문은 프로젝트 메모리 `crew-marble-horror.md` 와 `/mnt/project-files/크루마블-공포맵/`. 이번 범위 밖: 손전등 · 수칙 · 하드코어(사용자 2027-01-02 「다음에 하자」).

## 어디에 무엇이 있나
| 파일 | 하는 일 |
| --- | --- |
| `js/maps.js` 의 `horror` | 칸 36개 · 한 줄 괴담(`mark`) · 무리 색 · 글 바꾸기(`swap`: 랜드마크 → 실체, 관광지 → SCP …) |
| `js/horror.js` | 규칙(순수 함수): 강령술 · 백룸 · 심야괴담회 · 저주 인형 · 프레디 · 흉가체험, 귀신 24종 |
| `js/economy.js` 의 `horror` · `stages.horror` | 숫자 전부. 모두 시작값이라 해 보고 맞출 것 |
| `js/haunt.js` · `css/haunt.css` | 특별한 칸의 창 · 맵 바탕색 |
| `js/hauntfx.js` · `css/hauntfx.css` | 모서리 · 특별한 칸 연출(자정 종 · 촛불 · 인형 시선 · 프레디 · 문 · SCP 격리) |
| `js/casefile.js` · `css/casefile.css` | 사건 기록 카드(구매 · 건설 · 인수 · 이용료). 단추만 흘러내리는 피 |
| `js/hz-show.js` · `css/horror-skin.css` | 함께 쓰는 화면의 공포맵 색. **css 는 `scripts/marble/horrorskin.py` 가 만듦** — 공용 css 를 고치면 다시 돌릴 것, 직접 고치지 말 것 |
| `js/scene.js` 의 `SKIN.horror` | 판 · 배경 그림과 테두리 색 |

## 결정(다시 바꾸지 말 것)
- 건물 단계 = 소문 → 목격담 → 영상 → 실체, 구매 단추 = 피(사용자 2027-01-03). 피는 단추에만, 그림에는 상처 · 피 · 잔인함 없음.
- 강령술의 방은 탁자 앞에서 맞은편을 보는 시점(사용자 2027-01-03 「이런 시점이 더 좋을듯」): 캡컷 그림 `art/haunt/room.webp` 위에 촛불 · 손을 얹음(`scripts/marble/hzroom.py`, 지켜보는 사람들 그림은 오면 더함), 귀신은 맞은편 빈 의자에 앉음. 튀어나오는 얼굴 · 비명을 다시 넣지 말 것.
- 귀신이 나오는 순간: 촛불이 꺼짐 → 깜깜 · 음악 멈춤 → 귀신과 이름(사용자 2027-01-03 「너무 무섭게 연출하지 마」 「적당한 연출로」 — 코앞에 튀어나오는 얼굴 · 비명을 다시 넣지 말 것). 나오는 모습 셋은 `haunt.js` 의 `HOW`.
- 톡투미라고 부르던 칸은 「강령술」(사용자 2027-01-03). 손은 글씨 가득한 석고 손이 손목에서 꺾여 선 모습 + 촛불.
- SCP 다섯을 다 모으면 승리. 강령술 명단은 24종 + 빈손. 잃는 돈은 가진 만큼만(파산 없음), 절반이 심야괴담회 상금에 쌓임.
- 이 맵에 보이는 화면은 모두 공포맵 모습이고, 다른 맵의 화면은 바뀌지 않음. 쌍둥이 그림은 이름 앞에 `hz-`.
- 판 · 배경 · 모서리는 네 방향 30도. 새 그림은 `scripts/marble/horrorlay.py` 로 넣고 게임판에서 확인.

## 그림이 오면
미니어처 → `assets.js` 의 `DONE`. 땅 카드 한 장 → `scripts/marble/horrorcase.py` + `casefile.js` 의 `PHOTO`, 단계 그림 다섯 장 → `scripts/marble/horrorstage.py` + `DRAWN`. 귀신 · 연출 그림 → `haunt.js` 의 `PIC`. 지금 임시(코드로 그림): 미니어처 · 모서리 · 귀신 모습 · 판 위 물건 · SCP · 주온 카드.

## SCP 출처와 조건
출처를 적고 원작 이름 그대로 씀(사용자 결정 2027-01-03).
SCP 다섯은 [SCP 재단 위키](https://scp-wiki.wikidot.com/)의 글을 바탕으로 함: [SCP-173](https://scp-wiki.wikidot.com/scp-173) Moto42 · [SCP-682](https://scp-wiki.wikidot.com/scp-682) Dr Gears, Epic Phail Spy · [SCP-049](https://scp-wiki.wikidot.com/scp-049) Gabriel Jade, djkaktus · [SCP-096](https://scp-wiki.wikidot.com/scp-096) Dr Dan · [SCP-999](https://scp-wiki.wikidot.com/scp-999) ProfSnider. 조건은 CC BY-SA 3.0: 이름 · 작가 · 링크를 적고, **우리가 만든 SCP 그림 · 글도 같은 조건으로 공개**(코드는 해당 없음, https://05command.wikidot.com/games-licensing-guidelines ). SCP-173 의 원래 사진은 쓰지 않음.
- 장소가 아닌 땅 열세 곳은 주인공이 크게 보이는 그림(`casefile.js` 의 `WHO`), 단계마다 밝아지며 다가옴. 귀신은 저마다 다른 모습(사용자 2027-01-03 「너는 그려라하면 그 특유의 귀신만 그리더라」) — 기준은 프로젝트 파일 `crew-marble/assets/horror/귀신-모습.md`.
- 칸 자리(사용자 2027-01-03 「흉가체험을 인시디어스 자리로 옮기고. 피자가게를 흉가체험 라인으로 옮겨」 「드라쿨라, 디아블로 그리고 괴물 하나 추가」, 카드에서 「사이렌 헤드」 선택): 3 = Live 흉가체험, 32 = 피자가게, 19 = 사이렌 헤드 330만(값은 Claude 가 정함). 인시디어스는 빠짐(에이리언도 넣지 말 것). 19번 이름을 바꾸려면 `maps.js` 한 줄, 값은 `economy.js` 의 `scp` 에 있는 `osaka`.
- 땅 미니어처(캡컷 2048 원본) 넣기: 원본을 `아이디-v1.png` 로 두고 `python3 scripts/marble/shopart.py <폴더> <아이디>` → `assets.js` 의 `DONE`.
- 장소 땅: 카드에는 귀신이 잘 보이게, 판 위 미니어처는 장소가 중심(사용자 2027-01-03 01:44).

## 땅을 산 순간(2027-01-03 user 「부동산 구입했을때의 연출도 개선해」)

- `js/claim.js` · `css/claim.css`. 대표 느낌 = 주인 색 손자국이 카드에 쾅(`scripts/marble/handprint.py`). 빈 땅 1초 → 소문(글씨가 번짐) → 목격담(손전등) → 영상(촬영 화면이 다가감) → 실체(단계 그림 → 정적 → 온 화면 쾅 · 유리 금, 약 3초).
- 내 창은 buy.js 가 카드 자리에서 이어 부르고, 다른 사람이 산 것은 app.js 의 deal 이 칸에서 꺼냄. 실체는 slam.js 대신 `real`. SCP 는 slam.js 의 격리문 그대로.
- 피는 단추에만, 손자국은 주인 색. 흰 번쩍임 · 비명 · 튀어나오는 얼굴은 넣지 않음.
- 장면 배경 · 감시 화면 · 순서 카드 · 피자가게 인형: `python3 scripts/marble/horrorscene.py <폴더>`(캡컷 원본, 오른쪽 위 표시는 잘라 냄) → `art/haunt/sc-*` · `cam-*` · `board/hz-*`.
- 강령술 귀신 24종 중 메간 · 베놈은 그림이 없어 `horror.js` 의 `LATE` 에 두고 나오지 않게 함. 그림이 오면 뺄 것.
- 모서리: `shopart.py` 로 맞춘 뒤 `horrorsign.py` 로 이름 간판을 세움(간판 없이 올리지 말 것).
- SCP 를 산 순간: `js/cell.js` · `css/cell.css`(유리 격리실 → 문이 닫히고 「격리 완료」).
- 건물 세 단계: `horrorhouse.py`(지붕을 주인 색으로). 강령술 방 · 지켜보는 사람들: `hzroom.py <room.png> <crowd.png>`, 손은 `art/haunt/hand.webp`.
