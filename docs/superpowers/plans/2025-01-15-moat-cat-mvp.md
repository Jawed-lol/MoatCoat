# Moat Cat: MVP + Scoring — Implementation Plan

**Date:** 2025-01-15  
**Spec:** `docs/superpowers/specs/2025-01-15-moat-cat-design.md`  
**Approach:** Backend-first, TDD, frequent commits

---

## File Map (Locked)

```
moat-coat/
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts                      # Express app entry
│   │   ├── scan/
│   │   │   ├── scan.controller.ts        # POST /api/scan
│   │   │   ├── scan.service.ts           # Orchestrates fetch + score
│   │   │   ├── fetch.service.ts          # HTTP fetch with SSRF guards
│   │   │   └── scoring/
│   │   │       ├── scoring.ts            # scoreHeaders(), gradeFromScore()
│   │   │       ├── criteria.ts           # Header evaluators
│   │   │       └── constants.ts          # Weights, boundaries, messages
│   │   ├── middleware/
│   │   │   ├── rateLimit.ts              # IP-based 10/min
│   │   │   └── validation.ts             # URL validation
│   │   └── utils/
│   │       └── ip.ts                     # isPrivateIP(), isBlockedHost()
│   └── test/
│       ├── scoring.test.ts               # Unit tests for pure scoring
│       ├── fetch.test.ts                 # SSRF guard tests
│       └── integration.test.ts           # POST /api/scan E2E
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── angular.json
│   ├── src/
│   │   ├── app/
│   │   │   ├── scan-form/
│   │   │   │   ├── scan-form.component.ts
│   │   │   │   ├── scan-form.component.html
│   │   │   │   └── scan-form.component.scss
│   │   │   ├── report-card/
│   │   │   │   ├── report-card.component.ts
│   │   │   │   ├── report-card.component.html
│   │   │   │   └── report-card.component.scss
│   │   │   ├── shared/
│   │   │   │   ├── models/
│   │   │   │   │   └── scan-result.ts    # TypeScript interfaces
│   │   │   │   └── services/
│   │   │   │       └── scan.service.ts   # HTTP client for /api/scan
│   │   │   ├── app.routes.ts
│   │   │   ├── app.component.ts
│   │   │   ├── app.component.html
│   │   │   └── app.component.scss
│   │   ├── styles.scss
│   │   └── main.ts
│   └── test/
│       └── scan-form.component.spec.ts
└── docs/superpowers/specs/2025-01-15-moat-cat-design.md
```

---

## Task List

### Phase 0: Project Setup

- [ ] **0.1** Initialize backend: `npm init`, install `express`, `typescript`, `tsx`, `@types/express`, `zod` (validation), `undici` (fetch)
- [ ] **0.2** Configure `tsconfig.json` (strict, ES2022, NodeNext modules)
- [ ] **0.3** Initialize frontend: `ng new frontend --standalone --routing --style=scss --skip-tests=false`
- [ ] **0.4** Add proxy config: `proxy.conf.json` → `/api` → `http://localhost:3000`
- [ ] **0.5** Verify both run: `npm run dev` (backend) + `ng serve` (frontend)

### Phase 1: Backend — Scoring Core (Pure Functions, TDD)

- [ ] **1.1** Create `src/scan/scoring/constants.ts` — weights, grade boundaries, cat messages
- [ ] **1.2** Create `src/scan/scoring/criteria.ts` — evaluators for each header (pure functions)
- [ ] **1.3** Create `src/scan/scoring/scoring.ts` — `scoreHeaders(headers)`, `gradeFromScore(score)`
- [ ] **1.4** Write unit tests: `test/scoring.test.ts` — cover all full/partial/zero cases per header, grade boundaries
- [ ] **1.5** Run tests → all pass

### Phase 2: Backend — Fetch + SSRF Guards

- [ ] **2.1** Create `src/utils/ip.ts` — `isPrivateIP(ip)`, `isBlockedHostname(host)`, CIDR matching
- [ ] **2.2** Create `src/scan/fetch.service.ts` — `fetchHeaders(url)` with:
  - DNS resolve → validate IP before connect
  - Redirect handling (max 5, re-validate each hop)
  - Timeouts (5s connect, 10s read)
  - 1 MB body limit
  - Custom User-Agent
