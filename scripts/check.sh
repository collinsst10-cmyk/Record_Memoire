#!/usr/bin/env bash
# PR 자동 검증 (GitHub Actions 「Check」 에서 실행, 로컬에서도 node 가 있으면 실행 가능)
#   bash scripts/check.sh [기준 브랜치 커밋]
# 실패하면 0 이 아닌 값으로 끝나고, 브랜치 보호 규칙에 의해 병합 · 배포가 막힘
set -uo pipefail
base="${1:-origin/main}"
fail=0
err() { echo "::error::$*"; fail=1; }

# 1) JavaScript 문법
for f in $(git ls-files 'assets/js/*.js' 'assets/js/**/*.js'); do
  node --check "$f" 2>/tmp/err.txt || err "문법 오류: $f $(head -3 /tmp/err.txt | tr '\n' ' ')"
done

# 2) Apps Script 문법 + 실제 이메일 · 클라이언트 ID 가 들어가지 않았는지 (CONFIG 는 예시 값이어야 함)
cp apps-script/Code.gs /tmp/Code.js && node --check /tmp/Code.js 2>/tmp/err.txt || err "Code.gs 문법 오류 $(head -3 /tmp/err.txt | tr '\n' ' ')"
config="$(awk '/^const CONFIG = \{/,/^\};/' apps-script/Code.gs)"
grep -q "PASTE_CLIENT_ID_HERE" <<<"$config" || err "Code.gs CONFIG 의 CLIENT_ID 가 예시 값이 아님 (실제 값은 Apps Script 편집기에만)"
grep -Eo "'[^']+@[^']+'" <<<"$config" | grep -vq "@example.com'" && err "Code.gs CONFIG 에 실제 이메일이 있음"

# 3) index.html 이 불러오는 파일이 실제로 있는지
for p in $(grep -Eo '(src|href)="assets/[^"]+"' index.html | sed -E 's/^(src|href)="//; s/"$//; s/\?.*$//'); do
  [[ -f "$p" ]] || err "index.html 이 없는 파일을 불러옴: $p"
done

# 4) 캐시 버전: 바뀐 JS/CSS 는 index.html 의 ?v= 도 바뀌어야 함 (base 와 비교)
if git rev-parse --verify -q "$base" >/dev/null; then
  for f in $(git diff --name-only "$base"...HEAD -- 'assets/js' 'assets/css'); do
    [[ -f "$f" ]] || continue
    grep -q "\"$f" index.html || continue                     # index.html 에서 직접 부르지 않는 파일은 제외
    old="$(git show "$base:index.html" 2>/dev/null | grep -Eo "\"$f(\?v=[^\"]*)?\"" || true)"
    new="$(grep -Eo "\"$f(\?v=[^\"]*)?\"" index.html || true)"
    [[ -n "$old" && "$old" == "$new" ]] && err "$f 를 고쳤는데 index.html 의 ?v= 가 그대로 (브라우저 캐시)"
  done
fi

# 5) 워크플로 YAML 형식
python3 - <<'PY' || fail=1
import glob, sys, yaml
for f in glob.glob('.github/workflows/*.yml'):
    try: yaml.safe_load(open(f, encoding='utf-8'))
    except Exception as e: print(f"::error::워크플로 형식 오류: {f} {e}"); sys.exit(1)
PY

# 6) 기존 데이터 호환: 신혼여행 시트 최초 자료 구조와 경비 합계 (시트 총계 15,844,197원)
node - <<'JS' || fail=1
const fs = require("fs"), vm = require("vm");
const ctx = { window: {} }; ctx.window.JJ = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync("assets/js/travel-seed.js", "utf8").replace("window.JJ = window.JJ || {};", "var JJ = window.JJ;"), ctx);
const t = ctx.window.JJ.travelSeed.honeymoon();
const sum = t.items.budget.reduce((s, x) => s + x.estimate, 0);
const ids = Object.values(t.items).flat().map((x) => x.id);
const bad = [];
if (sum !== t.info.sheetTotals.total) bad.push(`경비 합계 ${sum} ≠ 시트 총계 ${t.info.sheetTotals.total}`);
if (new Set(ids).size !== ids.length) bad.push("최초 자료에 중복 id");
if (ids.some((id) => !/^[\w-]{1,60}$/.test(id))) bad.push("서버가 받지 않는 id 형식");
if (t.items.days.length !== 14) bad.push("일정 14일이 아님");
if (bad.length) { bad.forEach((b) => console.log("::error::" + b)); process.exit(1); }
JS

# 7) MÉMOIRE CAPITAL: 서버(Code.gs) 안 규칙 엔진 복사본이 원본과 같은지 + 규칙 시험(가짜 시계)
node scripts/sync-capital.mjs --check || err "Code.gs 의 MÉMOIRE CAPITAL 엔진 복사본이 원본과 다름 (node scripts/sync-capital.mjs)"
node scripts/test-capital.js >/tmp/capital.txt 2>&1 || err "MÉMOIRE CAPITAL 시험 실패 $(tail -5 /tmp/capital.txt | tr '\n' ' ')"
node functions/test/judge.test.js >/tmp/capital-fn.txt 2>&1 || err "MÉMOIRE CAPITAL 유료 판정(functions) 시험 실패 $(tail -5 /tmp/capital-fn.txt | tr '\n' ' ')"
node --check functions/index.js || err "functions/index.js 문법 오류"

