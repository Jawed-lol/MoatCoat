import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import request from 'supertest';
import express from 'express';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mountSpa } from '../src/spa.js';

// The mount under test is the same function index.ts wires up at startup with
// WEB_ROOT, exercised on a bare app with two stand-in API routes so the
// case-insensitive routing behaviour is real rather than mocked.
let app: express.Express;
let webRoot: string;

function isIndexHtml(body: string): boolean {
  return body.includes('data-moatcoat-spa-root');
}

beforeAll(() => {
  webRoot = mkdtempSync(join(tmpdir(), 'moatcoat-web-'));
  writeFileSync(
    join(webRoot, 'index.html'),
    '<!doctype html><title>Moat Coat</title data-moatcoat-spa-root>'
  );

  app = express();
  // Stand-ins for the real top-level routes (index.ts): /health answers JSON,
  // /api/history needs auth. Registered before mountSpa, like the real app.
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/api/history', (_req, res) => {
    res.status(401).json({ error: 'unauthorized' });
  });
  mountSpa(app, webRoot);
});

afterAll(() => {
  rmSync(webRoot, { recursive: true, force: true });
});

describe('mountSpa', () => {
  it('serves index.html at the deep links the Angular router owns', async () => {
    for (const path of ['/', '/history', '/share/abc123token']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(isIndexHtml(res.text)).toBe(true);
    }
  });

  it('does not serve the SPA for /api or /api/... paths', async () => {
    for (const path of ['/api', '/api/scan', '/api/unknown-route']) {
      const res = await request(app).get(path);
      expect(isIndexHtml(res.text)).toBe(false);
    }
  });

  it('does not serve the SPA for the API top-level paths, any case', async () => {
    // /health is JSON; the auth route answers /API/history because Express
    // routing is case-insensitive — the fallback regex must not hijack either.
    const health = await request(app).get('/health');
    expect(health.headers['content-type']).toContain('application/json');
    expect(isIndexHtml(health.text)).toBe(false);

    const authRoute = await request(app).get('/API/history');
    expect(authRoute.status).toBe(401);
    expect(isIndexHtml(authRoute.text)).toBe(false);
  });
});
