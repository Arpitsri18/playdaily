-- Behaviour and security tests. Run after the stub and the migration (see run.sh).
\set ON_ERROR_STOP on
set client_min_messages = notice;

-- ===== 1. Sign-up trigger ===================================================
do $$
declare u uuid; r record; n int;
begin
  u := test.make_user();
  select * into r from public.profiles where id = u;
  perform test.ok('signup creates a profile', found);
  perform test.ok('referral code is 8 chars from the safe alphabet', r.referral_code ~ '^[2-9A-HJKMNP-Z]{8}$');
  perform test.ok('display name is generated (Player-XXXX)', r.display_name ~ '^Player-[2-9A-HJKMNP-Z]{4}$');
  perform test.ok('new profile has no referrer and is not qualified', r.referred_by is null and r.qualified_at is null);
  insert into auth.users (email) select 'bulk' || g || '@example.test' from generate_series(1, 300) g;
  select count(distinct referral_code) into n from public.profiles;
  perform test.ok('referral codes are unique across 300+ users', n = (select count(*) from public.profiles));
end $$;

-- ===== 2. Clients cannot write or read what they should not ================
do $$
declare a uuid := test.make_user(); b uuid := test.make_user(); n int; sqlstate_ text;
begin
  perform test.login(a);
  begin update public.profiles set display_name = 'hacker' where id = a; perform test.ok('UPDATE profiles must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot UPDATE profiles', true); end;
  begin update public.profiles set qualified_at = now(), referred_by = b where id = a; perform test.ok('self-qualify must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot set referred_by / qualified_at directly', true); end;
  begin insert into public.point_transactions (user_id, amount, reason) values (a, 1000000, 'referral_inviter'); perform test.ok('INSERT ledger must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot INSERT point_transactions (no self-awarded points)', true); end;
  begin update public.point_transactions set amount = 999999 where user_id = a; perform test.ok('UPDATE ledger must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot UPDATE point_transactions', true); end;
  begin delete from public.point_transactions where user_id = a; perform test.ok('DELETE ledger must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot DELETE point_transactions', true); end;
  begin insert into public.game_plays (user_id, game) values (a, 'memory-match'); perform test.ok('INSERT game_plays must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot INSERT game_plays directly', true); end;
  begin perform 1 from public.game_plays; perform test.ok('SELECT game_plays must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot read game_plays', true); end;
  begin delete from public.profiles where id = a; perform test.ok('DELETE profiles must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot DELETE profiles', true); end;
  begin perform referred_by from public.profiles; perform test.ok('SELECT referred_by must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot read profiles.referred_by', true); end;
  begin perform referral_user_id from public.point_transactions; perform test.ok('SELECT referral_user_id must be denied', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot read point_transactions.referral_user_id', true); end;
  select count(*) into n from public.profiles;
  perform test.ok('RLS: a user sees only their own profile row', n = 1);
  begin perform private.try_qualify(a); perform test.ok('private schema must be closed', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot call private.try_qualify', true); end;
  begin perform private.referral_config(); perform test.ok('private config must be closed', false);
  exception when insufficient_privilege then perform test.ok('authenticated cannot call private.referral_config', true); end;

  -- Signed in role but no identity in the token
  perform test.login_without_identity();
  begin perform public.record_play('memory-match'); perform test.ok('record_play without identity must fail', false);
  exception when others then get stacked diagnostics sqlstate_ = returned_sqlstate;
    perform test.ok('record_play without a user id is rejected (28000)', sqlstate_ = '28000'); end;
  begin perform public.claim_referral('ABCDEFGH'); perform test.ok('claim without identity must fail', false);
  exception when others then get stacked diagnostics sqlstate_ = returned_sqlstate;
    perform test.ok('claim_referral without a user id is rejected (28000)', sqlstate_ = '28000'); end;

  -- Anonymous visitors
  perform test.anon();
  begin perform 1 from public.profiles; perform test.ok('anon read must be denied', false);
  exception when insufficient_privilege then perform test.ok('anon cannot read profiles', true); end;
  begin perform 1 from public.point_transactions; perform test.ok('anon ledger read must be denied', false);
  exception when insufficient_privilege then perform test.ok('anon cannot read point_transactions', true); end;
  begin perform public.record_play('memory-match'); perform test.ok('anon record_play must be denied', false);
  exception when insufficient_privilege then perform test.ok('anon cannot call record_play', true); end;
  begin perform public.claim_referral('ABCDEFGH'); perform test.ok('anon claim must be denied', false);
  exception when insufficient_privilege then perform test.ok('anon cannot call claim_referral', true); end;
  begin perform public.my_referral_stats(); perform test.ok('anon stats must be denied', false);
  exception when insufficient_privilege then perform test.ok('anon cannot call my_referral_stats', true); end;
  perform 1 from public.get_leaderboard();
  perform test.ok('anon can call get_leaderboard', true);
  perform test.admin();
end $$;

-- ===== 3. claim_referral rules ==============================================
do $$
declare inviter uuid := test.make_user(); b uuid := test.make_user(); c uuid := test.make_user();
        old uuid := test.make_user(); code text; bcode text;
begin
  code := test.code_of(inviter);
  bcode := test.code_of(b);

  perform test.login(b);
  perform test.ok('claim accepts lower-case code with spaces', public.claim_referral('  ' || lower(code) || ' ') = 'claimed');
  perform test.ok('a second claim is refused (one referrer per account)', public.claim_referral(code) = 'already_referred');
  perform test.admin();
  perform test.ok('referrer is recorded', (select referred_by from public.profiles where id = b) = inviter);

  perform test.login(c);
  perform test.ok('own code is refused (self-referral)', public.claim_referral(test.code_of(c)) = 'own_code');
  perform test.admin();
  perform test.login(c);
  perform test.ok('unknown code is refused', public.claim_referral('ZZZZZZZZ') = 'invalid_code');
  perform test.ok('malformed code is refused', public.claim_referral('abc') = 'invalid_code');
  perform test.ok('null code is refused', public.claim_referral(null) = 'invalid_code');
  perform test.ok('SQL-ish code is refused', public.claim_referral($q$' or 1=1 --$q$) = 'invalid_code');
  perform test.admin();
  perform test.ok('failed claims leave no referrer', (select referred_by from public.profiles where id = c) is null);

  update public.profiles set created_at = now() - interval '2 days' where id = old;
  perform test.login(old);
  perform test.ok('accounts older than 24h cannot claim', public.claim_referral(code) = 'account_too_old');
  perform test.admin();

  -- A<->B swap: inviter (new account) tries to claim the code of the person they invited
  perform test.login(inviter);
  perform test.ok('swap A<->B is refused', public.claim_referral(bcode) = 'referrer_not_eligible');
  perform test.admin();

  begin update public.profiles set referred_by = id, referred_at = now() where id = c; perform test.ok('DB must forbid self-referral', false);
  exception when check_violation then perform test.ok('DB constraint blocks self-referral even for the table owner', true); end;
  begin update public.profiles set qualified_at = now() where id = c; perform test.ok('DB must forbid qualified without a referral record', false);
  exception when check_violation then perform test.ok('DB constraint blocks "rewarded" for a user who was never referred', true); end;
  begin update public.profiles set referred_by = inviter where id = c; perform test.ok('DB must forbid referrer without timestamp', false);
  exception when check_violation then perform test.ok('DB constraint blocks a referrer without a referral timestamp', true); end;
end $$;

-- ===== 4. record_play and the reward ========================================
do $$
declare inviter uuid := test.make_user(); invitee uuid := test.make_user(); loner uuid := test.make_user();
        dup uuid := test.make_user(); late uuid := test.make_user();
        r jsonb; st jsonb; sqlstate_ text; n int; icode text := test.code_of(inviter);
begin
  perform test.login(invitee); perform public.claim_referral(icode); perform test.admin();

  perform test.login(invitee);
  begin perform public.record_play('bogus'); perform test.ok('bogus game must fail', false);
  exception when others then get stacked diagnostics sqlstate_ = returned_sqlstate;
    perform test.ok('unknown game is rejected (22023)', sqlstate_ = '22023'); end;
  begin perform public.record_play(null); perform test.ok('null game must fail', false);
  exception when others then get stacked diagnostics sqlstate_ = returned_sqlstate;
    perform test.ok('null game is rejected (22023)', sqlstate_ = '22023'); end;

  r := public.record_play('memory-match');
  perform test.ok('1st game counted, not yet qualified', (r->>'games_completed')::int = 1 and (r->>'qualified')::boolean = false);
  r := public.record_play('memory-match');
  perform test.ok('repeating the same game does not count twice (idempotent retry)', (r->>'games_completed')::int = 1);
  r := public.record_play('guess-the-movie');
  perform test.ok('2nd distinct game counted, still not qualified', (r->>'games_completed')::int = 2 and (r->>'qualified')::boolean = false);
  perform test.admin();
  perform test.ok('no reward before the 3rd game', (select count(*) from public.point_transactions where referral_user_id = invitee) = 0);
  perform test.login(invitee);
  r := public.record_play('daily-brain-quiz');
  perform test.ok('3rd distinct game qualifies the referral', (r->>'games_completed')::int = 3 and (r->>'qualified')::boolean = true);
  perform public.record_play('daily-brain-quiz'); perform public.record_play('memory-match');
  perform test.admin();

  perform test.ok('inviter received exactly one +100 row', (select count(*) from public.point_transactions where user_id = inviter and amount = 100 and reason = 'referral_inviter' and referral_user_id = invitee) = 1);
  perform test.ok('invitee received exactly one +50 row', (select count(*) from public.point_transactions where user_id = invitee and amount = 50 and reason = 'referral_invitee' and referral_user_id = invitee) = 1);
  perform test.ok('repeat plays after qualification add no more rows', (select count(*) from public.point_transactions where referral_user_id = invitee) = 2);
  begin insert into public.point_transactions (user_id, amount, reason, referral_user_id) values (inviter, 100, 'referral_inviter', invitee); perform test.ok('duplicate ledger row must be impossible', false);
  exception when unique_violation then perform test.ok('DB unique constraint makes a duplicate reward impossible', true); end;

  perform test.login(inviter); st := public.my_referral_stats(); perform test.admin();
  perform test.ok('inviter stats: invited 1, successful 1, pending 0, points 100',
    (st->>'invited')::int = 1 and (st->>'successful')::int = 1 and (st->>'pending')::int = 0 and (st->>'points')::int = 100);
  perform test.login(invitee); st := public.my_referral_stats(); perform test.admin();
  perform test.ok('invitee stats: 3/3 games, 50 points, reward received',
    (st->>'games_completed')::int = 3 and (st->>'games_required')::int = 3 and (st->>'points')::int = 50 and (st->>'reward_received')::boolean and (st->>'was_referred')::boolean);

  -- Ledger rows are visible to their owner only
  perform test.login(inviter);
  select coalesce(sum(amount), 0) into n from public.point_transactions;
  perform test.admin();
  perform test.ok('RLS: inviter sees only their own ledger rows (100, not 150)', n = 100);

  -- No referrer, no reward
  perform test.play_all(loner);
  perform test.ok('user without a referrer never earns points', (select count(*) from public.point_transactions where user_id = loner or referral_user_id = loner) = 0);

  -- Same game three times does not qualify
  perform test.login(dup); perform public.claim_referral(icode);
  perform public.record_play('memory-match'); perform public.record_play('memory-match'); perform public.record_play('memory-match');
  perform test.admin();
  perform test.ok('three plays of ONE game do not qualify', (select qualified_at is null from public.profiles where id = dup));

  -- Finished all games before claiming: claim triggers the reward
  perform test.play_all(late);
  perform test.login(late); perform public.claim_referral(icode); perform test.admin();
  perform test.ok('claiming after finishing all games rewards immediately', (select qualified_at is not null from public.profiles where id = late));
  perform test.ok('inviter now has 2 successes and 200 points', (select count(*) from public.profiles where referred_by = inviter and qualified_at is not null) = 2
    and (select sum(amount) from public.point_transactions where user_id = inviter) = 200);
  perform test.login(inviter); st := public.my_referral_stats(); perform test.admin();
  perform test.ok('inviter stats: invited 3 (incl. 1 pending), successful 2, pending 1', (st->>'invited')::int = 3 and (st->>'successful')::int = 2 and (st->>'pending')::int = 1);
end $$;

-- ===== 5. Daily cap: 20 rewarded referrals per inviter per UTC day ===========
do $$
declare x uuid := test.make_user(); v uuid; last_one uuid; i int; xcode text := test.code_of(x); r jsonb;
begin
  for i in 1 .. 21 loop
    v := test.make_success(x);
    last_one := v;
  end loop;
  perform test.ok('exactly 20 inviter rewards are paid today', (select count(*) from public.point_transactions where user_id = x and reason = 'referral_inviter') = 20);
  perform test.ok('the 21st referral stays pending', (select qualified_at is null from public.profiles where id = last_one));
  perform test.ok('capped invitee got no points yet', (select count(*) from public.point_transactions where user_id = last_one) = 0);

  -- Next UTC day: age the rewards, then ANY later play of the pending invitee completes it.
  update public.point_transactions set created_at = created_at - interval '1 day' where user_id = x and reason = 'referral_inviter';
  perform test.login(last_one); r := public.record_play('memory-match'); perform test.admin();
  perform test.ok('pending referral completes on a later day', (r->>'qualified')::boolean);
  perform test.ok('inviter then has 21 reward rows, invitee has 50 points', (select count(*) from public.point_transactions where user_id = x and reason = 'referral_inviter') = 21
    and (select sum(amount) from public.point_transactions where user_id = last_one) = 50);
end $$;

-- ===== 6. Public leaderboard =================================================
do $$
declare inviter uuid; i int; lb text; sig text; n int; first_row record;
begin
  -- 25 more inviters with one success each, so the LIMIT 20 matters
  for i in 1 .. 25 loop
    inviter := test.make_user();
    perform test.make_success(inviter);
  end loop;

  perform test.anon();
  select count(*) into n from public.get_leaderboard();
  select * into first_row from public.get_leaderboard() limit 1;
  select string_agg(l::text, ' ') into lb from public.get_leaderboard() l;
  perform test.admin();

  perform test.ok('leaderboard returns at most 20 rows', n = 20);
  perform test.ok('top of leaderboard is the 21-success inviter', first_row.rank = 1 and first_row.successful_referrals = 21);
  sig := pg_get_function_result('public.get_leaderboard()'::regprocedure);
  perform test.ok('leaderboard exposes only rank, display_name, successful_referrals', sig = 'TABLE(rank bigint, display_name text, successful_referrals bigint)');
  perform test.ok('leaderboard output contains no email address', lb !~ '@' and lb !~* 'example\.test');
  perform test.ok('leaderboard output contains no UUID', lb !~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}');
  perform test.ok('leaderboard output contains no referral code', not exists (select 1 from public.profiles p where lb like '%' || p.referral_code || '%'));
  perform test.ok('only generated names appear (20 of 20 rows)', (select count(*) from regexp_matches(lb, 'Player-[2-9A-HJKMNP-Z]{4}', 'g')) = 20);
  perform test.ok('ranks are ordered by successful referrals', (select bool_and(a.successful_referrals >= b.successful_referrals)
    from public.get_leaderboard() a join public.get_leaderboard() b on b.rank = a.rank + 1));
  perform test.ok('users with zero successes never appear', not exists (
    select 1 from public.get_leaderboard() l join public.profiles p on p.display_name = l.display_name
     where not exists (select 1 from public.point_transactions t where t.user_id = p.id and t.reason = 'referral_inviter')));
end $$;

-- ===== 7. Account deletion keeps everything consistent =====================
do $$
declare inv uuid; x uuid; y uuid; st jsonb; icode text; n int; r record;
begin
  -- 7a. a REWARDED INVITEE deletes their account
  inv := test.make_user(); x := test.make_success(inv);
  delete from auth.users where id = x;
  perform test.ok('deleting a rewarded invitee succeeds', true);
  perform test.ok('inviter keeps the 100 points', (select sum(amount) from public.point_transactions where user_id = inv) = 100);
  perform test.ok('deleted invitee leaves no profile, plays or ledger rows', not exists (select 1 from public.profiles where id = x)
    and not exists (select 1 from public.game_plays where user_id = x) and not exists (select 1 from public.point_transactions where user_id = x));
  perform test.ok('inviter ledger row survives with an empty referral_user_id', (select count(*) from public.point_transactions where user_id = inv and referral_user_id is null) = 1);
  perform test.login(inv); st := public.my_referral_stats(); perform test.admin();
  perform test.ok('inviter stats stay consistent: successful 1, pending 0, invited 1, points 100',
    (st->>'successful')::int = 1 and (st->>'pending')::int = 0 and (st->>'invited')::int = 1 and (st->>'points')::int = 100);

  -- 7b. an INVITER deletes their account while they have a rewarded invitee AND a pending invitee
  inv := test.make_user(); icode := test.code_of(inv);
  x := test.make_success(inv);                                   -- rewarded
  y := test.make_user();
  perform test.login(y); perform public.claim_referral(icode); perform test.admin();   -- pending, no games yet
  delete from auth.users where id = inv;
  perform test.ok('deleting an inviter who has rewarded and pending invitees succeeds', true);
  select * into r from public.profiles where id = x;
  perform test.ok('rewarded invitee keeps its reward record; referred_by is emptied, referred_at stays',
    r.qualified_at is not null and r.referred_by is null and r.referred_at is not null);
  perform test.ok('rewarded invitee keeps its own +50', (select sum(amount) from public.point_transactions where user_id = x) = 50);
  perform test.ok('deleted inviter leaves no ledger rows', not exists (select 1 from public.point_transactions where user_id = inv));
  select * into r from public.profiles where id = y;
  perform test.ok('pending invitee is detached but not rewarded', r.referred_by is null and r.qualified_at is null and r.referred_at is not null);
  perform test.play_all(y);
  perform test.ok('pending invitee can keep playing with no error and no reward', (select count(*) from public.point_transactions where user_id = y or referral_user_id = y) = 0
    and (select qualified_at is null from public.profiles where id = y));
  perform test.login(x); st := public.my_referral_stats(); perform test.admin();
  perform test.ok('detached invitee dashboard still works (points 50)', (st->>'points')::int = 50 and (st->>'reward_received')::boolean);

  -- 7c. deleting an inviter whose referral is waiting for the daily cap
  inv := test.make_user(); y := test.make_user();
  insert into public.point_transactions (user_id, amount, reason) select inv, 100, 'referral_inviter' from generate_series(1, 20);
  icode := test.code_of(inv);
  perform test.play_all(y); perform test.login(y); perform public.claim_referral(icode); perform test.admin();
  perform test.ok('referral is held back by the full daily cap', (select qualified_at is null from public.profiles where id = y));
  delete from auth.users where id = inv;
  perform test.ok('deleting an inviter with a capped pending referral succeeds', true);
  perform test.login(y); perform public.record_play('memory-match'); perform test.admin();
  perform test.ok('orphaned pending referral is never rewarded and causes no error', (select qualified_at is null from public.profiles where id = y));
end $$;

-- ===== 8. Config function is the single source for values ===================
do $$
declare c record;
begin
  select * into c from private.referral_config();
  perform test.ok('config: 100 / 50 / 3 games / 20 per day / 24h / Asia/Kolkata', c.inviter_points = 100 and c.invitee_points = 50 and c.games_required = 3 and c.inviter_daily_cap = 20 and c.claim_window = interval '24 hours' and c.cap_timezone = 'Asia/Kolkata');
end $$;

-- ===== 9. Pending referrals are released, oldest first, cap preserved ==========
-- 9a. The inviter opening the dashboard releases referrals that were waiting for the cap.
do $$
declare x uuid := test.make_user(); i int; v uuid; pend uuid[] := '{}'; st jsonb;
begin
  for i in 1 .. 22 loop
    v := test.make_success(x);
    if i > 20 then pend := pend || v; end if;
  end loop;
  perform test.ok('20 referrals rewarded, 2 held back', (select count(*) from public.point_transactions where user_id = x and reason = 'referral_inviter') = 20);
  perform test.login(x); st := public.my_referral_stats(); perform test.admin();
  perform test.ok('dashboard while capped: successful 20, pending 2 (both waiting for the daily limit), 20/20 today, invited 22',
    (st->>'successful')::int = 20 and (st->>'pending')::int = 2 and (st->>'pending_waiting_for_daily_limit')::int = 2
    and (st->>'rewarded_today')::int = 20 and (st->>'daily_cap')::int = 20 and (st->>'invited')::int = 22);
  perform test.ok('opening the dashboard while capped releases nothing and keeps the cap', (select count(*) from public.point_transactions where user_id = x and reason = 'referral_inviter') = 20);

  -- the next India Standard Time day: yesterday's rewards no longer count
  update public.point_transactions set created_at = created_at - interval '1 day' where user_id = x and reason = 'referral_inviter';
  perform test.login(x); st := public.my_referral_stats(); perform test.admin();
  perform test.ok('opening the dashboard released both waiting referrals (no further play needed)',
    (st->>'successful')::int = 22 and (st->>'pending')::int = 0 and (st->>'rewarded_today')::int = 2 and (st->>'points')::int = 2200);
  perform test.ok('both invitees received +50 and are marked rewarded', (select count(*) from public.profiles where id = any (pend) and qualified_at is not null) = 2
    and (select count(*) from public.point_transactions where user_id = any (pend) and amount = 50 and reason = 'referral_invitee') = 2);
  perform test.login(x); st := public.my_referral_stats(); perform public.my_referral_stats(); perform test.admin();
  perform test.ok('opening the dashboard again changes nothing (no duplicate rewards)',
    (st->>'successful')::int = 22 and (select count(*) from public.point_transactions where referral_user_id = any (pend)) = 4);
end $$;

-- 9b. Oldest eligible first, released when ANOTHER referral becomes eligible; cap preserved at every step.
do $$
declare x uuid := test.make_user(); i int; a uuid; b uuid; c uuid; z uuid;
        base timestamptz := now() - interval '10 hours'; today int;
begin
  for i in 1 .. 20 loop perform test.make_success(x); end loop;       -- cap now full
  c := test.make_success(x); a := test.make_success(x); b := test.make_success(x);   -- created in order c, a, b ...
  perform test.ok('three more referrals finished their games and are pending', (select count(*) from public.profiles where id in (a, b, c) and qualified_at is null) = 3);
  -- ... but they became eligible in the order a (oldest), b, c
  update public.game_plays set first_completed_at = base + interval '1 minute' where user_id = a;
  update public.game_plays set first_completed_at = base + interval '2 minutes' where user_id = b;
  update public.game_plays set first_completed_at = base + interval '3 minutes' where user_id = c;
  update public.profiles set referred_at = base - interval '1 hour' where id in (a, b, c);

  -- free exactly ONE slot, then let a brand-new referral (z) become eligible: its call runs the sweep
  update public.point_transactions set created_at = created_at - interval '1 day'
   where id = (select min(id) from public.point_transactions where user_id = x and reason = 'referral_inviter');
  z := test.make_success(x);
  perform test.ok('with one free slot, only the OLDEST ready referral (a) is rewarded; b, c and the new z wait',
    (select qualified_at is not null from public.profiles where id = a)
    and (select count(*) from public.profiles where id in (b, c, z) and qualified_at is not null) = 0);
  select count(*) into today from public.point_transactions where user_id = x and reason = 'referral_inviter'
     and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date;
  perform test.ok('the daily cap is exactly full again (20), never exceeded', today = 20);

  -- free two more slots; b becomes active again. The sweep releases b then c (oldest first), z still waits
  update public.point_transactions set created_at = created_at - interval '1 day'
   where id in (select id from public.point_transactions where user_id = x and reason = 'referral_inviter'
                   and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date order by id limit 2);
  perform test.login(b); perform public.record_play('memory-match'); perform test.admin();
  perform test.ok('next two slots go to b then c (eligibility order), z is still pending',
    (select count(*) from public.profiles where id in (b, c) and qualified_at is not null) = 2
    and (select qualified_at is null from public.profiles where id = z));
  perform test.ok('every rewarded referral has exactly one inviter row and one invitee row',
    (select bool_and(n_inviter = 1 and n_invitee = 1) from (select p.id,
        (select count(*) from public.point_transactions t where t.referral_user_id = p.id and t.reason = 'referral_inviter') n_inviter,
        (select count(*) from public.point_transactions t where t.referral_user_id = p.id and t.reason = 'referral_invitee') n_invitee
       from public.profiles p where p.id in (a, b, c)) q));
  perform test.ok('inviter and invitee points stay in step: inviter 100 per success, invitees 50 each',
    (select sum(amount) from public.point_transactions where user_id = x) = 100 * (select count(*) from public.point_transactions where user_id = x and reason = 'referral_inviter')
    and (select sum(amount) from public.point_transactions where user_id in (a, b, c)) = 150);
end $$;

-- 9c. Releasing never skips the once-only gate: a user rewarded earlier is not rewarded again by later sweeps.
do $$
declare x uuid := test.make_user(); v uuid; n_before int; i int;
begin
  v := test.make_success(x);
  select count(*) into n_before from public.point_transactions where referral_user_id = v;
  for i in 1 .. 5 loop
    perform test.login(x); perform public.my_referral_stats(); perform test.admin();
    perform test.login(v); perform public.record_play('guess-the-movie'); perform test.admin();
  end loop;
  perform test.ok('repeated sweeps and plays never re-reward a rewarded referral', n_before = 2 and (select count(*) from public.point_transactions where referral_user_id = v) = 2);
end $$;

-- ===== 10. The daily cap day is India Standard Time =============================
do $$
declare x uuid := test.make_user(); v uuid; v2 uuid;
        day_start timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata';
begin
  perform test.ok('an IST day starts at 18:30 UTC', (day_start at time zone 'UTC')::time = time '18:30');
  insert into public.point_transactions (user_id, amount, reason) select x, 100, 'referral_inviter' from generate_series(1, 20);

  -- 20 rewards stamped ONE SECOND BEFORE India's midnight belong to the previous IST day
  update public.point_transactions set created_at = day_start - interval '1 second' where user_id = x;
  v := test.make_success(x);
  perform test.ok('rewards from 23:59:59 IST yesterday do not count today: the new referral is rewarded', (select qualified_at is not null from public.profiles where id = v));

  -- rewards stamped exactly AT India's midnight belong to today
  update public.point_transactions set created_at = day_start where user_id = x and referral_user_id is null;
  v2 := test.make_success(x);
  perform test.ok('rewards from exactly 00:00:00 IST today count: the cap is full and the next referral waits', (select qualified_at is null from public.profiles where id = v2));
  -- remove the fabricated over-cap rows so the global audit sees only real data
  delete from public.point_transactions where user_id = x and referral_user_id is null;
end $$;

-- ===== 11. The migration leaves unrelated sequences alone =====================
do $$
declare extra int; missing int;
begin
  perform test.ok('the snapshot contains the unrelated sequence with its grants', (select count(*) from test.seq_acl_before where seq = 'unrelated_seq') >= 4);

  -- every (sequence, grantee, privilege) that existed before the migration still exists, and nothing new appeared
  select count(*) into missing from (
    select seq, grantee, privilege from test.seq_acl_before
    except
    select c.relname::text, a.grantee::text, a.privilege_type::text
      from pg_class c cross join lateral aclexplode(c.relacl) a
     where c.relkind = 'S' and c.relnamespace = 'public'::regnamespace) q;
  select count(*) into extra from (
    select c.relname::text, a.grantee::text, a.privilege_type::text
      from pg_class c cross join lateral aclexplode(c.relacl) a
     where c.relkind = 'S' and c.relnamespace = 'public'::regnamespace and c.relname <> 'point_transactions_id_seq'
    except
    select seq, grantee, privilege from test.seq_acl_before) q;
  perform test.ok('no privilege on any pre-existing sequence was removed by the migration (applied twice)', missing = 0);
  perform test.ok('no privilege was added to any other sequence either', extra = 0);

  perform test.ok('dedicated test role keeps USAGE, SELECT and UPDATE on the unrelated sequence',
    has_sequence_privilege('seq_test_role', 'public.unrelated_seq', 'USAGE')
    and has_sequence_privilege('seq_test_role', 'public.unrelated_seq', 'SELECT')
    and has_sequence_privilege('seq_test_role', 'public.unrelated_seq', 'UPDATE'));
  perform test.ok('anon and authenticated keep their (default) privileges on the unrelated sequence',
    has_sequence_privilege('anon', 'public.unrelated_seq', 'USAGE') and has_sequence_privilege('authenticated', 'public.unrelated_seq', 'USAGE'));
  perform test.ok('the PUBLIC grant on the unrelated sequence is intact',
    exists (select 1 from pg_class c cross join lateral aclexplode(c.relacl) a
             where c.relname = 'unrelated_seq' and a.grantee = 0 and a.privilege_type = 'USAGE'));

  -- and the referral ledger's own sequence is still locked down
  perform test.ok('the ledger sequence is closed to anon, authenticated and PUBLIC',
    not has_sequence_privilege('anon', 'public.point_transactions_id_seq', 'USAGE')
    and not has_sequence_privilege('authenticated', 'public.point_transactions_id_seq', 'USAGE')
    and not exists (select 1 from pg_class c cross join lateral aclexplode(c.relacl) a
                     where c.relname = 'point_transactions_id_seq' and a.grantee = 0));
end $$;

-- ===== 12. One referral per account, even after the inviter deletes their account ===
do $$
declare a uuid := test.make_user(); b uuid := test.make_user(); c uuid := test.make_user(); d uuid := test.make_user();
        acode text := test.code_of(a); ccode text := test.code_of(c);
        b_referred_at timestamptz; res text;
begin
  -- A refers B
  perform test.login(b); res := public.claim_referral(acode); perform test.admin();
  perform test.ok('A refers B', res = 'claimed');
  select referred_at into b_referred_at from public.profiles where id = b;

  -- A deletes their account: B keeps referred_at, referred_by becomes empty
  delete from auth.users where id = a;
  perform test.ok('after the inviter leaves, B has no referrer but keeps referred_at',
    (select referred_by is null and referred_at = b_referred_at from public.profiles where id = b));

  -- B (still inside the 24h window) tries to claim a different code
  perform test.login(b); res := public.claim_referral(ccode); perform test.admin();
  perform test.ok('B cannot claim another referral after the first inviter deleted their account (already_referred)', res = 'already_referred');
  perform test.ok('B''s original referred_at is unchanged', (select referred_at from public.profiles where id = b) = b_referred_at);
  perform test.ok('B still has no referrer: nothing was attached', (select referred_by is null from public.profiles where id = b));
  perform test.ok('C received no referral from B', not exists (select 1 from public.profiles where referred_by = c));

  -- B can still play normally; there is no reward because there is no inviter
  perform test.play_all(b);
  perform test.ok('B plays on with no error and no reward', (select qualified_at is null from public.profiles where id = b)
    and not exists (select 1 from public.point_transactions where user_id = b or referral_user_id = b));

  -- An account that never claimed anything still claims normally
  perform test.login(d); res := public.claim_referral(ccode); perform test.admin();
  perform test.ok('an account that never claimed a referral can claim one normally', res = 'claimed');
  perform test.ok('D is attached to C with a timestamp', (select referred_by = c and referred_at is not null from public.profiles where id = d));
  perform test.login(d); res := public.claim_referral(ccode); perform test.admin();
  perform test.ok('claiming again is still refused for a normally referred account', res = 'already_referred');
end $$;
