# 카페 검색 서버를 NAVER API HUB 로 변경

- 작업 AI: Claude
- 작업 일시: 2026-12-01
- 기준 커밋: f84531f (main)
- 작업 브랜치: claude/cafe-search-hub
- 원래 작업: Claude · PR #104 · #106 · #107 (카페 찾기 검색)을 이어서
- 인수인계 상태: PR 대기
- 서버(Apps Script) 재배포 필요: **예** (deploy.yml 이 자동으로 함)

## 왜

PR #104 의 서버 코드는 네이버 개발자센터의 검색 API(`openapi.naver.com/v1/search/local.json`)를 부르게 돼 있었는데,
개발자센터의 검색 API 신규 발급이 2026-07-31 에 끝나 사용자가 키를 받을 수 없었음(「사용 API」 목록에 「검색」이 없음 — 사용자 화면으로 확인).
지금은 네이버 클라우드 플랫폼의 NAVER API HUB 에서만 발급되고, 주소 · 인증 헤더가 다름.

## 수정 파일

- `apps-script/Code.gs` — `cafeSearch_`
  - 주소: `https://naverapihub.apigw.ntruss.com/search/v1/local` (`format=json&display=5&start=1&sort=…&query=…`)
  - 헤더: `X-NCP-APIGW-API-KEY-ID` · `X-NCP-APIGW-API-KEY` (스크립트 속성 이름은 그대로 `NAVER_SEARCH_ID` · `NAVER_SEARCH_SECRET`)
  - 좌표: 문서에 「WGS84」만 적혀 있고 자릿수가 없어, 도(°) 와 10⁷ 을 곱한 정수를 둘 다 받게 함
- `assets/js/views/cafe-find.js` — 인증 실패 문구
- `카페검색_설정_안내.md` — NAVER API HUB 기준으로 다시 씀
- `index.html`(?v=) · `AGENTS.md` · `WORK_STATUS.md` · `CHANGELOG.md`

## 확인한 근거 (네이버 클라우드 공식 문서, 2026-12-01 조회)

- 지역 검색 API: https://api.ncloud-docs.com/docs/naver-api-hub-search-local — `GET /search/v1/local`, `display` 1~5, `start` 1, `sort` random | comment, 응답 `items[].title · link · category · address(지번) · roadAddress(도로명) · mapx · mapy(WGS84)`, `telephone` 은 값 없음
- 이관 가이드: https://guide.ncloud-docs.com/docs/apihub-migration — 헤더 · 도메인 대응, 콘솔 절차, 예전 키는 쓸 수 없음
- 개요: https://guide.ncloud-docs.com/docs/apihub-overview — 한시적 무료, 유료 전환은 사전 공지, 한도에 닿으면 자동 차단

## 테스트 결과

- `scripts/check.sh` 통과 (YAML 검사는 CI)
- **실제 호출은 하지 못함** — 키가 아직 없음. 키 등록 뒤 준호가 `카페검색_설정_안내.md` 의 확인 목록으로 검증

## 미확인 · 주의

- 인증 실패 · 한도 초과일 때의 HTTP 상태를 지역 검색 문서에서 확인하지 못함(공통 응답 문서를 읽지 못함). 지금은 401 · 403 → 인증 실패, 429 → 한도, 그 밖 → 일반 오류로 처리. 실제와 다르면 화면에 「네이버 검색에서 응답을 받지 못했어요」로 나옴
- `mapx` · `mapy` 의 자릿수는 실제 응답으로 확인 필요(둘 다 받게 해 둠)
- 요금: 지금은 한시적 무료, 종량제 단가 · 시작 시기 미정. 유료 전환 공지가 나오면 계속 쓸지 사용자 결정
- 결과 저장 · 캐시에 관한 약관은 읽은 문서에 없었음 — 이용 신청 화면의 약관을 사용자가 확인
