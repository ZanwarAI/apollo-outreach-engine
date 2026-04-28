import { getDb } from "@/lib/db/connection";

export const CLAUDE_KEY = "claude_oauth_token";

export interface ClaudeCredential {
  last_validated_at: string | null;
  updated_at: string;
  validation_status: "valid" | "invalid" | "unvalidated";
  value: string;
}

export class NoClaudeCredentialError extends Error {
  constructor() {
    super(
      "No Claude OAuth token configured. Run `bun run setup:auth` and paste the token at /settings.",
    );
    this.name = "NoClaudeCredentialError";
  }
}

export const getClaudeCredential = (): ClaudeCredential | null => {
  const row = getDb()
    .prepare(
      "SELECT value, validation_status, last_validated_at, updated_at FROM app_credentials WHERE key = ?",
    )
    .get(CLAUDE_KEY) as ClaudeCredential | undefined;
  return row ?? null;
};

export const setClaudeCredential = (token: string): void => {
  getDb()
    .prepare(
      `
      INSERT INTO app_credentials (key, value, validation_status, updated_at)
      VALUES (?, ?, 'unvalidated', datetime('now'))
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        validation_status = 'unvalidated',
        updated_at = datetime('now')
      `,
    )
    .run(CLAUDE_KEY, token);
};

export const markValidationResult = (isValid: boolean): void => {
  getDb()
    .prepare(
      `
      UPDATE app_credentials
      SET validation_status = ?, last_validated_at = datetime('now'), updated_at = datetime('now')
      WHERE key = ?
      `,
    )
    .run(isValid ? "valid" : "invalid", CLAUDE_KEY);
};

export const deleteClaudeCredential = (): void => {
  getDb().prepare("DELETE FROM app_credentials WHERE key = ?").run(CLAUDE_KEY);
};

export const maskToken = (token: string): string => {
  if (token.length <= 20) {
    return "••••";
  }
  return `${token.slice(0, 16)}••••••••${token.slice(-4)}`;
};
