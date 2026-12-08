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

- 두 CSS 는 아직 `index.html` 에서 부르지 않음 — 실제 화면 연결은 Phase 03(레이아웃)에서. 연결할 때 `index.html` 에 tokens → components 순으로, `?v=` 붙여 추가.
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

## 6. 지금 코드와의 대응 (Phase 03~07 에서 연결)
- 칸 세기 `knit-count.js` 의 `data-*` 이름(`data-cur` · `data-curgo` · `data-voice` · `data-panel` · `data-overview` · `data-fitv`)은 그대로 두고 클래스만 이 컴포넌트로 바꿈 — 동작 · 완료/취소 로직(`follow`)을 바꾸지 않음.
- 진행률 재료: `st.cur` · `st.grid.rows` · `records().finished`.
- 칸 세기 창 · 열람 화면의 기존 덮어쓰기(`knit-count.css` · `knit-desk.css`)는 Phase 03 에서 정리할 때 이 파일로 옮김. 그때까지 두 체계가 같은 요소에 겹치지 않게.

## 7. 변경 시 검증
1. `preview/joancoan-ui.html` 을 1024 × 768 · 768 × 1024 에서 열기(`?settings` 는 설정 열린 상태): 아래 받침 넘침 없음, 설정이 도안을 덮지 않음, 콘솔 오류 없음.
2. 손가락 영역(버튼 + `::before`) 44 × 44 이상. 보이는 크기는 핵심 46 · 보조 40.
3. 글자 대비 4.5:1 이상(큰 글자 · 아이콘 3:1).
4. `prefers-reduced-motion` 에서 움직임 없음.
5. 다른 메뉴 영향 없음: 새 규칙은 모두 `.jc` 아래인지(`grep -n "^[^ .@/}]" joancoan-*.css` 로 범위 밖 선택자 확인).
6. `scripts/check.sh` 통과. 실제 iPad Safari · 홈 화면 앱 확인은 준호 · 조안 담당.
