# Security & PWA

How Exam Arena protects exams, answer keys and accounts, and how the installable app works.
For the section-account login itself see [AUTHENTICATION.md](AUTHENTICATION.md).

## Threat model in one paragraph

Students share four section accounts (BUP, Varsity, SSC, HSC). The assets worth protecting are
**answer keys and explanations** (before an exam is submitted), **each section's exam content**
(from the other sections and from anonymous visitors), **the Supabase service role key**, and
**the section passwords**. Browser inspection cannot be prevented, so nothing secret is ever sent to
the browser: every check runs on the server or in the database.

## Security checklist

| Area | Control | Where |
|---|---|---|
| Secrets | Service role key and URL are server-only env vars (no `NEXT_PUBLIC_`); `server-only` import guards the admin client | `lib/supabase/admin.ts` |
| Secrets | Section passwords exist only in local `.env.local` for provisioning; never on Vercel, never in code | `scripts/provision-accounts.ts` |
| Secrets | Build output scanned: no secret values, no service-role tokens, no `correct_answer`, no source maps | test `http-sec`/bundle scan |
| Auth | Supabase Auth; access/refresh tokens in `httpOnly`, `Secure` (prod), `SameSite=Lax` cookies | `lib/auth/supabase-auth.ts` |
| Auth | Every page, server action and data read re-verifies the token with Supabase (`getUser`), so logged-out tokens die at once | `lib/auth/session.ts` |
| Auth | Section comes only from `app_metadata` (writable only with the service role), never from the request | `verifyAccessToken` |
| Auth | Absolute session lifetime (`SESSION_MAX_AGE_HOURS`, default 72 h); refresh never extends it | `proxy.ts` |
| Auth | Logout revokes this browser's session server-side and clears cookies; purges the service-worker runtime cache | `app/actions/auth.ts`, `components/portal/logout-button.tsx` |
| Authorization | Every exam query filters by the session's section inside the SQL query; other sections' exams return 404 | `lib/exams/data.ts` |
| Answer keys | Question payload never selects `correct_answer` or explanations; scoring loads the key server-side only after submission | `getExamForTaking`, `getAnswerKey` |
| Scoring | Score computed on the server (integer hundredths, BUP/Varsity negative marking from the exam row); client scores are never accepted | `lib/exams/scoring.ts` |
| Validation | Slug regex, answers must be a plain object, every question/option id must belong to that exam, option ids ≤ 64 chars | `app/actions/submit-exam.ts` |
| Rate limiting | Failed logins: 8 per IP per account and 20 per IP per 15 min. Submissions: 120 per account+IP per minute. Postgres-backed (hashed keys), per-instance memory fallback | `lib/security/rate-limit.ts` |
| Request size | Server actions capped at 128 KB | `next.config.mjs` |
| CSRF | Server actions only accept same-origin `Origin` (Next.js built-in); cookies are `SameSite=Lax` | Next.js |
| CORS | One same-origin route (`/paper/[slug]/file`), no CORS headers: browsers block cross-origin reads | — |
| Question papers | PDFs live in the **private** Storage bucket `question-papers` (no public URL, no storage policies, so section tokens can neither list, read nor upload). The server checks the session's level, then returns a 120-second signed URL for that one published paper; other levels, unpublished papers and bad slugs get 404, signed-out requests 401 | `lib/exams/papers.ts`, `app/paper/[slug]/file/route.ts` |
| SSC / HSC portals | Every `/portal/[section]/[mode]/…` page derives the level from the session; another section's URL redirects to the account's own portal | `lib/exams/academic-route.ts` |
| Headers | Nonce CSP with `strict-dynamic`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`; HSTS (HTTPS), nosniff, Referrer-Policy, X-Frame-Options, COOP, CORP, Permissions-Policy | `proxy.ts`, `next.config.mjs` |
| Caching | Session-aware pages are `Cache-Control: private, no-store`; the service worker never caches HTML, RSC data or POSTs | `proxy.ts`, `public/sw.js` |
| Errors | Users see generic messages; Next.js hides server error details in production (digest only) | — |
| Database | RLS on all tables; anon has no access; section accounts may only `SELECT` their own published `exams` rows; questions/answers/links/assets are service-role only; no writes for anon/authenticated | `supabase/migrations/20261211_security_hardening.sql` |
| Supply chain | `npm audit`: 0 vulnerabilities; unused `cn` package removed | — |
| Repository | Question bank (answer keys) is git-ignored and untracked | `.gitignore` |

## Database (Supabase) — run once

Run `supabase/migrations/20261211_security_hardening.sql` in **Supabase Dashboard → SQL Editor**.
It is idempotent and contains everything from `20261210_section_access.sql`. It changes grants and
policies only: no data is modified. Until it runs, the app is still protected (it reads only through
the service role on the server), but a section account's raw token could list other sections' exam
*titles* through Supabase's REST API, and rate limits fall back to per-instance memory.

## Progressive Web App

- **Manifest** `app/manifest.ts` → `/manifest.webmanifest`: *Failure Academy Exam Arena* / *Exam Arena*,
  `display: standalone`, `scope: /`, `start_url: /portal?source=pwa` (opens the student's portal, or
  login), black `#090909` theme, 192/512/maskable icons.
- **Install button** (home header): shown only after the browser fires `beforeinstallprompt`, opens
  the browser's own dialog, hides once installed or when running standalone, and stays quiet for
  7 days after "cancel". On iPhone/iPad it opens a Share → Add to Home Screen guide instead
  (iOS has no install prompt); in non-Safari iOS browsers it says to open the page in Safari.
- **Service worker** `public/sw.js` (no dependencies, ~3 KB): caches only hashed build files,
  home-page images, icons and the static `/offline` page. Pages always come from the network;
  offline navigations show `/offline`. It never intercepts POSTs (login, logout, submission).
- **Offline exams**: submission is blocked with a clear message while offline (answers stay on
  the page) and is retried automatically when the connection returns. There is no offline queue.

### HTTPS requirement

Service workers and installation work only on **HTTPS** (or `localhost` during development).
Vercel serves HTTPS automatically; a custom domain must also be HTTPS. HSTS and
`upgrade-insecure-requests` are emitted only on Vercel deployments, so local HTTP testing works.

## Known limitations

- **Answer review reveals the key by design.** After submitting, a student sees correct answers and
  explanations for that exam (the product's "instant answer review"). Anyone with a section login
  can therefore learn that section's keys by submitting. Server-side attempt limits would need
  per-student accounts.
- **Shared accounts.** Everyone in a section uses one login, so actions cannot be attributed to a
  person, and the password must be rotated when it leaks.
- **Timer is enforced in the browser.** The server scores whatever arrives; it does not verify
  elapsed time (no attempt records are stored).
- **Rate limits** use the IP that Vercel reports. A whole school behind one IP shares the failed-login
  budget (20 failures / 15 min).
- **Git history** still contains 13 BUP question files (with answers) from earlier commits. Making the
  repository private, or rewriting history, removes that exposure.
- **Question papers can be saved by a determined viewer.** The viewer has no download button and the
  signed URL expires after 120 s, but anything a browser can display, its user can capture. Do not
  upload papers that must stay secret until an exam starts.
- **`style-src 'unsafe-inline'`** is needed for React style attributes and KaTeX; scripts are strictly
  nonce-based.
