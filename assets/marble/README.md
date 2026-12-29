# CREW MARBLE — 세계 여행 보드게임 (1단계)

사이트와 떨어진 독립 페이지(`assets/marble/index.html`). Memoire 데이터 · 로그인 · 디자인 파일을 쓰지 않아 폴더째 다른 프로젝트로 옮길 수 있음(글꼴 `fonts.css` 만 빌려 씀).

| 파일(js/) | 하는 일 |
| --- | --- |
| `board.js` | 40칸 순서 · `places.js` 이름 · 색 그룹 · 브랜드 이름 스위치 `BRAND_SAFE` |
| `economy.js` | **모든 숫자**. [확정] · [초기값] · [미정] 표시, 규칙 설명은 `docs/marble/RULES.md` |
| `dice.js` | 주사위와 목표 숫자 보정 |
| `characters.js` · `hot.js` | 캐릭터 능력 숫자 · 인기 여행지 뽑기 |
| `crew-ui.js` · `css/crew.css` | 캐릭터 고르기 |
| `macau-fx.js` | 마카오 연출(canvas): 던지는 주사위(정해진 눈에서 거꾸로 셈) · 쌓이는 원화 뭉치 · 불꽃 |
| `macau.js` · `css/macau.css` | 마카오 홀짝: 결과는 엔진의 `lit`(0 홀 · 1 짝), 둘째 주사위는 덮개를 밀어 들춰 봄(`peek`, 손대지 않아도 저절로 열림), 주사위 눈은 경기 id + 기록 번호로 정해 모든 화면에서 같음 |
| `com.js` · `bot.js` | 컴퓨터 난이도 · 성향 숫자 · 판단 |
| `rules-ui.js` (`css/rules.css`) | 게이지 · 남은 시간 · 환급금 이름표 · 리조트 창 · 컴퓨터 자리 |
| `ahead.js` | 도착 예고(주사위가 멈추면 도착할 칸이 켜지고 명패가 섬: 빈 땅 값 · 통행료 · 「걸렸다!」) · 돈을 받고 낸 말의 기분(`cheer` · `sulk`). 부르는 곳은 app.js 의 `foresee` |
| `chance.js` · `chance-fx.js` | 찬스카드 24종 37장 데이터 · 덱과 효과 진행 (`docs/marble/CHANCE.md`) |
| `team.js` · `team-ui.js` · `css/team.css` | 2대2 팀전: 자금 지원 · 팀원 방어 규칙 / 창 · 팀 이름표 · 빠른 신호(시험 `node scripts/test-marble-team.js`) |
| `victory.js` | 승리 조건 |
| `engine.js` | 규칙(순수 함수). 고치면 `node scripts/sync-marble.mjs` · 시험 `node scripts/test-marble.js`, 자동 대전 `node scripts/marble/sim.mjs` |
| `net.js` · `config.js` | 한 기기 / 온라인 방 · 온라인 스위치 |
| `lobby.js` · `records.js` (`css/lobby.css`) | 온라인 대기실 · 경기 중 띠 · 경기 기록 |
| `news.js` (`css/news.css`) | 업데이트 소식. **게임을 고친 PR 은 `LIST` 맨 위에 한두 줄 추가**하고 `index.html` 의 `news.js?v=` 를 올림(적는 법은 파일 머리, 시험 `node scripts/test-marble-news.js`) |
| `draw.js` (`css/draw.css`) | 선공 카드 고르기 화면(한 기기는 차례로, 온라인은 저마다) |
| `order.js` · `pack.js` | 선공 결정 · 규칙 버전(숫자 묶음). 서버와 같이 씀 |
| `golden.js` (`css/card3d.css` 맨 아래) | 황금찬스: 카드를 세 번 쳐서 깨고 여는 연출. 금 · 조각 · TAP · 손 그림은 사용자 제작(`scripts/marble/goldart.py`) |
| `sound.js` · `sound-ui.js` (`css/sound.css`) | 효과음 · 음악 3곡 · 아나운서와 설정 창의 소리 줄. 파일 · 출처는 `audio/README.md`, 다시 굽기는 `scripts/marble/sound.py` |
| `menu.js` (`css/menu.css`) | 게임 중 사이드 메뉴와 손잡이: 앞면(둥근 단추 · 고르는 줄 · 끝내기)과 음량 면. 첫 화면의 설정 창은 `app.js` 의 `#gear` |
| `css/polish.css` | 마감 층(하늘 · 사람 판 · 단추 · 창 · 승리 화면의 겉모습, marble.css 다음에 읽음) |
| `scene.js` · `cards.js` · `app.js` | 판 그리기 · 카드와 컷신 · 진행과 연출(`EV` 한 줄 = 사건 하나) |
| `assets.js` | 그림 주소. 최종 그림은 파일을 넣고 `READY` 에 id |
| `talk.js` (`css/talk.css` · `ui/talk/`) | 말풍선: 내 얼굴을 누르면 표정 8 · 짧은 말 8, 방 모두에게 보임(1:1 · 손님 포함). 상대 얼굴은 그대로 가진 땅. `marble/talk/{방}/{사람}` 에 마지막 하나만, 판정 서버를 거치지 않음. 확인 `scripts/marble/talk-check.cjs` |
| `voice.js` (`css/voice.css`) | 팀 음성(2:2 팀전 · 온라인). 화면에는 `badge(자리)` · `setting()` · `sync(net, 방)` 세 조각만, 말하는 동안 window 이벤트 `cm:talk` |
| `teacher.js` (`teacher.html`) | 선생님 화면: 음성 켜고 끄기 · 학생마다 허락 · 신고. 설명은 `docs/marble/VOICE.md` |
| `studio.js` (`studio.html`) | 개발자 전용 ASSET STUDIO |

