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

## 4. 대전 신청 푸시 알림 (무료 · 데이터베이스 규칙 변경 없음, 2026-12-19)
상대가 대전을 신청하거나 내 신청을 수락하면, 사이트를 닫았거나 휴대폰이 잠겨 있어도 휴대폰 알림이 와요.
Firebase Cloud Messaging(무료)으로 보내고, 보내는 일은 Apps Script 서버가 해요. 결제 · Blaze 필요 없음. 1절 규칙은 그대로 둬요.

**A. 웹 푸시 공개 키** — Firebase 콘솔 › ⚙ 프로젝트 설정 › **클라우드 메시징** 탭
1. 맨 위 「Firebase Cloud Messaging API(V1)」가 **사용 설정됨** 인지 확인(꺼져 있으면 ⋮ 에서 켬).
2. 아래 **웹 구성 › 웹 푸시 인증서 › 키 쌍 생성** → 생긴 긴 「키 쌍」 글자(공개 키)를 복사.

**B. 서비스 계정 비공개 키** — 같은 프로젝트 설정 › **서비스 계정** 탭 › Firebase Admin SDK › **새 비공개 키 생성** → JSON 파일이 내려받아짐.
메모장으로 열어 `{` 부터 `}` 까지 **전체** 를 복사(이 파일은 비밀 — 저장소 · 채팅에 올리지 말 것).

**C. Apps Script 스크립트 속성** — script.google.com 「Record JJ 서버」 › ⚙ 프로젝트 설정 › 스크립트 속성 › 속성 추가 두 개
- `CAPITAL_PUSH_KEY` = A 에서 복사한 공개 키
- `CAPITAL_PUSH_SA` = B 에서 복사한 JSON 전체

**D. 기기마다 한 번 켜기**
- 아이폰 · 아이패드(iOS 16.4 이상): Safari 로 사이트 → 공유 → **홈 화면에 추가** → 홈 화면의 Record JJ 아이콘으로 열기 → 로그인 → PLAY › **대전 알림** › 알림 켜기 › 허용 (Safari 탭에서는 알림이 안 돼요)
- 안드로이드 · PC: 크롬에서 PLAY › 대전 알림 › 알림 켜기 › 허용
- 켠 뒤 **시험 알림 보내기** 로 확인. 안 오면 휴대폰 설정 › 알림 › Record JJ(또는 크롬)를 확인.

구조: 서버 `capPushApi_`(info · add · remove · test) · `capPushNotice_`(방 상태 전후 비교) · `capPushSend_`(FCM HTTP v1, 서비스 계정 OAuth) — 기기 토큰은 스크립트 속성 `capPush`(한 사람 4대). 화면 `assets/js/capital-push.js`, 서비스 워커 `assets/capital-push-sw.js`.

## 무료 사용량 (Spark)
동시 연결 100 · 저장 1GB · 내려받기 월 10GB — 두 사람이 매일 몇 판 해도 월 수십 MB 수준이라 한참 아래예요.
한도를 넘으면 그 달은 멈출 뿐 요금이 나가지 않아요(결제 수단이 없음). 카드 그림은 GitHub Pages 에서 받으므로 Firebase 와 무관해요.

## 구조 (개발용)
- 판정 `apps-script/Code.gs` 의 `capital_`(규칙 `capital-core.js` 자동 복사본) → `capitalPush_` 가 RTDB REST 에 한 번에 PATCH
- 받기 `assets/js/capital-fb.js` · 방식 고르기 `assets/js/capital-net.js` · 켜기 `assets/js/capital-config.js`
- 마감: 무료에는 서버 타이머가 없어, 방어 창 마감 시각이 되면 두 기기가 `tick` 을 보냄. 판정은 저장된 시각 기준이라 둘 다 꺼져 있어도 다음 요청 때 같은 결과.
- 시험: `cd tests/capital-live && npm install` 뒤 `npx firebase emulators:exec --project demo-memoire --only auth,database "node tests/capital-live/capital-live.test.js"` (LAG=700 이면 Apps Script 왕복 지연 흉내)
- 브라우저 시험: `node tests/capital-live/apps-script-mock.js 8790` + 에뮬레이터 → `http://localhost:8765/?preview&fbemu=8790&as=0` · `as=1` 두 탭
