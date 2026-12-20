#!/usr/bin/env bash
# Runs the referral database tests against a THROWAWAY local PostgreSQL cluster.
# No project dependency is needed: only the PostgreSQL 16 binaries (PG_BIN) and psql.
# Usage: supabase/tests/run.sh      (as root it starts the server as the `postgres` OS user)
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SUPA="$(dirname "$HERE")"
PG_BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
BASE="${PD_TEST_DIR:-/var/lib/postgresql/pd-referral-test}"
SOCK="$BASE/sock"; DATA="$BASE/data"; PORT=54329
asdb() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
psqlq() { "$PG_BIN/psql" -h "$SOCK" -p $PORT -U postgres -X -q -v ON_ERROR_STOP=1 "$@"; }
FAILED=0
cleanup() { asdb "$PG_BIN/pg_ctl -D $DATA -m immediate stop" >/dev/null 2>&1; rm -rf "$BASE"; }
trap cleanup EXIT
cleanup
mkdir -p "$BASE"; [ "$(id -u)" = 0 ] && chown postgres:postgres "$BASE"
asdb "mkdir -p $SOCK && $PG_BIN/initdb -D $DATA -U postgres --auth=trust -E UTF8" >/dev/null || { echo "initdb failed"; exit 2; }
asdb "$PG_BIN/pg_ctl -D $DATA -o \"-c listen_addresses='' -c unix_socket_directories=$SOCK -p $PORT -c max_connections=60\" -w -l $BASE/pg.log start" >/dev/null || { echo "server start failed"; cat "$BASE/pg.log"; exit 2; }
psqlq -d postgres -c "create database t" || exit 2
D=(-d t)

step() { echo; echo "=== $1 ==="; }
step "Install local Supabase stub + migration"
psqlq "${D[@]}" -f "$HERE/00_local_supabase_stub.sql" || exit 2
psqlq "${D[@]}" -f "$SUPA/migrations/"*_referral_system.sql || exit 2
echo "migration applied"
step "Migration is re-runnable? (second run must not fail)"
RERUN=$(psqlq "${D[@]}" -f "$SUPA/migrations/"*_referral_system.sql 2>&1); RRC=$?
if [ $RRC = 0 ] && ! echo "$RERUN" | grep -q "ERROR"; then echo "second run clean"; else echo "FAIL: second run raised errors:"; echo "$RERUN" | grep ERROR; FAILED=1; fi

step "Permission verification (supabase/verify_permissions.sql)"
OUT=$(psqlq "${D[@]}" -At -F '|' -f "$SUPA/verify_permissions.sql")
TOTAL=$(echo "$OUT" | grep -c '|'); BAD=$(echo "$OUT" | grep -c '|f$')
echo "$OUT" | grep '|f$' | sed 's/^/FAIL: /'
echo "permission checks: $((TOTAL-BAD)) passed, $BAD failed (of $TOTAL)"
[ "$BAD" = 0 ] || FAILED=1

step "Behaviour + security tests"
OUT=$(psqlq "${D[@]}" -f "$HERE/10_referral.test.sql" 2>&1); RC=$?
echo "$OUT" | grep -E "FAIL|ERROR" | head -20
P=$(echo "$OUT" | grep -c "PASS:")
echo "sql tests: $P passed"; [ $RC = 0 ] || { echo "SQL tests aborted"; echo "$OUT" | tail -15; FAILED=1; }

step "Audit query returns zero problems (supabase/audit_points.sql)"
N=$(psqlq "${D[@]}" -At -f "$SUPA/audit_points.sql" | grep -c .)
echo "audit problems: $N"; [ "$N" = 0 ] || FAILED=1

step "Concurrency 1: 30 parallel record_play calls from one user never pay twice"
read INV INVE <<<"$(psqlq "${D[@]}" -At -F ' ' -c "
  with i as (select test.make_user() id), e as (select test.make_user() id) select i.id, e.id from i, e;")"
