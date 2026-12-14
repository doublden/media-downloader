#!/bin/bash
# Local development only. No installation, system settings or deployment.
set -euo pipefail
cd "$(dirname "$0")"
source scripts/runtime.sh
umask 077
echo 'Cloudload dev.3 · Local sources · http://127.0.0.1:8767/ · Ctrl+C'
pin=a636575b09de1fc55d9b8cd98cac88f5f2f16b42
test -d .local/cobalt/api/node_modules/express || { echo 'Run start.command once first'; exit 1; }
test "$(git -C .local/cobalt rev-parse HEAD)" = "$pin"
git -C .local/cobalt diff --quiet HEAD -- api packages/version-info package.json pnpm-lock.yaml pnpm-workspace.yaml
export COBALT_API_URL=http://127.0.0.1:9001/
node --input-type=module - <<'JS'
import {createServer} from 'node:net';
for (const n of [8767,9001]) await new Promise((resolve,reject)=>{
 const server=createServer().once('error',reject);
 server.listen(n,'127.0.0.1',()=>server.close(resolve));
});
JS
api_pid=
web_pid=
cleanup() {
  trap - EXIT INT TERM HUP
  for p in "$web_pid" "$api_pid"; do
    if [[ -n "$p" ]]; then kill "$p" 2>/dev/null || true; wait "$p" 2>/dev/null || true; fi
  done
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP
(
  cd .local/cobalt/api
  exec env -i PATH="$PATH" HOME="$HOME" TMPDIR="${TMPDIR:-/tmp}" DOTENV_CONFIG_PATH=/dev/null \
    API_URL="$COBALT_API_URL" API_PORT=9001 API_LISTEN_ADDRESS=127.0.0.1 \
    CORS_WILDCARD=0 CORS_URL=http://127.0.0.1:8767 TUNNEL_LIFESPAN=600 \
    node --no-node-snapshot src/cobalt.js
) &
api_pid=$!
node server/check.mjs
node --watch scripts/preview.mjs &
web_pid=$!
wait "$web_pid"
