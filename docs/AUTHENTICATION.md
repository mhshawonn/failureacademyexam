# Section accounts & exam access

Exam Arena uses four **shared section accounts**. There is no sign-up, no
student profile and no attempt history: results are calculated on the server
and shown only in the browser that submitted them.

| Username  | Portal            | Sees                         |
|-----------|-------------------|------------------------------|
| `BUP`     | `/portal/bup`     | Admission → BUP exams only   |
| `Varsity` | `/portal/varsity` | Admission → Varsity exams only |
| `SSC`     | `/portal/ssc`     | SSC exams only               |
| `HSC`     | `/portal/hsc`     | HSC exams only               |

Usernames are case-insensitive. BUP and Varsity portals carry the joint
**Alma Mater × Failure Academy** identity; SSC and HSC carry Failure Academy only.

## How it works

- **Supabase Auth** holds the four accounts (passwords stored only as hashes by
  Supabase). Each account's section is in `app_metadata.section`, which only the
  service role can change: users cannot alter their section.
- **Username → account** mapping is server-side (`lib/auth/sections.ts`,
  `lib/auth/supabase-auth.ts`). The internal account emails are never shown.
- **Login** (`app/actions/auth.ts`) is a server action. On success it sets three
  `httpOnly`, `SameSite=Lax` (and `Secure` in production) cookies: the Supabase
  access token, refresh token, and the absolute session end. Page JavaScript
  cannot read them.
- **Every protected request is verified on the server** (`lib/auth/session.ts`):
  the access token is checked with Supabase Auth (`getUser`), so logged-out
  sessions are rejected even if a token was copied. The section always comes
  from the verified user, never from the URL or the request.
- **Data access is scoped by section in the database query**
  (`lib/exams/data.ts`): exam lists, exam pages and the scoring action only ever
  query the session's own section. Another section's exam is indistinguishable
  from a missing one (404).
- **`proxy.ts`** refreshes the access token before it expires and sends visitors
  without a session to `/login`. It is not the security boundary; the checks
  above are.
- **Sessions** last `SESSION_MAX_AGE_HOURS` (default 72 h) from login; refreshes
  never extend that. **Logout** revokes only that browser's session (other
  students on the same shared account stay signed in) and clears the cookies.
- The homepage is public but shows only section names and aggregate counts.

## Setup

1. Put the server variables in `.env.local` (see `.env.example`) and in Vercel:
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (optionally `SESSION_MAX_AGE_HOURS`).
2. Put the four passwords in `.env.local` **only** (min. 10 characters):
   `BUP_INITIAL_PASSWORD`, `VARSITY_INITIAL_PASSWORD`, `SSC_INITIAL_PASSWORD`,
   `HSC_INITIAL_PASSWORD`.
3. Provision:
   ```bash
   npm run provision:accounts -- --dry-run          # preview
   npm run provision:accounts                       # create missing accounts / fix sections
   npm run provision:accounts -- --reset-passwords  # set passwords of existing accounts
   ```
   The script never prints passwords and is safe to re-run.
4. Run `supabase/migrations/20261210_section_access.sql` once in the Supabase
   SQL Editor (database-level rules for any direct API access; see the file).

## Changing a password

Edit the variable in `.env.local`, then run
`npm run provision:accounts -- --reset-passwords`. Existing sessions stay valid
until they expire or log out.

## Operational note: Supabase Auth rate limits

All logins reach Supabase from the server, so many students signing in at
once (e.g. at the start of a live exam) share one origin. If students see
"Too many sign-in attempts", raise the sign-in and token-refresh limits in
Supabase Dashboard → Authentication → Rate Limits.
