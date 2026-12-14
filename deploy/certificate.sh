#!/bin/bash
# Root-only. No change to the SSH or firewall configuration.
set -euo pipefail
cd /opt/cloudload
umask 077
exec 9>/run/cloudload-https.lock
flock -n 9 || exit 1
ip=$(cat private/ipv4)
live=/opt/cloudload/acme/live/cloudload
if ! openssl x509 -in "$live/fullchain.pem" -noout -checkend 172800 >/dev/null 2>&1; then
  docker run --rm -p 80:80/tcp -v /opt/cloudload/acme:/etc/letsencrypt \
    certbot/certbot:latest certonly --standalone --non-interactive --agree-tos \
    --register-unsafely-without-email --preferred-profile shortlived \
    --cert-name cloudload --ip-address "$ip" --keep-until-expiring
fi
openssl x509 -in "$live/fullchain.pem" -noout -checkend 7200 >/dev/null
openssl verify -verify_ip "$ip" -untrusted "$live/chain.pem" "$live/cert.pem" >/dev/null
if ! cmp -s "$live/fullchain.pem" private/fullchain.pem || ! cmp -s "$live/privkey.pem" private/privkey.pem; then
  for item in fullchain.pem privkey.pem; do
    install -m 0640 -o root -g 1000 "$live/$item" "private/$item.new"
    mv -f "private/$item.new" "private/$item"
  done
  if [ -e current/deploy/compose.yaml ]; then
    docker compose -f current/deploy/compose.yaml kill -s SIGHUP web
  fi
fi
