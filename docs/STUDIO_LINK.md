# Record Mémoire ↔ C. STUDIO 일정 연동 규격

C. STUDIO 쪽에서 이대로 만들면 이어집니다. Memoire 쪽은 만들어 둠(v6.15.0, `apps-script/Code.gs` 의 `studioSync_`, 시험 `scripts/test-studio-link.js`).

## 정한 것
- Memoire 일정은 **모두** C. STUDIO 달력에 보임. C. STUDIO 에서는 보기만 하고, 수정은 Memoire 에서.
- C. STUDIO 일정은 **고른 것만** Memoire 에 보임. 기본은 「보내지 않음」. Memoire 에서는 보기만 함.
- Memoire 는 조안이도 봄. C. STUDIO 는 제목 · 날짜 · 시간 · 장소만 보내고, 메모 · 작업공간 · 학생 정보는 보내지 않음(보내도 서버가 버림).

## 부르는 법
- 주소: Memoire `assets/js/cloud-config.js` 의 `scriptUrl` (공개돼도 되는 주소)
- `POST`, 본문은 JSON 글자. **`Content-Type` 머리글을 직접 넣지 않음**(기본 text/plain 이어야 브라우저 사전 확인 없이 닿음)
- C. STUDIO 의 `connect-src` 에 `https://script.google.com https://script.googleusercontent.com` 을 추가해야 함(2026-12-23 기준 막혀 있음)

```js
const res = await fetch(SCRIPT_URL, { method: "POST", body: JSON.stringify({
  action: "studioSync",
  key: "ms_…",                      // Memoire 관리자 › C. STUDIO 연동 에서 만든 키
  payload: { events: [/* 고른 일정 전체 */] },   // 읽기만 할 때는 events 를 빼고 {}
}) });
const data = await res.json();
```

## 인증
- 선생님이 Memoire 에서 키를 만들어 C. STUDIO 설정의 「Memoire 연동」 칸에 한 번 붙여 넣음.
- 키는 **코드에 넣지 말고** 로그인한 본인만 읽는 Firestore 자리(`users/{uid}/…`)에 저장. 이 키로는 일정 연동만 되고 다른 자료는 못 봄.
- 키를 다시 만들면 예전 키는 바로 못 씀.

## 보내는 일정 (C. STUDIO → Memoire)
| 칸 | 모양 | C. STUDIO 의 `S.items`(kind `event`) |
| --- | --- | --- |
| `id` | 영문 · 숫자 · `_` · `-` 36자까지, 바뀌지 않는 값 | `id` |
| `title` | 40자까지 | `title` |
| `date` | `YYYY-MM-DD` | `date` |
| `end` | 끝나는 날 `YYYY-MM-DD` (선택) | 없음 — `S.items` 의 `end` 는 끝나는 **시각**이라 여기 넣지 말 것 |
| `time` · `endTime` | `HH:MM`, 종일이면 `""` | `time` · `end` |
| `place` | 40자까지 (선택) | `place` |
| `who` | `p1` 준호 · `p2` 조안 · `both` (선택, 없으면 키를 만들 때 고른 값) | |

- `events` 는 바뀐 것만이 아니라 **지금 고른 일정 전체**(200개까지). 서버가 통째로 바꾸므로 추가 · 수정 · 삭제 · 고르기 해제가 한 번에 처리되고, 여러 번 보내도 겹치지 않음.
- `events: []` 는 「모두 내리기」. **클라우드 자료를 다 불러온 뒤에만** 보낼 것(불러오기 전 빈 목록을 보내면 잠시 사라짐).

## 받는 답
```json
{ "ok": true,
  "events": [{ "id": "e…", "title": "", "date": "", "end": "", "time": "", "endTime": "", "who": "both", "place": "", "memo": "" }],
  "shared": ["지금 Memoire 에 보이는 C. STUDIO 일정 id"],
  "at": "ISO 시각" }
```
- `events` 는 Memoire 일정 전체(`end` 는 끝나는 날). C. STUDIO 에서 보낸 일정은 들어 있지 않으므로 되돌아와 겹치는 일이 없음.
- **`S.items` 에 섞어 저장하지 말고** 받은 목록을 따로 두고 받을 때마다 통째로 바꿈 — 수정 · 삭제가 저절로 맞음. 다시 Memoire 로 보내지 않음.
- 실패: `{ "ok": false, "code": "studio_key" | "bad_request" | "server_error", "error": "안내 글" }`. `studio_key` 면 키를 다시 붙여 넣으라고 안내하고, 실패했을 때는 전에 받은 목록을 그대로 보여 줌.

## 부르는 때
- 앱을 열고 자료를 다 불러온 뒤, 화면으로 돌아왔을 때(30초 안에는 건너뜀), 고른 일정을 바꾼 뒤(2초쯤 모아서). 응답은 1~3초 걸리므로 화면을 기다리게 하지 말 것.

## C. STUDIO 화면에서 만들 것
1. 설정 › Memoire 연동: 키 붙여 넣기 · 연결 확인 · 연결 끊기(먼저 `events: []` 를 보내고 키를 지움)
2. 일정 등록 · 수정: 「Memoire에도 보이기」 스위치. 기본 꺼짐, 예: `S.items[].memoire = true`. 상담처럼 학생 이름이 든 일정은 켜기 전에 「조안이도 봐요」 안내
3. 달력 · HOME: Memoire 일정을 다른 색으로 보여 주고 숨기기 스위치. 교실 화면에 띄우는 곳에는 Memoire 일정을 넣지 말 것
