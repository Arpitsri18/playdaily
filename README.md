# PlayDaily

PlayDaily is a fast, free entertainment website: a fresh daily challenge, quick quizzes and a set of handy online tools. Everything works **without an account**. Signing in with Google is optional and is only used by the referral programme.

The site is built to be cheap to run (static pages, no custom server code) and to earn through ads, affiliate links and sponsors. No ad network or analytics script is active yet.

## Features

**Games and entertainment**
- Daily Brain Quiz: five new questions every day, the same for everyone.
- Guess the Movie: a daily emoji puzzle with six guesses and hints.
- Memory Match: three difficulty levels, with best scores saved on your device.

**Online tools (all run in your browser)**
Age Calculator, Percentage Calculator, Word Counter, QR Code Generator, Password Generator, Unit Converter, BMI Calculator, Discount Calculator, GST Calculator, Typing Speed Test and Case Converter.

**Site**
- Light and dark theme, mobile-first responsive layout, site search.
- SEO: per-page metadata, canonical URLs, sitemap, robots.txt, structured data and generated social images.
- About, Contact, Privacy Policy and Terms pages.
- Security headers on every response (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` / `frame-ancestors`, `Permissions-Policy`).
- Ad slots are placeholders only. No ads are served.

**Optional accounts and referrals (working)**
- Sign in with Google only (no email or password sign-up).
- Referral dashboard (`/referrals`) with a personal share link, points and progress.
- Public leaderboard (`/leaderboard`) showing only generated player names.
- Game completion is reported to the database so it counts towards the referral reward.
- Rewards: 100 points to the inviter and 50 to the invitee once the invitee finishes 3 different games, with a daily cap of 20 rewarded referrals per inviter. Points have no cash value. All reward logic runs inside the database, never in the browser.
- `/signin`, `/referrals` and `/leaderboard` are `noindex` and are not in the sitemap.

## Pending development

The referral system works, but these items are **not finished** and are planned for later:

- [ ] **Full two-account referral reward test on a live Supabase project** (claim, qualification, 100 and 50 points). The logic is covered by the local database tests, but this end-to-end run has not been done yet.
- [ ] Referral system improvements (to be defined).
- [ ] Self-service account deletion. Today a deletion request is handled by email, as described in the Privacy Policy.
- [ ] Ad placeholder accessibility clean-up (labels and contrast), before real ads are added.
- [ ] Dark-mode contrast of the primary purple buttons.
- [ ] Browser (end-to-end) tests are not part of this repository yet.

Known limits of the referral MVP: the browser reports which games were finished (the server cannot prove they were played), plays finished while signed out are not counted, and a second Google account can refer the first.

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router) with React 19 and TypeScript |
| Styling | Tailwind CSS 4 |
| Auth and database | Supabase (Google sign-in, PostgreSQL, row-level security), used only for the optional referral features |
| Supabase client | `@supabase/supabase-js`, loaded lazily so pages that never sign anyone in do not download it |
| Tests | Vitest (unit tests) and plain SQL tests on a throwaway local PostgreSQL |
| Hosting (planned) | Vercel |

The only runtime dependencies are `next`, `react`, `react-dom`, `qrcode` and `@supabase/supabase-js`.

> **Note for contributors:** this project uses Next.js 16, which differs from older versions. See `AGENTS.md` and the docs in `node_modules/next/dist/docs/` before changing framework code.

## Project structure

```
src/app/            Pages and routes (games, tools, legal pages, sign-in, referrals, leaderboard)
src/components/     UI: layout, games, tools, auth, ad slots
src/content/        Game and tool registry, quiz and movie data
src/lib/            Logic: SEO, storage, Supabase client, referral and game tracking helpers
tests/              Unit tests (Vitest)
supabase/           Database migration, verification scripts and database tests
```

## Local setup

**Requirements:** Node.js 20.9 or newer (developed on Node 22) and npm.

```bash
npm ci
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:3000>.

The site runs fully without Supabase. If the two variables below are missing or invalid, the sign-in page shows "Sign-in is not available right now" with a short technical code, and every game and tool still works.

### Environment variables

Put these in `.env.local`, which is git-ignored. Never commit it.

| Variable | Required | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | for sign-in and referrals | Your project URL, exactly `https://<project-ref>.supabase.co`. No trailing path: do **not** add `/rest/v1`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | for sign-in and referrals | The **publishable** (or legacy `anon`) key from Supabase → Project Settings → API. |
| `NEXT_PUBLIC_SITE_URL` | optional | The public site address, used for canonical URLs and the sitemap. Defaults to the Vercel production domain, then `http://localhost:3000`. |

Important:
- Both Supabase values are **public by design**: they are sent to the browser. The database is protected by row-level security and function permissions.
- **Never** use the `service_role` or secret key anywhere in this app. The app refuses to start sign-in if it is given one, and it is not needed.
- `NEXT_PUBLIC_*` values are read when the server starts or the site is built. Restart `npm run dev` after changing them.

## Supabase setup (referral features)

Only needed if you want sign-in and referrals. The full guide, with the security model, is in [`supabase/README.md`](supabase/README.md). In short:

1. **Create a Supabase project** (the free plan is enough).
2. **Apply the migration:** SQL Editor → paste `supabase/migrations/20261207000000_referral_system.sql` → Run. It is safe to run more than once. Treat it as frozen: do not edit it casually, because the verification and tests are written against it.
3. **Verify:** run `supabase/verify_permissions.sql` (every row must be `true`), then `supabase/audit_points.sql` (must return no rows).
4. **Authentication → Sign In / Providers:** turn **Email**, **Phone** and **Anonymous sign-ins** off. Turn **Google** on.
5. **Google Cloud Console → Google Auth Platform:**
   - Branding: app name and support email. Data access: scopes `openid`, `email`, `profile` only. No extra Google APIs are needed.
   - Audience: External. In **Testing** mode only listed test users can sign in. Publish to **In production** before real visitors need to sign in.
   - Clients → Create client → **Web application**:
     - **Authorized JavaScript origins:** your site origin(s), e.g. `http://localhost:3000` and later your production origin (origin only, no path).
     - **Authorized redirect URI:** the callback shown on Supabase's Google provider page, `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Paste the Client ID and Client Secret into Supabase's Google provider yourself. The secret stays in Supabase and is never stored in this repository.
6. **Authentication → URL Configuration:** set the Site URL, and add redirect URLs for `http://localhost:3000/**` and your production domain.
7. **Copy the URL and publishable key** into `.env.local` (see above).

Reward values, the daily cap and the cap's timezone (India Standard Time) live in one place: `private.referral_config()` inside the migration.

## Testing

```bash
npm run lint        # ESLint
npx tsc --noEmit    # TypeScript (run after the first dev or build, which generates Next's route types)
npm test            # unit tests (Vitest)
npm run build       # production build
npm run test:db     # referral database tests (see below)
```

`npm run test:db` checks the migration, permissions and referral rules, including parallel-request and deadlock tests. It starts a **throwaway local PostgreSQL** and never touches Supabase. It needs `bash` and the PostgreSQL 16 server binaries (set `PG_BIN` if they are not in `/usr/lib/postgresql/16/bin`). On Windows, run it in WSL.

The unit tests need no Supabase settings and make no network calls. Neither test suite ever contacts a real Supabase project.

## Deployment notes (planned, not yet deployed)

The site is intended for Vercel. When deploying:
- Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL` in the Vercel project settings **before the first build**, because Next.js inlines them at build time.
- Add the production URL to Supabase (Site URL and redirect URLs) and to the Google client (Authorized JavaScript origins).
- Replace placeholder content as needed (for example the contact details in `src/lib/site.ts`).
- On the free Supabase plan a project pauses after about a week of inactivity. Sign-in and the leaderboard stop working until it is resumed. The rest of the site is unaffected.

## Privacy and security

- Tool input stays in the browser. Game progress, theme and best scores are kept in `localStorage`.
- Accounts store an email and a generated player name. Other players never see names or emails. See the Privacy Policy page for details.
- No passwords, API secrets or private keys belong in this repository. `.env*` files are git-ignored, except `.env.example`, which contains placeholders only.
