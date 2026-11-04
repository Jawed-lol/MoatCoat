# ADR 0001: Backend-owned scanning architecture (SSRF defense + scoring secure)

## Status
Accepted

## Context
Moat Coat scans arbitrary public URLs supplied by users. The scoring logic and
SSRF defense are the product's IP and must not be bypassable or tamperable by the
client. A frontend-only scanner would expose scoring rules in client code and
allow SSRF from the user's browser.

## Decision
Scanning is orchestrated entirely by the Express backend (`POST /api/scan`):
- `scan/fetch.service.ts` performs the HTTP fetch with SSRF guards
  (`isPrivateIP`, `isBlockedHostname`) before any request is made.
- `scan/scoring/{scoring,criteria,constants}.ts` evaluates the six scored headers
  and produces the grade; these are pure, server-side functions.
- The frontend (`scan-form`, `report-card`) only submits a URL and renders the
  returned report card; it never computes scores.

Swagger UI is gated to non-production environments (`swagger.ts`) so the attack
surface stays small in prod.

## Consequences
- Positive: SSRF defense and scoring are centralized, reviewable, and client-proof.
- Positive: Backend is the single source of truth for grades; frontend cannot
  forge a result.
- Negative: Every scan requires a server round-trip and outbound HTTP fetch;
  latency and egress cost scale with scan volume.
- Negative: Backend must remain available for scanning; the frontend alone cannot
  produce a report card.

## Related
- ADR 0002 (rate limiting)
- scan/scoring/constants.ts (weights & grade boundaries)
- utils/ip.ts (SSRF guards)
