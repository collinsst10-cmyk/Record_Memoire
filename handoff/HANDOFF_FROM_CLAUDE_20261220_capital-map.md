# CAPITAL 경기 화면 = 빈티지 세계지도 판 (v6.3)

- 원래 작업: Claude · 브랜치 `claude/project-thread-vh0263` (PR 207 `claude/capital-impact` v6.2.1 위)
- 사용자 요청 2026-12-20: 시안 A안(월넛 틀 · 황동 · 양피지 지도 · 네이비 가죽 현황판)으로 전면 개편 + 「상대 카드는 현황판에 글씨가 아닌 이미지처럼」.

## 바꾼 파일
- `assets/js/views/capital.js` — playHtml(층 구조 · 머리 줄 없앰 · 톱니 메뉴) · statHtml(상대 손패 = 뒷면 그림) · histHtml(기록함 · 번호 · 전체 기록) · endBtn(「턴 종료/상대 차례」 명판) · fitFields(간격 → 겹침 → 크기 → 두 줄, 손패 너비) · FLIP 재배치 · 드롭 보정. 판정 · 통신 그대로.
- 새 `assets/css/capital-map.css`(`.cap-play.is-map` 안에서만 덮어씀) · 새 `assets/img/capital/board/`(README 에 교체 규격).
- `index.html` · `config.js`(v6.3).

## 검증
- `?preview#play--demo` 1920×1080 · 1536×864 · 1440×900 · 1366×768 · 1180×820 · 1080×810 · 1024×768 · 844×390: 스크롤 없음, 기록함 위아래 여백 같음, 가운데 선 = 턴 종료 가운데, 손패 ↔ 현황판 안 겹침, 끌어 놓기 · 램프 감소 · 상대 시점 확인. `scripts/check.sh` · `test-capital.js` 통과.
- 로그인 후 실제 두 기기 대전은 준호 확인.

## 남은 일
- 그림 고급화(ChatGPT 전달): board/README.md 표의 규격.
- 돈 카드 6종 디자인은 다른 스레드 — 손대지 않음.
