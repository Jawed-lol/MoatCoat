import { Request, Response, NextFunction } from 'express';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = process.env.NODE_ENV === 'test' ? 1000 : 10;

function getClientIP(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

let redis: any = null;

function getRedis(): any {
  if (redis) return redis;
  const url = process.env.REDIS_URL;
  if (!url) return null;
  try {
    const Redis = require('ioredis');
    redis = new Redis(process.env.REDIS_URL!, { maxRetriesPerRequest: 1, retryStrategy: () => null });
    return redis;
  } catch {
    return null;
  }
}

async function incrementWithRedis(ip: string): Promise<{ count: number; windowStart: number } | null> {
  const r = getRedis();
  if (!r) return null;
  const key = 'ratelimit:' + ip;
  const now = Date.now();
  const windowStart = now - (now % 60000);

  const count = await r.incr(key);
  if (count === 1) {
    await r.pexpire(key, 60000);
  }
  return { count, windowStart };
}

const memoryStore = new Map<string, { count: number; windowStart: number }>();

function cleanupMemoryStore(now: number): void {
  for (const [ip, entry] of memoryStore.entries()) {
    if (now - entry.windowStart > 60000) {
      memoryStore.delete(ip);
    }
  }
}

export async function rateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
  const ip = getClientIP(req);
  const now = Date.now();

  // Probabilistic cleanup: only run cleanup ~1% of requests
  if (Math.random() < 0.01) {
    cleanupMemoryStore(now);
  }

  let entry = memoryStore.get(ip);
  if (!entry || now - entry.windowStart > 60000) {
    entry = { count: 0, windowStart: now };
    memoryStore.set(ip, entry);
  }

  entry.count++;

  const remaining = Math.max(0, MAX_REQUESTS - entry.count);
  const reset = Math.ceil((entry.windowStart + 60000) / 1000);

  res.set('X-RateLimit-Limit', String(MAX_REQUESTS));
  res.set('X-RateLimit-Remaining', String(remaining));
  res.set('X-RateLimit-Reset', String(reset));

  if (entry.count > MAX_REQUESTS) {
    const retryAfter = Math.ceil((entry.windowStart + 60000 - Date.now()) / 1000);
    res.set('Retry-After', String(retryAfter));
    res.status(429).json({
      error: 'Rate limit exceeded. Try again later.',
      retryAfter,
    });
    return;
  }

  next();
}
