import { env } from "@/lib/env";

const APOLLO_BASE = "https://api.apollo.io/api/v1";

export interface ApolloWindow {
  limit: number;
  remaining: number;
  usage: number;
}

export interface ApolloRateSnapshot {
  minute: ApolloWindow;
  hourly: ApolloWindow;
  daily: ApolloWindow;
  at: number;
}

let lastApolloRate: ApolloRateSnapshot | null = null;

export const getLastApolloRate = (): ApolloRateSnapshot | null => lastApolloRate;

const readNum = (headers: Headers, name: string): number => {
  const raw = headers.get(name);
  if (raw === null) {
    return 0;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

const parseRate = (headers: Headers): ApolloRateSnapshot | null => {
  if (headers.get("x-rate-limit-minute") === null) {
    return null;
  }
  return {
    at: Date.now(),
    daily: {
      limit: readNum(headers, "x-rate-limit-24-hour"),
      remaining: readNum(headers, "x-24-hour-requests-left"),
      usage: readNum(headers, "x-24-hour-usage"),
    },
    hourly: {
      limit: readNum(headers, "x-rate-limit-hourly"),
      remaining: readNum(headers, "x-hourly-requests-left"),
      usage: readNum(headers, "x-hourly-usage"),
    },
    minute: {
      limit: readNum(headers, "x-rate-limit-minute"),
      remaining: readNum(headers, "x-minute-requests-left"),
      usage: readNum(headers, "x-minute-usage"),
    },
  };
};

export class ApolloDisabledError extends Error {
  constructor() {
    super("Apollo integration is disabled (APOLLO_DISABLED=true). Unset the env var to re-enable.");
    this.name = "ApolloDisabledError";
  }
}

const apolloFetch = async <T>(
  path: string,
  method: "GET" | "POST",
  body?: Record<string, unknown>,
): Promise<T> => {
  if (env.APOLLO_DISABLED) {
    throw new ApolloDisabledError();
  }
  const url = `${APOLLO_BASE}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Api-Key": env.APOLLO_API_KEY,
  };

  const options: RequestInit = {
    headers,
    method,
  };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);

  const snapshot = parseRate(res.headers);
  if (snapshot) {
    lastApolloRate = snapshot;
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apollo API error ${res.status}: ${text}`);
  }

  return res.json() as Promise<T>;
};

export interface ApolloEnrichedPerson {
  id: string;
  first_name: string;
  last_name: string;
  title: string | null;
  seniority: string | null;
  email: string | null;
  email_status: string | null;
  linkedin_url: string | null;
  city: string | null;
  organization?: {
    id: string;
    name: string;
    primary_domain: string | null;
  };
}

export interface ApolloEnrichResponse {
  person: ApolloEnrichedPerson | null;
  status: string;
}

export interface ApolloContact {
  id: string;
  person_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  email_status: string | null;
  title: string | null;
  headline: string | null;
  seniority: string | null;
  linkedin_url: string | null;
  city: string | null;
  organization_name: string | null;
  label_ids: string[];
  contact_stage_id: string | null;
}

export interface ApolloContactSearchResponse {
  contacts: ApolloContact[];
  pagination: {
    page: number;
    per_page: number;
    total_entries: number;
    total_pages: number;
  };
}

export const enrichPerson = async (params: {
  id?: string;
  first_name?: string;
  last_name?: string;
  organization_name?: string;
  domain?: string;
  linkedin_url?: string;
}): Promise<ApolloEnrichResponse> =>
  apolloFetch<ApolloEnrichResponse>("/people/match", "POST", params);

export const listContacts = async (params: {
  page?: number;
  per_page?: number;
  sort_by_field?: string;
  sort_ascending?: boolean;
  label_ids?: string[];
}): Promise<ApolloContactSearchResponse> =>
  apolloFetch<ApolloContactSearchResponse>("/contacts/search", "POST", params);
