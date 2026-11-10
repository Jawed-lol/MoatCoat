# Moat Coat

A website security-header scanner: give it a URL, it fetches the live headers,
grades the six that matter against a weighted rubric, and returns a letter
grade from A+ to F. Backend is Express on Bun; frontend is Angular 22.

## Repository layout

| Path | What it is |
| --- | --- |
| `PRODUCT.md` | Product truth: the six headers, their weights, grade bands, rate limits |
| `DESIGN.md` | The design system ("The Medical Inspector's Field Chart") |
| `backend/` | Express + Bun API, port 3000 |
| `frontend/` | Angular 22 app, port 4200 (dev) |
| `scripts/container-entrypoint.sh` | Generates JWT_SECRET if unset, then starts the API |
| `Containerfile` | App image: Bun API + built SPA (the database is a compose service) |
| `compose.yaml` | Full local stack: db + app |

## Running it

MongoDB is required for auth, history, compare, share and schedules. Redis is
optional (`REDIS_URL`); without it the rate limiter counts in memory.

### Development

Two processes, and the frontend proxies `/api` to the backend:

```sh
cd backend && bun run dev          # http://localhost:3000
cd frontend && npm start           # http://localhost:4200, proxies /api
```

Tests: `cd backend && bun test` and `cd frontend && npm test`.

### Full stack in containers (podman)

Three parts, one URL: `compose.yaml` runs the database and the app image, and
the app image serves the built Angular SPA from the API's own origin
(`WEB_ROOT`), so there is no proxy and no CORS setup.

```sh
podman-compose up --build        # http://localhost:3000
```

Useful while testing:

- <http://localhost:3000/scan> — the SPA; register an account first, then the
  masthead shows Log out and the DB-backed pages work.
- <http://localhost:3000/api-docs/> — Swagger against the same origin.
- `podman-compose logs -f app` — watch the Mongo connection and reconnect logs.
- After a backend change: `podman-compose build app && podman-compose up -d
  --force-recreate app`. `up -d` alone keeps the old container even after a
  rebuild, because it only reacts to compose-file changes.
- `podman-compose down` stops both containers; `down -v` also wipes the
  `moatcoat-db` volume (accounts and scans included).

The app starts DB-less by design and reconnects in the background when the
database arrives late (`backend/src/db/mongo.ts`), so a `db` restart or a
slow first boot recovers without restarting the app. `JWT_SECRET` is set to
`devsecret-change-me` in `compose.yaml` so logins survive restarts locally;
treat it as anything but a real secret for that reason.

### Environment variables

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `3000` | API + SPA port inside the container |
| `MONGODB_URI` | `mongodb://localhost:27017` | The compose stack sets `mongodb://db:27017` |
| `MONGODB_DB` | `moatcoat` | Database name. Renamed from the earlier `moatcat` spelling; existing local rows stay in the old-named DB |
| `JWT_SECRET` | — | Required; the app throws without it |
| `REDIS_URL` | — | Optional; enables a shared rate-limit counter |
| `CORS_ORIGIN` | `localhost:4200/4201` | Irrelevant when WEB_ROOT is set (same origin) |
| `WEB_ROOT` | unset (API only) | Path to the built SPA; enables same-origin serving. The image sets `/app/web` |