- [ ] **2.3** Write tests: `test/fetch.test.ts` — block private IPs, block metadata, allow public, redirect limit, timeout
- [ ] **2.4** Run tests → all pass

### Phase 3: Backend — Scan Endpoint + Middleware

- [ ] **3.1** Create `src/middleware/validation.ts` — Zod schema for `{ url: string }`, validate HTTPS, blocklisted hosts
- [ ] **3.2** Create `src/middleware/rateLimit.ts` — In-memory Map, 10/min/IP, `Retry-After` header
- [ ] **3.3** Create `src/scan/scan.service.ts` — `scanUrl(url)` orchestrates fetch + score
- [ ] **3.4** Create `src/scan/scan.controller.ts` — POST `/api/scan`, returns spec JSON
- [ ] **3.5** Create `src/index.ts` — Express app, middleware order: rateLimit → validation → routes
- [ ] **3.6** Write integration test: `test/integration.test.ts` — POST valid URL → 200 + grade; blocked URL → 400; rate limit → 429
- [ ] **3.7** Run all backend tests → all pass

### Phase 4: Frontend — Scan Form

- [ ] **4.1** Generate `ScanFormComponent` (standalone) with reactive form, URL validation
- [ ] **4.2** Create `ScanService` — `scan(url)` POST to `/api/scan`
- [ ] **4.3** Build form UI: input + submit button, loading state, error display
- [ ] **4.4** Route `/` → `ScanFormComponent`
- [ ] **4.5** Test manually: enter URL → see loading → navigate to report (stub)

### Phase 5: Frontend — Report Card

- [ ] **5.1** Define `ScanResult` interfaces in `shared/models/scan-result.ts` (match API)
- [ ] **5.2** Generate `ReportCardComponent` (standalone)
- [ ] **5.3** Build UI:
  - Prominent grade badge (color by grade band)
  - Score X/100
  - Header list: name, status badge (green/yellow/red), value, expandable explanation + fix
  - Cat message
- [ ] **5.4** Route `/scan/:id` → `ReportCardComponent` (for now, render from service state)
- [ ] **5.5** Connect: form submit → service → navigate to `/scan/:id` with result

### Phase 6: Polish & Verify

- [ ] **6.1** Add global styles: color palette (green/yellow/red), typography, spacing
- [ ] **6.2** Cat message variants per grade band (A+ → "Purr-fect!", F → "Your moat has collapsed!")
- [ ] **6.3** Explanation copy polish (from spec templates → friendly tone)
- [ ] **6.4** E2E smoke test: scan `https://github.com` → expect A- or better
- [ ] **6.5** Verify SSRF: try `http://127.0.0.1`, `http://169.254.169.254` → 400
- [ ] **6.6** Verify rate limit: 11 rapid requests → 429

---

## Test Strategy

| Layer | Tool | Coverage Target |
|-------|------|-----------------|
| Scoring (pure) | Vitest | 100% branches |
| Fetch/SSRF | Vitest + nock/msw | All blocklist categories |
| Integration | Vitest + Supertest | Happy path + each error code |
| Frontend unit | Jest/Karma | Form validation, service calls |
| E2E | Playwright | Scan → report flow |

---

## Commit Checkpoints

| Checkpoint | After Task | Message |
|------------|------------|---------|
| C0 | 0.5 | `chore: init backend + frontend workspaces` |
| C1 | 1.5 | `feat(backend): scoring core with tests` |
| C2 | 2.4 | `feat(backend): fetch service with SSRF guards` |
| C3 | 3.7 | `feat(backend): /api/scan endpoint + middleware` |
| C4 | 4.5 | `feat(frontend): scan form + service` |
| C5 | 5.5 | `feat(frontend): report card + routing` |
| C6 | 6.6 | `chore: polish, verify, smoke tests` |

---

## Execution Approach

**Recommended:** Subagent-driven (superpowers:subagent-driven-development)
- Each task is independent and testable
- Clear interfaces between phases
- Parallelizable within phases (e.g., 1.1–1.3 can run together)

**Alternative:** Native (superpowers:executing-plans) — you implement task-by-task inline

---

**Plan complete and saved to `docs/superpowers/plans/2025-01-15-moat-cat-mvp.md`. Please review the plan. Does it capture what you want?**