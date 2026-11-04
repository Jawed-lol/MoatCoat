# Audit Fix Plan — MoatCoat

Status: **PLANNED, not executed.** Based on ponytail-audit findings (20 issues).

Source: `ponytail-audit` report. Priority order: Must Fix → Should Fix → Nice to Have.

---

## Stage Overview

| Stage | Focus | Issues | Est. Effort |
|-------|-------|--------|-------------|
| 1 | Critical security & data integrity | #1, #2, #3, #4, #5, #7, #8 | High |
| 2 | Auth & session hardening | #5, #6, #9, #10 | Medium |
| 3 | Reliability & concurrency | #3, #4, #12, #19 | Medium |
| 4 | Frontend security & DX | #10, #13, #13b, #20 | Low |
| 5 | Code quality & lean | #11, #14, #15, #16, #17, #18 | Low |

---

## Stage 1: Critical Security & Data Integrity (Must Fix)

### Issue #2 — Rate limiter in-memory Map (fails under multiple processes)
**File:** `backend/src/middleware/rateLimit.ts`
**Fix:** Replace `Map` with Redis (ioredis) or MongoDB TTL collection.
- Add `ioredis` dependency
- Create `RateLimiter` class using Redis sorted set with TTL
- Fallback to in-memory for local dev (no Redis)

**Acceptance:** `bun test` passes; rate limit works across multiple `bun run dev` processes.

---

### Issue #3 — Cron worker no locking (duplicate scheduled scans)
**File:** `backend/src/schedule/cron.worker.ts`
**Fix:** Atomic claim via `findOneAndUpdate` before running scan.
```typescript
const claimed = await schedules.findOneAndUpdate(
  { _id: schedule._id, nextRunAt: { $lte: new Date() }, isActive: true },
  { $set: { nextRunAt: calculateNextRun(new Date(), schedule.frequency) } },
  { returnDocument: 'after' }
);
if (!claimed) continue;
```

**Acceptance:** Two concurrent cron workers don't double-run same schedule.

---

### Issue #4 — MongoDB connection not resilient
**File:** `backend/src/db/mongo.ts`
**Fix:** Add retry with exponential backoff (max 5 retries, 1s base). Add `/health` endpoint that checks DB connectivity.
- Wrap `client.connect()` in retry loop
- Add `isHealthy()` method that pings DB
- Update `index.ts` health endpoint to return `{ status: 'ok', db: true/false }`

**Acceptance:** App survives MongoDB primary step-down; `/health` reflects DB status.

---

### Issue #5 — JWT test fallback leaks to production
**File:** `backend/src/auth/auth.service.ts:8-12`
**Fix:** Remove `NODE_ENV === 'test'` fallback. Always require `JWT_SECRET`.
- Delete fallback block
- Update test setup to set `JWT_SECRET=test-secret` explicitly
- Ensure CI sets it

**Acceptance:** App throws clear error if `JWT_SECRET` missing; tests pass with explicit secret.

---

### Issue #7 — Scan history stores full headers (PII leakage)
**File:** `backend/src/history/history.service.ts:15-25`
**Fix:** Filter headers before storage. Keep only the 6 scored headers.
```typescript
const ALLOWED_HEADERS = new Set([
  'content-security-policy',
  'strict-transport-security',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy'
]);
const filteredHeaders = headers.filter(h => ALLOWED_HEADERS.has(h.name.toLowerCase()));
```

**Acceptance:** Stored scan documents contain only 6 headers; shared scans don't leak `Server`, `X-Powered-By`, etc.

---

### Issue #8 — URL validation allows credentials (credential leakage)
**File:** `backend/src/middleware/validation.ts`
**Fix:** Add Zod refine to reject `user:pass@` in URL.
```typescript
.refine(url => !url.match(/https?:\/\/[^:@]+:[^:@]+@/), 'URLs with credentials not allowed')
```

**Acceptance:** `https://user:pass@evil.com` → 400 error.

---

## Stage 2: Auth & Session Hardening

### Issue #6 — Missing password reset / email verification
**Files:** `backend/src/auth/auth.service.ts`, new routes in `index.ts`
**Fix:** 
- Add `forgotPassword(email)` → generates reset token, stores hash + expiry in user doc, sends email (stub)
- Add `resetPassword(token, newPassword)` → validates token, updates passwordHash
- Add `verifyEmail(token)` → marks user verified
- Add email service abstraction (console.log for dev, SMTP for prod)
- Rate limit login per account (5 attempts / 15 min per email)

**Acceptance:** User can reset password via email link; unverified accounts can't login.

---

### Issue #9 — Error messages leak internals in production
**File:** `backend/src/scan/scan.controller.ts:18-25`
**Fix:** Always return generic message in production. Log full error server-side.
```typescript
function getErrorMessage(message: string): string {
  if (isProduction) {
    if (message.includes('Blocked')) return 'Invalid URL';
    if (message.includes('timeout') || message.includes('Timeout')) return 'Request timed out';
    if (message.includes('fetch') || message.includes('DNS') || message.includes('network'))
      return 'Failed to reach target';
    return 'Internal server error'; // never raw message
  }
  return message;
}
```
Also: wrap all catch blocks to log `err` and return sanitized message.

**Acceptance:** No stack traces or internal details in API responses in production.

---

