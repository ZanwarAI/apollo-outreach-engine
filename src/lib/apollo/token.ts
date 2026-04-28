import { getDb } from "@/lib/db/connection";
import { ApolloDisabledError } from "@/lib/apollo/client";
import { refreshAccessToken } from "@/lib/apollo/oauth";
import type { TokenResponse } from "@/lib/apollo/oauth";
import { env } from "@/lib/env";

const DEFAULT_USER_ID = "default";
const REFRESH_BUFFER_SECONDS = 60;

export class ApolloTokenMissingError extends Error {
  constructor() {
    super("Apollo is not connected. Open Settings → Apollo and click Connect Apollo.");
    this.name = "ApolloTokenMissingError";
  }
}

export interface ApolloTokenRow {
  user_id: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: string;
  scope: string | null;
  token_type: string;
  account_email: string | null;
  account_name: string | null;
  updated_at: string;
}

export interface ApolloConnectionStatus {
  connected: boolean;
  accountEmail: string | null;
  accountName: string | null;
  expiresAt: string | null;
  scope: string | null;
}

const readRow = (userId: string): ApolloTokenRow | null =>
  (getDb().prepare("SELECT * FROM apollo_oauth_token WHERE user_id = ?").get(userId) as
    | ApolloTokenRow
    | undefined) ?? null;

export const saveToken = (opts: {
  userId?: string;
  token: TokenResponse;
  accountEmail?: string | null;
  accountName?: string | null;
}): void => {
  const userId = opts.userId ?? DEFAULT_USER_ID;
  const expiresAt = new Date(Date.now() + opts.token.expires_in * 1000).toISOString();
  getDb()
    .prepare(
      `INSERT INTO apollo_oauth_token
         (user_id, access_token, refresh_token, expires_at, scope, token_type, account_email, account_name, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET
         access_token  = excluded.access_token,
         refresh_token = COALESCE(excluded.refresh_token, apollo_oauth_token.refresh_token),
         expires_at    = excluded.expires_at,
         scope         = excluded.scope,
         token_type    = excluded.token_type,
         account_email = COALESCE(excluded.account_email, apollo_oauth_token.account_email),
         account_name  = COALESCE(excluded.account_name,  apollo_oauth_token.account_name),
         updated_at    = datetime('now')`,
    )
    .run(
      userId,
      opts.token.access_token,
      opts.token.refresh_token ?? null,
      expiresAt,
      opts.token.scope ?? null,
      opts.token.token_type ?? "Bearer",
      opts.accountEmail ?? null,
      opts.accountName ?? null,
    );
};

const isExpiringSoon = (row: ApolloTokenRow): boolean => {
  const expiry = Date.parse(row.expires_at);
  if (!Number.isFinite(expiry)) {
    return true;
  }
  return expiry - Date.now() < REFRESH_BUFFER_SECONDS * 1000;
};

export const getAccessToken = async (userId: string = DEFAULT_USER_ID): Promise<string> => {
  if (env.APOLLO_DISABLED) {
    throw new ApolloDisabledError();
  }
  const row = readRow(userId);
  if (!row) {
    throw new ApolloTokenMissingError();
  }
  if (!isExpiringSoon(row)) {
    return row.access_token;
  }
  if (!row.refresh_token) {
    throw new Error(
      "Apollo access token expired and no refresh token is available. Reconnect Apollo.",
    );
  }
  const refreshed = await refreshAccessToken(row.refresh_token);
  saveToken({
    accountEmail: row.account_email,
    accountName: row.account_name,
    token: refreshed,
    userId,
  });
  return refreshed.access_token;
};

export const getConnectionStatus = (userId: string = DEFAULT_USER_ID): ApolloConnectionStatus => {
  const row = readRow(userId);
  if (!row) {
    return {
      accountEmail: null,
      accountName: null,
      connected: false,
      expiresAt: null,
      scope: null,
    };
  }
  return {
    accountEmail: row.account_email,
    accountName: row.account_name,
    connected: true,
    expiresAt: row.expires_at,
    scope: row.scope,
  };
};

export const deleteToken = (userId: string = DEFAULT_USER_ID): void => {
  getDb().prepare("DELETE FROM apollo_oauth_token WHERE user_id = ?").run(userId);
};

export const probeApolloIdentity = async (
  accessToken: string,
): Promise<{ email: string | null; name: string | null }> => {
  try {
    const res = await fetch("https://api.apollo.io/api/v1/auth/health", {
      body: JSON.stringify({}),
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });
    if (!res.ok) {
      return { email: null, name: null };
    }
    const json = (await res.json()) as {
      user?: { email?: string; name?: string; first_name?: string; last_name?: string };
    };
    const { user } = json;
    if (!user) {
      return { email: null, name: null };
    }
    const name = user.name ?? [user.first_name, user.last_name].filter(Boolean).join(" ") ?? null;
    return { email: user.email ?? null, name: name || null };
  } catch {
    return { email: null, name: null };
  }
};
