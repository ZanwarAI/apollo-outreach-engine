import { createHash, randomBytes } from "node:crypto";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db/connection";

export const APOLLO_AUTHORIZATION_ENDPOINT =
  "https://mcp.apollo.io/mcp/oauth_metadata/redirect_to_authorize";
export const APOLLO_TOKEN_ENDPOINT = "https://mcp.apollo.io/api/v1/oauth/token";
export const APOLLO_REGISTRATION_ENDPOINT =
  "https://mcp.apollo.io/api/v1/oauth/applications/register_oauth_client";

export const APOLLO_ALL_SCOPES = [
  "read_user_profile",
  "email_accounts_list",
  "report_sync",
  "contact_read",
  "contact_write",
  "contact_update",
  "contacts_search",
  "account_write",
  "account_update",
  "emailer_campaigns_search",
  "emailer_campaigns_add_contact_ids",
  "emailer_campaigns_remove_or_stop_contact_ids",
  "mixed_companies_search",
  "mixed_people_search",
  "mixed_people_api_search",
  "organizations_enrich",
  "organizations_bulk_enrich",
  "organizations_job_posting",
  "people_match",
  "people_bulk_match",
] as const;

const CLIENT_SINGLETON_ID = "singleton";

const base64Url = (buf: Buffer): string => buf.toString("base64url");

export interface PkcePair {
  codeVerifier: string;
  codeChallenge: string;
}

export const generatePkce = (): PkcePair => {
  const codeVerifier = base64Url(randomBytes(32));
  const codeChallenge = base64Url(createHash("sha256").update(codeVerifier).digest());
  return { codeChallenge, codeVerifier };
};

export const generateState = (): string => base64Url(randomBytes(24));

export interface ApolloOAuthClient {
  clientId: string;
  clientSecret: string | null;
  redirectUri: string;
}

interface ApolloOAuthClientRow {
  id: string;
  client_secret: string | null;
  redirect_uri: string;
  metadata_json: string | null;
  registered_at: string;
}

const readClientRow = (): ApolloOAuthClientRow | null =>
  (getDb().prepare("SELECT * FROM apollo_oauth_client WHERE id = ?").get(CLIENT_SINGLETON_ID) as
    | ApolloOAuthClientRow
    | undefined) ?? null;

interface DcrResponse {
  client_id: string;
  client_secret?: string | null;
  redirect_uris?: string[];
  [key: string]: unknown;
}

const registerOAuthClient = async (redirectUri: string): Promise<ApolloOAuthClient> => {
  const body = {
    client_name: "Apollo Outreach (local dev)",
    grant_types: ["authorization_code", "refresh_token"],
    redirect_uris: [redirectUri],
    response_types: ["code"],
    scope: APOLLO_ALL_SCOPES.join(" "),
    token_endpoint_auth_method: "none",
  };
  const res = await fetch(APOLLO_REGISTRATION_ENDPOINT, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DCR failed ${res.status}: ${text}`);
  }
  const json = (await res.json()) as DcrResponse;
  if (!json.client_id) {
    throw new Error(`DCR response missing client_id: ${JSON.stringify(json)}`);
  }
  getDb()
    .prepare(
      `INSERT OR REPLACE INTO apollo_oauth_client
       (id, client_secret, redirect_uri, metadata_json, registered_at)
       VALUES (?, ?, ?, ?, datetime('now'))`,
    )
    .run(CLIENT_SINGLETON_ID, json.client_secret ?? null, redirectUri, JSON.stringify(json));
  return { clientId: json.client_id, clientSecret: json.client_secret ?? null, redirectUri };
};

export const ensureOAuthClient = async (): Promise<ApolloOAuthClient> => {
  const redirectUri = env.APOLLO_OAUTH_REDIRECT_URI;
  const row = readClientRow();
  if (row && row.redirect_uri === redirectUri) {
    const metadata = row.metadata_json ? (JSON.parse(row.metadata_json) as DcrResponse) : null;
    const clientId = metadata?.client_id ?? null;
    if (clientId) {
      return { clientId, clientSecret: row.client_secret, redirectUri: row.redirect_uri };
    }
  }
  return registerOAuthClient(redirectUri);
};

export const savePending = (state: string, codeVerifier: string, redirectUri: string): void => {
  const db = getDb();
  db.prepare(
    "DELETE FROM apollo_oauth_pending WHERE created_at < datetime('now', '-1 hour')",
  ).run();
  db.prepare(
    `INSERT INTO apollo_oauth_pending (state, code_verifier, redirect_uri)
     VALUES (?, ?, ?)`,
  ).run(state, codeVerifier, redirectUri);
};

export interface PendingAuth {
  codeVerifier: string;
  redirectUri: string;
}

export const popPending = (state: string): PendingAuth | null => {
  const db = getDb();
  const row = db
    .prepare("SELECT code_verifier, redirect_uri FROM apollo_oauth_pending WHERE state = ?")
    .get(state) as { code_verifier: string; redirect_uri: string } | undefined;
  if (!row) {
    return null;
  }
  db.prepare("DELETE FROM apollo_oauth_pending WHERE state = ?").run(state);
  return { codeVerifier: row.code_verifier, redirectUri: row.redirect_uri };
};

export const buildAuthorizeUrl = async (opts: {
  state: string;
  codeChallenge: string;
}): Promise<string> => {
  const client = await ensureOAuthClient();
  const url = new URL(APOLLO_AUTHORIZATION_ENDPOINT);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", client.clientId);
  url.searchParams.set("redirect_uri", client.redirectUri);
  url.searchParams.set("state", opts.state);
  url.searchParams.set("code_challenge", opts.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("scope", APOLLO_ALL_SCOPES.join(" "));
  return url.toString();
};

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
  token_type?: string;
}

const tokenFetch = async (form: URLSearchParams): Promise<TokenResponse> => {
  const res = await fetch(APOLLO_TOKEN_ENDPOINT, {
    body: form.toString(),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    method: "POST",
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Apollo token endpoint ${res.status}: ${text}`);
  }
  return JSON.parse(text) as TokenResponse;
};

export const exchangeCode = async (opts: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<TokenResponse> => {
  const client = await ensureOAuthClient();
  const form = new URLSearchParams({
    client_id: client.clientId,
    code: opts.code,
    code_verifier: opts.codeVerifier,
    grant_type: "authorization_code",
    redirect_uri: opts.redirectUri,
  });
  return tokenFetch(form);
};

export const refreshAccessToken = async (refreshToken: string): Promise<TokenResponse> => {
  const client = await ensureOAuthClient();
  const form = new URLSearchParams({
    client_id: client.clientId,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  return tokenFetch(form);
};
