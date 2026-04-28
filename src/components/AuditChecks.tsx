import { useState } from "react";

interface ViolationRow {
  id: number;
  first_name: string;
  last_name: string;
  email?: string;
  company_name?: string;
  sequence_name?: string;
}

interface AuditData {
  blocked_in_sequences: ViolationRow[];
  deny_list_in_sequences: ViolationRow[];
  null_emails: ViolationRow[];
  missing_apollo_ids: ViolationRow[];
}

interface SectionDef {
  key: keyof AuditData;
  label: string;
  description: string;
  columns: string[];
  getValues: (row: ViolationRow) => string[];
}

const sections: SectionDef[] = [
  {
    columns: ["Name", "Company", "Email", "Sequence"],
    description: "Blocked contacts that are enrolled in outreach sequences",
    getValues: (r) => [
      `${r.first_name} ${r.last_name}`,
      r.company_name ?? "\u2014",
      r.email ?? "\u2014",
      r.sequence_name ?? "\u2014",
    ],
    key: "blocked_in_sequences",
    label: "Blocked in Sequences",
  },
  {
    columns: ["Name", "Company", "Email", "Sequence"],
    description: "Deny-list contacts that are enrolled in outreach sequences",
    getValues: (r) => [
      `${r.first_name} ${r.last_name}`,
      r.company_name ?? "\u2014",
      r.email ?? "\u2014",
      r.sequence_name ?? "\u2014",
    ],
    key: "deny_list_in_sequences",
    label: "Deny List in Sequences",
  },
  {
    columns: ["Name", "Company"],
    description: "Active contacts with no email address (need enrichment)",
    getValues: (r) => [`${r.first_name} ${r.last_name}`, r.company_name ?? "\u2014"],
    key: "null_emails",
    label: "Null Emails",
  },
  {
    columns: ["Name", "Company"],
    description: "Contacts without an Apollo contact ID",
    getValues: (r) => [`${r.first_name} ${r.last_name}`, r.company_name ?? "\u2014"],
    key: "missing_apollo_ids",
    label: "Missing Apollo IDs",
  },
];

export const AuditChecks = ({ violations }: { violations: AuditData }) => {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const thStyle: React.CSSProperties = {
    borderBottom: "1px solid var(--border)",
    color: "var(--text-muted)",
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.05em",
    padding: "8px 12px",
    textAlign: "left",
    textTransform: "uppercase",
    whiteSpace: "nowrap",
  };

  const tdStyle: React.CSSProperties = {
    borderBottom: "1px solid var(--border-subtle)",
    color: "var(--text-secondary)",
    fontSize: 13,
    maxWidth: 220,
    overflow: "hidden",
    padding: "6px 12px",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  return (
    <div className="space-y-4">
      {sections.map((sec) => {
        const rows = violations[sec.key] as ViolationRow[];
        const count = rows.length;
        const isClean = count === 0;
        const isOpen = expanded.has(sec.key);

        return (
          <div
            key={sec.key}
            className="rounded-lg"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <button
              type="button"
              onClick={() => !isClean && toggle(sec.key)}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
              style={{
                cursor: isClean ? "default" : "pointer",
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="h-3 w-3 rounded-full flex items-center justify-center text-[10px]"
                  style={{
                    background: isClean ? "var(--success-soft)" : "var(--danger-soft)",
                    color: isClean ? "var(--success)" : "var(--danger)",
                  }}
                >
                  {isClean ? "\u2713" : "!"}
                </div>
                <div>
                  <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                    {sec.label}
                  </span>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                    {sec.description}
                  </p>
                </div>
              </div>
              <span
                className="rounded-full px-2 py-0.5 text-xs font-semibold"
                style={{
                  background: isClean ? "var(--success-soft)" : "var(--danger-soft)",
                  color: isClean ? "var(--success)" : "var(--danger)",
                }}
              >
                {count}
              </span>
            </button>

            {isOpen && count > 0 && (
              <div
                className="overflow-x-auto"
                style={{ borderTop: "1px solid var(--border-subtle)" }}
              >
                <table style={{ borderCollapse: "collapse", width: "100%" }}>
                  <thead>
                    <tr>
                      {sec.columns.map((col) => (
                        <th key={col} style={thStyle}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const vals = sec.getValues(row);
                      return (
                        <tr key={row.id}>
                          {vals.map((v, i) => (
                            <td key={`${row.id}-${sec.columns[i]}`} style={tdStyle}>
                              {v}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
