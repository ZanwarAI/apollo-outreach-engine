import { useState } from "react";
import { motion } from "framer-motion";
import {
  Home,
  Users,
  Layers,
  Mail,
  FileText,
  Globe,
  Shield,
  Settings,
  Search,
  ArrowUp,
  Check,
  Zap,
  Plus,
  ChevronDown,
  ListChecks,
  RefreshCw,
} from "lucide-react";
import { MOCK_ITEMS, MOCK_CRITERIA, PIPELINE_STAGES } from "../mockData";

const TEAL = "#14b8a6";
const TEAL_DIM = "#14b8a620";
const APOLLO_PURPLE = "#8b5cf6";

const sidebarIcons = [Home, Layers, Users, Mail, FileText, Globe, Shield, Settings];
const sidebarLabels = [
  "Home",
  "Lists",
  "Contacts",
  "Sequences",
  "Templates",
  "Universe",
  "Audit",
  "Settings",
];

const SidebarRail = () => {
  const [hovered, setHovered] = useState<number | null>(null);
  return (
    <div
      style={{
        alignItems: "center",
        background: "#0c0c0e",
        borderRight: "1px solid #1e1e21",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        gap: 4,
        paddingTop: 16,
        width: 56,
      }}
    >
      {sidebarIcons.map((Icon, i) => {
        let bg = "transparent";
        if (i === 0) {
          bg = TEAL_DIM;
        } else if (hovered === i) {
          bg = "#1f1f23";
        }
        return (
          <div
            key={sidebarLabels[i]}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            style={{
              alignItems: "center",
              background: bg,
              borderRadius: 8,
              cursor: "pointer",
              display: "flex",
              height: 40,
              justifyContent: "center",
              position: "relative",
              transition: "background 0.15s",
              width: 40,
            }}
          >
            <Icon size={18} color={i === 0 ? TEAL : "#71717a"} strokeWidth={1.5} />
            {hovered === i && (
              <div
                style={{
                  background: "#18181b",
                  border: "1px solid #27272a",
                  borderRadius: 6,
                  color: "#fafafa",
                  fontSize: 12,
                  left: 48,
                  padding: "4px 10px",
                  position: "absolute",
                  whiteSpace: "nowrap",
                  zIndex: 50,
                }}
              >
                {sidebarLabels[i]}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const SourceTag = ({ source }: { source: "exa" | "apollo" }) => {
  const color = source === "exa" ? TEAL : APOLLO_PURPLE;
  return (
    <span
      style={{
        alignItems: "center",
        color,
        display: "inline-flex",
        fontFamily: "var(--font-mono)",
        fontSize: 9,
        fontWeight: 600,
        marginLeft: 6,
        opacity: 0.8,
      }}
    >
      [{source}]
    </span>
  );
};

const Stepper = ({ current }: { current: number }) => (
  <div
    style={{
      alignItems: "center",
      borderTop: "1px solid #1e1e21",
      display: "flex",
      gap: 0,
      justifyContent: "center",
      padding: "12px 0",
    }}
  >
    {PIPELINE_STAGES.map((stage, i) => (
      <div key={stage} style={{ alignItems: "center", display: "flex" }}>
        <div style={{ alignItems: "center", display: "flex", flexDirection: "column", gap: 4 }}>
          <div
            style={{
              alignItems: "center",
              background: i <= current ? TEAL : "transparent",
              border: i <= current ? `2px solid ${TEAL}` : "2px solid #3f3f46",
              borderRadius: "50%",
              display: "flex",
              height: i === current ? 10 : 8,
              justifyContent: "center",
              transition: "all 0.3s",
              width: i === current ? 10 : 8,
            }}
          >
            {i < current && <Check size={6} color="#09090b" strokeWidth={3} />}
          </div>
          <span
            style={{
              color: i <= current ? "#a1a1aa" : "#52525b",
              fontSize: 10,
              fontWeight: i === current ? 600 : 400,
            }}
          >
            {stage}
          </span>
        </div>
        {i < PIPELINE_STAGES.length - 1 && (
          <div
            style={{
              background: i < current ? TEAL : "#3f3f46",
              height: 1,
              marginBottom: 18,
              marginLeft: 4,
              marginRight: 4,
              width: 40,
            }}
          />
        )}
      </div>
    ))}
  </div>
);

const MOCK_LISTS = [
  { key: "healthcare_ai", name: "Healthcare AI" },
  { key: "early_stage", name: "Early Stage" },
  { key: "yc_w2026", name: "YC W2026" },
  { key: "portfolio_ai", name: "Portfolio AI" },
];

export const VariantAActions = () => {
  const [selected, setSelected] = useState<Set<number>>(new Set(MOCK_ITEMS.map((i) => i.id)));
  const [listOpen, setListOpen] = useState(false);
  const [chosenList, setChosenList] = useState<string | null>(null);
  const allSelected = selected.size === MOCK_ITEMS.length;
  const enrichable = MOCK_ITEMS.filter((i) => !i.email && selected.has(i.id));

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(MOCK_ITEMS.map((i) => i.id)));
  };

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelected(next);
  };

  return (
    <div style={{ background: "#09090b", display: "flex", height: "100%" }}>
      <SidebarRail />

      {/* Chat Panel — 40% */}
      <div
        style={{
          borderRight: "1px solid #1e1e21",
          display: "flex",
          flexDirection: "column",
          width: "40%",
        }}
      >
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 20px" }}>
          {/* User message */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 4 }}>
              You
            </div>
            <div style={{ color: "#fafafa", fontSize: 14, lineHeight: 1.6 }}>
              Find AI-first healthcare startups founded after 2022 that have raised Series A or B
              funding
            </div>
          </div>

          {/* Completed criteria */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 8 }}>
              Criteria
            </div>
            {MOCK_CRITERIA.map((c) => (
              <div
                key={c}
                style={{
                  alignItems: "center",
                  color: "#71717a",
                  display: "flex",
                  fontSize: 13,
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <Check size={12} color={TEAL} />
                {c}
              </div>
            ))}
          </div>

          {/* Completed search */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 8 }}>
              Search Complete
            </div>
            <div
              style={{
                alignItems: "center",
                color: "#71717a",
                display: "flex",
                fontSize: 13,
                gap: 8,
              }}
            >
              <Check size={12} color={TEAL} />
              Found 8 companies matching all criteria
            </div>
            <div
              style={{
                alignItems: "center",
                color: "#71717a",
                display: "flex",
                fontSize: 13,
                gap: 8,
                marginTop: 4,
              }}
            >
              <Check size={12} color={TEAL} />3 already enriched with contact emails
            </div>
          </div>

          {/* Action prompt */}
          <div
            style={{
              background: "#111113",
              border: "1px solid #1e1e21",
              borderRadius: 8,
              padding: 16,
            }}
          >
            <div
              style={{
                color: TEAL,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.05em",
                marginBottom: 8,
                textTransform: "uppercase",
              }}
            >
              Ready for Action
            </div>
            <div style={{ color: "#a1a1aa", fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
              {selected.size} companies selected. Choose what to do next:
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  alignItems: "center",
                  color: "#fafafa",
                  display: "flex",
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <ListChecks size={14} color={TEAL} />
                Assign to a list for tracking
              </div>
              <div
                style={{
                  alignItems: "center",
                  color: "#fafafa",
                  display: "flex",
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <Zap size={14} color={APOLLO_PURPLE} />
                Enrich {enrichable.length} companies via Apollo
              </div>
              <div
                style={{
                  alignItems: "center",
                  color: "#fafafa",
                  display: "flex",
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <RefreshCw size={14} color="#71717a" />
                Set up a schedule for new matches
              </div>
            </div>
          </div>
        </div>

        {/* Input */}
        <div style={{ borderTop: "1px solid #1e1e21", padding: "12px 16px" }}>
          <div
            style={{
              alignItems: "center",
              background: "#111113",
              border: "1px solid #27272a",
              borderRadius: 8,
              display: "flex",
              gap: 8,
              padding: "10px 14px",
            }}
          >
            <Search size={14} color="#52525b" />
            <span style={{ color: "#52525b", flex: 1, fontSize: 13 }}>Refine your search...</span>
            <ArrowUp size={14} color="#52525b" />
          </div>
        </div>

        <Stepper current={4} />
      </div>

      {/* Results Panel — 60% */}
      <div style={{ display: "flex", flex: 1, flexDirection: "column", overflow: "hidden" }}>
        {/* Bulk action bar */}
        <div
          style={{
            alignItems: "center",
            background: selected.size > 0 ? "#0f0f11" : "transparent",
            borderBottom: "1px solid #1e1e21",
            display: "flex",
            justifyContent: "space-between",
            padding: "12px 20px",
          }}
        >
          <div style={{ alignItems: "center", display: "flex", gap: 12 }}>
            <span style={{ color: "#fafafa", fontSize: 13, fontWeight: 500 }}>
              {selected.size} of {MOCK_ITEMS.length} selected
            </span>
          </div>
          <div style={{ alignItems: "center", display: "flex", gap: 8 }}>
            {/* List selector */}
            <div style={{ position: "relative" }}>
              <button
                type="button"
                onClick={() => setListOpen(!listOpen)}
                style={{
                  alignItems: "center",
                  background: TEAL,
                  border: `1px solid ${TEAL}`,
                  borderRadius: 6,
                  color: "#09090b",
                  cursor: "pointer",
                  display: "flex",
                  fontSize: 12,
                  fontWeight: 500,
                  gap: 4,
                  padding: "6px 12px",
                }}
              >
                <Plus size={12} />
                {chosenList ? `Assign → ${chosenList}` : "Assign to List"}
                <ChevronDown size={12} />
              </button>
              {listOpen && (
                <div
                  style={{
                    background: "#18181b",
                    border: "1px solid #27272a",
                    borderRadius: 8,
                    marginTop: 4,
                    minWidth: 180,
                    padding: 4,
                    position: "absolute",
                    right: 0,
                    top: "100%",
                    zIndex: 50,
                  }}
                >
                  {MOCK_LISTS.map((l) => (
                    <button
                      type="button"
                      key={l.key}
                      onClick={() => {
                        setChosenList(l.name);
                        setListOpen(false);
                      }}
                      style={{
                        background: "transparent",
                        border: "none",
                        borderRadius: 4,
                        color: chosenList === l.name ? TEAL : "#a1a1aa",
                        cursor: "pointer",
                        display: "block",
                        fontSize: 12,
                        padding: "8px 12px",
                        textAlign: "left",
                        transition: "background 0.1s",
                        width: "100%",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "#1f1f23")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Enrich */}
            <button
              type="button"
              style={{
                alignItems: "center",
                background: "transparent",
                border: `1px solid ${APOLLO_PURPLE}`,
                borderRadius: 6,
                color: APOLLO_PURPLE,
                cursor: "pointer",
                display: "flex",
                fontSize: 12,
                fontWeight: 500,
                gap: 4,
                padding: "6px 12px",
              }}
            >
              <Zap size={12} /> Enrich {enrichable.length}
            </button>

            {/* Monitor */}
            <button
              type="button"
              style={{
                alignItems: "center",
                background: "transparent",
                border: "1px solid #27272a",
                borderRadius: 6,
                color: "#a1a1aa",
                cursor: "pointer",
                display: "flex",
                fontSize: 12,
                fontWeight: 500,
                gap: 4,
                padding: "6px 12px",
              }}
            >
              <RefreshCw size={12} /> Set Schedule
            </button>
          </div>
        </div>

        {/* Table */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          <table style={{ borderCollapse: "collapse", fontSize: 13, width: "100%" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #1e1e21" }}>
                <th style={{ padding: "10px 16px", width: 36 }}>
                  <button
                    type="button"
                    onClick={toggleAll}
                    style={{
                      alignItems: "center",
                      background: allSelected ? TEAL_DIM : "transparent",
                      border: allSelected ? `1px solid ${TEAL}` : "1px solid #3f3f46",
                      borderRadius: 4,
                      cursor: "pointer",
                      display: "flex",
                      height: 16,
                      justifyContent: "center",
                      padding: 0,
                      width: 16,
                    }}
                  >
                    {allSelected && <Check size={10} color={TEAL} strokeWidth={2.5} />}
                  </button>
                </th>
                {["Company", "Funding", "HQ", "Employees", "Email"].map((h) => (
                  <th
                    key={h}
                    style={{
                      color: "#52525b",
                      fontSize: 11,
                      fontWeight: 500,
                      letterSpacing: "0.05em",
                      padding: "10px 16px",
                      textAlign: "left",
                      textTransform: "uppercase",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MOCK_ITEMS.map((item, i) => {
                const isSelected = selected.has(item.id);
                return (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.2 }}
                    style={{
                      background: isSelected ? "#0c0c10" : "transparent",
                      borderBottom: "1px solid #1e1e21",
                      cursor: "pointer",
                    }}
                    whileHover={{ backgroundColor: "#111113" }}
                  >
                    <td style={{ padding: "12px 16px", width: 36 }}>
                      <button
                        type="button"
                        onClick={() => toggle(item.id)}
                        style={{
                          alignItems: "center",
                          background: isSelected ? TEAL_DIM : "transparent",
                          border: isSelected ? `1px solid ${TEAL}` : "1px solid #3f3f46",
                          borderRadius: 4,
                          cursor: "pointer",
                          display: "flex",
                          height: 16,
                          justifyContent: "center",
                          padding: 0,
                          width: 16,
                        }}
                      >
                        {isSelected && <Check size={10} color={TEAL} strokeWidth={2.5} />}
                      </button>
                    </td>
                    <td style={{ color: "#fafafa", fontWeight: 500, padding: "12px 16px" }}>
                      {item.name}
                      <SourceTag source={item.source} />
                    </td>
                    <td
                      style={{
                        color: "#a1a1aa",
                        fontFamily: "var(--font-mono)",
                        padding: "12px 16px",
                      }}
                    >
                      {item.funding}
                    </td>
                    <td style={{ color: "#71717a", padding: "12px 16px" }}>
                      {item.hq.split(",")[0]}
                    </td>
                    <td
                      style={{
                        color: "#a1a1aa",
                        fontFamily: "var(--font-mono)",
                        padding: "12px 16px",
                      }}
                    >
                      {item.employees}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      {item.email ? (
                        <span style={{ color: "#a1a1aa", fontSize: 12 }}>
                          {item.email}
                          <SourceTag source="apollo" />
                        </span>
                      ) : (
                        <span style={{ color: "#3f3f46", fontSize: 12 }}>—</span>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bottom summary */}
        <div
          style={{
            alignItems: "center",
            borderTop: "1px solid #1e1e21",
            color: "#52525b",
            display: "flex",
            fontSize: 12,
            justifyContent: "space-between",
            padding: "12px 20px",
          }}
        >
          <span>
            {MOCK_ITEMS.filter((i) => i.email).length} of {MOCK_ITEMS.length} with email
            <SourceTag source="apollo" />
          </span>
          <span>
            {enrichable.length} ready to enrich · {selected.size} selected
          </span>
        </div>
      </div>
    </div>
  );
};
