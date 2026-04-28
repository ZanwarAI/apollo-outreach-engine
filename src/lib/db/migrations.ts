import type { Database } from "bun:sqlite";

interface Migration {
  version: number;
  sql: string;
}

const MIGRATION_1_INITIAL = `
CREATE TABLE IF NOT EXISTS lists (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  key         TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  priority    INTEGER NOT NULL DEFAULT 99,
  group_name  TEXT NOT NULL,
  description TEXT,
  color       TEXT NOT NULL DEFAULT '#71717a'
);

CREATE TABLE IF NOT EXISTS companies (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT NOT NULL UNIQUE,
  apollo_org_id   TEXT,
  domain          TEXT,
  website         TEXT,
  hq_city         TEXT,
  employee_count  INTEGER,
  industry        TEXT,
  list_id         INTEGER REFERENCES lists(id),
  parent_vc_id    INTEGER REFERENCES companies(id),
  is_blocked      INTEGER NOT NULL DEFAULT 0,
  block_reason    TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sequences (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  apollo_sequence_id  TEXT,
  name                TEXT NOT NULL,
  key                 TEXT NOT NULL UNIQUE,
  status              TEXT NOT NULL DEFAULT 'draft',
  enrolled_count      INTEGER NOT NULL DEFAULT 0,
  priority            INTEGER NOT NULL DEFAULT 99
);

CREATE TABLE IF NOT EXISTS contacts (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  apollo_contact_id   TEXT UNIQUE,
  apollo_person_id    TEXT,
  first_name          TEXT NOT NULL,
  last_name           TEXT NOT NULL,
  email               TEXT,
  email_status        TEXT,
  title               TEXT,
  headline            TEXT,
  seniority           TEXT,
  linkedin_url        TEXT,
  city                TEXT,
  company_id          INTEGER REFERENCES companies(id),
  list_id             INTEGER REFERENCES lists(id),
  sequence_id         INTEGER REFERENCES sequences(id),
  is_yale_alumni      INTEGER NOT NULL DEFAULT 0,
  is_mib              INTEGER NOT NULL DEFAULT 0,
  is_cleveland        INTEGER NOT NULL DEFAULT 0,
  is_blocked          INTEGER NOT NULL DEFAULT 0,
  is_deny_list        INTEGER NOT NULL DEFAULT 0,
  enriched_at         TEXT,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS templates (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  sequence_id     INTEGER NOT NULL REFERENCES sequences(id),
  step_number     INTEGER NOT NULL,
  subject         TEXT NOT NULL DEFAULT '',
  body_markdown   TEXT NOT NULL DEFAULT '',
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(sequence_id, step_number)
);

CREATE TABLE IF NOT EXISTS email_bullets (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id    INTEGER NOT NULL UNIQUE REFERENCES contacts(id),
  bullet_1      TEXT,
  bullet_2      TEXT,
  bullet_3      TEXT,
  ask           TEXT,
  generated_at  TEXT
);

CREATE TABLE IF NOT EXISTS contact_labels (
  contact_id  INTEGER NOT NULL REFERENCES contacts(id),
  label       TEXT NOT NULL,
  PRIMARY KEY (contact_id, label)
);

CREATE TABLE IF NOT EXISTS sync_log (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  synced_at        TEXT NOT NULL DEFAULT (datetime('now')),
  source           TEXT NOT NULL,
  records_changed  INTEGER NOT NULL DEFAULT 0,
  details          TEXT
);

CREATE TABLE IF NOT EXISTS version_counter (
  id          INTEGER NOT NULL DEFAULT 1 CHECK (id = 1),
  version     INTEGER NOT NULL DEFAULT 0,
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO version_counter (id, version) VALUES (1, 0);

CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_contacts_list ON contacts(list_id);
CREATE INDEX IF NOT EXISTS idx_contacts_sequence ON contacts(sequence_id);
CREATE INDEX IF NOT EXISTS idx_contacts_email_status ON contacts(email_status);
CREATE INDEX IF NOT EXISTS idx_contacts_yale ON contacts(is_yale_alumni) WHERE is_yale_alumni = 1;
CREATE INDEX IF NOT EXISTS idx_contacts_blocked ON contacts(is_blocked) WHERE is_blocked = 1;
CREATE INDEX IF NOT EXISTS idx_companies_list ON companies(list_id);
CREATE INDEX IF NOT EXISTS idx_companies_parent ON companies(parent_vc_id);
CREATE INDEX IF NOT EXISTS idx_contact_labels_label ON contact_labels(label);
`;

