import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  Users,
  Layers,
  Mail,
  FileText,
  Globe,
  Shield,
  Settings,
  ChevronRight,
  Search,
  ArrowUp,
  Check,
  Loader2,
  Circle,
  Plus,
  Zap,
  Ban,
  RefreshCw,
} from "lucide-react";
import { MOCK_ITEMS, MOCK_CRITERIA, MOCK_LOG_ENTRIES, PIPELINE_STAGES } from "../mockData";
import type { MockItem } from "../mockData";

/*
 * Mutation A2: "Bottom Bar"
 *
 * Bulk actions live in a persistent bottom bar instead of
 * the results header. The results panel header becomes a
 * pure info strip. Actions float at the bottom with counts
 * and a teal CTA. Feels more like Linear / Notion.
 */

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

const ExpandedRow = ({ item }: { item: MockItem }) => (
  <motion.tr
    initial={{ height: 0, opacity: 0 }}
    animate={{ height: "auto", opacity: 1 }}
    exit={{ height: 0, opacity: 0 }}
  >
    <td colSpan={6} style={{ padding: 0 }}>
      <div
        style={{
          background: "#0f0f11",
          borderBottom: `1px solid ${TEAL_DIM}`,
          borderTop: `1px solid ${TEAL_DIM}`,
          display: "grid",
          fontSize: 13,
          gap: "8px 32px",
          gridTemplateColumns: "1fr 1fr",
          padding: "16px 20px",
        }}
      >
        <div>
          <span style={{ color: "#52525b" }}>Description</span>
          <p style={{ color: "#a1a1aa", margin: "2px 0 0" }}>{item.description}</p>
        </div>
        <div>
          <span style={{ color: "#52525b" }}>CEO</span>
          <p style={{ color: "#fafafa", margin: "2px 0 0" }}>{item.ceo}</p>
        </div>
        <div>
          <span style={{ color: "#52525b" }}>Website</span>
          <p style={{ color: TEAL, margin: "2px 0 0" }}>{item.website}</p>
        </div>
        <div>
          <span style={{ color: "#52525b" }}>Email</span>
          <p style={{ color: item.email ? "#fafafa" : "#52525b", margin: "2px 0 0" }}>
            {item.email ?? "Not enriched"}
            {item.emailSource && <SourceTag source="apollo" />}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, gridColumn: "1 / -1", marginTop: 8 }}>
          <button
            type="button"
            style={{
              alignItems: "center",
              background: "transparent",
              border: `1px solid ${TEAL}`,
              borderRadius: 6,
              color: TEAL,
              cursor: "pointer",
              display: "flex",
              fontSize: 12,
              fontWeight: 500,
              gap: 4,
              padding: "6px 14px",
            }}
          >
            <Zap size={12} /> Enrich
          </button>
          <button
            type="button"
            style={{
              alignItems: "center",
              background: "transparent",
              border: "1px solid #3f3f46",
              borderRadius: 6,
              color: "#a1a1aa",
              cursor: "pointer",
              display: "flex",
              fontSize: 12,
              fontWeight: 500,
              gap: 4,
              padding: "6px 14px",
            }}
          >
            <Plus size={12} /> Assign to List
          </button>
          <button
            type="button"
            style={{
              alignItems: "center",
              background: "transparent",
              border: "1px solid #3f3f4640",
              borderRadius: 6,
              color: "#52525b",
              cursor: "pointer",
              display: "flex",
              fontSize: 12,
              fontWeight: 500,
              gap: 4,
              padding: "6px 14px",
            }}
          >
            <Ban size={12} /> Block
          </button>
        </div>
      </div>
    </td>
  </motion.tr>
);

