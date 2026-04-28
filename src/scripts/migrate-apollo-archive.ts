import fs from "node:fs";
import path from "node:path";
import { getDb } from "../lib/db/connection";
import { bumpVersion } from "../lib/db/schema";

// ── paths + cli ────────────────────────────────────────────────────────
const SEED = path.resolve(process.cwd(), "data", "seed");
const args = process.argv.slice(2);
const force = args.includes("--force");

// ── unified person shape ───────────────────────────────────────────────
interface Person {
  apolloPersonId: string | null;
  apolloContactId: string | null;
  firstName: string;
  lastName: string;
  title: string | null;
  seniority: string | null;
  email: string | null;
  emailStatus: string | null;
  linkedinUrl: string | null;
  city: string | null;
  company: string;
  companyId: string | null;
  companyDomain: string | null;
  source: string;
  raw: unknown;
}

const splitName = (full: string): { first: string; last: string } => {
  const t = full.trim();
  if (!t) {
    return { first: "", last: "" };
  }
  const idx = t.indexOf(" ");
  if (idx === -1) {
    return { first: t, last: "" };
  }
  return { first: t.slice(0, idx), last: t.slice(idx + 1) };
};

const lower = (s: string | null | undefined): string => (s ?? "").trim().toLowerCase();

const pick = (row: Record<string, unknown>, keys: string[]): string | null => {
  for (const k of keys) {
    const v = row[k];
    if (typeof v === "string" && v.trim()) {
      return v.trim();
    }
  }
  return null;
};

// Generic person extractor — handles the ~20 shapes found across data/seed/.
const extractPerson = (row: unknown, source: string): Person | null => {
  if (!row || typeof row !== "object") {
    return null;
  }
  const r = row as Record<string, unknown>;

  let first = pick(r, ["first_name", "First_Name", "First Name", "firstName"]) ?? "";
  let last = pick(r, ["last_name", "Last_Name", "Last Name", "lastName"]) ?? "";
  if (!(first || last)) {
    const full = pick(r, ["full_name", "Full_Name", "name", "Name", "contact_name"]);
    if (full) {
      const split = splitName(full);
      ({ first } = split);
      ({ last } = split);
    }
  }
  if (!(first || last)) {
    return null;
  }

  const company =
    pick(r, [
      "organization_name",
      "company",
      "Company",
      "org",
      "organization",
      "current_company",
      "matched_apollo_org",
    ]) ?? "";

  const apolloPersonId = pick(r, [
    "apollo_person_id",
    "person_id",
    "apollo_id",
    "id",
    "matched_apollo_id",
  ]);
  const apolloContactId = pick(r, ["apollo_contact_id", "contact_id"]);
  const companyId = pick(r, ["apollo_organization_id", "organization_id"]);

  const email = pick(r, ["email", "matched_apollo_email", "email_found", "work_email", "Email"]);
  const emailStatus = pick(r, ["email_status", "ets"]);
  const title = pick(r, ["title", "current_title", "Title"]);
  const linkedinUrl = pick(r, ["linkedin_url", "LinkedIn", "linkedin"]);
  const city = pick(r, ["city", "location", "City"]);

  return {
    apolloPersonId,
    apolloContactId,
    firstName: first,
    lastName: last,
    title,
    seniority: null,
    email: email ? email.toLowerCase() : null,
    emailStatus,
    linkedinUrl,
    city,
    company,
    companyId,
    companyDomain: pick(r, ["company_website", "domain", "primary_domain"]),
    source,
    raw: row,
  };
};

// ── generic file scanner ───────────────────────────────────────────────

interface FileScanResult {
  file: string;
  kept: number;
  dropped: number;
}

