# Apollo Outreach Engine

> This file contains commands and a high-level architecture overview only.
> Pipeline state lives in SQLite (`data/apollo.db`). Plans live in `.agent/`. Documentation lives in `docs/`.

## Architecture

TanStack Start (v1) full-stack app on Bun with SQLite (bun:sqlite). TanStack Query for data fetching/caching, TanStack Table for headless table state. Zod 4 for all server function input validation. Single source of truth is `data/apollo.db`. Apollo REST API auto-syncs every 60s. SSE pushes live updates to the UI. All scripts are TypeScript.

## Commands

```bash
bun run dev              # Start dev server (localhost:3000)
bun run build            # Production build
bun run type-check       # TypeScript check (no emit)
bun run lint             # oxlint (Ultracite policy)
bun run fmt              # oxfmt --write (format in place)
bun run fmt:check        # oxfmt --check (CI, no writes)
bun run seed-lists       # Populate list definitions

# Batch scripts
bun run src/scripts/bulk-create.ts      # Bulk create contacts from a JSON file
bun run src/scripts/generate-bullets.ts # Generate email bullets
```

## Linting & Formatting

Oxlint + Oxfmt via Ultracite presets. Config: `oxlint.config.ts`, `oxfmt.config.ts`. Pre-commit enforcement via Lefthook (`lefthook.yml`).

## Project Structure

- `src/routes/` — TanStack file-based routes
- `src/components/` — React components
- `src/server/` — Server functions (createServerFn)
- `src/lib/db/` — SQLite schema, connection, queries
- `src/lib/apollo/` — Apollo REST API client + sync
- `src/scripts/` — CLI batch tools
- `data/apollo.db` — SQLite database
- `apollo-mcp/` — Apollo MCP tool reference docs
- `prompts/` — Agent instruction files
- `docs/` — Specs and architecture

## Guardrails

- Never enroll deny-list contacts or blocked-company employees in sequences
- Pause and confirm before enrichment batches (costs Apollo lead credits)
- Apollo rate limits: 50/min, 200/hour, 600/day; lead credits depend on plan
- Owner-defined blocked-company and sector filters live in the agent prompt — the agent refuses to enroll anyone matching them
