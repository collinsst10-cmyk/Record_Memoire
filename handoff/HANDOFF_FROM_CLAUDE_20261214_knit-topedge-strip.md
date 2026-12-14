# 아이패드 홈 화면 앱 맨 위 흐림 — 맨 위 고정 막대 (v4.2.4)

- 작업 AI: Claude
- 작업 일시: 2026-12-14 (사용자가 밤새 맡김)
- 기준 커밋: origin/main 9ba6a02 (v4.2.3)
- 이어받은 작업: Claude PR #171 · #178 · #179 (모두 실기기에서 「그대로」)

## 왜 또 고치나
v4.0.4(#179)는 도안 열람 머리 줄 · 칸 세기 위 줄을 sticky 불투명 막대로, 사이트 머리 줄에 불투명 배경색을 줬지만 조안 아이패드에서 그대로였음(2026-12-08 「그대로래」).

## 근거로 삼은 실기기 사례
- robertsreberski/mono-agent PR 1415 — **실제 iPadOS 27.2 아이패드**(가로 · 세로 · Stage Manager)에서 흐림 없음 확인. 방법: `apple-mobile-web-app-status-bar-style: default`(우리와 같음) + 화면 맨 위 **fixed · 전체 너비 · 불투명 · 6px 이상** 막대(WebKit 의 y=4 검사 지점을 덮음).
- michael-reichenauer/Dependinator PR 187 — 아이패드: 5px fixed 막대, `pointer-events: none` 막대는 실패해서 되돌림.
- 우리 #179 와의 차이: 막대가 다른 fixed 상자 안의 sticky 였음(도안 열람 · 칸 세기), 사이트 머리 줄은 76px fixed 머리 줄 자체. 실기기 사례는 **body 바로 아래 독립 fixed 막대**.

## 바꾼 것
- `index.html`: body 맨 앞 `<div class="jj-topedge">` (HTML 에 바로 — 첫 화면부터 있음).
- `layout.css` 맨 아래 「맨 위 가장자리 막대」: fixed · top 0 · 전체 너비 · 8px · 가장 위(z-index) · 불투명 `--jj-edge`(기본 Cloud Puff, 도안 열람 #F6F1E4, 대화상자 안 #F8F4EF). 로그인 화면에서는 숨김. 누를 수 있는 요소로 둠(pointer-events 그대로).
- `knit-count.js`: 칸 세기 창(맨 위 대화상자라 body 막대보다 위에 그려짐) 안에도 같은 막대.
- #179 의 sticky · 배경색은 그대로 둠(해 없음).
- 모양: 막대 색 = 그 화면 맨 위 색이라 보이는 변화 없음(아이패드 9세대 가로 1080×810 캡처로 확인). 맨 위 8px 는 원래 빈 여백이라 누르는 단추를 가리지 않음.

## 확인
- `scripts/check.sh` 통과.
- WebKit 규칙 흉내 판정(로컬): 도안 열람 · 칸 세기 · 도안 목록 · 홈 · 일정 모두 맨 위 4px 지점 = `.jj-topedge`(fixed, 1080×8, 불투명).
- **실기기 미확인** — Chromium 은 iOS 흐림을 재현하지 못함. 조안 아이패드에서 홈 화면 앱을 완전히 닫았다 다시 열어 확인.

## 그래도 흐리면 (다음 단계)
1. 홈 화면 아이콘을 지우고 다시 추가(상태 막대 설정은 설치할 때 읽음 — 로그인 다시 필요할 수 있음).
2. 아이패드 홈 화면 앱에서만 머리 줄 내용을 흐림 구간 아래로 내리는 여백(약 40px, mono-agent 가 예전에 쓴 방식 — 공간 손해).
