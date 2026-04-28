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
  Check,
  RefreshCw,
  Clock,
  Bell,
  Pause,
  Play,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { MOCK_CRITERIA, PIPELINE_STAGES } from "../mockData";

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

const FREQUENCIES = ["Every 3 days", "Weekly", "Bi-weekly", "Monthly"];

const ACTIVE_SCHEDULES = [
  {
    frequency: "Weekly",
    id: 1,
    lastRun: "2 days ago",
    list: "Healthcare AI",
    newResults: 3,
    nextRun: "in 5 days",
    query: "AI-first healthcare startups, Series A/B, founded after 2022",
    status: "active" as const,
  },
  {
    frequency: "Bi-weekly",
    id: 2,
    lastRun: "1 week ago",
    list: "Gulf Sovereign Funds",
    newResults: 0,
    nextRun: "in 1 week",
    query: "Gulf sovereign funds investing in health AI",
    status: "active" as const,
  },
  {
    frequency: "Every 3 days",
    id: 3,
    lastRun: "Yesterday",
    list: "YC W2026",
    newResults: 1,
    nextRun: "in 2 days",
    query: "YC W2026 healthcare companies",
    status: "paused" as const,
  },
];

export const VariantASchedule = () => {
  const [selectedFreq, setSelectedFreq] = useState("Weekly");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [autoEnrich, setAutoEnrich] = useState(false);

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
              Completed
            </div>
            {[
              "3 criteria verified",
              "8 companies found",
              "3 enriched with email",
              "8 assigned to Healthcare AI",
            ].map((line) => (
              <div
                key={line}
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
                {line}
              </div>
            ))}
          </div>

          {/* Schedule setup card */}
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
                marginBottom: 12,
                textTransform: "uppercase",
              }}
            >
              Set Up Schedule
            </div>
            <div style={{ color: "#a1a1aa", fontSize: 13, lineHeight: 1.6, marginBottom: 16 }}>
              Exa will re-run this search on a schedule and surface new results.
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 8 }}>
                Frequency
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {FREQUENCIES.map((f) => (
                  <button
                    type="button"
                    key={f}
                    onClick={() => setSelectedFreq(f)}
                    style={{
                      background: selectedFreq === f ? TEAL_DIM : "transparent",
                      border: selectedFreq === f ? `1px solid ${TEAL}` : "1px solid #27272a",
                      borderRadius: 6,
                      color: selectedFreq === f ? TEAL : "#71717a",
                      cursor: "pointer",
                      fontSize: 12,
                      padding: "6px 12px",
                      transition: "all 0.15s",
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ color: "#52525b", fontSize: 11, fontWeight: 500, marginBottom: 8 }}>
                Criteria
              </div>
              {MOCK_CRITERIA.map((c) => (
                <div
                  key={c}
                  style={{
                    borderLeft: `2px solid ${TEAL}40`,
                    color: "#71717a",
                    fontSize: 12,
                    marginBottom: 4,
                    paddingLeft: 8,
                  }}
                >
                  {c}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <label
                style={{
                  alignItems: "center",
                  color: "#a1a1aa",
                  cursor: "pointer",
                  display: "flex",
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  onClick={() => setNotifyEmail(!notifyEmail)}
                  style={{
                    alignItems: "center",
                    background: notifyEmail ? TEAL_DIM : "transparent",
                    border: notifyEmail ? `1px solid ${TEAL}` : "1px solid #3f3f46",
                    borderRadius: 4,
                    cursor: "pointer",
                    display: "flex",
                    height: 16,
                    justifyContent: "center",
                    padding: 0,
                    width: 16,
                  }}
                >
                  {notifyEmail && <Check size={10} color={TEAL} strokeWidth={2.5} />}
                </button>
                <Bell size={14} color="#52525b" />
                Email me when new results found
              </label>
              <label
                style={{
                  alignItems: "center",
                  color: "#a1a1aa",
                  cursor: "pointer",
                  display: "flex",
                  fontSize: 13,
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  onClick={() => setAutoEnrich(!autoEnrich)}
                  style={{
                    alignItems: "center",
                    background: autoEnrich ? TEAL_DIM : "transparent",
                    border: autoEnrich ? `1px solid ${TEAL}` : "1px solid #3f3f46",
                    borderRadius: 4,
                    cursor: "pointer",
                    display: "flex",
                    height: 16,
                    justifyContent: "center",
                    padding: 0,
                    width: 16,
                  }}
                >
                  {autoEnrich && <Check size={10} color={TEAL} strokeWidth={2.5} />}
                </button>
                <RefreshCw size={14} color="#52525b" />
                Auto-enrich new results via Apollo
              </label>
            </div>

            <button
              type="button"
              style={{
                alignItems: "center",
                background: TEAL,
                border: "none",
                borderRadius: 8,
                color: "#09090b",
                cursor: "pointer",
                display: "flex",
                fontSize: 13,
                fontWeight: 600,
                gap: 6,
                justifyContent: "center",
                marginTop: 16,
                padding: "10px 0",
                width: "100%",
              }}
            >
              <RefreshCw size={14} />
              Activate Schedule
            </button>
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
            <span style={{ color: "#52525b", flex: 1, fontSize: 13 }}>Start a new search...</span>
            <ArrowUp size={14} color="#52525b" />
          </div>
        </div>

        <Stepper current={4} />
      </div>

      {/* Right Panel — Active Schedules */}
      <div style={{ display: "flex", flex: 1, flexDirection: "column", overflow: "hidden" }}>
        <div
          style={{
            alignItems: "center",
            borderBottom: "1px solid #1e1e21",
            display: "flex",
            justifyContent: "space-between",
            padding: "16px 20px",
          }}
        >
          <div>
            <span style={{ color: "#fafafa", fontSize: 14, fontWeight: 600 }}>
              Active Schedules
            </span>
            <span style={{ color: "#52525b", fontSize: 12, marginLeft: 8 }}>
              {ACTIVE_SCHEDULES.filter((s) => s.status === "active").length} running
            </span>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {ACTIVE_SCHEDULES.map((schedule) => (
              <div
                key={schedule.id}
                style={{
                  background: "#111113",
                  border: "1px solid #1e1e21",
                  borderRadius: 8,
                  cursor: "pointer",
                  padding: 16,
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#27272a")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#1e1e21")}
              >
                <div
                  style={{
                    alignItems: "flex-start",
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 10,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        color: "#fafafa",
                        fontSize: 13,
                        fontWeight: 500,
                        lineHeight: 1.5,
                        marginBottom: 4,
                      }}
                    >
                      {schedule.query}
                    </div>
                    <div style={{ color: "#52525b", fontSize: 12 }}>→ {schedule.list}</div>
                  </div>
                  <div
                    style={{
                      background: schedule.status === "active" ? TEAL_DIM : "#27272a40",
                      borderRadius: 4,
                      color: schedule.status === "active" ? TEAL : "#52525b",
                      fontSize: 10,
                      fontWeight: 600,
                      letterSpacing: "0.05em",
                      padding: "2px 8px",
                      textTransform: "uppercase",
                    }}
                  >
                    {schedule.status}
                  </div>
                </div>

                <div
                  style={{
                    color: "#52525b",
                    display: "flex",
                    fontSize: 12,
                    gap: 16,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ alignItems: "center", display: "flex", gap: 4 }}>
                    <RefreshCw size={11} />
                    {schedule.frequency}
                  </div>
                  <div style={{ alignItems: "center", display: "flex", gap: 4 }}>
                    <Clock size={11} />
                    Last: {schedule.lastRun}
                  </div>
                  <div style={{ alignItems: "center", display: "flex", gap: 4 }}>
                    <Clock size={11} />
                    Next: {schedule.nextRun}
                  </div>
                </div>

                {schedule.newResults > 0 && (
                  <div
                    style={{
                      alignItems: "center",
                      background: TEAL_DIM,
                      borderRadius: 4,
                      color: TEAL,
                      display: "inline-flex",
                      fontSize: 12,
                      fontWeight: 500,
                      gap: 4,
                      marginBottom: 12,
                      padding: "4px 10px",
                    }}
                  >
                    {schedule.newResults} new result{schedule.newResults > 1 ? "s" : ""} since last
                    check
                  </div>
                )}

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    style={{
                      alignItems: "center",
                      background: "transparent",
                      border: "1px solid #27272a",
                      borderRadius: 4,
                      color: "#71717a",
                      cursor: "pointer",
                      display: "flex",
                      fontSize: 11,
                      gap: 4,
                      padding: "5px 10px",
                    }}
                  >
                    {schedule.status === "active" ? <Pause size={10} /> : <Play size={10} />}
                    {schedule.status === "active" ? "Pause" : "Resume"}
                  </button>
                  <button
                    type="button"
                    style={{
                      alignItems: "center",
                      background: "transparent",
                      border: "1px solid #27272a",
                      borderRadius: 4,
                      color: "#71717a",
                      cursor: "pointer",
                      display: "flex",
                      fontSize: 11,
                      gap: 4,
                      padding: "5px 10px",
                    }}
                  >
                    <ChevronRight size={10} />
                    View Results
                  </button>
                  <button
                    type="button"
                    style={{
                      alignItems: "center",
                      background: "transparent",
                      border: "1px solid #27272a40",
                      borderRadius: 4,
                      color: "#3f3f46",
                      cursor: "pointer",
                      display: "flex",
                      fontSize: 11,
                      gap: 4,
                      padding: "5px 10px",
                    }}
                  >
                    <Trash2 size={10} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
