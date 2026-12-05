# 인수인계 — 다가오는 일정 가독성 (v3.17)

- 작업: Claude · 브랜치 `claude/project-thread-qejizi` · 기준 커밋 dfce5c3
- 요청(2026-12-05): 「다가오는 일정의 가독성을 높이자. 날짜랑 내용만 보여줘도 될 듯」

## 바꾼 것

| 파일 | 내용 |
| --- | --- |
| `assets/js/views/schedule.js` | `upcoming(today)` 가 `eventCard` 대신 `.sd-up` 줄을 직접 그림 — 왼쪽 큰 날짜(일 숫자 + 「12월 화」, 오늘 · 내일은 글자), 오른쪽 일정 이름(여러 날이면 아래 작게 「~ 12월 23일」), 이름 앞 누구의 일정 색 점. 이미 시작한 여러 날 일정은 오늘 날짜로 보여 줌. 누르면 예전처럼 상세(`data-event`) |
| `assets/css/sched-deck.css` | 「다가오는 일정 — 날짜 + 내용만」 블록(.sd-up) |
| `config.js` · `index.html` | v3.17, `?v=20261205-upcoming` (PR #144 가 v3.16) |
| `AGENTS.md` · `CHANGELOG.md` · `WORK_STATUS.md` | 기록 |

## 검증 (로컬 ?preview)

- iPhone 13 에뮬 · PC 1440 캡처, 줄을 누르면 상세 창이 열림, 콘솔 오류 없음. `scripts/check.sh` 통과.
- 캡처: `/mnt/project-files/schedule/v3.17/`

## 남은 것

- PR #144(v3.16) 와 config.js · index.html · 문서가 겹침 — 늦게 병합되는 쪽이 최신 main 에 맞춰 번호 · 충돌 확인.