const scanJsonListsInObject = (obj: unknown): Record<string, unknown>[] => {
  const out: Record<string, unknown>[] = [];
  const peopleKeys = new Set([
    "first_name",
    "last_name",
    "full_name",
    "name",
    "email",
    "person_id",
    "apollo_id",
    "apollo_person_id",
    "contact_name",
  ]);
  const visit = (x: unknown): void => {
    if (Array.isArray(x)) {
      if (x.length > 0 && x[0] && typeof x[0] === "object" && !Array.isArray(x[0])) {
        const keys = Object.keys(x[0] as object);
        const hasPeople = keys.some((k) => peopleKeys.has(k));
        if (hasPeople) {
          for (const item of x) {
            if (item && typeof item === "object") {
              out.push(item as Record<string, unknown>);
            }
          }
        }
      }
      return;
    }
    if (x && typeof x === "object") {
      for (const v of Object.values(x as Record<string, unknown>)) {
        visit(v);
      }
    }
  };
  visit(obj);
  return out;
};

const parseCsv = (absPath: string): Record<string, string>[] => {
  const text = fs.readFileSync(absPath, "utf-8");
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length === 0) {
    return [];
  }
  const parseLine = (s: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuote = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (inQuote) {
        if (c === '"' && s[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (c === '"') {
          inQuote = false;
        } else {
          cur += c;
        }
      } else if (c === '"') {
        inQuote = true;
      } else if (c === ",") {
        out.push(cur);
        cur = "";
      } else {
        cur += c;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseLine(lines[i]);
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = cells[j] ?? "";
    }
    rows.push(row);
  }
  return rows;
};

const scanFile = (absPath: string, persons: Person[]): FileScanResult => {
  const rel = path.relative(SEED, absPath);
  const tag = rel.replaceAll(path.sep, "/");
  let kept = 0;
  let dropped = 0;
  try {
    if (absPath.endsWith(".jsonl")) {
      const lines = fs.readFileSync(absPath, "utf-8").split("\n");
      for (const line of lines) {
        if (!line.trim()) {
          continue;
        }
        try {
          const row = JSON.parse(line);
          const p = extractPerson(row, tag);
          if (p) {
            persons.push(p);
            kept++;
          } else {
            dropped++;
          }
        } catch {
          dropped++;
        }
      }
    } else if (absPath.endsWith(".json")) {
      const d = JSON.parse(fs.readFileSync(absPath, "utf-8"));
      let rows: unknown[];
      if (Array.isArray(d)) {
        rows = d;
      } else if (d && typeof d === "object") {
        rows = scanJsonListsInObject(d);
      } else {
        return { file: tag, kept: 0, dropped: 0 };
      }
      for (const row of rows) {
        const p = extractPerson(row, tag);
        if (p) {
          persons.push(p);
          kept++;
        } else {
          dropped++;
        }
      }
    } else if (absPath.endsWith(".csv")) {
      const rows = parseCsv(absPath);
      for (const row of rows) {
        const p = extractPerson(row, tag);
        if (p) {
          persons.push(p);
          kept++;
        } else {
          dropped++;
        }
      }
    }
  } catch {
    // Skip malformed file
  }
  return { file: tag, kept, dropped };
};

// Files that migrate-json.ts already consumes into the legacy `contacts`/`companies`/
// `email_bullets` tables — skip here to avoid double-indexing a row that's already a
// curated contact. Dedup would handle them but skipping is cleaner + faster.
const SKIP_FILES = new Set([
  "v6_enriched_contacts.json",
  "target_companies.json",
  "warm_contacts.json",
  "email_bullets.json",
  "major_vc_firms.json",
  "yale_alumni_at_targets.json",
  "target_people_master_template.csv",
  "target_people_duplicates.json",
]);

const SCAN_DIRS = ["", "enrichment_work"];

// ── dedup ──────────────────────────────────────────────────────────────

const mergeTwo = (existing: Person, fresh: Person): Person => ({
  apolloPersonId: existing.apolloPersonId ?? fresh.apolloPersonId,
  apolloContactId: existing.apolloContactId ?? fresh.apolloContactId,
  firstName: existing.firstName || fresh.firstName,
  lastName: existing.lastName || fresh.lastName,
  title: existing.title ?? fresh.title,
  seniority: existing.seniority ?? fresh.seniority,
  email: existing.email ?? fresh.email,
  emailStatus: existing.emailStatus ?? fresh.emailStatus,
  linkedinUrl: existing.linkedinUrl ?? fresh.linkedinUrl,
  city: existing.city ?? fresh.city,
  company: existing.company || fresh.company,
  companyId: existing.companyId ?? fresh.companyId,
  companyDomain: existing.companyDomain ?? fresh.companyDomain,
  source: `${existing.source}+${fresh.source}`,
  raw: existing.raw,
});

const dedupPersons = (all: Person[]): Person[] => {
  const byApolloId = new Map<string, Person>();
  const byEmail = new Map<string, Person>();
  const byNameCompany = new Map<string, Person>();
  const merged: Person[] = [];

  for (const p of all) {
    const aid = p.apolloPersonId;
    const em = lower(p.email);
    const nc = `${lower(p.firstName)}|${lower(p.lastName)}|${lower(p.company)}`;

    let hit: Person | null = null;
    if (aid && byApolloId.has(aid)) {
      hit = byApolloId.get(aid) as Person;
    } else if (em && byEmail.has(em)) {
      hit = byEmail.get(em) as Person;
    } else if (p.firstName && p.lastName && byNameCompany.has(nc)) {
      hit = byNameCompany.get(nc) as Person;
    }

    if (hit) {
      const updated = mergeTwo(hit, p);
      const idx = merged.indexOf(hit);
      if (idx !== -1) {
        merged[idx] = updated;
      }
      if (updated.apolloPersonId) {
        byApolloId.set(updated.apolloPersonId, updated);
      }
      if (lower(updated.email)) {
        byEmail.set(lower(updated.email), updated);
      }
      byNameCompany.set(
        `${lower(updated.firstName)}|${lower(updated.lastName)}|${lower(updated.company)}`,
        updated,
      );
    } else {
      merged.push(p);
      if (aid) {
        byApolloId.set(aid, p);
      }
      if (em) {
        byEmail.set(em, p);
      }
      if (p.firstName && p.lastName) {
        byNameCompany.set(nc, p);
      }
    }
  }

  return merged;
};

// ── main ───────────────────────────────────────────────────────────────

const main = (): void => {
  const db = getDb();

  const existingPeople = (
    db.prepare("SELECT COUNT(*) as c FROM person_lead").get() as { c: number }
  ).c;
  if (existingPeople > 0 && !force) {
    console.log(
      `migrate-apollo-archive: ${existingPeople} person_lead rows already present — skipping. Use --force to re-run.`,
    );
    return;
  }

  console.log("Scanning data/seed/ for every people-bearing file...");
  const persons: Person[] = [];
  const scanResults: FileScanResult[] = [];

  for (const dir of SCAN_DIRS) {
    const full = path.join(SEED, dir);
    if (!fs.existsSync(full)) {
      continue;
    }
    for (const name of fs.readdirSync(full)) {
      if (SKIP_FILES.has(name)) {
        continue;
      }
      const absPath = path.join(full, name);
      const stat = fs.statSync(absPath);
      if (stat.isDirectory()) {
        continue;
      }
      if (!(name.endsWith(".json") || name.endsWith(".jsonl") || name.endsWith(".csv"))) {
        continue;
      }
      const result = scanFile(absPath, persons);
      if (result.kept > 0) {
        scanResults.push(result);
      }
    }
  }

  scanResults.sort((a, b) => b.kept - a.kept);
  console.log("\nSources contributing persons (sorted by row count):");
  let totalKept = 0;
  for (const r of scanResults) {
    console.log(`  ${r.file.padEnd(55)}: ${r.kept.toString().padStart(5)} rows`);
    totalKept += r.kept;
  }
  console.log(`\nRaw total: ${totalKept} person rows from ${scanResults.length} files`);
  const unique = dedupPersons(persons);
  console.log(`After dedup: ${unique.length} unique persons\n`);

  // ── insert into company_lead + person_lead ────────────────────────
  const companyByName = new Map<string, number>();
  const companyByOrgId = new Map<string, number>();
  let syntheticOrg = 0;
  let syntheticPerson = 0;
  let personsInserted = 0;
  let companiesInserted = 0;

  const insertCompanyLead = db.prepare(`
    INSERT OR IGNORE INTO company_lead
      (apollo_org_id, name, primary_domain, raw_json)
    VALUES (?, ?, ?, ?)
  `);
  const getCompanyLeadByOrgId = db.prepare("SELECT id FROM company_lead WHERE apollo_org_id = ?");
  const getCompanyLeadByName = db.prepare(
    "SELECT id, apollo_org_id FROM company_lead WHERE name = ? COLLATE NOCASE",
  );
  const insertPersonLead = db.prepare(`
    INSERT OR IGNORE INTO person_lead
      (apollo_person_id, apollo_contact_id, first_name, last_name,
       title, seniority, email, email_status, linkedin_url, city,
       company_lead_id, raw_json, enriched_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const resolveCompanyLeadId = (companyName: string, companyId: string | null): number | null => {
    if (!(companyName || companyId)) {
      return null;
    }
    const orgKey = companyId ?? `synthetic_org_${lower(companyName)}_${syntheticOrg++}`;
    const nameKey = lower(companyName);

    if (companyId && companyByOrgId.has(companyId)) {
      return companyByOrgId.get(companyId) as number;
    }
    if (nameKey && companyByName.has(nameKey)) {
      return companyByName.get(nameKey) as number;
    }

    if (companyId) {
      const existing = getCompanyLeadByOrgId.get(companyId) as { id: number } | undefined;
      if (existing) {
        companyByOrgId.set(companyId, existing.id);
        if (nameKey) {
          companyByName.set(nameKey, existing.id);
        }
        return existing.id;
      }
    }
    if (nameKey) {
      const existing = getCompanyLeadByName.get(companyName) as
        | { id: number; apollo_org_id: string }
        | undefined;
      if (existing) {
        companyByName.set(nameKey, existing.id);
        companyByOrgId.set(existing.apollo_org_id, existing.id);
        return existing.id;
      }
    }

    const runRes = insertCompanyLead.run(
      orgKey,
      companyName || "(unknown)",
      null,
      JSON.stringify({ name: companyName, orgId: companyId }),
    );
    if (runRes.changes > 0) {
      companiesInserted++;
    }
    const fresh = getCompanyLeadByOrgId.get(orgKey) as { id: number } | undefined;
    if (fresh) {
      companyByOrgId.set(orgKey, fresh.id);
      if (nameKey) {
        companyByName.set(nameKey, fresh.id);
      }
      return fresh.id;
    }
    return null;
  };

  db.transaction(() => {
    for (const p of unique) {
      const companyLeadId = resolveCompanyLeadId(p.company, p.companyId);

      const personKey =
        p.apolloPersonId ??
        `synthetic_person_${lower(p.firstName)}_${lower(p.lastName)}_${syntheticPerson++}`;
      const res = insertPersonLead.run(
        personKey,
        p.apolloContactId,
        p.firstName,
        p.lastName,
        p.title,
        p.seniority,
        p.email,
        p.emailStatus,
        p.linkedinUrl,
        p.city,
        companyLeadId,
        JSON.stringify({ source: p.source, raw: p.raw }),
        p.email ? new Date().toISOString() : null,
      );
      if (res.changes > 0) {
        personsInserted++;
      }
    }
  })();

  bumpVersion(db);

  const finalPersons = (db.prepare("SELECT COUNT(*) as c FROM person_lead").get() as { c: number })
    .c;
  const finalCompanies = (
    db.prepare("SELECT COUNT(*) as c FROM company_lead").get() as { c: number }
  ).c;

  console.log("═══ APOLLO ARCHIVE SUMMARY ═══");
  console.log(`person_lead  : ${finalPersons}  (+${personsInserted} this run)`);
  console.log(`company_lead : ${finalCompanies}  (+${companiesInserted} this run)`);

  if (finalPersons < 3000) {
    console.error(
      `\n✗ ASSERTION FAILED: person_lead (${finalPersons}) < 3000. Check source file coverage.`,
    );
    process.exit(2);
  }
  console.log("\n✓ Archive ingest complete.");
};

main();
