# Record JJ

두 사람의 시간을 기록하는 프라이빗 디지털 아카이브

## 실행 방법

빌드나 설치 없이 `index.html` 을 브라우저로 열면 됩니다. (HTML · CSS · 순수 JavaScript)

- 로컬 서버로 열 때 주소 끝에 `?preview` 를 붙이면(예: `http://localhost:8765/?preview`) 로그인 없이 예시 데이터로 디자인을 확인할 수 있습니다. **localhost 에서만** 동작하고, 공개 사이트는 항상 로그인이 필요합니다.

## 디자인 시스템 (v2 · Riviera)

햇살 같은 버터 옐로 스트라이프, 크림 바탕, 가는 네이비 선. 스트라이프 웨딩 사이트 레퍼런스의 분위기(양옆 스트라이프 + 사진 + 스캘럽 카드 + 네이비 우표, 물결 가장자리, 3단 디테일 띠)를 추억 아카이브에 맞게 재해석했습니다.
스캘럽 테두리는 `assets/js/decor.js` 가 요소 크기에 맞춰 SVG 로 그립니다 (`data-scallop="9"`), 레이아웃은 `assets/css/riviera.css`.

| 이름 | HEX | 쓰임 |
| --- | --- | --- |
| Cloud Puff | `#FFF7D6` | 기본 배경 |
| Buttercup Sky | `#FFF2B2` | 보조 패널 · 태그 · 푸터 |
| Sunwashed | `#FFE08A` | 스트라이프 · 강조 장식 · 활성 탭 |
| Dewy Blue | `#A8C6E7` | 엽서 안쪽 선 · 여행 앨범 |
| Morning Breeze | `#7FA8D6` | 시간선 · 입력 hover · 기념일 앨범 |
| Navy | `#1F3A5F` | 제목 · 테두리 · 아이콘 · 주요 버튼 |
| Ink | `#2A3A50` | 본문 (짙은 블루그레이) |

- 글꼴: **Paperlogy(페이퍼로지) 하나로 통일** (`assets/css/fonts.css`, jsDelivr CDN). 볼드를 덧씌우지 않고 굵기 단계로만 위계를 만듦
  - 1 Thin: 타임라인 큰 연도 · 2 ExtraLight: D-day 숫자 · 3 Light: 본문·큰 제목 · 4 Regular: 카드 제목·버튼·라벨·강조
  - 5 Medium: 현재 메뉴·탭 · 6 SemiBold: 작은 영문 라벨·배지 · 8 ExtraBold: 로고 J&J 모노그램 (7·9는 예비)
  - 토큰: `--fw-1` ~ `--fw-9` (tokens.css), `font-synthesis: none` 으로 가짜 볼드·기울임 금지
- 장식(`assets/css/decor.css`): `.awning`(스트라이프+스캘럽), `.stamp`(우표 천공), `.postcard`(이중 테두리), `.rule-stripe`, 해·꽃·배 선 일러스트 — 주요 영역에만 사용
- 모바일(880px 이하): 가로 메뉴 대신 하단 탭바 5개 + 떠 있는 기록 버튼. 기록 화면에서는 둘 다 숨김
- 반응형 확인 기준: 375 · 390 · 430 · 768 · 1280px (가로 스크롤 없음, 터치 영역 44px 이상)

## 관리자 (`#admin`)

- 헤더의 ⚙(관리) 또는 푸터 「관리자」로 들어갑니다. 클라우드 모드에서는 로그인이 허용된 두 사람만 사이트에 들어올 수 있으므로 별도 비밀번호는 없습니다.
- 지금 사용 가능: **D-Day 관리** (`#admin--dday`). 기본 정보 · 앨범 분류 · 데이터 백업은 「준비 중」으로 표시합니다.
- 기념일은 드라이브 `memories.json` 의 `settings.anniversaries` 에 저장됩니다 (Apps Script 의 `settings` / `saveSettings`). 서버가 예전 버전이면 자동으로 이 기기에만 저장하고 화면에 안내합니다.

## 기념일 · 경과 일수 (D+)

- 관리자 › D-Day 관리에서 여러 기념일을 추가·수정·삭제하고, 하나를 홈 화면 대표로 지정합니다.
- 기준일 당일을 1일째로 셉니다(D+1). 남은 날 세기(D-)는 쓰지 않습니다.
- 날짜는 UTC 자정끼리 계산해 시간대 오차가 없고, 자정이 지나면 화면 숫자가 저절로 바뀝니다.
- 이 브라우저(localStorage)에 먼저 저장하고, 클라우드 모드에서는 드라이브와 동기화합니다.

## 배포

