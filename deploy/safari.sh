#!/bin/bash
# Upgrade the application of an existing public deployment. Preserve its access mode.
set -euo pipefail
umask 077
patch=$(pwd -P)
cd /opt/cloudload
[[ "$patch" == /opt/cloudload/update.* && "$(id -u)" == 0 ]]
exec 8>/run/cloudload-install.lock
flock -n 8 || { echo 'ERROR another deployment is active'; exit 1; }
[ "$(cat private/ipv4)" = "$1" ]
previous=$(readlink -f current)
[[ "$previous" == /opt/cloudload/release.* && -s "$previous/deploy/compose.yaml" ]]
[[ -f "$previous/deploy/public.enabled" ]] || { echo 'ERROR expected existing public deployment'; exit 1; }
echo 'STEP 1/3 Checking public release'
dc() { docker compose -p cloudload -f current/deploy/compose.yaml "$@"; }
dc config -q
release=$(mktemp -d /opt/cloudload/release.XXXXXXXX)
cp -a "$previous/." "$release/"
chmod 0755 "$release"
for file in package.json docs/{index.html,app.js,media.js,batch.js,export.js,cobalt.js,extra-media.js,links.js,sources.js,storage.js,strings.js,style.css,sw.js,manifest.webmanifest} docs/icons/{apple,192,512}.png server/{http,access,public,cobalt,gateway}.mjs deploy/{compose.yaml,certificate.sh,verify.mjs,run.mjs,audit.sh}; do
  install -m 0644 "$patch/$file" "$release/$file"
done
docker compose -p cloudload -f "$release/deploy/compose.yaml" config -q
grep -Fq "referrerPolicy: 'strict-origin'" "$release/docs/cobalt.js"
grep -Fq 'Cloudload 0.2.0 · dev.3' "$release/docs/index.html"
activate() { ln -s "$1" "next.$$"; mv -Tf "next.$$" current; }
rollback() {
  trap - ERR
  echo 'ERROR public checks failed, restoring previous release'
  activate "$previous"
  dc up -d --pull never --force-recreate
  exit 1
}
echo 'STEP 2/3 Starting Cloudload 0.2.0-dev.3'
activate "$release"
trap rollback ERR
dc up -d --pull never --force-recreate
for attempt in $(seq 1 30); do
  if dc exec -T web node deploy/verify.mjs >/dev/null 2>&1; then break; fi
  sleep 2
done
dc exec -T web node deploy/verify.mjs | grep -F 'CHECK HTTPS=ok public=ok'
dc exec -T web node -e "if(!require('node:fs').readFileSync('docs/index.html','utf8').includes('Cloudload 0.2.0 · dev.3')) process.exit(1)"
for path in links.js sources.js cobalt.js batch.js export.js extra-media.js storage.js app.js; do
  dc exec -T web node -e "require('node:fs').accessSync('docs/$path')"
done
trap - ERR
echo 'STEP 3/3 HTTPS verified'
echo "READY https://$1/"
