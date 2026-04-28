import { useState } from "react";
import type { Sequence, Contact, Template } from "@/lib/types";

const statusColors: Record<Sequence["status"], { bg: string; color: string }> = {
  active: { bg: "var(--success-soft)", color: "var(--success)" },
  draft: { bg: "var(--bg-elevated)", color: "var(--text-muted)" },
  paused: { bg: "var(--warning-soft)", color: "var(--warning)" },
};

export const SequenceTabs = ({
  sequences,
  contactsBySequence,
  templatesBySequence,
}: {
  sequences: Sequence[];
  contactsBySequence: Record<number, Contact[]>;
  templatesBySequence: Record<number, Template[]>;
}) => {
  const [activeId, setActiveId] = useState<number>(sequences[0]?.id ?? 0);

  const activeSeq = sequences.find((s) => s.id === activeId);
  const contacts = activeSeq ? (contactsBySequence[activeSeq.id] ?? []) : [];
  const templates = activeSeq ? (templatesBySequence[activeSeq.id] ?? []) : [];
  const step1 = templates.find((t) => t.step_number === 1);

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
    fontSize: 13,
    maxWidth: 220,
    overflow: "hidden",
    padding: "6px 12px",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  return (
    <div>
      <div className="flex gap-1 rounded-lg p-1 mb-6" style={{ background: "var(--bg-elevated)" }}>
        {sequences.map((s) => {
          const isActive = s.id === activeId;
          return (
            <button
              type="button"
              key={s.id}
              onClick={() => setActiveId(s.id)}
              className="rounded-md px-3 py-2 text-sm font-medium transition-colors"
              style={{
                background: isActive ? "var(--bg-card)" : "transparent",
                border: isActive ? "1px solid var(--border)" : "1px solid transparent",
                color: isActive ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              {s.name}
            </button>
          );
        })}
      </div>

      {activeSeq && (
        <div className="space-y-6">
          <div
            className="flex items-center gap-4 rounded-lg px-4 py-3"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <span className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
              {contacts.length}
            </span>
            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
              contacts enrolled
            </span>
            <span
              className="ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold"
              style={{
                background: statusColors[activeSeq.status].bg,
                color: statusColors[activeSeq.status].color,
              }}
            >
              {activeSeq.status}
            </span>
          </div>

          <div className="glass-card overflow-x-auto">
            <table style={{ borderCollapse: "collapse", width: "100%" }}>
              <thead>
                <tr>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Company</th>
                  <th style={thStyle}>Email</th>
                </tr>
              </thead>
              <tbody>
                {contacts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      style={{
                        ...tdStyle,
                        color: "var(--text-muted)",
                        padding: "32px 12px",
                        textAlign: "center",
                      }}
                    >
                      No contacts enrolled in this sequence.
                    </td>
                  </tr>
                ) : (
                  contacts.slice(0, 100).map((c) => (
                    <tr key={c.id}>
                      <td style={{ ...tdStyle, color: "var(--text-primary)" }}>
                        {c.first_name} {c.last_name}
                      </td>
                      <td style={{ ...tdStyle, color: "var(--text-secondary)" }}>
                        {c.company_name ?? "\u2014"}
                      </td>
                      <td
                        style={{
                          ...tdStyle,
                          color: c.email ? "var(--text-secondary)" : "var(--text-dim)",
                          fontFamily: "var(--font-mono)",
                          fontSize: 12,
                        }}
                      >
                        {c.email ?? "\u2014"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {contacts.length > 100 && (
              <div className="px-4 py-2 text-xs" style={{ color: "var(--text-dim)" }}>
                Showing 100 of {contacts.length} contacts
              </div>
            )}
          </div>

          {step1 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
                Step 1 Template Preview
              </h3>
              <div
                className="rounded-lg p-4"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div
                  className="mb-2 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text-dim)" }}
                >
                  Subject
                </div>
                <div className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                  {step1.subject || "(no subject)"}
                </div>
                <div
                  className="mt-3 mb-2 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text-dim)" }}
                >
                  Body
                </div>
                <pre
                  className="text-sm whitespace-pre-wrap"
                  style={{
                    color: "var(--text-secondary)",
                    fontFamily: "var(--font-body)",
                    lineHeight: 1.6,
                  }}
                >
                  {step1.body_markdown || "(empty)"}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
