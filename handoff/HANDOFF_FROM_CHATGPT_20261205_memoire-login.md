# MÉMOIRE 접속 화면 개편 (v2.0)

- 작업 AI: ChatGPT
- 작업 일시: 2026-12-05
- 기준 커밋: 91b5bac
- 작업 브랜치: chatgpt/memoire-login
- 수정 파일: cloud.js 접속 UI, components.css·tokens.css, index.html·config.js, PC·모바일 배경 WebP, 접속 전용 WOFF2와 OFL, 작업 기록
- 주요 변경사항 및 목적: PC 분할 구도, 모바일 세로 구도, 반투명 로그인 카드, Google 버튼 너비 자동 조절, 만료·재시도·계정 변경 안내, 인증이 끝난 뒤 덮개 페이드
- 테스트 결과: 저장소 검사와 Chromium 화면 6개(320×568 ~ 1920×1080), 화면 크기 변경, 모의 Google 로딩 재시도·세션 만료·등록되지 않은 계정 차단·계정 변경·모의 인증 성공·동작 줄이기 검증
- 미완료 작업: 실제 Google 계정으로 로그인 후 내부 기능 확인은 준호 담당
- 주의사항: Google SDK 및 Apps Script 인증·권한 흐름은 기존 코드 사용. 복구 및 배포는 기존 Deploy Record Mémoire 워크플로 사용
- 서버(Apps Script) 재배포 필요: 아니오
- 인수인계 상태: 구현·로컬 검증 완료. PR에서 CI 및 배포 확인
