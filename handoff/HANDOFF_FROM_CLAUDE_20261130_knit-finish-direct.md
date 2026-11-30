# 조안코안 완성 작품 직접 등록 · 오류 알림 팝업

- 작업 AI: Claude
- 작업 일시: 2026-11-30
- 기준 커밋: df83d8e
- 작업 브랜치: claude/knit-finish-direct (작업 폴더 Record_JJ-knit)
- 수정 파일: `assets/js/views/knit.js` · `knit-parts.js` · `knit-patterns.js`, `assets/js/knit.js` · `knit-mobile.js`, `assets/css/knit.css` · `knit-mobile.css`, `index.html`(?v=), `AGENTS.md`(한 줄), `WORK_STATUS.md`
- 주요 변경사항 및 목적:
  - 완성 작품 등록(`finishWork`): 「제작 중인 작품 연계」(같은 id · 사진/완성일/소감만) | 「완성 작품 직접 등록」(새 id, 처음부터 done). 사진 · 완성일 · 소감은 방식을 바꿔도 유지
  - 시작일 「날짜 미상」 = `start: ""` (예전 빈 시작일과 같은 뜻). 상세 「날짜 미상」, 제작 기간 「—」, 평균 제작 기간에서 제외
  - 도안 「없음」이면 고른 도안이 있어도 `patternId: ""`
  - 제작 목적 버튼(`purposeRow`)을 시작 · 수정 · 완성 양식에 같은 모양으로
  - 오류 알림 `JJ.knitParts.notice(제목, 내용, 이동할 칸)` · `failed` · `badFile` · `checkSync`. 조안코안 양식의 붉은 글자 안내를 모두 대체. 동기화 실패는 다시 연결될 때까지 한 번만
  - 두 방식 모두 `JJ.knit.commit` 으로 서버 저장을 확인한 뒤에만 반영. 직접 등록은 양식마다 id 가 정해져 다시 눌러도 중복되지 않음
  - 임시 저장에 새 항목 포함 (카드에서 연 완성 등록은 작품마다 따로)
- 테스트 결과: PC Chrome 1440 · 에뮬레이션 375×667 · 440×956 · 932×430 (미리보기 모드). 실제 아이폰 · 로그인 후 드라이브 저장은 확인하지 못함
- 그대로 둔 것: 작품 삭제 되묻기 문장, 도안 원본을 그리지 못했을 때 화면 안 「다시 시도」, 화면 위 동기화 상태 글, 완성 작품 수정 양식의 항목
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: PR 대기
