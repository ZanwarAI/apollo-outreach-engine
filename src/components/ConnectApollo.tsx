import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Link as LinkIcon, Loader2, LogOut } from "lucide-react";
import { apolloConnectionQueryOptions } from "@/lib/query-options";
import { disconnectApollo } from "@/server/apollo-auth";

export const ConnectApollo = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery(apolloConnectionQueryOptions);
  const disconnectMut = useMutation({
    mutationFn: () => disconnectApollo(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["apolloConnection"] });
    },
  });

  if (isLoading) {
    return (
      <div
        className="flex items-center gap-2 rounded-lg p-4"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
      >
        <Loader2
          className="animate-spin"
          size={14}
          strokeWidth={2.2}
          style={{ color: "var(--text-dim)" }}
        />
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>
          Checking Apollo connection…
        </span>
      </div>
    );
  }

  if (data?.connected) {
    const identity = data.accountEmail ?? data.accountName ?? "Apollo account";
    return (
      <div
        className="rounded-lg p-5"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
      >
        <div className="mb-3 flex items-center gap-2.5">
          <CheckCircle2 size={18} strokeWidth={2.2} style={{ color: "var(--success)" }} />
          <div>
            <div className="font-semibold text-sm">Apollo connected</div>
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>
              {identity} · auto-refreshing
            </div>
          </div>
        </div>
        <button
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium text-xs"
          disabled={disconnectMut.isPending}
          onClick={() => disconnectMut.mutate()}
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            color: "var(--text-secondary)",
          }}
          type="button"
        >
          <LogOut size={12} strokeWidth={2.2} />
          {disconnectMut.isPending ? "Disconnecting…" : "Disconnect"}
        </button>
      </div>
    );
  }

  return (
    <div
      className="rounded-lg p-5"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
    >
      <div className="mb-3">
        <div className="font-semibold text-sm">Apollo not connected</div>
        <div className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
          The agent needs OAuth access to Apollo&apos;s MCP server to search leads, enrich records,
          and manage sequences. Your paid Apollo plan, your tools.
        </div>
      </div>
      <a
        className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 font-semibold text-sm"
        href="/api/auth/apollo/login"
        style={{ background: "var(--accent)", color: "#09090b" }}
      >
        <LinkIcon size={14} strokeWidth={2.4} />
        Connect Apollo
      </a>
    </div>
  );
};