## 그림 규격
미니어처 640×640 투명 WebP(바닥 중심 50% · 82%, 최종 도시는 받침 너비 448 · 중심 (320, 440)) · 카드 800×1200 · 컷신용 그림은 따로 없음 · 찬스카드 `chance/{id}/art.webp` 800×1200. 말 · 주사위 · 표시 · 건물(양식 네 묶음 asia · europe · medi · modern, 도시 배정은 `assets.js` 의 `BUILD_SETS`)은 사용자가 만들지 않고 Blender 코드가 최종. 임시 그림과 이 그림들은 `scripts/marble/bake.py`(Blender) → `webp.py` 로 다시 구움. 주의: `webp.py` 를 이름 없이 돌리면 최종 그림도 덮어씀.

## 온라인
운영은 사이트의 구글 로그인을 넘겨 쓰고 방 만들기는 허용된 두 사람만(`config.js` 의 `google` · 함수의 `two`), 그 밖의 사람은 초대 링크 + 별명으로 그 방에만(`docs/marble/ONLINE.md` 「초대 링크 + 별명」), 시험 서버는 손님 로그인. 운영에서 필요한 것 · 비용은 `docs/marble/ONLINE.md` 「운영에서 켜기」.
방 하나 = Realtime Database `marble/rooms/{6자리}` = `{ m: 들어온 사람, j: 방과 게임 상태, x: 컴퓨터 성향(읽기 막음, 끝나면 공개), t: 팀전의 편 { uid: "b" 또는 "r" }, at }`. 쓰기는 서버 함수 `marble`(`functions/marble`)만, 수 하나에 트랜잭션 한 번. 말 이동 · 연출은 저장하지 않고 `s.log` 로 각 화면이 재생. 접속 표시는 `marble/on/{방}/{사람}`. 우리 팀만 보는 자료는 `marble/team/{방}/{b 또는 r}/`(빠른 신호 = `sig`, 규칙이 `t` 로 막음).

개발 확인: 에뮬레이터(auth 9099 · database 9000 · functions 5001, 프로젝트 `demo-marble`)를 켜고 `http://localhost:8765/assets/marble/?emu`. 규칙을 `demo-marble` 이름공간에도 넣어야 함.

