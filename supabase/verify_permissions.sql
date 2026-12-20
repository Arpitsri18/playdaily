-- Read-only permission check. Paste into the Supabase SQL editor after running the migration.
-- Every row must show ok = true. Any false row means a permission is wrong: do not launch.
with
tbls(t) as (values ('public.profiles'), ('public.game_plays'), ('public.point_transactions')),
roles(r) as (values ('anon'), ('authenticated')),
checks as (
  -- Row level security is on for every table
  select 'RLS enabled: ' || t as check_name,
         (select relrowsecurity from pg_class where oid = t::regclass) as ok
    from tbls
  union all
  -- Neither client role may write, truncate or reference any table or column
  select format('%s has no write/truncate/reference on %s', r, t),
         not (has_table_privilege(r, t, 'INSERT') or has_table_privilege(r, t, 'UPDATE')
              or has_table_privilege(r, t, 'DELETE') or has_table_privilege(r, t, 'TRUNCATE')
              or has_table_privilege(r, t, 'REFERENCES') or has_table_privilege(r, t, 'TRIGGER')
              or has_any_column_privilege(r, t, 'INSERT') or has_any_column_privilege(r, t, 'UPDATE')
              or has_any_column_privilege(r, t, 'REFERENCES'))
    from roles, tbls
  union all
  -- anon reads nothing at all
  select 'anon cannot read ' || t, not has_any_column_privilege('anon', t, 'SELECT') from tbls
  union all
  -- authenticated: game_plays is fully closed
  select 'authenticated cannot read game_plays', not has_any_column_privilege('authenticated', 'public.game_plays', 'SELECT')
  union all
  -- authenticated: only harmless columns are readable
  select 'authenticated can read profiles.referral_code', has_column_privilege('authenticated', 'public.profiles', 'referral_code', 'SELECT')
  union all
  select 'authenticated cannot read profiles.referred_by', not has_column_privilege('authenticated', 'public.profiles', 'referred_by', 'SELECT')
  union all
  select 'authenticated cannot read point_transactions.referral_user_id', not has_column_privilege('authenticated', 'public.point_transactions', 'referral_user_id', 'SELECT')
  union all
  select 'authenticated can read point_transactions.amount', has_column_privilege('authenticated', 'public.point_transactions', 'amount', 'SELECT')
  union all
  -- No policy allows anything except SELECT, and none targets anon/public
  select 'only SELECT policies exist', not exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('profiles','game_plays','point_transactions') and cmd <> 'SELECT')
  union all
  select 'no policy applies to anon or public', not exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('profiles','game_plays','point_transactions') and (roles::text[] && array['anon','public']))
  union all
  -- Identity sequence of the ledger is not usable by clients
  select r || ' cannot use ledger sequence', not (has_sequence_privilege(r, 'public.point_transactions_id_seq', 'USAGE') or has_sequence_privilege(r, 'public.point_transactions_id_seq', 'UPDATE'))
    from roles
  union all
  -- Public RPC functions
  select 'anon cannot execute ' || f, not has_function_privilege('anon', f, 'EXECUTE')
    from (values ('public.claim_referral(text)'), ('public.record_play(text)'), ('public.my_referral_stats()')) x(f)
  union all
  select 'authenticated can execute ' || f, has_function_privilege('authenticated', f, 'EXECUTE')
    from (values ('public.claim_referral(text)'), ('public.record_play(text)'), ('public.my_referral_stats()'), ('public.get_leaderboard()')) x(f)
  union all
  select 'anon can execute public.get_leaderboard()', has_function_privilege('anon', 'public.get_leaderboard()', 'EXECUTE')
  union all
  -- Internal helpers are unreachable from the browser
  select r || ' cannot execute ' || f, not has_function_privilege(r, f, 'EXECUTE')
    from roles, (values ('private.try_qualify(uuid)'), ('private.release_pending(uuid)'), ('private.pending_ready(uuid)'), ('private.referral_config()'), ('private.random_token(integer)'), ('private.handle_new_user()')) x(f)
  union all
  select r || ' has no access to schema private', not has_schema_privilege(r, 'private', 'USAGE')
    from roles
  union all
  -- Deletion-safe constraints are in place (an inviter can delete their account)
  select 'constraint present: ' || c, exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = c)
    from (values ('profiles_referrer_has_timestamp'), ('profiles_qualified_was_referred'), ('profiles_no_self_referral')) x(c)
  union all
  select 'old deletion-blocking constraint removed: ' || c, not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = c)
    from (values ('profiles_referral_pair'), ('profiles_qualified_needs_referrer')) x(c)
  union all
  select 'ledger has the once-only unique constraint', exists (select 1 from pg_constraint where conrelid = 'public.point_transactions'::regclass and conname = 'point_transactions_once' and contype = 'u')
  union all
  -- The daily cap uses India Standard Time
  select 'daily cap timezone is Asia/Kolkata', (select cap_timezone from private.referral_config()) = 'Asia/Kolkata'
  union all
  -- Every SECURITY DEFINER function pins search_path (prevents search-path hijacking)
  select 'search_path pinned: ' || n.nspname || '.' || p.proname,
         exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c = 'search_path=""')
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'private') and p.prosecdef
)
select check_name, ok from checks order by ok, check_name;
