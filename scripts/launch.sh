#!/usr/bin/env bash
set -euo pipefail
cd "/home/yassir/Projects/xbox-disc-player"
exec "./node_modules/.bin/electron" "." --ozone-platform-hint=auto "$@"
