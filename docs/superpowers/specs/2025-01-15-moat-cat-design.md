# Moat Cat: Website Security Header Scanner — Design Doc

**Date:** 2025-01-15  
**Status:** Approved for implementation  
**Scope:** MVP + Scoring (Approach A: Backend owns everything)

---

## Intent & Why

Build a portfolio-grade security header scanner that grades websites A+ to F. The "Moat Cat" brand makes it memorable; the grading rules are the IP. Backend-owned architecture keeps SSRF defense and scoring logic secure.

---

## Goals

- Scan any public URL and return a report card in < 3 seconds
- Weighted scoring (CSP 30, HSTS 25, XFO 15, XCTO 10, RP 10, PP 10) → letter grade
- Color-coded results (green/yellow/red) with plain-English explanations
- Angular frontend: form → loading → renders result
- Express backend: fetch → score → return JSON
- Foundation ready for auth/history (Phase 2)

## Non-Goals

- User accounts, scan history, comparisons, shareable links (Phase 2+)
- Scheduled rescans, charts, mascot animations (Phase 3+)
- CSP parser/validator beyond presence + basic heuristics

## Anti-Goals

- Fetching private/internal URLs (SSRF)
- Hammering target sites (rate limiting)
- Storing PII beyond scan URLs

---

## Constraints

- **SSRF**: Block private IPs, localhost, metadata endpoints, limit redirects (max 5), timeout (5s connect, 10s read)
- **Rate limit**: 10 scans/minute per IP (in-memory for MVP, Redis later)
- **CORS**: Backend proxies all external fetches; frontend only talks to backend
- **Dependencies**: Angular 18+, Express 4+, TypeScript strict mode

---

## Approaches Considered

| Approach | Description | Verdict |
|----------|-------------|---------|
| **A: Backend owns everything** (chosen) | Express fetches + scores; Angular renders | ✅ Simple, secure, single source of truth |
| B: Shared scoring library | TS package imported by both | ❌ Overkill for v1; adds monorepo complexity |
| C: Frontend fetches + scores | Angular calls target via proxy | ❌ CORS/SSRF unsolvable in browser |

---

## Scoring Algorithm (Locked)

### Weights & Criteria

| Header | Weight | Full Credit | Partial Credit | Zero |
|--------|--------|-------------|----------------|------|
| CSP | 30 | Has `script-src` + `object-src 'none'` + no `unsafe-inline` | Present but has `unsafe-inline` or wildcards | Missing |
| HSTS | 25 | `max-age ≥ 31536000` + `includeSubDomains` + `preload` | `max-age ≥ 31536000` but missing one of the other two | Missing or `max-age < 31536000` |
| X-Frame-Options | 15 | `DENY` or `SAMEORIGIN` | `ALLOW-FROM` (deprecated) | Missing |
| X-Content-Type-Options | 10 | `nosniff` | — | Missing |
| Referrer-Policy | 10 | `strict-origin-when-cross-origin` or stricter | `origin-when-cross-origin` or `no-referrer-when-downgrade` | Missing or unsafe (`unsafe-url`) |
| Permissions-Policy | 10 | Restricts ≥3 sensitive features (camera, mic, geolocation, etc.) | Present but restricts <3 | Missing |

### Grade Boundaries (100-point scale)

| Grade | Range |
|-------|-------|
| A+ | 97–100 |
| A | 93–96 |
| A- | 90–92 |
| B+ | 87–89 |
| B | 83–86 |
| B- | 80–82 |
| C+ | 77–79 |
| C | 73–76 |
| C- | 70–72 |
| D+ | 67–69 |
| D | 63–66 |
| D- | 60–62 |
| F | < 60 |

### Color Mapping

| Score | Color | Label |
|-------|-------|-------|
| Full | Green | Secure |
| Partial | Yellow | Weak |
| Zero | Red | Missing |

---

## API Contract

### POST `/api/scan`

**Request:**
```json
{ "url": "https://example.com" }
```

