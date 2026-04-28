import { useState, useTransition } from "react";
import { triggerSync } from "@/server/sync";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Loader2 } from "lucide-react";
import { RateLimitBadge } from "@/components/RateLimitBadge";

export const TopBar = ({ creditsRemaining }: { creditsRemaining: number }) => {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [syncResult, setSyncResult] = useState<string | null>(null);

  const handleSync = () => {
    setSyncResult(null);
    startTransition(async () => {
      const result = await triggerSync();
      if (result.success) {
        setSyncResult(
          `Synced ${result.recordsChanged ?? 0} record${result.recordsChanged === 1 ? "" : "s"}`,
        );
        queryClient.invalidateQueries();
      } else {
        setSyncResult(result.error ?? "Sync failed");
      }
      setTimeout(() => setSyncResult(null), 4000);
    });
  };

  return (
    <header
      className="sticky top-0 z-40 flex items-center justify-between border-b px-6"
      style={{
        backdropFilter: "blur(12px)",
        background: "rgba(9, 9, 11, 0.8)",
        borderColor: "var(--border)",
        height: 56,
        minHeight: 56,
      }}
    >
      <div />

      <div className="flex items-center gap-4">
        {syncResult && (
          <span
            className="text-xs animate-fade-in font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            {syncResult}
          </span>
        )}

        <RateLimitBadge />

        <div
          className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-mono"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            color: "var(--text-secondary)",
          }}
        >
          <span className="font-semibold" style={{ color: "var(--accent)" }}>
            {creditsRemaining.toLocaleString()}
          </span>
          <span style={{ color: "var(--text-dim)" }}>credits</span>
        </div>

        <button
          type="button"
          onClick={handleSync}
          disabled={isPending}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
          style={{
            background: isPending ? "var(--bg-elevated)" : "var(--accent-soft)",
            border: "1px solid var(--border)",
            color: isPending ? "var(--text-dim)" : "var(--accent)",
            cursor: isPending ? "not-allowed" : "pointer",
          }}
        >
          {isPending ? (
            <Loader2
              size={13}
              strokeWidth={2.5}
              className="animate-spin"
              style={{ color: "var(--text-dim)" }}
            />
          ) : (
            <RefreshCw size={13} strokeWidth={2.2} />
          )}
          {isPending ? "Syncing..." : "Sync Now"}
        </button>
      </div>
    </header>
  );
};
