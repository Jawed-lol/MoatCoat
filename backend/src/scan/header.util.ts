import { HeaderName, HEADER_NAMES } from './scoring/constants.js';

export const HEADER_KEYS: Record<HeaderName, string> = {
  'Content-Security-Policy': 'content-security-policy',
  'Strict-Transport-Security': 'strict-transport-security',
  'X-Frame-Options': 'x-frame-options',
  'X-Content-Type-Options': 'x-content-type-options',
  'Referrer-Policy': 'referrer-policy',
  'Permissions-Policy': 'permissions-policy',
} as const satisfies Record<HeaderName, string>;

export function normalizeHeaders(rawHeaders: Record<string, string>): Record<HeaderName, string> {
  const normalized: Record<HeaderName, string> = {} as Record<HeaderName, string>;

  for (const headerName of HEADER_NAMES) {
    const key = HEADER_KEYS[headerName];
    normalized[headerName] = rawHeaders[key.toLowerCase()] || '';
  }

  return normalized;
}
