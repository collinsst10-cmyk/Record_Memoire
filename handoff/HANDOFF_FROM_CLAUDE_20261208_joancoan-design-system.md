# 조안코안 도안 보기 · 칸 세기 Phase 02 — 디자인 시스템

- 작업 AI: Claude
- 작업 일시: 2026-12-08
- 기준 커밋: 8eddbb6 (main, v3.32)
- 작업 브랜치: claude/project-thread-ougb6v (Phase 01 PR #164 에 이어서)
- 수정 파일: 새 `assets/css/joancoan-tokens.css` · `assets/css/joancoan-components.css` · `.claude/skills/joancoan-ui/SKILL.md` · `preview/joancoan-ui.html`, `AGENTS.md`(색 예외 한 줄), `WORK_STATUS.md`, `CHANGELOG.md`
- 주요 변경사항 및 목적: 사용자 토큰표 · 첨부 시안(아래 도구 받침 · 물결 진행률)대로 토큰과 컴포넌트(프레임 · 진행률 · 버튼 · 세그먼트 · 설정 · 움직임)를 `.jc` 범위로 만듦. 실제 화면에는 아직 연결하지 않음(index.html 변경 없음) → 버전 그대로.
- 테스트 결과: Chromium 1024 × 768 · 768 × 1024, 설정 열고 닫기 — 받침 넘침 없음 · 설정이 도안을 덮지 않음 · 44px 미만 터치 없음 · 콘솔 오류 없음(글꼴 CDN 은 이 환경에서 막힘) · reduced-motion 에서 전환 0s. 글자 대비 4.5:1 이상으로 파생 색 조정. `scripts/check.sh` 통과.
- 미완료 작업: Phase 03 에서 `index.html` 연결 · 칸 세기 창에 `jc` 클래스 · 기존 `knit-count.css`/`knit-desk.css` 덮어쓰기 정리. 실제 iPad 확인.
- 주의사항: 미리보기는 main 에 병합되면 공개 주소 `/preview/joancoan-ui.html` 로도 열림(데이터 없음 · noindex).
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: main 반영 완료
- 추가(사용자 「하단메뉴 버튼 크기가 커서 갑갑하다」): 아래 도구 높이 68 → 60px, 핵심 버튼 56 → 46px, 보조 아이콘 48 → 40px, 아이콘 24 → 20px, 묶음 사이 간격 10 → 16px. 손가락 영역은 `.jc-btn::before` 로 44px 유지. 캡처 /mnt/project-files/knit/design-system/하단도구-크기-전후.png
- 추가(사용자 시안): 오른쪽 도구를 아이콘마다 옅은 동그라미 + 모브 브라운 선으로, 세부 설정 아이콘을 톱니바퀴 → 슬라이더 두 줄로, 작업 위치 복귀를 두 겹 동그라미 + 눈금으로.
- 추가(사용자 「33단은 잘 보이게, 14/22코는 오른쪽에」): 현재 단 · 코 캡슐을 한 줄로 — 큰 「33단」 + 가는 세로선 + 오른쪽 작은 「14 / 22코」.
