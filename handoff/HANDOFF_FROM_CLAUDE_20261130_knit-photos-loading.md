# 사진등록 로딩 화면 · 저장/삭제 속도

- 작업 AI: Claude · 2026-11-30 · 기준 커밋 54ac20f · 브랜치 claude/knit-photos-loading
- 수정 파일: `apps-script/Code.gs`(boxDelete · 새 boxClean · boxDrive_ 캐시), `assets/js/photo-box.js` · `views/photo-pick.js`(loading) · `views/photos.js`, `assets/css/photo-box.css`, `index.html`(?v=)
- 내용:
  - 저장 · 삭제 · 내려받기 동안 가운데 로딩 화면(`JJ.photoPick.loading`) → 끝나면 완료 표시 뒤 닫힘, 실패하면 닫고 오류 알림. 저장은 「다른 작업 하기」로 감출 수 있음(계속 저장됨)
  - 서버: 삭제는 목록에서 먼저 빼고(photobox.json 의 trash) 파일은 2분 뒤부터 boxClean 이 휴지통으로(한 번에 20장, 사이트가 열려 있을 때 뒤에서 부름). 그사이 다른 기록이 그 사진을 쓰게 되었으면 목록으로 되돌림. 사용 중 확인 · 원본 보호는 그대로
  - 드라이브 용량 확인은 올릴 때 10분에 한 번(CacheService), 동시에 3장까지 올림
- 시험: 가짜 드라이브 29 + 12 가지 통과, 화면 390 · 1440 (저장 · 실패 · 재시도 · 감추기 · 삭제 · 삭제 실패 · 내려받기). 실제 걸린 시간과 아이폰은 확인하지 못함
- 서버 재배포 필요: **예** (deploy.yml) · PR 대기

## 진행 표시 (같은 PR 에 이어서)
- 원형 % + 사진마다 채워지는 칸(저장 · 내려받기는 또렷해지고 체크, 삭제는 흐려지며 사라짐). 끝났다고 확인하기 전에는 99% 까지, 되돌아가지 않음
- 올리기의 사진 한 장 안의 진행은 **어림**: 브라우저의 전송량 이벤트(XHR upload)를 쓰면 사전 확인(preflight)이 생겨 Apps Script 가 받지 못함 → 이 기기에서 지난번 걸린 시간(`jj.box.msPerMB`)으로 채움. 장 단위 완료 · 체크는 서버 확인 뒤
- 삭제는 다섯 장씩 나눠 보내 실제 단계가 보임(한 묶음 안은 어림, `jj.box.msPerDelete`). 중간에 실패하면 이미 지운 장수를 알림
- 내려받기는 실제로 받은 양(`cloud.js` api 의 onBytes). 서버가 파일을 여는 동안(앞 20%)은 어림
