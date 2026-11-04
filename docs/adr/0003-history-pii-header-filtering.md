# ADR 0003: Scan history stores only the six scored headers (PII filtering)

## Status
Accepted

## Context
Scan history persists scan results per authenticated user. Storing full response
headers would retain arbitrary header values from target sites, which may contain
PII, internal hostnames, or session tokens leaked through headers.

## Decision
`history/history.service.ts` filters headers before storage, keeping only the
six scored security headers:
`content-security-policy`, `strict-transport-security`, `x-frame-options`,
`x-content-type-options`, `referrer-policy`, `permissions-policy`.

`saveScan` applies `filterHeaders` to drop everything else; the full header set
is never written to the database.

## Consequences
- Positive: No arbitrary target-site headers are persisted; PII leakage surface
  is bounded to the six scored headers.
- Negative: Historical trend views cannot reconstruct non-scored headers; only
  scored-header status/score is available for charting.

## Related
- history/history.service.ts (filterHeaders, ALLOWED_HEADERS)
- GLOSSARY.md (scan history)
