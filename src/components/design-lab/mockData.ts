export interface MockItem {
  id: number;
  name: string;
  description: string;
  funding: string;
  hq: string;
  employees: number;
  founded: number;
  ceo: string;
  website: string;
  source: "exa" | "apollo";
  emailSource?: "apollo";
  email?: string;
}

export const MOCK_ITEMS: MockItem[] = [
  {
    ceo: "Sarah Chen",
    description: "AI-powered clinical decision support for emergency departments",
    employees: 52,
    founded: 2023,
    funding: "$14M",
    hq: "San Francisco, CA",
    id: 1,
    name: "Eos Health AI",
    source: "exa",
    website: "eoshealth.ai",
  },
  {
    ceo: "James Park",
    description: "Ambient clinical documentation using multimodal LLMs",
    email: "j.park@mangomedical.com",
    emailSource: "apollo",
    employees: 28,
    founded: 2023,
    funding: "$8.5M",
    hq: "New York, NY",
    id: 2,
    name: "Mango Medical",
    source: "exa",
    website: "mangomedical.com",
  },
  {
    ceo: "Priya Sharma",
    description: "Point-of-care AI diagnostics for underserved communities",
    employees: 87,
    founded: 2022,
    funding: "$22M",
    hq: "Boston, MA",
    id: 3,
    name: "Beacon Diagnostics",
    source: "exa",
    website: "beacondiag.com",
  },
  {
    ceo: "Marcus Rivera",
    description: "Voice biomarker analysis for early disease detection",
    employees: 19,
    founded: 2024,
    funding: "$6.2M",
    hq: "Austin, TX",
    id: 4,
    name: "Vocality Health",
    source: "exa",
    website: "vocality.health",
  },
  {
    ceo: "Dr. Lisa Wang",
    description: "Single-cell RNA sequencing platform for drug discovery",
    email: "lwang@celltype.bio",
    emailSource: "apollo",
    employees: 110,
    founded: 2022,
    funding: "$31M",
    hq: "Cambridge, MA",
    id: 5,
    name: "CellType Bio",
    source: "exa",
    website: "celltype.bio",
  },
  {
    ceo: "Erik Lindqvist",
    description: "AI-driven clinical trial matching and patient recruitment",
    employees: 41,
    founded: 2023,
    funding: "$12M",
    hq: "Seattle, WA",
    id: 6,
    name: "Norra Systems",
    source: "exa",
    website: "norra.io",
  },
  {
    ceo: "Nina Vasquez",
    description: "Automated medical coding and billing using NLP",
    email: "nina@galenai.com",
    emailSource: "apollo",
    employees: 63,
    founded: 2022,
    funding: "$18M",
    hq: "Chicago, IL",
    id: 7,
    name: "Galen AI",
    source: "exa",
    website: "galenai.com",
  },
  {
    ceo: "Tom Bradley",
    description: "Patient engagement platform with AI health coaching",
    employees: 34,
    founded: 2023,
    funding: "$9.8M",
    hq: "Denver, CO",
    id: 8,
    name: "Docura Health",
    source: "exa",
    website: "docura.health",
  },
];

export const MOCK_CRITERIA = [
  "Founded after 2022",
  "Has raised Series A or B funding",
  "20-150 employees",
];

export const MOCK_LOG_ENTRIES = [
  { status: "done" as const, text: "Searching the web for matching companies..." },
  { status: "done" as const, text: "Found 34 candidate companies" },
  { status: "done" as const, text: "Verifying against 3 criteria" },
  { status: "active" as const, text: "Enriching 8 verified companies" },
  { status: "pending" as const, text: "Ready for review" },
];

export const PIPELINE_STAGES = ["Query", "Criteria", "Search", "Results", "Actions"] as const;
export type Stage = (typeof PIPELINE_STAGES)[number];
