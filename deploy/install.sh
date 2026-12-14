#!/bin/bash
# Ubuntu 24.04, dedicated Cloudload host. Run inside a newly uploaded release.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
ip=$1
shift
release=$(pwd -P)
root=/opt/cloudload
[[ "$release" == "$root"/release.* && "$(id -u)" == 0 ]] || exit 2
exec 8>/run/cloudload-install.lock
flock -n 8 || { echo 'ERROR another deploy is active'; exit 1; }
. /etc/os-release
[[ "$ID" == ubuntu && "$VERSION_ID" == 24.04 ]] || { echo 'ERROR expected Ubuntu 24.04'; exit 2; }
ip -4 -o addr show | awk '{print $4}' | cut -d/ -f1 | grep -Fxq "$ip" ||
  { echo 'ERROR wrong VPS address'; exit 2; }
if [ ! -e "$root/current" ] && ss -Hlt '( sport = :443 or sport = :80 )' | grep -q .; then
  echo 'ERROR ports 80 or 443 already in use'
  exit 2
fi
[ ! -e "$root/current" ] || [ -L "$root/current" ] || exit 2
echo 'STEP 1/4 Ubuntu + Docker Compose'
if ! docker compose version >/dev/null 2>&1; then
  apt-get -o Acquire::Retries=3 update -qq
  apt-get -o Acquire::Retries=3 install -y -qq --no-install-recommends docker.io docker-compose-v2 ca-certificates openssl curl
fi
systemctl enable --now docker
docker compose version
chmod 755 "$release"
chmod -R a+rX docs server deploy
chmod 644 package.json
cd "$root"
install -d -m 0700 acme
install -d -o root -g 1000 -m 0750 private
umask 077
printf '%s\n' "$ip" >private/ipv4
if [ ! -s private/code ]; then openssl rand -hex 12 >private/code; fi
chown root:1000 private/code private/ipv4
chmod 640 private/code private/ipv4
echo 'STEP 2/4 Cloudload + Cobalt images'
compose() { docker compose -p cloudload -f current/deploy/compose.yaml "$@"; }
docker compose -p cloudload -f "$release/deploy/compose.yaml" config -q
docker pull --quiet node:24-alpine
docker pull --quiet ghcr.io/imputnet/cobalt:11
docker pull --quiet certbot/certbot:latest
# Link to the exact upstream revision when the official image identifies it.
commit=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' ghcr.io/imputnet/cobalt:11)
if [[ "$commit" =~ ^[0-9a-f]{40}$ ]]; then
  sed -Ei "s#imputnet/cobalt/tree/[a-f0-9]{40}/api#imputnet/cobalt/tree/$commit/api#" "$release/docs/index.html"
else
  sed -Ei 's#imputnet/cobalt/tree/[a-f0-9]{40}/api#imputnet/cobalt#' "$release/docs/index.html"
fi
echo 'STEP 3/4 HTTPS'
bash "$release/deploy/certificate.sh"
previous=$(readlink current || true)
# Keep the owner-selected mode across routine updates. Fresh installations stay private.
if [ -f current/deploy/public.enabled ]; then touch "$release/deploy/public.enabled"; fi
activate() { ln -s "$1" "next.$$"; mv -Tf "next.$$" current; }
rollback() {
  trap - ERR
  echo 'ERROR release failed'
  compose ps || true
  compose down --timeout 5 || true
  if [ -n "$previous" ]; then
    activate "$previous"
    compose up -d || true
  else
    unlink current
  fi
  exit 1
}
activate "$release"
trap rollback ERR
compose up -d --force-recreate
for attempt in $(seq 1 30); do
  if compose exec -T web node deploy/verify.mjs >/dev/null 2>&1; then break; fi
  sleep 2
done
compose exec -T web node deploy/verify.mjs
cat >/etc/systemd/system/cloudload-certificate.service <<'UNIT'
[Unit]
Description=Renew Cloudload IP certificate
After=docker.service network-online.target
Requires=docker.service
[Service]
Type=oneshot
ExecStart=/bin/bash /opt/cloudload/current/deploy/certificate.sh
UNIT
cat >/etc/systemd/system/cloudload-certificate.timer <<'UNIT'
[Unit]
Description=Check Cloudload certificate twice a day
[Timer]
OnCalendar=*-*-* 02,14:15:00
RandomizedDelaySec=30m
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now cloudload-certificate.timer
systemctl is-active --quiet cloudload-certificate.timer
trap - ERR
echo "READY https://$ip/"
if [ -f current/deploy/public.enabled ]; then
  echo 'CHECK access=public'
else
  printf 'Код входа / Access code   '
sed -E 's/(....)(....)(....)(....)(....)(....)/\1-\2-\3-\4-\5-\6/' private/code
fi
echo 'STEP 4/4 Check build'
compose exec -T web node deploy/verify.mjs
if (( $# > 0 )); then compose exec -T web node deploy/verify.mjs --media "$@" || echo 'ERROR media check incomplete'; fi
echo "READY https://$ip/"
