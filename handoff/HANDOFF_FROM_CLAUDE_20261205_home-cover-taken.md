# HANDOFF — HOME 표지: 사진 크게 · 찍은 날 · 문구 삭제 (Claude · 2026-12-05 · v3.14)

- 브랜치: `claude/project-thread-suklzr` · 기준 커밋 b9811bd (v3.12 필름 프린트 PR #140 다음)
- 요청: 「사진이 지면을 더 많이 차지하면 좋겠고, 사진 오른쪽 하단엔 사진 찍은 날이 뜨게. 함께 걸어온 날들 어쩌고 문구는 빼고. 레이아웃 다시 정돈」

## 바꾼 파일
- `views/home.js` — 한 줄 글 삭제, print 에 `date`(대표 추억 날짜) 넘김.
- `components.js` — print 의 since 연도 → `<time class="hero-photo__date">`(없으면 hidden).
- `components.css` — 프린트 카드 4:5, 뒤 판 여백 줄임, 찍은 날 글씨.
- `home-deck.css` — PC 0.8fr : 1.2fr · 사진 너비 `(영역 높이 - 72px) × .8`(최대 700px) · 표지 위아래 여백 줄임. 880px 이하: 머리글 · 표지 화살표 숨김, 사진 너비 `(영역 높이 - 196px) × .82`.
- `cover.js` — `takenOf(item)`: `taken` → 그 사진이 든 추억 날짜 → "". 대문 사진이 바뀔 때 `setWhen` 으로 날짜를 바꾸고, 대문 사진이 없으면 원래 값으로. 관리자: 「사진 찍은 날」 날짜 칸, 업로드할 때 EXIF 촬영일, 추억 앨범에서 고르면 추억 날짜.
- `photo-box.js` — 이미 있던 `takenAt`(EXIF DateTimeOriginal) 을 내보내기만.
- `apps-script/Code.gs` — cover 저장 정리에 `taken: date(p.taken)` 한 칸(없으면 저장 때 지워지므로 필요). **서버 변경 → deploy.yml 이 서버 단계까지 실행.**
- `config.js` v3.14 · `index.html` ?v= · `AGENTS.md` · `CHANGELOG.md` · `WORK_STATUS.md`.

## 판단한 가정
- 이미 올려 둔 대문 사진에는 찍은 날이 저장돼 있지 않음 → 추억 앨범에서 고른 사진은 그 추억 날짜로 저절로 보이고, 직접 올린 사진은 관리자 › 대문 사진에서 「사진 찍은 날」을 넣어야 보임(그 전엔 숨김 — 지어내지 않음). 새로 올리는 JPG 는 EXIF 촬영일이 있으면 자동.
- 날짜 모양은 사이트의 `JJ.date.dot`(2024. 11. 19).
- 휴대폰 머리글 OUR LITTLE ARCHIVE 는 머리 로고와 같은 글이라 뺌(PC 는 그대로).

## 검증
- `bash scripts/check.sh origin/main` 통과. 로컬 `?preview` + 실제 커플 사진으로 휴대폰(390×800) · 태블릿(820×1100) · PC(1440×900) 전 · 후 캡처, 콘솔 오류 없음.
- 로그인 후(실제 대문 사진 · 관리자 저장 · 날짜 표시)는 준호 확인 필요.
