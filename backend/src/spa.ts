import express from 'express';

// Serves the built Angular SPA from `webRoot` (WEB_ROOT in the container):
// static files, then index.html for the deep links the Angular router owns.
// Express 5 dropped the bare '*' wildcard, hence the regex path. Top-level
// API paths are excluded as whole segments and case-insensitively, so /api,
// /API/scan and /health fall through to the API routes instead of being
// served the SPA. A missing/relative webRoot surfaces as a sendFile error
// (Express's own handler turns it into a 500), not a silent fallback.
export function mountSpa(app: express.Express, webRoot: string): void {
  app.use(express.static(webRoot, { index: false }));
  app.get(/^\/(?!(?:api|health|api-docs)(?:\/|$)).*/i, (_req, res) => {
    res.sendFile('index.html', { root: webRoot });
  });
}
