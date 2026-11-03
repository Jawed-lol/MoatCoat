import { Request, Response, NextFunction } from 'express';

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = process.env.NODE_ENV === 'test' ? 1000 : 10;
const store = new Map<string, RateLimitEntry>();

function getClientIP(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function cleanup(): void {
  const now = Date.now();
  for (const [ip, entry] of store.entries()) {
    if (now - entry.windowStart > WINDOW_MS) {
      store.delete(ip);
    }
  }
}

export function rateLimit(req: Request, res: Response, next: NextFunction): void {
  cleanup();
  const ip = getClientIP(req);
  const now = Date.now();

  let entry = store.get(ip);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    entry = { count: 0, windowStart: now };
    store.set(ip, entry);
  }

  entry.count++;

  if (entry.count > MAX_REQUESTS) {
    const retryAfter = Math.ceil((entry.windowStart + WINDOW_MS - now) / 1000);
    res.set('Retry-After', String(retryAfter));
    res.status(429).json({
      error: 'Rate limit exceeded. Try again later.',
      retryAfter,
    });
    return;
  }

  res.set('X-RateLimit-Limit', String(MAX_REQUESTS));
  res.set('X-RateLimit-Remaining', String(MAX_REQUESTS - entry.count));
  res.set('X-RateLimit-Reset', String(Math.ceil((entry.windowStart + WINDOW_MS) / 1000)));

  next();
}
