#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
source scripts/runtime.sh
umask 077
host="${1:-auto}"
echo "Cloudload · запуск Wi-Fi для iPhone / Starting iPhone Wi-Fi mode"
if ! node --input-type=module -e '
  import { endpoint, inspect } from "./server/cobalt.mjs";
  try { await inspect(endpoint()); }
  catch (err) {
    if (err.cause?.code === "ECONNREFUSED") process.exit(1);
    console.error(err.message);
    process.exit(2);
  }
'; then
  echo "Запускаю оба сервиса / Starting both services"
  exec ./start.command --lan "$host"
fi
node server/lan.mjs "$host"
echo "Оставь это окно открытым / Keep this window open · Ctrl+C ⏹"
exec node server/main.mjs --lan-only "$host"