### Issue #10 — JWT in localStorage (XSS steals tokens)
**File:** `frontend/src/app/shared/services/auth.service.ts`
**Fix (phased):**
1. **Immediate:** Add `HttpOnly` cookie support in backend (`cookie-parser`, `res.cookie('token', ..., { httpOnly: true, secure: true, sameSite: 'lax' })`). Frontend reads from cookie via `withCredentials: true`.
2. **Fallback:** Keep localStorage for now, add `XSS` warning in README.
3. **Ideal:** Full HttpOnly cookie + CSRF token (double-submit cookie).

**Acceptance (MVP):** Token stored in HttpOnly cookie; localStorage cleared. `withCredentials: true` on all API calls.

---

## Stage 3: Reliability & Concurrency

### Issue #12 — Cron worker lacks graceful shutdown
**File:** `backend/src/schedule/cron.worker.ts`
**Fix:** Add SIGTERM/SIGINT handlers.
```typescript
let shuttingDown = false;
process.on('SIGTERM', () => { shuttingDown = true; });
process.on('SIGINT', () => { shuttingDown = true; });

// In loop:
if (shuttingDown) break;
```
Add `process.on('beforeExit', async () => { await closeDB(); })`.

**Acceptance:** `docker stop` or `pkill` waits for current scan to finish, updates `nextRunAt`, exits cleanly.

---

### Issue #19 — Test files `bun:test` import error
**File:** `backend/tsconfig.json`
**Fix:** Add `"types": ["bun"]` to `compilerOptions`.
```json
"compilerOptions": {
  ...
  "types": ["bun"]
}
```

**Acceptance:** `bunx tsc --noEmit` clean; `bun test` works.

---

## Stage 4: Frontend Security & DX

### Issue #13 — Frontend scan form allows `javascript:` URLs
**File:** `frontend/src/app/scan-form/scan-form.ts`
**Fix:** Strengthen validator regex.
```typescript
Validators.pattern('^https?://[^\\s/$.?#].[^\\s]*$')
```

**Acceptance:** `javascript:alert(1)` → form validation error.

---

### Issue #13b — `console.error` in bootstrap
**File:** `frontend/src/main.ts:5`
**Fix:** Use Angular's `ErrorHandler` or remove catch.
```typescript
bootstrapApplication(App, appConfig); // let Angular handle errors
```

**Acceptance:** No `console.error` in production build.

---

### Issue #20 — Spec files import wrong class names
**Files:** `frontend/src/app/*/*.spec.ts`
**Fix:** Already fixed in recent commit. Verify all 8 specs import `XComponent` not `X`.

**Acceptance:** `npx tsc --noEmit -p tsconfig.app.json` clean.

---

## Stage 5: Code Quality & Lean

### Issue #11 — Duplicate header evaluation logic
**Files:** `backend/src/scan/scan.service.ts`, `backend/src/scan/scoring/scoring.ts`
**Fix:** Have `scoreHeaders` return full header array with `present`/`value`. Remove manual building in `scan.service.ts`.
- Modify `ScoreResult` to include `headers: HeaderResult[]`
- `scan.service.ts` calls `scoreHeaders` and uses returned array directly.

**Acceptance:** `scan.service.ts` reduced by ~40 lines; single source of truth.

---

### Issue #14 — Rate limiter cleanup O(n) per request
**File:** `backend/src/middleware/rateLimit.ts`
**Fix:** Replace full Map iteration with lazy cleanup (probabilistic 1% chance per request) or Redis TTL (if Stage 1 done).
```typescript
if (Math.random() < 0.01) cleanup(); // ~1% of requests
```

**Acceptance:** No full Map scan on every request.

---

### Issue #15 — Scoring constants duplication
**Files:** `backend/src/scan/scoring/constants.ts`, `scoring.ts`
**Fix:** Ensure `constants.ts` is single source; `scoring.ts` imports only. Remove any re-declarations.

---

### Issue #16 — Dual localStorage restore race
**Files:** `frontend/src/app/shared/services/auth.service.ts`, `scan.service.ts`
**Fix:** `AuthService` owns token; `ScanService` gets headers via `AuthService.getAuthHeaders()`. Remove `restoreFromStorage` from `ScanService`.

---

### Issue #17 — `calculateNextRun` mutates Date
**File:** `backend/src/schedule/schedule.service.ts:140-155`
**Fix:** Add comment or use `new Date(base.getTime())` for clarity.

---

### Issue #18 — Swagger UI exposed in production
**File:** `backend/src/swagger.ts`
**Fix:** Disable in production or protect with auth.
```typescript
if (process.env.NODE_ENV !== 'production') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}
```

---

## Rollback Strategy
Each stage is independently revertable:
- `git revert <commit>` or `git checkout HEAD -- <files>`
- Database migrations (if any) have down migrations
- Feature flags for staged rollouts

## Acceptance Criteria (All Stages)
- [ ] `bun test` — 74 pass / 0 fail
- [ ] `bunx tsc --noEmit` — clean
- [ ] `npx tsc --noEmit -p tsconfig.app.json` — clean
- [ ] `npx eslint src --ext .ts` — clean
- [ ] `npm run build` — green
- [ ] `lens_diagnostics` — ≤2 warnings (only `bun:test` in test files)
- [ ] Manual: concurrent cron workers don't double-scan
- [ ] Manual: rate limit works across processes (with Redis)
- [ ] Manual: MongoDB step-down doesn't crash app

---

## Scope Decision

Which stages to execute?

1. **Stage 1 only** (Critical security) — ~2 days
2. **Stages 1–2** (Security + Auth) — ~4 days
3. **Stages 1–3** (Security + Auth + Reliability) — ~5 days
4. **All 5 stages** (Complete) — ~7 days
5. **Custom** — pick specific issues

Reply with number (1–5) to proceed.