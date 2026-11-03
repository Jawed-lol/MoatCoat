# Bug fix plan — MoatCoat

Status: **PLANNED, not executed.** Awaiting your go-ahead before any code changes.

Source: full codebase audit (all 41 source files in `backend/src` and `frontend/src`).

## Bugs found

| # | Severity | Bug | Files | Impact |
|---|---|---|---|---|
| 1 | **Critical** | Header case mismatch — scans always return grade F / score 0 | `backend/src/scan/fetch.service.ts`, `backend/src/scan/scoring/scoring.ts`, `backend/src/scan/scan.service.ts` | Core feature broken: every scan reports all headers missing regardless of actual response headers |
| 2 | High | CORS origin default is `localhost:4201`, frontend runs on `4200` | `backend/src/index.ts` | Direct frontend→backend API calls blocked by browsers (CORS) |
| 3 | Medium | SSRF hostname check is dead code — `isPrivateIP(url.hostname)` never matches domain names | `backend/src/scan/fetch.service.ts` | SSRF protection weaker than intended for hostname targets |
| 4 | Medium | Frontend bypasses `ScanService` for raw `fetch()` in history/report-card/compare | `frontend/src/app/history/history.ts`, `frontend/src/app/report-card/report-card.ts`, `frontend/src/app/compare/compare.ts` | Inconsistent API access; auth/error logic duplicated in 4 places |
| 5 | Low | JWT secret has guessable default `dev-secret-change-in-production` | `backend/src/auth/auth.service.ts` | Token forgery possible if `JWT_SECRET` not set in production |
| 6 | Low | Scan controller maps HTTP status by matching substrings in error messages | `backend/src/scan/scan.controller.ts` | Status mapping silently breaks if `FetchError` messages change |

## Forward path (expand → migrate → verify → contract)

Per migration contract: no destructive steps; each stage is independently verifiable and rollback-able. Bug fixes are code-only — no data migration needed.

### Stage 0 — Baseline (prerequisite)
1. Confirm clean tree on `chore/upgrade-dependencies` (current branch).
2. Capture baseline: backend `bun test` (74 pass / 0 fail), frontend `npm run build` (green).
3. Save baseline evidence for rollback comparison.

### Stage 1 — Bug 1: Header case mismatch (Critical)
Root cause: `fetch.service.ts` lowercases all header keys (`headers[key.toLowerCase()] = value`), but `scoring.ts` and `scan.service.ts` look up mixed-case keys (`headers['Content-Security-Policy']`), which always miss.

**Changes:**
- `backend/src/scan/scoring/scoring.ts`: look up headers case-insensitively — build a lowercase-keyed view once and use lowercase keys for all lookups.
- `backend/src/scan/scan.service.ts`: same case-insensitive lookup for `headerMap[...]`.
- Add regression test: feed mixed-case headers through `scanUrl` end-to-end and assert non-zero score when headers present.

**Verification:** `bun test` must remain 74 pass / 0 fail plus new regression test passing. Manual: `POST /api/scan` on a site with headers returns score > 0.

**Rollback:** revert the 2 files; tests return to previous (all-passing-but-wrong) state.

### Stage 2 — Bug 2: CORS origin mismatch (High)
**Change:**
- `backend/src/index.ts`: default CORS origin `'http://localhost:4201'` → `'http://localhost:4200'`. (Better: accept both `4200` and `4201` via an array or echo origin; keep it simple — default to 4200, allow `CORS_ORIGIN` env override.)

**Verification:** backend `bun test` green; frontend dev server (already proxied) + direct `curl -H "Origin: http://localhost:4200"` to backend gets `Access-Control-Allow-Origin: http://localhost:4200`.

**Rollback:** revert `index.ts` CORS line.

### Stage 3 — Bug 3: SSRF hostname check dead code (Medium)
**Change:**
- `backend/src/scan/fetch.service.ts`: resolve DNS for *all* non-IP hostnames before the private-IP check (not just when `!url.hostname.match(/^\d/)`), so private-IP blocking applies to domain targets too. Keep the DNS-rebinding TOCTOU note as a known limitation.

**Verification:** `bun test` green; unit test asserting `fetchHeaders('http://127.0.0.1')` and `fetchHeaders('http://localhost')` throw `FetchError` code `BLOCKED` (already partially covered).

**Rollback:** revert `fetch.service.ts` hostname-check block.

### Stage 4 — Bug 4: Frontend raw `fetch()` duplication (Medium)
**Change:**
- `frontend/src/app/history/history.ts`: use `ScanService` (or a shared API service) instead of raw `fetch('/api/history/...')`.
- `frontend/src/app/report-card/report-card.ts`: same for `/api/history/:id`.
- `frontend/src/app/compare/compare.ts`: same for `/api/compare`.
- Consolidate auth-header injection through `AuthService.getAuthHeaders()` already used.

**Verification:** frontend `npm run build` green; runtime: history page loads, report card loads, compare works (via dev proxy to backend).

**Rollback:** revert the 3 frontend component files.

### Stage 5 — Bug 5: JWT secret default (Low)
**Change:**
- `backend/src/auth/auth.service.ts`: remove the hardcoded default; require `JWT_SECRET` env var. Throw a clear startup error if missing in non-test environments. Tests set `JWT_SECRET` explicitly.

**Verification:** backend `bun test` green (tests set `JWT_SECRET`); app fails fast with clear message if `JWT_SECRET` absent.

**Rollback:** restore default fallback line.

### Stage 6 — Bug 6: Fragile error-message matching (Low)
**Change:**
- `backend/src/scan/scan.controller.ts`: switch from substring matching on error messages to matching on `FetchError.code` ('BLOCKED' → 400, 'TIMEOUT' → 502, 'NETWORK_ERROR' → 502, default → 500). `fetch.service.ts` already defines these codes.

**Verification:** backend `bun test` green; error-path tests still pass.

**Rollback:** revert controller error handling.

## Rollback path (global)

At any stage: `git checkout main -- <changed files>` or `git reset --hard <baseline-commit>`, reinstall if needed, re-run the stage's verification. Because stages are sequential and each requires green tests before proceeding, rollback never loses more than one stage's work.

No data changes, so no data rollback needed. `package.json`/`lockfile` unchanged by bug fixes.

## Acceptance conditions (all must be green before declaring done)

- [ ] Backend `bun test`: 74+ pass, 0 fail (original 74 + new regression tests)
- [ ] Frontend `npm run build`: green
- [ ] `POST http://localhost:3000/api/scan` returns score > 0 for a site with security headers (was always 0)
- [ ] CORS `Access-Control-Allow-Origin: http://localhost:4200` present on backend responses
- [ ] `fetchHeaders` throws `FetchError` code `BLOCKED` for private IPs and localhost
- [ ] Frontend history/report-card/compare pages load via proxy
- [ ] App fails fast if `JWT_SECRET` missing (non-test)

## Scope decision needed

I can execute all 6 stages, or just the critical+high (Stages 1–2), or a custom subset. Which would you like?
