import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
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
