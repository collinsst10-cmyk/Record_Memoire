# 도안 열람 화면 위쪽 뿌옇던 문제 (v4.0.2)

- 작업 AI: Claude
- 작업 일시: 2026-12-08
- 기준 커밋: origin/main (v4.0.1)
- 작업 브랜치: claude/knit-haze-hunt
- 수정 파일: assets/css/knit-desk.css, assets/js/views/knit-patterns.js, assets/js/config.js, index.html, AGENTS.md
- 주요 변경사항 및 목적: 사용자 「여전히 위에 뿌옇다」(v3.39 수정 뒤에도, 실기기 사진). 아이패드 9세대 가로 흉내로 열람 화면의 모든 요소 · 가상 요소를 훑어 고정 위치 · backdrop-filter · filter · 그라데이션 · 큰 그림자 · 섞기 모드를 찾았으나 위쪽에 겹치는 것은 없었음(아래 도구 바 그림자, 숨은 푸터 장식뿐). 사진의 흰 띠는 위 가장자리에서 아래로 옅어지는 모양이라 iPadOS 가 상태 막대 · 위 가장자리에 겹쳐 그리는 밝은 띠로 판단(홈 화면 앱의 상태 막대 스타일 default = 밝음). 페이지에서 그 띠를 끌 수 없으므로 맨 위를 같은 밝은 색으로: 바탕 · 머리 줄 · theme-color 를 --kd-ground(#F6F1E4), 머리 줄 글자 · 단추는 네이비. 왼쪽 가장자리 「›」 손잡이도 페이지 요소가 아님(그 자리 요소는 .kp-body 뿐) — iPadOS 화면 요소로 보임.
- 테스트 결과: scripts/check.sh 통과, 1080 × 810 Safari UA 흉내로 열람 화면 확인. 실기기 확인 필요(사용자).
- 미완료 작업: 그래도 띠가 보이면 상태 막대 스타일(black-translucent)을 사이트 전체에서 바꾸는 방법이 남음 — 다른 메뉴 맨 위에도 영향이 있어 이번에는 하지 않음.
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
