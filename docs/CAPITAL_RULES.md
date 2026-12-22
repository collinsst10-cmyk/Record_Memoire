# MÉMOIRE CAPITAL — 규칙 · 구조 (Part 1 · 1.5, 2026-12-19)

PLAY 메뉴(`#/play`)의 준호 · 조안 2인 실시간 카드 대전. Part 1 = 규칙 엔진 · 서버 판정 · 임시 화면.

## 구조
- `assets/js/capital-core.js` — 규칙 · 카드 110장 · 방(초대/수락/명령). **판정 원본 한 곳.** `RULES` 에 임시 · 미정 값.
- `apps-script/Code.gs` — `capital` 요청 + 위 파일의 복사본(`node scripts/sync-capital.mjs`, check.sh 가 같은지 확인). 저장은 스크립트 속성(3000자씩) + 캐시, 잠금 후 판정.
- `assets/js/capital-net.js` — 서버 호출 · 에뮬레이터(미리보기 · 서버 업데이트 전) · `JJ.capitalFx` 연출 통로.
- `assets/js/views/capital.js` · `assets/css/capital.css` — 로비 + 가로 플레이 화면(임시). 그림 슬롯은 `assets/img/capital/README.md`.
- 시험: `node scripts/test-capital.js` (가짜 시계, 모의 40판, Code.gs 서버 흉내 포함).
- **실시간(무료, 2026-12-19 사용자 「무료로 가능하게」)**: 판정 · 저장은 Apps Script `capital_` 그대로 → `capitalPush_` 가 결과를 Firebase 무료(Spark) Realtime Database 에 REST PATCH(스크립트 속성 `CAPITAL_FB_URL` · `CAPITAL_FB_SECRET`). 화면은 `assets/js/capital-fb.js` 로 구독(폴링 없음), 켜기 `assets/js/capital-config.js`(`enabled`). 결제 · Cloud Functions 없음. 설정은 `CAPITAL_설정_안내.md`.
  - RTDB `capital/game/pub`(공개) · `priv/{이메일키 — 소문자, 점→쉼표}`(내 손패 · 응답 · 지금 기기 sid) · `events/{경기id}/{seq 9자리}`(공개 연출, 최근 80개) · `capital/presence/{이메일키}/{sid}`. 값은 JSON 문자열. 클라이언트는 접속 표시만 씀(규칙 `database.rules.json`, 운영은 콘솔에 실제 이메일).
  - 같은 계정 새 기기가 `hello` 하면 예전 기기 명령은 `other_session`. 무료에는 서버 타이머가 없어 마감 시각에 기기들이 `tick` — 판정은 저장된 시각 기준이라 늦게 와도 결과 같음.
  - 시험: `tests/capital-live/`(Code.gs 를 vm 으로 읽는 서버 흉내 + RTDB 에뮬레이터 + 같은 어댑터). 실행법은 설정 안내 맨 아래.
- **카드 106장(2026-12-19)**: 매핑은 `assets/js/capital-cards.js` 하나(`design(core,id)` · `manifest(core)` — 앞면 58종 + 뒷면). 부동산 28장 `art/` · 액션 10종 `actions/` 은 사용자 그림, 돈 · 와일드 · 임대료 · 뒷면(`card-back.webp`)도 사용자 그림(임대료 · 뒷면 2026-12-20 v6.3.4) — 목록 · 그림 요청은 `assets/img/capital/README.md`. 렌트: 두 색 $1 ×10(모든 상대) · 만능 $3 ×3(상대 1명). 와일드는 놓인 색이 위(돌리기 = `arrange`). 판정과 무관, 값이 엔진과 같은지 test-capital.js 가 확인.

