#!/bin/bash
# Switch only the existing Cloudload instance to public access.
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
echo 'STEP 1/3 Checking current release'
dc() { docker compose -p cloudload -f current/deploy/compose.yaml "$@"; }
dc config -q
release=$(mktemp -d /opt/cloudload/release.XXXXXXXX)
cp -a "$previous/." "$release/"
chmod 0755 "$release"
for file in server/public.mjs server/http.mjs deploy/run.mjs deploy/verify.mjs; do
  install -m 0644 "$patch/$file" "$release/$file"
done
touch "$release/deploy/public.enabled"
activate() { ln -s "$1" "next.$$"; mv -Tf "next.$$" current; }
rollback() {
  trap - ERR
  echo 'ERROR public checks failed, restoring previous release'
  activate "$previous"
  dc up -d --pull never --force-recreate
  exit 1
}
echo 'STEP 2/3 Starting public Cloudload'
activate "$release"
trap rollback ERR
dc up -d --pull never --force-recreate
for attempt in $(seq 1 30); do
  if dc exec -T web node deploy/verify.mjs >/dev/null 2>&1; then break; fi
  sleep 2
done
dc exec -T web node deploy/verify.mjs | grep -F 'CHECK HTTPS=ok public=ok'
trap - ERR
echo 'STEP 3/3 HTTPS verified'
echo "READY https://$1/"
