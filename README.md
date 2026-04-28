# Apollo Outreach Engine

> Cold-outreach pipeline driven by the Apollo MCP. Search, enrich, screen, draft, schedule follow-ups.

A full-stack TanStack Start app that wraps Apollo.io behind a tight UI, plus a Claude Agent SDK-driven workflow that pairs Apollo MCP with WebFetch and WebSearch to enrich leads, screen them against owner-defined rules, draft personalized cold emails, and stage Gmail drafts for review.

## What it does

1. **Sync** — pulls accounts, contacts, sequences, and email accounts from Apollo into a local SQLite store every 60 seconds.
2. **Enrich** — given an ICP (industry, role, geography, etc.), runs Apollo `mixed_people_api_search` and `organizations_enrich` to produce a ranked list with verified emails.
3. **Screen** — applies owner-defined deny lists, blocked-company lists, and ethical/sector filters before any contact reaches a sequence.
4. **Draft** — generates 3-sentence cold emails using the `prompts/` instructions, saves to a local outbox, and creates Gmail drafts for review.
5. **Enroll** — only after explicit owner consent, adds drafted contacts to an Apollo emailer campaign.
6. **Track** — live SSE stream pushes pipeline state into the dashboard UI.

## Architecture

```
┌──────────┐   REST   ┌────────────┐   bun:sqlite   ┌────────────┐
│ Apollo.io│ ───────→ │  sync loop │ ──────────────→│ apollo.db  │
└──────────┘          └────────────┘                └────────────┘
       ▲                                                   │
       │ MCP (OAuth)                                       │ TanStack Query
       │                                                   ▼
┌────────────────────┐         server functions    ┌────────────────┐
│ Claude Agent SDK   │ ←─────────────────────────→ │ TanStack Start │
│  + Apollo MCP tools│                              │  React 19 UI   │
│  + WebFetch / Search│                             └────────────────┘
└────────────────────┘
       │
       ▼
   Gmail drafts (via Gmail MCP)
   Calendar follow-ups (via GCal MCP)
```

## Stack

- **Runtime**: Bun (package manager + server), TypeScript (ES2025)
- **Framework**: TanStack Start 1.x on Vite, TanStack Router, React 19
- **Data**: TanStack Query 5, TanStack Table 8, Zod 4 for server-function validation
- **Database**: SQLite via `bun:sqlite` (WAL mode)
- **Styling**: Tailwind CSS 4
- **Agent**: Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`) wired to Apollo MCP (OAuth) + WebFetch/WebSearch
- **Apollo**: Dual-path — REST (`X-Api-Key`) for background sync, MCP (`Bearer` OAuth) for agent tool calls
- **Live updates**: SSE version stream at `/api/sse`; Apollo REST auto-sync on `SYNC_INTERVAL_MS`
- **Tooling**: Oxlint + Oxfmt via Ultracite, Lefthook pre-commit

## Quick Start

```bash
bun install
cp .env.example .env       # fill in APOLLO_API_KEY
bun run seed-lists         # populate list + sequence definitions
bun run setup:auth         # generate a Claude OAuth token
bun run dev                # http://localhost:3000
```

Then in the UI: paste the OAuth token, connect your Apollo workspace at `/settings`, and start running searches.

## Environment

```
APOLLO_API_KEY=...         # required
APP_PASSWORD=...           # optional, gates the dashboard
SYNC_INTERVAL_MS=60000     # how often to pull from Apollo
```

## Project Structure

```
src/
├── routes/        TanStack Start file-based routes + /api endpoints
├── server/        createServerFn handlers (sync, enrich, enroll, queries)
├── lib/
│   ├── db/        bun:sqlite connection, migrations, queries
│   └── apollo/    REST client, rate-limit tracking, sync loop
├── components/    React UI
├── styles/        Tailwind + globals
└── scripts/       CLI batch tools
apollo-mcp/        Apollo MCP tool reference docs
prompts/           Agent instruction files
docs/              Architecture and specs
```

## Scripts

```bash
bun run dev               # Vite dev server
bun run build             # Production build to dist/
bun run start             # Serve dist/server/server.js
bun run type-check        # tsc --noEmit
bun run lint              # oxlint
bun run fmt               # oxfmt --write
bun run check             # ultracite check
bun run fix               # ultracite fix
bun run seed-lists        # Seed lists + sequences
bun run setup:auth        # Generate a Claude OAuth token
bun run bulk-create       # Bulk create contacts from a JSON file
bun run generate-bullets  # Generate email bullets
```

## Guardrails

- Never enroll deny-list contacts or blocked-company employees in sequences
- Pause and confirm before enrichment batches (each call costs Apollo lead credits)
- Apollo rate limits: 50/min, 200/hour, 600/day; lead credits per plan
- Owner-defined blocked companies and sector filters live in the agent prompt; the agent refuses to enroll anyone matching them, even when asked

## Why this exists

Cold outreach is the kind of work that should be automated end-to-end. Agentic AI is finally good enough that the *bottleneck* is no longer the model — it's giving the model the right tools, the right ICP, and the right ethical guardrails. This repo is the scaffolding for that.

Bring your own Apollo API key, your own ICP, and your own deny lists. The architecture is the value.

## License

MIT.
