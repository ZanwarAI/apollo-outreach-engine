import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "@/lib/db/connection";
import { bumpVersion } from "@/lib/db/schema";
import { composeChatView, loadChatRow } from "@/server/chat-mutations";

export type ChatStatus = "open" | "archived";
export type ChatTurnRole = "user" | "assistant";

export interface LeadDomainRow {
  id: number;
  slug: string;
  label: string;
  parent_id: number | null;
  created_at: string;
}

export interface ChatRow {
  id: string;
  title: string | null;
  lead_domain_id: number;
  status: ChatStatus;
  sdk_session_id: string | null;
  created_at: string;
  updated_at: string;
  lead_domain_label?: string;
}

export interface ChatTurnRow {
  id: number;
  chat_id: string;
  role: ChatTurnRole;
  content: string;
  created_at: string;
}

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type AssistantEvent =
  | {
      kind: "tool_use";
      id: string;
      name: string;
      input: JsonValue;
      serverName?: string;
    }
  | {
      kind: "tool_result";
      id: string;
      content: JsonValue;
      isError?: boolean;
    };

export interface AssistantTurn {
  text: string;
  events: AssistantEvent[];
}

export interface ChatTurnView {
  id: number;
  role: ChatTurnRole;
  createdAt: string;
  userText?: string;
  assistant?: AssistantTurn;
}

export interface ChatView {
  chat: ChatRow;
  turns: ChatTurnView[];
}

const slugify = (raw: string): string =>
  raw
    .toLowerCase()
    .trim()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
    .slice(0, 60) || "domain";

export const listLeadDomains = createServerFn({ method: "GET" }).handler(
  (): LeadDomainRow[] =>
    getDb().prepare("SELECT * FROM lead_domain ORDER BY label ASC").all() as LeadDomainRow[],
);

const createDomainSchema = z.object({
  label: z.string().trim().min(1).max(80),
  parent_id: z.number().int().nullable().optional(),
});

export const createLeadDomain = createServerFn({ method: "POST" })
  .inputValidator(createDomainSchema)
  .handler(({ data }): LeadDomainRow => {
    const db = getDb();
    const slug = slugify(data.label);
    const existing = db.prepare("SELECT * FROM lead_domain WHERE slug = ?").get(slug) as
      | LeadDomainRow
      | undefined;
    if (existing) {
      return existing;
    }
    const info = db
      .prepare("INSERT INTO lead_domain (slug, label, parent_id) VALUES (?, ?, ?)")
      .run(slug, data.label, data.parent_id ?? null);
    bumpVersion(db);
    return db
      .prepare("SELECT * FROM lead_domain WHERE id = ?")
      .get(Number(info.lastInsertRowid)) as LeadDomainRow;
  });

const listChatsSchema = z
  .object({
    leadDomainId: z.number().int().optional(),
    status: z.enum(["open", "archived"]).optional(),
  })
  .optional();

export const listChats = createServerFn({ method: "GET" })
  .inputValidator(listChatsSchema)
  .handler(({ data }): ChatRow[] => {
    const db = getDb();
    const filters: string[] = [];
    const args: (string | number)[] = [];
    if (data?.leadDomainId !== undefined) {
      filters.push("c.lead_domain_id = ?");
      args.push(data.leadDomainId);
    }
    if (data?.status) {
      filters.push("c.status = ?");
      args.push(data.status);
    }
    const where = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
    return db
      .prepare(
        `SELECT c.*, ld.label AS lead_domain_label
         FROM chat c JOIN lead_domain ld ON c.lead_domain_id = ld.id
         ${where}
         ORDER BY c.updated_at DESC`,
      )
      .all(...args) as ChatRow[];
  });

const chatIdSchema = z.object({ chatId: z.string().min(1) });

export const getChat = createServerFn({ method: "GET" })
  .inputValidator(chatIdSchema)
  .handler(({ data }): ChatView => composeChatView(data.chatId));

export const abandonChat = createServerFn({ method: "POST" })
  .inputValidator(chatIdSchema)
  .handler(({ data }): ChatRow => {
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE chat SET status = 'archived', updated_at = ? WHERE id = ? AND status = 'open'",
    ).run(now, data.chatId);
    bumpVersion(db);
    return loadChatRow(data.chatId);
  });
