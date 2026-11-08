import { fetch } from 'undici';
import { isPrivateIP, isBlockedHostname } from '../utils/ip.js';

const MAX_REDIRECTS = 5;
const CONNECT_TIMEOUT = 5000;
const READ_TIMEOUT = 10000;
const USER_AGENT = 'MoatCoat/1.0 (+https://github.com/Jawed-lol/MoatCoat)';

export interface FetchResult {
  url: string;
  headers: Record<string, string>;
  statusCode: number;
}

export class FetchError extends Error {
  constructor(
    message: string,
    public readonly code:
      'BLOCKED' | 'TIMEOUT' | 'REDIRECT_LIMIT' | 'NETWORK_ERROR' | 'INVALID_URL' | 'DNS_ERROR',
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = 'FetchError';
  }
}

async function resolveHostname(hostname: string): Promise<string[]> {
  try {
    const { default: dns } = await import('dns/promises');
    return await dns.resolve4(hostname);
  } catch {
    return [];
  }
}

function validateIP(ip: string, _originalUrl: string): void {
  if (isPrivateIP(ip)) {
    throw new FetchError(`Blocked: ${ip} is a private/internal IP`, 'BLOCKED');
  }
}

function assertPublicHost(url: URL): void {
  // new URL(...).hostname wraps IPv6 literals in brackets (e.g. '[::1]'),
  // which would otherwise slip past isPrivateIP's bare-address checks.
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isPrivateIP(host)) {
    throw new FetchError(`Blocked: ${url.hostname} is a private/internal IP`, 'BLOCKED');
  }
  if (isBlockedHostname(url.hostname)) {
    throw new FetchError(`Blocked: ${url.hostname} is a private/internal hostname`, 'BLOCKED');
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  connectTimeout: number,
  readTimeout: number
): Promise<Response> {
  const controller = new AbortController();
  let readTimer: ReturnType<typeof setTimeout> | null = null;

  const connectTimer = setTimeout(() => controller.abort(), connectTimeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    } as Parameters<typeof fetch>[1]);

    clearTimeout(connectTimer);

    // Apply a read timeout so a stalled response body can't hang forever.
    readTimer = setTimeout(() => controller.abort(), readTimeout);
    try {
      await response.arrayBuffer();
    } finally {
      if (readTimer) clearTimeout(readTimer);
    }

    // SAFETY: undici Response is structurally compatible with the Response
    // shape used by callers (.status, .headers, .json()).
    return response as unknown as Response;
  } catch (e) {
    if (readTimer) clearTimeout(readTimer);
    if (e instanceof Error && e.name === 'AbortError') {
      throw new FetchError('Connection timeout', 'TIMEOUT');
    }
    throw new FetchError(
      `Network error: ${e instanceof Error ? e.message : 'Unknown'}`,
      'NETWORK_ERROR'
    );
  }
}

export async function fetchHeaders(inputUrl: string): Promise<FetchResult> {
  let url: URL;
  try {
    url = new URL(inputUrl);
  } catch {
    throw new FetchError('Invalid URL', 'INVALID_URL');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new FetchError('Only HTTP/HTTPS protocols allowed', 'INVALID_URL');
  }

  assertPublicHost(url);

  // For domain names, resolve DNS and check each resolved IP (defense in depth
  // against DNS rebinding / hostnames that resolve to private IPs).
  const isIPAddress = /^(\d{1,3}\.){3}\d{1,3}$/.test(url.hostname) || url.hostname.includes(':');
  if (!isIPAddress) {
    const ips = await resolveHostname(url.hostname);
    for (const ip of ips) {
      validateIP(ip, inputUrl);
    }
  }

  let currentUrl = url.toString();
  let redirectCount = 0;
  let finalResponse: Response | null = null;

  while (redirectCount <= MAX_REDIRECTS) {
    try {
      const response = await fetchWithTimeout(
        currentUrl,
        {
          method: 'HEAD',
          headers: { 'User-Agent': USER_AGENT },
          redirect: 'manual',
        },
        CONNECT_TIMEOUT,
        READ_TIMEOUT
      );

      finalResponse = response;

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location');
        if (!location) {
          break;
        }

        redirectCount++;
        if (redirectCount > MAX_REDIRECTS) {
          throw new FetchError(`Too many redirects (max ${MAX_REDIRECTS})`, 'REDIRECT_LIMIT');
        }

        let redirectUrl: URL;
        try {
          redirectUrl = new URL(location, currentUrl);
        } catch {
          throw new FetchError('Invalid redirect URL', 'INVALID_URL');
        }

        assertPublicHost(redirectUrl);
        const redirectIPs = await resolveHostname(redirectUrl.hostname);
        for (const ip of redirectIPs) {
          validateIP(ip, currentUrl);
        }

        currentUrl = redirectUrl.toString();
        continue;
      }

      break;
    } catch (e) {
      if (e instanceof FetchError) throw e;
      throw new FetchError(
        `Fetch failed: ${e instanceof Error ? e.message : 'Unknown'}`,
        'NETWORK_ERROR'
      );
    }
  }

  if (!finalResponse) {
    throw new FetchError('No response received', 'NETWORK_ERROR');
  }

  const headers: Record<string, string> = {};
  for (const [key, value] of finalResponse.headers.entries()) {
    headers[key.toLowerCase()] = value;
  }

  return {
    url: currentUrl,
    headers,
    statusCode: finalResponse.status,
  };
}
