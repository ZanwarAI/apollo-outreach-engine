// Production server wrapper: serves Vite client assets from dist/client/
// plus defers every other request to the TanStack Start fetch handler.
// Bun's default behavior on `bun dist/server/server.js` auto-starts a
// listener for the default-export fetch handler, but that handler has no
// knowledge of dist/client/assets/ — so without this wrapper the CSS + JS
// chunks 404 in production.

import path from "node:path";
// biome-ignore lint/style/noDefaultExport: TanStack emits a default export.
import handler from "./dist/server/server.js";

const CLIENT_DIR = path.resolve(process.cwd(), "dist", "client");
const PORT = Number.parseInt(process.env.PORT ?? "3000", 10);

const tanstackFetch = (handler as { fetch: (req: Request) => Promise<Response> }).fetch;

Bun.serve({
  port: PORT,
  // Bun's default is 10s, which is too short for LLM requests (token
  // validation, chat turns) that fan out to Anthropic.
  idleTimeout: 120,
  async fetch(req: Request) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/assets/") || url.pathname === "/favicon.ico") {
      const filePath = path.join(CLIENT_DIR, url.pathname);
      const file = Bun.file(filePath);
      if (await file.exists()) {
        return new Response(file);
      }
    }
    return tanstackFetch(req);
  },
});

console.log(`Server listening on http://0.0.0.0:${PORT}`);
