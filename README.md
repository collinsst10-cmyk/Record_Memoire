# Record JJ

두 사람의 시간을 기록하는 프라이빗 디지털 아카이브 — 1차 작업: UI/UX 기본 골격

## 실행 방법

빌드나 설치 없이 `index.html` 을 브라우저로 열면 됩니다. (HTML · CSS · 순수 JavaScript)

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
index.html                공통 레이아웃 (헤더 · 메뉴 · 푸터 · 모바일 기록 버튼)
assets/css/
  tokens.css              디자인 토큰 — 색상 · 글꼴 · 간격 · 모서리 · 그림자
  base.css                리셋 · 타이포그래피 · 유틸리티
  layout.css              컨테이너 · 헤더 · 내비게이션 · 푸터
  components.css          버튼 · 칩 · 태그 · 사진 · 카드 · 폼 · 토스트
  pages.css               화면별 레이아웃 + 반응형
assets/js/
  config.js               두 사람 호칭 · 시작일 등 사이트 설정  ← 먼저 수정할 곳
  data.js                 예시 데이터 (추억 · 앨범 · 기억하고 싶은 순간)
  utils.js                날짜 · 아이콘 · JJ.store(데이터 접근 계층) · 토스트
  components.js           재사용 UI 조각 (사진, 카드, 페이지 헤더 등)
  router.js               해시 라우터 (#/memories, #/albums/travel …)
  app.js                  초기화 (메뉴 토글, 활성 메뉴 표시)
  views/                  화면별 파일 (home, memories, memory-detail, timeline,
                          albums, album-detail, story, record, not-found)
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

## 확장 포인트

- **실제 저장소 연결**: 화면은 `JJ.store` 함수만 사용합니다. DB/API 연동 시 `utils.js` 의 `JJ.store` 를 교체하고,
  `views/record.js` 의 `TODO(저장 연동)` 지점에서 저장 함수를 호출하면 됩니다.
- **실제 사진**: `data.js` 의 각 기록 `photos` 배열에 이미지 URL을 넣으면 톤 플레이스홀더 대신 사진이 표시됩니다.
- **새 화면 추가**: `views/` 에 파일을 만들고 `router.js` 의 `routes` 에 한 줄 추가합니다.

## 아직 구현하지 않은 것

로그인 · 실제 저장(DB/클라우드) · 사진 업로드 보관 · 기록 수정/삭제 · 앨범 생성 · 권한 관리 · 배포
