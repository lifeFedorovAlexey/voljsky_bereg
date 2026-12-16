#!/usr/bin/env bash
set -Eeuo pipefail

: "${PG_CONTAINER:?PostgreSQL service is required}"
: "${RUNNER_TEMP:?Run in CI}"
for script in ops/*.sh; do bash -n "$script"; done
bundle=$(mktemp -d "$RUNNER_TEMP/ienevo-release.XXXXXXXX")
cp -a .next/standalone/{server.js,package.json,node_modules,.next} "$bundle/"
cp -a .next/static "$bundle/.next/"
# Payload may create public/media at startup, even before the first upload.
git archive HEAD -- public | tar -xf - -C "$bundle"
cp public/robots.txt public/sitemap*.xml "$bundle/public/"
mkdir -p "$bundle/photo-source/site/curated"
cp photo-source/site/curated/*.webp "$bundle/photo-source/site/curated/"
pg() { docker exec -i "$PG_CONTAINER" "$@"; }
pg pg_dump -U builder -d ienevo_ci --schema-only --no-owner --no-privileges > "$bundle/initial.sql"
grep -q 'CREATE TABLE public.pages ' "$bundle/initial.sql"
blocked=$(find "$bundle" -not -path '*/node_modules/*' \( -name '*.env' -o -name '.env.*' -o -name '*.pem' -o -name '*.key' -o -name '*.docx' -o -name '*.pdf' -o -path "$bundle/public/media" -o -name raw \) -print -quit)
if [[ -n "$blocked" ]]; then
  echo "Unexpected release path: ${blocked#"$bundle"/}" >&2
  exit 1
fi
tar -czf ienevo.tar.gz -C "$bundle" .

# Only the schema is carried across. Recreate all content from the packaged seed.
pg createdb -U builder ienevo_smoke
pg psql -q -X -U builder -v ON_ERROR_STOP=1 -1 -d ienevo_smoke < "$bundle/initial.sql"
cd "$bundle"
export DATABASE_URL="${DATABASE_URL%/*}/ienevo_smoke"
export BOOTSTRAP_SEED_SECRET="$(openssl rand -hex 32)"
export HOSTNAME=127.0.0.1 PORT=3100 NODE_ENV=production
node server.js &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
base=http://127.0.0.1:3100
curl -fsS --retry 15 --retry-connrefused --retry-delay 1 --max-time 90 \
  -X POST -H "Authorization: Bearer $BOOTSTRAP_SEED_SECRET" "$base/next/seed?pages=home,stays,banya,activities,contacts" | \
  node -e 'const r=JSON.parse(require("fs").readFileSync(0)); if(!r.success || r.pages.length!==5 || !r.media)process.exit(1); console.log(r)'
for path in / /stays /banya /activities /contacts; do
  curl -fsS --max-time 20 "$base$path" -o "$RUNNER_TEMP/check.html"
  grep -q '<h1' "$RUNNER_TEMP/check.html"
  echo "OK $path"
done
test -n "$(find public/media -type f -print -quit)"
