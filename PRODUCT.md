# Product

<!-- impeccable:product-schema 1 -->

## Product Purpose

Moat Coat is a website security-header scanner that grades public URLs A+ → F. It fetches a target site, evaluates six security headers (Content-Security-Policy, Strict-Transport-Security, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) against weighted scoring rules (CSP 30, HSTS 25, XFO 15, XCTO 10, RP 10, PP 10), and returns a scored report card with plain-English explanations and fixes. The product exists to make security-header hygiene visible and actionable for developers who ship public sites. Success means scan volume — users running scans, seeing their grade, and returning to re-scan after fixes.

## Positioning

The grading rules are the IP. Unlike generic header checkers that report presence/absence, Moat Coat applies weighted, opinionated scoring with grade boundaries (A+ 97–100 down to F 0–59) and brand-aligned cat-message feedback per grade band. Scoring and SSRF defense run entirely on the Express backend, so results cannot be forged or bypassed client-side — a claim a purely frontend scanner cannot truthfully make.

## Target User

Developers and indie hackers — individuals scanning their own projects or personal sites, typically low-frequency and self-serve, with no account required for a one-off scan.

## Product Principles

- Backend-owned scoring and SSRF defense: scoring logic and private-URL blocking are server-only, never exposed to the client.
- Public URL only: no credential-bearing URLs, no private/internal hosts, no full-header storage (scan history keeps only the six scored headers).
- No account required for a scan; optional auth unlocks history, sharing, scheduled rescans, and comparisons.
- Weighted scoring is explicit and versioned in `backend/src/scan/scoring/constants.ts` — the single source of truth for weights, thresholds, and grade boundaries.

## Evidence on Hand

- Design spec: `docs/superpowers/specs/2025-01-15-moat-cat-design.md` (header weights, grade boundaries, response shape, cat messages)
- MVP plan: `docs/superpowers/plans/2025-01-15-moat-cat-mvp.md` (phased build checklist)
- Backend: Express 5 + Bun + MongoDB, routes under `backend/src/`, 74 tests passing
- Frontend: Angular 22, routes under `frontend/src/app/`, build passing
- No press, testimonials, or live usage data yet — absences that future work must not fabricate.

## Constraints

None known beyond what the codebase already shows. No compliance requirements, must-have integrations, or deployment limits recorded.

## Platform

web
