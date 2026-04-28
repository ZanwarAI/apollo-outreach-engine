import type { Database } from "bun:sqlite";
import { listContacts } from "./client";
import type { ApolloContact } from "./client";
import { getDb } from "@/lib/db/connection";
import { bumpVersion } from "@/lib/db/schema";
import { logSync } from "@/lib/db/queries";

const DELAY_MS = 500;
const MAX_PAGES = 20;
const PER_PAGE = 100;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const upsertContact = (db: Database, c: ApolloContact): boolean => {
  const result = db
    .prepare(
      `INSERT INTO contacts (
        apollo_contact_id, apollo_person_id, first_name, last_name,
        email, email_status, title, headline, seniority, linkedin_url, city,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(apollo_contact_id) DO UPDATE SET
        apollo_person_id = excluded.apollo_person_id,
        first_name       = excluded.first_name,
        last_name        = excluded.last_name,
        email            = COALESCE(excluded.email, contacts.email),
        email_status     = COALESCE(excluded.email_status, contacts.email_status),
        title            = COALESCE(excluded.title, contacts.title),
        headline         = COALESCE(excluded.headline, contacts.headline),
        seniority        = COALESCE(excluded.seniority, contacts.seniority),
        linkedin_url     = COALESCE(excluded.linkedin_url, contacts.linkedin_url),
        city             = COALESCE(excluded.city, contacts.city),
        updated_at       = datetime('now')`,
    )
    .run(
      c.id,
      c.person_id,
      c.first_name,
      c.last_name,
      c.email,
      c.email_status,
      c.title,
      c.headline,
      c.seniority,
      c.linkedin_url,
      c.city,
    );

  return result.changes > 0;
};

export const syncFromApollo = async (): Promise<{
  totalFetched: number;
  recordsChanged: number;
}> => {
  const db = getDb();
  let totalFetched = 0;
  let recordsChanged = 0;

  const upsertMany = db.transaction((batch: ApolloContact[]) => {
    for (const c of batch) {
      if (upsertContact(db, c)) {
        recordsChanged++;
      }
    }
  });

  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await listContacts({ page, per_page: PER_PAGE });
    const { contacts } = response;

    if (!contacts || contacts.length === 0) {
      break;
    }

    totalFetched += contacts.length;

    upsertMany(contacts);

    if (page >= response.pagination.total_pages) {
      break;
    }

    await sleep(DELAY_MS);
  }

  if (recordsChanged > 0) {
    bumpVersion(db);
  }

  logSync(
    "apollo_manual",
    recordsChanged,
    `Fetched ${totalFetched} contacts from Apollo, ${recordsChanged} changed`,
  );

  return { recordsChanged, totalFetched };
};
