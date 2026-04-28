# apollo-mcp/

> **Reference dump only. Not parsed at runtime. Not used to build a custom MCP wrapper.**

## What this folder is

Human-readable documentation of the **Apollo.io remote MCP server** at `https://mcp.apollo.io/mcp`:

- `index.md` — grouped navigation across the 18 tools.
- `apollo_*.md` — one file per tool, containing:
  - **Description** — the verbatim prompt text the agent sees in the tool list (plain English: when to call it, what it does, any guardrails).
  - **Schema** — the JSON parameter contract (required/optional fields, enums, validation patterns).
- `verify/` — raw probe outputs captured during the architecture decision (kept for traceability; not consumed at runtime).

## What this folder is NOT

- **Not** parsed by application code. Nothing in `src/` reads these files.
- **Not** used to construct an in-process SDK MCP server (`createSdkMcpServer` / `tool()`).
- **Not** a translation layer, adapter, schema source, or runtime contract.

If you delete this folder, the agent still works. If you edit a schema here, nothing changes at runtime.

## How the MCP connection actually works

The agent talks to Apollo's MCP server over **Streamable HTTP with OAuth 2.0**. The flow lives entirely in our backend + the Claude Agent SDK:

1. **OAuth in the UI** — user clicks "Connect Apollo", we run the standard auth-code + PKCE flow against `https://mcp.apollo.io/.well-known/oauth-authorization-server`.
2. **Token storage** — access + refresh tokens live in SQLite (`apollo_oauth_token` table), keyed by user.
3. **SDK wires the MCP** — when we invoke `query()` from `@anthropic-ai/claude-agent-sdk`, we pass:
   ```ts
   mcpServers: {
     apollo: {
       type: "http",
       url:  "https://mcp.apollo.io/mcp",
       headers: { Authorization: `Bearer ${accessToken}` },
     },
   }
   ```
4. **Tool exposure** — `allowedTools: ["mcp__apollo__*", "WebFetch", "WebSearch"]` lets the model call any of the 18 Apollo tools plus the two web tools.
5. **Refresh on 401** — backend refresh-grants a new token and re-issues the call.

The schemas in this folder come from Apollo and are enforced **server-side by Apollo**, not by us.

## Why we kept the dump

Quick visual reference when reasoning about which tool the agent might pick, what scopes a request needs, and what shape responses come back in. **For humans, not for code.**

## Single source of truth

For any runtime behavior — read the relevant code, not these files:

- OAuth wiring → `src/server/auth/apollo.ts` (planned)
- Token storage → `src/lib/db/apollo-tokens.ts` (planned), `apollo_oauth_token` table in `src/lib/db/migrations.ts`
- SDK invocation → `src/lib/llm/client.ts`
- System prompt → `prompts/<agentic-prompt>.md` (planned)
