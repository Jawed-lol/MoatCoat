import { lookup as dnsLookup } from 'node:dns';
import type { LookupFunction } from 'node:net';
import { Agent, fetch } from 'undici';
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

const safeLookup: LookupFunction = (hostname, options, callback) => {
  const family =
    options.family === 'IPv4' ? 4 : options.family === 'IPv6' ? 6 : (options.family ?? 0);

  dnsLookup(
    hostname,
    { family, hints: options.hints, all: true, order: 'verbatim' },
    (error, addresses) => {
      if (error) {
        callback(error, '');
        return;
      }

      const blocked = addresses.find(({ address }) => isPrivateIP(address));
      if (blocked) {
        const blockedError = Object.assign(new Error(`Blocked: ${blocked.address} is not public`), {
          code: 'ERR_BLOCKED_ADDRESS',
        });
        callback(blockedError, '');
        return;
      }

      if (options.all) {
        callback(null, addresses);
        return;
      }

      const address = family
        ? addresses.find(({ family: addressFamily }) => addressFamily === family)
        : addresses[0];
      if (!address) {
        callback(new Error(`No address found for ${hostname}`), '');
        return;
      }

      callback(null, address.address, address.family);
    }
  );
};

const dispatcher = new Agent({
  connect: { lookup: safeLookup },
});

function assertPublicHost(url: URL): void {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isPrivateIP(host)) {
    throw new FetchError(`Blocked: ${url.hostname} is a private/internal IP`, 'BLOCKED');
  }
  if (isBlockedHostname(url.hostname)) {
    throw new FetchError(`Blocked: ${url.hostname} is a private/internal hostname`, 'BLOCKED');
  }
}

function isBlockedAddressError(error: unknown): error is Error & { code: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'ERR_BLOCKED_ADDRESS'
  );
}

async function fetchWithTimeout(
  url: string,
  options: NonNullable<Parameters<typeof fetch>[1]>,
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
    });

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
    clearTimeout(connectTimer);
    if (readTimer) clearTimeout(readTimer);
    if (isBlockedAddressError(e)) {
      throw new FetchError(e.message, 'BLOCKED');
    }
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
          dispatcher,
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

        if (redirectUrl.protocol !== 'http:' && redirectUrl.protocol !== 'https:') {
          throw new FetchError('Only HTTP/HTTPS protocols allowed', 'INVALID_URL');
        }
        assertPublicHost(redirectUrl);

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

  const headers = Object.fromEntries(finalResponse.headers.entries());

  return {
    url: currentUrl,
    headers,
    statusCode: finalResponse.status,
  };
}
