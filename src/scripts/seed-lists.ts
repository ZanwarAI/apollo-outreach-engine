import { getDb } from "../lib/db/connection";
import { bumpVersion } from "../lib/db/schema";

interface ListSeed {
  key: string;
  name: string;
  priority: number;
  group: string;
  color: string;
  description: string;
}
interface SeqSeed {
  key: string;
  name: string;
  priority: number;
}

const LISTS: ListSeed[] = [
  // VC
  {
    color: "#6366f1",
    description: "Top-priority health-focused VC firms",
    group: "VC",
    key: "vc_priority",
    name: "Priority",
    priority: 1,
  },
  {
    color: "#6366f1",
    description: "Ambitious VC targets worth pursuing",
    group: "VC",
    key: "vc_stretch",
    name: "Stretch",
    priority: 2,
  },
  {
    color: "#818cf8",
    description: "Large generalist VCs with health portfolios",
    group: "VC",
    key: "vc_major_generalist",
    name: "Major Generalist",
    priority: 3,
  },
  {
    color: "#818cf8",
    description: "Newer, smaller VC firms in health/AI",
    group: "VC",
    key: "emerging_vc",
    name: "Emerging VC",
    priority: 3,
  },
  {
    color: "#6366f1",
    description: "Corporate venture arms in healthcare",
    group: "VC",
    key: "corporate_venture",
    name: "Corporate Venture",
    priority: 10,
  },
  {
    color: "#6366f1",
    description: "Health system-affiliated venture funds",
    group: "VC",
    key: "health_system_venture",
    name: "Health System Venture",
    priority: 11,
  },
  {
    color: "#6366f1",
    description: "Pharmaceutical company venture arms",
    group: "VC",
    key: "pharma_venture",
    name: "Pharma Venture",
    priority: 12,
  },
  {
    color: "#6366f1",
    description: "Health and AI startup accelerators",
    group: "VC",
    key: "accelerators",
    name: "Accelerators",
    priority: 13,
  },
  {
    color: "#6366f1",
    description: "Cleveland-area corporate venture arms",
    group: "VC",
    key: "cleveland_corporate_vc",
    name: "Cleveland Corporate VC",
    priority: 14,
  },
  {
    color: "#6366f1",
    description: "Non-US venture capital firms",
    group: "VC",
    key: "international_vc",
    name: "International VC",
    priority: 28,
  },

  // Startups
  {
    color: "#10b981",
    description: "AI-first healthcare startups",
    group: "Startups",
    key: "healthcare_ai",
    name: "Healthcare AI",
    priority: 4,
  },
  {
    color: "#10b981",
    description: "Non-AI health innovation companies",
    group: "Startups",
    key: "healthcare_innovation",
    name: "Healthcare Innovation",
    priority: 5,
  },
  {
    color: "#10b981",
    description: "Early-stage health/AI startups",
    group: "Startups",
    key: "early_stage",
    name: "Early Stage",
    priority: 6,
  },
  {
    color: "#10b981",
    description: "Growth-stage health/AI startups",
    group: "Startups",
    key: "growth_stage",
    name: "Growth Stage",
    priority: 7,
  },
  {
    color: "#34d399",
    description: "Y Combinator Winter 2026 health companies",
    group: "Startups",
    key: "yc_w2026",
    name: "YC W2026",
    priority: 8,
  },
  {
    color: "#34d399",
    description: "Y Combinator Fall 2025 health companies",
    group: "Startups",
    key: "yc_f2025",
    name: "YC F2025",
    priority: 8,
  },
  {
    color: "#34d399",
    description: "Y Combinator Summer 2025 health companies",
    group: "Startups",
    key: "yc_s2025",
    name: "YC S2025",
    priority: 8,
  },
  {
    color: "#10b981",
    description: "Contacts met at health/AI conferences",
    group: "Startups",
    key: "conference_leads",
    name: "Conference Leads",
    priority: 9,
  },
  {
    color: "#10b981",
    description: "Healthcare companies sourced from VC portfolios",
    group: "Startups",
    key: "portfolio_healthcare",
    name: "Portfolio Healthcare",
    priority: 9,
  },
  {
    color: "#10b981",
    description: "AI companies sourced from VC portfolios",
    group: "Startups",
    key: "portfolio_ai",
    name: "Portfolio AI",
    priority: 9,
  },
  {
    color: "#10b981",
    description: "AI companies found via research",
    group: "Startups",
    key: "ai_startups",
    name: "AI Startups",
    priority: 9,
  },
  {
    color: "#10b981",
    description: "Agentic AI companies in health",
    group: "Startups",
    key: "agentic_ai",
    name: "Agentic AI",
    priority: 9,
  },
  {
    color: "#10b981",
    description: "Industry R&D labs in health/AI",
    group: "Startups",
    key: "industry_labs",
    name: "Industry Labs",
    priority: 14,
  },

  // Biotech
  {
    color: "#f59e0b",
    description: "Biotech companies sourced from VC portfolios",
    group: "Biotech",
    key: "portfolio_biotech",
    name: "Portfolio Biotech",
    priority: 9,
  },
  {
    color: "#f59e0b",
    description: "Biotech companies and therapeutics firms",
    group: "Biotech",
    key: "biotech",
    name: "Biotech",
    priority: 15,
  },

  // Consulting
  {
    color: "#64748b",
    description: "Healthcare and life sciences consulting firms",
    group: "Consulting",
    key: "consulting",
    name: "Consulting",
    priority: 16,
  },

  // Academic
  {
    color: "#8b5cf6",
    description: "Universities and academic medical centers",
    group: "Academic",
    key: "academic",
    name: "Academic",
    priority: 20,
  },
  {
    color: "#8b5cf6",
    description: "University AI and computational research labs",
    group: "Academic",
    key: "computational_labs",
    name: "Computational Labs",
    priority: 21,
  },
  {
    color: "#8b5cf6",
    description: "Research labs discovered via web research",
    group: "Academic",
    key: "research_labs",
    name: "Research Labs",
    priority: 21,
  },

  // International
  {
    color: "#14b8a6",
    description: "Gulf-region sovereign wealth funds",
    group: "International",
    key: "gulf_sovereign_funds",
    name: "Gulf Sovereign Funds",
    priority: 25,
  },
  {
    color: "#14b8a6",
    description: "Gulf-based innovation and tech hubs",
    group: "International",
    key: "gulf_innovation",
    name: "Gulf Innovation",
    priority: 26,
  },
  {
    color: "#14b8a6",
    description: "Singapore and Asia-Pacific funds and orgs",
    group: "International",
    key: "singapore_asia",
    name: "Singapore/Asia",
    priority: 27,
  },

  // Policy
  {
    color: "#f43f5e",
    description: "Health policy think tanks",
    group: "Policy",
    key: "think_tanks",
    name: "Think Tanks",
    priority: 30,
  },
  {
    color: "#f43f5e",
    description: "Health policy organizations",
    group: "Policy",
    key: "health_policy",
    name: "Health Policy",
    priority: 31,
  },
  {
    color: "#f43f5e",
    description: "Federal health agencies and departments",
    group: "Policy",
    key: "government",
    name: "Government",
    priority: 32,
  },
  {
    color: "#f43f5e",
    description: "Congressional offices and committees",
    group: "Policy",
    key: "congressional",
    name: "Congressional",
    priority: 33,
  },
  {
    color: "#f43f5e",
    description: "Foundations funding health policy work",
    group: "Policy",
    key: "policy_funders",
    name: "Policy Funders",
    priority: 34,
  },

  // Conference
  {
    color: "#f97316",
    description: "MBA conference attendees",
    group: "Conference",
    key: "mib_conference",
    name: "MIB",
    priority: 50,
  },
];

