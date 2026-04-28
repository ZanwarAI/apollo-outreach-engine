import { createFileRoute } from "@tanstack/react-router";
import { getVersion } from "@/lib/db/queries";

export const Route = createFileRoute("/api/sse")({
  server: {
    handlers: {
      GET: () => {
        let lastVersion = getVersion();
        let interval: ReturnType<typeof setInterval> | null = null;

        const stream = new ReadableStream({
          cancel() {
            if (interval) {
              clearInterval(interval);
            }
          },
          start(controller) {
            const encoder = new TextEncoder();

            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ version: lastVersion })}\n\n`),
            );

            interval = setInterval(() => {
              try {
                const currentVersion = getVersion();
                if (currentVersion !== lastVersion) {
                  lastVersion = currentVersion;
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ version: currentVersion })}\n\n`),
                  );
                }
              } catch {
                if (interval) {
                  clearInterval(interval);
                }
                controller.close();
              }
            }, 2000);
          },
        });

        return new Response(stream, {
          headers: {
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "Content-Type": "text/event-stream",
          },
        });
      },
    },
  },
});
