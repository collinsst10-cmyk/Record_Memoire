# 사진등록 로딩 화면 · 저장/삭제 속도

- 작업 AI: Claude · 2026-11-30 · 기준 커밋 54ac20f · 브랜치 claude/knit-photos-loading
- 수정 파일: `apps-script/Code.gs`(boxDelete · 새 boxClean · boxDrive_ 캐시), `assets/js/photo-box.js` · `views/photo-pick.js`(loading) · `views/photos.js`, `assets/css/photo-box.css`, `index.html`(?v=)
- 내용:
  - 저장 · 삭제 · 내려받기 동안 가운데 로딩 화면(`JJ.photoPick.loading`) → 끝나면 완료 표시 뒤 닫힘, 실패하면 닫고 오류 알림. 저장은 「다른 작업 하기」로 감출 수 있음(계속 저장됨)
  - 서버: 삭제는 목록에서 먼저 빼고(photobox.json 의 trash) 파일은 2분 뒤부터 boxClean 이 휴지통으로(한 번에 20장, 사이트가 열려 있을 때 뒤에서 부름). 그사이 다른 기록이 그 사진을 쓰게 되었으면 목록으로 되돌림. 사용 중 확인 · 원본 보호는 그대로
  - 드라이브 용량 확인은 올릴 때 10분에 한 번(CacheService), 동시에 3장까지 올림
- 시험: 가짜 드라이브 29 + 12 가지 통과, 화면 390 · 1440 (저장 · 실패 · 재시도 · 감추기 · 삭제 · 삭제 실패 · 내려받기). 실제 걸린 시간과 아이폰은 확인하지 못함
- 서버 재배포 필요: **예** (deploy.yml) · PR 대기
