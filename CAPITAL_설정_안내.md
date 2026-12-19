# MÉMOIRE CAPITAL — 실시간 켜기 안내 (무료 · Spark 요금제 그대로)

결제 등록 · Blaze 전환 · Cloud Functions 가 **필요 없어요** (사용자 결정 2026-12-19 「무료로 가능하게」).
판정은 지금처럼 Apps Script 서버가 하고, 결과만 추억 부자와 **같은 Firebase 프로젝트**의 무료 Realtime Database 에 써 줘요.
두 기기는 그걸 구독으로 받아서 경기 중 폴링이 없어요. 아래 1~3을 하기 전까지는 지금처럼 Apps Script 폴링(1~1.5초)으로 동작해요.

추억 부자 안내(`게임_설정_안내.md`)의 1~4번(프로젝트 · Realtime Database 싱가포르 · Google 로그인 · 웹 앱 설정값)은 이미 끝난 상태라고 보고 적었어요.

## 1. Realtime Database 규칙 (추억 부자 규칙과 합친 전체)
**빌드 › Realtime Database › 규칙** 에 아래를 붙여 넣고, `준호@gmail.com` · `조안@gmail.com` 을 모두을 실제 주소(소문자)로 바꾼 뒤 **게시**.
`priv` · `presence` 쪽은 주소의 점(.)을 쉼표(,)로 바꿔 적어요 (예: `junho.kim@gmail.com` → `junho,kim@gmail,com`).

```json
{
  "rules": {
    "memoire-game": {
      ".read":  "auth != null && auth.token.email_verified == true && (auth.token.email == '준호@gmail.com' || auth.token.email == '조안@gmail.com')",
      ".write": "auth != null && auth.token.email_verified == true && (auth.token.email == '준호@gmail.com' || auth.token.email == '조안@gmail.com')"
    },
    "capital": {
      "game": {
        "pub":    { ".read": "auth != null && auth.token.email_verified == true && (auth.token.email.toLowerCase() == '준호@gmail.com' || auth.token.email.toLowerCase() == '조안@gmail.com')", ".write": false },
        "events": { ".read": "auth != null && auth.token.email_verified == true && (auth.token.email.toLowerCase() == '준호@gmail.com' || auth.token.email.toLowerCase() == '조안@gmail.com')", ".write": false },
        "priv": { "$k": { ".read": "auth != null && auth.token.email_verified == true && auth.token.email.toLowerCase().replace('.', ',') == $k && ($k == '준호@gmail,com' || $k == '조안@gmail,com')", ".write": false } },
        "at": { ".read": false, ".write": false }
      },
      "presence": {
        ".read": "auth != null && auth.token.email_verified == true && (auth.token.email.toLowerCase() == '준호@gmail.com' || auth.token.email.toLowerCase() == '조안@gmail.com')",
        "$k": { "$sid": {
          ".write": "auth != null && auth.token.email_verified == true && auth.token.email.toLowerCase().replace('.', ',') == $k && ($k == '준호@gmail,com' || $k == '조안@gmail,com') && $sid.length <= 40",
          ".validate": "newData.hasChildren(['online', 'at']) && newData.child('online').isBoolean()",
          "online": {}, "at": {}, "$other": { ".validate": false }
        } }
      },
      "voice": {
        ".read": "auth != null && auth.token.email_verified == true && (auth.token.email.toLowerCase() == '준호@gmail.com' || auth.token.email.toLowerCase() == '조안@gmail.com')",
        "on": { "$k": {
          ".write": "auth != null && auth.token.email_verified == true && auth.token.email.toLowerCase().replace('.', ',') == $k && ($k == '준호@gmail,com' || $k == '조안@gmail,com')",
          ".validate": "newData.hasChildren(['sid', 'at']) && newData.child('sid').isString() && newData.child('sid').val().length <= 40",
          "sid": {}, "at": {}, "$other": { ".validate": false }
        } },
        "sig": { "$call": {
          ".write": "auth != null && auth.token.email_verified == true && (auth.token.email.toLowerCase() == '준호@gmail.com' || auth.token.email.toLowerCase() == '조안@gmail.com') && $call.length <= 120",
          "offer": { ".validate": "newData.child('sdp').isString() && newData.child('sdp').val().length < 20000" },
          "answer": { ".validate": "newData.child('sdp').isString() && newData.child('sdp').val().length < 20000" },
          "$other": { ".validate": false }
        } }
      }
    }
  }
}
```
게임 상태(`capital/game`)는 아무 기기도 쓸 수 없어요. `capital/voice` 는 경기 중 음성대화의 연결 신호(누가 켰는지 · 접속 제안/응답)만 — 소리는 두 기기 사이로만 오가고 저장되지 않아요(v6.0.4, 무료 STUN 만 · 중계 서버 없음 → LTE 등 막힌 망에서는 안 이어질 수 있음). 서버(Apps Script)만 데이터베이스 비밀값으로 써요.
저장소의 `database.rules.json` 은 같은 CAPITAL 규칙에 시험용 주소(test.local)를 넣은 것이고, 에뮬레이터 시험에만 써요.

