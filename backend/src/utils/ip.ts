import { isIP } from 'node:net';

const PRIVATE_IPV4_RANGES: Array<{ start: number; end: number }> = [
  { start: ipToNumber('0.0.0.0'), end: ipToNumber('0.255.255.255') },
  { start: ipToNumber('10.0.0.0'), end: ipToNumber('10.255.255.255') },
  { start: ipToNumber('100.64.0.0'), end: ipToNumber('100.127.255.255') },
  { start: ipToNumber('127.0.0.0'), end: ipToNumber('127.255.255.255') },
  { start: ipToNumber('169.254.0.0'), end: ipToNumber('169.254.255.255') },
  { start: ipToNumber('172.16.0.0'), end: ipToNumber('172.31.255.255') },
  { start: ipToNumber('192.0.0.0'), end: ipToNumber('192.0.0.255') },
  { start: ipToNumber('192.0.2.0'), end: ipToNumber('192.0.2.255') },
  { start: ipToNumber('192.168.0.0'), end: ipToNumber('192.168.255.255') },
  { start: ipToNumber('198.18.0.0'), end: ipToNumber('198.19.255.255') },
  { start: ipToNumber('198.51.100.0'), end: ipToNumber('198.51.100.255') },
  { start: ipToNumber('203.0.113.0'), end: ipToNumber('203.0.113.255') },
  { start: ipToNumber('224.0.0.0'), end: ipToNumber('239.255.255.255') },
  { start: ipToNumber('240.0.0.0'), end: ipToNumber('255.255.255.255') },
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata.azure.com',
  '169.254.169.254',
  'host.docker.internal',
  'host.containers.internal',
  'kubernetes.default.svc',
  'kubernetes.default.svc.cluster.local',
]);

const BLOCKED_TLDS = ['.localhost', '.local', '.internal', '.corp', '.home', '.lan', '.private'];

function ipToNumber(ip: string): number {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}

function parseIPv6(ip: string): number[] | null {
  let value = ip.toLowerCase().split('%')[0];

  const ipv4Start = value.lastIndexOf(':');
  const ipv4 = value.slice(ipv4Start + 1);
  if (ipv4.includes('.')) {
    if (isIP(ipv4) !== 4) return null;
    const octets = ipv4.split('.').map(Number);
    const high = (octets[0] << 8) + octets[1];
    const low = (octets[2] << 8) + octets[3];
    value = `${value.slice(0, ipv4Start + 1)}${high.toString(16)}:${low.toString(16)}`;
  }

  const halves = value.split('::');
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - left.length - right.length;
  if (halves.length === 1 && missing !== 0) return null;
  if (missing < 0) return null;

  const groups = [...left, ...Array(missing).fill('0'), ...right].map((part) => parseInt(part, 16));
  if (
    groups.length !== 8 ||
    groups.some((group) => !Number.isInteger(group) || group < 0 || group > 0xffff)
  ) {
    return null;
  }

  return groups;
}

function isNonPublicIPv6(ip: string): boolean {
  const groups = parseIPv6(ip);
  if (!groups) return true;

  // Only 2000::/3 is globally routable unicast space. This also rejects
  // unspecified, loopback, mapped/compatible, link-local, ULA and multicast.
  if (groups[0] < 0x2000 || groups[0] > 0x3fff) return true;

  // Special-use ranges inside the global-unicast block.
  if (groups[0] === 0x2001) {
    if (groups[1] === 0x0000) return true; // Teredo
    if (groups[1] === 0x0002 && groups[2] === 0x0000) return true; // benchmarking
    if (groups[1] === 0x0db8) return true; // documentation
    if (groups[1] >= 0x0010 && groups[1] <= 0x001f) return true; // ORCHIDv1
    if (groups[1] >= 0x0020 && groups[1] <= 0x002f) return true; // ORCHIDv2
  }
  if (groups[0] === 0x2002) return true; // 6to4 embeds an IPv4 destination
  if (groups[0] === 0x3fff && (groups[1] & 0xf000) === 0) return true; // documentation

  return false;
}

export function isPrivateIP(ip: string): boolean {
  const kind = isIP(ip.split('%')[0]);
  if (kind === 4) {
    const num = ipToNumber(ip.split('%')[0]);
    return PRIVATE_IPV4_RANGES.some((range) => num >= range.start && num <= range.end);
  }
  if (kind === 6) {
    return isNonPublicIPv6(ip);
  }
  return false;
}

export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');

  if (BLOCKED_HOSTNAMES.has(lower)) {
    return true;
  }

  return BLOCKED_TLDS.some((tld) => lower.endsWith(tld));
}