ICODE=$(psqlq "${D[@]}" -At -c "select referral_code from public.profiles where id='$INV'")
psqlq "${D[@]}" -c "begin; select test.login('$INVE'); select public.claim_referral('$ICODE'); commit;" >/dev/null
psqlq "${D[@]}" -c "select pg_advisory_lock(7001); select pg_sleep(1.5);" >/dev/null 2>&1 &
sleep 0.4
GAMES=(daily-brain-quiz guess-the-movie memory-match)
for i in $(seq 1 30); do
  G=${GAMES[$((i % 3))]}
  psqlq "${D[@]}" -c "select pg_advisory_lock(7001); select pg_advisory_unlock(7001); begin; select test.login('$INVE'); select public.record_play('$G'); commit;" >"$BASE/w1-$i.log" 2>&1 &
done
wait
ROWS=$(psqlq "${D[@]}" -At -c "select count(*) from public.point_transactions where referral_user_id='$INVE'")
SUMI=$(psqlq "${D[@]}" -At -c "select coalesce(sum(amount),0) from public.point_transactions where user_id='$INV'")
SUME=$(psqlq "${D[@]}" -At -c "select coalesce(sum(amount),0) from public.point_transactions where user_id='$INVE'")
BADLOG=$(grep -liE "error|deadlock" "$BASE"/w1-*.log 2>/dev/null | wc -l)
echo "ledger rows=$ROWS (want 2), inviter points=$SUMI (want 100), invitee points=$SUME (want 50), workers with errors/deadlocks=$BADLOG (want 0)"
[ "$ROWS" = 2 ] && [ "$SUMI" = 100 ] && [ "$SUME" = 50 ] && [ "$BADLOG" = 0 ] || FAILED=1

step "Concurrency 2: 8 parallel claims at the daily cap boundary pay exactly one more"
CAPINV=$(psqlq "${D[@]}" -At -c "select test.make_user()")
CAPCODE=$(psqlq "${D[@]}" -At -c "select referral_code from public.profiles where id='$CAPINV'")
# 19 rewards already paid today (synthetic ledger rows inserted as the table owner)
psqlq "${D[@]}" -c "insert into public.point_transactions (user_id, amount, reason) select '$CAPINV', 100, 'referral_inviter' from generate_series(1,19)"
IDS=(); k=0
for i in $(seq 1 8); do
  U=$(psqlq "${D[@]}" -At -c "select test.make_user()")
  psqlq "${D[@]}" -c "select test.play_all('$U')" >/dev/null   # all 3 games done, referral not yet claimed
  IDS+=("$U")
done
psqlq "${D[@]}" -c "select pg_advisory_lock(7002); select pg_sleep(1.5);" >/dev/null 2>&1 &
sleep 0.4
for U in "${IDS[@]}"; do
  psqlq "${D[@]}" -c "select pg_advisory_lock(7002); select pg_advisory_unlock(7002); begin; select test.login('$U'); select public.claim_referral('$CAPCODE'); commit;" >"$BASE/w2-$((++k)).log" 2>&1 &
done
wait
PAID=$(psqlq "${D[@]}" -At -c "select count(*) from public.point_transactions where user_id='$CAPINV' and reason='referral_inviter'")
QUAL=$(psqlq "${D[@]}" -At -c "select count(*) from public.profiles where referred_by='$CAPINV' and qualified_at is not null")
CLAIMED=$(psqlq "${D[@]}" -At -c "select count(*) from public.profiles where referred_by='$CAPINV'")
BADLOG=$(grep -liE "error|deadlock" "$BASE"/w2-*.log 2>/dev/null | wc -l)
echo "inviter rewards=$PAID (want 20), qualified=$QUAL (want 1), claimed=$CLAIMED (want 8), workers with errors/deadlocks=$BADLOG (want 0)"
[ "$PAID" = 20 ] && [ "$QUAL" = 1 ] && [ "$CLAIMED" = 8 ] && [ "$BADLOG" = 0 ] || FAILED=1

