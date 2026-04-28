import fs from "node:fs";
import { getDb } from "../lib/db/connection";
import { bumpVersion } from "../lib/db/schema";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");

interface ReconPerson {
  apollo_person_id: string;
  first_name: string;
  title: string;
  company: string;
  city?: string;
  vertical: "healthcare" | "tech_ai" | "fintech" | "generalist";
  has_email: boolean;
  has_direct_phone: string;
}

interface CityBundle {
  city: string;
  unique_count: number;
  segments: Record<string, { total_entries: number; collected: number }>;
  people: ReconPerson[];
}

const RECON_DIR =
  "/Users/zainanwar/Desktop/Dev Projects/ClaudeCodeProjects/apollo-outreach/data/vc_final_recon";

const LOCKED_LAST_NAME = "(locked)";

function loadCityFile(filename: string): CityBundle {
  const path = `${RECON_DIR}/${filename}`;
  const raw = fs.readFileSync(path, "utf-8").trim();

  if (filename.endsWith(".jsonl")) {
    const lines = raw.split("\n").filter(Boolean);
    const people = lines.map((l) => JSON.parse(l) as ReconPerson);
    const city = people[0]?.city ?? filename.replace(".jsonl", "");
    return { city, unique_count: people.length, segments: {}, people };
  }

  return JSON.parse(raw) as CityBundle;
}

const main = () => {
  const sources = [
    { file: "sf.jsonl", fallbackCity: "San Francisco Bay Area" },
    { file: "boston.json", fallbackCity: "Boston / Cambridge" },
    { file: "chicago.json", fallbackCity: "Chicago" },
  ];

  const bundles: CityBundle[] = [];
  for (const s of sources) {
    const path = `${RECON_DIR}/${s.file}`;
    if (!fs.existsSync(path)) {
      console.warn(`  [skip] ${s.file} not found`);
      continue;
    }
    const bundle = loadCityFile(s.file);
    if (!bundle.city) bundle.city = s.fallbackCity;
    for (const p of bundle.people) p.city = p.city ?? s.fallbackCity;
    bundles.push(bundle);
    console.log(
      `  Loaded ${bundle.people.length.toLocaleString()} records from ${s.file} (${bundle.city})`,
    );
  }

  const db = getDb();

  const listRow = db.prepare("SELECT id FROM lists WHERE key = 'vc_final'").get() as
    | { id: number }
    | undefined;
  if (!listRow) {
    console.error("vc_final list not found in lists table. Aborting.");
    process.exit(1);
  }
  const listId = listRow.id;

  const getCompanyByName = db.prepare("SELECT id FROM companies WHERE name = ? COLLATE NOCASE");
  const insertCompany = db.prepare(
    "INSERT OR IGNORE INTO companies (name, hq_city, list_id) VALUES (?, ?, ?)",
  );

  const getContactByApolloId = db.prepare(
    "SELECT id FROM contacts WHERE apollo_person_id = ? AND list_id = ?",
  );
  const insertContact = db.prepare(`
    INSERT INTO contacts
      (apollo_person_id, first_name, last_name, title, company_id, list_id, city)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  let contactsCreated = 0;
  let contactsSkipped = 0;
  let companiesCreated = 0;
  let missingName = 0;

  const verticalCounts: Record<string, number> = {
    healthcare: 0,
    tech_ai: 0,
    fintech: 0,
    generalist: 0,
  };

  const allPeople = bundles.flatMap((b) => b.people);
  const globalDedupe = new Map<string, ReconPerson>();
  for (const p of allPeople) {
    if (!globalDedupe.has(p.apollo_person_id)) globalDedupe.set(p.apollo_person_id, p);
  }
  const uniquePeople = [...globalDedupe.values()];
  console.log(
    `\n  Global dedupe: ${allPeople.length.toLocaleString()} raw → ${uniquePeople.length.toLocaleString()} unique\n`,
  );

  if (dryRun) {
    for (const p of uniquePeople.slice(0, 20)) {
      console.log(
        `  Would insert: ${p.first_name} ${LOCKED_LAST_NAME} -- ${p.title} @ ${p.company} (${p.vertical})`,
      );
    }
    console.log(`\n  DRY RUN: ${uniquePeople.length} contacts would be created.`);
    return;
  }

  const insertAll = db.transaction(() => {
    for (const p of uniquePeople) {
      if (!p.first_name) {
        missingName++;
        continue;
      }

      // Upsert company (keyed by name)
      let companyId: number | null = null;
      const companyName = p.company?.trim();
      if (companyName) {
        let row = getCompanyByName.get(companyName) as { id: number } | undefined;
        if (!row) {
          insertCompany.run(companyName, p.city ?? null, listId);
          companiesCreated++;
          row = getCompanyByName.get(companyName) as { id: number } | undefined;
        }
        companyId = row?.id ?? null;
      }

      // Skip if already in contacts for this list
      const existing = getContactByApolloId.get(p.apollo_person_id, listId) as
        | { id: number }
        | undefined;
      if (existing) {
        contactsSkipped++;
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
      contactsCreated++;
      verticalCounts[p.vertical] = (verticalCounts[p.vertical] ?? 0) + 1;
    }
  });

  insertAll();
  bumpVersion(db);

  console.log("--- Summary ---");
  console.log(`  Contacts created:   ${contactsCreated.toLocaleString()}`);
  console.log(`  Contacts skipped:   ${contactsSkipped.toLocaleString()} (already in list)`);
  console.log(`  Companies created:  ${companiesCreated.toLocaleString()}`);
  console.log(`  Missing first name: ${missingName.toLocaleString()}`);
  console.log(`  Vertical breakdown:`);
  for (const [v, n] of Object.entries(verticalCounts)) {
    console.log(`    ${v.padEnd(12)} ${n.toLocaleString()}`);
  }
};

main();
