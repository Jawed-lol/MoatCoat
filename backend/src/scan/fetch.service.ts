import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { isPrivateIP, isBlockedHostname } from '../utils/ip.js';

const MAX_REDIRECTS = 5;
const CONNECT_TIMEOUT = 5000;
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
      'BLOCKED' | 'TIMEOUT' | 'REDIRECT_LIMIT' | 'NETWORK_ERROR' | 'INVALID_URL' | 'DNS_ERROR'
  ) {
    super(message);
    this.name = 'FetchError';
  }
}

function assertHttpUrl(url: URL): void {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new FetchError('Only HTTP/HTTPS protocols allowed', 'INVALID_URL');
  }
}

async function assertPublicHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isPrivateIP(host)) {
    throw new FetchError(`Blocked: ${url.hostname} is a private/internal IP`, 'BLOCKED');
  }
  if (isBlockedHostname(url.hostname)) {
    throw new FetchError(`Blocked: ${url.hostname} is a private/internal hostname`, 'BLOCKED');
  }
  if (isIP(host)) return;

  // shortcut: checked before the request, so a DNS-rebinding server can still race it; pin the checked IP to close that.
  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new FetchError(`DNS lookup failed for ${url.hostname}`, 'DNS_ERROR');
  }
  const blocked = addresses.find(({ address }) => isPrivateIP(address));
  if (blocked) {
    throw new FetchError(`Blocked: ${url.hostname} resolves to ${blocked.address}`, 'BLOCKED');
  }
}

async function fetchOnce(url: string, method: string): Promise<Response> {
  try {
    const response = await fetch(url, {
      method,
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'manual',
      signal: AbortSignal.timeout(CONNECT_TIMEOUT),
    });
    // Only headers are graded: drop the body so a GET never buffers a page.
    await response.body?.cancel();
    return response;
  } catch (e) {
    if (e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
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
  assertHttpUrl(url);
  await assertPublicHost(url);

  let method = 'HEAD';
  let redirects = 0;

  for (;;) {
    const response = await fetchOnce(url.toString(), method);

    // Many servers refuse HEAD; grade what a browser's GET would get instead.
    if (method === 'HEAD' && (response.status === 405 || response.status === 501)) {
      method = 'GET';
      continue;
    }

    const location = response.headers.get('location');
    if (![301, 302, 303, 307, 308].includes(response.status) || !location) {
      return {
        url: url.toString(),
        headers: Object.fromEntries(response.headers.entries()),
        statusCode: response.status,
      };
    }

    if (++redirects > MAX_REDIRECTS) {
      throw new FetchError(`Too many redirects (max ${MAX_REDIRECTS})`, 'REDIRECT_LIMIT');
    }
    try {
      url = new URL(location, url);
    } catch {
      throw new FetchError('Invalid redirect URL', 'INVALID_URL');
    }
    // Every hop is re-validated: a public site may redirect to an internal one.
    assertHttpUrl(url);
    await assertPublicHost(url);
  }
}
