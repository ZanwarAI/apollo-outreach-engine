import type {
  Contact,
  Company,
  List,
  ListProgress,
  Sequence,
  Template,
  EmailBullet,
  SyncLogEntry,
  KpiData,
} from "../types";
import { getDb } from "./connection";
import { bumpVersion } from "./schema";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** SQLite stores booleans as 0/1 — cast to JS booleans. */
const boolRow = <T extends object>(row: T): T => {
  const boolKeys = [
    "is_yale_alumni",
    "is_mib",
    "is_cleveland",
    "is_blocked",
    "is_deny_list",
  ] as const;
  const out = { ...row } as Record<string, unknown>;
  for (const k of boolKeys) {
    if (k in out) {
      out[k] = !!out[k];
    }
  }
  return out as T;
};

const boolRows = <T extends object>(rows: T[]): T[] => rows.map(boolRow);

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export const getAllContacts = (): Contact[] => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*,
              co.name  AS company_name,
              l.key    AS list_key,
              l.name   AS list_name,
              s.key    AS sequence_key
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       LEFT JOIN lists     l  ON c.list_id    = l.id
       LEFT JOIN sequences s  ON c.sequence_id = s.id
       ORDER BY c.id`,
    )
    .all() as Contact[];
  return boolRows(rows);
};

export const getContactById = (id: number): Contact | undefined => {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT c.*,
              co.name  AS company_name,
              l.key    AS list_key,
              l.name   AS list_name,
              s.key    AS sequence_key
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       LEFT JOIN lists     l  ON c.list_id    = l.id
       LEFT JOIN sequences s  ON c.sequence_id = s.id
       WHERE c.id = ?`,
    )
    .get(id) as Contact | undefined;
  return row ? boolRow(row) : undefined;
};

export const getContactLabels = (contactId: number): string[] => {
  const db = getDb();
  const rows = db
    .prepare("SELECT label FROM contact_labels WHERE contact_id = ? ORDER BY label")
    .all(contactId) as { label: string }[];
  return rows.map((r) => r.label);
};

export const getContactsNeedingEnrichment = (): number => {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM contacts WHERE email IS NULL AND is_blocked = 0 AND is_deny_list = 0",
    )
    .get() as { cnt: number };
  return row.cnt;
};

// ---------------------------------------------------------------------------
// Companies
// ---------------------------------------------------------------------------

export const getAllCompanies = (): Company[] => {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM companies ORDER BY name").all() as Company[];
  return boolRows(rows);
};

export const getCompaniesForList = (listId: number): Company[] => {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM companies WHERE list_id = ? ORDER BY name")
    .all(listId) as Company[];
  return boolRows(rows);
};

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

export const getAllLists = (): List[] => {
  const db = getDb();
  return db
    .prepare(
      "SELECT id, key, name, priority, group_name AS 'group', description, color FROM lists ORDER BY priority",
    )
    .all() as List[];
};

export const getListProgress = (): ListProgress[] => {
  const db = getDb();
  const lists = getAllLists();

  const stmt = db.prepare(`
    SELECT
      COUNT(DISTINCT co.id)                                     AS firm_count,
      COUNT(DISTINCT ct.id)                                     AS contact_count,
      COUNT(DISTINCT CASE WHEN ct.enriched_at IS NOT NULL THEN ct.id END) AS enriched_count
    FROM companies co
    LEFT JOIN contacts ct ON ct.company_id = co.id
    WHERE co.list_id = ?
  `);

  return lists.map((list) => {
    const row = stmt.get(list.id) as {
      firm_count: number;
      contact_count: number;
      enriched_count: number;
    };
    const completion_pct =
      row.contact_count > 0 ? Math.round((row.enriched_count / row.contact_count) * 100) : 0;
    return { list, ...row, completion_pct };
  });
};

// ---------------------------------------------------------------------------
// Sequences
// ---------------------------------------------------------------------------

export const getAllSequences = (): Sequence[] => {
  const db = getDb();
  return db.prepare("SELECT * FROM sequences ORDER BY priority").all() as Sequence[];
};