const MIGRATION_2_WEBSETS = `
CREATE TABLE IF NOT EXISTS websets (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  exa_webset_id   TEXT NOT NULL UNIQUE,
  external_id     TEXT UNIQUE,
  title           TEXT,
  query           TEXT NOT NULL,
  entity_type     TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'running',
  item_count      INTEGER NOT NULL DEFAULT 0,
  dashboard_url   TEXT,
  parent_webset_id INTEGER REFERENCES websets(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS webset_criteria (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  webset_id    INTEGER NOT NULL REFERENCES websets(id),
  description  TEXT NOT NULL,
  success_rate INTEGER
);

CREATE TABLE IF NOT EXISTS webset_enrichments (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  webset_id         INTEGER NOT NULL REFERENCES websets(id),
  exa_enrichment_id TEXT NOT NULL UNIQUE,
  description       TEXT NOT NULL,
  format            TEXT NOT NULL,
  options_json      TEXT,
  status            TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS webset_items (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  webset_id        INTEGER NOT NULL REFERENCES websets(id),
  exa_item_id      TEXT NOT NULL UNIQUE,
  source           TEXT NOT NULL,
  source_id        TEXT NOT NULL,
  entity_type      TEXT NOT NULL,
  url              TEXT NOT NULL,
  description      TEXT,
  content          TEXT,
  entity_data      TEXT NOT NULL,
  enrichment_data  TEXT,
  evaluations_data TEXT,
  entity_name      TEXT GENERATED ALWAYS AS (
                     COALESCE(
                       entity_data ->> '$.company.name',
                       entity_data ->> '$.person.name',
                       entity_data ->> '$.article.title',
                       entity_data ->> '$.researchPaper.title',
                       entity_data ->> '$.custom.title'
                     )
                   ) STORED,
  list_id          INTEGER REFERENCES lists(id),
  company_id       INTEGER REFERENCES companies(id),
  contact_id       INTEGER REFERENCES contacts(id),
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS webset_monitors (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  webset_id      INTEGER NOT NULL REFERENCES websets(id),
  exa_monitor_id TEXT NOT NULL UNIQUE,
  cadence_cron   TEXT NOT NULL,
  cadence_tz     TEXT NOT NULL DEFAULT 'Etc/UTC',
  status         TEXT NOT NULL DEFAULT 'enabled',
  last_run_at    TEXT,
  next_run_at    TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_webset_items_webset ON webset_items(webset_id);
CREATE INDEX IF NOT EXISTS idx_webset_items_entity_name ON webset_items(entity_name);
CREATE INDEX IF NOT EXISTS idx_webset_items_company ON webset_items(company_id);
CREATE INDEX IF NOT EXISTS idx_webset_items_contact ON webset_items(contact_id);
CREATE INDEX IF NOT EXISTS idx_webset_criteria_webset ON webset_criteria(webset_id);
CREATE INDEX IF NOT EXISTS idx_webset_enrichments_webset ON webset_enrichments(webset_id);
CREATE INDEX IF NOT EXISTS idx_webset_monitors_webset ON webset_monitors(webset_id);
`;

