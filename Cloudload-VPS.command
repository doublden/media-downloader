#!/bin/bash
# Run from Finder on the Mac. Credentials are entered into OpenSSH only.
set -euo pipefail
cd "$(dirname "$0")"
umask 077
source scripts/vps-host.sh
mkdir -p .local
report=.local/vps-status.txt
printf 'START %s\n' "$(date -u +%FT%TZ)" >"$report"
trap 'echo "ERROR deployment failed (line $LINENO)" | tee -a "$report"' ERR
echo "Cloudload 0.2.0  →  VDSina  https://$ip/"
echo "Этот скрипт поставит Docker, Cloudload и Cobalt на VPS. Mac после запуска не нужен."
echo "Для HTTPS нужен бесплатный сертификат на IP. Адрес попадёт в публичный журнал сертификатов."
echo "Условия / Let's Encrypt Subscriber Agreement — https://letsencrypt.org/repository/"
read -r -p "Принимаешь условия и запускаешь установку? [yes/no] " answer
case "$answer" in yes|YES|да|Да) ;; *) echo 'Остановлено / Cancelled'; exit 0;; esac
echo 'При первом входе SSH попросит подтвердить ключ сервера. При несовпадении остановись.'
echo 'Пароль root смотри в VDSina → Cloudload → Доступ → Показать данные.'
echo 'Вставь пароль в запрос SSH и нажми Enter. Когда вводишь пароль, символы не отображаются.'
export COPYFILE_DISABLE=1
# Explicit allowlist. No .local, repository metadata, personal downloads or Mac keys.
files=(package.json docs/{index.html,app.js,media.js,batch.js,export.js,cobalt.js,extra-media.js,links.js,sources.js,storage.js,strings.js,style.css,sw.js,manifest.webmanifest} docs/icons/{apple,192,512}.png server/{http,access,public,cobalt,gateway}.mjs deploy/{compose.yaml,certificate.sh,verify.mjs,run.mjs,audit.sh} deploy/install.sh)
for file in "${files[@]}"; do
  [[ -f "$file" && ! -L "$file" ]] || { echo "Missing file: $file"; exit 1; }
done
/usr/bin/tar --no-xattrs --no-mac-metadata -czf - "${files[@]}" | /usr/bin/ssh -T -o StrictHostKeyChecking=ask \
  -o ClearAllForwardings=yes -o ForwardAgent=no -o ForwardX11=no \
  -o ConnectTimeout=12 -o ServerAliveInterval=20 -o ServerAliveCountMax=6 \
  -o PreferredAuthentications=keyboard-interactive,password "root@$ip" '
  set -eu
  umask 077
  test "$(id -u)" = 0
  install -d -m 0700 /opt/cloudload
  release=$(mktemp -d /opt/cloudload/release.XXXXXXXX)
  cd "$release"
  tar xzf - --no-same-owner
  exec bash deploy/install.sh '"$ip"'
' | while IFS= read -r line; do
  printf '%s\n' "$line"
  case "$line" in
    'STEP '*|'CHECK '*|'SAMPLE '*|'READY '*|'ERROR '*) printf '%s\n' "$line" >>"$report";;
  esac
done
/usr/bin/curl --silent --show-error --fail --connect-timeout 10 --max-time 20 \
  "https://$ip/" | grep -Eq 'action="/login"|Cloudload 0[.]2[.]0'
echo "CHECK Mac HTTPS=ok" | tee -a "$report"
echo "Готово. На iPhone открой https://$ip/"
echo 'Не отправляй код и пароль в чат. / Keep both credentials private.'