**Response (200):**
```json
{
  "url": "https://example.com",
  "scannedAt": "2025-01-15T10:30:00Z",
  "grade": "B+",
  "score": 88,
  "maxScore": 100,
  "headers": [
    {
      "name": "Content-Security-Policy",
      "present": true,
      "value": "default-src 'self'; script-src 'self'",
      "status": "partial",
      "score": 15,
      "maxScore": 30,
      "explanation": "CSP is present but uses 'unsafe-inline' in script-src. Remove it to earn full credit.",
      "fix": "Replace 'unsafe-inline' with nonces or hashes for inline scripts."
    },
    {
      "name": "Strict-Transport-Security",
      "present": true,
      "value": "max-age=31536000; includeSubDomains",
      "status": "partial",
      "score": 20,
      "maxScore": 25,
      "explanation": "HSTS has sufficient max-age and includeSubDomains, but missing 'preload' directive.",
      "fix": "Add 'preload' and submit to hstspreload.org."
    },
    // ... other headers
  ],
  "catMessage": "Your moat has a small leak — fix CSP and HSTS preload for an A!"
}
```

**Errors:**
- 400: Invalid URL, blocked host (SSRF)
- 429: Rate limited
- 502: Target fetch failed (timeout, DNS, TLS)
- 500: Internal error

---

## Frontend Pages (MVP)

| Route | Component | Purpose |
|-------|-----------|---------|
| `/` | `ScanFormComponent` | URL input + submit |
| `/scan/:id` | `ReportCardComponent` | Grade, header list, explanations, cat message |

**State flow:** Form → POST `/api/scan` → loading spinner → redirect to `/scan/:id` (or render in place)

---

## Backend Structure

```
src/
├── index.ts                 # Express app, middleware, routes
├── scan/
│   ├── scan.controller.ts   # POST /api/scan
│   ├── scan.service.ts      # Orchestrates fetch + score
│   ├── fetch.service.ts     # HTTP fetch with SSRF guards
│   └── scoring/
│       ├── scoring.ts       # Pure functions: scoreHeaders(), gradeFromScore()
│       ├── criteria.ts      # Header-specific evaluators
│       └── constants.ts     # Weights, grade boundaries, explanations
├── middleware/
│   ├── rateLimit.ts         # IP-based, 10/min
│   └── validation.ts        # URL validation
└── utils/
    └── ip.ts                # isPrivateIP(), isBlockedHost()
```

---

## SSRF Defense (Locked)

### Blocked Destinations

| Category | Examples | Blocked |
|----------|----------|---------|
| **Loopback** | `127.0.0.0/8`, `::1`, `localhost` | ✅ |
| **Private RFC 1918** | `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | ✅ |
| **Link-local** | `169.254.0.0/16`, `fe80::/10` | ✅ |
| **Cloud metadata** | `169.254.169.254` (AWS/GCP/Azure), `metadata.google.internal` | ✅ |
| **Docker/K8s internal** | `host.docker.internal`, `kubernetes.default.svc` | ✅ |
| **Private hostnames** | `*.local`, `*.internal`, `*.corp`, `*.home`, `*.lan` | ✅ |

### Redirect & Timeout Rules

| Rule | Value |
|------|-------|
| Max redirects | 5 |
| Follow cross-origin redirects | Yes (re-validate each hop against blocklist) |
| Connect timeout | 5 seconds |
| Read timeout | 10 seconds |
| Max response size | 1 MB (headers only, but cap body read) |
| User-Agent | `MoatCat/1.0 (+https://github.com/Jawed-lol/MoatCoat)` |

### DNS Rebinding Protection

- Resolve DNS once, validate IP against blocklist **before** connecting
- Don't re-resolve on redirect (use IP from first hop)

---

## Rate Limiting (MVP)

- In-memory `Map<ip, { count, windowStart }>`
- 10 requests per rolling minute per IP
- Returns 429 with `Retry-After` header

---

## What's Left to the Builder

- Explanation copy per header+status (can start with templates, refine later)
- Cat message variants per grade band
- Angular UI polish (colors, typography, loading states)
- Unit tests for scoring logic (pure functions = easy)
- E2E test: scan a known-good site (e.g., github.com) → expect A+

---

## Next Steps

1. **Invoke `writing-plans`** → implementation plan with tasks
2. **Build** → backend first (scoring + fetch), then frontend