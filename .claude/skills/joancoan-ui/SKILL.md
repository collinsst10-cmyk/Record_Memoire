---
name: joancoan-ui
description: 조안코안 도안 보기 · 칸 세기 화면(iPad 9세대 가로)을 만들거나 고칠 때 읽는 디자인 규칙 — 토큰, 컴포넌트, 레이아웃, 금지 사항, 검증 기준.
---

# 조안코안 UI (도안 보기 · 칸 세기)

JOANCOAN Phase 02 (사용자 요청 2026-12-08). 점검 결과는 `docs/JOANCOAN_AUDIT.md`, 사이트 공통 규칙은 `AGENTS.md` 가 우선.

## 1. 방향
- Pastel Organic UI + Soft Minimalism. 여성스럽고 아기자기하되 유치하지 않게.
- 유기적 곡선 · 캡슐 버튼 · 매트한 면 · 은은한 발광 · 그림자.
- **금지**: Liquid Glass(반투명 유리 · `backdrop-filter`), 과한 장식 · 그래픽 효과, 상시 반복 애니메이션, `transition: all`, 기울임, `--fw-6` 보다 굵은 글자, Paperlogy 외 글꼴.
- 기준 기기: iPad 9세대, 4:3 가로(1024 × 768 CSS px), Safari · 홈 화면 앱. 세로(768 × 1024)도 깨지지 않게.

## 2. 파일
| 파일 | 역할 |
|---|---|
| `assets/css/joancoan-tokens.css` | 토큰(색 · 모양 · 크기 · 움직임 · 글자) — `.jc` 안에만 정의 |
| `assets/css/joancoan-components.css` | 프레임 · 진행률 · 버튼 · 세그먼트 · 설정 · 움직임 |
| `preview/joancoan-ui.html` | 운영과 분리된 미리보기(로그인 · 데이터 없음) |

| `assets/css/joancoan-count.css` | 칸 세기 작업 화면(`dialog.kq.jc`) 배치 · 효과 — Batch 01 |

- `index.html` 에서 knit-desk.css 다음에 tokens → components → count 순으로 부름(Batch 01). 칸 세기 창 `dialog.kq` 에 클래스 `jc` 가 붙어 있음.
- knit-count.css 의 옛 층(`.kq-top` · `.kq-bottom` · `.kq-side` · `.kq-zoom` · `.kq-nav` …)은 마크업에서 빠져 동작하지 않음. 새 이름 `.kq-head` · `.kq-bar` · `.kq-set` · `.kq-work` 에 옛 규칙을 다시 붙이지 말 것.
- 쓰는 곳 루트(예: 칸 세기 `dialog.kq`)에 클래스 `jc` 를 붙이면 토큰이 켜짐. **`:root` · `body` 에 토큰을 두지 말 것**(다른 메뉴로 샘).

## 3. 토큰 (값을 화면 파일에 새로 적지 말 것)
- 색: `--jc-bg` #F8F4EF · `--jc-surface` #FFFDFB · `--jc-frame` #DCC8C2 · `--jc-pink` #F2C9D2 · `--jc-lavender` #DCCFF6 · `--jc-sage` #CFE3D6 · `--jc-butter` #F6E7A8 · `--jc-peach` #F6D8C2 · `--jc-text` #5E5A57 · `--jc-border` #E8E1DA · `--jc-track` #EDE3DF · `--jc-prog-pink` #E7B5CA · `--jc-prog-lav` #D9C4EF.
- 파생(대비용): `--jc-tray` · `--jc-text-soft`(4.8:1) · `--jc-ink`(진한 캡슐, 흰 글자 6.7:1) · `--jc-accent`(진행률 %, 4.9:1) · `--jc-sage-ink` · `--jc-*-glow`.
- **아래 도구는 작게 (사용자 2026-12-08 「버튼 크기가 커서 갑갑하다」)**: 보이는 크기는 핵심 46px · 보조 40px로 줄이고, 손가락 영역만 `.jc-btn::before` 로 44px 확보. 다시 56~64px로 키우지 말 것.
- 크기: `--jc-top` 40px(36~44) · `--jc-bottom` 60px · `--jc-hit` 44px · `--jc-key` 46px · `--jc-tool` 40px · `--jc-ico` 20px · `--jc-prog-h` 12px(10~14) · `--jc-r-frame` 28px(24~32) · `--jc-side` 300px.
- 움직임: `--jc-fast` 180ms · `--jc-slow` 240ms(일반 150~250) · `--jc-done` 600ms(완료 400~800) · `--jc-prog` 520ms · `--jc-ease`(사이트 `--motion-ease`).
- 색 예외는 AGENTS.md 「조안코안 도안 보기 색 예외」 — 이 범위 밖에는 쓰지 않음.

