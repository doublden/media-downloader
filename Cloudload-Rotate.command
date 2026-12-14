#!/bin/bash
# Interactive rotation only. No passwords, new codes or SSH output written to files.
set -euo pipefail
cd "$(dirname "$0")"
source scripts/vps-host.sh
echo "VDSina · $ip · Cloudload"
echo 'Скрипт сменит пароль root и код приложения, завершит старые сеансы Cloudload.'
echo 'Пароль в панели VDSina останется первоначальным. Сохрани новый в менеджере паролей.'
echo 'Текущий пароль вводится для SSH один раз. Новый пароль вводится дважды в passwd.'
echo 'Вывод никому не пересылай. Не вводи пароль в чат.'
read -r -p 'Сменить оба секрета? Type yes to rotate both credentials. ' answer
[ "$answer" = yes ] || exit 0
/usr/bin/ssh -tt -o StrictHostKeyChecking=yes -o ConnectTimeout=12 \
  -o ForwardAgent=no -o ForwardX11=no -o ClearAllForwardings=yes \
  -o PreferredAuthentications=keyboard-interactive,password "root@$ip" '
  set -euo pipefail
  cd /opt/cloudload
  test "$(id -u)" = 0
  test -s private/code
  umask 077
  exec 8>/run/cloudload-install.lock
  flock -n 8 || { echo "Installation in progress"; exit 1; }
  dc() { docker compose -p cloudload -f current/deploy/compose.yaml "$@"; }
  dc config -q
  echo "Введи новый уникальный пароль root дважды / Enter a new root password twice"
  passwd root
  echo "Пароль root изменён / Root password changed"
  tmp=$(mktemp private/new.XXXXXXXX)
  openssl rand -hex 12 >"$tmp"
  chown root:1000 "$tmp"
  chmod 0640 "$tmp"
  mv -f "$tmp" private/code
  dc up -d --pull never --force-recreate
  for i in $(seq 1 30); do
    if dc exec -T web node deploy/verify.mjs >/dev/null 2>&1; then break; fi
    sleep 2
  done
  dc exec -T web node deploy/verify.mjs
  printf "\033[?1049h\033[2J\033[H"
  echo "https://$(cat private/ipv4)/"
  echo "Новый код Cloudload / New access code"
  sed -E "s/(....)(....)(....)(....)(....)(....)/\\1-\\2-\\3-\\4-\\5-\\6/" private/code
  echo "Сохрани код в менеджере паролей. Нажми Enter, чтобы скрыть его."
  read -r -s ignored
  printf "\033[?1049l"
  echo "Пароль root и код Cloudload изменены. / Both credentials changed."
'
