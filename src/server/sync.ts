import { createServerFn } from "@tanstack/react-start";
import { syncFromApollo } from "@/lib/apollo/sync";

export const triggerSync = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ success: boolean; recordsChanged?: number; error?: string }> => {
    try {
      const result = await syncFromApollo();
      return { recordsChanged: result.recordsChanged, success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown sync error";
      return { error: message, success: false };
    }
  },
);
