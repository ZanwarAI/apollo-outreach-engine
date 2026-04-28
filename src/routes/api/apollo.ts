import { createFileRoute } from "@tanstack/react-router";
import { syncFromApollo } from "@/lib/apollo/sync";

export const Route = createFileRoute("/api/apollo")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const result = await syncFromApollo();
          return Response.json({ success: true, ...result });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unknown sync error";
          return Response.json({ error: message, success: false }, { status: 500 });
        }
      },
    },
  },
});
