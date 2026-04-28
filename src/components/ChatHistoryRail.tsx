import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, MessagesSquare, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { chatsQueryOptions } from "@/lib/query-options";
import type { ChatRow } from "@/server/chat";

interface ChatHistoryRailProps {
  activeChatId: string | null;
  onSelectChat: (chatId: string | null) => void;
}

const STORAGE_KEY = "chat-rail-collapsed";

const formatRelative = (iso: string): string => {
  const then = new Date(iso).getTime();
  const diffMs = Date.now() - then;
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) {
    return "just now";
  }
  if (min < 60) {
    return `${min}m ago`;
  }
  const hr = Math.floor(min / 60);
  if (hr < 24) {
    return `${hr}h ago`;
  }
  const day = Math.floor(hr / 24);
  if (day < 7) {
    return `${day}d ago`;
  }
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const titleFor = (chat: ChatRow): string =>
  chat.title?.trim() || chat.lead_domain_label || "Untitled chat";

export const ChatHistoryRail = ({ activeChatId, onSelectChat }: ChatHistoryRailProps) => {
  const { data: chats = [] } = useQuery(chatsQueryOptions);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "1") {
      setCollapsed(true);
    }
  }, []);

  const toggle = () => {
    setCollapsed((v) => {
      const next = !v;
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      return next;
    });
  };

  if (collapsed) {
    return (
      <div
        className="flex shrink-0 flex-col items-center border-r py-3"
        style={{
          background: "var(--bg-primary)",
          borderColor: "var(--border-subtle)",
          width: 40,
        }}
      >
        <button
          aria-label="Expand chats"
          className="mb-2 flex h-8 w-8 items-center justify-center rounded-md"
          onClick={toggle}
          style={{ color: "var(--text-muted)" }}
          type="button"
        >
          <MessagesSquare size={16} strokeWidth={1.7} />
        </button>
        <button
          aria-label="New chat"
          className="flex h-8 w-8 items-center justify-center rounded-md"
          onClick={() => onSelectChat(null)}
          style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          type="button"
        >
          <Plus size={14} strokeWidth={2.4} />
        </button>
        <div className="mt-3 font-mono text-[10px]" style={{ color: "var(--text-dim)" }}>
          {chats.length}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex shrink-0 flex-col border-r"
      style={{
        background: "var(--bg-primary)",
        borderColor: "var(--border-subtle)",
        width: 260,
      }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <span
          className="font-mono text-[10px] uppercase tracking-wider"
          style={{ color: "var(--text-dim)" }}
        >
          Chats
        </span>
        <div className="flex items-center gap-1">
          <button
            aria-label="New chat"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-xs transition-colors"
            onClick={() => onSelectChat(null)}
            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            type="button"
          >
            <Plus size={12} strokeWidth={2.4} />
            New
          </button>
          <button
            aria-label="Collapse chats"
            className="flex h-6 w-6 items-center justify-center rounded-md transition-colors"
            onClick={toggle}
            style={{ color: "var(--text-dim)" }}
            type="button"
          >
            <ChevronLeft size={14} strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {chats.length === 0 ? (
          <div className="px-4 py-6 text-xs" style={{ color: "var(--text-dim)" }}>
            No chats yet.
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5 p-2">
            {chats.map((chat) => {
              const active = chat.id === activeChatId;
              const archived = chat.status === "archived";
              return (
                <li key={chat.id}>
                  <button
                    className="w-full rounded-md px-3 py-2 text-left transition-colors"
                    onClick={() => onSelectChat(chat.id)}
                    style={{
                      background: active ? "var(--accent-soft)" : "transparent",
                      borderLeft: active ? "2px solid var(--accent)" : "2px solid transparent",
                      paddingLeft: active ? 10 : 12,
                    }}
                    type="button"
                  >
                    <div
                      className="truncate font-medium text-sm"
                      style={{
                        color: active ? "var(--accent)" : "var(--text-primary)",
                        opacity: archived ? 0.6 : 1,
                      }}
                    >
                      {titleFor(chat)}
                    </div>
                    <div
                      className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider"
                      style={{ color: "var(--text-dim)" }}
                    >
                      <span>{formatRelative(chat.updated_at)}</span>
                      {archived ? (
                        <>
                          <span>·</span>
                          <span>archived</span>
                        </>
                      ) : null}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
