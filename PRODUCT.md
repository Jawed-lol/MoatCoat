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
- MongoDB is required for auth, history, compare, share, and schedules. Redis is
  optional: `REDIS_URL` enables the primary rate-limit counter, otherwise an
  in-memory counter per process is used.
- A background worker rescans scheduled URLs every 60 seconds and records the new
  result, so a schedule produces a grade history over time.
- Work is tracked in GitHub Issues at `Jawed-lol/MoatCoat`; the triage vocabulary is
  `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- Domain vocabulary and architecture decisions are single-context: root
  `GLOSSARY.md` plus `docs/adr/`, per `docs/agents/domain.md`. As of the design
  rebuild (commit `4fabf77`) neither exists: `PRODUCT.md` is the product truth
  and `DESIGN.md` the design contract, and the old glossary plus ADR 0001–0004
  were deleted rather than corrected — the deleted ADR 0004 was the recorded
  decision behind the scoring constants. Add `GLOSSARY.md` and `docs/adr/` back
  when a term or decision actually needs fixing in stone.
  The live scoring rules — weights, thresholds, grade boundaries, and grade-band
  messages — are versioned in `backend/src/scan/scoring/constants.ts` and are the
  single source of truth for every score the product shows.
- API documentation is served by the backend at `/api-docs` (Swagger UI).

## Capabilities and Constraints

- Scan any public URL without an account. Private, internal, and credential-bearing
  URLs are rejected server-side, and every redirect target is re-validated before
  the next fetch.
- Grade band message per score, plus per-header explanation and a concrete fix.
- Optional account unlocks history (per-user scans with only the six scored headers
  stored), share links (token-based, revocable), scheduled rescans, and side-by-side
  comparison of two scans.
- Rate limit: 100 requests/minute per IP in production, with `X-RateLimit-*` headers
  and a Redis-primary / in-memory-fallback counter.
- The client is a display and an input. It never computes a score and never decides
  whether a URL is safe to fetch.
- Claims are limited to what the code does: no prices, customer counts, benchmarks,
  or coverage promises that the implementation does not back.
- No deployment target, pricing model, or licensing terms have been decided; the
  repository records none.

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
