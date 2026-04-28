import type { Database } from "bun:sqlite";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "../lib/db/connection";
import { bumpVersion } from "../lib/db/schema";

// ── paths ──────────────────────────────────────────────────────────────
const SEED = path.resolve(process.cwd(), "data", "seed");
const TEMPLATES = path.resolve(process.cwd(), "data", "seed", "templates");

const args = process.argv.slice(2);
const force = args.includes("--force");

const readJSON = <T>(file: string): T =>
  JSON.parse(fs.readFileSync(path.join(SEED, file), "utf-8")) as T;

// ── types ──────────────────────────────────────────────────────────────

type TargetCompanies = Record<string, unknown>;

interface WarmContacts {
  deny_list: { name: string; company: string; [k: string]: unknown }[];
  blocked_companies: string[];
  blocked_companies_rationale: Record<string, string>;
}

/** Union of 3 contact schemas in v6_enriched_contacts.json:
 *  Full Apollo (198): apollo_contact_id, first/last name, labels, etc.
 *  Queue (34): apollo_id, name (full), org, enrolled_sequence
 *  Skeleton (15): first/last name, company, batch, blocked/deny_listed
 */
interface EnrichedContactRaw {
  apollo_contact_id?: string;
  person_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string | null;
  email_status?: string | null;
  title?: string;
  company?: string;
  tier?: string;
  v6_phase?: string;
  headline?: string;
  seniority?: string;
  linkedin_url?: string;
  city?: string;
  labels?: string[] | string;
  apollo_id?: string;
  name?: string;
  org?: string;
  organization_name?: string;
  enrolled_sequence?: string;
  enrollment_status?: string;
  queue_index?: number;
  yale_alumni?: boolean | string;
  blocked?: string;
  deny_listed?: string;
  sequence_status?: string;
  notes?: string;
  batch?: number;
}

interface EnrichedFile {
  _meta?: Record<string, unknown>;
  enriched_contacts: EnrichedContactRaw[];
}

interface BulletEntry {
  bullets?: string[];
  tier_used?: string;
  ask?: string;
  contact_name: string;
  company?: string;
  generated_at?: string;
}

/** email_bullets.json has TWO shapes we must union:
 *  1. New: top-level `bullets: { contact_key: BulletEntry }` (15 entries)
 *  2. Legacy: ~138 top-level keys like `"Arjee_Restar_Yale University"` each mapping to a BulletEntry
 */
type BulletsFile = {
  _meta?: Record<string, unknown>;
  bullets?: Record<string, BulletEntry>;
} & Record<string, BulletEntry | Record<string, unknown> | undefined>;

interface YaleAlumniFile {
  yale_currently_employed?: { apollo_contact_id?: string; [k: string]: unknown }[];
  yale_in_employment_history?: { apollo_contact_id?: string; [k: string]: unknown }[];
}

interface VCFirm {
  name?: string;
  domain?: string;
  portfolio_url?: string;
  rank?: string;
}

type MajorVCFile = Record<string, VCFirm[] | Record<string, unknown>>;

// ── list-key normalization (v6 tier strings → v7 list keys) ────────────

const LIST_ALIASES: Record<string, string> = {
  ai_computational_labs: "computational_labs",
  ai_health_labs: "industry_labs",
  cleveland_corporate: "cleveland_corporate_vc",
  conference_healthtech: "conference_leads",
  healthtech_early: "early_stage",
  healthtech_growth: "growth_stage",
  perplexity_ai_companies: "ai_startups",
  perplexity_labs: "research_labs",
  perplexity_new_vc: "emerging_vc",
  policy: "think_tanks",
  policy_congressional: "congressional",
  policy_funders: "policy_funders",
  policy_government: "government",
  policy_health: "health_policy",
  policy_think_tanks: "think_tanks",
  sovereign_wealth_gulf: "gulf_sovereign_funds",
  swf: "gulf_sovereign_funds",
  vc_portfolio_ai: "portfolio_ai",
  vc_portfolio_biotech: "portfolio_biotech",
  vc_portfolio_healthcare: "portfolio_healthcare",
};

const normalizeListKey = (raw: string): string => {
  const lowered = raw.toLowerCase().replaceAll(/\s+/g, "_");
  return lowered.replace(/^tier\d+[a-z]?_/, "");
};

