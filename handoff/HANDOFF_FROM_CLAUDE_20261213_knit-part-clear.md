# HANDOFF · Claude · 2026-12-13 · 칸 세기 파트 100% 축하 (v4.2.2)

- 요청: 「한 파트 다 완성해서 100% 되면 성취감 · 이펙트 · 축하 문구(강화 성공 빠밤!) · 성공한 부분 상단에 표시」.
- 파트 = 칸 세기로 뜨는 도안 한 쪽(설정 › 기록 「제작 작업」을 나눴으면 그 작업). 진행률 100% = 마지막 단 완료.
- `knit-count.js`: `party()`(빛 번짐 · 카드 · 색종이 · `fanfare()`), `records().won` = 처음 다 뜬 날(취소 후 다시 완료해도 반복 없음, 「처음부터」면 지움), 위 줄 `.kq-won` 배지, 설정 › 효과 토글 둘(`party` · `partySound`, 기본 켜짐), `JJ.knitCount.cleared(key)` · `onWon` · `onClose`.
- `views/knit-patterns.js`: 머리 줄 `.kp-won`(완성한 파트 칩, 누르면 그 쪽) — `paintWon()`.
- CSS: `joancoan-count.css` 맨 아래, `knit-desk.css` 맨 아래. 서버 · 드라이브 변경 없음(이 기기 localStorage).
- 검증: 로컬 ?preview 에서 4단 격자로 단 완료 4번 → 축하 화면 · 배지 · 누르면 닫힘 · 취소 후 재완료 시 다시 안 뜸 확인. 미검증: 실제 아이패드(소리 · 성능), 도안 보기 머리 줄 칩(미리보기에 도안 없음).
- 병합 순서: 열린 #183(v4.2.1) 먼저.
