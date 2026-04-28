import { useEffect, useRef } from "react";
import type { QueryClient } from "@tanstack/react-query";

export const useRealtimeData = (queryClient: QueryClient) => {
  const lastVersionRef = useRef(0);

  useEffect(() => {
    const eventSource = new EventSource("/api/sse");

    eventSource.addEventListener("message", (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.version !== lastVersionRef.current) {
          lastVersionRef.current = data.version;
          queryClient.invalidateQueries();
        }
      } catch {
        /* ignore malformed messages */
      }
    });

    return () => eventSource.close();
  }, [queryClient]);
};
