import { getDb } from "../lib/db/connection";
import { bumpVersion } from "../lib/db/schema";
import fs from "node:fs";

// ── CLI args ────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const inputIdx = args.indexOf("--input");
const inputPath = inputIdx === -1 ? null : args[inputIdx + 1];

interface InputContact {
  first_name: string;
  last_name: string;
  title?: string;
  company?: string;
  linkedin_url?: string;
}

const main = () => {
  // Read input
  let raw: string;
  if (inputPath) {
    if (!fs.existsSync(inputPath)) {
      console.error(`File not found: ${inputPath}`);
      process.exit(1);
    }
    raw = fs.readFileSync(inputPath, "utf-8");
  } else {
    console.error("Usage: npx tsx src/scripts/bulk-create.ts --input <file.json> [--dry-run]");
    process.exit(1);
  }

  let contacts: InputContact[];
  try {
    contacts = JSON.parse(raw) as InputContact[];
  } catch {
    console.error("Invalid JSON input. Expected an array of contact objects.");
    process.exit(1);
  }

  if (!Array.isArray(contacts)) {
    console.error("Input must be a JSON array.");
    process.exit(1);
  }

  console.log(`Loaded ${contacts.length} contacts from ${inputPath}${dryRun ? " (DRY RUN)" : ""}`);

  if (dryRun) {
    for (const c of contacts) {
      console.log(
        `  Would create: ${c.first_name} ${c.last_name} -- ${c.title ?? ""} @ ${c.company ?? ""}`,
      );
    }
    console.log(`\nDry run complete. ${contacts.length} contacts would be created.`);
    return;
  }

  const db = getDb();

  // Prepare company lookup/insert
  const getCompanyByName = db.prepare("SELECT id FROM companies WHERE name = ? COLLATE NOCASE");
  const insertCompany = db.prepare("INSERT OR IGNORE INTO companies (name) VALUES (?)");

  // Contact insert -- uses first_name + last_name + company_id as natural uniqueness
  // via INSERT OR IGNORE on apollo_contact_id (synthetic)
  const insertContact = db.prepare(`
    INSERT OR IGNORE INTO contacts
      (apollo_contact_id, first_name, last_name, title, linkedin_url, company_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  let created = 0;
  let skipped = 0;

  const insertAll = db.transaction(() => {
    for (const c of contacts) {
      if (!c.first_name || !c.last_name) {
        console.warn(`  SKIP: missing name -- ${JSON.stringify(c)}`);
        skipped++;
        continue;
      }

      // Resolve or create company
      let companyId: number | null = null;
      if (c.company) {
        let row = getCompanyByName.get(c.company) as { id: number } | undefined;
        if (!row) {
          insertCompany.run(c.company);
          row = getCompanyByName.get(c.company) as { id: number } | undefined;
        }
        companyId = row?.id ?? null;
      }

      // Synthetic apollo_contact_id for uniqueness
      const syntheticId =
        `bulk_${c.first_name}_${c.last_name}_${c.company ?? "unknown"}`.replaceAll(/\s+/g, "_");

      const result = insertContact.run(
        syntheticId,
        c.first_name,
        c.last_name,
        c.title ?? null,
        c.linkedin_url ?? null,
        companyId,
      );

      if (result.changes > 0) {
        created++;
        console.log(`  Created: ${c.first_name} ${c.last_name} @ ${c.company ?? "(no company)"}`);
      } else {
        skipped++;
      }
    }
  });

  insertAll();
  bumpVersion(db);

  console.log("\n--- Summary ---");
  console.log(`  Created: ${created}`);
  console.log(`  Skipped: ${skipped}`);
  console.log(`  Total:   ${contacts.length}`);
};

main();
