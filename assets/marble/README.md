# CREW MARBLE — 세계 여행 보드게임 (1단계)

사이트와 떨어진 독립 페이지(`assets/marble/index.html`). Memoire 데이터 · 로그인 · 디자인 파일을 쓰지 않아 폴더째 다른 프로젝트로 옮길 수 있음(글꼴 `fonts.css` 만 빌려 씀).

| 파일(js/) | 하는 일 |
| --- | --- |
| `board.js` | 40칸 순서 · `places.js` 이름 · 색 그룹 · 브랜드 이름 스위치 `BRAND_SAFE` |
| `economy.js` | **모든 숫자**. [확정] · [초기값] · [미정] 표시, 규칙 설명은 `docs/marble/RULES.md` |
| `dice.js` | 주사위와 목표 숫자 보정 |
| `characters.js` · `hot.js` | 캐릭터 능력 숫자 · 인기 여행지 뽑기 |
| `crew-ui.js` · `css/crew.css` | 캐릭터 고르기 · 레벨업 · HOT CITY · 마카오 화면 |
| `com.js` · `bot.js` | 컴퓨터 난이도 · 성향 숫자 · 판단 |
| `rules-ui.js` (`css/rules.css`) | 게이지 · 남은 시간 · 환급금 이름표 · 리조트 창 · 컴퓨터 자리 |
| `chance.js` · `chance-fx.js` | 찬스카드 24종 37장 데이터와 미확정 규칙 `RULES` · 덱과 효과 진행 (`docs/marble/CHANCE.md`). 지금 게임은 시험용 10장(`DECK`) |
| `team.js` · `team-ui.js` · `css/team.css` | 2대2 팀전: 자금 지원 · 팀원 방어 규칙 / 창 · 팀 이름표 · 빠른 신호(시험 `node scripts/test-marble-team.js`) |
| `victory.js` | 승리 조건 |
| `engine.js` | 규칙(순수 함수). 고치면 `node scripts/sync-marble.mjs` · 시험 `node scripts/test-marble.js`, 자동 대전 `node scripts/marble/sim.mjs` |
| `net.js` · `config.js` | 한 기기 / 온라인 방 · 온라인 스위치 |
| `sound.js` · `sound-ui.js` (`css/sound.css`) | 효과음 · 음악 3곡 · 아나운서와 설정 창의 소리 줄. 파일 · 출처는 `audio/README.md`, 다시 굽기는 `scripts/marble/sound.py` |
| `css/polish.css` | 마감 층(하늘 · 사람 판 · 단추 · 창 · 승리 화면의 겉모습, marble.css 다음에 읽음) |
| `scene.js` · `cards.js` · `app.js` | 판 그리기 · 카드와 컷신 · 진행과 연출(`EV` 한 줄 = 사건 하나) |
| `assets.js` | 그림 주소. 최종 그림은 파일을 넣고 `READY` 에 id |
| `voice.js` (`css/voice.css`) | 팀 음성(2:2 팀전 · 온라인). 화면에는 `badge(자리)` · `setting()` · `sync(net, 방)` 세 조각만, 말하는 동안 window 이벤트 `cm:talk` |
| `teacher.js` (`teacher.html`) | 선생님 화면: 음성 켜고 끄기 · 학생마다 허락 · 신고. 설명은 `docs/marble/VOICE.md` |
| `studio.js` (`studio.html`) | 개발자 전용 ASSET STUDIO |

## 그림 규격
미니어처 640×640 투명 WebP(바닥 중심 50% · 82%, 최종 도시는 받침 너비 448 · 중심 (320, 440)) · 카드 800×1200 · 컷신은 카드 그림을 같이 씀(영상 · 별도 그림 없음, 움직임은 `cards.js` 의 `cine` 이 코드로 얹음) · 찬스카드 `chance/{id}/art.webp` 800×1200. 말 · 주사위 · 표시 · 건물(양식 네 묶음 asia · europe · medi · modern, 도시 배정은 `assets.js` 의 `BUILD_SETS`)은 사용자가 만들지 않고 Blender 코드가 최종. 임시 그림과 이 그림들은 `scripts/marble/bake.py`(Blender) → `webp.py` 로 다시 구움. 주의: `webp.py` 를 이름 없이 돌리면 최종 그림도 덮어씀.

## 온라인 (지금 꺼짐)
방 하나 = Realtime Database `marble/rooms/{6자리}` = `{ m: 들어온 사람, j: 방과 게임 상태, x: 컴퓨터 성향(읽기 막음, 끝나면 공개), t: 팀전의 편 { uid: "b" 또는 "r" }, at }`. 쓰기는 서버 함수 `marble`(`functions/marble`)만, 수 하나에 트랜잭션 한 번. 말 이동 · 연출은 저장하지 않고 `s.log` 로 각 화면이 재생. 접속 표시는 `marble/on/{방}/{사람}`. 우리 팀만 보는 자료는 `marble/team/{방}/{b 또는 r}/`(빠른 신호 = `sig`, 규칙이 `t` 로 막음).

켜는 순서:
1. Firebase 콘솔 › Authentication › 로그인 방법 › **익명** 사용 설정
2. Realtime Database 규칙에 `database.rules.json` 의 `marble` 부분만 붙여 게시(기존 규칙은 그대로)
3. 함수 배포(deploy.yml 이 `functions/` 변경을 올림)
4. `config.js` 의 `online: true` + `index.html` 의 `config.js?v=` 올리기

개발 확인: 에뮬레이터(auth 9099 · database 9000 · functions 5001, 프로젝트 `demo-marble`)를 켜고 `http://localhost:8765/assets/marble/?emu`. 규칙을 `demo-marble` 이름공간에도 넣어야 함.

- **미니어처가 서는 때(사용자 결정 2026-12-26)**: 도시는 랜드마크(4단계)를 지었을 때, 관광지는 산 뒤에만 미니어처가 보임(`scene.js` 의 `shown`). 그 전에는 점선 빈 터 + 이름표, 1~3단계 건물은 칸 가운데에 크게. 소유 · 건물이 사라지면 같은 기준으로 저절로 내려감.
- **손맛 층**: `css/feel.css` · `js/feel.js` — 단추 눌림 · 물결 · 딸깍, 창 열고 닫힘, 첫 화면 ↔ 게임판 전환, 돈 숫자 튐. app.js 를 고치지 않고 밖에서 지켜보며 얹음(새 단추는 `.bt` · `.roll` · `.ib` 를 쓰면 저절로 적용).
- **플레이어 현황판**: `css/hud.css` — 큰 초상화 액자 + 이름 띠 + 큰 보유 금액(모양만, 내용은 app.js 의 drawPlates). 파산 위기(보유 200만 미만)는 feel.js 가 `is-danger` 를 붙임.
- **VICTORY ALERT**: `js/alert.js` — 한 곳만 더 가지면 이기는 편이 생기는 순간에만 큰 띠 + 위 가운데 작은 알림 + 필요한 칸 반짝임. 소유만 보고 셈(판정은 victory.js), 팀전은 같은 편 합산. `CM.sound.mood("final")` 이 있으면 부름.
