const PRIVATE_IPV4_RANGES: Array<{ start: number; end: number }> = [
  { start: ipToNumber('10.0.0.0'), end: ipToNumber('10.255.255.255') }, // RFC 1918
  { start: ipToNumber('172.16.0.0'), end: ipToNumber('172.31.255.255') }, // RFC 1918
  { start: ipToNumber('192.168.0.0'), end: ipToNumber('192.168.255.255') }, // RFC 1918
  { start: ipToNumber('127.0.0.0'), end: ipToNumber('127.255.255.255') }, // Loopback
  { start: ipToNumber('169.254.0.0'), end: ipToNumber('169.254.255.255') }, // Link-local
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata.azure.com',
  '169.254.169.254',
  'host.docker.internal',
  'kubernetes.default.svc',
  'kubernetes.default.svc.cluster.local',
]);

const BLOCKED_TLDS = ['.local', '.internal', '.corp', '.home', '.lan', '.private'];

function ipToNumber(ip: string): number {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}

function isIPv4(ip: string): boolean {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(ip);
}

function isIPv6(ip: string): boolean {
  return ip.includes(':');
}

export function isPrivateIP(ip: string): boolean {
  if (isIPv4(ip)) {
    const num = ipToNumber(ip);
    for (const range of PRIVATE_IPV4_RANGES) {
      if (num >= range.start && num <= range.end) {
        return true;
      }
    }
    return false;
  }

  if (isIPv6(ip)) {
    // IPv6 loopback
    if (ip === '::1' || ip === '0:0:0:0:0:0:0:1') return true;
    // IPv6 link-local (fe80::/10)
    if (ip.startsWith('fe80:') || ip.startsWith('FE80:')) return true;
    // IPv6 unique local (fc00::/7)
    if (ip.startsWith('fc') || ip.startsWith('FC') || ip.startsWith('fd') || ip.startsWith('FD'))
      return true;
    return false;
  }

  return false;
}

export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();

  if (BLOCKED_HOSTNAMES.has(lower)) {
    return true;
  }

  for (const tld of BLOCKED_TLDS) {
    if (lower.endsWith(tld)) {
      return true;
    }
  }

  return false;
}