const resolveListKey = (raw: string): string => {
  const k = normalizeListKey(raw);
  return LIST_ALIASES[k] ?? k;
};

// ── labels + sequences ─────────────────────────────────────────────────

const parseLabels = (labels: string[] | string | undefined): string[] => {
  if (!labels) {
    return [];
  }
  if (Array.isArray(labels)) {
    return labels.filter(Boolean);
  }
  return labels
    .split(";")
    .map((l) => l.trim())
    .filter(Boolean);
};

const deriveSequenceKey = (labels: string[], listKey: string): string => {
  const set = new Set(labels.map((l) => l.toLowerCase()));
  if (set.has("yale_alumni") || set.has("yale_connection")) {
    return "yale_alumni";
  }
  if (set.has("mib_conference") || set.has("mib")) {
    return "warm_outreach";
  }
  const policy = ["think_tanks", "health_policy", "government", "congressional", "policy_funders"];
  if (policy.includes(listKey) || set.has("tier7_policy")) {
    return "policy_outreach";
  }
  const academic = ["academic", "computational_labs", "research_labs"];
  if (academic.includes(listKey) || set.has("tier5_academic")) {
    return "academic";
  }
  return "cold_outreach";
};

// ── contact normalization ──────────────────────────────────────────────

interface NormalizedContact {
  apolloContactId: string;
  personId: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  emailStatus: string | null;
  title: string | null;
  headline: string | null;
  seniority: string | null;
  linkedinUrl: string | null;
  city: string | null;
  companyName: string;
  listKey: string;
  labels: string[];
}

let syntheticCounter = 0;

const parseName = (raw: EnrichedContactRaw): { first: string; last: string } => {
  if (raw.first_name) {
    return { first: raw.first_name, last: raw.last_name ?? "" };
  }
  if (raw.name) {
    const idx = raw.name.indexOf(" ");
    if (idx > 0) {
      return { first: raw.name.slice(0, idx), last: raw.name.slice(idx + 1) };
    }
    return { first: raw.name, last: "" };
  }
  return { first: "", last: "" };
};

const normalizeContact = (raw: EnrichedContactRaw): NormalizedContact | null => {
  const { first, last } = parseName(raw);
  if (!(first || last)) {
    return null;
  }

  const companyName = raw.company ?? raw.org ?? raw.organization_name ?? "";
  const tierStr = raw.tier ?? "";
  const listKey = tierStr ? resolveListKey(tierStr) : "";

  const labels = parseLabels(raw.labels);
  if (labels.length === 0 && tierStr) {
    labels.push(tierStr);
  }
  if (raw.yale_alumni) {
    labels.push("Yale_Alumni");
  }

  const apolloContactId =
    raw.apollo_contact_id ??
    raw.apollo_id ??
    `synthetic_${first}_${last}_${companyName}_${syntheticCounter++}`;

  return {
    apolloContactId,
    city: raw.city ?? null,
    companyName,
    email: raw.email ?? null,
    emailStatus: raw.email_status ?? null,
    firstName: first,
    headline: raw.headline ?? null,
    labels,
    lastName: last,
    linkedinUrl: raw.linkedin_url ?? null,
    listKey,
    personId: raw.person_id ?? null,
    seniority: raw.seniority ?? null,
    title: raw.title ?? null,
  };
};

// ── bullets: merge new + legacy shapes ─────────────────────────────────

const collectAllBullets = (file: BulletsFile): Record<string, BulletEntry> => {
  const merged: Record<string, BulletEntry> = {};

  // New shape
  if (file.bullets && typeof file.bullets === "object") {
    for (const [k, v] of Object.entries(file.bullets)) {
      merged[k] = v;
    }
  }

  // Legacy: every top-level key that isn't _meta/bullets and looks like a BulletEntry
  for (const [k, v] of Object.entries(file)) {
    if (k === "_meta" || k === "bullets") {
      continue;
    }
    if (v && typeof v === "object" && "contact_name" in v && !merged[k]) {
      // Legacy entries have contact_name. Prefer new-shape over legacy if key collides.
      merged[k] = v as BulletEntry;
    }
  }

  return merged;
};

// ── templates ──────────────────────────────────────────────────────────

interface TemplateStep {
  stepNumber: number;
  subject: string;
  body: string;
}

