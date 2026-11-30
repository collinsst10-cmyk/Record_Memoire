# 조안코안 작품기록 개선 · 뜨개 챌린지

- 작업 AI: Claude · 2026-11-30 · 기준 커밋 20de2e2 (병합 전 2c5d17e 반영) · 브랜치 claude/knit-challenge
- 수정 파일: `apps-script/Code.gs`(knitVersion 4), `assets/js/knit.js`, 새 `assets/js/knit-art.js`, `assets/js/views/knit.js` · `knit-parts.js`, 새 `views/knit-challenges.js`, `assets/css/knit.css`(옛 제작 중 카드 스타일 삭제), 새 `assets/css/knit-challenge.css`, 새 `assets/img/knit/README.md`, `index.html`, `AGENTS.md`
- 내용
  - 작품기록: 한 화면(현황 → 제작 중인 작품 → 완성 작품). 제작 중 카드는 가로형 · 「제작 n일째」(시작한 날이 1일째), 갤러리는 연도 · 종류 · 목적 · 정렬. 수정 · 삭제는 상세에서
  - 작품 상세: 작품 소개서 + 제작 일지(journals) + 선물 기록(gift) + 같은 작품 다시 만들기 + 관련 챌린지. 빈 항목은 보이지 않음
  - 완성 수량(qty): 묶음 기록. 작품 수 · 통계는 실제 수량으로 셈
  - 뜨개 챌린지(#knit--challenges): 여섯 유형, 목록 · 상세 · 기록 · 기념 카드 · 다시 도전하기. 전체개요에 요약
- 데이터 규칙
  - 달성 현황은 저장하지 않고 `JJ.knit.progress` 가 기록에서 계산. 작품과 함께 등록한 기록은 `records` 에 연결(`lk-챌린지-작품`)만 두고 날짜 · 수량 · 사진은 작품이 원본
  - 작품 삭제 → 일지 · 연결 기록도 삭제 / 챌린지 삭제 → 그 기록만 삭제, 작품은 유지 / 연결 해제 → 연결만 삭제
  - 기간 도전형 · 실천형은 기간 안의 기록만 집계(기간 밖 기록은 남고 따로 표시)
  - `quick` 작품(챌린지에서 등록)만 사진 없이 완성 저장 가능
- 그림: 사용자 그림 전까지 「뜨개 스와치」(코드로 짠 뜨개 조직). 그림을 받으면 `assets/img/knit/README.md` 대로 넣고 `READY` 에 추가
- 테스트: 로컬 `?preview` PC 1400 — 기록 추가 · 수정 · 연결 · 해제 · 중복 집계 · 컬렉션 · 실천 · 작품 완성 · 일지 · 다시 만들기 · 새로고침 유지, 서버 `knitBulk_` 를 node 로 실행(옛 데이터 유지 · 연쇄 삭제 · 거절). **실제 로그인 저장은 준호 담당**. 모바일은 이번 범위 아님(무너지지 않을 정도만)
- 서버 재배포 필요: 예 (Code.gs 변경 — deploy.yml 이 처리) · 인수인계 상태: PR 대기