## 2. 데이터베이스 비밀값 → Apps Script 스크립트 속성 (저장소 · 화면에 두지 않음)
1. Firebase 콘솔 › ⚙ **프로젝트 설정** › **서비스 계정** › **데이터베이스 비밀번호(Database secrets)** › 표시 → 복사
2. script.google.com 「Record JJ 서버」 › ⚙ **프로젝트 설정** › **스크립트 속성** › 속성 추가 두 개
   - `CAPITAL_FB_URL` = `https://memoire-f8872-default-rtdb.asia-southeast1.firebasedatabase.app` (Realtime Database 화면 맨 위 주소)
   - `CAPITAL_FB_SECRET` = 1에서 복사한 값
3. 이 값이 없거나 틀리면 서버는 Firebase 에 쓰지 않고, 화면은 저절로 예전 폴링 방식으로 돌아가요(게임은 그대로 됨).

## 3. 켜기 — 「배포」 승인 뒤 스레드가 함
- Code.gs 서버 반영(배포 워크플로) + `assets/js/capital-config.js` 의 `enabled: true`.
- 두 사람이 실제 로그인해서 확인(준호 담당).

## 무료 사용량 (Spark)
동시 연결 100 · 저장 1GB · 내려받기 월 10GB — 두 사람이 매일 몇 판 해도 월 수십 MB 수준이라 한참 아래예요.
한도를 넘으면 그 달은 멈출 뿐 요금이 나가지 않아요(결제 수단이 없음). 카드 그림은 GitHub Pages 에서 받으므로 Firebase 와 무관해요.

## 구조 (개발용)
- 판정 `apps-script/Code.gs` 의 `capital_`(규칙 `capital-core.js` 자동 복사본) → `capitalPush_` 가 RTDB REST 에 한 번에 PATCH
- 받기 `assets/js/capital-fb.js` · 방식 고르기 `assets/js/capital-net.js` · 켜기 `assets/js/capital-config.js`
- 마감: 무료에는 서버 타이머가 없어, 방어 창 마감 시각이 되면 두 기기가 `tick` 을 보냄. 판정은 저장된 시각 기준이라 둘 다 꺼져 있어도 다음 요청 때 같은 결과.
- 시험: `cd tests/capital-live && npm install` 뒤 `npx firebase emulators:exec --project demo-memoire --only auth,database "node tests/capital-live/capital-live.test.js"` (LAG=700 이면 Apps Script 왕복 지연 흉내)
- 브라우저 시험: `node tests/capital-live/apps-script-mock.js 8790` + 에뮬레이터 → `http://localhost:8765/?preview&fbemu=8790&as=0` · `as=1` 두 탭
