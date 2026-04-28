export interface Contact {
  id: number;
  apollo_contact_id: string | null;
  apollo_person_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  email_status: "verified" | "extrapolated" | "unavailable" | null;
  title: string | null;
  headline: string | null;
  seniority: string | null;
  linkedin_url: string | null;
  city: string | null;
  company_id: number | null;
  list_id: number | null;
  sequence_id: number | null;
  is_yale_alumni: boolean;
  is_mib: boolean;
  is_cleveland: boolean;
  is_blocked: boolean;
  is_deny_list: boolean;
  enriched_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields (populated by queries, not in DB directly)
  company_name?: string;
  list_key?: string;
  list_name?: string;
  sequence_key?: string;
  labels?: string[];
}

export interface Company {
  id: number;
  name: string;
  apollo_org_id: string | null;
  domain: string | null;
  website: string | null;
  hq_city: string | null;
  employee_count: number | null;
  industry: string | null;
  list_id: number | null;
  parent_vc_id: number | null;
  is_blocked: boolean;
  block_reason: string | null;
  created_at: string;
}

export interface List {
  id: number;
  key: string;
  name: string;
  priority: number;
  group: string;
  description: string | null;
  color: string;
}

export interface Sequence {
  id: number;
  apollo_sequence_id: string | null;
  name: string;
  key: string;
  status: "active" | "paused" | "draft";
  enrolled_count: number;
  priority: number;
}

export interface Template {
  id: number;
  sequence_id: number;
  step_number: number;
  subject: string;
  body_markdown: string;
  updated_at: string;
}

export interface EmailBullet {
  id: number;
  contact_id: number;
  bullet_1: string | null;
  bullet_2: string | null;
  bullet_3: string | null;
  ask: string | null;
  generated_at: string | null;
}

export interface SyncLogEntry {
  id: number;
  synced_at: string;
  source: "apollo_auto" | "apollo_manual" | "script";
  records_changed: number;
  details: string | null;
}

export type ListGroup =
  | "VC"
  | "Startups"
  | "Biotech"
  | "Consulting"
  | "Academic"
  | "International"
  | "Policy"
  | "Conference";

export interface KpiData {
  total_contacts: number;
  enriched: number;
  in_sequences: number;
  yale_alumni: number;
  total_companies: number;
  credits_remaining: number;
}

export interface ListProgress {
  list: List;
  firm_count: number;
  contact_count: number;
  enriched_count: number;
  completion_pct: number;
}
