import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Globe,
  Loader2,
  Wrench,
} from "lucide-react";
import type { AssistantEvent, AssistantTurn, ChatTurnView, JsonValue } from "@/server/chat";

export interface LiveTurn {
  userText: string;
  userTurnId: number | null;
  assistantTurnId: number | null;
  text: string;
  events: AssistantEvent[];
  sessionId: string | null;
  streaming: boolean;
  error: string | null;
}

interface AgentTranscriptProps {
  turns: ChatTurnView[];
  live: LiveTurn | null;
}

const toolLabel = (name: string): { short: string; server?: string } => {
  const mcp = /^mcp__([^_]+)__(.+)$/.exec(name);
  if (mcp) {
    return { server: mcp[1], short: mcp[2] };
  }
  return { short: name };
};

const accentColor = (isApollo: boolean, isWeb: boolean): string => {
  if (isApollo) {
    return "var(--apollo)";
  }
  if (isWeb) {
    return "var(--info)";
  }
  return "var(--text-secondary)";
};

const formatJson = (value: JsonValue): string => {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

const ToolLine = ({
  event,
  result,
}: {
  event: Extract<AssistantEvent, { kind: "tool_use" }>;
  result: Extract<AssistantEvent, { kind: "tool_result" }> | undefined;
}) => {
  const [open, setOpen] = useState(false);
  const { short, server } = toolLabel(event.name);
  const isApollo = (event.serverName ?? server) === "apollo";
  const isWeb = event.name === "WebFetch" || event.name === "WebSearch";
  const accent = accentColor(isApollo, isWeb);
  const pending = !result;
  const errored = result?.isError === true;

  let statusIcon = <Circle size={12} style={{ color: "var(--text-dim)" }} />;
  if (pending) {
    statusIcon = <Loader2 className="animate-spin" size={12} style={{ color: "var(--accent)" }} />;
  } else if (errored) {
    statusIcon = <AlertCircle size={12} style={{ color: "var(--danger)" }} />;
  } else {
    statusIcon = <Check size={12} strokeWidth={2.4} style={{ color: "var(--accent)" }} />;
  }

  return (
    <div>
      <button
        className="flex w-full items-center gap-2 text-left"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        {statusIcon}
        {isWeb ? (
          <Globe size={11} strokeWidth={2} style={{ color: accent }} />
        ) : (
          <Wrench size={11} strokeWidth={2} style={{ color: accent }} />
        )}
        <span className="font-mono text-[12px]" style={{ color: "var(--text-secondary)" }}>
          {server ? `${server}.${short}` : short}
        </span>
        {open ? (
          <ChevronDown
            className="ml-auto"
            size={11}
            strokeWidth={2}
            style={{ color: "var(--text-dim)" }}
          />
        ) : (
          <ChevronRight
            className="ml-auto"
            size={11}
            strokeWidth={2}
            style={{ color: "var(--text-dim)" }}
          />
        )}
      </button>
      {open ? (
        <div
          className="mt-1.5 ml-5 space-y-1.5 rounded-md px-2.5 py-2 font-mono text-[10px]"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          <div>
            <div
              className="mb-0.5 text-[9px] uppercase tracking-wider"
              style={{ color: "var(--text-dim)" }}
            >
              input
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap break-all">
              {formatJson(event.input)}
            </pre>
          </div>
          {result ? (
            <div>
              <div
                className="mb-0.5 text-[9px] uppercase tracking-wider"
                style={{ color: errored ? "var(--danger)" : "var(--text-dim)" }}
              >
                result{errored ? " (error)" : ""}
              </div>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all">
                {formatJson(result.content)}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

const UserMessage = ({ text }: { text: string }) => (
  <div className="mb-5">
    <div className="mb-1 font-medium text-[11px]" style={{ color: "var(--text-dim)" }}>
      You
    </div>
    <div
      className="whitespace-pre-wrap text-sm leading-relaxed"
      style={{ color: "var(--text-primary)" }}
    >
      {text}
    </div>
  </div>
);

const AssistantBlock = ({
  turn,
  pending,
  error,
}: {
  turn: AssistantTurn;
  pending: boolean;
  error: string | null;
}) => {
  const toolUses = turn.events.filter(
    (e): e is Extract<AssistantEvent, { kind: "tool_use" }> => e.kind === "tool_use",
  );
  const resultsById = new Map(
    turn.events
      .filter(
        (e): e is Extract<AssistantEvent, { kind: "tool_result" }> => e.kind === "tool_result",
      )
      .map((e) => [e.id, e]),
  );

  return (
    <div className="mb-5">
      <div className="mb-1.5 font-medium text-[11px]" style={{ color: "var(--text-dim)" }}>
        Agent
      </div>
      {toolUses.length > 0 ? (
        <div className="mb-2 flex flex-col gap-1.5">
          {toolUses.map((t) => (
            <ToolLine event={t} key={t.id} result={resultsById.get(t.id)} />
          ))}
        </div>
      ) : null}
      {turn.text ? (
        <div
          className="whitespace-pre-wrap text-sm leading-relaxed"
          style={{ color: "var(--text-primary)" }}
        >
          {turn.text}
        </div>
      ) : null}
      {pending && !turn.text && toolUses.length === 0 ? (
        <div className="flex items-center gap-2" style={{ color: "var(--text-dim)" }}>
          <Loader2 className="animate-spin" size={12} strokeWidth={2.2} />
          <span className="text-xs">thinking…</span>
        </div>
      ) : null}
      {pending && (turn.text || toolUses.length > 0) ? (
        <div
          className="mt-2 flex items-center gap-1.5 text-[10px]"
          style={{ color: "var(--text-dim)" }}
        >
          <Loader2 className="animate-spin" size={10} strokeWidth={2.2} />
          <span>streaming…</span>
        </div>
      ) : null}
      {error ? (
        <div
          className="mt-2 flex items-center gap-2 rounded-md px-2 py-1 text-xs"
          style={{
            background: "var(--danger-soft)",
            color: "var(--danger)",
          }}
        >
          <AlertCircle size={12} strokeWidth={2.2} />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
};

export const AgentTranscript = ({ turns, live }: AgentTranscriptProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    el.scrollTo({ behavior: "smooth", top: el.scrollHeight });
  }, [turns.length, live?.text, live?.events.length, live?.streaming]);

  const persistedUserTurnIds = new Set(turns.filter((t) => t.role === "user").map((t) => t.id));
  const persistedAssistantTurnIds = new Set(
    turns.filter((t) => t.role === "assistant").map((t) => t.id),
  );

  const showPendingUser =
    live !== null && (live.userTurnId === null || !persistedUserTurnIds.has(live.userTurnId));
  const showPendingAssistant =
    live !== null &&
    (live.assistantTurnId === null || !persistedAssistantTurnIds.has(live.assistantTurnId));

  return (
    <div className="flex-1 overflow-y-auto px-5 py-6" ref={scrollRef}>
      {turns.map((t) => {
        if (t.role === "user") {
          return <UserMessage key={t.id} text={t.userText ?? ""} />;
        }
        if (!t.assistant) {
          return null;
        }
        return <AssistantBlock error={null} key={t.id} pending={false} turn={t.assistant} />;
      })}
      {showPendingUser ? <UserMessage text={live.userText} /> : null}
      {showPendingAssistant ? (
        <AssistantBlock
          error={live.error}
          pending={live.streaming}
          turn={{ events: live.events, text: live.text }}
        />
      ) : null}
    </div>
  );
};
