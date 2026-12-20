# PlayDaily referral system: database (Stage 1)

Everything here is plain SQL. Nothing runs until you apply the migration to **your** Supabase project.

## What is in this folder

| File | Purpose |
|---|---|
| `migrations/20261207000000_referral_system.sql` | 3 tables, RLS, grants, 4 public functions, private helpers. Safe to re-run, and upgrades a project that ran the first version. |
| `verify_permissions.sql` | Read-only. Run after the migration: every row must say `ok = true`. |
| `audit_points.sql` | Read-only. Run any time: it must return **zero rows**. |
| `tests/` | Local test suite (`npm run test:db`). Uses a throwaway local PostgreSQL. Never touches Supabase. |

## One-time setup (free plan, about 15 minutes)

1. **Create a Supabase project** (free plan) at supabase.com. Pick a region near your visitors.
2. **Apply the migration:** Dashboard -> SQL Editor -> New query -> paste the whole migration file -> Run.
3. **Verify:** paste `verify_permissions.sql` -> Run. Every row must show `true`. Then run `audit_points.sql` (expect no rows).
4. **Turn off every sign-in method except Google** (Authentication -> Sign In / Providers):
   - Email: **disable** (otherwise anyone can create accounts through the API without Google).
   - Anonymous sign-ins: keep **disabled** (the default).
   - Google: enable it (step 5).
