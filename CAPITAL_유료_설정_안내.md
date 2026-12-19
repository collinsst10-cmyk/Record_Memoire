# MÉMOIRE CAPITAL — 유료 판정 서버 켜기 (휴대폰으로 가능)

사용자 결정 2026-12-20 「유료로 바꿔」. 카드를 낼 때마다 Apps Script(1~3초) 대신 Firebase Cloud Functions(보통 0.2~0.5초)가 판정해요.
화면 · 규칙 · 승패 기록은 그대로이고, 아래 4단계를 마치기 전까지는 지금처럼 Apps Script 로 동작해요.
모두 휴대폰 브라우저에서 할 수 있어요(링크를 누르고 붙여 넣기만). 프로젝트는 `memoire-f8872` 기준이에요.

## 1. 요금제를 Blaze 로
1. <https://console.firebase.google.com/project/memoire-f8872/usage/details> 열기
2. **요금제 수정 → Blaze(종량제)** → 결제 계정(카드) 연결
3. (권장) 같은 화면의 **예산 알림**을 월 1,000원쯤으로 — 두 사람이 쓰는 양은 무료 한도(월 200만 번 호출) 안이라 보통 0원에 가깝지만, 정확한 금액은 Google 청구서 기준이에요.

## 2. 배포용 열쇠(JSON) 받기
1. <https://console.firebase.google.com/project/memoire-f8872/settings/serviceaccounts/adminsdk> 열기
2. **새 비공개 키 생성 → 키 생성** → `…firebase-adminsdk….json` 파일이 내려받아져요
   - 대전 알림 때 만든 열쇠 파일이 남아 있으면 그 파일을 써도 돼요.
3. 이 파일은 비밀이에요. 채팅 · 저장소에 올리지 말고 3번에만 붙여 넣어요.

## 3. 열쇠에 배포 권한 주기
1. <https://console.cloud.google.com/iam-admin/iam?project=memoire-f8872> 열기
2. 이름이 `firebase-adminsdk-…@memoire-f8872.iam.gserviceaccount.com` 인 줄의 ✏️(수정)
3. **다른 역할 추가**로 네 개를 넣고 저장
   - `편집자` (Editor)
   - `Cloud Functions 관리자` (Cloud Functions Admin)
   - `Cloud Run 관리자` (Cloud Run Admin)
   - `서비스 계정 사용자` (Service Account User)

   역할 목록은 Claude 가 실제 배포로 확인하지 못한 값이에요. 첫 배포가 권한 오류로 멈추면 Actions 기록의 오류 문장에 나온 역할을 더 넣으면 돼요.

## 4. GitHub 에 열쇠 넣기
1. <https://github.com/collinsst10-cmyk/Record_Memoire/settings/secrets/actions/new> 열기
2. **Name** 에 `FIREBASE_SERVICE_ACCOUNT`
3. **Secret** 에 2번 파일의 내용 전체를 붙여 넣기
   - 아이폰: 「파일」 앱에서 그 파일을 길게 눌러 **훑어보기** → 글자를 길게 눌러 **전체 선택 → 복사**
4. **Add secret**

끝나면 프로젝트 채팅에 `유료 설정 완료` 라고 알려 주세요. 그러면 함수 배포(자동) → 켜기(`capital-config.js` 의 `functions: true`) 순서로 진행해요.

## 어떻게 동작하나요
- 함수 `capital`(싱가포르 · `functions/`)이 Realtime Database 한 번의 처리로 판정 · 저장 · 두 사람 화면 갱신을 함께 해요. 데이터 모양과 규칙(1절 `CAPITAL_설정_안내.md`)은 그대로라 규칙을 다시 게시할 필요가 없어요.
- 처음 한 번, Apps Script 가 지금 경기 · 승패 기록 · 허용 이메일을 `capital/game/server` · `allowed`(아무도 못 읽는 자리)에 넘겨주고 판정을 멈춰요. 허용 이메일은 여전히 저장소에 없어요.
- 대전 신청 · 수락 푸시 알림은 Apps Script 가 계속 보내요.
- 되돌리기: `functions: false` 로 배포하면 화면이 Apps Script 에 상태를 다시 넘겨받게 해요(경기 · 기록 유지).
- 상시 인스턴스를 두지 않아(추가 요금 없음) 오래 쉬었다 첫 명령은 1~2초 걸릴 수 있어요.
