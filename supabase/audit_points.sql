-- Reward audit. Paste into the Supabase SQL editor any time. It must return ZERO rows.
-- Each returned row describes one inconsistency between profiles and the point ledger.
-- The ledger is the source of truth: a balance is SUM(point_transactions.amount) per user.
--
-- Legitimate states this audit allows:
--   * An inviter deleted their account: their ledger rows are gone, and a rewarded invitee keeps its own
--     reward with referred_by empty (referred_at stays). That invitee has ZERO inviter rows, which is correct.
--   * An invited user deleted their account: the inviter keeps the points, and that ledger row's
--     referral_user_id becomes empty.
with
-- Every rewarded invitee must have exactly one invitee row, and exactly one inviter row while the inviter exists.
rewarded as (
  select p.id, p.referred_by,
         (select count(*) from public.point_transactions t where t.referral_user_id = p.id and t.reason = 'referral_invitee') as invitee_rows,
         (select count(*) from public.point_transactions t where t.referral_user_id = p.id and t.reason = 'referral_inviter') as inviter_rows
    from public.profiles p
   where p.qualified_at is not null
)
select 'rewarded user has the wrong number of invitee reward rows' as problem, id as user_id, invitee_rows as found
  from rewarded where invitee_rows <> 1
union all
select 'rewarded user has the wrong number of inviter reward rows (expected 1, or 0 if the inviter deleted their account)',
       id, inviter_rows
  from rewarded where inviter_rows <> case when referred_by is null then 0 else 1 end
union all
select 'reward row exists for a user who never qualified', t.referral_user_id, 1
  from public.point_transactions t join public.profiles p on p.id = t.referral_user_id
 where p.qualified_at is null
union all
select 'inviter reward went to someone other than the referrer', t.referral_user_id, 1
  from public.point_transactions t join public.profiles p on p.id = t.referral_user_id
 where t.reason = 'referral_inviter' and t.user_id is distinct from p.referred_by
union all
select 'invitee reward went to someone other than the invitee', t.referral_user_id, 1
  from public.point_transactions t
 where t.reason = 'referral_invitee' and t.user_id is distinct from t.referral_user_id
union all
-- Defence in depth (the unique constraint already prevents this)
select 'the same referral was rewarded twice', referral_user_id, count(*)
  from public.point_transactions where referral_user_id is not null
 group by referral_user_id, reason having count(*) > 1
union all
-- A rewarded user must carry the referral record
select 'rewarded user has no referral timestamp', id, 1
  from public.profiles where qualified_at is not null and referred_at is null
union all
-- Nobody may exceed the daily cap in any India Standard Time day
select 'inviter exceeded the daily cap on ' || day::text, user_id, cnt
  from (select t.user_id, (t.created_at at time zone cfg.cap_timezone)::date as day, count(*) as cnt, max(cfg.inviter_daily_cap) as cap
          from public.point_transactions t, private.referral_config() cfg
         where t.reason = 'referral_inviter'
         group by t.user_id, (t.created_at at time zone cfg.cap_timezone)::date) d
 where cnt > cap;
