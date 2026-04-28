FROM oven/bun:1.3.11-alpine

WORKDIR /app

# Deps — --ignore-scripts skips `prepare` (lefthook install needs git, which
# isn't in alpine and isn't useful in prod anyway).
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

# Source
COPY . .

# Build
RUN bun run build

# The persistent disk mounts at /app/data at runtime and HIDES anything baked
# into that path during build. Move seed/ out so we can hydrate into the disk
# on first boot via the entrypoint.
RUN mv data/seed /app/_seed && chmod +x docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
