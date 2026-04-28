import { useMemo } from "react";
import ReactFlow, { Controls, Background } from "reactflow";
import type { Node, Edge, NodeTypes, EdgeTypes } from "reactflow";
import "reactflow/dist/style.css";
import type { Company, List } from "@/lib/types";

const nodeTypes: NodeTypes = {};
const edgeTypes: EdgeTypes = {};

const groupColors: Record<string, string> = {
  Academic: "#3b82f6",
  Biotech: "#22c55e",
  Conference: "#a855f7",
  Consulting: "#eab308",
  International: "#f97316",
  Policy: "#ec4899",
  Startups: "#06b6d4",
  VC: "#8b5cf6",
};

const COLS = 8;
const NODE_W = 180;
const NODE_H = 50;
const GAP_X = 220;
const GAP_Y = 80;

export const UniverseMap = ({ companies, lists }: { companies: Company[]; lists: List[] }) => {
  const listMap = useMemo(() => {
    const m = new Map<number, List>();
    for (const l of lists) {
      m.set(l.id, l);
    }
    return m;
  }, [lists]);

  const { nodes, edges } = useMemo(() => {
    const ns: Node[] = [];
    const es: Edge[] = [];

    for (const [i, co] of companies.entries()) {
      const list =
        co.list_id !== undefined && co.list_id !== null ? listMap.get(co.list_id) : undefined;
      const color = list?.color ?? (list?.group ? groupColors[list.group] : undefined) ?? "#71717a";

      const col = i % COLS;
      const row = Math.floor(i / COLS);

      ns.push({
        data: { label: co.name },
        id: String(co.id),
        position: { x: col * GAP_X, y: row * GAP_Y },
        style: {
          alignItems: "center",
          background: "var(--bg-card)",
          border: `1px solid ${color}`,
          borderRadius: 8,
          color: "var(--text-primary)",
          display: "flex",
          fontSize: 11,
          fontWeight: 500,
          height: NODE_H,
          justifyContent: "center",
          overflow: "hidden",
          padding: "4px 8px",
          textAlign: "center" as const,
          width: NODE_W,
        },
      });

      if (co.parent_vc_id !== undefined && co.parent_vc_id !== null) {
        es.push({
          id: `e-${co.parent_vc_id}-${co.id}`,
          source: String(co.parent_vc_id),
          target: String(co.id),
          type: "default",
        });
      }
    }

    return { edges: es, nodes: ns };
  }, [companies, listMap]);

  const groups = useMemo(() => {
    const seen = new Map<string, string>();
    for (const l of lists) {
      if (!seen.has(l.group)) {
        seen.set(l.group, l.color ?? groupColors[l.group] ?? "#71717a");
      }
    }
    return [...seen.entries()];
  }, [lists]);

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        {groups.map(([name, color]) => (
          <div key={name} className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
            <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {name}
            </span>
          </div>
        ))}
      </div>

      <div
        className="rounded-lg overflow-hidden"
        style={{
          background: "var(--bg-primary)",
          border: "1px solid var(--border-subtle)",
          height: 600,
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          minZoom={0.1}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
        >
          <Controls />
          <Background gap={24} size={1} color="var(--border-subtle)" />
        </ReactFlow>
      </div>

      <div className="mt-2 text-xs" style={{ color: "var(--text-dim)" }}>
        {companies.length} companies, {edges.length} portfolio relationships
      </div>
    </div>
  );
};
