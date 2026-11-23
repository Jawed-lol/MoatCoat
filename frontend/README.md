# Moat Coat — Frontend

Angular 22 frontend for [Moat Coat](https://github.com/Jawed-lol/MoatCoat), a security header scanner that grades websites A+ → F.

## What it does

- Scan any public URL and get a backend-scored security header grade (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
- View scan history with Chart.js score trends
- Tick two history rows to compare them side by side
- Share a scan through a revocable public link
- Schedule recurring scans (daily, weekly, monthly)
- Auth (register/login) with protected routes; logs out when the session expires

## Getting started

```bash
npm install
npm start        # dev server at http://localhost:4200 (proxies /api to the backend on :3000)
npm run build    # production build to dist/frontend
npm test         # unit tests (Vitest)
npm run lint     # ESLint
```

## Project structure

```
src/app/
  scan-form/      URL entry + scan submission
  report-card/    per-scan results and grade
  history/        scan history + Chart.js trends
  compare/        side-by-side scan comparison
  schedule/       scheduled rescans (standing orders)
  share/          public share token view
  marketing/      landing page
  login/, register/ auth forms
  shared/         services, models
```

## Tech stack

- Angular 22 (standalone components, reactive forms, control flow `@if`/`@for`)
- Chart.js 4 (score trend charts)
- RxJS, Vitest, ESLint + Prettier

## Related

Backend: `../backend` (Express, MongoDB, cron worker, rate limiting, SSRF protection)
