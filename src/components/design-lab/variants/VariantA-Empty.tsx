import { useState } from "react";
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
  Clock,
  Sparkles,
} from "lucide-react";

/*
 * Variant A — Empty State
 *
 * What you see when you first open the app. No query yet.
 * Centered input with a prompt. Recent searches below.
 * Right panel shows a placeholder/empty state.
 */

const TEAL = "#14b8a6";
const TEAL_DIM = "#14b8a620";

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

const RECENT_SEARCHES = [
  { count: 15, query: "YC W2026 healthcare startups", time: "2 hours ago" },
  { count: 8, query: "Gulf sovereign funds investing in health AI", time: "Yesterday" },
  { count: 22, query: "Series A biotech companies in Boston", time: "3 days ago" },
];

export const VariantAEmpty = () => (
  <div style={{ background: "#09090b", display: "flex", height: "100%" }}>
    <SidebarRail />

    {/* Full-width content — no split yet */}
    <div
      style={{
        alignItems: "center",
        display: "flex",
        flex: 1,
        flexDirection: "column",
        justifyContent: "center",
        padding: "0 40px",
      }}
    >
      {/* Centered prompt area */}
      <div style={{ marginBottom: 48, maxWidth: 560, width: "100%" }}>
        <div style={{ marginBottom: 32, textAlign: "center" }}>
          <Sparkles size={20} color={TEAL} style={{ marginBottom: 12 }} />
          <h1 style={{ color: "#fafafa", fontSize: 20, fontWeight: 600, margin: "0 0 6px" }}>
            What would you like to find?
          </h1>
          <p style={{ color: "#52525b", fontSize: 13, margin: 0 }}>
            Describe companies or people. Exa searches the web and verifies results.
          </p>
        </div>

        {/* Search input */}
        <div
          style={{
            alignItems: "center",
            background: "#111113",
            border: "1px solid #27272a",
            borderRadius: 10,
            display: "flex",
            gap: 10,
            marginBottom: 32,
            padding: "14px 18px",
          }}
        >
          <Search size={16} color="#52525b" />
          <span style={{ color: "#3f3f46", flex: 1, fontSize: 14 }}>
            AI healthcare startups, Series A biotech in Boston, YC W2026...
          </span>
          <div
            style={{
              alignItems: "center",
              background: "#1e1e21",
              borderRadius: 6,
              display: "flex",
              height: 28,
              justifyContent: "center",
              width: 28,
            }}
          >
            <ArrowUp size={14} color="#52525b" />
          </div>
        </div>

        {/* Recent searches */}
        <div>
          <div
            style={{
              color: "#52525b",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.05em",
              marginBottom: 10,
              textTransform: "uppercase",
            }}
          >
            Recent
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {RECENT_SEARCHES.map((s) => (
              <div
                key={s.query}
                style={{
                  alignItems: "center",
                  borderRadius: 6,
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "10px 12px",
                  transition: "background 0.1s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#111113")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ alignItems: "center", display: "flex", gap: 10 }}>
                  <Clock size={13} color="#3f3f46" />
                  <span style={{ color: "#a1a1aa", fontSize: 13 }}>{s.query}</span>
                </div>
                <div style={{ alignItems: "center", display: "flex", gap: 12 }}>
                  <span style={{ color: "#3f3f46", fontSize: 11 }}>{s.count} results</span>
                  <span style={{ color: "#3f3f46", fontSize: 11 }}>{s.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);