## 4. 레이아웃
- `.jc-frame` = 위 `__top`(진행률만) · 가운데 `__stage`(도안, 남는 공간 전부) · 오른쪽 `__side`(세부 설정) · 아래 `__bottom`(도구). 비율 고정 없음.
- 설정은 `.jc-frame.is-settings` 일 때만 열리고 **도안을 덮지 않고 줄임**(가로: 오른쪽 열, 세로: 도안 아래 40% 행). 떠 있는 패널 · 겹치는 팝업으로 도안을 가리지 말 것.
- Safe Area 는 `.jc-frame` padding 한 곳에서만(`env(safe-area-inset-*)`). 다른 층에서 다시 더하지 말 것(점검 A01-4).
- 도안 확대(핀치 · 보기 단계)와 UI 크기는 분리 — UI 는 확대되지 않음.

## 5. 컴포넌트
- **진행률** `.jc-progress` > `__count`(「32/80단」) · `__track` > `__fill`(`style="--jc-p: 0.4"`) · `__pct`. 장식 아이콘 · 작품명 넣지 않음. 값은 계산만(저장 안 함). 단을 완료하면 `.is-bump` 를 한 번 붙였다 뗌, 끝나면 `.is-done`. `role="progressbar"` + `aria-valuenow` 갱신.
- **아래 도구** `.jc-bar` > `__left` · `__center` · `__right`. 3×3 배치: 왼쪽 세그먼트(전체 · 작업 · 정밀) | 가운데 완료 취소 · 현재 단·코 · 단 완료 | 오른쪽 작업 위치 복귀 · 음성 · 세부 설정.
- **버튼** `.jc-btn` 공통(최소 44 × 44). 종류: `--complete`(아이보리 캡슐 + `__mark` 세이지 발광 체크 + `__text` 「단 완료」), `--undo`(원형 핑크 발광, 아이콘만, `aria-label` 필수), `--icon`(40px 아이보리 둥근 아이콘, 묶을 때 `.jc-tools` — 아이콘마다 옅은 동그라미 `--jc-chip` · 선 색 `--jc-icon`, 선택은 라벤더 동그라미). 선택 = `aria-pressed="true"`(라벤더). 비활성 = `disabled`(저채도 · 45%). 누른 뒤 효과는 `.is-pop` 한 번.
- **현재 단·코** `.jc-pos` > `b`(「33단」, 크게) · `small`(「14 / 22코」, 오른쪽에 작게 · 한 줄) — `role="status"`. 두 줄로 쌓지 말 것(사용자 2026-12-08).
- **아이콘 모양(사용자 시안)**: 작업 위치 복귀 = 동그라미 두 겹 + 십자 눈금, 음성 = 마이크, 세부 설정 = 슬라이더 두 줄(톱니바퀴 아님).
- **아이콘** 항상 `.jc-ico` 안에(`svg` 또는 사용자 제공 `img`). 크기는 `--jc-ico` 하나로.
- **세그먼트** `.jc-seg` > `.jc-btn[aria-pressed]` — 아이보리 캡슐 안 라벤더 선택.
- **설정** `.jc-panel` > `details.jc-acc`(summary + `.jc-acc__body`) · `.jc-choice`(캡슐 선택) · `button.jc-switch[role=switch][aria-checked]`(`<span>이름</span><i></i>`) · `input.jc-range`(채운 비율 `style="--v: 40%"` 을 JS 로 갱신).

