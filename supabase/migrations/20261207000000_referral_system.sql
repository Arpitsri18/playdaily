-- PlayDaily referral system, Stage 1.
-- Run once in the Supabase SQL editor (or `supabase db push`). Safe to read top to bottom.
--
-- Design rules:
--   * Clients (anon / authenticated) can never write to any table. All writes happen inside
--     the SECURITY DEFINER functions below, which derive the user from auth.uid().
--   * Points are never stored as an editable number. The balance is SUM(point_transactions.amount).
--   * Internal helpers live in the `private` schema, which the API does not expose.
--   * Reward values, the daily cap and the cap's timezone are edited in ONE place: private.referral_config().
--   * Deleting an account never breaks the ledger: ledger rows of the deleted user go with them,
--     and the other side of a referral keeps its history (see the profiles constraints).
--   * Locking rule (prevents deadlocks): every transaction takes at most ONE advisory lock (the inviter's),
--     and a sweep never waits for a row lock (it uses SKIP LOCKED).

-- ---------------------------------------------------------------------------
-- Private schema and configuration
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Change a value by editing the numbers below and re-running this block.
-- The daily cap counts rewards per calendar day in cap_timezone (India Standard Time, no DST).
drop function if exists private.referral_config();
create function private.referral_config()
returns table (inviter_points int, invitee_points int, games_required int, inviter_daily_cap int, claim_window interval, cap_timezone text)
language sql stable
set search_path = ''
as $$ select 100, 50, 3, 20, interval '24 hours', 'Asia/Kolkata'::text $$;

-- Random token from an unambiguous alphabet (no 0/O/1/I/L). gen_random_uuid() is cryptographically random.
create or replace function private.random_token(p_len int)
returns text
language plpgsql volatile
set search_path = ''
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  bytes bytea := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex');
  result text := '';
  i int;
begin
  for i in 0 .. p_len - 1 loop
    result := result || substr(alphabet, 1 + (get_byte(bytes, i) % length(alphabet)), 1);
  end loop;
  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  referral_code text not null unique check (referral_code ~ '^[A-Z0-9]{8}$'),
  display_name  text not null,
  referred_by   uuid references public.profiles (id) on delete set null,
  referred_at   timestamptz,
  qualified_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint profiles_no_self_referral check (referred_by is null or referred_by <> id)
);

-- referred_by is set to NULL by the foreign key when the inviter deletes their account, while referred_at
-- stays as the record that this user WAS referred. So the rules are one-directional:
--   a referrer implies a timestamp, and a rewarded user must have been referred.
alter table public.profiles drop constraint if exists profiles_referral_pair;
alter table public.profiles drop constraint if exists profiles_qualified_needs_referrer;
alter table public.profiles drop constraint if exists profiles_referrer_has_timestamp;
alter table public.profiles drop constraint if exists profiles_qualified_was_referred;
alter table public.profiles add constraint profiles_referrer_has_timestamp check (referred_by is null or referred_at is not null);
alter table public.profiles add constraint profiles_qualified_was_referred check (qualified_at is null or referred_at is not null);

create index if not exists profiles_referred_by_idx on public.profiles (referred_by) where referred_by is not null;

create table if not exists public.game_plays (
  user_id            uuid not null references public.profiles (id) on delete cascade,
  game               text not null check (game in ('daily-brain-quiz', 'guess-the-movie', 'memory-match')),
  first_completed_at timestamptz not null default now(),
  primary key (user_id, game)
);

-- Append-only audit trail. Unique (referral_user_id, reason) makes a duplicate reward impossible
-- even if every other check failed.
create table if not exists public.point_transactions (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references public.profiles (id) on delete cascade,
  amount           int  not null check (amount > 0),
  reason           text not null check (reason in ('referral_inviter', 'referral_invitee')),
  referral_user_id uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  constraint point_transactions_once unique (referral_user_id, reason)
);
create index if not exists point_transactions_user_idx on public.point_transactions (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Row level security + least-privilege grants
-- ---------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.game_plays         enable row level security;
alter table public.point_transactions enable row level security;

-- Supabase grants broad default privileges on new public objects. Remove them all first.
revoke all on table public.profiles, public.game_plays, public.point_transactions from public, anon, authenticated;
-- Only this feature's own identity sequence. Never touch sequences that belong to anything else in the schema.
revoke all on sequence public.point_transactions_id_seq from public, anon, authenticated;

-- Signed-in users may READ their own rows, and only harmless columns. Nothing else, ever.
grant select (id, referral_code, display_name, referred_at, qualified_at, created_at) on public.profiles to authenticated;
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));

grant select (id, user_id, amount, reason, created_at) on public.point_transactions to authenticated;
drop policy if exists point_transactions_select_own on public.point_transactions;
create policy point_transactions_select_own on public.point_transactions
  for select to authenticated using (user_id = (select auth.uid()));

-- game_plays: RLS on, no policy, no grant: only the functions below can touch it.