export const MutationA2BottomBar = () => {
  const [expanded, setExpanded] = useState<number | null>(null);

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
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 4 }}>
              You
            </div>
            <div style={{ color: "#fafafa", fontSize: 14, lineHeight: 1.6 }}>
              Find AI-first healthcare startups founded after 2022 that have raised Series A or B
              funding
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 8 }}>
              Criteria
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {MOCK_CRITERIA.map((c) => (
                <div
                  key={c}
                  style={{
                    alignItems: "center",
                    color: "#a1a1aa",
                    display: "flex",
                    fontSize: 13,
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      alignItems: "center",
                      background: TEAL_DIM,
                      border: `1px solid ${TEAL}`,
                      borderRadius: 4,
                      display: "flex",
                      height: 16,
                      justifyContent: "center",
                      width: 16,
                    }}
                  >
                    <Check size={10} color={TEAL} strokeWidth={2.5} />
                  </div>
                  {c}
                </div>
              ))}
              <button
                type="button"
                style={{
                  alignItems: "center",
                  background: "none",
                  border: "none",
                  color: "#52525b",
                  cursor: "pointer",
                  display: "flex",
                  fontSize: 12,
                  gap: 4,
                  marginTop: 2,
                  padding: 0,
                }}
              >
                <Plus size={12} /> Add criterion
              </button>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 8 }}>
              Search Progress
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {MOCK_LOG_ENTRIES.map((entry) => {
                const statusColorMap = {
                  active: "#fafafa",
                  done: "#71717a",
                  pending: "#3f3f46",
                } as const;
                return (
                  <div
                    key={entry.text}
                    style={{
                      alignItems: "center",
                      color: statusColorMap[entry.status],
                      display: "flex",
                      fontSize: 13,
                      gap: 8,
                    }}
                  >
                    {entry.status === "done" && <Check size={12} color={TEAL} />}
                    {entry.status === "active" && (
                      <Loader2
                        size={12}
                        color={TEAL}
                        style={{ animation: "spin 1s linear infinite" }}
                      />
                    )}
                    {entry.status === "pending" && <Circle size={12} color="#3f3f46" />}
                    {entry.text}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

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

        <Stepper current={3} />
      </div>

      {/* Results Panel — 60% */}
      <div style={{ display: "flex", flex: 1, flexDirection: "column", overflow: "hidden" }}>
        {/* Clean header — info only, no buttons */}
        <div
          style={{
            alignItems: "center",
            borderBottom: "1px solid #1e1e21",
            display: "flex",
            padding: "16px 20px",
          }}
        >
          <span style={{ color: "#fafafa", fontSize: 14, fontWeight: 600 }}>8 companies found</span>
          <span style={{ color: "#52525b", fontSize: 12, marginLeft: 8 }}>
            3 enriched via Apollo
          </span>
        </div>

        {/* Scrollable table */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          <table style={{ borderCollapse: "collapse", fontSize: 13, width: "100%" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #1e1e21" }}>
                {["Company", "Funding", "HQ", "Employees", "Founded", ""].map((h) => (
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
              <AnimatePresence>
                {MOCK_ITEMS.map((item, i) => (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06, duration: 0.25 }}
                    onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                    style={{
                      background: expanded === item.id ? "#0f0f11" : "transparent",
                      borderBottom: "1px solid #1e1e21",
                      cursor: "pointer",
                    }}
                    whileHover={{ backgroundColor: "#111113" }}
                  >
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
                      <SourceTag source="exa" />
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
                      <SourceTag source="exa" />
                    </td>
                    <td
                      style={{
                        color: "#71717a",
                        fontFamily: "var(--font-mono)",
                        padding: "12px 16px",
                      }}
                    >
                      {item.founded}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <ChevronRight
                        size={14}
                        color="#52525b"
                        style={{
                          transform: expanded === item.id ? "rotate(90deg)" : "none",
                          transition: "transform 0.2s",
                        }}
                      />
                    </td>
                  </motion.tr>
                ))}
                {expanded !== null &&
                  (() => {
                    const found = MOCK_ITEMS.find((i) => i.id === expanded);
                    return found ? <ExpandedRow key={`expanded-${expanded}`} item={found} /> : null;
                  })()}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {/* Bottom action bar */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.3, ease: "easeOut" }}
          style={{
            alignItems: "center",
            background: "#0c0c0e",
            borderTop: "1px solid #1e1e21",
            display: "flex",
            justifyContent: "space-between",
            padding: "12px 20px",
          }}
        >
          <div style={{ color: "#52525b", fontSize: 12 }}>
            8 companies · 3 with email · 5 ready to enrich
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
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
                padding: "8px 16px",
              }}
            >
              <Plus size={12} /> Assign All to List
            </button>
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
                padding: "8px 16px",
              }}
            >
              <Zap size={12} /> Enrich 5
            </button>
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
                padding: "8px 16px",
              }}
            >
              <RefreshCw size={12} /> Schedule
            </button>
          </div>
        </motion.div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};
