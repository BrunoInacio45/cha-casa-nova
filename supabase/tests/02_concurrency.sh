#!/usr/bin/env bash
# Teste de concorrência da reserva: N sessões reservando o MESMO produto ao mesmo tempo.
# Resultado esperado: exatamente 1 'reserved' e N-1 'already_reserved'.
set -euo pipefail
: "${DB:?}"; : "${HERE:?}"
N=30
PS() { # PS <sql>  -> imprime só o resultado
  if [ "${AS_POSTGRES:-0}" = "1" ]; then
    su postgres -c "psql -X -q -tA -v ON_ERROR_STOP=1 -d $DB -c \"$1\""
  else
    psql -X -q -tA -v ON_ERROR_STOP=1 -d "$DB" -c "$1"
  fi
}
tok() { printf 'C%02d' "$1" | awk '{ s=$0; while (length(s) < 43) s = s "x"; print substr(s,1,43) }'; }

# ---------- preparação ----------
CAT=$(PS "select id from public.categories order by name limit 1")
PROD=$(PS "insert into public.products (name, category_id) values ('Produto concorrido', '$CAT') returning id")
PROD2=$(PS "insert into public.products (name, category_id) values ('Produto bloqueio', '$CAT') returning id")
for i in $(seq 1 $N); do
  PS "set role anon; select public.register_guest('$(tok $i)', 'Convidado Numero $i', '(34) 99999-00$(printf '%02d' $i)')" >/dev/null
done
PS "set role anon; select public.register_guest('$(tok 90)', 'Convidado Dois', '(34) 98888-0001')" >/dev/null

# ---------- cenário 1: N sessões simultâneas (barreira por advisory lock) ----------
OUT="$(mktemp -d)"
PS "select pg_advisory_lock(777); select pg_sleep(2)" >/dev/null &
sleep 0.7
for i in $(seq 1 $N); do
  ( PS "select pg_advisory_lock_shared(777); set role anon; select public.reserve_gift('$(tok $i)', '$PROD') ->> 'status'" \
      | tail -n 1 > "$OUT/$i" ) &
done
wait
RESERVED=$(cat "$OUT"/* | grep -c '^reserved$' || true)
LOST=$(cat "$OUT"/* | grep -c '^already_reserved$' || true)
ACTIVE=$(PS "select count(*) from public.reservations where product_id = '$PROD' and status = 'active'")
echo "   $N sessões simultâneas: reserved=$RESERVED already_reserved=$LOST reservas_ativas_no_banco=$ACTIVE"
[ "$RESERVED" = "1" ] || { echo "FALHA: esperado 1 reserved, obtido $RESERVED"; exit 1; }
[ "$LOST" = "$((N-1))" ] || { echo "FALHA: esperado $((N-1)) already_reserved, obtido $LOST"; exit 1; }
[ "$ACTIVE" = "1" ] || { echo "FALHA: esperada 1 reserva ativa, obtida $ACTIVE"; exit 1; }

# ---------- cenário 2: a segunda sessão ESPERA a primeira confirmar ----------
# Sessão 1 insere a reserva e demora para fazer COMMIT; a sessão 2 chega no meio.
( if [ "${AS_POSTGRES:-0}" = "1" ]; then
    su postgres -c "psql -X -q -tA -d $DB -c \"begin; set local role anon; select public.reserve_gift('$(tok 1)', '$PROD2') ->> 'status'; select pg_sleep(2); commit;\"" > "$OUT/s1"
  else
    psql -X -q -tA -d "$DB" -c "begin; set local role anon; select public.reserve_gift('$(tok 1)', '$PROD2') ->> 'status'; select pg_sleep(2); commit;" > "$OUT/s1"
  fi ) &
sleep 0.7
T0=$(date +%s.%N)
R2=$(PS "set role anon; select public.reserve_gift('$(tok 90)', '$PROD2') ->> 'status'" | tail -n 1)
T1=$(date +%s.%N)
wait
WAITED=$(awk -v a="$T0" -v b="$T1" 'BEGIN { printf "%.1f", b - a }')
S1=$(grep -E '^(reserved|already)' "$OUT/s1" | head -n 1)
echo "   sessão 1: $S1 | sessão 2: $R2 (esperou ${WAITED}s pelo commit da sessão 1)"
[ "$S1" = "reserved" ] || { echo "FALHA: sessão 1 deveria reservar"; exit 1; }
[ "$R2" = "already_reserved" ] || { echo "FALHA: sessão 2 deveria receber already_reserved"; exit 1; }
awk -v w="$WAITED" 'BEGIN { exit !(w >= 1.0) }' || { echo "FALHA: sessão 2 não esperou o commit (corrida possível)"; exit 1; }
rm -rf "$OUT"
echo "OK: concorrência"
