import { createFileRoute } from "@tanstack/react-router";
import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { runAgent } from "@/lib/llm/client";
import {
  appendAssistantTurn,
  appendUserTurn,
  createChatRow,
  loadChatRow,
} from "@/server/chat-mutations";
import type { AssistantEvent, AssistantTurn, ChatRow, JsonValue } from "@/server/chat";

const bodySchema = z.object({
  chatId: z.string().min(1).optional(),
  leadDomainId: z.number().int().optional(),
  message: z.string().trim().min(1).max(8000),
});

interface MaybeBlock {
  type?: string;
  text?: string;
  id?: string;
  name?: string;
  input?: JsonValue;
  tool_use_id?: string;
  content?: JsonValue;
  is_error?: boolean;
  server_name?: string;
}

type SendFn = (payload: unknown) => void;

interface AssistantAccumulator {
  text: string;
  events: AssistantEvent[];
  sessionId: string | null;
}

const extractServerName = (toolName: string, fromBlock?: string): string | undefined => {
  if (fromBlock) {
    return fromBlock;
  }
  const m = /^mcp__([^_]+)__/.exec(toolName);
  return m?.[1];
};

const processAssistantMessage = (
  msg: Extract<SDKMessage, { type: "assistant" }>,
  send: SendFn,
  acc: AssistantAccumulator,
): void => {
  if (msg.session_id) {
    acc.sessionId = msg.session_id;
  }
  const blocks = (msg.message?.content ?? []) as MaybeBlock[];
  for (const block of blocks) {
    if (block.type === "text" && typeof block.text === "string") {
      acc.text += block.text;
      send({ text: block.text, type: "text" });
      continue;
    }
    if (
      (block.type === "tool_use" || block.type === "mcp_tool_use") &&
      typeof block.id === "string" &&
      typeof block.name === "string"
    ) {
      const evt: AssistantEvent = {
        id: block.id,
        input: block.input ?? null,
        kind: "tool_use",
        name: block.name,
        serverName: extractServerName(block.name, block.server_name),
      };
      acc.events.push(evt);
      send({ ...evt, type: "tool_use" });
    }
  }
  if (msg.error) {
    send({ message: `assistant error: ${msg.error}`, type: "error" });
  }
};

const processUserMessage = (
  msg: Extract<SDKMessage, { type: "user" }>,
  send: SendFn,
  acc: AssistantAccumulator,
): void => {
  if (msg.session_id) {
    acc.sessionId = msg.session_id;
  }
  const content = msg.message?.content;
  if (!Array.isArray(content)) {
    return;
  }
  for (const block of content as MaybeBlock[]) {
    if (
      (block.type === "tool_result" || block.type === "mcp_tool_result") &&
      typeof block.tool_use_id === "string"
    ) {
      const evt: AssistantEvent = {
        content: block.content ?? null,
        id: block.tool_use_id,
        isError: block.is_error,
        kind: "tool_result",
      };
      acc.events.push(evt);
      send({ ...evt, type: "tool_result" });
    }
  }
};

const runAgentStream = async (
  message: string,
  resumeSessionId: string | undefined,
  send: SendFn,
  acc: AssistantAccumulator,
): Promise<void> => {
  for await (const msg of runAgent({ message, resumeSessionId })) {
    if (msg.type === "system" && msg.subtype === "init") {
      acc.sessionId = msg.session_id ?? acc.sessionId;
      send({ sessionId: msg.session_id, type: "session" });
      continue;
    }
    if (msg.type === "assistant") {
      processAssistantMessage(msg, send, acc);
      continue;
    }
    if (msg.type === "user") {
      processUserMessage(msg, send, acc);
      continue;
    }
    if (msg.type === "result") {
      if (msg.session_id) {
        acc.sessionId = msg.session_id;
      }
      if (msg.subtype !== "success") {
        send({ message: `agent result error: ${msg.subtype}`, type: "error" });
      }
      return;
    }
  }
};

const resolveChat = async (
  parsed: z.infer<typeof bodySchema>,
): Promise<{ chat: ChatRow; isNewChat: boolean } | Response> => {
  const { chatId: existingChatId, leadDomainId, message } = parsed;
  if (!existingChatId && leadDomainId === undefined) {
    return Response.json({ error: "Either chatId or leadDomainId is required" }, { status: 400 });
  }
  if (existingChatId) {
    try {
      const chat = loadChatRow(existingChatId);
      if (chat.status !== "open") {
        return Response.json(
          { error: `Chat is ${chat.status} — start a new chat to continue.` },
          { status: 409 },
        );
      }
      return { chat, isNewChat: false };
    } catch {
      return Response.json({ error: `Chat ${existingChatId} not found` }, { status: 404 });
    }
  }
  const chat = createChatRow({
    leadDomainId: leadDomainId as number,
    title: message.slice(0, 80),
  });
  return { chat, isNewChat: true };
};

const parseBody = async (
  request: Request,
): Promise<{ data: z.infer<typeof bodySchema> } | Response> => {
  try {
    const raw = (await request.json()) as unknown;
    return { data: bodySchema.parse(raw) };
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Bad request" },
      { status: 400 },
    );
  }
};

export const Route = createFileRoute("/api/chat/turn")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const parsedOrResp = await parseBody(request);
        if (parsedOrResp instanceof Response) {
          return parsedOrResp;
        }
        const parsed = parsedOrResp.data;

        const resolved = await resolveChat(parsed);
        if (resolved instanceof Response) {
          return resolved;
        }
        const { chat: chatRow, isNewChat } = resolved;

        const userTurn = appendUserTurn(chatRow.id, parsed.message);
        const resumeSessionId = chatRow.sdk_session_id ?? undefined;

        const stream = new ReadableStream({
          async start(controller) {
            const encoder = new TextEncoder();
            const send: SendFn = (payload) => {
              try {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
              } catch {
                // controller already closed
              }
            };

            if (isNewChat) {
              send({
                chatId: chatRow.id,
                leadDomainId: chatRow.lead_domain_id,
                title: chatRow.title,
                type: "chat_created",
              });
            }
            send({ createdAt: userTurn.created_at, id: userTurn.id, type: "user_turn" });

            const acc: AssistantAccumulator = { events: [], sessionId: null, text: "" };
            try {
              await runAgentStream(parsed.message, resumeSessionId, send, acc);
            } catch (error) {
              const msg = error instanceof Error ? error.message : String(error);
              console.error("[chat.turn] runAgent threw:", msg);
              send({ message: msg, type: "error" });
            }

            const assistantTurn: AssistantTurn = { events: acc.events, text: acc.text };
            try {
              const persisted = appendAssistantTurn(chatRow.id, assistantTurn, acc.sessionId);
              send({
                createdAt: persisted.created_at,
                id: persisted.id,
                sessionId: acc.sessionId,
                turn: assistantTurn,
                type: "done",
              });
            } catch (error) {
              const msg = error instanceof Error ? error.message : String(error);
              console.error("[chat.turn] persist failed:", msg);
              send({ message: `persist failed: ${msg}`, type: "error" });
            }

            try {
              controller.close();
            } catch {
              // already closed
            }
          },
        });

        return new Response(stream, {
          headers: {
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "Content-Type": "text/event-stream",
            "X-Accel-Buffering": "no",
          },
        });
      },
    },
  },
});