const SEQUENCES: SeqSeed[] = [
  { key: "yale_alumni", name: "Summer2026_Yale_Alumni", priority: 1 },
  { key: "warm_outreach", name: "Summer2026_Warm_Outreach", priority: 2 },
  { key: "policy_outreach", name: "Summer2026_Policy_Outreach", priority: 3 },
  { key: "academic", name: "Summer2026_Academic", priority: 4 },
  { key: "cold_outreach", name: "Summer2026_Cold_Outreach", priority: 5 },
];

const main = () => {
  const db = getDb();

  // INSERT OR REPLACE breaks FKs on re-seed: REPLACE = DELETE+INSERT, and
  // companies/contacts reference lists(id), so SQLite aborts on the implicit
  // delete. Proper upsert on the UNIQUE key column keeps the row id stable
  // and lets list metadata evolve safely.
  const insertList = db.prepare(`
    INSERT INTO lists (key, name, priority, group_name, color, description)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      name = excluded.name,
      priority = excluded.priority,
      group_name = excluded.group_name,
      color = excluded.color,
      description = excluded.description
  `);
  const insertSeq = db.prepare(`
    INSERT INTO sequences (key, name, priority, status)
    VALUES (?, ?, ?, 'active')
    ON CONFLICT(key) DO UPDATE SET
      name = excluded.name,
      priority = excluded.priority
  `);

  const seedAll = db.transaction(() => {
    for (const l of LISTS) {
      insertList.run(l.key, l.name, l.priority, l.group, l.color, l.description);
    }
    for (const s of SEQUENCES) {
      insertSeq.run(s.key, s.name, s.priority);
    }
    bumpVersion(db);
  });

  seedAll();

  const listCount = db.prepare("SELECT COUNT(*) as c FROM lists").get() as { c: number };
  const seqCount = db.prepare("SELECT COUNT(*) as c FROM sequences").get() as { c: number };
  console.log(`Seeded ${listCount.c} lists and ${seqCount.c} sequences`);
};

main();
