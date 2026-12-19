# MÉMOIRE CAPITAL — 규칙 · 구조 (Part 1 · 1.5, 2026-12-19)

PLAY 메뉴(`#/play`)의 준호 · 조안 2인 실시간 카드 대전. Part 1 = 규칙 엔진 · 서버 판정 · 임시 화면.

## 구조
- `assets/js/capital-core.js` — 규칙 · 카드 106장 · 방(초대/수락/명령). **판정 원본 한 곳.** `RULES` 에 임시 · 미정 값.
- `apps-script/Code.gs` — `capital` 요청 + 위 파일의 복사본(`node scripts/sync-capital.mjs`, check.sh 가 같은지 확인). 저장은 스크립트 속성(3000자씩) + 캐시, 잠금 후 판정.
- `assets/js/capital-net.js` — 서버 호출 · 에뮬레이터(미리보기 · 서버 업데이트 전) · `JJ.capitalFx` 연출 통로.
- `assets/js/views/capital.js` · `assets/css/capital.css` — 로비 + 가로 플레이 화면(임시). 그림 슬롯은 `assets/img/capital/README.md`.
- 시험: `node scripts/test-capital.js` (가짜 시계, 모의 40판, Code.gs 서버 흉내 포함).
- **Part 1.5 실시간 서버(Firebase)**: `functions/index.js`(callable `capital` + Cloud Tasks `capitalTick`, 리전 asia-southeast1) · `database.rules.json` · `assets/js/capital-fb.js`(구독 어댑터) · `assets/js/capital-config.js`(`enabled`). 켜기 전에는 Apps Script 방식 그대로. 설정은 `CAPITAL_설정_안내.md`.
  - RTDB `capital/game/server`(전체 상태 · 아무도 못 읽음) · `pub`(공개) · `priv/{uid}`(내 손패 · 응답) · `events/{seq}`(공개 연출) · `capital/presence/{uid}/{sid}`. 값은 JSON 문자열. 클라이언트는 쓰기 불가(접속 표시만).
  - 명령 한 번 = RTDB 트랜잭션 한 번(판정 · 저장 · 공개/비공개 · 이벤트 함께). 같은 계정 새 기기가 `hello` 하면 예전 기기 명령은 `other_session`.
  - 시험: `npx firebase emulators:exec --project demo-memoire --only auth,database,functions,tasks "node functions/test/capital-firebase.test.js"` (functions/.env.demo-memoire 에 시험용 이메일).
- **카드 그림(2026-12-19)**: 부동산 28장 `assets/img/capital/art/*.webp` · 액션 10종 `assets/img/capital/actions/*.webp`(768px). 화면 자료 `assets/js/capital-cards.js`(원본 `assets/data/capital/cards.json` · `actions.json`) — 판정과 무관, 값이 엔진과 같은지 test-capital.js 가 확인. 원본 PNG 는 프로젝트 파일의 ZIP 에만.

## 서버 판정 · 비공개
- 브라우저에는 `view(state, 내 자리)` 만: 상대 손패 · 덱 순서 · 난수 씨앗 · 선공 금액(둘 다 고르기 전) · 방어 응답(마감 전)은 나가지 않음.
- 참여자: 서버 허용 이메일 두 개만, 방의 host/guest 만 명령 가능, guest 만 수락.
- 명령 중복: `cid` 를 사람마다 최근 40개 기억 → 같은 cid 는 다시 적용하지 않고 지금 화면을 돌려줌.
- 버전 충돌: 화면이 본 `ver` 가 다르면 `conflict` + 최신 화면. 예외: 선공 고르기(자리 확인), 방어 응답(창 번호 `win`), 기권.
- 방어 응답은 공개 `ver` 를 올리지 않고 응답자 `pv` 만 올림 → 상대는 마감 전까지 응답 여부 · 시각 · 손패 수 변화를 알 수 없음.

## 방어 창 (모든 대인 공격: 렌트 · $5 · $2 · 강탈 · 맞교환 · 매수)
- 상태: ATTACK → PREPARING(받는 기기가 화면을 띄우면 ACK 자동 전송, 최대 `ackMaxMs` 2초 기다림 — 없으면 2초에 강제 시작) → DEFENDING(서버가 정한 `startAt`~`endAt` 5초) → 유예 `graceMs` 300ms(최대 500) → RESOLVED(`closeAt`).
- 응답은 **서버가 받은 시각 < closeAt** 이면 인정(화면 누른 시각은 믿지 않음). 준비 중에 온 응답은 ACK 로도 셈. 유예 동안에도 결과 비공개. 마감 처리는 Cloud Tasks(서버 타이머) · 기기 쪽 tick 둘 중 먼저 오는 쪽 — 판정은 늘 저장된 시각과 지금 서버 시각 비교(`tick`, setTimeout 판정 없음).
- ACK 를 일부러 늦춰도 시작이 최대 2초 늦어질 뿐(받는 쪽 생각 시간은 늘 5초). 10초 넘게 늦게 도착한 명령은 `stale` 로 실행 안 함.
- 공격 확정 직전 받는 쪽에게 5초(`RULES.defenseMs`). 방어 카드 유무 · 조기 응답과 무관하게 같은 5초.
- 마감 시 응답이 없으면 수락. 거래거부를 냈으면 그 카드가 버린 덱으로 가고 공격자에게 같은 5초 재방어 창(첫 창 마감 시각부터) … 반복.
- 거래거부 수가 홀수면 공격 취소, 짝수면 성립. 최종 판정 뒤에만 자산 이동 / 지불 요청. 요청이 늦게 와도 결과는 마감 시각 기준.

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
