import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

const scanRequestSchema = z.object({
  url: z
    .string()
    .url('Invalid URL format')
    .refine(
      (url) => url.startsWith('http://') || url.startsWith('https://'),
      'Only HTTP/HTTPS URLs allowed'
    )
    .refine(
      (url) => !url.includes('@') || url.split('@')[0] === url,
      'URLs with credentials not allowed'
    ),
});

export function validateScanRequest(req: Request, res: Response, next: NextFunction): void {
  const result = scanRequestSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: result.error.issues[0].message });
    return;
  }
  next();
}
