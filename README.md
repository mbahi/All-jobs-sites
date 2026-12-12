# Job Match NG

Upload your CV, get scored against recent Nigerian job listings, and if
it's not matching well, request a paid, human-reviewed CV revamp.

## How matching works

No ML, no black-box "AI score" — `lib/matching/scoreMatch.js` extracts
significant terms (single words + adjacent-word phrases) from both the
CV and each job listing, and scores how much of the job's own wording
shows up in the CV. The `matched_terms` returned alongside every score
are the actual overlap, so a user can see exactly why a score is what
it is.

## CV revamps are never AI-delivered unreviewed

A paid revamp request only reaches the user after an admin has written
or approved the draft text (`app/admin`). There is no automatic
AI-generates-and-sends path — see `supabase/schema.sql`'s
`revamp_requests.status` states.

## Known limitation: job-site scrapers are unverified

`lib/scrapers/jobberman.js` and `lib/scrapers/myjobmag.js` were written
without being able to load either site from the build environment (its
network access is restricted). Their selectors are best-effort guesses,
not confirmed against the real page structure — see SETUP.md.
