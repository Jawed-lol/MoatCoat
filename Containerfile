# Moat Coat — the app container: the Bun API + the built Angular SPA.
# The database is a separate service (see compose.yaml), so this image no
# longer bundles mongod and the app can recover from a DB restart at runtime.
#
#   podman build -t localhost/moatcoat-app -f Containerfile .
#   podman-compose up --build
#   open http://localhost:3000/health
#
# Stage 1 builds the SPA because Angular needs Node. Stage 2 is the runtime:
# the SPA is copied in as static files and Express serves it from the same
# origin (see WEB_ROOT in backend/src/index.ts), so nothing needs a proxy.

# --- Stage 1: build the Angular SPA -----------------------------------------
FROM docker.io/node:22-bookworm-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npx ng build

# --- Stage 2: the runtime ---------------------------------------------------
# Same base as stage 1 so the image layers are shared.
FROM docker.io/node:22-bookworm-slim AS app

# Bun is the backend's own runtime (backend/package.json runs under bun).
# BUN_VERSION is pinned: the installer's default tracks whatever is current,
# which makes rebuilds non-reproducible.
ENV BUN_INSTALL=/usr/local \
    BUN_VERSION=1.4.4
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl unzip \
 && rm -rf /var/lib/apt/lists/* \
 && curl -fsSL https://bun.sh/install | bash \
 && bun --version

WORKDIR /app
# Dependencies first so the layer survives source edits.
COPY backend/package.json backend/bun.lock ./
RUN bun install --production --frozen-lockfile
# src only: backend/test/ needs mongodb-memory-server, which the production
# bun install deliberately omits.
COPY backend/src ./src
COPY --from=web /web/dist/frontend/browser /app/web

COPY scripts/container-entrypoint.sh /usr/local/bin/container-entrypoint
RUN chmod +x /usr/local/bin/container-entrypoint

ENV NODE_ENV=production \
    PORT=3000 \
    MONGODB_URI=mongodb://db:27017 \
    MONGODB_DB=moatcoat \
    WEB_ROOT=/app/web
# JWT_SECRET is deliberately NOT baked in: auth needs it, and the entrypoint
# generates an ephemeral one if unset.

RUN chown -R node:node /app
USER node

EXPOSE 3000
# Probing with bun (curl exists for the bun installer above; the probe
# doesn't need it). /health answers 503
# until Mongo is connected, so the start period must cover a slow DB wait.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD bun -e "const r = await fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health'); process.exit(r.ok ? 0 : 1)" || exit 1

ENTRYPOINT ["/usr/local/bin/container-entrypoint"]
