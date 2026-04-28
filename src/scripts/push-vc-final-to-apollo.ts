import { getDb } from "../lib/db/connection";
import { getAccessToken } from "../lib/apollo/token";

const APOLLO_BASE = "https://api.apollo.io/api/v1";
const LIST_KEY = "vc_final";
const LABEL_NAME = "VC FINAL";
const LOCKED_LAST_NAME = "(locked)";

const args = process.argv.slice(2);
const limitIdx = args.indexOf("--limit");
const limit = limitIdx === -1 ? Number.POSITIVE_INFINITY : Number(args[limitIdx + 1]);
const concurrencyIdx = args.indexOf("--concurrency");
const concurrency = concurrencyIdx === -1 ? 8 : Number(args[concurrencyIdx + 1]);

interface UnpushedRow {
  id: number;
  first_name: string;
  title: string | null;
  company: string | null;
}

interface ApolloCreateResponse {
  contact: { id: string };
  was_existing: boolean;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const createContact = async (row: UnpushedRow, accessToken: string): Promise<string> => {
  const body: Record<string, unknown> = {
    first_name: row.first_name,
    last_name: LOCKED_LAST_NAME,
    label_names: [LABEL_NAME],
    run_dedupe: true,
  };
  if (row.title) body.title = row.title;
  if (row.company) body.organization_name = row.company;

  const res = await fetch(`${APOLLO_BASE}/contacts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  if (res.status === 429) {
    throw new Error("RATE_LIMITED");
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const minuteRem = res.headers.get("x-minute-requests-left");
  const hourRem = res.headers.get("x-hourly-requests-left");
  if (minuteRem !== null && Number(minuteRem) < 5) {
    console.log(`  [rate] minute-rem=${minuteRem} hour-rem=${hourRem} — easing up`);
    await sleep(5000);
  }

  const data = (await res.json()) as ApolloCreateResponse;
  return data.contact.id;
};

const main = async () => {
  const db = getDb();
  const listRow = db.prepare("SELECT id FROM lists WHERE key = ?").get(LIST_KEY) as
    | { id: number }
    | undefined;
  if (!listRow) {
    console.error(`List "${LIST_KEY}" not found.`);
    process.exit(1);
  }

  const getBatch = db.prepare(`
    SELECT c.id, c.first_name, c.title, co.name as company
    FROM contacts c LEFT JOIN companies co ON co.id = c.company_id
    WHERE c.list_id = ? AND c.apollo_contact_id IS NULL
    ORDER BY c.id
    LIMIT ?
  `);

  const updatePushed = db.prepare(
    "UPDATE contacts SET apollo_contact_id = ?, updated_at = datetime('now') WHERE id = ?",
  );

  const totalUnpushed = (
    db
      .prepare("SELECT COUNT(*) as n FROM contacts WHERE list_id = ? AND apollo_contact_id IS NULL")
      .get(listRow.id) as { n: number }
  ).n;

  console.log(`VC FINAL Apollo push`);
  console.log(`  Unpushed in DB: ${totalUnpushed.toLocaleString()}`);
  console.log(`  Target limit:   ${limit === Number.POSITIVE_INFINITY ? "all" : limit}`);
  console.log(`  Concurrency:    ${concurrency}`);
  console.log(``);

  let pushed = 0;
  let failed = 0;
  let rateLimitHits = 0;
  const started = Date.now();

  let accessToken = await getAccessToken();
  let tokenRefreshedAt = Date.now();

  while (pushed < limit) {
    // Refresh OAuth token every 30 min to stay ahead of expiry
    if (Date.now() - tokenRefreshedAt > 30 * 60_000) {
      accessToken = await getAccessToken();
      tokenRefreshedAt = Date.now();
    }

    const batchSize = Math.min(concurrency, limit - pushed);
    const rows = getBatch.all(listRow.id, batchSize) as UnpushedRow[];
    if (rows.length === 0) {
      console.log(`  All unpushed contacts processed.`);
      break;
    }

    const results = await Promise.allSettled(rows.map((row) => createContact(row, accessToken)));

    for (let i = 0; i < rows.length; i++) {
      const r = results[i];
      if (r.status === "fulfilled") {
        updatePushed.run(r.value, rows[i].id);
        pushed++;
      } else {
        const msg = String(r.reason);
        if (msg.includes("RATE_LIMITED")) {
          rateLimitHits++;
          console.log(`  [rate-limit] sleeping 60s`);
          // eslint-disable-next-line no-await-in-loop
          await sleep(60_000);
        } else {
          failed++;
          console.log(`  [fail] id=${rows[i].id}: ${msg.slice(0, 120)}`);
        }
      }
    }

    const elapsed = Math.round((Date.now() - started) / 1000);
    const rate = pushed / Math.max(elapsed, 1);
    console.log(
      `  progress: ${pushed.toLocaleString()} pushed / ${failed} failed | ${elapsed}s elapsed | ${rate.toFixed(2)}/s | rate-limits hit: ${rateLimitHits}`,
    );

    if (rateLimitHits > 5) {
      console.log(`  Too many rate-limit hits, pausing 5 min and continuing`);
      // eslint-disable-next-line no-await-in-loop
      await sleep(5 * 60_000);
      rateLimitHits = 0;
    }
  }

  const elapsed = Math.round((Date.now() - started) / 1000);
  console.log(``);
  console.log(`Done.`);
  console.log(`  Pushed:  ${pushed.toLocaleString()}`);
  console.log(`  Failed:  ${failed.toLocaleString()}`);
  console.log(`  Elapsed: ${Math.floor(elapsed / 60)}m ${elapsed % 60}s`);
};

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
