import { createFileRoute } from "@tanstack/react-router";
import { exchangeCode, popPending } from "@/lib/apollo/oauth";
import { probeApolloIdentity, saveToken } from "@/lib/apollo/token";

const errorResponse = (message: string, status = 400): Response =>
  new Response(`Apollo OAuth error: ${message}`, {
    headers: { "Content-Type": "text/plain" },
    status,
  });

export const Route = createFileRoute("/api/auth/apollo/callback")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const oauthError = url.searchParams.get("error");
        if (oauthError) {
          const desc = url.searchParams.get("error_description") ?? "";
          return errorResponse(`${oauthError} ${desc}`.trim());
        }
        if (!(code && state)) {
          return errorResponse("missing code or state");
        }
        const pending = popPending(state);
        if (!pending) {
          return errorResponse("unknown or expired state");
        }
        try {
          const token = await exchangeCode({
            code,
            codeVerifier: pending.codeVerifier,
            redirectUri: pending.redirectUri,
          });
          const identity = await probeApolloIdentity(token.access_token);
          saveToken({
            accountEmail: identity.email,
            accountName: identity.name,
            token,
          });
          return Response.redirect("/settings?apollo=connected", 302);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unknown error";
          return errorResponse(message, 500);
        }
      },
    },
  },
});
