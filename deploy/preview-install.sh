#!/bin/bash
# One-time root setup. Mount bootstrap scripts read-only from a reviewed checkout.
set -euo pipefail
umask 077
[[ "$(id -u)" == 0 ]] || { echo 'Administrator access is required for installation' >&2; exit 2; }
dir=$(dirname "$(readlink -f "$0")")
root=/opt/cloudload-preview
name=cloudload-preview-updater
tag=org.cloudload.role=preview-updater
exec 9>/run/lock/cloudload-preview-install.lock
flock -n 9 || exit 2
if docker container inspect "$name" >/dev/null 2>&1; then
  [[ "$(docker container inspect --format '{{index .Config.Labels "org.cloudload.role"}}' "$name")" == preview-updater ]] ||
    { echo 'Another service is using the preview name' >&2; exit 3; }
  # Do not replace an installed supervisor from an unreviewed bootstrap.
  if [[ "$(docker container inspect --format '{{.State.Running}}' "$name")" == true ]]; then
    echo 'Preview updater is already running'
    exit 0
  fi
  docker start "$name" >/dev/null
  echo 'Existing preview updater started'
  exit 0
fi
[[ -f "$dir/preview-update.mjs" && -f "$dir/preview-start.mjs" ]]
avail=$(awk '/^MemAvailable:/ {print $2; exit}' /proc/meminfo)
[[ "$avail" =~ ^[0-9]+$ ]] && (( avail >= 262144 )) || {
  echo 'Preview needs at least 256 MiB available memory' >&2; exit 3;
}
image=$(docker image inspect --format '{{.Id}}' node:24-alpine)
[[ "$image" =~ ^sha256:[a-f0-9]{64}$ ]]
[[ ! -e "$root" && ! -L "$root" ]] || { echo 'Existing preview directory requires inspection' >&2; exit 3; }
install -d -m 0755 "$root/bootstrap"
install -d -m 0700 -o 1000 -g 1000 "$root/data"
install -m 0444 "$dir/preview-update.mjs" "$root/bootstrap/update.mjs"
install -m 0444 "$dir/preview-start.mjs" "$root/bootstrap/start.mjs"
docker run -d --pull=never --name "$name" --label "$tag" --init \
  --user 1000:1000 --read-only --cap-drop ALL --security-opt no-new-privileges \
  --restart unless-stopped --memory 160m --memory-swap 160m --cpus 0.4 --pids-limit 40 \
  --log-driver local --log-opt max-size=1m --log-opt max-file=2 \
  --mount "type=bind,src=$root/bootstrap/update.mjs,dst=/preview/update.mjs,readonly" \
  --mount "type=bind,src=$root/bootstrap/start.mjs,dst=/preview/start.mjs,readonly" \
  --mount "type=bind,src=$root/data,dst=/preview/data" \
  "$image" node --max-old-space-size=56 /preview/update.mjs >/dev/null
echo 'Preview updater started. No published ports. Public Cloudload unchanged.'
