import { getDb } from "@/lib/db/connection";
import { bumpVersion } from "@/lib/db/schema";
import type { AssistantTurn, ChatRow, ChatTurnRow, ChatTurnView, ChatView } from "@/server/chat";

const newChatId = (): string => {
  const rand = Math.random().toString(36).slice(2, 10);
  return `chat_${Date.now().toString(36)}_${rand}`;
};

const turnView = (row: ChatTurnRow): ChatTurnView => {
  if (row.role === "user") {
    return { createdAt: row.created_at, id: row.id, role: "user", userText: row.content };
  }
  const parsed = JSON.parse(row.content) as AssistantTurn;
  return { assistant: parsed, createdAt: row.created_at, id: row.id, role: "assistant" };
};

export const loadChatRow = (chatId: string): ChatRow => {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT c.*, ld.label AS lead_domain_label
       FROM chat c JOIN lead_domain ld ON c.lead_domain_id = ld.id
       WHERE c.id = ?`,
    )
    .get(chatId) as ChatRow | undefined;
  if (!row) {
    throw new Error(`Chat ${chatId} not found`);
  }
  return row;
};

const loadTurns = (chatId: string): ChatTurnRow[] =>
  getDb()
    .prepare("SELECT * FROM chat_turn WHERE chat_id = ? ORDER BY id ASC")
    .all(chatId) as ChatTurnRow[];

export const composeChatView = (chatId: string): ChatView => {
  const chat = loadChatRow(chatId);
  const turns = loadTurns(chatId);
  return { chat, turns: turns.map(turnView) };
};

export const createChatRow = (input: { leadDomainId: number; title: string }): ChatRow => {
  const db = getDb();
  const domain = db.prepare("SELECT id FROM lead_domain WHERE id = ?").get(input.leadDomainId);
  if (!domain) {
    throw new Error(`Lead domain ${input.leadDomainId} not found`);
  }
  const id = newChatId();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO chat (id, title, lead_domain_id, status, created_at, updated_at)
     VALUES (?, ?, ?, 'open', ?, ?)`,
  ).run(id, input.title, input.leadDomainId, now, now);
  bumpVersion(db);
  return loadChatRow(id);
};

export const appendUserTurn = (chatId: string, message: string): ChatTurnRow => {
  const db = getDb();
  const now = new Date().toISOString();
  const info = db
    .prepare("INSERT INTO chat_turn (chat_id, role, content, created_at) VALUES (?, 'user', ?, ?)")
    .run(chatId, message, now);
  db.prepare("UPDATE chat SET updated_at = ? WHERE id = ?").run(now, chatId);
  bumpVersion(db);
  return db
    .prepare("SELECT * FROM chat_turn WHERE id = ?")
    .get(Number(info.lastInsertRowid)) as ChatTurnRow;
};

export const appendAssistantTurn = (
  chatId: string,
  turn: AssistantTurn,
  sdkSessionId: string | null,
): ChatTurnRow => {
  const db = getDb();
  const now = new Date().toISOString();
  const info = db
    .prepare(
      "INSERT INTO chat_turn (chat_id, role, content, created_at) VALUES (?, 'assistant', ?, ?)",
    )
    .run(chatId, JSON.stringify(turn), now);
  db.prepare("UPDATE chat SET sdk_session_id = ?, updated_at = ? WHERE id = ?").run(
    sdkSessionId,
    now,
    chatId,
  );
  bumpVersion(db);
  return db
    .prepare("SELECT * FROM chat_turn WHERE id = ?")
    .get(Number(info.lastInsertRowid)) as ChatTurnRow;
};
