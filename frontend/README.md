# Moat Coat — Frontend

Angular 22 frontend for [Moat Coat](https://github.com/Jawed-lol/MoatCoat), a security header scanner that grades websites A+ → F.

## What it does

- Scan any URL and get a backend-scored security header grade (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
- View scan history with Chart.js score trends
- Compare two scans side by side
- Schedule recurring scans
- Auth (register/login) with protected routes

## Getting started

```bash
npm install
npm start        # dev server at http://localhost:4200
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
  schedule/       recurring scan cron UI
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
