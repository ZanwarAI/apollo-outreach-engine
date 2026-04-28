/**
 * Bulk-import companies from the internship target CSV into Apollo.
 * Creates accounts grouped by priority (P1, P2, P3).
 *
 * Usage: bun run src/scripts/import-companies.ts
 */

import { parse } from "csv-parse/sync";
import { readFileSync, writeFileSync } from "node:fs";

const APOLLO_BASE = "https://api.apollo.io/api/v1";
const API_KEY = process.env.APOLLO_API_KEY;

if (!API_KEY) {
	console.error("Missing APOLLO_API_KEY env var");
	process.exit(1);
}

/* ── Types ─────────────────────────────────────── */

interface CsvRow {
	"Hub Type": string;
	Hub: string;
	Firm: string;
	Category: string;
	Subfocus: string;
	Priority: string;
	Bucket: string;
	"Sweep Layer": string;
	"Why it fits": string;
}

interface ApolloOrg {
	id: string;
	name: string;
	primary_domain: string | null;
	website_url: string | null;
	linkedin_url: string | null;
	phone: string | null;
	founded_year: number | null;
	organization_revenue_printed: string | null;
}

interface SearchResult {
	organizations: ApolloOrg[];
	accounts: ApolloOrg[];
}

interface AccountCreateResult {
	account: { id: string; name: string; domain: string | null };
}

/* ── Rate-limited fetch ────────────────────────── */

let callCount = 0;
let windowStart = Date.now();
const CALLS_PER_MINUTE = 45; // stay under Apollo's per-minute limit
const MINUTE_MS = 60_000;

async function rateLimitedFetch<T>(
	path: string,
	method: "GET" | "POST",
	body?: Record<string, unknown>,
): Promise<T> {
	// Throttle: max CALLS_PER_MINUTE per rolling minute
	const now = Date.now();
	if (now - windowStart > MINUTE_MS) {
		callCount = 0;
		windowStart = now;
	}
	if (callCount >= CALLS_PER_MINUTE) {
		const waitMs = MINUTE_MS - (now - windowStart) + 500;
		console.log(`  ⏳ Rate limit pause (${Math.ceil(waitMs / 1000)}s)...`);
		await Bun.sleep(waitMs);
		callCount = 0;
		windowStart = Date.now();
	}
	callCount++;

	const res = await fetch(`${APOLLO_BASE}${path}`, {
		method,
		headers: {
			"Content-Type": "application/json",
			"X-Api-Key": API_KEY!,
		},
		body: body ? JSON.stringify(body) : undefined,
	});

	if (res.status === 429) {
		console.log("  ⏳ Hit 429 — waiting 60s...");
		await Bun.sleep(60_000);
		callCount = 0;
		windowStart = Date.now();
		return rateLimitedFetch(path, method, body);
	}

	if (!res.ok) {
		const text = await res.text();
		throw new Error(`Apollo ${res.status}: ${text}`);
	}

	return res.json() as Promise<T>;
}

/* ── Search for a company ──────────────────────── */

async function searchCompany(name: string): Promise<ApolloOrg | null> {
	const data = await rateLimitedFetch<SearchResult>(
		"/mixed_companies/search",
		"POST",
		{ q_organization_name: name, per_page: 5 },
	);

	// Check existing accounts first (already in our CRM)
	if (data.accounts?.length) {
		const match = data.accounts.find(
			(a) => a.name.toLowerCase() === name.toLowerCase(),
		);
		if (match) return match;
	}

	// Then check org database
	if (data.organizations?.length) {
		const exact = data.organizations.find(
			(o) => o.name.toLowerCase() === name.toLowerCase(),
		);
		if (exact) return exact;
		// Accept first result if close enough
		return data.organizations[0];
	}

	return null;
}

/* ── Create an account ─────────────────────────── */

