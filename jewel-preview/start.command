#!/bin/sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Install Node.js 22+ from nodejs.org and retry."; exit 1; }
exec node server.cjs
