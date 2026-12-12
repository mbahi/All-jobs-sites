# Setup

## 1. Supabase

Create a project (same process as the Trade Journal project), then run
`supabase/schema.sql` in its SQL Editor.

Get these from Settings > API:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — **keep this one secret**, never
  `NEXT_PUBLIC_`. It bypasses Row Level Security entirely; only ever
  used server-side for the scraper and the admin review routes.

## 2. Paystack

Create a Paystack account, then from the dashboard's API Keys page get:
- `PAYSTACK_SECRET_KEY` (server-only)
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`

Under Settings > API Keys & Webhooks, set the webhook URL to
`https://<your-deployed-domain>/api/paystack/webhook` once deployed.

## 3. Admin access

Set `ADMIN_EMAILS` to a comma-separated list of the auth account
email(s) that should see `/admin` (e.g. your own signup email).

## 4. Scraper cron

Set `CRON_SECRET` to any random string — Vercel automatically attaches
it as `Authorization: Bearer <value>` on the scheduled call to
`/api/scrape/run` defined in `vercel.json` (every 6 hours). The name
must be exactly `CRON_SECRET` for Vercel to pick it up automatically.

## 5. Site URL

Set `NEXT_PUBLIC_SITE_URL` to your deployed domain, e.g.
`https://job-match-ng.vercel.app` — used as the Paystack checkout's
return URL.

## 6. The scraper selectors are unverified — this needs your help

`lib/scrapers/jobberman.js` and `lib/scrapers/myjobmag.js` were written
without being able to load either site from this environment (its
network is restricted to an allowlist that doesn't include them). Their
CSS selectors are a best-effort guess at a typical job-board page
structure, not confirmed against the real one.

To fix this properly, either:
- Visit a job-search results page on each site, view page source
  (or save the page as HTML), and share that with me — I can then
  write selectors against the real structure, or
- If this environment's network policy can be widened to allow
  `jobberman.com` and `myjobmag.com`, I can fetch and verify directly.

Until one of those happens, treat the scraper results as unverified —
test `/api/scrape/run` manually (with the `CRON_SECRET` header) once
deployed and check what actually lands in `job_listings`.

## What's real vs. placeholder

- Auth, CV upload/parsing, matching, revamp-request + Paystack
  checkout flow, webhook-gated payment confirmation, and the
  admin-review-before-delivery workflow are all real and tested
  (build passes, matching logic has a regression-tested suite).
- The scraper selectors are placeholders (see above) — nothing else
  depends on them being exactly right to function; `job_listings` will
  just stay empty (or get wrong data) until they're fixed.
- CV revamp drafting is a fully manual admin step in this version (the
  admin writes/pastes the revamp text) — no AI-drafting integration yet.
  This was a deliberate scope decision to prove out the match → pay →
  review → deliver loop first, not a missing feature by oversight.
