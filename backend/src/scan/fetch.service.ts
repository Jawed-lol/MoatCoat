import { fetch } from 'undici';
import { isPrivateIP, isBlockedHostname } from '../utils/ip.js';

const MAX_REDIRECTS = 5;
const CONNECT_TIMEOUT = 5000;
const READ_TIMEOUT = 10000;
const USER_AGENT = 'MoatCat/1.0 (+https://github.com/Jawed-lol/MoatCoat)';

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

async function validateHostname(hostname: string, _originalUrl: string): Promise<void> {
  if (isBlockedHostname(hostname)) {
    throw new FetchError(`Blocked: ${hostname} is a private/internal hostname`, 'BLOCKED');
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  _connectTimeout: number,
  _readTimeout: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CONNECT_TIMEOUT);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    } as Parameters<typeof fetch>[1]);

    clearTimeout(timeoutId);
    // SAFETY: undici Response is structurally compatible with the Response
    // shape used by callers (.status, .headers, .json()).
    return response as unknown as Response;
  } catch (e) {
    clearTimeout(timeoutId);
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

  // Always check hostname - both IPs and domain names
  if (isPrivateIP(url.hostname)) {
    throw new FetchError(`Blocked: ${url.hostname} is a private/internal IP`, 'BLOCKED');
  }
  await validateHostname(url.hostname, inputUrl);

  // For non-IP hostnames, resolve DNS and check each IP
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

        await validateHostname(redirectUrl.hostname, currentUrl);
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
