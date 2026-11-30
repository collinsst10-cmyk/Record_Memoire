#!/usr/bin/env bash
set -euo pipefail
: "${CLASP_CREDENTIALS:?Set the CLASP_CREDENTIALS repository secret}"
APPS_SCRIPT_ID="$(printf '%s' "${APPS_SCRIPT_ID:-}" | tr -d '[:space:]')"
APPS_SCRIPT_DEPLOYMENT_ID="$(printf '%s' "${APPS_SCRIPT_DEPLOYMENT_ID:-}" | tr -d '[:space:]')"
export APPS_SCRIPT_ID APPS_SCRIPT_DEPLOYMENT_ID
[[ "${APPS_SCRIPT_ID:-}" =~ ^[A-Za-z0-9_-]+$ ]]
[[ "${APPS_SCRIPT_DEPLOYMENT_ID:-}" =~ ^[A-Za-z0-9_-]+$ ]]
[[ "${RELEASE_SHA:-}" =~ ^[0-9a-f]{40}$ ]]
source_file="$(realpath "$1")"
helper="$(dirname "$source_file")/prepare-apps-script.mjs"
umask 077
work="$(mktemp -d)"
attempted=false
clasp_run() { clasp --auth "$work/.clasprc.json" "$@"; }
active_version() {
  clasp_run list-deployments --json | node -e '
    const row = JSON.parse(require("node:fs").readFileSync(0,"utf8")).find(d => d.deploymentId === process.env.APPS_SCRIPT_DEPLOYMENT_ID);
    if (!Number.isInteger(row?.versionNumber) || row.versionNumber < 1) process.exit(1);
    console.log(row.versionNumber);
  '
}
cleanup() {
  local status=$?
  trap - EXIT
  if [[ "$status" != 0 && "$attempted" == true ]]; then
    if ! clasp_run update-deployment "$APPS_SCRIPT_DEPLOYMENT_ID" --versionNumber "$previous" --description "Rollback to $previous" >/dev/null ||
       [[ "$(active_version)" != "$previous" ]]; then
      echo "::error::Restore version $previous on the existing Apps Script deployment."
    else
      echo "::warning::Restored Apps Script version $previous."
    fi
  fi
  cd /
  rm -rf -- "$work"
  exit "$status"
}
trap cleanup EXIT
printf '%s' "$CLASP_CREDENTIALS" > "$work/.clasprc.json"
unset CLASP_CREDENTIALS
cd "$work"
printf '{"scriptId":"%s"}\n' "$APPS_SCRIPT_ID" > .clasp.json
previous="$(active_version)"
[[ -z "${EXPECTED_VERSION:-}" || "$previous" == "$EXPECTED_VERSION" ]]
if [[ -n "${ROLLBACK_VERSION:-}" ]]; then
  [[ "$ROLLBACK_VERSION" =~ ^[1-9][0-9]*$ ]]
  version="$ROLLBACK_VERSION"
else
  clasp_run pull
  test -f appsscript.json
  node "$helper" "$source_file" "$RELEASE_SHA"
  # clasp 는 pull 직후 같은 초 안에 바뀐 파일을 「Script is already up to date」로 건너뛸 수 있음 → 수정 시각을 뒤로 밀고 올림
  for f in Code.gs Code.js; do [[ -f "$f" ]] && touch -d "now + 5 seconds" "$f"; done
  clasp_run push --force
  # 메시지가 아니라 실제 내용으로 확인: 새 폴더로 다시 받아 이번 커밋 SHA 가 들어 있는지 (아직 배포는 안 바꾼 상태라 실패해도 운영 영향 없음)
  verify="$(mktemp -d)"
  printf '{"scriptId":"%s"}\n' "$APPS_SCRIPT_ID" > "$verify/.clasp.json"
  (cd "$verify" && clasp --auth "$work/.clasprc.json" pull >/dev/null)
  if ! grep -q "$RELEASE_SHA" "$verify"/Code.*; then
    echo "::error::Apps Script 업로드 확인 실패 — 올린 코드에 $RELEASE_SHA 가 없음 (clasp push 가 건너뛰었을 수 있음)"
    exit 1
  fi
  rm -rf -- "$verify"
  version="$(clasp_run create-version "Record Memoire $RELEASE_SHA" --json | node -pe 'JSON.parse(require("node:fs").readFileSync(0,"utf8")).versionNumber')"
  [[ "$version" =~ ^[1-9][0-9]*$ && "$(active_version)" == "$previous" ]]
fi
attempted=true
# 새 버전을 기존 배포에 적용. 실패 이유가 로그에 남도록 출력을 버리지 않고, 일시적인 실패(방금 만든 버전이 아직 안 보임 등)는 몇 초 뒤 다시 시도
applied=false
for ((i=0;i<4;i++)); do
  if out="$(clasp_run update-deployment "$APPS_SCRIPT_DEPLOYMENT_ID" --versionNumber "$version" --description "Record Memoire $RELEASE_SHA" 2>&1)"; then
    applied=true
    break
  fi
  echo "::warning::update-deployment 실패 ($((i+1))/4): $(printf '%s' "$out" | tr '\n' ' ' | cut -c1-400)"
  sleep 5
done
if [[ "$applied" != true ]]; then
  echo "::error::새 버전 $version 을 배포에 적용하지 못함"
  exit 1
fi
# 적용 확인: 목록에 바로 반영되지 않을 수 있어 잠시 간격을 두고 다시 확인
now=""
for ((i=0;i<6;i++)); do
  now="$(active_version || true)"
  [[ "$now" == "$version" ]] && break
  sleep 5
done
if [[ "$now" != "$version" ]]; then
  echo "::error::배포의 버전이 $version 이 아님 (지금 ${now:-알 수 없음})"
  exit 1
fi
url="https://script.google.com/macros/s/$APPS_SCRIPT_DEPLOYMENT_ID/exec"
healthy=false
for ((i=0;i<8;i++)); do
  if curl --fail --silent --show-error --location --max-time 15 "$url" |
    node -e 'try {
      const response = JSON.parse(require("node:fs").readFileSync(0,"utf8"));
      if (response.ok !== true || (!process.env.ROLLBACK_VERSION && response.release !== process.env.RELEASE_SHA)) process.exit(1);
    } catch { process.exit(1); }'; then
    healthy=true
    break
  fi
  sleep 5
done
if [[ "$healthy" != true ]]; then
  echo "::error::운영 서버 응답 확인 실패 — 응답이 ok 가 아니거나 release 가 $RELEASE_SHA 가 아님"
  exit 1
fi
printf 'previous=%s\nversion=%s\n' "$previous" "$version" >> "$GITHUB_OUTPUT"
printf 'Apps Script version %s → %s\n' "$previous" "$version" >> "$GITHUB_STEP_SUMMARY"