## 서버 판정 · 비공개
- 브라우저에는 `view(state, 내 자리)` 만: 상대 손패 · 덱 순서 · 난수 씨앗 · 선공 금액(둘 다 고르기 전) · 방어 응답(마감 전)은 나가지 않음.
- 참여자: 서버 허용 이메일 두 개만, 방의 host/guest 만 명령 가능, guest 만 수락.
- 명령 중복: `cid` 를 사람마다 최근 40개 기억 → 같은 cid 는 다시 적용하지 않고 지금 화면을 돌려줌.
- 버전 충돌: 화면이 본 `ver` 가 다르면 `conflict` + 최신 화면. 예외: 선공 고르기(자리 확인), 방어 응답(창 번호 `win`), 기권.
- 방어 응답은 공개 `ver` 를 올리지 않고 응답자 `pv` 만 올림 → 상대는 마감 전까지 응답 여부 · 시각 · 손패 수 변화를 알 수 없음.

## 방어 창 (모든 대인 공격: 렌트 · $5 · $2 · 강탈 · 맞교환 · 매수)
- 상태: ATTACK → PREPARING(받는 기기가 화면을 띄우면 ACK 자동 전송, 최대 `ackMaxMs` 2초 기다림 — 없으면 2초에 강제 시작) → DEFENDING(서버가 정한 `startAt`~`endAt` 5초) → 유예 `graceMs` 300ms(최대 500) → RESOLVED(`closeAt`).
- 응답은 **서버가 받은 시각 < closeAt** 이면 인정(화면 누른 시각은 믿지 않음). 준비 중에 온 응답은 ACK 로도 셈. 유예 동안에도 결과 비공개. 마감 처리는 기기 쪽 tick(무료 방식엔 서버 타이머 없음) 또는 다음 요청 중 먼저 오는 쪽 — 판정은 늘 저장된 시각과 지금 서버 시각 비교(`tick`, setTimeout 판정 없음).
- ACK 를 일부러 늦춰도 시작이 최대 2초 늦어질 뿐(받는 쪽 생각 시간은 늘 5초). 10초 넘게 늦게 도착한 명령은 `stale` 로 실행 안 함.
- 공격 확정 직전 받는 쪽에게 5초(`RULES.defenseMs`). 방어 카드 유무 · 조기 응답과 무관하게 같은 5초.
- 마감 시 응답이 없으면 수락. 거래거부를 냈으면 그 카드가 버린 덱으로 가고 공격자에게 같은 5초 재방어 창(첫 창 마감 시각부터) … 반복.
- 거래거부 수가 홀수면 공격 취소, 짝수면 성립. 최종 판정 뒤에만 자산 이동 / 지불 요청. 요청이 늦게 와도 결과는 마감 시각 기준.

