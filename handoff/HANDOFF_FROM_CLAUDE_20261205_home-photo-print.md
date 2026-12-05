# HANDOFF — HOME 표지 사진 「필름 프린트」 (Claude · 2026-12-05 · v3.12)

- 브랜치: `claude/project-thread-suklzr` · 기준 커밋 a5d4b42
- 요청: 「홈화면 사진 보여주는 방법 바꾸자. 지금 틀 말고 다른 세련된 느낌 없나. 조안이가 좋아하는 느낌으로」
  → 시안 3개(A 폴라로이드 겹침 · B 필름 프린트 · C 타원 액자 + 조안코안 꽃)를 실제 사진으로 캡처해 보여 드렸고 사용자가 **B** 를 고름.
  시안 캡처: 프로젝트 파일 `home/photo-options/`.

## 바꾼 파일
- `assets/js/components.js` — `JJ.ui.heroPhoto` 에 `print: { no, name, year }` 옵션. 있으면 `.hero-photo--print`: 버터색 판(`.hero-photo__frame`) + 사진 카드(`.hero-photo__photo`) 안에 번호 글씨 · 이름 · since 연도. 꽃 그림 · 색 점 없음. 옵션이 없으면 예전 모양 그대로(관리자 대문 사진 미리보기).
- `assets/css/components.css` — 「필름 프린트 모양」 블록(둥근 30px · 안쪽 흰 테두리 · 아래 그늘 · 글씨, 휴대폰은 조금 작게 · since 생략).
- `assets/js/views/home.js` — 표지에서 print 넘김(이름 = config.peopleEn, 연도 = 기념일 시작 해).
- `assets/css/home-deck.css` — 표지 사진 너비 식을 프린트 비율(높이 ≈ 너비 × 1.3)에 맞춤(PC · 휴대폰 · 낮은 화면).
- `config.js` v3.12 · `index.html` ?v= · `AGENTS.md` · `CHANGELOG.md` · `WORK_STATUS.md`.

## 판단한 가정
- 시안의 「2024」는 사진 해였지만 대문 사진(cover.js)이 바뀌면 맞지 않으므로 **사귄 해(since 2023)** 로 둠.
- 대문 사진 층(`.cover-layer`)이 사진 위에 깔려도 글씨 · 테두리는 z-index 3 으로 그 위에 둠. 대문 사진 고르기 버튼은 카드 오른쪽 아래 밖(버터 판 자리).
- v3.11 은 열린 PR #139 가 쓰고 있어 v3.12. 병합 순서가 바뀌면 번호 확인.

## 검증
- 로컬 `?preview` + 실제 커플 사진을 넣어 휴대폰(390×700) · 태블릿(820) · PC(1440×900) 캡처, 콘솔 오류 없음, 한 화면 안에 들어옴.
- 로그인 후 실제 대문 사진과 함께 보이는 모습은 준호 확인 필요.
