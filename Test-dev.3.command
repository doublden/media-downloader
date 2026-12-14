#!/bin/bash
# Mac-only test. No SSH, application deployment or system trust changes.
set -euo pipefail
cd "$(dirname "$0")"
source scripts/runtime.sh
umask 077
mkdir -p .local
echo 'Cloudload dev.3 · Mac + iPhone · Остановка / Stop — Ctrl+C'
echo 'Открой на Mac / On Mac — http://127.0.0.1:8765/'
echo 'Оставь окно открытым. Код для iPhone вводи только в Cloudload.'
# Reuse a previously trusted certificate from this computer, without moving keys.
# If missing or expired, run Mac-only. Never silently generate a new trust root.
app="$PWD"
old="$PWD/../cloudload-0.2.0"
phone=
finish() {
  if [[ -n "$phone" ]]; then kill "$phone" 2>/dev/null || true; wait "$phone" 2>/dev/null || true; fi
}
trap finish EXIT
trap 'exit 130' INT TERM HUP
if [[ -d "$old/.local/tls" ]] && node --input-type=module - "$old" <<'JS'
import {tlsFiles,localIP} from './server/lan.mjs';
import {createSecureContext} from 'node:tls';
try { process.chdir(process.argv[2]); createSecureContext(tlsFiles(localIP('auto'))); }
catch { process.exit(1); }
JS
then
  (cd "$old"; exec node "$app/server/main.mjs" --lan-only auto) &
  phone=$!
else
  echo 'Без прежнего сертификата доступен только Mac / Mac only without a matching LAN certificate'
fi
if [[ -s .local/samples.txt ]]; then
  ./start.command --check
else
  ./start.command
fi
