import fs from "node:fs";
import { getDb } from "../lib/db/connection";
import { bumpVersion } from "../lib/db/schema";

interface ReconPerson {
  apollo_person_id: string;
  first_name: string;
  title?: string | null;
  company?: string | null;
  city?: string | null;
  vertical?: string;
  has_email?: boolean;
  has_direct_phone?: string;
  priority?: string;
}

const RECON_DIR =
  "/Users/zainanwar/Desktop/Dev Projects/ClaudeCodeProjects/apollo-outreach/data/vc_final_recon";

const LOCKED_LAST_NAME = "(locked)";

function loadJsonl(path: string): ReconPerson[] {
  if (!fs.existsSync(path)) return [];
  const raw = fs.readFileSync(path, "utf-8").trim();
  if (!raw) return [];
  if (raw.startsWith("{") && !raw.startsWith("{\"")) {
    // Single JSON object (Boston/Chicago format)
    const bundle = JSON.parse(raw) as { people: ReconPerson[] };
    return bundle.people ?? [];
  }
  return raw
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as ReconPerson);
}

const main = () => {
  // Auto-discover people JSONL files in recon dir
  // Skip wave-1 files (already loaded in initial load-vc-final.ts run)
  // Skip xlsx_* metadata files (those are firm target lists, not people records)
  const wave1Loaded = new Set(["sf.jsonl", "boston.json", "chicago.json"]);
  const files = fs
    .readdirSync(RECON_DIR)
    .filter((f) => {
      if (wave1Loaded.has(f)) return false;
      if (f.startsWith("xlsx_") && f.endsWith(".json")) return false; // firm lists
      if (!f.endsWith(".jsonl") && !(f.startsWith("boston") || f.startsWith("chicago"))) return false;
      return true;
    });
  const bundles: { file: string; people: ReconPerson[] }[] = [];

  for (const f of files) {
    const path = `${RECON_DIR}/${f}`;
    const people = loadJsonl(path);
    if (people.length === 0) {
      console.log(`  [skip] ${f} (empty or missing)`);
      continue;
    }
    bundles.push({ file: f, people });
    console.log(`  Loaded ${people.length.toLocaleString()} from ${f}`);
  }

  if (bundles.length === 0) {
    console.log("No new recon files to load.");
    return;
  }

  const db = getDb();
  const listId = (db.prepare("SELECT id FROM lists WHERE key='vc_final'").get() as { id: number })
    .id;

  // Un-block Leerink explicitly (user curated list includes it)
  const allowlistFirms = [
    "Leerink Partners",
    "Bain Capital", // only if user's list references a Bain Capital *Ventures* sub-unit — but we keep excluding
  ];
  db.prepare(
    "UPDATE companies SET is_blocked=0, block_reason=NULL WHERE name=? AND is_blocked=1",
  ).run("Leerink Partners");

  const getCompanyByName = db.prepare("SELECT id, is_blocked FROM companies WHERE name = ? COLLATE NOCASE");
  const insertCompany = db.prepare(
    "INSERT OR IGNORE INTO companies (name, hq_city, list_id) VALUES (?, ?, ?)",
  );
  const existingContact = db.prepare(
    "SELECT id FROM contacts WHERE apollo_person_id = ? AND list_id = ?",
  );
  const insertContact = db.prepare(`
    INSERT INTO contacts
      (apollo_person_id, first_name, last_name, title, company_id, list_id, city)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // Global dedupe across new files + existing DB
  const seen = new Set<string>();
  const existingIds = db
    .prepare("SELECT apollo_person_id FROM contacts WHERE list_id=? AND apollo_person_id IS NOT NULL")
    .all(listId) as { apollo_person_id: string }[];
  for (const r of existingIds) {
    if (r.apollo_person_id) seen.add(r.apollo_person_id);
  }

  let created = 0;
  let skipBlocked = 0;
  let skipExisting = 0;
  let skipNoName = 0;
  let companiesCreated = 0;

  const insertAll = db.transaction(() => {
    for (const bundle of bundles) {
      for (const p of bundle.people) {
        if (!p.first_name) {
          skipNoName++;
          continue;
        }
        if (seen.has(p.apollo_person_id)) {
          skipExisting++;
          continue;
        }

        // Resolve / create company
        let companyId: number | null = null;
        const companyName = p.company?.trim();
        if (companyName) {
          let row = getCompanyByName.get(companyName) as
            | { id: number; is_blocked: number }
            | undefined;
          if (!row) {
            insertCompany.run(companyName, p.city ?? null, listId);
            companiesCreated++;
            row = getCompanyByName.get(companyName) as
              | { id: number; is_blocked: number }
              | undefined;
          }
          if (row?.is_blocked === 1) {
            skipBlocked++;
            seen.add(p.apollo_person_id);
            continue;
          }
          companyId = row?.id ?? null;
        }

        // Double-check contact doesn't exist in list
        const existing = existingContact.get(p.apollo_person_id, listId) as
          | { id: number }
          | undefined;
        if (existing) {
          skipExisting++;
          seen.add(p.apollo_person_id);
          continue;
        }

        insertContact.run(
          p.apollo_person_id,
          p.first_name,
          LOCKED_LAST_NAME,
          p.title ?? null,
          companyId,
          listId,
          p.city ?? null,
        );
        seen.add(p.apollo_person_id);
        created++;
      }
    }
  });

  insertAll();
  bumpVersion(db);

  console.log("\n--- Append Summary ---");
  console.log(`  Contacts created:     ${created.toLocaleString()}`);
  console.log(`  Skipped (exists):     ${skipExisting.toLocaleString()}`);
  console.log(`  Skipped (blocked co): ${skipBlocked.toLocaleString()}`);
  console.log(`  Skipped (no name):    ${skipNoName.toLocaleString()}`);
  console.log(`  Companies created:    ${companiesCreated.toLocaleString()}`);

  const totals = db
    .prepare(
      "SELECT COUNT(*) as total, COUNT(apollo_contact_id) as pushed FROM contacts WHERE list_id=?",
    )
    .get(listId) as { total: number; pushed: number };
  console.log(`\n  Total in vc_final: ${totals.total.toLocaleString()}`);
  console.log(`  Already pushed:    ${totals.pushed.toLocaleString()}`);
};

main();
