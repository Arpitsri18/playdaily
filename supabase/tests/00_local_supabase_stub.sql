-- LOCAL TEST DATABASE ONLY. Never run this against a real Supabase project.
-- It recreates the parts of Supabase the migration depends on (roles, auth.users, auth.uid(),
-- and Supabase's generous default privileges) so the migration is tested against realistic defaults.
\set ON_ERROR_STOP on

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  created_at timestamptz not null default now()
);
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

-- Same as Supabase: schema usage and "grant everything on new objects" for the API roles.
grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

-- Test helpers
create schema test;
grant usage on schema test to anon, authenticated;

create function test.admin() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;

create function test.login(p_user uuid) returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

create function test.login_without_identity() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
  set local role authenticated;
end $$;

create function test.anon() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
end $$;

create function test.make_user() returns uuid language plpgsql as $$
declare v uuid := gen_random_uuid();
begin
  reset role;
  insert into auth.users (id, email) values (v, 'user-' || replace(v::text, '-', '') || '@example.test');
  return v;
end $$;

create function test.code_of(p_user uuid) returns text language plpgsql as $$
declare c text;
begin
  select referral_code into c from public.profiles where id = p_user;
  return c;
end $$;

create function test.ok(p_name text, p_cond boolean) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_name; end if;
  raise notice 'PASS: %', p_name;
end $$;

-- Complete all three games as the given user (must be called from admin context).
create function test.play_all(p_user uuid) returns void language plpgsql as $$
begin
  perform test.login(p_user);
  perform public.record_play('daily-brain-quiz');
  perform public.record_play('guess-the-movie');
  perform public.record_play('memory-match');
  perform test.admin();
end $$;

-- New user who joins through inviter's code and completes all three games.
create function test.make_success(p_inviter uuid) returns uuid language plpgsql as $$
declare v uuid := test.make_user(); c text := test.code_of(p_inviter);
begin
  perform test.login(v);
  perform public.claim_referral(c);
  perform test.admin();
  perform test.play_all(v);
  return v;
end $$;

-- ---------------------------------------------------------------------------
-- Unrelated sequence, to prove the migration leaves other objects' permissions alone.
-- Created BEFORE the migration. Supabase's default privileges (above) already grant it to anon/authenticated/
-- service_role; we add a dedicated role and a PUBLIC grant on top, then snapshot every sequence's ACL.
-- ---------------------------------------------------------------------------
create role seq_test_role nologin;
create sequence public.unrelated_seq;
grant usage, select, update on sequence public.unrelated_seq to seq_test_role;
grant usage on sequence public.unrelated_seq to public;
create table test.seq_acl_before as
  select c.relname::text as seq, a.grantee::text as grantee, a.privilege_type::text as privilege
    from pg_class c cross join lateral aclexplode(c.relacl) a
   where c.relkind = 'S' and c.relnamespace = 'public'::regnamespace;
