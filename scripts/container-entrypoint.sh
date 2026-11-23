#!/bin/sh
# Runtime entrypoint for the app container. The database is a separate compose
# service, so nothing runs in the background here and exec is safe: the app
# replaces this shell and receives signals directly.
set -eu

# A random secret keeps `docker run` working with no env, but every restart
# invalidates issued tokens. Set JWT_SECRET to keep sessions across restarts.
if [ -z "${JWT_SECRET:-}" ]; then
  JWT_SECRET="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  export JWT_SECRET
  echo "[entrypoint] JWT_SECRET not set — generated an ephemeral one."
  echo "[entrypoint] Pass -e JWT_SECRET=... to keep logins across restarts."
fi

exec bun src/index.ts