-- ---------------------------------------------------------------------------
-- New-user trigger: every account gets a profile, a referral code and a generated name
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  attempt int := 0;
begin
  loop
    attempt := attempt + 1;
    begin
      insert into public.profiles (id, referral_code, display_name)
      values (new.id, private.random_token(8), 'Player-' || private.random_token(4));
      return new;
    exception when unique_violation then
      if attempt >= 8 then raise; end if;   -- code collision: try another code
    end;
  end loop;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Reward engine (private). Runs inside the caller's transaction, so everything is atomic.
-- ---------------------------------------------------------------------------

-- How many of this inviter's referrals have finished their games but have not been rewarded yet
-- (they are waiting because the daily cap was full). Cheap pre-check; takes no lock.
create or replace function private.pending_ready(p_inviter uuid)
returns int
language sql stable
set search_path = ''
as $$
  select count(*)::int
    from public.profiles c, private.referral_config() cfg
   where c.referred_by = p_inviter and c.qualified_at is null
     and (select count(*) from public.game_plays g where g.user_id = c.id) >= cfg.games_required
$$;

-- Reward as many ready referrals of one inviter as today's cap allows, OLDEST FIRST.
-- "Oldest" = the moment the referral became eligible: when the invitee completed the required number of
-- games, or when the referral was attached, whichever is later.
-- Atomic and duplicate-proof:
--   * pg_advisory_xact_lock(inviter) serialises every reward for one inviter, so the cap cannot be beaten.
--   * Rows are taken with SKIP LOCKED, so a sweep never waits for another request (no deadlocks). A row that
--     is busy right now belongs to a request that will run its own sweep after us.
--   * The `qualified_at is null` update is the once-only gate; the ledger's unique constraint is the backstop.
create or replace function private.release_pending(p_inviter uuid)
returns int
language plpgsql security definer
set search_path = ''
as $$
declare
  cfg record;
  v_slots int;
  v_released int := 0;
  v_updated int;
  rec record;
begin
  select * into cfg from private.referral_config();

  perform pg_advisory_xact_lock(hashtextextended(p_inviter::text, 0));

  select cfg.inviter_daily_cap - count(*) into v_slots
    from public.point_transactions
   where user_id = p_inviter and reason = 'referral_inviter'
     and (created_at at time zone cfg.cap_timezone)::date = (now() at time zone cfg.cap_timezone)::date;
  if v_slots <= 0 then return 0; end if;                 -- cap full: referrals stay pending

  for rec in
    select c.id
      from public.profiles c
     where c.referred_by = p_inviter and c.qualified_at is null
       and (select count(*) from public.game_plays g where g.user_id = c.id) >= cfg.games_required
     order by greatest(
                c.referred_at,
                (select max(t.first_completed_at)
                   from (select g.first_completed_at from public.game_plays g
                          where g.user_id = c.id order by g.first_completed_at limit cfg.games_required) t)
              ), c.id
     limit v_slots
       for no key update of c skip locked
  loop
    update public.profiles set qualified_at = now() where id = rec.id and qualified_at is null;
    get diagnostics v_updated = row_count;
    if v_updated = 1 then
      insert into public.point_transactions (user_id, amount, reason, referral_user_id)
      values (p_inviter, cfg.inviter_points, 'referral_inviter', rec.id),
             (rec.id,    cfg.invitee_points, 'referral_invitee', rec.id);
      v_released := v_released + 1;
    end if;
  end loop;
  return v_released;
end;
$$;

-- Called after a user's plays or referral change. Releases the inviter's ready referrals (oldest first), which
-- includes this user's own when it is their turn. Returns whether THIS user has now been rewarded.
create or replace function private.try_qualify(p_user uuid)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_inviter uuid;
begin
  select referred_by into v_inviter from public.profiles where id = p_user;
  if v_inviter is not null and private.pending_ready(v_inviter) > 0 then
    perform private.release_pending(v_inviter);
  end if;
  return coalesce((select qualified_at is not null from public.profiles where id = p_user), false);
end;
$$;

-- ---------------------------------------------------------------------------
-- Public RPC functions (the only way clients change anything)
-- ---------------------------------------------------------------------------

