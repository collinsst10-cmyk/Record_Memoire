# 사진저장 상위 메뉴 · 공용 사진 보관함

- 작업 AI: Claude · 2026-11-30 · 기준 커밋 9c0c9f0 · 브랜치 claude/photo-box
- 새 파일: `assets/js/photo-box.js`(저장소 · 업로드 · 쓰임) · `views/photos.js`(화면) · `views/photo-pick.js`(고르는 팝업 · 두 버튼 · 크게 보기) · `assets/css/photo-box.css`
- 수정 파일: `apps-script/Code.gs`(boxGet · boxUpload · boxDelete, `trashFiles_` 보호, 도안 예시 사진, photoBoxVersion 1), `cloud.js`(연결 한 줄) · `router.js`(경로 한 줄), `views/knit.js`(사진 조각을 모듈 범위로 · 저장된 사진 · 쓰임 등록) · `knit-parts.js`(참고 사진 · confirmLeave 문구) · `knit-patterns.js`(대표 · 예시 사진), `index.html`(메뉴 · 탭바 · 로드)
- 저장: 드라이브 `photobox.json` + photos/ 폴더에 원본(15MB 까지 그대로, 더 크거나 HEIC 는 4096px JPG) · 화면용 2048px · 목록용 480px. 기록은 `{ id: view, thumb, name, box }` 로 같은 파일을 가리킴(복사 없음)
- 쓰임은 저장하지 않음: 화면은 `JJ.photoBox.addSource` 로 등록한 실제 기록에서, 서버의 삭제 확인은 모든 기록 파일에서 파일 id 를 찾음
- 삭제 보호: `trashFiles_` 한 곳에서 보관함 파일을 빼므로 어느 메뉴에서 기록 · 사진을 지워도 원본이 남음. 보관함 목록을 읽지 못하면 아무것도 지우지 않음
- **주의(복구)**: 서버를 이 버전보다 앞으로 되돌리면 이 보호가 없어짐. 되돌려야 하면 그동안 기록 삭제 · 사진 빼기를 하지 말 것
- 다른 메뉴에 붙이기: 사진 등록 칸에 `JJ.photoPick.bar()` → `[data-boxpick]` 클릭에서 `JJ.photoPick.open()` 이 준 ref 를 그대로 저장, `JJ.photoBox.addSource` 로 쓰임 등록
- 시험: Code.gs 를 가짜 드라이브로 29가지(중복 · 재전송 · 용량 · 저장 실패 정리 · 삭제 보호 · 파일 손상 시 안전), 브라우저에서 같은 Code.gs 로 업로드 실패/재시도 · 응답 유실 · 새로고침 뒤 이어 올리기 · 조안코안 저장/취소/삭제, 에뮬레이션 375 · 390, PC 1440, 헤더 1024~1920
- 확인하지 못함: 실제 아이폰(보관함 · 카메라 · HEIC · 백그라운드), 로그인 후 실제 드라이브 저장 · 속도 · 사용량 표시
- 서버 재배포 필요: **예** (deploy.yml 이 자동으로 함) · 인수인계 상태: PR 대기