## 새 액션 3종 (v6.4.2, 사용자 2026-12-20 「경매 · 보험 · 시타델처럼 부동산을 부수는 카드」) — 카드 110장
- **경매는 지금 덱에 없음**(사용자 2026-12-20 「경매는 어렵다 · 빼 둬 · 다음에 넣자」, v6.4.4): `ACTIONS` 의 경매 줄만 주석 — 아래 규칙 · 서버 코드 · 그림은 그대로 두었으니 다시 넣을 때 그 줄을 살리고 시험(PR #228)을 되살리면 됨.
- **경매**(2장 · 은행 $2): 덱 맨 위부터 부동산(와일드 포함)이 나올 때까지 뒤집음(다른 카드는 버린 덱). 둘이 `bid`(0 ~ 내 은행 돈)를 몰래 한 번씩, 15초(`auctionMs`) 안에 안 걸면 $0. 둘 다 걸거나 마감되면 높은 쪽이 가져가고 건 돈을 상대에게 지불(지불 흐름 `reason: 'auction'`), 같으면 연 사람. 와일드는 낙찰자의 미완성 묶음 중 가장 많이 모인 색으로. 금액은 결과(`auctionResult`)까지 비공개 · 공개는 `done` 만. 입찰은 버전 충돌 검사 예외.
- **보험**(2장 · $3): 내 앞에 깔아 둠(`guard[seat]`, 한 장까지 `guardMax`). 상대의 강탈 · 맞교환 · 매수 · 철거(`RULES.insured`)가 오면 방어 창 없이 보험 한 장이 버린 덱으로 가고 공격은 끝(`insured`). 임대료 · 청구는 못 막음.
- **철거**(2장 · $3, 대인 공격 — 거래거부로 막을 수 있음): 상대 미완성 세트의 부동산 한 장, 또는 세트 위 건물 하나(호텔부터)를 버린 덱으로(`demolish`). 완성 세트의 부동산은 못 부숨.

## 장기전 와일드만 모인 세트 (사용자 2026-12-21 「서울은 2로」, v6.7.4)
- 장기전도 와일드만 모인 묶음이 장수를 채우면 완성(전 v6.6 「일반 부동산 없는 묶음은 완성 불가」 삭제). 전색 와일드만 모인 묶음은 `rainbowAloneCompletes`(false)대로 미완성.

## 장기전 판 7칸 제한 · 도시 파괴 (사용자 2026-12-21 · 2026-12-22 v6.12.0 에서 매각 → 파괴 — 장기전 `mode: 'long'` 만, 기본전 그대로)
- 공항 · 인프라도 도시 한 종으로 셈(사용자 2026-12-21 확인 — `cityTypes` 가 모든 색을 셈).
- **칸 = 판에 놓인 도시 묶음 수**(사용자 2026-12-22 「7개만 깔 수 있는데 8개 깔린 건 뭐야」, v6.8.0): 완성 세트 옆에 생기는 같은 색 둘째 묶음도 한 칸. 전에는 색 종류만 세어 8묶음 이상이 가능했음(`slotFree` · `joinable`).
- 한 사람 앞 도시 묶음은 `RULES.cityMax`(7)칸까지(아래 「8종째」 = 8칸째). **내 손에서 놓을 때만** 막음: 부동산 놓기 · 와일드를 새 색으로 놓기 · 와일드 색 바꾸기(`arrange`)로 8종째가 되면 거절(`city_max`).
- **도시 파괴**(`{t:'raze', group}`): 내 차례 · 행동 1번으로 내 미완성 도시 하나를 버린 덱으로. 돈은 받지 않음. 완성 세트는 불가. 화면은 반드시 재확인 창을 거침. 이벤트 `raze`.
- **받은 8종째 카드는 손패로**(사용자 「1번」): 강탈 · 맞교환 · 지불(필드 카드) · 경매 낙찰로 받은 카드가 8종째면 판 대신 받는 사람 손패로(`toHand{seat,card,color}`). 8종째 세트를 매수하면 카드는 손패로, 그 위 건물은 받는 사람 은행으로.
- 놓을 곳이 없는(7종이 다 차서 맞는 색이 없는) 부동산 · 와일드는 은행에 넣을 수 있음(행동 1번, 카드 가치만큼). 놓을 수 있는 부동산은 예전처럼 은행 불가.
- 손패로 받아 손패 한도를 넘으면 내 턴 끝에 평소처럼 골라 버림.

## 장기전 단계 · 마지막 턴 (사용자 2026-12-22, v6.12.0 — `stageRule` · `tax` · `levy` · `claimWin`)

두 사람에게 똑같이 적용. 지는 쪽에만 주는 이점은 넣지 말 것(사용자 「어드벤티지를 주면 안돼지」).

| | 호황기 (둘이 합쳐 3세트) | 과열기 (합쳐 6세트 또는 한 명 4세트) |
| --- | --- | --- |
| 차례 시작에 은행이 떼는 돈 `bankPct` | $10 넘는 돈의 30% (올림) | $10 넘는 돈의 40% (올림) |
| 채권 회수 · 생일 `levy` | $1 더 냄 | $2 더 냄 |
| 한 턴 행동 `stagePlays` | 3번 | 4번 |
| 완성 세트 강탈 · 맞교환 `crack` | 불가 | 가능 |

- 더 낸 돈은 받는 사람이 아니라 은행으로(현금만). 임대료에는 없음. 인프라를 완성한 사람은 차례마다 떼이는 돈을 안 냄. 공항 완성은 상대 차례마다 $1.
- **마지막 턴**: 5세트를 채우면 상대에게 한 턴을 더 줌(이벤트 `lastTurn`). 지키면 승리, 그 사이 깨지면 계속. 둘 다 5세트면 세트 → 현금 → 건물 → 부동산 장수 순.
- 50% · 단계가 바뀔 때 한꺼번에 떼기 · 카드 3장 다 갖기는 사용자가 뺌.
- 균형 시험(어려움끼리 400판): 선공 승률 55%, 가운데값 26턴.

## 미정 예외 (임시 적용 — `RULES` 에서 바꿈)
| 값 | 지금 | 뜻 |
| --- | --- | --- |
| `bankFirst` | true | 은행 카드를 모두 내야 필드 자산을 낼 수 있음 |
| `rainbowPayable` | false | 전색 와일드는 지불 불가 (가치 0) |
| `rainbowAloneCompletes` | false | 전색 와일드만 모인 묶음은 세트 아님 |
| `brokenSetBuildings` | bank | 세트가 깨지면 건물은 주인 은행으로 |
| 지불로 받은 건물 | 받는 사람 은행 | 매수(인수)는 세트째 건물 포함 |
| `counterCountsAsPlay` | false | 재방어 거래거부는 3장에 세지 않음 |
| `payTimeoutMs` | 0 | 지불 고르기 시간 제한 없음 |
| `winCheckBoth` | true | 맞교환으로 상대가 3세트가 되면 상대 승리(공격자 먼저 확인) |
| 호텔 장수 | 2 | 106장 기준 임시값 |
| 호텔 짓기 | 주택 없이 완성 세트에 바로 | +$4, 주택과 함께면 +$3 +$4 = +$7 (사용자 2026-12-20 「호텔 1번」) |
| 와일드 색 바꾸기 | 내 차례에 자유(장수 안 셈) | |
| 같은 색 넘침 | 새 묶음으로 | 렌트는 그 색 중 가장 큰 묶음 |

## 연출 이벤트 (`JJ.capitalFx.on((event, view, meta) => …)`)
공통 필드(Part 1.5): `eventId`(경기id:seq) · `seq` · `serverTime` · `type` · `actor`(자리) · `payload` · `playAt`(서버 시각, 두 기기 같은 시각에 시작) · `duration`(ms, `RULES.fx`) · `priority`(방어 계열 `high`).
`capitalFx` 가 seq 순서 · eventId 중복 제거 · playAt 맞춰 재생, `high` 는 일반 줄을 기다리지 않음. 재생 시각이 1.5초 넘게 지난 것(재접속 · 새로고침)은 `meta.late = true` 로만 알림(몰아 틀지 않음).
새 이벤트: `defenseOpen{by,ackBy}` `defenseStart{startAt,endAt,closeAt,forced}` `defenseResult`(closeAt 에).
`firstOpen` `firstPick{seat,slot}` `firstReveal{values,picks,first}` `turn` `draw{seat,n}`(본인은 `mine.cards`) `reshuffle` `bank` `prop` `action` `build` `attack` `defenseOpen{by,deadline}` `defenseResult{by,answer,auto}` `cancelled` `nothingToPay` `payAsk` `pay` `steal` `swap` `buyout` `arrange` `buildingsMoved` `end` `resign` `win` — 모두 `seq` · `t`(서버 시각).

## 미검증
- 실제 Apps Script 배포 · 두 계정 실기기(로그인 후 검증은 준호 담당). Apps Script 응답 지연(보통 1~2초)이 5초 창에 주는 체감.
- 에뮬레이터는 저장본이 브라우저 localStorage 에 있어 비공개가 보장되지 않음(시험 전용). 스크립트 편집 권한자는 속성 저장본을 볼 수 있음.
