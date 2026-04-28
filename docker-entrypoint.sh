#!/bin/sh
set -e

# On first boot (or if seed/ was wiped), restore the seed bundle from the
# image into the mounted persistent disk at /app/data/seed. The disk mount
# at /app/data shadows anything baked into that path during docker build,
# so we keep a copy at /app/_seed and hydrate it here.
if [ ! -d /app/data/seed ] || [ -z "$(ls -A /app/data/seed 2>/dev/null)" ]; then
  echo "[entrypoint] data/seed/ not found on disk — restoring from image..."
  mkdir -p /app/data
  cp -R /app/_seed /app/data/seed
  echo "[entrypoint] restored $(find /app/data/seed -type f | wc -l) seed files"
fi

echo "[entrypoint] seed-lists..."
bun run seed-lists

echo "[entrypoint] migrate-json..."
bun run migrate-json

echo "[entrypoint] migrate-apollo-archive..."
bun run migrate-apollo-archive

echo "[entrypoint] starting server..."
exec bun run start