5. **Google credentials:** create the Google OAuth client and connect it to Supabase. This has enough detail to get wrong, so it has its own section: see [Google OAuth setup](#google-oauth-setup) below. Do not enable Google in Supabase until you have the Client ID and Client Secret.
6. **Authentication -> URL Configuration:** set the **Site URL** to your production URL (for local-only work, `http://localhost:3000`) and add **Redirect URLs** for `http://localhost:3000/**` and your production domain (`https://YOUR-DOMAIN/**`). The app returns users to `/signin`, which must match one of these entries. See [the three URL settings](#the-three-url-settings).
7. **Auth rate limits** (Authentication -> Rate Limits): the defaults (30 sign-ups/sign-ins per 5 minutes per IP) are fine to start.
8. **Copy the keys** (Project Settings -> API) into `.env.local` as in `.env.example`: only the **URL** and the **anon / publishable** key. The URL must be exactly `https://YOUR-PROJECT-REF.supabase.co` with nothing after it: a pasted `/rest/v1` makes the app show "Sign-in is not available" with the technical code `url_has_path`.

## Google OAuth setup

Sign-in is **Google only**. Three places must agree: Google Cloud, the Supabase dashboard and your site. The Client Secret is pasted into Supabase only. It never goes into this repository, `.env.local` or any chat.

### How the sign-in flow uses each URL

1. The visitor clicks **Continue with Google** on your site (`/signin`). The browser asks Supabase to start sign-in (PKCE flow).
2. Supabase sends the browser to Google.
3. After the visitor agrees, Google sends the browser to the **Supabase callback URL**: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`.
4. Supabase sends the browser back to your site at `https://YOUR-SITE/signin?code=...`. The app exchanges the code for a session and stores it in the browser's local storage.

### The three URL settings

| Setting | Where | What to enter | Purpose |
|---|---|---|---|
| **Authorized redirect URI** | Google Cloud, on the OAuth client | `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback` (copy it from Supabase's Google provider page) | Where Google may send users **after** sign-in. This is Supabase's address, not your site's. |
| **Authorized JavaScript origins** | Google Cloud, on the OAuth client | Your site origin only: `http://localhost:3000` for development, and `https://YOUR-DOMAIN` for production. No path, no trailing slash. | Which websites may start a Google sign-in. |
| **Site URL** and **Redirect URLs** | Supabase -> Authentication -> URL Configuration | Site URL: your main site address. Redirect URLs: `http://localhost:3000/**` and `https://YOUR-DOMAIN/**` | Where Supabase may send users **back** to your site. The app asks for `/signin`; if the address is not in this list, Supabase falls back to the Site URL instead. |

Common mix-ups: the Supabase callback goes under **redirect URIs**, never under JavaScript origins; and your own site address goes under **JavaScript origins**, never under redirect URIs. Add a new origin and redirect entry whenever you add a new domain, including a Vercel preview or production address you want to sign in from.

### Step by step

1. **Supabase first:** Authentication -> Sign In / Providers -> Google. Open the page and copy the **Callback URL (for OAuth)**. Leave Google **off** for now.
2. **Google Cloud Console:** use an existing project or create one (for example `playdaily-auth`). No billing is needed, and **no extra Google API needs enabling** for basic Sign in with Google.
3. **Google Auth Platform -> Branding:** app name and support email.
4. **Data Access:** scopes `openid`, `email` and `profile` only. Adding sensitive scopes would trigger Google's slow verification process.
5. **Audience:** choose **External**, then decide Testing or Production (next section).
6. **Clients -> Create client -> Web application:** name it (for example `PlayDaily web`), add the JavaScript origin(s) and the redirect URI from the table above, and click **Create**.
7. **Copy the Client ID and Client Secret** from Google. The Client ID is not secret. The Client Secret is: keep it in a password manager.
8. **Back in Supabase:** paste the Client ID and Client Secret into the Google provider. Leave **Skip nonce checks** and **Allow users without an email** off. Turn Google **on** and save.
9. **Check:** reload the provider page and confirm Google is still on, and that Email, Phone and Anonymous sign-ins are still off.

### Testing mode and Production mode

The consent screen's publishing status is set on **Google Auth Platform -> Audience**.

| | Testing | In production |
|---|---|---|
| Who can sign in | Only the Google accounts you list under **Test users** | Any Google account |
| Typical use | Development and your own checks | Real visitors |
| What others see | Google's "access blocked" page | Normal consent screen |
| Sessions | Google's documentation said, when this was written, that refresh tokens issued in Testing mode expire after about 7 days, so test users may be signed out after a week (check Google's current rules) | Normal |
| Warning on the consent screen | "Google hasn't verified this app" is expected | Usually none for basic scopes |

With only the `openid`, `email` and `profile` scopes, publishing to production should not need Google's verification review, but confirm on the Audience page: if Google shows a verification requirement, follow what it says. Every Google account you want to sign in while in Testing mode must be added under Test users first.

**While in Testing mode, a public "Sign in" button will not work for visitors.** Either publish the app to production before launch, or keep the sign-in links hidden until you do.

On the free Supabase plan there is no custom auth domain, so the Google consent screen shows your `YOUR-PROJECT-REF.supabase.co` address as the destination. This is expected.

### Moving from local development to production

1. Add your production origin to Google **Authorized JavaScript origins**.
2. Set Supabase **Site URL** to the production address and add `https://YOUR-DOMAIN/**` to **Redirect URLs**.
3. Keep the `http://localhost:3000` entries for local development, or remove them in a production-only project.
4. The Supabase callback URL does not change, so the Google redirect URI stays the same.
5. Publish the Google consent screen to production when you are ready for real visitors.
6. Set the same `NEXT_PUBLIC_*` variables on your host before the first build (see `.env.example`).

### Troubleshooting

| Symptom | Likely cause |
|---|---|
| Google shows `redirect_uri_mismatch` | The Supabase callback URL is missing or mistyped under **Authorized redirect URIs**. |
| Google shows "Access blocked" or "not a test user" | The app is in Testing mode and this account is not under Test users. |
| Google shows an origin error | The site's origin is missing from **Authorized JavaScript origins**, or has a path or trailing slash. |
| After signing in you land on the wrong site, or on the Site URL instead of `/signin` | `https://YOUR-SITE/**` is missing from Supabase **Redirect URLs**, so Supabase fell back to the Site URL. |
| The sign-in page says "Sign-in is not available right now" with a technical code | A problem in `.env.local`: `url_has_path` (URL ends with `/rest/v1` or similar), `bad_url`, `missing_url`, `missing_key`, `bad_key`, or `secret_key` (a secret key was used by mistake). The code never contains the actual values. |
| Sign-in works but referrals do nothing | Check that the migration was applied and that `verify_permissions.sql` shows all rows `true`. |

## Changing reward values

Edit `private.referral_config()` in the migration and run it again in the SQL editor
(it is re-runnable). Current values: 100 points to the inviter, 50 to the invitee, 3 distinct games,
20 rewarded referrals per inviter per **India Standard Time (Asia/Kolkata) calendar day**, 24-hour window for
attaching a referral to a new account. The cap's timezone is the `cap_timezone` value in the same function.
Only future rewards change; existing ledger rows are never rewritten.

## Pending referrals (daily cap)

When an inviter already has 20 rewards today, further referrals that finish their games stay **pending**.
They are released automatically, **oldest first**, when any of these happens (no extra play needed):
- the inviter opens their dashboard (`my_referral_stats()`),
- any of the inviter's invitees completes a game or claims a referral,
- the IST day changes and either of the above occurs.
"Oldest" means the moment the referral became eligible (the invitee finished the required games, or the referral
was attached, whichever is later). Nothing runs on a timer: release happens on the next call. A pending referral
whose own invitee never returns is released when the inviter next opens the dashboard.

## Deleting accounts

- An invited user deletes their account: the inviter keeps the points and the "successful" count (both are read
  from the ledger); that ledger row's `referral_user_id` becomes empty.
- An inviter deletes their account: their own ledger rows go with them. A rewarded invitee keeps its +50 and its
  `referred_at`; only `referred_by` is emptied. Pending invitees of a deleted inviter are never rewarded.
- `audit_points.sql` understands both cases and must still return zero rows.

## Security model in one minute

- Browsers hold only the public URL + anon key. No privileged key exists in this app.
- `anon` and `authenticated` roles have **no INSERT/UPDATE/DELETE/TRUNCATE** on any table.
- Signed-in users may read their own `profiles` and `point_transactions` rows (harmless columns only).
  `game_plays` is closed entirely.
- The migration changes permissions only on its own objects (including its one sequence, `point_transactions_id_seq`);
  other tables and sequences in your project are never touched. `tests/` proves this for sequences.
- Everything that changes data is a `SECURITY DEFINER` function that takes the user from `auth.uid()`,
  never from an argument. Each pins `search_path = ''`. Helpers live in the unexposed `private` schema.
- The points balance is `SUM(point_transactions.amount)`. There is no editable balance column.
- Deadlocks are avoided by design: a request takes at most one advisory lock (the inviter's) and a sweep never waits
  for a row lock (`SKIP LOCKED`). The parallel tests in `tests/run.sh` check for deadlocks.
- Duplicate rewards are blocked twice: an atomic once-only update (`qualified_at is null`) and a unique
  constraint on the ledger `(referral_user_id, reason)`.

## Known limits (by design, for the MVP)

- Game completion is reported by the browser. The server verifies *who*, *which of the 3 games*,
  *once per game*, and the reward rules, but cannot verify that a game was genuinely played.
- A second Google account can still refer the first (no device fingerprinting, as requested).
- If the daily cap (20) is reached, further referrals stay *pending* (see "Pending referrals" above). Release
  happens on the next dashboard open or invitee activity, not on a timer. Under heavy parallel load a referral
  that is being processed at that very moment is skipped by one sweep and picked up by the next, so "oldest
  first" is exact in normal use and best-effort in a race. Rewards are never duplicated or lost.
