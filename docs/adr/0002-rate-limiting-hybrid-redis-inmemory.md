# ADR 0002: Rate limiting — Redis primary with in-memory fallback

## Status
Accepted

## Context
`POST /api/scan` and auth endpoints must be throttled to prevent abuse
(hammering target sites). The original implementation used an in-memory `Map`,
which fails under multiple server processes (no shared state). Redis was added
(`ioredis`) for shared state across processes, but local development and tests
may not have Redis running.

## Decision
`middleware/rateLimit.ts` uses a hybrid approach:
- `incrementWithRedis` attempts `incr` + `pexpire` on `REDIS_URL` when available.
- Falls back to an in-memory `Map` (`memoryStore`) when Redis is absent, with
  probabilistic cleanup (~1% of requests) to avoid unbounded growth.
- Limit is `MAX_REQUESTS`, read from `NODE_ENV === 'test' ? 1000 : 10` so the
  integration suite (rapid sequential requests) is not throttled while
  production stays at 10/min.

## Consequences
- Positive: Works in dev/CI without Redis; shared state under Redis in prod.
- Positive: Test bypass keeps `bun test` deterministic (74/0).
- Negative: In-memory fallback is not shared across processes; under multiple
  processes without Redis, each process enforces its own 10/min (effectively
  n×10). Accepted trade-off for dev/CI simplicity.

## Related
- middleware/rateLimit.ts
- backend/package.json (ioredis dependency)
