# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers and indie hackers — individuals scanning their own projects or personal
sites, typically low-frequency and self-serve. They arrive with a URL and a worry
("is my site missing security headers?") and leave with a grade they can act on.
Returning to re-scan after a fix is the core loop.

## Product Purpose

Moat Coat is a website security-header scanner that grades public URLs A+ → F. It
fetches a target site, evaluates six security headers (Content-Security-Policy,
Strict-Transport-Security, X-Frame-Options, X-Content-Type-Options,
Referrer-Policy, Permissions-Policy) against weighted scoring rules (CSP 30, HSTS
25, XFO 15, XCTO 10, RP 10, PP 10), and returns a scored report card with
plain-English explanations and fixes. The product exists to make security-header
hygiene visible and actionable for developers who ship public sites. Success means
scan volume — users running scans, seeing their grade, and returning to re-scan
after fixes.

## Positioning

The grading rules are the product. Unlike generic header checkers that report
presence or absence, Moat Coat applies weighted, opinionated scoring with explicit
grade boundaries (A+ 97–100 down to F 0–59). Scoring and SSRF defense run entirely
on the Express backend, so a result cannot be forged or bypassed client-side — a
claim a purely frontend scanner could not truthfully make. Scan history retains only
the six scored headers, never full responses or credentials.

## Operating Context

- Two apps in one repo: `backend/` (Express 5 + Bun, port 3000) and `frontend/`
  (Angular 22, port 4200). Backend dev: `bun run dev`; frontend dev: `npm start`.
- MongoDB is required for auth, history, compare, share, and schedules. The whole
  stack runs with `podman-compose up --build`.
- A background worker rescans scheduled URLs every 60 seconds and records the new
  result, so a schedule produces a grade history over time.
- Work is tracked in GitHub Issues at `Jawed-lol/MoatCoat`; the triage vocabulary is
  `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `PRODUCT.md` is the product truth and `DESIGN.md` the design contract. There is
  no `GLOSSARY.md` or `docs/adr/` yet; add them, per `docs/agents/domain.md`, when
  a term or decision needs fixing in stone.
- The live scoring rules — weights, thresholds, grade boundaries, and grade-band
  messages — live in `backend/src/scan/scoring/constants.ts` and are the single
  source of truth for every score the product shows.
- API documentation is served by the backend at `/api-docs` (Swagger UI).

## Capabilities and Constraints

- Scan any public URL without an account. Private, internal, and credential-bearing
  URLs are rejected server-side: hostnames are resolved and refused if any address
  is private, and every redirect target is re-validated before the next fetch.
- Only headers are fetched: a HEAD request, retried once as GET (body discarded)
  when a site refuses HEAD. A non-2xx response is graded but flagged on the report.
- Grade band message per score, plus per-header explanation and a concrete fix.
- Optional account unlocks history (per-user scans with only the six scored headers
  stored), share links (one revocable token per scan; sharing again reuses it),
  scheduled rescans (daily, weekly or monthly; at most 20 per account; a schedule
  pauses itself after 5 failed runs in a row), and side-by-side comparison of two of
  your own scans picked from history.
- Sessions are JWTs valid for 7 days; the app logs out when a token expires or is
  rejected.
- Rate limit: 100 requests/minute per IP, with `X-RateLimit-*` headers and an
  in-memory counter per process.
- The client is a display and an input. It never computes a score and never decides
  whether a URL is safe to fetch.
- Claims are limited to what the code does: no prices, customer counts, benchmarks,
  or coverage promises that the implementation does not back.
- It runs locally as a `podman-compose` stack (MongoDB + the app, which also serves
  the built frontend). No hosted deployment or pricing model has been decided;
  `backend/package.json` declares MIT, and there is no LICENSE file.

## Brand Commitments

- The product name is **Moat Coat** — the repository name, the domain, and the
  product all use it. "Moat" and "coat" read as defense: the barrier and the armor.
- Voice is straight and professional. The brand has **no cat persona**: no cat
  voice, cat puns, cat emoji, or mascot anywhere in product copy. Grade-band
  messages are plain, specific, and useful — the moat metaphor may be used, the cat
  may not.
- The name, the grade bands, and the six scored headers are stable; product copy
  that talks about a cat is stale by definition and gets corrected.

## Evidence on Hand

- A working full-stack product: backend API with scan, auth, history, compare,
  share, schedules, and a 60-second rescan worker; Angular frontend covering
  marketing, scan, report card, history, compare, schedule, share, login, and
  register.
- Test suites for both apps; production builds for both apps.
- The scanner itself is the only honest demonstration: any sample report shown on
  the site is synthetic unless it came from a real scan, and synthetic material is
  labeled as such.
- Absences that must not be fabricated: no press, no testimonials, no named
  customers, no usage numbers, no benchmarks, no GitHub stars, no live deployment
  URL, and no logo or mascot asset.

## Product Principles

1. **The server owns the truth.** Scoring and SSRF defense run on the backend only;
   the browser renders a decision it cannot alter.
2. **Opinionated and versioned.** Weights, thresholds, and grade boundaries are
   explicit constants with a versioned home, not a presence/absence checklist.
3. **Public URLs only, minimal retention.** Private and credential-bearing targets
   are refused, and history keeps the six scored headers — nothing more.
4. **Value before signup.** A scan requires no account; accounts unlock repetition,
   not the first result.
5. **Show the real thing.** Prove claims by running the scanner, and label any
   illustrative data as illustrative.
