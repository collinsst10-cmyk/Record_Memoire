# 인수인계 — 일정 날짜 고르기 · 등록 버튼 · 등록 화면 정돈 (v3.15)

- 작업: Claude · 브랜치 `claude/project-thread-qejizi` · 기준 커밋 71d6a48
- 요청(2026-12-05): 「날짜 누르면 움직임이 버벅거리는 느낌, 일정등록 버튼이 너무 안 보인다, 일정등록 레이아웃 정돈, 오늘 내일 모레 부분 빼자」

## 바꾼 것

| 파일 | 내용 |
| --- | --- |
| `assets/js/views/schedule.js` | mount 에 `pickDay(d)` — 월간에서 같은 달 날짜를 누르면 라우터 대신 고른 칸 표시 · `.sd-peek` · `[data-day-detail]` · `.sd-add` 날짜 · 보기 탭 주소만 바꾸고 `history.replaceState`. 다른 달 칸 · 주간 · 목록은 그대로 라우터. 양식의 오늘/내일/모레(`data-quick`) 삭제, 종일/시간 토글을 날짜 줄 오른쪽으로(「시간 지정」 → 「시간」). 등록 버튼에 `.sd-add__plus` · 「일정 등록」(휴대폰 「등록」) |
| `assets/css/sched-deck.css` | 등록 버튼 = 네이비 알약 + 버터 동그라미 + · 그림자. 양식 `.ef-body` 한 칸 `minmax(0,1fr)` · `.ef-dialog/.ef` `overflow-x: clip` · 칸 `min-width: 0`(아이폰에서 오른쪽 잘림), `.ef-quick` · `.ef-row--time` 규칙 삭제 |
| `config.js` · `index.html` | v3.15, `?v=20261205-pick` |
| `AGENTS.md` · `CHANGELOG.md` · `WORK_STATUS.md` | 기록 |

## 검증 (로컬 ?preview, Chromium iPhone 13 에뮬 · CPU 4배 느리게)

- 날짜 6번 누르기: 바뀌기 전 끊김 합계 100~233ms · 가장 긴 프레임 117~233ms → 바뀐 뒤 0~17ms · 17~33ms.
- 주소 · 고른 칸 · 미리보기 · ② 고른 날 · + 버튼 날짜가 같이 바뀌는 것 확인.
- 양식 넘침은 Chromium 에서는 재현되지 않음(아이폰 Safari 에서만) — 칸이 내용 폭만큼 늘지 않게 막았고 실제 아이폰 확인은 사용자 몫.
- 캡처: `/mnt/project-files/schedule/v3.15/`

## 남은 것

- 실제 아이폰에서 양식 오른쪽 잘림이 없어졌는지 · 날짜 누름 느낌 확인(사용자).
