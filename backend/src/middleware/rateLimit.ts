import { Request, Response, NextFunction } from 'express';

const MAX_REQUESTS = process.env.NODE_ENV === 'test' ? 1000 : 100;
const WINDOW_MS = 60_000;

// shortcut: per-process memory, so the limit is per container; move the counter to a shared store if the app ever runs as several replicas.
const hits = new Map<string, { count: number; windowStart: number }>();

export function rateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  // Drop expired windows so the map never grows past the active clients.
  for (const [key, entry] of hits) {
    if (now - entry.windowStart > WINDOW_MS) hits.delete(key);
  }

  const entry = hits.get(ip) ?? { count: 0, windowStart: now };
  entry.count++;
  hits.set(ip, entry);

  const resetAt = entry.windowStart + WINDOW_MS;
  res.set('X-RateLimit-Limit', String(MAX_REQUESTS));
  res.set('X-RateLimit-Remaining', String(Math.max(0, MAX_REQUESTS - entry.count)));
  res.set('X-RateLimit-Reset', String(Math.ceil(resetAt / 1000)));

  if (entry.count > MAX_REQUESTS) {
    const retryAfter = Math.ceil((resetAt - now) / 1000);
    res.set('Retry-After', String(retryAfter));
    res.status(429).json({ error: 'Rate limit exceeded. Try again later.', retryAfter });
    return;
  }

  next();
}
