# HANDOFF — Claude · 2026-12-05 · 일정 달력 일요일 시작 (v3.8)

- 브랜치: `claude/project-thread-qejizi` · 기준 커밋 4b4bc33 (메뉴 정리 v3.7 병합 뒤)
- 요청: 「달력은 일월화수목금토 형태로 하자」

## 바뀐 것
- `assets/js/views/schedule.js`: `DAYS`(일~토) · `sunStart(d)`(그 주 일요일) · `calWeek(d)`(일~토 한 주, 이름은 목요일이 속한 달의 N주). 월간 격자 · 요일 머리 · 주간 보기 · 이전/다음 주 범위가 모두 일요일 시작.
- `sched-deck.css` · `schedule.css`: 주말 숫자 색 위치(일 = 첫 칸 로즈, 토 = 마지막 칸 블루).
- `config.js` v3.8 · `index.html` ?v= · `AGENTS.md` · `CHANGELOG.md` · `WORK_STATUS.md`

## 바꾸지 않은 것
- `JJ.events.weekInfo` / `weekStart`(월요일 시작) — HOME 「이번 주 일정」 알림이 씀. 그 알림도 일요일 시작으로 바꾸려면 따로 요청 필요.

## 검증 (로컬 ?preview)
- 2026년 12월 월간: 첫 줄 11/29(일) ~ 12/5(토), 주말 색 위치 맞음
- 주간 12/8 기준: 「12월 2주 · 12월 6일 – 12월 12일」, 일요일 일정(브런치) 맨 위
- 전후 캡처: /mnt/project-files/schedule/sunday/