async function createAccount(
	name: string,
	domain: string | null,
	location: string,
): Promise<string> {
	const body: Record<string, unknown> = { name };
	if (domain) body.domain = domain;
	if (location) body.raw_address = location;

	const data = await rateLimitedFetch<AccountCreateResult>(
		"/accounts",
		"POST",
		body,
	);
	return data.account.id;
}

/* ── Main ──────────────────────────────────────── */

const CSV_PATH =
	process.argv[2] ||
	`${process.env.HOME}/Downloads/internship_cold_email_target_universe_no_mega_firms.csv`;

const raw = readFileSync(CSV_PATH, "utf-8");
const rows: CsvRow[] = parse(raw, { columns: true, skip_empty_lines: true });

// Group by priority
const groups: Record<string, CsvRow[]> = { P1: [], P2: [], P3: [] };
for (const row of rows) {
	const p = row.Priority?.trim();
	if (p in groups) groups[p].push(row);
}

console.log(
	`Loaded ${rows.length} companies: P1=${groups.P1.length}, P2=${groups.P2.length}, P3=${groups.P3.length}\n`,
);

const results: {
	firm: string;
	priority: string;
	status: "matched" | "created" | "not_found";
	apolloId: string | null;
	domain: string | null;
}[] = [];

for (const priority of ["P1", "P2", "P3"] as const) {
	const companies = groups[priority];
	console.log(`\n━━━ ${priority} (${companies.length} companies) ━━━`);

	for (let i = 0; i < companies.length; i++) {
		const firm = companies[i].Firm.trim();
		const hub = companies[i].Hub?.trim() || "";
		const progress = `[${i + 1}/${companies.length}]`;

		try {
			const org = await searchCompany(firm);

			if (org) {
				const domain = org.primary_domain || org.website_url || null;
				// Check if it's already an account (has team-specific fields)
				const isAccount = "team_id" in org || "source" in org;

				if (isAccount) {
					console.log(`${progress} ✓ ${firm} — already an account (${domain})`);
					results.push({
						firm,
						priority,
						status: "matched",
						apolloId: org.id,
						domain,
					});
				} else {
					// Found in org DB but not yet an account — create it
					const accountId = await createAccount(
						firm,
						org.primary_domain,
						hub,
					);
					console.log(
						`${progress} + ${firm} — created account (${org.primary_domain || "no domain"})`,
					);
					results.push({
						firm,
						priority,
						status: "created",
						apolloId: accountId,
						domain: org.primary_domain,
					});
				}
			} else {
				// Not found — create with name only
				const accountId = await createAccount(firm, null, hub);
				console.log(`${progress} ⚠ ${firm} — created (no Apollo match)`);
				results.push({
					firm,
					priority,
					status: "not_found",
					apolloId: accountId,
					domain: null,
				});
			}
		} catch (err) {
			console.error(`${progress} ✗ ${firm} — ${(err as Error).message}`);
			results.push({
				firm,
				priority,
				status: "not_found",
				apolloId: null,
				domain: null,
			});
		}
	}
}

/* ── Summary ───────────────────────────────────── */

const matched = results.filter((r) => r.status === "matched").length;
const created = results.filter((r) => r.status === "created").length;
const notFound = results.filter((r) => r.status === "not_found").length;

console.log(`\n━━━ SUMMARY ━━━`);
console.log(`Already accounts: ${matched}`);
console.log(`Created:          ${created}`);
console.log(`Not found/errors: ${notFound}`);
console.log(`Total:            ${results.length}`);

// Write results CSV
const outPath = CSV_PATH.replace(".csv", "_apollo_results.csv");
const header = "Firm,Priority,Status,Apollo ID,Domain\n";
const csvOut = results
	.map(
		(r) =>
			`"${r.firm}","${r.priority}","${r.status}","${r.apolloId || ""}","${r.domain || ""}"`,
	)
	.join("\n");
writeFileSync(outPath, header + csvOut);
console.log(`\nResults written to: ${outPath}`);
