#!/usr/bin/env bash
# One-time setup on the new, dedicated Ubuntu VM. Run as root with the CI public key file.
set -Eeuo pipefail
[[ $EUID == 0 && $# == 1 && -f "$1" ]] || exit 64
key=$(awk 'NR==1 {print $1, $2}' "$1")
[[ "$key" =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+$ ]] || exit 64
ssh-keygen -lf "$1" >/dev/null
base=$(cd -- "$(dirname -- "$0")" && pwd)
root=/opt/ienevo
envfile=/etc/ienevo/production.env
if [[ ! -f "$envfile" ]]; then
  [[ ! -e "$root" && ! -e /opt/voljsky-bereg && ! -e /etc/nginx/sites-available/ienevo ]] || exit 65
  if id voljsky &>/dev/null || id ienevo-deploy &>/dev/null; then exit 65; fi
fi
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl nginx openssl postgresql nodejs sudo certbot python3-certbot-nginx
node -e "if (+process.versions.node.split('.')[0] !== 22) throw Error('Expected Node.js 22')"
systemctl enable --now postgresql
[[ $(runuser -u postgres -- psql -XAtc 'SHOW server_version_num') -ge 160000 ]]
if [[ ! -f "$envfile" ]]; then
  [[ -z "$(runuser -u postgres -- psql -XAtc "SELECT 1 FROM pg_database WHERE datname='ienevo'")" ]] || exit 65
  [[ -z "$(runuser -u postgres -- psql -XAtc "SELECT 1 FROM pg_roles WHERE rolname='voljsky'")" ]] || exit 65
  install -d -m 700 /etc/ienevo
  install -d -m 755 "$root" "$root/releases" "$root/shared"
  useradd --system -M --home-dir "$root" --shell /usr/sbin/nologin voljsky
  useradd -m --shell /bin/sh ienevo-deploy
  password=$(openssl rand -hex 32)
  runuser -u postgres -- psql -Xq -v ON_ERROR_STOP=1 <<SQL
CREATE ROLE voljsky WITH LOGIN PASSWORD '$password';
CREATE DATABASE ienevo OWNER voljsky;
SQL
  umask 077
  cat > "$envfile" <<EOF
NODE_ENV=production
HOSTNAME=127.0.0.1
PORT=3000
NEXT_PUBLIC_SERVER_URL=https://ienevo-bereg.ru
DATABASE_URL=postgresql://voljsky:$password@127.0.0.1:5432/ienevo
PAYLOAD_SECRET=$(openssl rand -hex 32)
PREVIEW_SECRET=$(openssl rand -hex 32)
CRON_SECRET=$(openssl rand -hex 32)
BOOTSTRAP_SEED_SECRET=$(openssl rand -hex 32)
EOF
  umask 022
fi

install -d -o voljsky -g voljsky -m 750 "$root/shared/media"
install -m 750 "$base/deploy-release.sh" /usr/local/sbin/ienevo-activate
install -d -m 755 /home/ienevo-deploy/.ssh
cat > /usr/local/bin/ienevo-receive <<'EOF'
#!/bin/bash
set -eu
[[ "${SSH_ORIGINAL_COMMAND:-}" =~ ^[0-9a-f]{40}$ ]] || exit 64
exec sudo -n /usr/local/sbin/ienevo-activate "$SSH_ORIGINAL_COMMAND"
EOF
chmod 755 /usr/local/bin/ienevo-receive
printf 'restrict,command="/usr/local/bin/ienevo-receive" %s\n' "$key" > /home/ienevo-deploy/.ssh/authorized_keys
chmod 644 /home/ienevo-deploy/.ssh/authorized_keys
echo 'ienevo-deploy ALL=(root) NOPASSWD: /usr/local/sbin/ienevo-activate' > /etc/sudoers.d/ienevo
chmod 440 /etc/sudoers.d/ienevo
visudo -cf /etc/sudoers.d/ienevo
cat > /etc/systemd/system/ienevo.service <<'EOF'
[Unit]
Description=Ienevo Bereg
After=network-online.target postgresql.service
Wants=network-online.target postgresql.service
[Service]
User=voljsky
Group=voljsky
WorkingDirectory=/opt/ienevo/current
EnvironmentFile=/etc/ienevo/production.env
ExecStart=/usr/bin/node /opt/ienevo/current/server.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
[Install]
WantedBy=multi-user.target
EOF

# Keep the private CMS and initial admin registration local until onboarding.
if [[ ! -f /etc/nginx/sites-available/ienevo ]]; then
  cat > /etc/nginx/sites-available/ienevo <<'EOF'
server {
    listen 80;
    server_name ienevo-bereg.ru;
    client_max_body_size 20m;
    location ^~ /next/seed { return 404; }
    location ^~ /admin { return 404; }
    location ^~ /api/users { return 404; }
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF
fi
ln -sfn /etc/nginx/sites-available/ienevo /etc/nginx/sites-enabled/ienevo
nginx -t
systemctl daemon-reload
systemctl enable ienevo.service
systemctl enable --now nginx
systemctl reload nginx
