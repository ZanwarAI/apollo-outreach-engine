import { Globe, Wrench } from "lucide-react";
import { RateLimitBadge } from "@/components/RateLimitBadge";
import type { AssistantEvent, ChatView } from "@/server/chat";
import type { LiveTurn } from "@/components/AgentTranscript";

interface ApolloUsagePanelProps {
  chatView: ChatView | null;
  live: LiveTurn | null;
}

const collectToolUses = (
  chatView: ChatView | null,
  live: LiveTurn | null,
): Extract<AssistantEvent, { kind: "tool_use" }>[] => {
  const out: Extract<AssistantEvent, { kind: "tool_use" }>[] = [];
  if (chatView) {
    for (const turn of chatView.turns) {
      if (!turn.assistant) {
        continue;
      }
      for (const ev of turn.assistant.events) {
        if (ev.kind === "tool_use") {
          out.push(ev);
        }
      }
    }
  }
  if (live) {
    for (const ev of live.events) {
      if (ev.kind === "tool_use") {
        out.push(ev);
      }
    }
  }
  return out;
};

const serverOf = (ev: Extract<AssistantEvent, { kind: "tool_use" }>): string => {
  if (ev.serverName) {
    return ev.serverName;
  }
  const m = /^mcp__([^_]+)__/.exec(ev.name);
  return m ? m[1] : "built-in";
};

const toolColor = (isApollo: boolean, isWeb: boolean): string => {
  if (isApollo) {
    return "var(--apollo)";
  }
  if (isWeb) {
    return "var(--info)";
  }
  return "var(--text-secondary)";
};

export const ApolloUsagePanel = ({ chatView, live }: ApolloUsagePanelProps) => {
  const toolUses = collectToolUses(chatView, live);
  const counts = new Map<string, number>();
  for (const ev of toolUses) {
    counts.set(ev.name, (counts.get(ev.name) ?? 0) + 1);
  }
  const entries = [...counts.entries()].toSorted((a, b) => b[1] - a[1]);
  const apolloCalls = toolUses.filter((ev) => serverOf(ev) === "apollo").length;
  const webCalls = toolUses.filter(
    (ev) => ev.name === "WebFetch" || ev.name === "WebSearch",
  ).length;

  return (
    <div className="flex h-full flex-col">
      <div
        className="flex items-center justify-between border-b px-5 py-4"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div>
          <div className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
            Agent usage
          </div>
          <div className="font-mono text-[10px]" style={{ color: "var(--text-dim)" }}>
            {toolUses.length} tool call{toolUses.length === 1 ? "" : "s"}
          </div>
        </div>
        <RateLimitBadge />
      </div>
      <div
        className="grid grid-cols-2 gap-2 border-b px-5 py-4"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div
          className="flex items-center gap-2 rounded-md px-3 py-2"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
        >
          <Wrench size={14} strokeWidth={2.2} style={{ color: "var(--apollo)" }} />
          <div className="flex flex-col">
            <span
              className="font-mono text-[9px] uppercase tracking-wider"
              style={{ color: "var(--text-dim)" }}
            >
              apollo
            </span>
            <span className="font-mono font-semibold text-sm" style={{ color: "var(--apollo)" }}>
              {apolloCalls}
            </span>
          </div>
        </div>
        <div
          className="flex items-center gap-2 rounded-md px-3 py-2"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
        >
          <Globe size={14} strokeWidth={2.2} style={{ color: "var(--info)" }} />
          <div className="flex flex-col">
            <span
              className="font-mono text-[9px] uppercase tracking-wider"
              style={{ color: "var(--text-dim)" }}
            >
              web
            </span>
            <span className="font-mono font-semibold text-sm" style={{ color: "var(--info)" }}>
              {webCalls}
            </span>
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto px-5 py-4">
        {entries.length === 0 ? (
          <div
            className="flex h-full items-center justify-center text-center text-xs"
            style={{ color: "var(--text-dim)" }}
          >
            No tool calls yet in this chat.
          </div>
        ) : (
          entries.map(([name, count]) => {
            const { short, server } = (() => {
              const m = /^mcp__([^_]+)__(.+)$/.exec(name);
              return m ? { server: m[1], short: m[2] } : { short: name };
            })();
            const isApollo = server === "apollo";
            const isWeb = name === "WebFetch" || name === "WebSearch";
            const color = toolColor(isApollo, isWeb);
            return (
              <div
                className="flex items-center justify-between rounded-md px-3 py-2"
                key={name}
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono text-[11px]" style={{ color }}>
                    {server ? `${server}.${short}` : short}
                  </div>
                </div>
                <div
                  className="ml-2 font-mono font-semibold text-xs"
                  style={{ color: "var(--text-primary)" }}
                >
                  {count}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
