# MÉMOIRE CAPITAL — 실시간 서버(Firebase) 설정 안내 (Part 1.5)

추억 부자와 **같은 Firebase 프로젝트**를 씁니다. 추억 부자 안내(`게임_설정_안내.md`)의 1~4번(프로젝트 · Realtime Database 싱가포르 · Google 로그인 · 웹 앱 설정값)을 마쳤다면 아래만 더 하면 돼요.
이 단계를 하기 전까지 CAPITAL 은 지금처럼 Apps Script 서버(1~1.5초 폴링)로 동작해요.

## 1. 요금제 Blaze(종량제)로 바꾸기 — 비용이 생길 수 있는 단계
1. Firebase 콘솔 왼쪽 아래 **업그레이드** → **Blaze** → 결제 계정 연결
2. **예산 알림**: Google Cloud 콘솔 › 결제 › 예산 및 알림 → 금액 예: 1,000원 · 50/90/100% 알림
   (두 사람 기준 예상 비용은 PR 본문 「예상 월 비용」 — 무료 사용량 안이라 보통 0원, 저장 이미지 몇십 원 수준)

## 2. Realtime Database 규칙 (추억 부자 규칙과 합친 전체)
**빌드 › Realtime Database › 규칙** 에 아래를 붙여 넣고 두 이메일만 실제 주소로 바꾼 뒤 **게시**.
CAPITAL 쪽에는 이메일이 없어요(서버 함수가 확인한 사람만 `capital/members` 에 들어감).

```json
{
  "rules": {
    "memoire-game": {
      ".read":  "auth != null && auth.token.email_verified == true && (auth.token.email == '준호@gmail.com' || auth.token.email == '조안@gmail.com')",
      ".write": "auth != null && auth.token.email_verified == true && (auth.token.email == '준호@gmail.com' || auth.token.email == '조안@gmail.com')"
    },
    "capital": {
      "game": {
        "server": { ".read": false, ".write": false },
        "pub": { ".read": "auth != null && root.child('capital/members/' + auth.uid).exists()", ".write": false },
        "events": { ".read": "auth != null && root.child('capital/members/' + auth.uid).exists()", ".write": false },
        "priv": { "$uid": { ".read": "auth != null && auth.uid === $uid && root.child('capital/members/' + auth.uid).exists()", ".write": false } },
        "at": { ".read": false }
      },
      "members": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": false } },
      "presence": {
        ".read": "auth != null && root.child('capital/members/' + auth.uid).exists()",
        "$uid": { "$sid": {
          ".write": "auth != null && auth.uid === $uid && root.child('capital/members/' + auth.uid).exists() && $sid.length <= 40",
          ".validate": "newData.hasChildren(['online', 'at']) && newData.child('online').isBoolean()",
          "online": {}, "at": {}, "$other": { ".validate": false }
        } }
      }
    }
  }
}
```
(저장소의 `database.rules.json` 은 CAPITAL 부분만 — 에뮬레이터 시험용. 배포 때 규칙은 올리지 않아요.)

## 3. 허용 이메일 (서버 함수용, 저장소에 두지 않음)
배포 때 `functions/.env` 파일에 한 줄: `CAPITAL_ALLOWED_EMAILS=준호@gmail.com,조안@gmail.com`
이 파일은 커밋하지 않아요(.gitignore). 배포를 맡기면 스레드가 물어보고 그 자리에서만 씁니다.

## 4. 서버 함수 배포 · 켜기 — 「배포」 승인 뒤 스레드가 함
- Cloud Functions 2개(`capital`, `capitalTick`)를 `asia-southeast1` 에 배포(`--only functions:capital` — 추억 부자 규칙 · 다른 것은 건드리지 않음). 상시 인스턴스 없음 · 최대 2개.
- 배포에는 Firebase 배포 권한이 있는 서비스 계정 키(GitHub 저장소 Secret)가 필요해요 — 그때 단계별로 안내.
- 배포 후 `assets/js/capital-config.js` 의 `enabled: true` 로 바꾸는 PR → 두 사람이 실제 로그인해서 확인(준호 담당).

## 구조 (개발용)
- `functions/index.js` 판정 서버 · `functions/capital-core.js` 규칙(자동 복사본) · `assets/js/capital-fb.js` 구독 어댑터 · `assets/js/capital-net.js` 방식 고르기
- 시험: `npx firebase emulators:exec --project demo-memoire --only auth,database,functions,tasks "node functions/test/capital-firebase.test.js"`
