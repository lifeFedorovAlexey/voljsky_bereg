#!/usr/bin/env bash
# Installed on the new Timeweb VM. The only SSH command allowed is a commit ID.
set -Eeuo pipefail
[[ $EUID == 0 && $# == 1 && $1 =~ ^[0-9a-f]{40}$ ]] || exit 64
root=/opt/ienevo
releases=$root/releases
media=$root/shared/media
envfile=/etc/ienevo/production.env
service=ienevo.service
base=http://127.0.0.1:3000
exec 9>/run/lock/ienevo.lock
flock -n 9 || exit 75
previous=$(readlink -e "$root/current" || true)
release=$(mktemp -d "$releases/$1.XXXXXXXX")
chown voljsky:voljsky "$release"
app() { runuser -u voljsky -- "$@"; }
link_release() {
  ln -sfn "$1" "$root/next"
  mv -Tf "$root/next" "$root/current"
}
activated=0
recover() {
  local code=$?
  trap - EXIT
  if ((code != 0)); then
    if ((activated)); then
      if [[ -n "$previous" && -d "$previous" ]]; then
        link_release "$previous"
        systemctl restart "$service"
        echo "Restored $(basename "$previous")" >&2
      else
        systemctl stop "$service"
        unlink "$root/current"
      fi
    fi
    rm -rf -- "$release"
  fi
  exit "$code"
}
trap recover EXIT
app tar -xzf - --no-same-owner --no-same-permissions -C "$release"
app test -f "$release/server.js"
app test -f "$release/initial.sql"
app ln -sT "$media" "$release/public/media"
[[ "$(readlink -e "$release/public/media")" == "$media" ]]
seed=$(sed -n 's/^BOOTSTRAP_SEED_SECRET=//p' "$envfile")
if [[ -n "$seed" ]]; then
  [[ -z "$previous" ]] || exit 65
  psql_app() { app psql -X -v ON_ERROR_STOP=1 -d ienevo "$@"; }
  if [[ "$(psql_app -Atc "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'")" == 0 ]]; then
    psql_app -q -1 -f "$release/initial.sql"
  fi
fi
wait_for_server() {
  curl -fsS --retry 20 --retry-connrefused --retry-delay 1 --max-time 5 "$base/favicon.svg" -o /dev/null
}
link_release "$release"
activated=1
systemctl restart "$service"
wait_for_server
if [[ -n "$seed" ]]; then
  curl -fsS --max-time 150 -X POST -H "Authorization: Bearer $seed" "$base/next/seed?pages=home,stays,banya,activities,contacts" | grep -q '"success":true'
  sed -i '/^BOOTSTRAP_SEED_SECRET=/d' "$envfile"
  systemctl restart "$service"
  wait_for_server
fi
for path in / /stays /banya /activities /contacts; do
  curl -fsS --max-time 25 "$base$path" | grep '<h1' >/dev/null
done
trap - EXIT
# The active release plus the last two successes. Never touch shared media.
find "$releases" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' |
  sort -nr | tail -n +4 | cut -d' ' -f2- |
  while read -r dir; do
    if [[ "$dir" != "$release" && "$dir" != "$previous" && "$dir" =~ ^/opt/ienevo/releases/[0-9a-f]{40}\.[a-zA-Z0-9]{8}$ ]]; then
      rm -rf -- "$dir"
    fi
  done
echo "Live: $1"
