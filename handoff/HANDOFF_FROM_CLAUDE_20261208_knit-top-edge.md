# 아이패드 홈 화면 앱 맨 위 흐림 — WebKit 규칙대로 끄기 (v4.0.4)

- 작업 AI: Claude
- 작업 일시: 2026-12-08
- 기준 커밋: origin/main 59e5233 (v4.0.3)
- 이어받은 작업: Claude PR #171 · #178 (둘 다 효과 없었음)

## 원인
v4.0.3 실기기 사진: 바탕은 밝아졌지만 머리 줄의 글자(도안 이름 · 뒤로 · …) 자체가 번져 보임 = 색 띠가 아니라 **iOS/iPadOS 26 의 위쪽 가장자리 흐림(WebKit 의 scroll pocket)**. 상태 막대보다 더 아래(약 105pt)까지 내려옴.

WebKit 은 화면 맨 위 가운데(4px 아래)를 한 번 눌러 보고, 그 요소에서 위로 올라가며 처음 만나는 fixed · sticky 상자가
- 화면 너비의 90% 이상 · 높이가 화면보다 작음 · 숨김/투명이 아님이면 그 상자의 배경색으로 상태 막대 뒤를 채우고(color extension) 흐림을 숨김(iPad 는 단색 hard pocket).
- 화면 전체 크기(가로 · 세로 모두 90~105%) 상자는 「viewport-sized 후보」라 **이전 화면의 색을 이어 씀**(preferExistingColor).

이 사이트는
- 도안 열람: 맨 위에서 만나는 fixed 상자가 화면 전체 크기의 `.kp-desk`(#171) → viewport-sized 후보.
- 칸 세기 창: 위쪽 여백 6px 에 닿아 `dialog` 자체(::backdrop 있는 화면 전체 대화상자) → 마찬가지.
- 다른 메뉴: `.site-header` 는 fixed 지만 배경색이 없음(색은 ::before) → 픽셀 표본으로 추정하는 느린 길.

## 바꾼 것
- `knit-desk.css`: `.kp-desk .kp-toolbar { position: sticky; top: 0; z-index: 3 }` — 머리 줄(1080 × 64, 불투명 #F6F1E4)이 후보가 됨.
- `joancoan-count.css`: `.kq-head` sticky + 불투명 배경 `--jc-bg`, 창의 위쪽 여백(안전 영역)을 위 줄 안쪽 여백으로 옮겨 위 줄이 0px 부터 시작(`--jc-edge`, `--jc-top` = 56px + 여백). 모양 · 크기는 같음.
- `layout.css`: `.site-header` 에 `background-color: var(--cloud-puff)`(::before 와 같은 색 — 보이는 모양 그대로).
- 검증 스크립트(로컬, 저장소 밖): WebKit 규칙을 흉내 낸 판정 — 바꾸기 전 열람 · 칸 세기 = viewport-sized, 다른 메뉴 = 배경색 없음 → 바꾼 뒤 모두 「불투명 막대 후보」. 아이패드 9세대 가로(1080 × 810) 화면 모양 변화 없음.

## 근거
- WebKit `LocalFrameView::fixedContainerEdges`(후보 규칙 · 90%/105% · viewport-sized 는 이전 색 유지), `WKWebView _updateFixedColorExtensionViews`, `WKWebViewIOS _shouldHideTopScrollPocket` · `_updatePrefersSolidColorHardPocket`(iPad).
- 정리 자료: github.com/rexdotsh/ios-pwa-top-blur, WebKit 버그 317153 · 329103.

## 남은 것 · 대안
- 실기기 확인은 사용자(조안 아이패드). 홈 화면 앱을 완전히 닫았다 다시 열기.
- 그래도 흐리면: 홈 화면 셸이 위쪽 가림 영역을 0 으로 보고하는 경우(그러면 채움 자체가 없음) → 머리 줄 내용을 흐림 구간(약 105pt) 아래로 내리는 여백 방식. `black-translucent` 는 흐림을 오히려 남기므로 쓰지 말 것(WebKit 버그 317153).