- **미니어처가 서는 때(사용자 결정 2026-12-26)**: 도시는 랜드마크(4단계)를 지었을 때, 관광지는 산 뒤에만 미니어처가 보임(`scene.js` 의 `shown`). 그 전에는 점선 빈 터 + 이름표, 1~3단계 건물은 칸 가운데에 크게. 소유 · 건물이 사라지면 같은 기준으로 저절로 내려감.
- **건물 자리(사용자 2026-12-26 「에어비앤비 부티크호텔 그랜드호텔 영역을 정해서 거기에 집어 넣자」 「세 건물 모양은 기존대로」)**: 건물은 사용자가 만든 그림에서 받침만 뗀 것(`buildings/cut-*.webp`, `scripts/marble/yardart.py`) — 다른 모양으로 바꾸지 말 것. 도시 칸마다 앞줄 왼쪽 에어비앤비 · 앞줄 오른쪽 부티크 호텔 · 뒤 그랜드 호텔 자리가 늘 같음(`scene.js` 의 `SLOT` · `pads`), 한 채뿐이어도 옮기거나 키우지 말 것. 지을 때는 하나씩 위에서 떨어져 박힘(`smalls` · `thud`).
- **무대(연출의 크기 · 화면 전환)**: `js/stage.js` · `css/stage.css`. 작게(1초 안쪽: 구매 · 월급 · 통행료, 판은 그대로) = scene.js 의 효과만 / 중간(1.5초쯤: 레벨업 · 올림픽 · 1위 탈환) = `look`(칸으로 다가감) · `star`(현황판) / 크게(독점 · 파산 · 승리) = `CM.moment`(아래 「결정적 순간」). 새 연출은 이 셋 가운데 골라 `EV` 에 한 줄. 화면 바꾸기는 `CM.stage.through(바꿀 일, "down" 또는 "up")`(구름), 첫 로딩은 `boot`. 기다림은 꼭 `sleep`(= `stage.wait`)으로 — 판을 눌러 넘기기가 이걸로 됨. 구름 그림은 `scripts/marble/clouds.py`.
- **도착만 알리는 전체 화면은 두지 않음(사용자 2026-12-27 「컷신들이 너무 길어서 좀 게임이 지루해짐」 「모서리 구역들 컷신들 지루함」 「처음에 드는 컷신 빼고 그냥 바로 주요컷신으로 들어가」)**: 칸에 서면 칸이 눌리며 빛나고(0.4초) 바로 구매 창 · 월급 · 「발 묶임!」 · 올림픽 고르기 · 「탑승 준비!」로. 예전 엽서 · 모서리 장면(PR #308 · #329)은 지웠고 원본 그림은 프로젝트 폴더에 있음. 장면 둘을 잇달아 띄우지 말 것.
- **쾅 장면(사용자 2026-12-26 「랜드마크 건설! · 보드판에 쾅」)**: 랜드마크 건설(2.3초, 전용 무대 그림) · 관광지 구매(1초, 판 위에서, 글자 없이) = `CM.slam`(`js/slam.js` · `css/slam.css`): `scene.raze` 로 작은 건물이 사라짐 → 무대가 나타나고 미니어처가 떨어져 쾅 → 판의 그 칸으로 줄어듦. 그동안 판의 칸은 `scene.hideMini(칸)` 으로 비움. 확대한 게임판을 배경으로 쓰지 말 것(흐릿함). 길이는 모두 `tempo.js` 에서만 바꿈 — CSS 에 적힌 움직임은 저절로 그만큼 빨라짐. 그림 셋(사용자가 힉스필드에서 만듦)은 `scripts/marble/cineart.py` 로 굽는다: `board/landmark-stage` · `effects/impact`(충격 빛) · `effects/impact-dust`(먼지). 모두 누르면 넘어가고, 설정 「짧게」면 더 짧게, 「끄기」면 안 나옴. 영상은 쓰지 않음.
- **결정적 순간(사용자 2026-12-26 「2, 3번으로 가자」)**: `js/moment.js` · `css/moment.css`. 컬러 독점(2.6초) = 무대에 그 색 도시 카드가 차례로 꽂히고 → 주인이 뛰어올라 쿵 → 글자. 파산(2.4초) = 비 내리는 어두운 무대에 주저앉고 돈이 날아감 → 글자. 승리 = 구름이 걷히면 시상대로 뛰어내려 쿵(`CM.moment.land`) → 「승리!」 → 순위표. 시간은 `tempo.js` 의 `scene`, 배경은 사용자가 만든 `board/mono-stage` · `broke-stage`(굽기 `scripts/marble/cineart.py`), 무대 가운데 x · y 와 너비 w 는 `moment.js` 의 `ART`. 누르면 넘어가고, 「짧게」면 빨라지고, 「끄기」면 안 나옴. 영상은 쓰지 않음.
- **칸 고르기**(항공 · 올림픽 · 매각 · 전염병 · 도시 교환): `scene.pick(칸들, { sel, from, keep, jet, aim })` · `app.js` 의 `aim` · `css/pick.css`. 고를 수 없는 곳과 배경만 어둡게 하고 고를 수 있는 칸은 원래 색 그대로 — 칸마다 테두리 · 노란 막을 다시 넣지 말 것. 겨눈 칸만 떠오르고, 정보 카드가 뜨고, 한 번 누르면 고르고 같은 칸을 다시 누르거나 단추를 누르면 확정(마우스는 겨눈 칸을 바로 클릭).
- **비행기**: `scene.fly` — 말이 선 칸에서 올라타고 이륙 → 비행 장면(`js/flight.js` · `css/flight.css`, 영상 없이 그림 + 움직임, 누르면 넘어감, 연출을 끄면 판 위로만) → 말을 태운 비행기가 판 둘레의 칸을 하나씩 밝히며 빠르게 지나(`lapWay`, 속도는 `tempo.js` 의 `flyStep`) 도착 칸에 착륙. 판을 가로질러 건너뛰게 되돌리지 말 것(사용자 2026-12-26). 칸을 지나는 동안과 카드로 달려가는 동안은 판을 눌러도 넘어가지 않음. START 를 지나는 비행은 고르는 길 · 장면 · 판 모두 START 를 거치고, 월급은 START 위에서 받음(`path` · `onStart`, app.js 의 `early` = 이미 보여 준 월급). 그림은 사용자가 만든 `effects/plane.webp`(앞모습, 오른쪽 아래로) · `plane-back.webp`(뒷모습, 오른쪽 위로) 두 장이고 왼쪽은 뒤집어 씀. 굽는 도구 `scripts/marble/planeart.py`, 몸통 가운데 자리는 `assets.js` 의 `PLANE_AT`.
- **말 따라가기**: `stage.js` 의 `follow` · `free`. 판을 다시 그리지 않고 그림째 옮김. 볼 자리는 `scene.js` 의 `tokenCam`(네모난 길을 둥글게 깎아 모서리에서 휙 꺾이지 않음). `app.js` 의 `STAY` 에 없는 일이 시작되면 저절로 전체 판으로. 설정 「화면 따라가기」 = `cm.pref.cam`(all · mine · off).
- **탁상시계**: 라운드 · 남은 시간은 판 위의 시계 그림(`board/clock.webp`, 굽기 `scripts/marble/clock.py`)에 `scene.js` 의 `drawClock` 이 씀. 설정은 오른쪽 가장자리 손잡이(#gear)를 누르면 옆에서 나오는 메뉴 안에 있음(사용자 2026-12-28 「설정은 사이드 메뉴로 넣어둬」, 첫 화면의 설정 단추는 가운데 창 그대로. 팀전이면 손잡이 바로 아래에 팀 신호, 자리는 `app.js` 의 `fit`). 판 크기는 `scene.js` 의 `resize` — 납작한 화면에서는 판의 아래 옆면만 화면 끝에 걸침.
- **경기의 박자(사용자 2026-12-26 「게임 진행이 너무 빨라 … 즐길 틈이 없다」)**: 말 한 칸 · 도착 뒤 쉼 · 건물 하나씩 · 돈 · 다음 차례까지의 시간은 모두 `js/tempo.js` 한 표. 다시 빠르게 붙이지 말 것. 크게 늘리면 온라인 시간(`economy.js` 의 `moveShowSeconds` · `comShowSeconds`)도 함께.
- **나와 상관없는 컴퓨터 차례(2026-12-28)**: 셋 이상일 때만 `tempo.js` 의 `crowd` 배로 빠르게, 내가 파산한 뒤에는 `out` 배. 내 땅에 서거나 나와 돈 · 땅이 오가는 일은 원래 박자(`app.js` 의 `pace`).
- **컴퓨터 차례(사용자 2026-12-26 「일반 플레이어처럼」)**: `js/comshow.js` — 이미 정해진 기록(log)을 보고 단추 누르기 · 고민을 흉내만 냄. 한 기기 · 온라인이 같은 길이라 판단(`bot.js`)에는 손대지 않음. 연출 「짧게」 · 「끄기」면 건너뜀. 온라인 첫 판은 `opening` 으로 START 부터 보여 줌
- **빛살**: `effects/rays.webp`(사용자 그림, 굽기 `scripts/marble/raysart.py`)를 배경으로 얹거나 mask 로 써서 색을 칠함. 레벨 업은 두 겹을 반대로 돌림. `repeating-conic-gradient` 빛살은 가장자리가 깨져 보이니 새로 만들지 말 것.
- **낱말 그림**: `words/*.webp`(사용자 제작, 자르기 `scripts/marble/wordfile.py`)는 `assets.js` 의 WORDS 에 적고 `CM.assets.word(이름, 글)` 또는 `CM.pop.shout(금액, { word: 이름 })` 로 씀. 금액은 늘 코드 글자.
- **월급 · 카드 이동**: 월급은 START 에서 원화 뭉치가 솟아 현황판으로(`js/wage.js`), 카드로 옮길 때는 말이 판을 직접 달려감(`scene.run`) — 건너뛰지 말 것. START 를 밟는 순간 월급이 시작되고 말은 계속 감(app.js `payday`).
- **레벨 업 장면**: `js/levelup.js` · `css/levelup.css`(내 레벨 업만, 다른 사람은 현황판만 빛남). 같은 때 풀린 건물은 app.js 가 다음 기록(`unlock`)을 미리 찾아 함께 보여 줌. 레벨이 오를수록 `is-t2 · t3 · t4` 로 화려해짐. 글자 그림 `words/levelup.webp` 는 사용자 제작(`scripts/marble/wordfile.py`), 숫자 `lv-1~4.webp` 는 `wordart.py`.
- **자리 색 옷**: 게임 안의 캐릭터(말 · 얼굴 · joy · sad)는 `characters/{id}/seat/{그림}-{자리}.webp`. 원본 그림을 바꾸면 `python scripts/marble/seatart.py` 로 다시 구움(원본의 겉옷 색만 바꿈)
- **바꿔 끼우는 그림**: 포즈 `characters/{id}/joy|sad.webp`, 큰 글자 `words/{logo|mono|broke|win|alert}.webp` 를 넣고 `assets.js` 의 `POSES` · `WORDS` 에 이름을 적음. 지금은 모두 들어 있고, 이름을 빼면 full.webp · 글꼴로 돌아감.
- **말이 서는 자리**: `scene.js` 의 `rest`(혼자 = 바닥 가운데, 건물 앞, 여럿이면 나눔) · `settle`(비켜서기). 크기 · 발끝은 `assets.js` 의 `PAWN_SPAN` · `PAWN_ANCHOR`.
- **손맛 층**: `css/feel.css` · `js/feel.js` — 단추 눌림 · 물결 · 딸깍, 창 열고 닫힘. app.js 를 고치지 않고 밖에서 지켜보며 얹음(새 단추는 `.bt` · `.roll` · `.ib` 를 쓰면 저절로 적용).
- **플레이어 현황판**: `css/hud.css` — 큰 초상화 액자 + 이름 띠 + 큰 보유 금액(모양만, 내용은 app.js 의 drawPlates). 파산 위기(보유 200만 미만)는 feel.js 가 `is-danger` 를 붙임.
- **승리 직전**: `js/alert.js` · `css/match.css` — 한 곳만 더 가지면 이기는 편이 생기면 ① 현황판에 트로피 이름표(종류 + 모은 칸) ② 다음 차례 직전에 판 가운데 한 장면 `CM.alert.moment()`(길이 `tempo.js` 의 `match`) ③ 화면 가장자리 빛(상대 붉은색 · 내 편 금색). 막을 칸은 알려 주지 않음. 소유만 보고 셈(판정은 victory.js), 팀전은 같은 편 합산.
- **부동산이 아닌 칸(사용자 결정 2026-12-26)**: 찬스는 미니어처 없이 바닥 표시만, 국세청 · 마카오는 차례인 말이 그 칸에 있는 동안만 미니어처가 솟아오름(`scene.js` 의 `POPUP` · `FLAT` · `here`). 출발 · 리조트 · 올림픽 · 공항은 늘 보임. 국세청 바닥 표시는 금빛 ₩(사용자 2026-12-29 「왜 퍼센트야」, `scripts/marble/taxtile.py`) — % 로 되돌리지 말 것.
- **칸 글자**: 이름 · 통행료는 화면에 띄운 이름표가 아니라 칸 바닥에 눕혀 그림(`scene.js` 의 `plane` · `label`, 색 띠 위 이름 · 그 안쪽에 주인 색 통행료). 다시 수평 이름표로 되돌리지 말 것(사용자 「글자가 부자연스럽다」 2026-12-26).
- **통행료 숫자**: 판에는 띄우지 않음(사용자 「가격을 띄워두고 가독성 떨어지게 할거야?」 2026-12-26). 금액은 칸을 누르거나 도착했을 때 카드, 현황판을 눌러 보는 보유 목록에서.
- **통행료 숫자**: 판에는 띄우지 않음(사용자 「가격을 띄워두고 가독성 떨어지게 할거야?」 2026-12-26). 금액은 칸을 누르거나 도착했을 때 카드, 현황판을 눌러 보는 보유 목록에서.
- **배경**: `board/sky.webp` · `css/backdrop.css` · 판에 구운 세계 지도(`scripts/marble/backdrop.py`, 랜드마크 그림 스레드 패치). bake.py 로 판을 다시 구우면 backdrop.py 도 다시 돌릴 것.
- **주사위 조작**: 둥근 주사위 단추 + 숫자 없는 세기 막대(꾹 누르면 차올랐다 내려감, 감으로 맞춤 · 사용자 2026-12-26 「주사위의 수 굳이 안나오게 · 감으로」). 코드는 규칙 PR 의 `rules-ui.js` · `rules.css`, 「목표 성공!」 글자도 뺌 — 숫자 줄을 다시 넣지 말 것.
- **주사위 그림**: 진주빛 몸 + 금테 두른 남색 에나멜 눈(1 은 루비), `effects/dice.webp` 6 x 5 칸 · 한 칸 192(첫 줄 1~6, 아래 24장 구르는 모습) — `scripts/marble/bake.py` 의 `die` · `models.py` 의 `die3`.
- **칸 표시 · 글꼴**: 소유권 카드 스레드의 board-font.patch(점선 · 윤곽선 없앰, 주인 땅은 바닥 전체 주인 색, 글꼴 `--face` · `--show`). 글꼴은 사용자가 고르는 중.
- **경기 결과 보탬**: `js/result.js`(app.js 밖에서 얹음) — 진행 라운드, 사람마다 지역 수 · 랜드마크 수. 경기 시간 · 하이라이트 · 칭호는 경기 기록(이벤트)이 생긴 뒤에.
- **확대**: 판을 두 손가락으로 벌리면 확대(최대 2.4배), 확대한 채 한 손가락으로 끌어 옮김, PC 는 휠. 「전체 보기」 단추로 돌아옴(`scene.js` 의 `applyView` · `zoomAt`, 단추는 feel.js). 값은 저장하지 않음.
- **글꼴**: 사용자 선택 2026-12-26 「곧은 글꼴 (도현)」 — Do Hyeon + Bebas Neue(쉼표도 Bebas Neue, `--face` 맨 앞 Comma 를 지우지 말 것).

- 2026-12-26 판 가운데 비우기: 주사위 조작은 판 가운데 활 모양 세기 막대 + 타원 단추(사용자 레퍼런스, `feel.css` 의 `#mid .gg`), 굴릴 차례에만 보임. 그래픽 품질(낮음 · 보통 · 높음)은 `localStorage cm.gfx`, 설정 창 줄은 `feel.js`, 그리기는 `scene.js` 의 `gfx` · `calm()`. 빠른 연출 설정과 별개.

- 2026-12-26 판 가운데 = 사용자가 만든 나침반 바다 `board/center.webp`(원본 `crew-marble/assets/originals/center-compass-v1.png`), `scene.js` 의 `middle()` 이 판 그림의 세계지도 위에 깔음. 모서리 네 칸 이름은 `plaques()`.
- **마감 「황동과 에나멜」(사용자 확정 2026-12-28, 「조잡해지거나 하면 안됨」)**: 재질은 `css/enamel.css` 한 파일(fit.css 바로 앞). 밝은 금은 지금 누를 단추와 차례인 사람의 현황판에만, 나머지는 가는 황동 한 줄. 판 가운데는 `board/center-deep.webp`(center.webp 를 짙게). 그림 테두리 · 두꺼운 금테를 늘리지 말 것
- **관광지 칸(사용자 2026-12-28 「관광지 부분들 색이 2개 잖아. 그거 확실히 구분되게 해줘」 「바닥이 괜히 너무 화려하니 잘 모르겠다」 「지금 관광지들 색을 확실히 구분한건 좋은데. 미니어처들 바꾸니깐 별로다」)**: 사기 전에는 묶음 색 한 가지(자연 = 밝은 민트, 테마 = 짙은 보라, `places.js` 의 GROUPS)와 이름만. 납작한 아이콘 · 풍경 그림 · 오려 세운 조각 · 음각 무늬는 모두 해 보고 뺀 것이니 다시 넣지 말 것. 산 뒤에는 미니어처. 마카오 · 국세청 · 찬스 바닥은 `board/tile-*.webp`(`scripts/marble/tileset.py`), 40칸 그리는 순서는 `scene.js` 의 `tile`
- **누구 땅인지(사용자 2026-12-28 「누구 땅인지 더 쉽게 볼 수 있는 방안은 없나」 「땅의 색을 알아야 컬러 독점을 노리지」 「부동산의 컬러는 유지하고」)**: 땅의 색(바닥 · 이름 띠)은 건드리지 않고, 산 칸 전체를 주인 말 색의 도톰한 테두리로 두름(`scene.js` 의 `frameOf`, 내 땅은 안쪽 흰 줄). 깃발은 테두리가 대신하므로 뺌. 독점까지 한 칸 남은 빈 땅은 가운데가 옅게 숨 쉼(`lure`). 현황판을 한 번 누르면 판에서 그 사람 땅만 밝게, 한 번 더 누르면 목록(`holdings.js` 의 `spot`)
- **찬스 한 벌(사용자 2026-12-28 「찬스카드 부분은 왜이렇게 밋밋해졌냐」)**: 칸 · 더미 · 카드 뒷면(일반 = 남색, 황금 = 금색) · 날아가는 카드가 모두 같은 그림(남색 에나멜 + 금빛 방사선 + 두께 있는 금 물음표, `scripts/marble/chanceset.py`). 내가 뽑을 때만 더미가 밝아지고 카드가 떠오름. 늘 움직이는 효과는 넣지 말 것
- **모서리 이름**: 네 칸 모두 그림 속 건물에 달린 남색 판 · 금테 · 크림 글자 간판(START 역 · 빌라 지붕 · 경기장 지붕 · 공항 터미널, 사용자가 만든 그림). 게임이 글자를 따로 얹지 않음 — 얹는 글자 · 칸마다 다른 색 글자 · 앞에 세운 글자 조형물로 되돌리지 말 것. 간판은 뒤 칸 이름과 주인공(기차 · 빌라 · 경기장 · 비행기)을 가리지 않는 자리에. 굽기 `scripts/marble/cornerlow.py`(간판이 작으면 `SIGN` 으로 간판만 키움) → 판 `board/corner-*.webp` · 카드와 창 `corners/*/mini.webp`
- **칸 테두리는 한 벌(사용자 2026-12-29 「그 테두리가 조잡하고 … 찬스카드 칸 크기랑 안맞음」)**: 도착 · 고르기 · 도착 예고 · 배수 등 상황에 따라 뜨는 테두리는 모두 `scene.js` 의 `fit`(보이는 칸 그대로의 크기 · 둥글기) 위에 `edge`(번지는 빛 + 색 줄 + 안쪽 밝은 줄)로 그림. 칸을 네모로 따로 그리거나 이름 띠 자리를 빼고 두르지 말 것
- **통행료 배수가 걸린 칸(사용자 2026-12-28 「핫플레이스랑 올림픽 테두리는 빛나는 컨셉이 가야지」 「2배로 설정되거나 배수설정된 곳도 효과가 필요해」)**: 테두리가 빛남(`rim`). 사용자가 만든 통짜 테두리(`effects/frames.webp`, 굽기 `scripts/marble/frameart.py`)를 칸 크기 그대로 눕힘(`framed`): HOT CITY = 용암 틀 두 장을 겹쳐 일렁임, 올림픽 = 파랑 + 월계수 + 작은 폭죽(`olyFront`), 그 밖 = 금빛. 띠를 잘라 두르거나 코드로 줄을 긋지 말 것. 몇 배인지는 이름 띠를 넓혀 도시 이름 밑 바닥에 「X2」 글자만 인쇄(`multOf` · `strip` · `label` 의 `times`) — 네 면이 같은 모양(사용자 2026-12-29 「바닥에 저렇게 표시하고 마는구만」). 건물 위 배지 · 옆면 명판 · 판 안쪽 벽은 사용자가 퇴짜 놓았으니 되돌리지 말 것. 사용자가 만든 「2배 · 3배 · 4배」 그림(`effects/mult.webp`, `scripts/marble/multart.py`)은 바닥 크기에서 뭉개져서, 통행료를 낼 때 그 칸 위에 크게 띄움(`pop.js` 의 `mult`)
- **HOT CITY · 올림픽 칸 뒤의 낮은 벽(사용자 2026-12-29 「뒤에 벽 같은거 생기는것도 좋은 방법이네」)**: `wall` 이 칸 뒤쪽 변에 칸 너비로 세움(높이 .38U — 「절반정도 낮춰야할듯. 게임판이 가려지는 곳이 있다」, 더 높이지 말 것. 미니어처 뒤, 옆 칸 · 이름을 가리지 않음). 그림 `board/wall-hot · wall-oly.webp` 는 사용자가 만든 그림들을 `scripts/marble/wallart.py` 로 앉힌 것 — 코드로 그린 장식으로 바꾸지 말 것(「조잡한데」)
- **짧은 컷신(사용자 2026-12-28 「올림픽이랑 핫플레이스 효과 부분 개선해줘. 지금은 조잡해」 「컷신이 필요한 곳은 넣어도됨」 「독보적인 1등이 정해지면 그것도 뭔가의 연출이나 효과를 넣어줘」)**: `CM.cut`(`js/cut.js`, canvas 한 장) — 인기 여행지 지정 · 올림픽 개최 · 추격전 시작. 에나멜 띠 + 비스듬히 자른 큰 그림(도시 카드 · 경기장 · 얼굴), 2초 안팎(`tempo.js` 의 cut), 한 경기에서 두 번째부터는 68% 길이, 누르면 걷힘. 자주 일어나는 일에는 쓰지 말 것. 브라우저 없이 그대로 그려 보기: `scripts/marble/cutfilm.cjs`. 추격전이 켜져 있는 동안 1등은 현황판의 은백색 테 · 은색 이름표 「현상금 ×1.5」(`css/cut.css`, `hud.js` 의 is-prey) · 발밑의 은백색 고리로 표시(금색은 차례, 붉은색은 위기)