## 6. 칸 세기 작업 화면 규칙 (Batch 01 · knit-count.js)
- **위**(v3.36 사용자 「상단 공간 충분히 활용 · 격자 다시 설정 버튼이 없어졌어」): 높이 56px — 닫기 · 도안 이름(작게) · 진행률(알약 상자 안) · 「격자 다시 맞추기」(`.kq-regrid`, 누르면 격자 맞추기 · 다시 누르면 세기로, 760px 이하는 아이콘만). 테두리는 도안 카드 한 겹만(바깥 틀 · 창 테두리를 다시 넣지 말 것 — 겹쳐 보임). 진행률 = 완료 단(`cur − 1`, 마지막 단 완료면 전체) / 전체 단, 계산만. 보고 있는 줄을 옮겨도 바뀌지 않음.
- **아래**: 왼쪽 보기(전체 · 작업 · 정밀 `data-vmode`) | 가운데 완료 취소 · 현재 단·코(`data-pos`, 누르면 단 번호로 보기 — 열람만) · 단 완료 | 오른쪽 작업 위치 복귀 · 음성 · 세부 설정. ± · 배율 % · 집중 버튼은 기본 메뉴에 다시 넣지 말 것(배율은 설정 › 화면, 전체 화면은 지원 기기만 설정에).
- **작업 처리 함수 하나**: 손가락 · 음성 · 키보드 모두 `act(이름)` → `follow` · `move` · `stepStitch` · `viewMode`. 단 완료 650ms · 취소 220ms 안의 같은 동작은 무시(중복 방지).
- **도안 위 표시**: 현재 단 연한 라벤더 · 현재 코 핑크 테두리 + 위치선(손잡이) · 작업한 코 연한 세이지 · 완료 단 희미하게 · 보고 있는 줄은 점선. 기호가 보이게 옅게.
- **좌표**: 칸 경계는 반드시 `edge(g, i, axis)` · `cellAt(g, v, axis)`(v3.34 선마다 실제 자리). `(x1 − x0) / cols` 로 새 좌표를 만들지 말 것.
- **코 수**: 칸 수 ≠ 코 수일 수 있음 — 「코 없는 칸 색」(`noStitch`, rgb 로 기억)을 빼고, 단마다 직접 고친 수(`records().totals[단]`)가 있으면 그것. 읽는 방향 오른쪽부터 · 왼쪽부터 · 왕복(`rowDir`, 1단 오른쪽부터).
- **효과**: 단 완료 = 버튼 수축 · 세이지 발광 · 반짝임 5개(버튼 안) + 진행률 빛 한 번. 25/50/75/100% 는 처음 넘을 때만(`records().ms`). 효과음 기본 꺼짐. 도안 위에 그리지 않음 · 전체 화면 팝업 없음.
  - **예외 — 파트 100% 축하(사용자 요청 2026-12-13, v4.2.2 「게임 강화 성공처럼 빠밤!」)**: 파트(칸 세기 한 쪽 · 제작 작업)를 처음 끝까지 뜬 순간 한 번만 `party()` — 빛 번짐 · 「PART CLEAR 파트 완성!」 카드 · 파스텔 색종이 · 「빠밤」 축하음(설정 › 효과 「파트 100% 축하 화면」 · 「파트 완성 축하음」, 기본 켜짐). 누르면 닫힘 · 6초 뒤 저절로, 동작 줄이기면 카드만. 기록은 `records().won`(처음 다 뜬 날) — 취소 후 다시 완료해도 반복 안 함, 「처음부터」면 다시. 진행률은 줄이고 그 옆에 파트 그림 줄(`JJ.knitCount.partStrip` · `.jc-parts` — 쪽마다 작은 그림, 아직 = 흐린 흑백 · 완성 = 색 + 버터 빛 + 체크 · 지금 쪽 = 라벤더 테두리, 완성 순간 `is-lit` 로 불이 켜짐, 도안 전체 진행률 = 쪽마다 진행 비율 `partDone` 의 평균, 계산만 — 칸 세기 위 줄은 진행률 상자 `.kq-progs` 안에 「이 쪽」 막대 + 「도안 전체」 버터 막대 두 줄(이름은 숨기고 상자가 남는 자리를 모두 씀), 도안 보기 머리 줄은 파트 줄 맨 앞 고리 `.jc-parts__all`(`ring: true`). 격자 버튼 글자는 「재설정」(40px, 누르는 곳 44px)), 도안 보기 머리 줄에도 같은 줄(누르면 그 쪽). 파트 줄이 없을 때(사진으로 칸 세기)만 「파트 완성」 배지(`.kq-won`). 다른 효과를 전체 화면으로 늘리지 말 것.