# 8) 조안이네 농장: 규칙 · 두 휴대폰 잇기
node scripts/test-farm.js >/tmp/farm.txt 2>&1 || err "농장 규칙 시험 실패 $(tail -5 /tmp/farm.txt | tr '\n' ' ')"
node scripts/test-farm-sync.js >/tmp/farm.txt 2>&1 || err "농장 두 휴대폰 잇기 시험 실패 $(tail -5 /tmp/farm.txt | tr '\n' ' ')"
node scripts/test-capital-watch.js >/tmp/watch.txt 2>&1 || err "캐피탈 딜 알림 구독 시험 실패 $(tail -5 /tmp/watch.txt | tr '\n' ' ')"
node scripts/test-game-boot.js >/tmp/farm.txt 2>&1 || err "게임 서버 연결 시험 실패 $(tail -5 /tmp/farm.txt | tr '\n' ' ')"
node scripts/test-jewel.js >/tmp/jewel.txt 2>&1 || err "주얼 컬렉터 규칙 시험 실패 $(tail -5 /tmp/jewel.txt | tr '\n' ' ')"

# 9) 조안코안 AI 추천 도안: 치수 · 게이지마다 코 수 계산, 칸 그림 자료
node scripts/test-knit-ai.js >/tmp/knit-ai.txt 2>&1 || err "AI 추천 도안 시험 실패 $(tail -5 /tmp/knit-ai.txt | tr '\n' ' ')"

# 9-1) 접속: 추억 + 설정 한 번에 받기, 지난번 기록 위에 고친 것 얹기
node scripts/test-boot.js >/tmp/boot.txt 2>&1 || err "접속 시험 실패 $(tail -5 /tmp/boot.txt | tr '\n' ' ')"

# 10) C. STUDIO 일정 연동: 연결 키 · 고른 일정만 · 겹침 막기
node scripts/test-studio-link.js >/tmp/studio.txt 2>&1 || err "C. STUDIO 연동 시험 실패 $(tail -5 /tmp/studio.txt | tr '\n' ' ')"

# 11) 가족 전통: 서버 저장 · 권한 · 사진 정리, 내려받는 사본의 위치 정보 비우기 · 묶음 파일
node scripts/test-tradition.js >/tmp/tradition.txt 2>&1 || err "가족 전통 시험 실패 $(tail -5 /tmp/tradition.txt | tr '\n' ' ')"

# 우리 사이: 문항 · 유형 계산과 서버 저장
node scripts/test-us.js >/tmp/us.txt 2>&1 || err "우리 사이 시험 실패 $(tail -5 /tmp/us.txt | tr '\n' ' ')"

# 12) CREW MARBLE: 규칙 · 방 판정 · 서버 복사본
for f in assets/marble/js/*.js functions/marble/*.js; do node --check "$f" 2>/tmp/err.txt || err "문법 오류: $f $(head -3 /tmp/err.txt | tr '\n' ' ')"; done
node scripts/sync-marble.mjs --check || err "functions/marble 의 규칙 복사본이 원본과 다름 (node scripts/sync-marble.mjs)"
node scripts/test-marble.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 규칙 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-crew.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 캐릭터 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-team.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 팀전 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-value.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 부동산 값 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-chance.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 찬스카드 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-maps.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 맵 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-horror.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 공포맵 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-com.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 컴퓨터 시험 실패 $(tail -12 /tmp/marble.txt | tr '\n' ' ')"
node scripts/test-marble-news.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 업데이트 소식 시험 실패 $(grep -m1 AssertionError /tmp/marble.txt)"
if git rev-parse --verify -q "$base" >/dev/null && ! git diff --quiet "$base"...HEAD -- assets/marble/js assets/marble/css && git diff --quiet "$base"...HEAD -- assets/marble/js/news.js; then echo "::warning::CREW MARBLE 을 고쳤는데 업데이트 소식(assets/marble/js/news.js)이 그대로임 — 하는 사람이 느끼는 변화면 한 줄 추가"; fi
node functions/test/marble.test.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 방 판정 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"
node functions/test/marble-voice.test.js >/tmp/marble.txt 2>&1 || err "CREW MARBLE 팀 음성 허락 시험 실패 $(tail -5 /tmp/marble.txt | tr '\n' ' ')"

# 13) 심야 승강기: 문법
for f in assets/elevator/js/*.js; do node --check "$f" 2>/tmp/err.txt || err "문법 오류: $f $(head -3 /tmp/err.txt | tr '\n' ' ')"; done
node functions/test/elevator-rules.test.js >/tmp/ev.txt 2>&1 || err "심야 승강기 규칙 시험 실패 $(tail -5 /tmp/ev.txt | tr '\n' ' ')"
python3 scripts/elevator/release.py --check || err "심야 승강기 소리 묶음이 지금 소리와 다름 (python3 scripts/elevator/release.py)"

[[ $fail == 0 ]] && echo "검증 통과" || echo "검증 실패"
exit $fail
