# 여행 계획 › 준비물 메뉴 간소화 (출국 준비 · 장바구니 제거)

- 작업 AI: Claude
- 작업 일시: 2026-11-29
- 기준 커밋: feeb7a7 (PR #60 병합 직후)
- 작업 브랜치: claude/packing-simple
- 원래 작업: Claude · PR #60
- 수정 파일: `assets/js/views/honeymoon.js`(하위 탭 · 출국 준비 · 장바구니 화면 · 「준비물에 추가」 삭제), `assets/js/views/packing.js`(장바구니 연동 삭제 · 제목), `assets/css/packing.css`, `assets/css/travel.css`(.hm-subtab 삭제), `index.html`(?v=), WORK_STATUS.md, CHANGELOG.md
- 주요 변경사항 (사용자 요청, PC 기준)
  - 준비물 메뉴 = 체크리스트 한 화면: 「준비물」 + 「+ 분류 추가」 → 통계 → 필터 → 2열 카드. 예전 주소(sub=tasks · sub=cart)도 여기로
  - 저장 상태 글자는 제목 줄 오른쪽(버튼 왼쪽)으로 옮겨 위 빈 줄을 없앰
- 데이터: `tasks` · `cart` · `packing.cartId` 는 지우지 않고 그대로 보존(준비물을 수정 · 삭제해도 장바구니 자료는 건드리지 않음). 저장 구조 · 서버 변경 없음
- 남겨 둔 것: 예산관리는 요청 범위 밖이라 그대로 — 예전에 「여행 경비에 포함」한 장바구니 상품은 경비 합계에 계속 들어가고 거기서 수정 · 제외 가능(honeymoon.js 의 cart 양식이 그때 쓰임)
- 검증 (로컬 ?preview, 1440×900): 탭 · 장바구니 버튼 없음, 예전 주소, 등록 · 수정 · 삭제 · 체크 · 담당자 필터 · 통계, 장바구니/출국 준비 자료 보존, 예산 합계 유지
- 서버(Apps Script) 재배포 필요: 아니오
- 사용자 확인 필요 (로그인 후, 준호 담당): 두 계정 동기화
- 인수인계 상태: PR 대기