- **설정 칸**: 작업 방향 · 칸 세기 · 도안 표시 · 화면 · 음성 · 효과 · 기록 일곱 묶음, 기본 접힘. 닫혀 있으면 다시 그리지 않음(`sideDirty`).
- **작업 위치 복귀(과녁)**(v3.38): 현재 코(없으면 작업 단)를 도안 칸 가로 · 세로 정가운데로 — 격자 끝 단이라도 맞춤(빈 곳이 보여도 됨). 단 완료 때 자동으로 따라가는 것은 예전처럼 격자 끝을 넘지 않음.
- **화면 크기 변화**(설정 열고 닫기 · 회전): 보던 곳 가운데를 유지(ResizeObserver). 격자가 화면보다 좁으면 가운데, 넓으면 끝이 안쪽으로 들어오지 않게(`clampX` · `centerOn`).
- 저장(이 기기 localStorage, 키 그대로): 새 칸 `vmode` · `noStitch` · `prefs.fx/doneSound/fineSize` · `records().totals/ms`, 방향 `dir: "zig"` — 옛 기록은 그대로 읽힘.

## 6-1. 음성 제어 (Batch 02 · knit-voice.js)
- **세 층**: 엔진(`JJ.knitVoice.engine` — Web Speech, ko-KR, continuous · interim, 최종 결과만 넘김) → 명령어(`registry` · `match`) → 처리(knit-count.js `act(이름)` — 손가락과 같은 함수). 음성 때문에 DOM 단추를 `click()` 하지 말 것.
- **명령어**: 기능 ID(`complete` · `undo` · `locate` · `zoom_in` · `zoom_out` · `overview` · `work_view` · `precision` · `stop`)와 문장을 나눔(`COMMANDS`). 예전 다음 단 · 이전 단 · 다음 코 · 이전 코는 `off: true`(설정에서 켬). 문장은 NFKC · 공백 · 문장부호를 뗀 뒤 비교, 앞뒤에는 `LEAD` · `TAIL` 의 짧은 말만 허용(대화 문장은 무시, 16자 넘으면 무시). 두 글자 명령은 앞말 없이.
- **신뢰도**: 브라우저가 0 보다 큰 값을 줄 때만 씀 — 완료 · 취소 0.6, 나머지 0.35. 0 · 없음(Safari 가능)은 「모름」 → 완료 · 취소는 문장이 정확히 같을 때만. 제한을 통째로 없애지 말 것.
- **안전**: 완료 · 취소는 첫 후보에서만, 다른 명령 둘로 들리면 실행 안 함, 같은 문장 1.5초 안 한 번(다시 연결 · 중복 결과), 끝난 인식 세션의 늦은 결과 버림, `act(이름, true)` 로 먼저 확인(마지막 단 뒤 완료 · 1단 취소 막음). `follow` 의 650/220ms 중복 방지는 그대로.
- **생명주기**: 사용자가 누를 때만 켬(다시 열어도 · 앱으로 돌아와도 저절로 켜지 않음). 끊기면 250ms 뒤 다시 연결(네트워크 오류는 늦춰서), 1분에 12번 넘게 끊기면 멈춤. 권한 거부 · 마이크 없음 · 서비스 거부는 바로 멈춤(다시 시도 없음). 화면 닫기 · 숨김 · pagehide 에서 끔.
- **마이크 단추 하나**(`data-vstate`): off · unsupported 회색 빗금 마이크 / starting 라벤더 / listening 라벤더 + 파동(이때만) / detecting 핑크 소리 막대 / success 세이지 체크(0.9초) / error 피치 느낌표. 짧게 = 켜기 · 끄기, 길게(0.55초) = 설정 › 음성. 지원하지 않으면 켜진 척하지 않고 설정을 엶. 도안 위 팝업 · 글 없음(상태는 aria-label · title · 설정).
- **설정 › 음성**: 켜기 스위치 · 인식 테스트(작업 안 바뀜, `act(…, true)` 만) · 상태 칸(지원 · https · 홈 화면 앱 · 마이크 권한 · 소리/말소리 감지 · 신뢰도 값 · 다시 연결 수 · 마지막 오류 · 들은 말 · 맞춘 기능 · 실행 가능 · 원인) · 기능별 켜기 · 문장 추가/지우기(`check` 로 겹침 막음) · 기본으로(두 번 눌러) · 효과음(기본 꺼짐).
- **저장**: 이 기기 `localStorage["jj.knit.voice"]` = `{ v:1, profile, engine, cue, enabled, extra, hidden, kws, speaker }` — 도안 · 작업 기록과 따로, 서버 · 드라이브 없음.
- **Batch 03 자리**: 엔진은 `ENGINES` 에 `{ id, supported, create(handlers) → { start, stop, running, state, diag } }` 로 더함(기기 안 키워드 인식 LocalKWS 등), 화자 확인은 `onFinal` 전에 거르는 층으로 — 설정의 `kws` · `speaker` · `profile` 칸을 씀. 지금은 모델 · 음성 학습 없음. Web Speech 는 개인화 학습이 아님.
- 시험: `node scripts/test-knit-voice.js`(명령어 · 겹침 · 생명주기, 가짜 인식기).

