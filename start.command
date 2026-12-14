#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
source scripts/runtime.sh
umask 077
mkdir -p .local
pin=a636575b09de1fc55d9b8cd98cac88f5f2f16b42
api_pid=
web_pid=
compose=
cleanup() {
  trap - EXIT INT TERM HUP
  for pid in "$web_pid" "$api_pid"; do
    if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  done
  if [ -n "$compose" ]; then docker compose down; fi
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

probe=
if [ "${1:-}" = --probe ]; then probe=yes; shift; fi
check=
if [ "${1:-}" = --check ]; then check=yes; shift; fi
if [ "$#" -gt 0 ]; then
  if [ "$#" != 2 ] || [ "$1" != --lan ]; then echo "Usage: ./start.command [--probe] [--check] [--lan auto|192.168.1.10]"; exit 1; fi
  node server/lan.mjs "$2"
fi

# Optional local opt-outs. Public links are also checked by the gateway.
disabled="${CLOUDLOAD_DISABLED:-}"
export CLOUDLOAD_DISABLED="$disabled"

# Setting COBALT_API_URL explicitly selects an already running personal instance.
if [ -z "${COBALT_API_URL:-}" ]; then
  node server/check.mjs --free
  if command -v docker >/dev/null && docker compose version >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    docker compose up -d cobalt
    compose=yes
  else
    if [ ! -d .local/cobalt/.git ]; then
      git clone --filter=blob:none --no-checkout https://github.com/imputnet/cobalt.git .local/cobalt
      git -C .local/cobalt checkout --detach "$pin"
    fi
    if [ "$(git -C .local/cobalt rev-parse HEAD)" != "$pin" ] || ! git -C .local/cobalt diff --quiet HEAD -- api packages/version-info package.json pnpm-lock.yaml pnpm-workspace.yaml; then
      echo "Изменён исходный код Cobalt / Unexpected Cobalt source. Check .local/cobalt."; exit 1
    fi
    if [ ! -f ".local/installed-$pin-$(node -p process.versions.modules)" ] || [ ! -d .local/cobalt/api/node_modules/express ]; then
      echo "Установка Cobalt / Installing Cobalt 11.7.1…"
      (cd .local/cobalt && run_pnpm --filter '@imput/cobalt-api...' install --prod --frozen-lockfile)
      touch ".local/installed-$pin-$(node -p process.versions.modules)"
    fi
    (
      cd .local/cobalt/api
      exec env -i PATH="$PATH" HOME="$HOME" TMPDIR="${TMPDIR:-/tmp}" DOTENV_CONFIG_PATH=/dev/null \
        API_URL=http://127.0.0.1:9000/ API_PORT=9000 API_LISTEN_ADDRESS=127.0.0.1 \
        CORS_WILDCARD=0 CORS_URL=http://127.0.0.1:8765 TUNNEL_LIFESPAN=600 \
        DISABLED_SERVICES="$disabled" \
        node --no-node-snapshot src/cobalt.js
    ) &
    api_pid=$!
  fi
fi
node server/check.mjs
node server/main.mjs "$@" &
web_pid=$!
if [ -n "$probe" ]; then
  node scripts/probe.mjs || echo "YouTube probe failed"
fi
if [ -n "$check" ]; then
  node server/check.mjs --web
  ./check.command || echo "См. отчёт проверки / See test report"
fi
wait "$web_pid"
