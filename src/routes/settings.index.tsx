import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock, RefreshCw, ShieldBan, UserX } from "lucide-react";
import { ConnectApollo } from "@/components/ConnectApollo";
import { TokenPasteForm } from "@/components/TokenPasteForm";
import { TokenStatusCard } from "@/components/TokenStatusCard";
import {
  apolloConnectionQueryOptions,
  blockedCompaniesQueryOptions,
  denyListContactsQueryOptions,
  llmStatusQueryOptions,
} from "@/lib/query-options";
import { fetchSettingsEnv } from "@/server/queries";

const SyncIntervalSection = ({ syncDisplay }: { syncDisplay: string }) => (
  <div
    className="rounded-lg p-5"
    style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border-subtle)",
    }}
  >
    <div className="mb-4 flex items-center gap-2">
      <Clock size={16} strokeWidth={2.2} style={{ color: "var(--cyan)" }} />
      <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>
        Apollo REST sync interval
      </h2>
    </div>
    <div className="flex items-center gap-2">
      <RefreshCw size={14} strokeWidth={2} style={{ color: "var(--text-dim)" }} />
      <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
        {syncDisplay}
      </span>
    </div>
  </div>
);

const BlockedCompaniesSection = ({
  blockedCompanies,
}: {
  blockedCompanies: { name: string }[] | undefined;
}) => {
  const count = blockedCompanies?.length ?? 0;
  const hasItems = count > 0;

  return (
    <div
      className="rounded-lg p-5"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div className="mb-4 flex items-center gap-2">
        <ShieldBan size={16} strokeWidth={2.2} style={{ color: "var(--danger)" }} />
        <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>
          Blocked Companies
        </h2>
        <span
          className="ml-auto rounded-full px-2 py-0.5 font-semibold text-[11px]"
          style={{
            background: hasItems ? "var(--danger-soft)" : "var(--success-soft)",
            color: hasItems ? "var(--danger)" : "var(--success)",
          }}
        >
          {count}
        </span>
      </div>
      {blockedCompanies?.length ? (
        <div className="flex flex-wrap gap-2">
          {blockedCompanies.map((co) => (
            <span
              className="rounded-md px-2.5 py-1 font-medium text-xs"
              key={co.name}
              style={{
                background: "var(--danger-soft)",
                border: "1px solid var(--danger)30",
                color: "var(--danger)",
              }}
            >
              {co.name}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No blocked companies
        </p>
      )}
    </div>
  );
};

const DenyListSection = ({
  denyList,
}: {
  denyList: { first_name: string; last_name: string }[] | undefined;
}) => {
  const count = denyList?.length ?? 0;
  const hasItems = count > 0;

  return (
    <div
      className="rounded-lg p-5"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div className="mb-4 flex items-center gap-2">
        <UserX size={16} strokeWidth={2.2} style={{ color: "var(--danger)" }} />
        <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>
          Deny List
        </h2>
        <span
          className="ml-auto rounded-full px-2 py-0.5 font-semibold text-[11px]"
          style={{
            background: hasItems ? "var(--danger-soft)" : "var(--success-soft)",
            color: hasItems ? "var(--danger)" : "var(--success)",
          }}
        >
          {count}
        </span>
      </div>
      {denyList?.length ? (
        <div className="flex flex-wrap gap-2">
          {denyList.map((c) => (
            <span
              className="rounded-md px-2.5 py-1 font-medium text-xs"
              key={`${c.first_name}-${c.last_name}`}
              style={{
                background: "var(--danger-soft)",
                border: "1px solid var(--danger)30",
                color: "var(--danger)",
              }}
            >
              {c.first_name} {c.last_name}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No deny-list contacts
        </p>
      )}
    </div>
  );
};

const AgentAccessSection = () => {
  const { data: status } = useQuery(llmStatusQueryOptions);
  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-semibold text-lg tracking-tight">Agent access</h2>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Connect Claude (reasoning) and Apollo (tools). Both are required for the chat agent to
          run.
        </p>
      </div>
      <div className="space-y-3">
        <h3
          className="font-semibold text-xs uppercase tracking-wider"
          style={{ color: "var(--text-dim)" }}
        >
          Claude LLM
        </h3>
        {status ? <TokenStatusCard status={status} /> : null}
        <TokenPasteForm />
      </div>
      <div className="space-y-3">
        <h3
          className="font-semibold text-xs uppercase tracking-wider"
          style={{ color: "var(--text-dim)" }}
        >
          Apollo MCP
        </h3>
        <ConnectApollo />
      </div>
    </section>
  );
};

const SettingsPage = () => {
  const { env } = Route.useLoaderData();
  const { data: blockedCompanies } = useQuery(blockedCompaniesQueryOptions);
  const { data: denyList } = useQuery(denyListContactsQueryOptions);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-bold text-2xl tracking-tight">Settings</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          Agent credentials, sync cadence, and safety lists.
        </p>
      </div>

      <div className="space-y-8">
        <AgentAccessSection />

        <section className="space-y-4">
          <h2 className="font-semibold text-lg tracking-tight">Background sync</h2>
          <SyncIntervalSection syncDisplay={env.syncDisplay} />
        </section>

        <section className="space-y-4">
          <h2 className="font-semibold text-lg tracking-tight">Safety lists</h2>
          <BlockedCompaniesSection blockedCompanies={blockedCompanies} />
          <DenyListSection denyList={denyList} />
        </section>
      </div>
    </div>
  );
};

export const Route = createFileRoute("/settings/")({
  component: SettingsPage,
  loader: async ({ context: { queryClient } }) => {
    const [env] = await Promise.all([
      fetchSettingsEnv(),
      queryClient.prefetchQuery(blockedCompaniesQueryOptions),
      queryClient.prefetchQuery(denyListContactsQueryOptions),
      queryClient.prefetchQuery(llmStatusQueryOptions),
      queryClient.prefetchQuery(apolloConnectionQueryOptions),
    ]);
    return { env };
  },
});
