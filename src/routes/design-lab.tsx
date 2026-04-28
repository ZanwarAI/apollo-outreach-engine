import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { VariantA } from "@/components/design-lab/variants/VariantA";
import { VariantAEmpty } from "@/components/design-lab/variants/VariantA-Empty";
import { VariantAActions } from "@/components/design-lab/variants/VariantA-Actions";
import { VariantASchedule } from "@/components/design-lab/variants/VariantA-Schedule";
import { MutationA2BottomBar } from "@/components/design-lab/variants/MutationA2-BottomBar";

const VIEWS = [
  { component: VariantA, group: "views", id: "results", label: "Results" },
  { component: VariantAEmpty, group: "views", id: "empty", label: "Empty" },
  { component: VariantAActions, group: "views", id: "actions", label: "Actions" },
  { component: VariantASchedule, group: "views", id: "schedule", label: "Schedule" },
] as const;

const MUTATIONS = [
  { component: MutationA2BottomBar, group: "mutations", id: "m2", label: "Bottom Bar" },
] as const;

const ALL = [...VIEWS, ...MUTATIONS];

const DesignLabPage = () => {
  const [active, setActive] = useState<string>("results");
  const match = ALL.find((v) => v.id === active);
  const ActiveVariant = match ? match.component : VIEWS[0].component;

  return (
    <div
      style={{
        background: "#09090b",
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--font-body)",
        inset: 0,
        position: "fixed",
        zIndex: 9999,
      }}
    >
      {/* Tab bar */}
      <div
        style={{
          alignItems: "center",
          background: "#0c0c0e",
          borderBottom: "1px solid #27272a",
          display: "flex",
          flexShrink: 0,
          gap: 6,
          padding: "10px 16px",
        }}
      >
        <span
          style={{
            color: "#52525b",
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.08em",
            marginRight: 12,
            textTransform: "uppercase",
          }}
        >
          Design Lab
        </span>

        {VIEWS.map((v) => (
          <button
            type="button"
            key={v.id}
            onClick={() => setActive(v.id)}
            style={{
              background: active === v.id ? "#14b8a6" : "#1a1a1d",
              border: "none",
              borderRadius: 6,
              color: active === v.id ? "#09090b" : "#a1a1aa",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 500,
              padding: "6px 14px",
              transition: "all 0.15s",
            }}
          >
            {v.label}
          </button>
        ))}

        <div style={{ background: "#27272a", height: 20, margin: "0 8px", width: 1 }} />

        {MUTATIONS.map((v) => (
          <button
            type="button"
            key={v.id}
            onClick={() => setActive(v.id)}
            style={{
              background: active === v.id ? "#14b8a6" : "#1a1a1d",
              border: "none",
              borderRadius: 6,
              color: active === v.id ? "#09090b" : "#a1a1aa",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 500,
              padding: "6px 14px",
              transition: "all 0.15s",
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflow: "hidden" }}>
        <ActiveVariant />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/design-lab")({
  component: DesignLabPage,
});
