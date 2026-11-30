import { describe, it, expect, mock, afterAll } from 'bun:test';

// A public-looking name that resolves to loopback: the SSRF guard must refuse it
// before any request leaves.
mock.module('node:dns/promises', () => ({
  lookup: async (host: string) =>
    host === 'rebind.example'
      ? [{ address: '127.0.0.1', family: 4 }]
      : [{ address: '93.184.215.14', family: 4 }],
}));

const { fetchHeaders, FetchError } = await import('../src/scan/fetch.service.js');

describe('SSRF guard on DNS names', () => {
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: () => new Response('internal'),
  });
  afterAll(() => server.stop());

  it('blocks a hostname that resolves to a private address', async () => {
    const error = await fetchHeaders(`http://rebind.example:${server.port}/`).catch(
      (e: unknown) => e
    );
    expect(error).toBeInstanceOf(FetchError);
    expect((error as InstanceType<typeof FetchError>).code).toBe('BLOCKED');
  });
});
