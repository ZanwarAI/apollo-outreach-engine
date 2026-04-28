import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowUp, Check, ChevronDown, Loader2, Plus, Sparkles, Square } from "lucide-react";
import { AgentTranscript } from "@/components/AgentTranscript";
import { ApolloUsagePanel } from "@/components/ApolloUsagePanel";
import { ChatGateBanners, useChatGateState } from "@/components/ChatGateBanners";
import { useChatTurnStream } from "@/lib/hooks/use-chat-turn-stream";
import { chatQueryOptions, leadDomainsQueryOptions } from "@/lib/query-options";
import type { AssistantEvent, ChatView, LeadDomainRow } from "@/server/chat";
import { createLeadDomain } from "@/server/chat";
import type { LiveTurn } from "@/components/AgentTranscript";

interface ChatShellProps {
  activeChatId: string | null;
  onChatCreated: (chatId: string) => void;
}

const PIPELINE_STAGES = ["Brief", "Search", "Enrich", "Review", "Act"] as const;

const isSearchTool = (name: string): boolean =>
  name === "WebSearch" ||
  name === "WebFetch" ||
  /^mcp__apollo__apollo_.*_search$/.test(name) ||
  name.startsWith("mcp__apollo__apollo_mixed_");

const isEnrichTool = (name: string): boolean =>
  /enrich|match/i.test(name) && name.startsWith("mcp__apollo__");

const deriveStage = (events: AssistantEvent[], streaming: boolean): number => {
  let max = 0;
  for (const ev of events) {
    if (ev.kind !== "tool_use") {
      continue;
    }
    if (isEnrichTool(ev.name)) {
      max = Math.max(max, 2);
    } else if (isSearchTool(ev.name)) {
      max = Math.max(max, 1);
    }
  }
  if (!streaming && max >= 1) {
    return Math.max(max, 3);
  }
  return max;
};

const DomainSelect = ({
  domains,
  value,
  onChange,
  compact,
}: {
  domains: LeadDomainRow[];
  value: number | null;
  onChange: (id: number) => void;
  compact?: boolean;
}) => {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [newLabel, setNewLabel] = useState("");

  const createMut = useMutation({
    mutationFn: (label: string) => createLeadDomain({ data: { label } }),
    onSuccess: (row) => {
      queryClient.invalidateQueries({ queryKey: ["leadDomains"] });
      onChange(row.id);
      setCreating(false);
      setNewLabel("");
    },
  });

  if (creating) {
    return (
      <div className="flex items-center gap-2">
        <input
          autoFocus
          className="rounded-md border px-3 py-1.5 text-sm"
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && newLabel.trim()) {
              createMut.mutate(newLabel.trim());
            }
            if (e.key === "Escape") {
              setCreating(false);
            }
          }}
          placeholder="Healthcare VC, Seed AI, …"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
          value={newLabel}
        />
        <button
          className="rounded-md px-3 py-1.5 text-xs font-medium"
          disabled={!newLabel.trim() || createMut.isPending}
          onClick={() => newLabel.trim() && createMut.mutate(newLabel.trim())}
          style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          type="button"
        >
          Create
        </button>
      </div>
    );
  }

  const size = compact ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm";

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <select
          className={`appearance-none rounded-md border pr-7 ${size}`}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
            paddingLeft: compact ? 10 : 12,
          }}
          value={value ?? ""}
        >
          <option value="">Pick a lead domain…</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"
          size={12}
          strokeWidth={2}
          style={{ color: "var(--text-dim)" }}
        />
      </div>
      <button
        aria-label="Create lead domain"
        className="flex h-7 w-7 items-center justify-center rounded-md"
        onClick={() => setCreating(true)}
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          color: "var(--text-dim)",
        }}
        type="button"
      >
        <Plus size={12} strokeWidth={2.4} />
      </button>
    </div>
  );
};

const MIN_INPUT_HEIGHT = 72;
const MAX_INPUT_HEIGHT = 220;