export const getContactsForSequence = (sequenceId: number): Contact[] => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*,
              co.name  AS company_name,
              l.key    AS list_key,
              l.name   AS list_name,
              s.key    AS sequence_key
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       LEFT JOIN lists     l  ON c.list_id    = l.id
       LEFT JOIN sequences s  ON c.sequence_id = s.id
       WHERE c.sequence_id = ?
       ORDER BY c.last_name, c.first_name`,
    )
    .all(sequenceId) as Contact[];
  return boolRows(rows);
};

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export const getTemplatesForSequence = (sequenceId: number): Template[] => {
  const db = getDb();
  return db
    .prepare("SELECT * FROM templates WHERE sequence_id = ? ORDER BY step_number")
    .all(sequenceId) as Template[];
};

export const updateTemplate = (id: number, subject: string, body: string): void => {
  const db = getDb();
  db.prepare(
    "UPDATE templates SET subject = ?, body_markdown = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(subject, body, id);
  bumpVersion(db);
};

// ---------------------------------------------------------------------------
// Email Bullets
// ---------------------------------------------------------------------------

export const getBulletsForContact = (contactId: number): EmailBullet | undefined => {
  const db = getDb();
  return db.prepare("SELECT * FROM email_bullets WHERE contact_id = ?").get(contactId) as
    | EmailBullet
    | undefined;
};

// ---------------------------------------------------------------------------
// Sync Log
// ---------------------------------------------------------------------------

export const getRecentSyncs = (limit = 10): SyncLogEntry[] => {
  const db = getDb();
  return db
    .prepare("SELECT * FROM sync_log ORDER BY synced_at DESC LIMIT ?")
    .all(limit) as SyncLogEntry[];
};

export const logSync = (source: string, recordsChanged: number, details?: string): void => {
  const db = getDb();
  db.prepare("INSERT INTO sync_log (source, records_changed, details) VALUES (?, ?, ?)").run(
    source,
    recordsChanged,
    details ?? null,
  );
  bumpVersion(db);
};

// ---------------------------------------------------------------------------
// Version Counter
// ---------------------------------------------------------------------------

export const getVersion = (): number => {
  const db = getDb();
  const row = db.prepare("SELECT version FROM version_counter WHERE id = 1").get() as {
    version: number;
  };
  return row.version;
};

// ---------------------------------------------------------------------------
// Dashboard KPIs
// ---------------------------------------------------------------------------

export const getKpis = (): KpiData => {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
         COUNT(*)                                             AS total_contacts,
         COUNT(CASE WHEN enriched_at IS NOT NULL THEN 1 END) AS enriched,
         COUNT(CASE WHEN sequence_id IS NOT NULL THEN 1 END) AS in_sequences,
         COUNT(CASE WHEN is_yale_alumni = 1    THEN 1 END)   AS yale_alumni
       FROM contacts`,
    )
    .get() as {
    total_contacts: number;
    enriched: number;
    in_sequences: number;
    yale_alumni: number;
  };

  const compRow = db.prepare("SELECT COUNT(*) AS cnt FROM companies").get() as { cnt: number };

  return {
    ...row,
    credits_remaining: 1986,
    total_companies: compRow.cnt,
  };
};

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const getBlockedCompanies = (): { name: string }[] => {
  const db = getDb();
  return db.prepare("SELECT name FROM companies WHERE is_blocked = 1 ORDER BY name").all() as {
    name: string;
  }[];
};

export const getDenyListContacts = (): { first_name: string; last_name: string }[] => {
  const db = getDb();
  return db
    .prepare(
      "SELECT first_name, last_name FROM contacts WHERE is_deny_list = 1 ORDER BY last_name, first_name",
    )
    .all() as { first_name: string; last_name: string }[];
};

// ---------------------------------------------------------------------------
// Audit Violations
// ---------------------------------------------------------------------------

interface AuditViolationRow {
  id: number;
  first_name: string;
  last_name: string;
  email?: string;
  company_name?: string;
  sequence_name?: string;
}

export const getAuditViolations = () => {
  const db = getDb();

  const blocked_in_sequences = db
    .prepare(
      `SELECT c.id, c.first_name, c.last_name, c.email, co.name AS company_name, s.name AS sequence_name
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       LEFT JOIN sequences s  ON c.sequence_id = s.id
       WHERE c.is_blocked = 1 AND c.sequence_id IS NOT NULL`,
    )
    .all() as AuditViolationRow[];

  const deny_list_in_sequences = db
    .prepare(
      `SELECT c.id, c.first_name, c.last_name, c.email, co.name AS company_name, s.name AS sequence_name
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       LEFT JOIN sequences s  ON c.sequence_id = s.id
       WHERE c.is_deny_list = 1 AND c.sequence_id IS NOT NULL`,
    )
    .all() as AuditViolationRow[];

  const null_emails = db
    .prepare(
      `SELECT c.id, c.first_name, c.last_name, co.name AS company_name
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       WHERE c.email IS NULL AND c.is_blocked = 0 AND c.is_deny_list = 0`,
    )
    .all() as AuditViolationRow[];

  const missing_apollo_ids = db
    .prepare(
      `SELECT c.id, c.first_name, c.last_name, co.name AS company_name
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       WHERE c.apollo_contact_id IS NULL AND c.is_blocked = 0`,
    )
    .all() as AuditViolationRow[];

  return {
    blocked_in_sequences,
    deny_list_in_sequences,
    missing_apollo_ids,
    null_emails,
  };
};