-- Attach a referral to a brand-new account. Returns a status string; never raises for bad codes.
create or replace function public.claim_referral(p_code text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  cfg record;
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  me public.profiles;
  inviter public.profiles;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into cfg from private.referral_config();

  select * into me from public.profiles where id = v_uid for no key update;   -- serialises this user's calls
  if not found then return 'no_profile'; end if;
  -- referred_at, not referred_by: if the inviter later deletes their account, referred_by becomes NULL but
  -- referred_at stays, and a person who was already referred must not be able to claim a second referrer.
  if me.referred_at is not null then return 'already_referred'; end if;
  if me.created_at < now() - cfg.claim_window then return 'account_too_old'; end if;
  if v_code !~ '^[A-Z0-9]{8}$' then return 'invalid_code'; end if;

  select * into inviter from public.profiles where referral_code = v_code;
  if not found then return 'invalid_code'; end if;
  if inviter.id = v_uid then return 'own_code'; end if;
  if inviter.referred_by = v_uid then return 'referrer_not_eligible'; end if;  -- no A<->B swaps

  update public.profiles set referred_by = inviter.id, referred_at = now() where id = v_uid;
  perform private.try_qualify(v_uid);   -- covers a user who already finished all games before claiming
  return 'claimed';
end;
$$;

-- Record a completed game. Idempotent, so the client can retry the same call safely.
create or replace function public.record_play(p_game text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_games int;
  v_qualified boolean;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;

  -- Lock the caller's own profile (NO KEY UPDATE: foreign-key checks by other requests do not conflict):
  -- parallel calls from one user run one at a time, and each sees the previous call's plays when it counts.
  perform 1 from public.profiles where id = v_uid for no key update;
  if not found then raise exception 'no_profile' using errcode = 'P0002'; end if;

  begin
    insert into public.game_plays (user_id, game) values (v_uid, p_game)
    on conflict (user_id, game) do nothing;
  exception when check_violation or not_null_violation then
    raise exception 'invalid_game' using errcode = '22023';
  end;

  perform private.try_qualify(v_uid);

  select count(*) into v_games from public.game_plays where user_id = v_uid;
  select qualified_at is not null into v_qualified from public.profiles where id = v_uid;
  return jsonb_build_object('games_completed', v_games, 'qualified', v_qualified);
end;
$$;

-- Everything the dashboard needs, for the caller only. Opening the dashboard first releases any of the
-- caller's referrals that were waiting for the daily cap (oldest first). Not `stable` because it can write.
-- "successful" comes from the ledger, so it stays equal to points / inviter_points even if an invited
-- person later deletes their account.
create or replace function public.my_referral_stats()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  cfg record;
  v_uid uuid := auth.uid();
  me public.profiles;
  v_successful int;
  v_pending int;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into cfg from private.referral_config();
  select * into me from public.profiles where id = v_uid;
  if not found then raise exception 'no_profile' using errcode = 'P0002'; end if;

  if private.pending_ready(v_uid) > 0 then
    perform private.release_pending(v_uid);
  end if;

  select count(*) into v_successful from public.point_transactions where user_id = v_uid and reason = 'referral_inviter';
  select count(*) into v_pending from public.profiles where referred_by = v_uid and qualified_at is null;

  return jsonb_build_object(
    'referral_code',   me.referral_code,
    'display_name',    me.display_name,
    'invited',         v_successful + v_pending,
    'successful',      v_successful,
    'pending',         v_pending,
    'pending_waiting_for_daily_limit', private.pending_ready(v_uid),
    'rewarded_today',  (select count(*) from public.point_transactions
                         where user_id = v_uid and reason = 'referral_inviter'
                           and (created_at at time zone cfg.cap_timezone)::date = (now() at time zone cfg.cap_timezone)::date),
    'daily_cap',       cfg.inviter_daily_cap,
    'points',          coalesce((select sum(amount) from public.point_transactions where user_id = v_uid), 0),
    'games_completed', (select count(*) from public.game_plays where user_id = v_uid),
    'games_required',  cfg.games_required,
    'was_referred',    me.referred_at is not null,
    'reward_received', me.qualified_at is not null
  );
end;
$$;

-- Public leaderboard: generated names and counts only. No ids, no emails, no codes.
-- Counted from the ledger (one inviter-reward row per successful referral).
create or replace function public.get_leaderboard()
returns table (rank bigint, display_name text, successful_referrals bigint)
language sql security definer stable
set search_path = ''
as $$
  select row_number() over (order by s.cnt desc, p.created_at asc, p.id asc) as rank,
         p.display_name,
         s.cnt as successful_referrals
    from (select user_id, count(*) as cnt
            from public.point_transactions
           where reason = 'referral_inviter'
           group by user_id) s
    join public.profiles p on p.id = s.user_id
   order by s.cnt desc, p.created_at asc, p.id asc
   limit 20
$$;

-- ---------------------------------------------------------------------------
-- Function permissions: deny by default, then grant exactly what is needed
-- ---------------------------------------------------------------------------
revoke all on function private.referral_config()      from public, anon, authenticated;
revoke all on function private.pending_ready(uuid)    from public, anon, authenticated;
revoke all on function private.release_pending(uuid)  from public, anon, authenticated;
revoke all on function private.random_token(int)      from public, anon, authenticated;
revoke all on function private.handle_new_user()      from public, anon, authenticated;
revoke all on function private.try_qualify(uuid)      from public, anon, authenticated;

revoke all on function public.claim_referral(text)    from public, anon, authenticated;
revoke all on function public.record_play(text)       from public, anon, authenticated;
revoke all on function public.my_referral_stats()     from public, anon, authenticated;
revoke all on function public.get_leaderboard()       from public, anon, authenticated;

grant execute on function public.claim_referral(text) to authenticated;
grant execute on function public.record_play(text)    to authenticated;
grant execute on function public.my_referral_stats()  to authenticated;
grant execute on function public.get_leaderboard()    to anon, authenticated;
