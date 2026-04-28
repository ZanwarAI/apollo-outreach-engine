import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { LiveTurn } from "@/components/AgentTranscript";
import type { AssistantEvent, JsonValue } from "@/server/chat";

export type StreamEvent =
  | { type: "chat_created"; chatId: string; leadDomainId: number; title: string | null }
  | { type: "user_turn"; id: number; createdAt: string }
  | { type: "session"; sessionId: string | null }
  | { type: "text"; text: string }
  | {
      type: "tool_use";
      kind: "tool_use";
      id: string;
      name: string;
      input: JsonValue;
      serverName?: string;
    }
  | {
      type: "tool_result";
      kind: "tool_result";
      id: string;
      content: JsonValue;
      isError?: boolean;
    }
  | { type: "error"; message: string }
  | {
      type: "done";
      id: number;
      createdAt: string;
      sessionId: string | null;
      turn: { text: string; events: AssistantEvent[] };
    };

interface StartPayload {
  chatId?: string;
  leadDomainId?: number;
  message: string;
}

interface UseChatTurnStreamOptions {
  onChatCreated: (chatId: string) => void;
}

interface UseChatTurnStreamReturn {
  live: LiveTurn | null;
  clearLive: () => void;
  startStream: (payload: StartPayload) => Promise<void>;
  stopStream: () => void;
  streamChatId: string | null;
}

const applyToolUse = (
  prev: LiveTurn,
  evt: Extract<StreamEvent, { type: "tool_use" }>,
): LiveTurn => ({
  ...prev,
  events: [
    ...prev.events,
    {
      id: evt.id,
      input: evt.input,
      kind: "tool_use",
      name: evt.name,
      serverName: evt.serverName,
    },
  ],
});

const applyToolResult = (
  prev: LiveTurn,
  evt: Extract<StreamEvent, { type: "tool_result" }>,
): LiveTurn => ({
  ...prev,
  events: [
    ...prev.events,
    {
      content: evt.content,
      id: evt.id,
      isError: evt.isError,
      kind: "tool_result",
    },
  ],
});

const parseSseChunk = (buffer: string): { events: StreamEvent[]; rest: string } => {
  const parts = buffer.split("\n\n");
  const rest = parts.pop() ?? "";
  const events: StreamEvent[] = [];
  for (const part of parts) {
    const line = part.trim();
    if (!line.startsWith("data:")) {
      continue;
    }
    const json = line.slice(5).trim();
    if (!json) {
      continue;
    }
    try {
      events.push(JSON.parse(json) as StreamEvent);
    } catch (error) {
      console.error("[useChatTurnStream] parse error", error, json);
    }
  }
  return { events, rest };
};

export const useChatTurnStream = ({
  onChatCreated,
}: UseChatTurnStreamOptions): UseChatTurnStreamReturn => {
  const queryClient = useQueryClient();
  const [live, setLive] = useState<LiveTurn | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const streamChatIdRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const handleEvent = useCallback(
    (evt: StreamEvent) => {
      switch (evt.type) {
        case "chat_created": {
          streamChatIdRef.current = evt.chatId;
          onChatCreated(evt.chatId);
          queryClient.invalidateQueries({ queryKey: ["chats"] });
          return;
        }
        case "user_turn": {
          setLive((prev) => (prev ? { ...prev, userTurnId: evt.id } : prev));
          return;
        }
        case "session": {
          setLive((prev) => (prev ? { ...prev, sessionId: evt.sessionId } : prev));
          return;
        }
        case "text": {
          setLive((prev) => (prev ? { ...prev, text: prev.text + evt.text } : prev));
          return;
        }
        case "tool_use": {
          setLive((prev) => (prev ? applyToolUse(prev, evt) : prev));
          return;
        }
        case "tool_result": {
          setLive((prev) => (prev ? applyToolResult(prev, evt) : prev));
          return;
        }
        case "error": {
          setLive((prev) => (prev ? { ...prev, error: evt.message, streaming: false } : prev));
          return;
        }
        case "done": {
          setLive((prev) => (prev ? { ...prev, assistantTurnId: evt.id, streaming: false } : prev));
          const chatId = streamChatIdRef.current;
          if (chatId) {
            queryClient.invalidateQueries({ queryKey: ["chat", chatId] });
          }
          queryClient.invalidateQueries({ queryKey: ["chats"] });
          queryClient.invalidateQueries({ queryKey: ["apolloRate"] });
          return;
        }
        default: {
          break;
        }
      }
    },
    [onChatCreated, queryClient],
  );

  const startStream = useCallback(
    async (payload: StartPayload) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      streamChatIdRef.current = payload.chatId ?? null;

      setLive({
        assistantTurnId: null,
        error: null,
        events: [],
        sessionId: null,
        streaming: true,
        text: "",
        userText: payload.message,
        userTurnId: null,
      });

      try {
        const res = await fetch("/api/chat/turn", {
          body: JSON.stringify(payload),
          headers: { "Content-Type": "application/json" },
          method: "POST",
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const errText = await res.text().catch(() => "");
          throw new Error(errText || `HTTP ${res.status}`);
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const { events, rest } = parseSseChunk(buffer);
          buffer = rest;
          for (const evt of events) {
            handleEvent(evt);
          }
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          setLive((prev) => (prev ? { ...prev, streaming: false } : prev));
          return;
        }
        const msg = error instanceof Error ? error.message : String(error);
        setLive((prev) => (prev ? { ...prev, error: msg, streaming: false } : prev));
      }
    },
    [handleEvent],
  );

  const stopStream = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearLive = useCallback(() => {
    setLive(null);
  }, []);

  return {
    clearLive,
    live,
    startStream,
    stopStream,
    streamChatId: streamChatIdRef.current,
  };
};
