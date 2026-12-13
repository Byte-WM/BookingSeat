#!/usr/bin/env bash
# VM 3: make someone an Admin. They sign up on the site first.
#   bash make-admin.sh you@your-email
set -euo pipefail
[ $# -eq 1 ] || { echo "Usage: $0 <email>" >&2; exit 1; }
cd "${SUPABASE_DIR:-$HOME/supabase}"

updated="$(docker compose exec -T db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -v email="$1" -qAt <<'SQL'
update public.profiles set role = 'admin' where lower(email) = lower(:'email') returning email;
SQL
)"
[ -n "$updated" ] || { echo "No account with that email. Sign up on the site first." >&2; exit 1; }
echo "$updated is now an Admin."
