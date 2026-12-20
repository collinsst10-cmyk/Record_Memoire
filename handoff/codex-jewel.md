# JEWEL 로컬 연습
기준 main 55c28a9 · codex/jewel · 9f53efc
jewel-preview/index.html 단독 실행. 기존 게임과 통신하지 않도록 배경·토큰 내장. WORK_STATUS.md와 CHANGELOG.md는 병합 시 최신 내역 유지.
Chromium 1280×720 4인, 390×844 3인, 844×390 2인 선택 취소 및 40턴 확인. 잔량 0, 총합 40.
자원 1~2종은 임시 규칙. 카드·승패·온라인·로그인 미연결. 병합 및 배포 안 함.

## 2026-12-20 · 905022b
jewel-preview/index.html 독립 실행. 기존 자원 연습을 대체. 12라운드, 5/3/2 시장, 1/4/9점, 주문 4점+황금, 공동 우승. 거래·선점 제외. 문서 변경만 공통.
Chromium 1280×720, 390×844, 844×390 초기 화면·공동 우승·재시작·구매 확인. 인원별 100회 마지막 구매 가능 카드 우선, 불가 시 황금 선택. 잔고·점수·종료 검사. 전략별 밸런스와 실기기는 추가 확인 필요. 서버·공통 메뉴 미연결.

## v0.3 · dc16af5
jewel-preview/index.html 내장 WebP 카드 15종. 규칙 유지. Chromium 1280×720, 390×844, 844×390 초기 화면 및 구매, 공동 승리와 재시작, 자동 300판 확인. 실제 기기 및 온라인 미검증. 배포 없음.

## JEWEL COLLECTER v0.4 · 06c7f64
jewel-preview/index.html 단일 파일. 타이틀 변경, Web Audio·음소거, 동작 줄이기, 참가자 상세, 턴별 결제와 순위, 마지막 한 판의 로컬 자동 저장. 메인 앱·서버 연결 없음. 온라인 판정 데이터로 로컬 저장값 사용 금지.
Chromium 300판, 1280×720·390×844·844×390, 음소거 지속·복원 전후 상태·동작 줄이기·기록창 확인. 실기기 음량 및 브라우저별 file 저장은 추가 확인 필요.

## v0.5 · 2026-12-20
jewel-preview/ 의 index.html 카드 상세·대기실, rules.cjs 판정, server.cjs 장기 요청, smoke.cjs 테스트, start.cmd·start.command·README.md 실행 및 연동 안내. 2/3/4 독립 Chromium 컨텍스트에서 초대·준비·구매·재접속·종료·재경기 확인, 로컬 300판. 물리 기기 미검증. 사설망용, 메모리 방. 실서버 HTTPS 호스트와 인증·영속화·PLAY 연결 미완료. 공통 소스/배포 미변경.

## 6.5.0 PLAY
assets/jewel/index.html·cover.svg, assets/js/views/playroom.js, config.js 버전과 index.html 캐시. 게시용은 로컬 전용, 서버 호출 없음. PLAY 진입·구매·복귀·이어하기·표지 로드 및 Chromium 300판 확인. 계정 동기화 및 외부 서버 미연결. jewel-preview/는 별도 사설망 패키지로 유지.

## 시작 및 턴 안내 개선
assets/jewel/index.html만 변경. 자동 시작 제거, 2~4명 선택, 저장된 경기 이어하기, 행동별 화면과 주문 진행, 작은 화면 카드 넘기기. 기존 저장 키와 판정 유지. 1280×720, 390×844, 844×390 Chromium에서 구매·수집·복원·승리 확인. 기기 실측은 미진행.

## 주얼 컬렉터 디자인
assets/jewel/index.html에서 기존 ../css/fonts.css 연결. 밝은 배경, 3종 보석, 가독성 조정. 1280×720, 390×844, 844×390 Chromium에서 Paperlogy 적용, 진입·구매·복구·종료 검증. 실기기 미검증.

## 밝은 배경과 보석 확대
assets/jewel/index.html 스타일 수정. 1280×720, 390×844, 844×390 Chromium에서 선택, 구매, 복원, 종료 확인. 실제 휴대폰 미검증.
