# Claude → 다음 작업자 · 여행 일정 통계 (2026-11-29)

- 브랜치: `claude/schedule-stats` · 기준 69fd3d2
- 원래 작업: 일정 카드(ChatGPT chatgpt/travel-timeline, Claude PR #31)는 고치지 않고 그 아래에 통계 구역만 추가

## 바뀐 것
- `assets/js/views/sched-stats.js` (새 파일) — `JJ.schedStats.render({trip,title,rows})` · `mount(root)`. 저장하지 않고 일정에서 계산. 값이 바뀐 때만 도넛 · 숫자가 이전 값에서 이어짐 (svg 안은 모션 엔진이 비교하지 않아 직접 처리).
- `assets/js/trip-icons.js` (새 파일) — 유형 색 · 컬러 플랫 SVG 아이콘 `JJ.tripIcon(유형, 크기)` `JJ.tripColor(유형)`. 새 유형은 `TYPES` 한 줄. 체험(`activity`) 그림은 미리 준비(아직 일정 유형에는 없음), 카페 색은 사양에 없어 갈색으로 정함.
- `assets/css/sched-stats.css` (새 파일), `assets/js/views/honeymoon.js` (`eventMinutes` · `statsHtml`, 일별 화면 · PC 에서만 표시), `index.html`

## 계산 규칙
- 한 건의 시간: 소요시간(stayMin) → 문구(duration) → 종료 − 시작. 셋 다 없으면 제외.
- 이동경로 데이터는 더하지 않음. 유형 「이동」 일정은 일정으로 셈.
- 비율은 정수 · 합 100 (큰 나머지부터 올림). 0 이 되면 「1% 미만」.

## 검증 (로컬 ?preview, PC 920 · 1280 · 1440 · 1920)
- 합계 · 비율, 유형 변경 · 삭제 · 추가 반영, 날짜 이동 시 도넛 그대로, 0건 · 1종 · 9종, 도넛 ↔ 행 강조, 이동경로 화면에는 없음, 콘솔 오류 없음.
- 미리보기 창의 프레임이 낮아 전환이 매끄러운지는 눈으로 확인하지 못함.

## 남은 일
- 로그인 후 실제 데이터 확인 (준호). 모바일은 범위 밖.