const parseTemplateSteps = (content: string): TemplateStep[] => {
  const globalSubjectMatch = content.match(/\*\*Subject:\*\*\s*`([^`]+)`/);
  const globalSubject = globalSubjectMatch?.[1] ?? "";

  const stepRegex = /^##\s+(?:Step\s+(\d+)|Day\s+(\d+))\b[^\n]*/gm;
  const matches: { index: number }[] = [];
  let m: RegExpExecArray | null = stepRegex.exec(content);
  while (m !== null) {
    matches.push({ index: m.index });
    m = stepRegex.exec(content);
  }

  const steps: TemplateStep[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : content.length;
    const section = content.slice(start, end);
    const stepSubj = section.match(/\*\*Subject:\*\*\s*`([^`]+)`/);
    const subject = stepSubj?.[1] ?? globalSubject;
    const body = section.match(/```\n([\s\S]*?)```/)?.[1]?.trim() ?? "";
    steps.push({ body, stepNumber: i + 1, subject });
  }
  return steps;
};

// ── main ───────────────────────────────────────────────────────────────

const main = (): void => {
  const db = getDb();

  // Idempotence gate
  const existingContacts = (db.prepare("SELECT COUNT(*) as c FROM contacts").get() as { c: number })
    .c;
  if (existingContacts > 0 && !force) {
    console.log(
      `migrate-json: ${existingContacts} contacts already present — skipping. Use --force to re-run.`,
    );
    return;
  }

  // Pre-check: seed-lists must have run
  const listCount = (db.prepare("SELECT COUNT(*) as c FROM lists").get() as { c: number }).c;
  const seqCount = (db.prepare("SELECT COUNT(*) as c FROM sequences").get() as { c: number }).c;
  if (listCount === 0 || seqCount === 0) {
    console.error("ERROR: lists or sequences not seeded. Run `bun run seed-lists` first.");
    process.exit(1);
  }
  console.log(`Pre-check: ${listCount} lists, ${seqCount} sequences seeded`);

  const listMap = new Map<string, number>(
    (db.prepare("SELECT id, key FROM lists").all() as { id: number; key: string }[]).map((r) => [
      r.key,
      r.id,
    ]),
  );
  const seqMap = new Map<string, number>(
    (db.prepare("SELECT id, key FROM sequences").all() as { id: number; key: string }[]).map(
      (r) => [r.key, r.id],
    ),
  );

  // ── load source ────────────────────────────────────────────────────
  const targetCompanies = readJSON<TargetCompanies>("target_companies.json");
  const warmContacts = readJSON<WarmContacts>("warm_contacts.json");
  const enriched = readJSON<EnrichedFile>("v6_enriched_contacts.json");
  const bulletsFile = readJSON<BulletsFile>("email_bullets.json");
  const yaleFile = readJSON<YaleAlumniFile>("yale_alumni_at_targets.json");
  const majorVC = readJSON<MajorVCFile>("major_vc_firms.json");

  const blockedLower = new Set(warmContacts.blocked_companies.map((c) => c.toLowerCase()));
  const denyNames = new Set(warmContacts.deny_list.map((d) => d.name.toLowerCase()));

  const yaleApolloIds = new Set<string>();
  for (const y of yaleFile.yale_currently_employed ?? []) {
    if (y.apollo_contact_id) {
      yaleApolloIds.add(y.apollo_contact_id);
    }
  }
  for (const y of yaleFile.yale_in_employment_history ?? []) {
    if (y.apollo_contact_id) {
      yaleApolloIds.add(y.apollo_contact_id);
    }
  }

  const vcDomainMap = new Map<string, string>();
  for (const [section, firms] of Object.entries(majorVC)) {
    if (section === "_meta" || !Array.isArray(firms)) {
      continue;
    }
    for (const firm of firms) {
      if (firm.name && firm.domain) {
        vcDomainMap.set(firm.name.toLowerCase(), firm.domain);
        const paren = firm.name.indexOf("(");
        if (paren > 0) {
          vcDomainMap.set(firm.name.slice(0, paren).trim().toLowerCase(), firm.domain);
        }
      }
    }
  }

  // ── statements ─────────────────────────────────────────────────────
  const getCompanyByName = db.prepare(
    "SELECT id, name FROM companies WHERE name = ? COLLATE NOCASE",
  );
  const insertCompany = db.prepare("INSERT OR IGNORE INTO companies (name, list_id) VALUES (?, ?)");
  const updateCompanyBlocked = db.prepare(
    "UPDATE companies SET is_blocked = 1, block_reason = ? WHERE id = ?",
  );
  const updateCompanyDomain = db.prepare("UPDATE companies SET domain = ? WHERE id = ?");
  const insertContact = db.prepare(`
    INSERT OR IGNORE INTO contacts
      (apollo_contact_id, apollo_person_id, first_name, last_name, email, email_status,
       title, headline, seniority, linkedin_url, city,
       company_id, list_id, sequence_id,
       is_yale_alumni, is_mib, is_cleveland, is_blocked, is_deny_list, enriched_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertLabel = db.prepare(
    "INSERT OR IGNORE INTO contact_labels (contact_id, label) VALUES (?, ?)",
  );
  const insertBullet = db.prepare(`
    INSERT OR IGNORE INTO email_bullets (contact_id, bullet_1, bullet_2, bullet_3, ask, generated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertTemplate = db.prepare(`
    INSERT OR REPLACE INTO templates (sequence_id, step_number, subject, body_markdown)
    VALUES (?, ?, ?, ?)
  `);
  const updateSeqCount = db.prepare(`
    UPDATE sequences SET enrolled_count = (
      SELECT COUNT(*) FROM contacts WHERE sequence_id = ?
    ) WHERE id = ?
  `);
  const getContactByApolloId = db.prepare("SELECT id FROM contacts WHERE apollo_contact_id = ?");

  const stats = {
    bulletsInserted: 0,
    bulletsUnmatched: 0,
    companiesBlocked: 0,
    companiesFromTargets: 0,
    companyDomainsUpdated: 0,
    contactsBlocked: 0,
    contactsDenyList: 0,
    contactsInserted: 0,
    contactsYale: 0,
    labelsInserted: 0,
    listMisses: [] as string[],
    templatesInserted: 0,
  };

  const resolveCompanyId = (rawName: string, listId: number | null): number | null => {
    if (!rawName) {
      return null;
    }
    const row = getCompanyByName.get(rawName) as { id: number } | undefined;
    if (row) {
      return row.id;
    }
    insertCompany.run(rawName, listId);
    const fresh = getCompanyByName.get(rawName) as { id: number } | undefined;
    return fresh?.id ?? null;
  };

  // ── 1. target_companies.json → companies + list_id ──────────────────
  db.transaction(() => {
    for (const [rawKey, companies] of Object.entries(targetCompanies)) {
      if (rawKey === "_meta" || !Array.isArray(companies)) {
        continue;
      }
      const listKey = resolveListKey(rawKey);
      const listId = listMap.get(listKey) ?? null;
      if (listId === null) {
        stats.listMisses.push(rawKey);
      }
      for (const name of companies as string[]) {
        if (typeof name !== "string" || !name.trim()) {
          continue;
        }
        insertCompany.run(name, listId);
        stats.companiesFromTargets++;
      }
    }
  })();
  const companyRows = (db.prepare("SELECT COUNT(*) as c FROM companies").get() as { c: number }).c;
  console.log(
    `1. Companies: ${companyRows} unique (${stats.companiesFromTargets} insert attempts)`,
  );

  // ── 2. flag blocked companies ──────────────────────────────────────
  db.transaction(() => {
    const all = db.prepare("SELECT id, name FROM companies").all() as {
      id: number;
      name: string;
    }[];
    for (const co of all) {
      if (blockedLower.has(co.name.toLowerCase())) {
        const reason =
          warmContacts.blocked_companies_rationale[co.name] ?? "Blocked per warm_contacts.json";
        updateCompanyBlocked.run(reason, co.id);
        stats.companiesBlocked++;
      }
    }
  })();
  console.log(`2. Blocked companies: ${stats.companiesBlocked}`);

  // ── 3. enrich company domains from major_vc_firms.json ─────────────
  db.transaction(() => {
    const all = db.prepare("SELECT id, name FROM companies").all() as {
      id: number;
      name: string;
    }[];
    for (const co of all) {
      const domain = vcDomainMap.get(co.name.toLowerCase());
      if (domain) {
        updateCompanyDomain.run(domain, co.id);
        stats.companyDomainsUpdated++;
      }
    }
  })();
  console.log(`3. Company domains updated: ${stats.companyDomainsUpdated}`);

  // ── 4. contacts from v6_enriched_contacts.json ─────────────────────
  db.transaction(() => {
    for (const raw of enriched.enriched_contacts) {
      const n = normalizeContact(raw);
      if (!n) {
        continue;
      }

      const listId = n.listKey ? (listMap.get(n.listKey) ?? null) : null;
      const companyId = resolveCompanyId(n.companyName, listId);
      const seqKey = deriveSequenceKey(n.labels, n.listKey);
      const sequenceId = seqMap.get(seqKey) ?? null;

      const isYale =
        (n.apolloContactId && yaleApolloIds.has(n.apolloContactId)) ||
        n.labels.some((l) => l.toLowerCase().includes("yale_alumni"))
          ? 1
          : 0;
      const isMib = n.labels.some((l) => l.toLowerCase().includes("mib")) ? 1 : 0;
      const isCleveland = n.labels.some((l) => l.toLowerCase().includes("cleveland")) ? 1 : 0;
      const isBlocked =
        (n.companyName && blockedLower.has(n.companyName.toLowerCase())) || raw.blocked === "Yes"
          ? 1
          : 0;
      const fullName = `${n.firstName} ${n.lastName}`.toLowerCase();
      const isDeny = denyNames.has(fullName) || raw.deny_listed === "Yes" ? 1 : 0;

      insertContact.run(
        n.apolloContactId,
        n.personId,
        n.firstName,
        n.lastName,
        n.email,
        n.emailStatus,
        n.title,
        n.headline,
        n.seniority,
        n.linkedinUrl,
        n.city,
        companyId,
        listId,
        sequenceId,
        isYale,
        isMib,
        isCleveland,
        isBlocked,
        isDeny,
        n.email ? new Date().toISOString() : null,
      );

      stats.contactsInserted++;
      if (isBlocked) {
        stats.contactsBlocked++;
      }
      if (isDeny) {
        stats.contactsDenyList++;
      }
      if (isYale) {
        stats.contactsYale++;
      }

      const row = getContactByApolloId.get(n.apolloContactId) as { id: number } | undefined;
      if (row) {
        for (const label of n.labels) {
          if (label.trim()) {
            insertLabel.run(row.id, label.trim());
            stats.labelsInserted++;
          }
        }
      }
    }
  })();
  console.log(
    `4. Contacts: ${stats.contactsInserted} inserted (blocked ${stats.contactsBlocked}, deny ${stats.contactsDenyList}, yale ${stats.contactsYale})`,
  );
  console.log(`5. Labels: ${stats.labelsInserted} inserted`);

  // ── 6. email_bullets — merge new + legacy shapes ───────────────────
  const allBullets = collectAllBullets(bulletsFile);
  db.transaction(() => {
    const findContactByName = db.prepare(
      `SELECT c.id FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       WHERE c.first_name = ? COLLATE NOCASE
         AND c.last_name = ? COLLATE NOCASE
         AND (co.name = ? COLLATE NOCASE OR co.name IS NULL)
       LIMIT 1`,
    );
    const findContactByNameAnyCompany = db.prepare(
      `SELECT id FROM contacts
       WHERE first_name = ? COLLATE NOCASE
         AND last_name = ? COLLATE NOCASE
       LIMIT 1`,
    );

    for (const entry of Object.values(allBullets)) {
      const parts = entry.contact_name.trim().split(/\s+/);
      const firstName = parts[0] ?? "";
      const lastName = parts.slice(1).join(" ");
      const company = entry.company ?? "";

      let contactId: number | null = null;
      const byComp = findContactByName.get(firstName, lastName, company) as
        | { id: number }
        | undefined;
      if (byComp) {
        contactId = byComp.id;
      } else {
        const byName = findContactByNameAnyCompany.get(firstName, lastName) as
          | { id: number }
          | undefined;
        if (byName) {
          contactId = byName.id;
        }
      }

      if (contactId === null) {
        stats.bulletsUnmatched++;
        continue;
      }

      const b = entry.bullets ?? [];
      insertBullet.run(
        contactId,
        b[0] ?? null,
        b[1] ?? null,
        b[2] ?? null,
        entry.ask ?? null,
        entry.generated_at ?? null,
      );
      stats.bulletsInserted++;
    }
  })();
  console.log(
    `6. Email bullets: ${stats.bulletsInserted} inserted of ${Object.keys(allBullets).length} total (${stats.bulletsUnmatched} unmatched)`,
  );

  // ── 7. templates from data/seed/templates/ ─────────────────────────
  const tmplFiles: { file: string; seqKey: string }[] = [
    { file: "cold_outreach.md", seqKey: "cold_outreach" },
    { file: "warm_outreach.md", seqKey: "warm_outreach" },
    { file: "academic_outreach.md", seqKey: "academic" },
    { file: "yale_alumni_outreach.md", seqKey: "yale_alumni" },
    { file: "policy_outreach.md", seqKey: "policy_outreach" },
  ];
  db.transaction(() => {
    for (const t of tmplFiles) {
      const full = path.join(TEMPLATES, t.file);
      if (!fs.existsSync(full)) {
        console.warn(`  WARN: template missing: ${full}`);
        continue;
      }
      const seqId = seqMap.get(t.seqKey);
      if (seqId === undefined) {
        console.warn(`  WARN: no sequence for key ${t.seqKey}`);
        continue;
      }
      const content = fs.readFileSync(full, "utf-8");
      for (const step of parseTemplateSteps(content)) {
        insertTemplate.run(seqId, step.stepNumber, step.subject, step.body);
        stats.templatesInserted++;
      }
    }
  })();
  console.log(`7. Templates: ${stats.templatesInserted} step records inserted`);

  // ── 8. refresh sequence enrolled_count ─────────────────────────────
  for (const [, id] of seqMap) {
    updateSeqCount.run(id, id);
  }

  bumpVersion(db);

  // ── 9. assertions — fail loudly on silent data drops ───────────────
  const failures: string[] = [];
  if (stats.contactsInserted < 247) {
    failures.push(`contactsInserted (${stats.contactsInserted}) < expected 247`);
  }
  if (stats.bulletsInserted < 100) {
    failures.push(
      `bulletsInserted (${stats.bulletsInserted}) < expected >= 100 (after merging legacy + new bullet shapes)`,
    );
  }
  if (stats.templatesInserted < 5) {
    failures.push(`templatesInserted (${stats.templatesInserted}) < expected 5 (one per sequence)`);
  }
  if (stats.listMisses.length > 0) {
    console.warn(`WARN: list keys not found: ${stats.listMisses.join(", ")}`);
  }

  assertMigrationQuality(db, stats, failures);
};

const assertMigrationQuality = (
  db: Database,
  stats: {
    companiesFromTargets: number;
    companiesBlocked: number;
    companyDomainsUpdated: number;
    contactsInserted: number;
    contactsBlocked: number;
    contactsDenyList: number;
    contactsYale: number;
    labelsInserted: number;
    bulletsInserted: number;
    bulletsUnmatched: number;
    templatesInserted: number;
    listMisses: string[];
  },
  failures: string[],
): void => {
  const finalCompanies = (db.prepare("SELECT COUNT(*) as c FROM companies").get() as { c: number })
    .c;
  const finalContacts = (db.prepare("SELECT COUNT(*) as c FROM contacts").get() as { c: number }).c;
  const finalBullets = (
    db.prepare("SELECT COUNT(*) as c FROM email_bullets").get() as { c: number }
  ).c;

  console.log("\n═══ MIGRATION SUMMARY ═══");
  console.log(`Companies:       ${finalCompanies}  (blocked ${stats.companiesBlocked})`);
  console.log(
    `Contacts:        ${finalContacts}  (yale ${stats.contactsYale}, blocked ${stats.contactsBlocked}, deny ${stats.contactsDenyList})`,
  );
  console.log(`Labels:          ${stats.labelsInserted}`);
  console.log(`Email bullets:   ${finalBullets}`);
  console.log(`Templates:       ${stats.templatesInserted} step records`);

  if (failures.length > 0) {
    console.error("\n✗ FAILED ASSERTIONS:");
    for (const f of failures) {
      console.error(`  • ${f}`);
    }
    process.exit(2);
  }
  console.log("\n✓ All assertions passed.");
};

main();
