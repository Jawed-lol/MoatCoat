import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** Clamped page/limit for the list endpoints. Bad input falls back to the default. */
export function pagination(
  query: Request['query'],
  page = 1,
  limit = 20
): { page: number; limit: number } {
  const rawPage = Array.isArray(query.page) ? query.page[0] : query.page;
  const rawLimit = Array.isArray(query.limit) ? query.limit[0] : query.limit;
  const parsedPage = Math.max(1, Number.parseInt(String(rawPage ?? ''), 10) || page);
  const parsedLimit = Math.min(
    50,
    Math.max(1, Number.parseInt(String(rawLimit ?? ''), 10) || limit)
  );
  return { page: parsedPage, limit: parsedLimit };
}

export const httpUrlSchema = z
  .url('Invalid URL format')
  .refine((value) => {
    const url = parseUrl(value);
    return url?.protocol === 'http:' || url?.protocol === 'https:';
  }, 'Only HTTP/HTTPS URLs allowed')
  .refine((value) => {
    const url = parseUrl(value);
    return Boolean(url && !url.username && !url.password);
  }, 'URLs with credentials not allowed');

const scanRequestSchema = z.object({
  url: httpUrlSchema,
});

export function validateScanRequest(req: Request, res: Response, next: NextFunction): void {
  const result = scanRequestSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: result.error.issues[0].message });
    return;
  }
  next();
}
