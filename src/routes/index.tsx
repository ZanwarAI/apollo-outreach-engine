import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChatHistoryRail } from "@/components/ChatHistoryRail";
import { ChatShell } from "@/components/ChatShell";
import {
  apolloConnectionQueryOptions,
  chatsQueryOptions,
  leadDomainsQueryOptions,
  llmStatusQueryOptions,
} from "@/lib/query-options";

const DashboardPage = () => {
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  return (
    <div className="-m-6 flex" style={{ height: "calc(100% + 3rem)" }}>
      <ChatHistoryRail activeChatId={activeChatId} onSelectChat={setActiveChatId} />
      <div className="min-w-0 flex-1">
        <ChatShell activeChatId={activeChatId} onChatCreated={setActiveChatId} />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/")({
  component: DashboardPage,
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([
      queryClient.prefetchQuery(llmStatusQueryOptions),
      queryClient.prefetchQuery(apolloConnectionQueryOptions),
      queryClient.prefetchQuery(leadDomainsQueryOptions),
      queryClient.prefetchQuery(chatsQueryOptions),
    ]);
  },
});