const MIGRATION_3_APP_CREDENTIALS = `
CREATE TABLE IF NOT EXISTS app_credentials (
  key                TEXT PRIMARY KEY,
  value              TEXT NOT NULL,
  validation_status  TEXT NOT NULL DEFAULT 'unvalidated',
  last_validated_at  TEXT,
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at         TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

const MIGRATION_4_DROP_WEBSETS = `
DROP INDEX IF EXISTS idx_webset_items_webset;
DROP INDEX IF EXISTS idx_webset_items_entity_name;
DROP INDEX IF EXISTS idx_webset_items_company;
DROP INDEX IF EXISTS idx_webset_items_contact;
DROP INDEX IF EXISTS idx_webset_criteria_webset;
DROP INDEX IF EXISTS idx_webset_enrichments_webset;
DROP INDEX IF EXISTS idx_webset_monitors_webset;
DROP TABLE IF EXISTS webset_items;
DROP TABLE IF EXISTS webset_criteria;
DROP TABLE IF EXISTS webset_enrichments;
DROP TABLE IF EXISTS webset_monitors;
DROP TABLE IF EXISTS websets;
`;

const MIGRATION_5_APOLLO_NATIVE = `
CREATE TABLE IF NOT EXISTS lead_domain (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT NOT NULL UNIQUE,
  label       TEXT NOT NULL,
  parent_id   INTEGER REFERENCES lead_domain(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO lead_domain (slug, label) VALUES ('general', 'General');

CREATE TABLE IF NOT EXISTS chat (
  id               TEXT PRIMARY KEY,
  title            TEXT,
  lead_domain_id   INTEGER NOT NULL REFERENCES lead_domain(id),
  status           TEXT NOT NULL DEFAULT 'drafting',
  plan_json        TEXT,
  sdk_session_id   TEXT,
  last_run_id      TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chat_turn (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id     TEXT NOT NULL REFERENCES chat(id) ON DELETE CASCADE,
  role        TEXT NOT NULL,
  content     TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS company_lead (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  apollo_org_id          TEXT NOT NULL UNIQUE,
  name                   TEXT NOT NULL,
  primary_domain         TEXT,
  industry               TEXT,
  estimated_num_employees INTEGER,
  city                   TEXT,
  country                TEXT,
  raw_json               TEXT NOT NULL,
  first_seen_at          TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at           TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS person_lead (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  apollo_person_id    TEXT NOT NULL UNIQUE,
  apollo_contact_id   TEXT UNIQUE,
  first_name          TEXT,
  last_name           TEXT,
  title               TEXT,
  seniority           TEXT,
  email               TEXT,
  email_status        TEXT,
  linkedin_url        TEXT,
  city                TEXT,
  company_lead_id     INTEGER REFERENCES company_lead(id),
  raw_json            TEXT NOT NULL,
  enriched_at         TEXT,
  first_seen_at       TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS search_run (
  id               TEXT PRIMARY KEY,
  chat_id          TEXT NOT NULL REFERENCES chat(id) ON DELETE CASCADE,
  lead_domain_id   INTEGER NOT NULL REFERENCES lead_domain(id),
  plan_json        TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'queued',
  started_at       TEXT,
  finished_at      TEXT,
  error            TEXT,
  company_count    INTEGER NOT NULL DEFAULT 0,
  person_count     INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_chat_lead_domain ON chat(lead_domain_id);
CREATE INDEX IF NOT EXISTS idx_chat_status ON chat(status);
CREATE INDEX IF NOT EXISTS idx_chat_turn_chat ON chat_turn(chat_id);
CREATE INDEX IF NOT EXISTS idx_company_lead_domain ON company_lead(primary_domain);
CREATE INDEX IF NOT EXISTS idx_person_lead_company ON person_lead(company_lead_id);
CREATE INDEX IF NOT EXISTS idx_search_run_chat ON search_run(chat_id);
CREATE INDEX IF NOT EXISTS idx_search_run_status ON search_run(status);
`;

const MIGRATION_6_QUEUE_AUDIT = `
ALTER TABLE search_run DROP COLUMN company_count;
ALTER TABLE search_run DROP COLUMN person_count;
ALTER TABLE search_run ADD COLUMN params_json TEXT;
ALTER TABLE search_run ADD COLUMN returned_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE search_run ADD COLUMN new_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE search_run ADD COLUMN rate_headers TEXT;

ALTER TABLE company_lead ADD COLUMN first_seen_run TEXT REFERENCES search_run(id);
ALTER TABLE person_lead ADD COLUMN first_seen_run TEXT REFERENCES search_run(id);

CREATE INDEX IF NOT EXISTS idx_company_lead_first_run ON company_lead(first_seen_run);
CREATE INDEX IF NOT EXISTS idx_person_lead_first_run ON person_lead(first_seen_run);
`;

const MIGRATION_7_SEARCH_RUN_COMPANY = `
CREATE TABLE IF NOT EXISTS search_run_company (
  run_id          TEXT NOT NULL REFERENCES search_run(id) ON DELETE CASCADE,
  company_lead_id INTEGER NOT NULL REFERENCES company_lead(id) ON DELETE CASCADE,
  PRIMARY KEY (run_id, company_lead_id)
);

CREATE INDEX IF NOT EXISTS idx_search_run_company_run ON search_run_company(run_id);
CREATE INDEX IF NOT EXISTS idx_search_run_company_company ON search_run_company(company_lead_id);
`;

const MIGRATION_8_OAUTH_AND_QUEUE_DEMOLITION = `
DELETE FROM chat_turn;
DELETE FROM chat;
DELETE FROM person_lead;
DELETE FROM company_lead;

DROP INDEX IF EXISTS idx_company_lead_first_run;
DROP INDEX IF EXISTS idx_person_lead_first_run;
DROP INDEX IF EXISTS idx_search_run_chat;
DROP INDEX IF EXISTS idx_search_run_status;
DROP INDEX IF EXISTS idx_search_run_company_run;
DROP INDEX IF EXISTS idx_search_run_company_company;

DROP TABLE IF EXISTS search_run_company;
DROP TABLE IF EXISTS search_run;

ALTER TABLE company_lead DROP COLUMN first_seen_run;
ALTER TABLE person_lead  DROP COLUMN first_seen_run;
ALTER TABLE chat         DROP COLUMN plan_json;
ALTER TABLE chat         DROP COLUMN last_run_id;

CREATE TABLE apollo_oauth_client (
  id              TEXT PRIMARY KEY,
  client_secret   TEXT,
  redirect_uri    TEXT NOT NULL,
  metadata_json   TEXT,
  registered_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE apollo_oauth_token (
  user_id         TEXT PRIMARY KEY,
  access_token    TEXT NOT NULL,
  refresh_token   TEXT,
  expires_at      TEXT NOT NULL,
  scope           TEXT,
  token_type      TEXT NOT NULL DEFAULT 'Bearer',
  account_email   TEXT,
  account_name    TEXT,
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE apollo_oauth_pending (
  state           TEXT PRIMARY KEY,
  code_verifier   TEXT NOT NULL,
  redirect_uri    TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

const MIGRATION_9_WIPE_STALE_CHATS = `
DELETE FROM chat_turn;
DELETE FROM chat;
DELETE FROM person_lead;
DELETE FROM company_lead;
`;

const migrations: Migration[] = [
  { sql: MIGRATION_1_INITIAL, version: 1 },
  { sql: MIGRATION_2_WEBSETS, version: 2 },
  { sql: MIGRATION_3_APP_CREDENTIALS, version: 3 },
  { sql: MIGRATION_4_DROP_WEBSETS, version: 4 },
  { sql: MIGRATION_5_APOLLO_NATIVE, version: 5 },
  { sql: MIGRATION_6_QUEUE_AUDIT, version: 6 },
  { sql: MIGRATION_7_SEARCH_RUN_COMPANY, version: 7 },
  { sql: MIGRATION_8_OAUTH_AND_QUEUE_DEMOLITION, version: 8 },
  { sql: MIGRATION_9_WIPE_STALE_CHATS, version: 9 },
];

export const runMigrations = (db: Database): void => {
  const raw =
    (db.prepare("PRAGMA user_version").get() as { user_version: number } | undefined)
      ?.user_version ?? 0;

  // The pre-migration system stamped user_version = 2 after seed-lists, which
  // corresponds to migration 1's shape (pre-websets). Reconcile to 1 so
  // migration 2+ can apply to DBs created before this migration system existed.
  let current = raw;
  if (raw === 2) {
    const websetsTable = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='websets'")
      .get();
    if (!websetsTable) {
      current = 1;
    }
  }

  const pending = migrations
    .filter((m) => m.version > current)
    .toSorted((a, b) => a.version - b.version);

  const lastPending = pending.at(-1);
  if (!lastPending) {
    return;
  }

  db.run("BEGIN IMMEDIATE");
  try {
    for (const m of pending) {
      db.run(m.sql);
    }
    db.run(`PRAGMA user_version = ${lastPending.version}`);
    db.run("COMMIT");
  } catch (error) {
    db.run("ROLLBACK");
    throw error;
  }
};
