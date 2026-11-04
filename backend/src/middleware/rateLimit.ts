import { Request, Response, NextFunction } from 'express';

const WINDOW_MS = 60_000;

const memoryStore = new Map<string, { count: number; windowStart: number }>();

function cleanupMemoryStore(now: number): void {
  for (const [ip, entry] of memoryStore.entries()) {
    if (now - entry.windowStart > 60000) {
      memoryStore.delete(ip);
    }
  }
}

export async function rateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
  const now = Date.now();

  // Probabilistic cleanup: only run cleanup ~1% of requests
  if (Math.random() < 0.01) {
    cleanupMemoryStore(now);
  }

  const ip = req.ip || 'unknown';
  let entry = memoryStore.get(ip);
  if (!entry || now - entry.windowStart > 60000) {
    entry = { count: 0, windowStart: now };
    memoryStore.set(ip, entry);
  }

  entry.count++;

  const remaining = Math.max(0, 10 - entry.count);
  const reset = Math.ceil((entry.windowStart + 60000) / 1000);

  res.set('X-RateLimit-Limit', '10');
  res.set('X-RateLimit-Remaining', String(remaining));
  res.set('X-RateLimit-Reset', String(reset));

  if (entry.count > 10) {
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

function cleanupMemoryStore(now: number): void {
  for (const [ip, entry] of memoryStore.entries()) {
    if (now - entry.windowStart > 60000) {
      memoryStore.delete(ip);
    }
  }
}
