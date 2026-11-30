import { describe, it, expect } from 'bun:test';
import { fetchHeaders, FetchError } from '../src/scan/fetch.service.js';
import { scanUrl } from '../src/scan/scan.service.js';
import { isPrivateIP, isBlockedHostname } from '../src/utils/ip.js';

describe('IP utilities', () => {
  describe('isPrivateIP', () => {
    it('blocks loopback', () => {
      expect(isPrivateIP('127.0.0.1')).toBe(true);
      expect(isPrivateIP('::1')).toBe(true);
      expect(isPrivateIP('127.255.255.255')).toBe(true);
    });

    it('blocks RFC 1918 private ranges', () => {
      expect(isPrivateIP('10.0.0.1')).toBe(true);
      expect(isPrivateIP('10.255.255.255')).toBe(true);
      expect(isPrivateIP('172.16.0.1')).toBe(true);
      expect(isPrivateIP('172.31.255.255')).toBe(true);
      expect(isPrivateIP('192.168.0.1')).toBe(true);
      expect(isPrivateIP('192.168.255.255')).toBe(true);
    });

    it('blocks link-local', () => {
      expect(isPrivateIP('169.254.0.1')).toBe(true);
      expect(isPrivateIP('fe80::1')).toBe(true);
    });

    it('blocks cloud metadata', () => {
      expect(isPrivateIP('169.254.169.254')).toBe(true);
    });

    it('blocks non-public IPv4 ranges', () => {
      expect(isPrivateIP('0.0.0.0')).toBe(true);
      expect(isPrivateIP('0.1.2.3')).toBe(true);
      expect(isPrivateIP('100.64.0.1')).toBe(true);
      expect(isPrivateIP('198.18.0.1')).toBe(true);
      expect(isPrivateIP('224.0.0.1')).toBe(true);
    });

    it('blocks non-public and mapped IPv6 addresses', () => {
      expect(isPrivateIP('::')).toBe(true);
      expect(isPrivateIP('::ffff:127.0.0.1')).toBe(true);
      expect(isPrivateIP('::ffff:7f00:1')).toBe(true);
      expect(isPrivateIP('fd00::1')).toBe(true);
      expect(isPrivateIP('2001:db8::1')).toBe(true);
    });

    it('allows public IPs', () => {
      expect(isPrivateIP('8.8.8.8')).toBe(false);
      expect(isPrivateIP('1.1.1.1')).toBe(false);
      expect(isPrivateIP('142.250.185.206')).toBe(false); // google.com
      expect(isPrivateIP('2606:4700:4700::1111')).toBe(false);
    });
  });

  describe('isBlockedHostname', () => {
    it('blocks localhost variants', () => {
      expect(isBlockedHostname('localhost')).toBe(true);
      expect(isBlockedHostname('LOCALHOST')).toBe(true);
    });

    it('blocks private TLDs', () => {
      expect(isBlockedHostname('example.local')).toBe(true);
      expect(isBlockedHostname('internal.corp')).toBe(true);
      expect(isBlockedHostname('server.home')).toBe(true);
      expect(isBlockedHostname('router.lan')).toBe(true);
      expect(isBlockedHostname('kubernetes.default.svc')).toBe(true);
      expect(isBlockedHostname('host.docker.internal')).toBe(true);
      expect(isBlockedHostname('host.containers.internal')).toBe(true);
    });

    it('allows public hostnames', () => {
      expect(isBlockedHostname('example.com')).toBe(false);
      expect(isBlockedHostname('github.com')).toBe(false);
      expect(isBlockedHostname('google.com')).toBe(false);
    });
  });
});

describe('fetchHeaders', () => {
  // These tests will need a mock server or will test the SSRF guards
  // For now, test that blocked URLs throw

  it('throws on private IP URLs', async () => {
    await expect(fetchHeaders('http://127.0.0.1')).rejects.toThrow('Blocked');
    await expect(fetchHeaders('http://10.0.0.1')).rejects.toThrow('Blocked');
    await expect(fetchHeaders('http://192.168.1.1')).rejects.toThrow('Blocked');
  });

  it('throws on blocked hostnames', async () => {
    await expect(fetchHeaders('http://localhost')).rejects.toThrow('Blocked');
    await expect(fetchHeaders('http://example.local')).rejects.toThrow('Blocked');
  });

  it('throws on metadata endpoint', async () => {
    await expect(fetchHeaders('http://169.254.169.254')).rejects.toThrow('Blocked');
  });

  it('blocks loopback aliases before making a request', async () => {
    await expect(fetchHeaders('http://0.0.0.0')).rejects.toThrow('Blocked');
    await expect(fetchHeaders('http://[::ffff:127.0.0.1]')).rejects.toThrow('Blocked');
    await expect(fetchHeaders('http://[::]')).rejects.toThrow('Blocked');
  });

  it('preserves FetchError details across the scan service boundary', async () => {
    const error = await scanUrl('http://127.0.0.1').catch((value: unknown) => value);
    expect(error).toBeInstanceOf(FetchError);
    expect((error as FetchError).code).toBe('BLOCKED');
  });

  // Note: Actual HTTP fetch tests would require a test server
  // Integration tests will cover the happy path
});
