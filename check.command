#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
source scripts/runtime.sh
umask 077
node scripts/live.mjs "$@"