## 6-2. 내 목소리 명령 (Batch 03 · knit-voice-local.js · knit-voice-enroll.js)
- **방식**: 명령마다 3번 녹음 → MFCC 특징만 저장 → 들은 소리와 DTW 비교(기기 안, 모델 · 서버 없음). 받아쓰기가 아님 — 등록한 말만 알아들음. 본인 확인이 아님. 검증 · 구조 · 한계는 `docs/JOANCOAN_VOICE_AI.md`.
- **흐름**: 동의 → 기능 선택(추천 단 완료 · 완료 취소 · 작업 위치 · 음성 종료) → 명령어(글자로 겹침 검사) → 목소리 등록(품질 확인: 길이 · 크기 · 소음 · 셋 중 튀는 한 번, 명령끼리 소리가 비슷하면 문장 바꾸기) → 새 발화로 시험(명령마다 2번, 작업 안 바뀜) → 통과한 명령만 사용. 안 된 명령만 다시 등록.
- **화면**: 세부 설정 칸 안에서만(도안 위 팝업 없음) — 기능 카드 · 큰 마이크 · 소리 막대 · 점 진행 · 시험 결과(세이지 체크 / 피치 느낌표). 등록 중에는 설정 칸을 다시 그리지 않음(`enrolling`).
- **인식 방식**: 설정 › 음성의 「브라우저 받아쓰기 / 내 목소리」 — 내 목소리는 등록 · 시험을 마친 기기에서만 고를 수 있음. 마이크 단추 · 상태 · `act` 는 Batch 02 그대로.
- **저장**: IndexedDB `jj-knit-voice`(이 기기만). 원본 소리를 저장 · 전송하지 말 것. 기준값은 사람 · 기기마다 등록 소리에서 계산(고정값 금지).
- 시험: `node scripts/test-knit-voice-local.js assets/js/knit-voice-local.js`(espeak-ng 합성 음성).

## 7. 지금 코드와의 대응 (Phase 02 기록)
- 칸 세기 `knit-count.js` 의 `data-*` 이름(`data-cur` · `data-curgo` · `data-voice` · `data-panel` · `data-overview` · `data-fitv`)은 그대로 두고 클래스만 이 컴포넌트로 바꿈 — 동작 · 완료/취소 로직(`follow`)을 바꾸지 않음.
- 진행률 재료: `st.cur` · `st.grid.rows` · `records().finished`.
- 칸 세기 창 · 열람 화면의 기존 덮어쓰기(`knit-count.css` · `knit-desk.css`)는 Phase 03 에서 정리할 때 이 파일로 옮김. 그때까지 두 체계가 같은 요소에 겹치지 않게.

## 8. 변경 시 검증
1. `preview/joancoan-ui.html` 을 1024 × 768 · 768 × 1024 에서 열기(`?settings` 는 설정 열린 상태): 아래 받침 넘침 없음, 설정이 도안을 덮지 않음, 콘솔 오류 없음.
2. 손가락 영역(버튼 + `::before`) 44 × 44 이상. 보이는 크기는 핵심 46 · 보조 40.
3. 글자 대비 4.5:1 이상(큰 글자 · 아이콘 3:1).
4. `prefers-reduced-motion` 에서 움직임 없음.
5. 다른 메뉴 영향 없음: 새 규칙은 모두 `.jc` 아래인지(`grep -n "^[^ .@/}]" joancoan-*.css` 로 범위 밖 선택자 확인).
6. `scripts/check.sh` 통과. 실제 iPad Safari · 홈 화면 앱 확인은 준호 · 조안 담당.
