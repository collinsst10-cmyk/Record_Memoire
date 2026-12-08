# JOANCOAN Phase 01 — 도안보기 · 칸 세기 점검

- 작성: Claude · 2026-12-08 · 브랜치 `claude/project-thread-ougb6v`
- 대상: 조안코안 › 도안 보기(`#knit--patterns--id`) · 칸 세기(`JJ.knitCount`) — iPad 9세대 4:3 가로, Safari · 홈 화면 앱(PWA)
- **점검 기준: main `c66a237` (v3.31, ChatGPT PR #162 까지)**. 열린 PR #163(Claude, v3.32 대시보드 모양)은 미병합이라 기준에서 제외하고, 겹치는 부분만 A10 에 따로 적음.
  이유: #163 은 `knit-patterns.js` 마크업 · `knit-desk.css` 색 덮기만 바꾸고 `knit-count.js` 동작은 그대로라 동작 점검 결과는 두 기준에서 같음.
- 방법: 코드 읽기만(소스 수정 · 실행 · 배포 없음). **실기기 · 브라우저 실행 검증은 하지 않음** — 코드로 확인한 것은 「확인」, 코드로 판단할 수 없는 것은 「추측」 · UNVERIFIED 로 구분.
- 상태: COMPLETE 검증 완료 · PARTIAL 일부 구현 · BUG 오류 확인 · MISSING 미구현 · UNVERIFIED 검증 필요
- 우선순위: P0 다음 단계 전에 해결 · P1 해당 Phase 에서 · P2 나중

## 1. 점검표

| ID | 기능 | 상태 | 파일:함수 | 문제 | 개선 방향 | 우선순위 |
|---|---|---|---|---|---|---|
| A01-1 | 화면 골격 | PARTIAL | knit-count.js:`open`(마크업) · knit-count.css `.kq-in` | 위 줄 = 닫기 · 제목 · 「세기/격자 맞추기」 탭. 명세의 「위: 진행률만」과 다름. 아래 줄 = 확대 묶음 · 단 이동 · 끝 묶음(복귀 · 음성 · 집중 · 설정) | 위 줄을 진행률 막대로 바꾸고 닫기 · 모드 전환은 아래/설정으로 이동(Phase 03) | P1 |
| A01-2 | 설정 패널의 도안 가림 | COMPLETE(코드) | knit-count.css `.kq.kq-open .kq-in` | 가로에서는 패널이 격자 열(250~300px)로 들어와 도안을 **밀어냄**(덮지 않음). 세로 ≤900px 은 아래 42% 행 | 유지. 단, 한 번이라도 움직인 뒤(`moved`)에는 ResizeObserver 가 다시 맞추지 않고 가운데 줄만 맞춤 → 패널을 열면 도안 오른쪽이 잘려 보일 수 있음(A05-6 과 함께 확인) | P2 |
| A01-3 | 확대 배율 창 | PARTIAL | knit-count.js `zoomDialog` | 모달 `<dialog>` 라 열린 동안 도안 조작 불가 · 가림 | 기본 메뉴에서 빼기로 했으므로 세부 설정 안으로(Phase 07) | P2 |
| A01-4 | Safe Area | PARTIAL | knit-count.css 줄 112 · 173 · 175 · 206 | `env(safe-area-inset-*)` 를 셸(`.kq` padding) · 위 줄 · 아래 줄 · 미디어쿼리에서 **여러 겹으로 덮어씀**(281줄 중 덮어쓰기 층 4개 이상). 실제 적용 값은 마지막 규칙이 결정 → 읽기 어렵고 회귀 위험 | Phase 03 에서 셸 한 곳으로 정리, 이전 층 삭제 | P1 |
| A01-5 | iPad 위쪽 뿌옇게 보임 | 해결됨(다른 작업) | `assets/js/update-check.js`(PR #163, v3.32) | PR #163 스레드 확인 결과: 홈 화면 앱이 배포 뒤에도 옛 v3.30 화면을 계속 보여 준 것이 원인. 이제 `config.js` 버전이 다르면 한 번 새로 고침 | 실기기에서 v3.32 이상으로 바뀌었는지만 확인 | P2 |
| A02-1 | 격자 찾기 | BUG → 수정(v3.33 · v3.34) | knit-count.js `detect` · `lines` · `merge` | 사용자 확인(2026-12-08): 칸 가운데 가로 막대 기호를 선으로 세어 세로 칸이 반으로 나뉨. 합성 도안 16종 중 기존 8종 실패 → 수정 후 16종 통과. v3.34: 선이 왼쪽 · 위로 1px 밀리고 굵은 10칸 선 근처에서 더 어긋남 → 선마다 실제 자리(`g.xs` · `g.ys`), 정밀 시험 12종 중 10종 0.5px 이내(v3.33 은 0종) | 실제 도안으로 다시 확인(조안) | P0 |
| A02-2 | 단 · 코 번호 | COMPLETE(코드) | knit-count.js `open`(`st.row = rows - cur`) · `drawSide` | 단은 **아래부터** 셈(`rows - row`), 코는 왼쪽부터 `col+1` | 재사용 | — |
| A02-3 | 작업 방향 | PARTIAL | knit-count.js `runsOf` · `st.dir` | 읽는 방향이 오른쪽부터/왼쪽부터 **고정 한 가지**. 평뜨기(왕복)는 단마다 방향이 바뀌는데 자동 교대 없음 | 「왕복(홀수 단 오른쪽 · 짝수 단 왼쪽)」 선택지 추가 검토(Phase 04). 조안의 실제 뜨개 방식 확인 필요 | P1 |
| A02-4 | 현재 작업 코 | PARTIAL | knit-count.js `setStitch` · `draw` | 코 위치는 손잡이 끌기 · 길게 누르기로만 정함. 화면에 **코 번호 숫자 표시 없음** | 「현재 단·코」 가운데 표시에 코 번호 추가(Phase 04 · 06) | P1 |
| A03-1 | 단 완료 | PARTIAL | knit-count.js `follow(+1)` | 다음 단 이동 · 흐리게 · 뷰어 단수 카운터 +1 동작(확인). **성취 효과 없음**, 진행률 막대 없음 | Phase 05 · 06 | P1 |
| A03-2 | 완료 취소 | COMPLETE(코드) | knit-count.js `follow(-1)` · `record.stitches` | 직전 단 · 그 단의 코 위치 · 마지막 단 완료 표시(`finished`) · 뷰어 카운터 −1 복원 | 재사용 | — |
| A03-3 | 중복 실행 | BUG(설계) | knit-count.js `dlg` click → `follow` | 잠금 · 간격 제한이 없어 빠른 두 번 탭, 또는 음성 + 손가락이 겹치면 **두 단이 완료됨**. 단추는 다시 그리기 전까지 살아 있음 | 완료/취소에 짧은 잠금(예: 600ms) 또는 「직전 동작과 같은 단이면 무시」(Phase 06) | P0 |
| A03-4 | 진행률 | MISSING | — | 완료 단 / 전체 단 / % 표시 없음. 가운데 숫자 칸(`data-goline`)은 **보고 있는 줄**이지 완료 단이 아님 | 자료는 이미 있음: `st.cur` · `st.grid.rows` · `records().finished` → 계산만, 저장하지 않음(Phase 05) | P1 |
| A03-5 | 제작 작업별 진행과 뷰어 카운터 | PARTIAL | knit-count.js `follow`(`if (!project && o.step)`) | 「기본」 작업만 뷰어 단수 카운터와 연동. 이름 붙인 작업은 연동 안 됨. 뷰어 카운터를 손으로 바꿔도 칸 세기 `cur` 에 반영 안 됨(한 방향) | 기준 하나로 정하기 — 사용자 결정 필요 | P1 |
| A04-1 | 작업 위치 저장 | PARTIAL | knit-count.js `save` · 키 `jj.knit.count.[계정, 도안id, fileKey, 쪽]` | **이 기기 localStorage 에만** 저장. 드라이브 · 다른 기기와 공유 안 됨 | 아래 위험 R1~R3 참조. 드라이브 저장은 서버 변경이 필요해 사용자 승인 후 | P0 |
| A04-2 | 격자 맞추기 중 저장 | BUG | knit-count.js `save`(`st.mode !== "count"` 이면 저장 안 함) | 모서리 · 칸 수를 고치고 「맞아요, 세기」 전에 닫으면 **고친 격자가 사라짐** | 격자 단계도 저장하거나 닫을 때 확인(Phase 07) | P1 |
| A04-3 | 다시 열기 복원 | COMPLETE(코드) | knit-count.js 그림 불러오기 IIFE | 격자(0~1 비율) · 방향 · 현재 단 · 화면 위치 복원. 위치가 저장돼 있으면 자동 맞춤 대신 그 위치 | 재사용 | — |
| A04-4 | 작업 위치 복귀 | COMPLETE(코드) | knit-count.js `data-curgo` → `follow(0)` | 현재 작업 단으로 이동 + 가운데 맞춤 | 재사용(오른쪽 위 칸) | — |
| A05-1 | ± 확대 | COMPLETE(재검증) | knit-count.js click `s.z` · `zoomAt` | **Known Issue 맞음**: 한 번 누르면 화면 가운데 기준 ×1.3, 길게 누르면 ×1.13 반복(100ms) | 명세대로 기본 메뉴에서 빼고 핀치 · 세부 설정으로 | P1 |
| A05-2 | 작업 확대 | COMPLETE(재검증) | knit-count.js `autoFit` | **Known Issue 맞음**: 한 코 = `prefs.cellSize`(18/22/30px) 기준, 가로 가운데 · 현재 단 가운데 | 「작업 보기」로 재사용 | — |
| A05-3 | 전체 보기 · 정밀 보기 | PARTIAL | knit-count.js `fit` · `data-zoom-preset="300"` | 전체 보기 있음. 「정밀 확대」는 배율 창 안의 300% 버튼뿐(전용 동작 아님) | 「정밀 보기」 = 코 크기 30~40px 고정 등 정의 필요(Phase 07) | P1 |
| A05-4 | 핀치 · 좌표 | COMPLETE(코드) | knit-count.js pointer 이벤트 · `toScr`/`toImg` | 캔버스 `touch-action:none` · `gesturestart` 막음, 두 손가락 핀치는 손가락 가운데 기준 | 재사용 | — |
| A05-5 | 도안 확대와 UI 확대 분리 | UNVERIFIED | index.html viewport(`user-scalable` 제한 없음) | 캔버스 밖(도구 줄 · 패널)에서 핀치하면 Safari 가 **페이지 전체를 확대**할 수 있음(추측) | 실기기 확인 후 셸에 `touch-action` 제한(Phase 03) | P1 |
| A05-6 | 우측 도안 여백 과다 | UNVERIFIED | knit-count.js `fit`(pad 10 · `right = 0`) | 코드상 여백은 좌우 대칭으로 계산됨 — 오른쪽만 넓어지는 원인을 코드에서 못 찾음. 추측: 세로로 긴 쪽을 4:3 가로에서 높이에 맞추면 양옆이 비거나, 패널 열(`kq-open`) 전환 중 크기 측정 시점 문제 | 실기기 캡처로 재현 조건 확인 후 수정 | P1 |
| A05-7 | 자동 중앙 정렬 | COMPLETE(코드) | knit-count.js `centerLine` · `show` | 단 이동 시 세로 가운데. 손으로 끌면 `tracking=false` 로 멈춤 | 재사용 | — |
| A06-1 | 하단 버튼 이벤트 | COMPLETE(코드) | knit-count.js `dlg` click 위임 · `data-*` | 버튼은 `data-*` 이름으로만 연결 → 위치를 옮겨도 동작 유지(재배치 쉬움) | 같은 `data-*` 유지하며 재배치 | — |
| A06-2 | 3×3 배치 대응표 | PARTIAL | knit-count.js 마크업 · `drawSide`(`data-nav`) | 아래 「5. 명세 대응표」 참조. 「현재 단·코」 표시 · 정밀 보기 · 성취 효과 없음. 없애야 할 ± · 배율 · 집중 버튼이 기본 메뉴에 있음 | Phase 06 | P1 |
| A06-3 | 이전 · 다음 단 조회 | PARTIAL | knit-count.js `move` · `data-mv` · `data-goline` | 지금은 가운데 묶음 안의 ▲▼ 와 숫자 입력. 3×3 에서 자리가 없음 | 대체 배치 후보: 도안 위아래 밀기(이미 됨) + 세부 설정의 「단 번호로 가기」. 사용자 확인 필요 | P2 |
| A06-4 | 집중 모드 | COMPLETE(재검증) | knit-count.js `toggleFocus` | **Known Issue 맞음**: Fullscreen API(`requestFullscreen`, 접두어 없음)에 의존. 실패해도 `kq-focus` 클래스는 켜짐. 홈 화면 앱(standalone)에서는 전체화면 API 가 동작하지 않음(추측) | 명세대로 버튼 제거. `.kq-focus` CSS 는 지울지 Phase 06 에서 결정 | P1 |
| A07-1 | 설정 패널 | COMPLETE(코드) | knit-count.js `drawSide`(작업 기록 · 방향 · 격자 · 도안 표시 · 음성 · 확대 및 화면) | 기능은 많음. 다시 그릴 때마다 `innerHTML` 전체 교체(열린 묶음 · 스크롤은 유지) | 재사용. 명세 「세부 설정」 = 이 패널 | — |
| A07-2 | 격자 맞추기 | COMPLETE(코드) | knit-count.js `corner` · `data-n` · `data-rebox` | 노란 모서리 끌기 · 칸 수 ± · 다시 둘러싸기 | 재사용. A04-2 저장 문제만 | — |
| A07-3 | 터치 잠금 | COMPLETE(코드) | knit-count.js `locked` | 잠그면 확대 · 이동 · 탭 막음(단추는 동작) | 재사용 | — |
| A08-1 | 음성 지원 · 권한 | PARTIAL | knit-count.js `toggleSpeech` | `webkitSpeechRecognition`, `ko-KR`, `continuous`, 최종 결과만. 거부 시 「마이크 권한 거부 · 다시 시도」 | 실기기 확인 | P0 |
| A08-2 | 명령어 일치 · confidence | COMPLETE(재검증) | knit-count.js `onresult` | **Known Issue 맞음**: 공백 · 끝 문장부호만 뗀 뒤 **정확히 일치**해야 함. `confidence >= .75` 는 「다 떴어 · 단 완료 · 완료 취소」 세 개에만. 추측: Safari 가 confidence 를 0 으로 주면 완료 명령이 **항상 무시**됨 — 「음성이 안 된다」의 유력 원인 후보 | Phase 08: 실기기에서 transcript · confidence 기록 → 일치 규칙 완화(포함 · 띄어쓰기 무시 · 동의어) | P0 |
| A08-3 | 끊긴 뒤 재연결 | MISSING(재검증) | knit-count.js `instance.onend` | **Known Issue 맞음**: `onend` 에서 끔 표시만, 자동 다시 시작 없음. 오류(`no-speech` 등)도 바로 끔. 화면 전환 · `pagehide` 에서 끔(의도) | 사용자가 켜 둔 동안만 `onend` 후 다시 시작(횟수 제한) | P0 |
| A08-4 | 사용자 명령어 · 음성 등록 | MISSING | — | 명령어는 코드 안 고정 Map. 기능 선택 → 명령어 지정 → 음성 등록 → 테스트 흐름 없음 | Phase 08 · 09. 경량 KWS · 화자 검증은 실기기 성능 확인 전 확정 금지 | P2 |
| A08-5 | 효과음 | COMPLETE(코드) | knit-count.js `playVoiceCue` | 음성 명령 성공 시 660Hz 짧은 소리(설정에서 끄기) | 재사용 | — |
| A09-1 | PDF 불러오기 · 캐시 | COMPLETE(코드) | knit-doc.js `openPdf` · `keep` · `readCache` · `remember` | PDF.js 4.10.38(jsDelivr CDN), IndexedDB 캐시 240MB · 45일, 메모리 112MB | 재사용 | — |
| A09-2 | 칸 세기 그림 | UNVERIFIED | knit-count.js 그림 불러오기(`o.draw(2400)` · `getImageData`) · `openFile`(최대 16MP) | 뷰어가 이미 그린 쪽과 **별도로** 2400px 로 다시 그리고, RGBA 복사본 + 회색 배열을 계속 들고 있음. A4 쪽 기준 약 70MB(계산), 사진은 최대 약 140MB. 뷰어 캔버스 · 앞뒤 쪽 미리 그림과 동시에 존재 | 실기기 메모리 측정 후 결정(Phase 10) | P1 |
| A09-3 | 오프라인 · PWA | MISSING | index.html · manifest(`display: standalone`) | 서비스 워커 없음 → PDF.js 를 CDN 에서 받으므로 네트워크 없으면 도안 열기 불가(추측). 화면 꺼짐 방지는 `JJ.knitM.wake`(Wake Lock) | 범위 밖이면 기록만. 필요 시 Phase 10 | P2 |
| A10 | 재사용 · 충돌 | — | — | 아래 3 · 4 절 | — | P0 |

## 2. 재사용 대상

- 동작 엔진 전부: `JJ.knitCount.open`(격자 찾기 `detect` · 색 묶음 `cellColors`/`cluster`/`runsOf` · `follow` 완료/취소 · `autoFit` · `fit` · `centerLine` · 핀치 · 잠금 · 저장 키). 하단 버튼은 `data-*` 위임이라 마크업만 바꿔 재배치 가능.
- 설정 패널 `drawSide` 의 묶음 구조(`<details data-group>`) — 「세부 설정」으로 그대로.
- `JJ.knitM.wake`(화면 꺼짐 방지) · `JJ.knitM.fitViewport` · `JJ.knitM.small/ios`.
- 뷰어: `knit-doc.js` 의 `open` · 캐시 · `free` 캔버스 해제, `knit-patterns.js` 의 단수 카운터 `setN`(→ `o.step`), 위치 저장 `writeView`.
- 진행률 계산 재료: `st.cur` · `st.grid.rows` · `records().finished` (새 저장 필요 없음).

## 3. 수정 · 신규 개발 대상

| 구분 | 대상 | Phase |
|---|---|---|
| 수정 | `knit-count.css` 덮어쓰기 층 정리(Safe Area 한 곳) | 03 |
| 수정 | `open` 마크업: 위 줄 → 진행률, 아래 3×3 | 03 · 06 |
| 신규 | 물결 진행률 막대(계산만) | 05 |
| 신규 | 완료 성취 효과 · 완료/취소 중복 잠금 | 06 |
| 신규 | 「현재 단·코」 표시(코 번호) · 왕복 방향 | 04 · 06 |
| 수정 | 정밀 보기 정의 · 배율 창을 세부 설정으로 · ± · 집중 버튼 제거 | 06 · 07 |
| 수정 | 격자 맞추기 중 저장(A04-2) | 07 |
| 수정 | 음성: 일치 규칙 · 재연결 · 상태 표시 | 08 |
| 신규 | 명령어 지정 · 음성 등록(조사 후) | 09 |

## 4. 충돌 · 데이터 손실 위험

- **R1 기기 · 브라우저마다 따로 저장**(A04-1): 칸 세기 진행은 localStorage 에만 있음. iPad 의 Safari 와 홈 화면 앱은 저장 공간이 서로 다름(iOS 일반 동작, 실기기 확인 필요) → Safari 에서 센 단이 홈 화면 앱에 안 보일 수 있음. Safari 는 오래 안 쓴 사이트 저장소를 지울 수 있음(추측, 실기기 확인).
- **R2 원본 파일을 바꾸면 진행이 끊김**: 키에 `fileKey`(파일 버전 지문)가 들어가 도안 파일을 교체하면 새 키가 됨. 옛 형식(`legacyKey`)만 이어받음.
- **R3 두 개의 단수**: 뷰어 단수 카운터(`marks`, 드라이브, 도안 하나에 하나)와 칸 세기 `cur`(기기 · 쪽 · 작업별)가 따로 있음. 연동은 「기본 작업」에서 칸 세기 → 카운터 한 방향뿐.
- **R4 중복 완료**(A03-3): 빠른 두 번 탭 · 음성 겹침으로 단이 두 칸 넘어감 — 취소로 되돌릴 수는 있음.
- **열린 PR 과 겹침 (A10)**
  - **#163** `claude/project-thread-0vp49p` v3.32(미병합, mergeable): `knit-patterns.js` 열람 마크업 · 새 `knit-desk.css`(`.kq` 색을 네이비 · 버터 · 하늘로 덮음, `.kq-nav [data-cur]` 색 포함), theme-color `#414440 → #1F3A5F`, 집중 버튼을 오른쪽 레일로 옮김. → Phase 02~06 의 디자인 · 하단 버튼 작업과 **같은 선택자를 다시 덮게 됨**. #163 병합 여부를 먼저 정하고 그 위에서 시작해야 함. 위쪽 뿌옇게 보임 조사도 그 스레드 담당.
  - **#155** `chatgpt/knit-count-toolbar`(ChatGPT, 2026-12-06, 기준 a69f9a2 — 이후 main 이 v3.31 까지 진행): `knit-patterns.js/css`, `config.js` 버전. 오래돼 현재 main 과 충돌 가능성 높음 · 내용이 이후 PR 들로 대체됐을 수 있음 → 사용자/ChatGPT 에 정리 여부 확인 필요(이 문서는 고치지 않음).
  - **#157** `chatgpt/knit-preview-refresh`: 관리자 미리보기만 — 겹침 적음.
  - `WORK_STATUS.md` 의 ChatGPT `chatgpt/knit-organic` 「진행 중」 줄은 이미 PR #160 으로 병합됨(기록이 안 바뀐 것으로 보임 — ChatGPT 기록이라 고치지 않음).
- **디자인 규칙 충돌**: 명세의 핑크 `#E7B5CA` · 라벤더 `#D9C4EF` 는 AGENTS.md 「핑크 금지 · 공식 팔레트만」과 다름. → **사용자 승인(2026-12-08): 도안 보기 · 칸 세기에서만 허용**, AGENTS.md 에 예외로 기록함. 지금 허용된 예외는 조안코안 전체개요(하트 · 코랄), 완성 작품 컬렉션(블러시 · 라벤더), 조안코안 전체(베이지 · 세이지)뿐 → 도안 보기에 쓰려면 Phase 02 에서 사용자 확인 후 AGENTS.md 에 예외로 적어야 함. 캔버스 숫자 글꼴이 `sans-serif`(Paperlogy 아님)인 것도 함께 정리.

## 5. 명세 3×3 대응표 (현재 코드 기준)

| 명세 | 지금 | 상태 |
|---|---|---|
| 전체 보기 | `data-overview` · `data-view-toggle` | 있음 |
| 작업 보기 | `data-fitv` → `autoFit` | 있음 |
| 정밀 보기 | 배율 창 `data-zoom-preset="300"` | 전용 동작 없음 |
| 완료 취소 | `data-nav [data-cur="-1"]` | 있음(원형 · 아이콘만, 색은 명세와 다름) |
| 현재 단·코 | `data-goline`(보고 있는 줄) | 코 번호 없음 · 의미 다름 |
| 단 완료 | `data-nav [data-cur="1"]` | 있음(아이콘만, 텍스트 없음) |
| 작업 위치 복귀 | `data-curgo` | 있음 |
| 음성 제어 | `data-voice` | 있음 |
| 세부 설정 | `data-panel` | 있음 |
| 제외: ± · 배율 · 집중 | `data-z` · `data-zoom-options` · `data-focus` | 아직 기본 메뉴에 있음 |

## 6. 성능 병목 후보 (모두 추측 — 실기기 측정 필요)

1. 칸 세기 그림을 2400px 로 따로 다시 그림 + `getImageData` 복사본 상시 보관(A09-2).
2. 뷰어 캔버스 · 앞뒤 쪽 미리 그림이 칸 세기 창 뒤에서 계속 메모리 차지.
3. `draw` 가 매 프레임 원본 전체 `drawImage` + 현재 줄 `runsOf` — 확대가 클 때 큰 문제는 아닐 것으로 보이나 iPad 9 에서 핀치 프레임 확인.
4. `drawSide` 가 단 완료 · 이동마다 패널 `innerHTML` 전체 교체.
5. `cellColors` 는 격자 · 민감도가 바뀔 때만 다시 계산(캐시 확인됨).

## 7. 실기기 검증 항목 (iPad 9세대 가로 · Safari 와 홈 화면 앱 각각)

- [ ] 위쪽 상태 막대 영역 뿌옇게 보임 재현 조건(#163 스레드 결과와 함께)
- [ ] 도구 줄 · 패널 위에서 핀치할 때 페이지 전체가 확대되는지(A05-5)
- [ ] 우측 여백 과다 재현 — 어떤 도안 · 패널 열림 여부 · 회전 후인지 캡처(A05-6)
- [ ] 음성: 마이크 권한 창, 「단 완료」 말했을 때 transcript · confidence 값, 몇 초 뒤 저절로 꺼지는지(A08)
- [ ] 홈 화면 앱에서 집중 모드(Fullscreen) 동작 여부(A06-4)
- [ ] Safari 에서 센 진행이 홈 화면 앱에서 보이는지(R1)
- [ ] 큰 PDF · 사진으로 칸 세기 열고 닫기 반복 시 탭 새로고침(메모리 부족) 여부(A09-2)
- [ ] 화면 꺼짐 방지(Wake Lock)가 칸 세기 동안 유지되는지
- [ ] 빠른 두 번 탭으로 단이 두 칸 넘어가는지(A03-3)

## 8. Phase 02 대상 파일

- `AGENTS.md` — 도안 보기 전용 색 예외(핑크 · 라벤더 · 아이보리 · 세이지) 사용자 확인 후 기록
- 새 디자인 문서 / `SKILL.md`(위치는 Phase 02 에서 결정, 저장소에 아직 SKILL.md 없음)
- `assets/css/tokens.css`(공통 토큰은 건드리지 않고 조안코안 전용 변수 위치만 결정) · `assets/css/knit-count.css` · (#163 병합 시) `assets/css/knit-desk.css`
- 참고만: `assets/js/knit-count.js`(마크업 · `data-*` 이름 목록)
