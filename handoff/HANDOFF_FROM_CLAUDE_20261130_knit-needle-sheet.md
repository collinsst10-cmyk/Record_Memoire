# 조안코안 모바일 선택 화면 (바늘 · 도안)

- 작업 AI: Claude · 2026-11-30 · 기준 커밋 ac73d2a · 브랜치 claude/knit-needle-sheet
- 수정 파일: 새 `assets/js/views/knit-pick.js`, `assets/js/knit-needles.js`(groups · lengths · catOf), `views/knit-parts.js` · `views/knit.js`(모바일이면 선택 화면 열기), `assets/css/knit-mobile.css`, `index.html`, `AGENTS.md`(한 줄)
- 내용: 모바일 폭에서만 바늘 · 도안 칸을 누르면 아래에서 선택 화면이 열림(칸은 읽기 전용이라 글자판이 뜨지 않음). 바늘은 종류 → 규격 → 굵기(줄바늘은 줄 길이), 누를 때마다 바로 반영, 최근에 쓴 바늘은 작품의 tool 에서 뽑음, 검색 · 직접 입력은 누를 때만. 저장 형식은 그대로(글자)
- 테스트: 에뮬레이션 375×667 · 390×844 · 932×430, PC 1440(검색 추천 그대로). 실제 아이폰은 확인하지 못함
- 서버 재배포 필요: 아니오 · 인수인계 상태: PR 대기
