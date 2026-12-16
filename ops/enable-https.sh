#!/usr/bin/env bash
# Install once on the Ienevo host. DNS propagation can take longer than the first deployment.
set -Eeuo pipefail
[[ $EUID == 0 && -e /etc/nginx/sites-available/ienevo ]] || exit 64
domain=ienevo-bereg.ru
if [[ ${1:-} == check ]]; then
  for name in "$domain" "www.$domain"; do
    for dns in 1.1.1.1 8.8.8.8; do
      if [[ $(dig +time=4 +tries=1 +short "@$dns" "$name" A) != "$2" ]]; then
        echo "Waiting for $name at $dns"
        exit 0
      fi
    done
  done
  certbot --nginx -n --agree-tos --register-unsafely-without-email --redirect \
    --keep-until-expiring -d "$domain" -d "www.$domain"
  nginx -t
  for name in "$domain" "www.$domain"; do
    curl --resolve "$name:443:127.0.0.1" -fsS --max-time 20 "https://$name/" -o /dev/null
  done
  systemctl disable --now ienevo-https.timer
  exit 0
fi

[[ $1 =~ ^[0-9]+(\.[0-9]+){3}$ ]]
command -v dig >/dev/null
command -v certbot >/dev/null
sed -i 's/server_name ienevo-bereg.ru;/server_name ienevo-bereg.ru www.ienevo-bereg.ru;/' /etc/nginx/sites-available/ienevo
nginx -t
systemctl reload nginx
install -m 750 "$0" /usr/local/sbin/ienevo-https
cat > /etc/systemd/system/ienevo-https.service <<EOF
[Unit]
Description=Enable HTTPS once public DNS points to this host
Wants=network-online.target
After=network-online.target nginx.service
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/ienevo-https check $1
EOF
cat > /etc/systemd/system/ienevo-https.timer <<'EOF'
[Unit]
Description=Wait for Ienevo DNS and issue the first certificate
[Timer]
OnActiveSec=5s
OnUnitActiveSec=15min
[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now certbot.timer ienevo-https.timer
