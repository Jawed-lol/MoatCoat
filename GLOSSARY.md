# Moat Coat — Domain Glossary

Single-context domain vocabulary for Moat Coat. Terms here are the single source of
truth; when naming a concept in code, issues, tests, or docs, use the term as
defined here. Do not drift to synonyms the glossary explicitly avoids.

## Core domain

**Moat Cat** — The product: a website security-header scanner that grades sites
A+ → F. "Moat Cat" is the brand; the grading rules are the IP.

**Scan** — The act of fetching a public URL, reading its response headers,
evaluating the six scored security headers, and producing a scored report card.
A scan is always against a public URL; private/internal URLs are blocked (SSRF).

**Scan target** — The URL supplied to `POST /api/scan`. Stored as `url` on a
scan record. Never stores credentials or full response bodies.

**Report card** — The scan result returned to the caller: grade, score, per-header
details, explanation, fix, and cat message. Rendered by `ReportCardComponent`
at `/scan/:id`.

**Security header** — One of the six HTTP response headers Moat Coat scores:
`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`,
`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. These are the
only headers evaluated; no others contribute to the score.

**Header status** — The credit level for a single header: `full`, `partial`, or
`zero`. Color-coded: full = green / Secure, partial = yellow / Weak, zero = red /
Missing. Used in `HeaderResult.status`.

**Score** — Points earned for a header (0 to its weight) and for the whole scan
(0 to `maxScore` = 100). Header scores are weighted; the total is the sum of all
six header scores. `ScoreResult.totalScore`.

**Grade** — The letter grade for a scan, derived from `totalScore` against the
grade boundaries (A+ 97–100 … F 0–59). `ScoreResult.grade` / `gradeFromScore`.

**Grade boundary** — The min/max score range for each letter grade, defined in
`scan/scoring/constants.ts` (`GRADE_BOUNDARIES`).

**Cat message** — Brand-aligned feedback string tied to a grade band
(e.g. A+ → "Purr-fect! Your moat is impenetrable!", F → "Your moat has collapsed!").
`getCatMessage(grade)`.

**Explanation / fix** — Per-header, per-status plain-English text describing what
was found and how to remediate it. `HeaderResult.explanation` / `HeaderResult.fix`.

## Infrastructure & security

**SSRF** — Server-Side Request Forgery: the threat of scanning private or internal
URLs. Mitigated in `scan/fetch.service.ts` and `utils/ip.ts` (`isPrivateIP`,
`isBlockedHostname`) by blocking non-public hosts before fetching.

**Rate limit** — IP-based request throttling (10/min in production, 1000/min in
test). Hybrid Redis primary with in-memory fallback. `middleware/rateLimit.ts`.

**Scan history** — Persisted scan results per authenticated user. Stores only the
six scored headers (PII filtering); never full headers or credentials.
`history/history.service.ts`.

**Share token** — A revocable public URL that exposes one scan to anyone with the
link. `shareController` / `generateShareToken` / `revokeShareToken`.

**Schedule** — A recurring rescan of a URL at a fixed frequency (daily/weekly/
monthly). `schedule/*`.

**Comparison** — A side-by-side diff of two scans (grade delta, score delta,
header diff). `compare/compare.controller.ts`.

**Health check** — `GET /health` reports API and database connectivity.
`isDBHealthy()` in `db/mongo.ts`.

## Boundaries (terms to avoid)

Do not use these as synonyms for the terms above:

- "audit" — not a domain concept; Moat Coat performs **scans**, not audits.
- "report" — use **report card** for the per-scan output.
- "assessment" — use **scan** or **grade**.
- "website" / "site" — use **scan target** or **URL** when referring to the
  target being scanned; "website" is acceptable only in user-facing copy.
