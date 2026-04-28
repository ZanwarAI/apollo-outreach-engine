import { createFileRoute } from "@tanstack/react-router";
import { env } from "@/lib/env";
import { buildAuthorizeUrl, generatePkce, generateState, savePending } from "@/lib/apollo/oauth";

export const Route = createFileRoute("/api/auth/apollo/login")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { codeVerifier, codeChallenge } = generatePkce();
          const state = generateState();
          savePending(state, codeVerifier, env.APOLLO_OAUTH_REDIRECT_URI);
          const url = await buildAuthorizeUrl({ codeChallenge, state });
          return Response.redirect(url, 302);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unknown OAuth init error";
          return new Response(`OAuth init failed: ${message}`, {
            headers: { "Content-Type": "text/plain" },
            status: 500,
          });
        }
      },
    },
  },
});