const PillInput = ({
  disabled,
  streaming,
  placeholder,
  onSubmit,
  onStop,
}: {
  disabled: boolean;
  streaming: boolean;
  placeholder: string;
  onSubmit: (text: string) => void;
  onStop?: () => void;
}) => {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) {
      return;
    }
    el.style.height = "auto";
    const next = Math.min(Math.max(el.scrollHeight, MIN_INPUT_HEIGHT), MAX_INPUT_HEIGHT);
    el.style.height = `${next}px`;
  }, [text]);

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled || streaming) {
      return;
    }
    onSubmit(trimmed);
    setText("");
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter") {
      return;
    }
    if (e.nativeEvent.isComposing) {
      return;
    }
    if (e.shiftKey) {
      return;
    }
    e.preventDefault();
    submit();
  };

  const canSend = Boolean(text.trim()) && !disabled;

  return (
    <div
      className="flex items-end gap-2 rounded-lg border px-3 py-2.5"
      style={{
        background: "var(--bg-card)",
        borderColor: "var(--border)",
      }}
    >
      <textarea
        className="flex-1 resize-none bg-transparent text-sm leading-relaxed outline-none placeholder:opacity-60"
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        ref={textareaRef}
        rows={3}
        style={{
          color: "var(--text-primary)",
          maxHeight: MAX_INPUT_HEIGHT,
          minHeight: MIN_INPUT_HEIGHT,
        }}
        value={text}
      />
      {streaming && onStop ? (
        <button
          aria-label="Stop"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
          onClick={onStop}
          style={{
            background: "var(--danger-soft)",
            color: "var(--danger)",
          }}
          type="button"
        >
          <Square size={12} strokeWidth={2.2} />
        </button>
      ) : (
        <button
          aria-label="Send"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
          disabled={!canSend}
          onClick={submit}
          style={{
            background: canSend ? "var(--accent)" : "var(--bg-elevated)",
            color: canSend ? "#09090b" : "var(--text-dim)",
          }}
          type="button"
        >
          <ArrowUp size={14} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
};

const Stepper = ({ current }: { current: number }) => (
  <div
    className="flex items-center justify-center gap-0 border-t py-3"
    style={{ borderColor: "var(--border-subtle)" }}
  >
    {PIPELINE_STAGES.map((stage, i) => (
      <div className="flex items-center" key={stage}>
        <div className="flex flex-col items-center gap-1">
          <div
            className="flex items-center justify-center rounded-full transition-all"
            style={{
              background: i <= current ? "var(--accent)" : "transparent",
              border: i <= current ? "2px solid var(--accent)" : "2px solid var(--border)",
              height: i === current ? 10 : 8,
              width: i === current ? 10 : 8,
            }}
          >
            {i < current ? <Check size={6} color="#09090b" strokeWidth={3} /> : null}
          </div>
          <span
            className="text-[10px]"
            style={{
              color: i <= current ? "var(--text-secondary)" : "var(--text-dim)",
              fontWeight: i === current ? 600 : 400,
            }}
          >
            {stage}
          </span>
        </div>
        {i < PIPELINE_STAGES.length - 1 ? (
          <div
            className="mx-1"
            style={{
              background: i < current ? "var(--accent)" : "var(--border)",
              height: 1,
              marginBottom: 18,
              width: 32,
            }}
          />
        ) : null}
      </div>
    ))}
  </div>
);

const resolvePlaceholder = (claudeMissing: boolean, hasDomain: boolean): string => {
  if (claudeMissing) {
    return "Connect Claude in Settings to start chatting.";
  }
  if (!hasDomain) {
    return "Pick a lead domain above first.";
  }
  return 'e.g. "find Yale alumni founders at seed-stage healthcare AI startups"';
};

const NewChatView = ({
  domains,
  selectedDomainId,
  claudeMissing,
  onSelectedDomainChange,
  onStart,
}: {
  domains: LeadDomainRow[];
  selectedDomainId: number | null;
  claudeMissing: boolean;
  onSelectedDomainChange: (id: number) => void;
  onStart: (message: string, leadDomainId: number) => void;
}) => {
  const placeholder = resolvePlaceholder(claudeMissing, Boolean(selectedDomainId));

  return (
    <div className="flex h-full flex-col">
      <ChatGateBanners />
      <div className="flex flex-1 items-center justify-center px-10">
        <div className="w-full max-w-xl">
          <div className="mb-8 text-center">
            <Sparkles
              className="mx-auto mb-3"
              size={22}
              strokeWidth={1.8}
              style={{ color: "var(--accent)" }}
            />
            <h1 className="mb-1.5 font-semibold text-xl" style={{ color: "var(--text-primary)" }}>
              What would you like to find?
            </h1>
            <p className="text-sm" style={{ color: "var(--text-dim)" }}>
              Claude uses Apollo MCP and web search to find and verify leads.
            </p>
          </div>
          <PillInput
            disabled={!selectedDomainId || claudeMissing}
            onSubmit={(text) => selectedDomainId && onStart(text, selectedDomainId)}
            placeholder={placeholder}
            streaming={false}
          />
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-2" style={{ color: "var(--text-dim)" }}>
              <span className="font-mono text-[10px] uppercase tracking-wider">Lead domain</span>
              <DomainSelect
                compact
                domains={domains}
                onChange={onSelectedDomainChange}
                value={selectedDomainId}
              />
            </span>
            <span style={{ color: "var(--text-dim)" }}>
              <kbd
                className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
              >
                Enter
              </kbd>{" "}
              to send ·{" "}
              <kbd
                className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
              >
                Shift+Enter
              </kbd>{" "}
              for newline
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const ActiveChatView = ({
  chatView,
  live,
  claudeMissing,
  onSend,
  onStop,
}: {
  chatView: ChatView | null;
  live: LiveTurn | null;
  claudeMissing: boolean;
  onSend: (message: string) => void;
  onStop: () => void;
}) => {
  const isArchived = chatView?.chat.status === "archived";

  const stageEvents = useMemo<AssistantEvent[]>(() => {
    const events: AssistantEvent[] = [];
    if (chatView) {
      for (const turn of chatView.turns) {
        if (turn.assistant) {
          events.push(...turn.assistant.events);
        }
      }
    }
    if (live) {
      events.push(...live.events);
    }
    return events;
  }, [chatView, live]);

  const stage = deriveStage(stageEvents, live?.streaming ?? false);

  let pillPlaceholder = "Refine your search…";
  if (isArchived) {
    pillPlaceholder = "This chat is archived — start a new chat to keep going.";
  } else if (claudeMissing) {
    pillPlaceholder = "Connect Claude in Settings to continue.";
  }

  return (
    <div className="flex h-full flex-col">
      <ChatGateBanners />
      <div className="flex min-h-0 flex-1">
        <div
          className="flex flex-col border-r"
          style={{ borderColor: "var(--border-subtle)", width: "40%" }}
        >
          <AgentTranscript live={live} turns={chatView?.turns ?? []} />
          <div className="border-t px-4 py-3" style={{ borderColor: "var(--border-subtle)" }}>
            <PillInput
              disabled={isArchived || claudeMissing}
              onStop={onStop}
              onSubmit={onSend}
              placeholder={pillPlaceholder}
              streaming={live?.streaming ?? false}
            />
          </div>
          <Stepper current={stage} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <ApolloUsagePanel chatView={chatView} live={live} />
        </div>
      </div>
    </div>
  );
};

const LoadingPanel = () => (
  <div className="flex h-full items-center justify-center">
    <Loader2
      className="animate-spin"
      size={20}
      strokeWidth={2.2}
      style={{ color: "var(--text-dim)" }}
    />
  </div>
);

export const ChatShell = ({ activeChatId, onChatCreated }: ChatShellProps) => {
  const { data: domains = [] } = useQuery(leadDomainsQueryOptions);
  const { data: chatView } = useQuery({
    ...chatQueryOptions(activeChatId ?? ""),
    enabled: Boolean(activeChatId),
  });
  const { live, clearLive, startStream, stopStream, streamChatId } = useChatTurnStream({
    onChatCreated,
  });
  const { claudeMissing } = useChatGateState();

  const [selectedDomainId, setSelectedDomainId] = useState<number | null>(domains[0]?.id ?? null);

  useEffect(() => {
    if (selectedDomainId === null && domains.length > 0) {
      setSelectedDomainId(domains[0].id);
    }
  }, [domains, selectedDomainId]);

  useEffect(() => {
    if (live?.assistantTurnId && chatView?.turns.some((t) => t.id === live.assistantTurnId)) {
      clearLive();
    }
  }, [live?.assistantTurnId, chatView, clearLive]);

  const effectiveChatId = activeChatId ?? streamChatId;

  if (!activeChatId && !live) {
    return (
      <NewChatView
        claudeMissing={claudeMissing}
        domains={domains}
        onSelectedDomainChange={setSelectedDomainId}
        onStart={(message, leadDomainId) => {
          void startStream({ leadDomainId, message });
        }}
        selectedDomainId={selectedDomainId}
      />
    );
  }

  if (!effectiveChatId) {
    return <LoadingPanel />;
  }

  return (
    <ActiveChatView
      chatView={chatView ?? null}
      claudeMissing={claudeMissing}
      live={live}
      onSend={(message) => {
        void startStream({ chatId: effectiveChatId, message });
      }}
      onStop={stopStream}
    />
  );
};