### 공개 사이트 — GitHub Pages
- 주소: https://collinsst10-cmyk.github.io/Record_Memoire/
- 저장소: https://github.com/collinsst10-cmyk/Record_Memoire (main 브랜치 루트를 그대로 게시)
- 업데이트: 변경 사항을 커밋하고 `git push` 하면 1~2분 뒤 자동 반영됩니다.
- 주소를 아는 사람은 누구나 볼 수 있습니다. 검색엔진 비노출(noindex)은 설정돼 있지만 완전한 차단은 아닙니다.

### 비공개 미리보기 — Claude 아티팩트
CSS·JS를 한 파일로 묶은 `dist/record-jj.html` 을 올린 것입니다. 소스를 고친 뒤에는 다시 묶어서 올립니다.

```
bash scripts/build-artifact.sh
```

- 위치: Claude 아티팩트 (비공개, 소유자만 열람 가능 — 공유는 페이지의 Share 메뉴에서)
- 주소 형식: `#memories`, `#memories--jeju-summer`, `#memories---album-travel---order-asc`
  (호스팅 환경에서 `#/경로` 형식이 유지되지 않아 영문·숫자·하이픈만 쓰는 형식으로 바꿨습니다. 예전 `#/…` 주소도 계속 열립니다.)

## 구조

```
apps-script/Code.gs       구글 드라이브 저장 서버 (Apps Script에 붙여 넣어 사용)
index.html                공통 레이아웃 (헤더 · 가로 메뉴 · 모바일 탭바 · 푸터 · 기록 버튼)
assets/css/
  tokens.css              디자인 토큰 — 공식 5색 + 네이비 · 글꼴 · 간격 · 스트라이프
  base.css                리셋 · 타이포그래피 · 유틸리티
  layout.css              컨테이너 · 헤더 · 내비게이션 · 푸터
  components.css          버튼 · 칩 · 태그 · 사진 · 카드 · 폼 · 토스트
  pages.css               화면별 레이아웃 + 반응형
  riviera.css             Riviera 레이아웃: 히어로 · 스캘럽 · 우표 · 디테일 띠 · 관리자
  decor.css               빈티지 장식 · 탭바 · 홈/앨범/타임라인/이야기/기념일 v2 레이아웃
assets/js/
  config.js               두 사람 호칭 · 시작일 등 사이트 설정  ← 먼저 수정할 곳
  cloud-config.js         구글 로그인 클라이언트 ID · Apps Script 주소 (비어 있으면 미리보기 모드)
  cloud.js                구글 로그인, 드라이브 저장·사진 불러오기
  data.js                 예시 데이터 (추억 · 앨범 · 기억하고 싶은 순간)
  utils.js                날짜 · 아이콘 · JJ.store(데이터 접근 계층) · 토스트
  anniversaries.js        기념일 저장 · 경과 일수(D+) 계산 · 자정 자동 갱신
  components.js           재사용 UI 조각 (사진, 카드, 페이지 헤더 등)
  decor.js                스캘럽 테두리 SVG 그리기 · 모노그램
  router.js               해시 라우터 (#/memories, #/albums/travel …)
  app.js                  초기화 (활성 메뉴 · 탭바 · 경과 일수 자동 갱신)
  views/                  화면별 파일 (home, memories, memory-detail, timeline,
                          albums, album-detail, story, record, admin, not-found)
```

## 화면 주소

| 화면 | 주소 |
| --- | --- |
| 홈 | `#home` |
| 우리의 추억 (필터·정렬) | `#memories`, `#memories---album-travel---order-asc` |
| 추억 상세 | `#memories--:id` |
| 타임라인 | `#timeline`, `#timeline---order-desc` |
| 앨범 / 앨범 상세 | `#albums`, `#albums--:id` |
| 우리의 이야기 | `#story` |
| 추억 기록하기 | `#new`, `#new---album-travel` |
| 관리자 · D-Day 관리 | `#admin`, `#admin--dday` (예전 `#anniversaries` 도 연결) |

## 확장 포인트

- **구글 로그인 + 드라이브 저장**: `assets/js/cloud-config.js` 의 두 값이 채워지면 켜집니다.
  설정 방법은 [구글드라이브_설정_안내.md](구글드라이브_설정_안내.md), 서버 코드는 `apps-script/Code.gs`.
  비어 있으면 `data.js` 예시 데이터로 보여주는 미리보기 모드입니다.
- **데이터 접근**: 화면은 `JJ.store` 함수만 사용하고, 클라우드 모드에서는 `JJ.cloud` 가 로그인 후 드라이브 데이터를 채웁니다.
- **새 화면 추가**: `views/` 에 파일을 만들고 `router.js` 의 `routes` 에 한 줄 추가합니다.

## 아직 구현하지 않은 것

기록 수정 · 앨범 생성 · 「우리의 이야기」 문장 편집 · 사진 크게 보기 · 검색 · 기념일 드라이브 동기화
(로그인 · 드라이브 저장 · 사진 업로드 · 기록 삭제는 클라우드 설정 후 동작)