step "Concurrency 3: 10 invitee plays + 6 inviter dashboard opens at once release exactly the free slots"
PINV=$(psqlq "${D[@]}" -At -c "select test.make_user()")
PCODE=$(psqlq "${D[@]}" -At -c "select referral_code from public.profiles where id='$PINV'")
# cap full today with 20 synthetic rewards, then 10 invitees finish all games and claim: all 10 wait
psqlq "${D[@]}" -c "insert into public.point_transactions (user_id, amount, reason) select '$PINV', 100, 'referral_inviter' from generate_series(1,20)"
PIDS=()
for i in $(seq 1 10); do
  U=$(psqlq "${D[@]}" -At -c "select test.make_user()")
  psqlq "${D[@]}" -c "select test.play_all('$U')" >/dev/null
  psqlq "${D[@]}" -c "begin; select test.login('$U'); select public.claim_referral('$PCODE'); commit;" >/dev/null
  PIDS+=("$U")
done
WAITING=$(psqlq "${D[@]}" -At -c "select count(*) from public.profiles where referred_by='$PINV' and qualified_at is null")
echo "waiting before the race: $WAITING (want 10)"
# the next IST day arrives for 3 of the 20 old rewards: exactly 3 slots are free
psqlq "${D[@]}" -c "update public.point_transactions set created_at = created_at - interval '1 day' where id in (select id from public.point_transactions where user_id='$PINV' order by id limit 3)"
psqlq "${D[@]}" -c "select pg_advisory_lock(7003); select pg_sleep(1.5);" >/dev/null 2>&1 &
sleep 0.4
k=0
for U in "${PIDS[@]}"; do
  psqlq "${D[@]}" -c "select pg_advisory_lock(7003); select pg_advisory_unlock(7003); begin; select test.login('$U'); select public.record_play('memory-match'); commit;" >"$BASE/w3-$((++k)).log" 2>&1 &
done
for j in $(seq 1 6); do
  psqlq "${D[@]}" -c "select pg_advisory_lock(7003); select pg_advisory_unlock(7003); begin; select test.login('$PINV'); select public.my_referral_stats(); commit;" >"$BASE/w3-s$j.log" 2>&1 &
done
wait
TODAY=$(psqlq "${D[@]}" -At -c "select count(*) from public.point_transactions where user_id='$PINV' and reason='referral_inviter' and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date")
RELEASED=$(psqlq "${D[@]}" -At -c "select count(*) from public.profiles where referred_by='$PINV' and qualified_at is not null")
LEFT=$(psqlq "${D[@]}" -At -c "select count(*) from public.profiles where referred_by='$PINV' and qualified_at is null")
BADLOG=$(grep -liE "error|deadlock" "$BASE"/w3-*.log 2>/dev/null | wc -l)
echo "rewarded today=$TODAY (want 20), released=$RELEASED (want 3), still waiting=$LEFT (want 7), workers with errors/deadlocks=$BADLOG (want 0)"
[ "$WAITING" = 10 ] && [ "$TODAY" = 20 ] && [ "$RELEASED" = 3 ] && [ "$LEFT" = 7 ] && [ "$BADLOG" = 0 ] || FAILED=1
echo "now free the rest and open the dashboard once: the remaining 7 must be released"
psqlq "${D[@]}" -c "update public.point_transactions set created_at = created_at - interval '1 day' where user_id='$PINV' and reason='referral_inviter' and referral_user_id is null and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date; select 1" >/dev/null
psqlq "${D[@]}" -c "begin; select test.login('$PINV'); select public.my_referral_stats(); commit;" >/dev/null
LEFT2=$(psqlq "${D[@]}" -At -c "select count(*) from public.profiles where referred_by='$PINV' and qualified_at is null")
echo "still waiting after dashboard open=$LEFT2 (want 0)"; [ "$LEFT2" = 0 ] || FAILED=1

step "Final audit after concurrency (must be zero problems)"
N=$(psqlq "${D[@]}" -At -f "$SUPA/audit_points.sql" | grep -c .)
echo "audit problems: $N"; [ "$N" = 0 ] || FAILED=1

echo; if [ $FAILED = 0 ]; then echo "ALL DATABASE CHECKS PASSED"; else echo "SOME DATABASE CHECKS FAILED"; fi
exit $FAILED
