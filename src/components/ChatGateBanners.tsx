import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { apolloConnectionQueryOptions, llmStatusQueryOptions } from "@/lib/query-options";

interface GateState {
  claudeMissing: boolean;
  apolloMissing: boolean;
}

export const useChatGateState = (): GateState => {
  const { data: llm } = useQuery(llmStatusQueryOptions);
  const { data: apollo } = useQuery(apolloConnectionQueryOptions);
  return {
    apolloMissing: apollo ? !apollo.connected : false,
    claudeMissing: llm ? llm.status !== "valid" : false,
  };
};

const Banner = ({
  tone,
  title,
  body,
  action,
}: {
  tone: "danger" | "warning";
  title: string;
  body: string;
  action: string;
}) => {
  const color = tone === "danger" ? "var(--danger)" : "var(--warning, #eab308)";
  const soft =
    tone === "danger" ? "var(--danger-soft)" : "var(--warning-soft, rgba(234,179,8,0.12))";
  return (
    <div
      className="flex items-start gap-3 border-b px-6 py-3"
      style={{ background: soft, borderColor: `${color}30` }}
    >
      <AlertTriangle className="mt-0.5 shrink-0" size={15} strokeWidth={2.2} style={{ color }} />
      <div className="flex-1">
        <div className="text-sm font-semibold" style={{ color }}>
          {title}
        </div>
        <div className="text-xs" style={{ color: "var(--text-muted)" }}>
          {body}
        </div>
      </div>
      <Link
        className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        style={{ background: color, color: "#09090b" }}
        to="/settings"
      >
        {action}
        <ArrowRight size={12} strokeWidth={2.4} />
      </Link>
    </div>
  );
};

export const ChatGateBanners = () => {
  const { claudeMissing, apolloMissing } = useChatGateState();
  if (!claudeMissing && !apolloMissing) {
    return null;
  }
  return (
    <div className="flex flex-col">
      {claudeMissing ? (
        <Banner
          action="Connect Claude"
          body="Paste a Claude OAuth token in Settings — the agent can't reason without it."
          title="Claude is not connected"
          tone="danger"
        />
      ) : null}
      {apolloMissing ? (
        <Banner
          action="Connect Apollo"
          body="The agent can still use WebFetch and WebSearch, but Apollo MCP tools are offline until you authorize."
          title="Apollo is not connected"
          tone="warning"
        />
      ) : null}
    </div>
  );
};
