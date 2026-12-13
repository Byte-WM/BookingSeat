#!/usr/bin/env bash
# VM 3: create Cinema's tables and functions, plus the Halls and their Seats. Run it again after a git pull that adds
# migrations: each one is applied once.
#
#   bash migrate.sh          tables, functions, Halls and Seats
#   bash migrate.sh --demo   the same, plus demo films, 7 days of showtimes and demo Bookings
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${SUPABASE_DIR:-$HOME/supabase}"

case "${1:-}" in
  ""|--demo) ;;
  *) echo "Usage: $0 [--demo]" >&2; exit 1 ;;
esac

sql() { docker compose exec -T db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

# The same history table the Supabase CLI uses.
sql <<'SQL'
set client_min_messages = warning;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
SQL

for file in "$REPO"/supabase/migrations/*.sql; do
  base="$(basename "$file" .sql)"
  version="${base%%_*}"
  if [ "$(sql -Atc "select 1 from supabase_migrations.schema_migrations where version = '$version'" </dev/null)" = "1" ]; then
    echo "already applied  $base"
    continue
  fi
  # One transaction: a migration is applied and recorded, or neither.
  { cat "$file"; printf "\n;insert into supabase_migrations.schema_migrations (version, name) values ('%s', '%s');\n" "$version" "${base#*_}"; } \
    | sql --single-transaction -f -
  echo "applied          $base"
done

# Reading goes through the API roles; row-level security still decides which rows each person sees.
sql <<'SQL'
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
notify pgrst, 'reload schema';
SQL

sql < "$REPO/supabase/seed.sql"
echo "Halls and Seats are ready."

if [ "${1:-}" = "--demo" ]; then
  sql < "$REPO/supabase/demo-data.sql"
  echo "Demo data is ready."
fi
