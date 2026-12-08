# 조안코안 도안 보기 — 아이패드 대시보드 모양 (v3.32)

- 요청: 사용자(2026-12-08) 「조안이는 도안보기를 iPad 9세대로 봐. 인터페이스를 업로드한 이미지처럼」 — 둥근 카드 · 파스텔 색 블록 · 왼쪽 세로 도구 막대 · 오른쪽 패널 · 숫자 칸 · 떠 있는 아래 도구 바.
- 원래 작업: 열람 화면 · 칸 세기 창은 ChatGPT v3.26 ~ v3.31(PR #162 까지) — 그 위에 배치만 바꿈. 확대 · 음성 · 단 완료/취소 · 위치 복원 · 캐시 등 동작 코드는 그대로.
- 기준 커밋: c66a237 · 브랜치 claude/project-thread-0vp49p

## 바꾼 파일
- `assets/js/views/knit-patterns.js`: 열람 화면 마크업(같은 data-* 이름 유지), 아이콘 `ic()`, 오른쪽 패널 값 `paintSide()`(작품 수 · 정리본 유무 · 메모 미리보기 · 지금 쪽), 집중 모드에 `is-focus` 클래스, 테마 색 네이비. 목록에 숫자 칸 `tiles()` · 이어서 뜨기 `side()`(marks 의 단수 · 보던 쪽에서 계산, 저장 없음).
- 새 `assets/css/knit-desk.css`: 목록 `.kp-dash` · 열람 `.kp-desk` · 칸 세기 창 `.kq` 색 덮기. 가로(1080) 3단, 세로(810) 패널이 도안 위 한 줄, 휴대폰은 카운터 + 아래 도구 바.
- `index.html`(css 한 줄 · ?v=), `config.js` v3.32, `AGENTS.md`, `WORK_STATUS.md`, `CHANGELOG.md`.

## 검증 (로컬 ?preview, Chromium, 아이패드 터치 흉내)
- 1080×810 · 810×1080 · iPhone 13: 도안 추가 → 열람 → 단수 ± · 확대 · 너비 맞춤 · 집중 모드(도구 숨김, Esc 로 복귀) · 메모 저장 후 패널 미리보기 갱신 · 칸 세기 격자 찾기 → 「맞아요, 세기」 → 단 완료 시 단수 카운터 +1. 콘솔 오류 없음. `scripts/check.sh` 통과.
- 전후 캡처: /mnt/project-files/knit/ipad-desk/

## 남은 일
- 실제 iPad 9세대 Safari · 홈 화면 앱에서 회전 · 핀치 · 안전 영역 확인(준호 · 조안).
- 열린 PR #155(chatgpt/knit-count-toolbar) · #157 과 knit-patterns.js 가 겹칠 수 있음 — 늦게 병합되는 쪽이 확인.
