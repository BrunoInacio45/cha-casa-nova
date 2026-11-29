#!/usr/bin/env bash
# Testes do banco em um PostgreSQL local (>= 14). Não toca em nenhum projeto Supabase.
# Uso: bash supabase/tests/run.sh
# Variáveis opcionais: PGHOST, PGPORT, PGUSER (superusuário). Padrão: socket local como "postgres".
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
DB="chacasa_test"
PSQL_SU=(psql -v ON_ERROR_STOP=1 -X -q)
if [ "$(id -u)" = "0" ] && [ -z "${PGUSER:-}" ]; then
  PSQL_SU=(su postgres -c) ; AS_POSTGRES=1
fi
run_psql() { # run_psql <db> [psql args...]
  local db="$1"; shift
  if [ "${AS_POSTGRES:-0}" = "1" ]; then
    su postgres -c "psql -v ON_ERROR_STOP=1 -X -q -d $db $(printf '%q ' "$@")"
  else
    psql -v ON_ERROR_STOP=1 -X -q -d "$db" "$@"
  fi
}

run_psql postgres -c "drop database if exists $DB" -c "create database $DB"
run_psql "$DB" -f "$HERE/00_supabase_stub.sql"
for m in "$ROOT"/supabase/migrations/*.sql; do
  echo "-> aplicando $(basename "$m")"
  run_psql "$DB" -f "$m"
done
echo "-> testes de segurança e regras"
run_psql "$DB" -o /dev/null -f "$HERE/01_security_and_rules.sql"
echo "-> teste de concorrência"
DB="$DB" HERE="$HERE" AS_POSTGRES="${AS_POSTGRES:-0}" bash "$HERE/02_concurrency.sh"
echo "TODOS OS TESTES DO BANCO PASSARAM"
