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
| `Containerfile` | App image: Bun API + built SPA |
| `compose.yaml` | Full local stack: MongoDB + app |
| `scripts/container-entrypoint.sh` | Generates JWT_SECRET if unset, then starts the API |
| `AGENTS.md`, `docs/agents/` | Notes for coding agents: issue tracker and triage labels |

## Running it

MongoDB is required for auth, history, compare, share and schedules.

### With Podman (simplest)

```sh
podman-compose up --build        # http://localhost:3000
```

The app image serves the built Angular SPA from the API's own origin
(`WEB_ROOT`), so there is no proxy and no CORS setup.

- <http://localhost:3000/scan> — the app; register an account to unlock history, compare and schedules.
- <http://localhost:3000/api-docs/> — Swagger UI.
- `podman-compose logs -f app` — API logs.
- `podman-compose down` stops everything; `down -v` also wipes the database volume.

`JWT_SECRET` is set to `devsecret-change-me` in `compose.yaml` so logins survive
restarts locally. It is not a real secret.

### Development

Run MongoDB (for example `podman-compose up -d db`), then two processes; the
frontend proxies `/api` to the backend:

```sh
cd backend && JWT_SECRET=dev bun run dev   # http://localhost:3000
cd frontend && npm start                   # http://localhost:4200
```

Tests: `cd backend && bun test` and `cd frontend && npm test`.

### Environment variables

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `3000` | API port |
| `MONGODB_URI` | `mongodb://localhost:27017` | Compose sets `mongodb://db:27017` |
| `MONGODB_DB` | `moatcoat` | Database name |
| `JWT_SECRET` | — | Required; the app throws without it |
| `CORS_ORIGIN` | `localhost:4200/4201` | Only matters in development |
| `WEB_ROOT` | unset (API only) | Path to the built SPA; the image sets `/app/web` |
