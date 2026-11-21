import { Request, Response, NextFunction } from 'express';
import type { Redis } from 'ioredis';

const MAX_REQUESTS = process.env.NODE_ENV === 'test' ? 1000 : 100;

function getClientIP(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

let redis: Redis | null = null;

async function getRedis(): Promise<Redis | null> {
  if (redis) return redis;
  const url = process.env.REDIS_URL;
  if (!url) return null;
  try {
    const { Redis: RedisCtor } = await import('ioredis');
    redis = new RedisCtor(url, {
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    redis.on('error', () => {});
    return redis;
  } catch {
    return null;
  }
}

async function incrementWithRedis(
  ip: string
): Promise<{ count: number; windowStart: number } | null> {
  const r = await getRedis();
  if (!r) return null;
  const key = 'ratelimit:' + ip;
  const now = Date.now();
  const windowStart = now - (now % 60000);

  try {
    const count = await r.incr(key);
    if (count === 1) {
      await r.pexpire(key, 60000);
    }
    return { count, windowStart };
  } catch {
    return null;
  }
}

const memoryStore = new Map<string, { count: number; windowStart: number }>();

function cleanupMemoryStore(now: number): void {
  for (const [ip, entry] of memoryStore.entries()) {
    if (now - entry.windowStart > 60000) {
      memoryStore.delete(ip);
    }
  }
}

function setRateLimitHeaders(res: Response, count: number, windowStart: number): void {
  const remaining = Math.max(0, MAX_REQUESTS - count);
  const reset = Math.ceil((windowStart + 60000) / 1000);

  res.set('X-RateLimit-Limit', String(MAX_REQUESTS));
  res.set('X-RateLimit-Remaining', String(remaining));
  res.set('X-RateLimit-Reset', String(reset));
}

function rateLimitExceeded(res: Response, windowStart: number): void {
  const retryAfter = Math.ceil((windowStart + 60000 - Date.now()) / 1000);
  res.set('Retry-After', String(retryAfter));
  res.status(429).json({
    error: 'Rate limit exceeded. Try again later.',
    retryAfter,
  });
}

export async function rateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
  const ip = getClientIP(req);
  const now = Date.now();

  // Redis is the primary store so the limit is shared across processes;
  // fall back to the in-memory store when Redis is unavailable.
  const redisClient = await getRedis();
  if (redisClient) {
    const result = await incrementWithRedis(ip);
    if (!result) {
      // Redis disconnected mid-request: fall back to memory store.
      const existing = memoryStore.get(ip);
      const entry =
        !existing || now - existing.windowStart > 60000 ? { count: 0, windowStart: now } : existing;
      entry.count++;
      memoryStore.set(ip, entry);
      setRateLimitHeaders(res, entry.count, entry.windowStart);
      if (entry.count > MAX_REQUESTS) {
        rateLimitExceeded(res, entry.windowStart);
        return;
      }
      next();
      return;
    }
    setRateLimitHeaders(res, result.count, result.windowStart);
    if (result.count > MAX_REQUESTS) {
      rateLimitExceeded(res, result.windowStart);
      return;
    }
    next();
    return;
  }

  // Clean up expired entries on every request so the memory store
  // never grows unbounded when Redis is unavailable.
  cleanupMemoryStore(now);

  let entry = memoryStore.get(ip);
  if (!entry || now - entry.windowStart > 60000) {
    entry = { count: 0, windowStart: now };
    memoryStore.set(ip, entry);
  }

  entry.count++;

  setRateLimitHeaders(res, entry.count, entry.windowStart);

  if (entry.count > MAX_REQUESTS) {
    rateLimitExceeded(res, entry.windowStart);
    return;
  }

  next();
}
