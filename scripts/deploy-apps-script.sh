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
  clasp_run push --force
  version="$(clasp_run create-version "Record Memoire $RELEASE_SHA" --json | node -pe 'JSON.parse(require("node:fs").readFileSync(0,"utf8")).versionNumber')"
  [[ "$version" =~ ^[1-9][0-9]*$ && "$(active_version)" == "$previous" ]]
fi
attempted=true
clasp_run update-deployment "$APPS_SCRIPT_DEPLOYMENT_ID" --versionNumber "$version" --description "Record Memoire $RELEASE_SHA" >/dev/null
[[ "$(active_version)" == "$version" ]]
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
[[ "$healthy" == true ]]
printf 'previous=%s\nversion=%s\n' "$previous" "$version" >> "$GITHUB_OUTPUT"
printf 'Apps Script version %s → %s\n' "$previous" "$version" >> "$GITHUB_STEP_SUMMARY"
