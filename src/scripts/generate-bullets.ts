import { getDb } from "../lib/db/connection";
import { bumpVersion } from "../lib/db/schema";

// ── CLI args ────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const limitIdx = args.indexOf("--limit");
const limit = limitIdx === -1 ? 0 : Number.parseInt(args[limitIdx + 1], 10);

interface ContactRow {
  id: number;
  first_name: string;
  last_name: string;
  title: string | null;
  company_name: string | null;
}

const main = () => {
  const db = getDb();

  const queryLimit = limit > 0 ? `LIMIT ${limit}` : "";

  const contacts = db
    .prepare(
      `SELECT c.id, c.first_name, c.last_name, c.title, co.name AS company_name
       FROM contacts c
       LEFT JOIN companies co ON c.company_id = co.id
       LEFT JOIN email_bullets eb ON eb.contact_id = c.id
       WHERE eb.id IS NULL
       ORDER BY c.id
       ${queryLimit}`,
    )
    .all() as ContactRow[];

  console.log(`Found ${contacts.length} contacts without bullets${dryRun ? " (DRY RUN)" : ""}`);

  if (contacts.length === 0) {
    console.log("All contacts already have bullets.");
    return;
  }

  if (dryRun) {
    for (const c of contacts) {
      console.log(
        `  Needs bullets: ${c.first_name} ${c.last_name} -- ${c.title ?? ""} @ ${c.company_name ?? "(no company)"}`,
      );
    }
    console.log(`\nDry run complete. ${contacts.length} contacts need bullets.`);
    return;
  }

  const insertBullet = db.prepare(`
    INSERT OR IGNORE INTO email_bullets (contact_id, bullet_1, bullet_2, bullet_3, ask, generated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
  `);

  let generated = 0;

  const insertAll = db.transaction(() => {
    for (const c of contacts) {
      const company = c.company_name ?? "your organization";
      const title = c.title ?? "your role";

      const bullet1 = `Your work at ${company} on ${title} aligns with my interest in healthcare innovation`;
      const bullet2 = `I'm exploring how ${company}'s approach could shape the future of the industry`;
      const bullet3 = `As a <School> 'XX student focused on healthcare, I'd love to learn from your experience`;
      const ask = `Would you have 15 minutes to chat about any Summer 2026 opportunities at ${company}?`;

      insertBullet.run(c.id, bullet1, bullet2, bullet3, ask);
      generated++;

      console.log(
        `  [${generated}/${contacts.length}] ${c.first_name} ${c.last_name} @ ${company}`,
      );
    }
  });

  insertAll();
  bumpVersion(db);

  console.log("\n--- Summary ---");
  console.log(`  Generated: ${generated}`);
  console.log(`  Total:     ${contacts.length}`);
};

main();
