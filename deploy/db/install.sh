#!/usr/bin/env bash
# VM 3: install self-hosted Supabase, only the parts Cinema uses: Postgres, Auth, REST and the API gateway.
#
#   bash install.sh <this VM's private IP> <site address>
#   bash install.sh 10.0.0.30 http://203.0.113.10
#
# Safe to run again: it keeps the existing secrets and data, and only updates the addresses.
set -euo pipefail

VERSION="self-hosted/v0.8.6"
DIR="${SUPABASE_DIR:-$HOME/supabase}"

if [ $# -ne 2 ]; then
  echo "Usage: $0 <private IP of this VM> <site address, e.g. http://203.0.113.10>" >&2
  exit 1
fi
DB_IP="$1"
SITE="${2%/}"
case "$SITE" in
  http://*|https://*) ;;
  *) echo "The site address must start with http:// or https://" >&2; exit 1 ;;
esac

for tool in git openssl docker; do
  command -v "$tool" >/dev/null || { echo "Install $tool first." >&2; exit 1; }
done
docker compose version >/dev/null
docker info >/dev/null

if [ ! -f "$DIR/docker-compose.yml" ]; then
  echo "Downloading Supabase $VERSION into $DIR ..."
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  git -c advice.detachedHead=false clone -q --depth 1 --branch "$VERSION" --filter=blob:none --sparse \
    https://github.com/supabase/supabase "$tmp/src"
  git -C "$tmp/src" sparse-checkout set docker
  mkdir -p "$DIR"
  cp -a "$tmp/src/docker/." "$DIR/"
fi
cd "$DIR"

umask 077
if [ ! -f .env ]; then
  # .env appears only when every secret is in it, so a failed run can simply be repeated.
  trap 'rm -rf "${tmp:-}"; [ -f .secrets-ready ] || rm -f .env; rm -f .env.old .secrets-ready' EXIT
  echo "Generating secrets ..."
  cp .env.example .env
  chmod 600 .env
  sh utils/generate-keys.sh --update-env >/dev/null
  sh utils/add-new-auth-keys.sh --update-env >/dev/null
  grep -q '^SUPABASE_PUBLISHABLE_KEY=sb_publishable_' .env || { echo "Key generation failed." >&2; exit 1; }
  touch .secrets-ready
fi

set_env() {
  if grep -q "^$1=" .env; then
    sed -i "s|^$1=.*|$1=$2|" .env
  else
    echo "$1=$2" >> .env
  fi
}
set_env SUPABASE_PUBLIC_URL "http://$DB_IP:8000"
set_env API_EXTERNAL_URL "http://$DB_IP:8000/auth/v1"
set_env SITE_URL "$SITE"
# No mail server: a new account is signed in straight away, as on the cloud project.
set_env ENABLE_EMAIL_AUTOCONFIRM true

echo "Starting Supabase ..."
docker compose up -d --wait --wait-timeout 300 db auth rest api-gw

echo
echo "Supabase is running. Next: bash migrate.sh, then put these in deploy/web/.env on the web VM:"
echo
echo "NEXT_PUBLIC_SUPABASE_URL=http://$DB_IP:8000"
grep '^SUPABASE_PUBLISHABLE_KEY=' .env | sed 's/^/NEXT_PUBLIC_/'
