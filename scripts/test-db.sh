#!/usr/bin/env bash
# Rejoue migrations + seed + tests RLS sur un Postgres vide (sans Docker Supabase).
# Usage : DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."
URL="${DATABASE_URL:-postgres://postgres:postgres@localhost:5432/postgres}"
DB="ef_test_$$"
psql "$URL" -q -c "drop database if exists $DB" -c "create database $DB"
TEST_URL="${URL%/*}/$DB"
trap 'psql "$URL" -q -c "drop database if exists $DB" >/dev/null' EXIT
run() { psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f "$1"; }
run supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do run "$f"; done
run supabase/seed.sql
run supabase/tests/rls_smoke.sql
