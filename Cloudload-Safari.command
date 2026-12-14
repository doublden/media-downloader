#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
source scripts/vps-host.sh
mkdir -p .local
report=.local/vps-safari-status.txt
printf 'START %s\n' "$(date -u +%FT%TZ)" >"$report"
trap 'echo "ERROR deployment failed (line $LINENO)" | tee -a "$report"' ERR
echo "Cloudload · Обновление для iPhone / Safari update · https://$ip/"
echo 'Обновляю Cloudload на VPS. Вход останется без кода. Файлы на устройствах сохранятся.'
echo 'Введи пароль root только в запрос SSH. Символы при вводе не показываются.'
echo 'Никому не отправляй пароль или журнал. / Keep your SSH credentials private.'
export COPYFILE_DISABLE=1
files=(package.json docs/{index.html,app.js,media.js,batch.js,export.js,cobalt.js,extra-media.js,links.js,sources.js,storage.js,strings.js,style.css,sw.js,manifest.webmanifest} docs/icons/{apple,192,512}.png server/{http,access,public,cobalt,gateway}.mjs deploy/{compose.yaml,certificate.sh,verify.mjs,run.mjs,audit.sh} deploy/safari.sh)
for item in "${files[@]}"; do [[ -f "$item" && ! -L "$item" ]] || { echo "ERROR file missing $item" | tee -a "$report"; exit 1; }; done
echo "STEP Local archive" >>"$report"
set +e
/usr/bin/tar --no-xattrs --no-mac-metadata -czf - "${files[@]}" | /usr/bin/ssh -T \
  -o StrictHostKeyChecking=yes -o ForwardAgent=no -o ClearAllForwardings=yes \
  -o ForwardX11=no -o ConnectTimeout=12 -o ServerAliveInterval=20 \
  -o PreferredAuthentications=keyboard-interactive,password "root@$ip" '
  set -eu
  umask 077
  echo "STEP SSH connected"
  cd /opt/cloudload
  patch=$(mktemp -d /opt/cloudload/update.XXXXXXXX)
  cd "$patch"
  tar xzf - --no-same-owner
  echo "STEP Archive extracted"
  exec bash deploy/safari.sh '"$ip"'
' 2>&1 | while IFS= read -r line; do
  printf '%s\n' "$line"
  case "$line" in
    *'Permission denied'*) echo 'ERROR SSH access denied' >>"$report";;
    *'Host key verification failed'*|*'HOST IDENTIFICATION HAS CHANGED'*) echo 'ERROR SSH host key' >>"$report";;
    *'timed out'*|*'Connection closed'*|*'Connection reset'*) echo 'ERROR SSH connection closed' >>"$report";;
    'STEP '*|'CHECK '*|'SAMPLE '*|'READY '*|'ERROR '*) printf '%s\n' "$line" >>"$report";;
  esac
done
statuses=("${PIPESTATUS[@]}")
set -e
if [[ "${statuses[0]}" != 0 || "${statuses[1]}" != 0 ]]; then
  echo "ERROR tar=${statuses[0]} ssh=${statuses[1]}" | tee -a "$report"
  exit 1
fi
/usr/bin/curl -fsS --connect-timeout 10 --max-time 20 "https://$ip/" | grep -F 'Cloudload 0.2.0 · dev.3' >/dev/null
expected=$(/usr/bin/shasum -a 256 docs/cobalt.js | awk '{print $1}')
actual=$(/usr/bin/curl -fsS --connect-timeout 10 --max-time 20 "https://$ip/cobalt.js" | /usr/bin/shasum -a 256 | awk '{print $1}')
[[ -n "$expected" && "$actual" == "$expected" ]]
echo "CHECK Mac Safari=ok build=0.2.0-dev.3" | tee -a "$report"
echo "Готово. Открой в Safari / Open in Safari  https://$ip/?v=3"
