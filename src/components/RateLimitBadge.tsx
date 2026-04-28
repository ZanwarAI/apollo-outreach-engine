import { useQuery } from "@tanstack/react-query";
import { apolloRateQueryOptions } from "@/lib/query-options";

interface WindowCellProps {
  label: string;
  remaining: number;
  limit: number;
}

type Tone = "ok" | "warn" | "danger" | "idle";

const tone = (remaining: number, limit: number): Tone => {
  if (limit === 0) {
    return "idle";
  }
  const ratio = remaining / limit;
  if (ratio < 0.02) {
    return "danger";
  }
  if (ratio < 0.1) {
    return "warn";
  }
  return "ok";
};

const TONE_COLOR: Record<Tone, string> = {
  danger: "var(--danger)",
  idle: "var(--text-dim)",
  ok: "var(--accent)",
  warn: "#e0a030",
};

const WindowCell = ({ label, remaining, limit }: WindowCellProps) => {
  const t = tone(remaining, limit);
  const color = TONE_COLOR[t];
  const text = limit === 0 ? "—" : `${remaining}/${limit}`;
  return (
    <div className="flex items-center gap-1">
      <span
        className="font-mono text-[10px] uppercase tracking-wider"
        style={{ color: "var(--text-dim)" }}
      >
        {label}
      </span>
      <span className="font-mono font-semibold text-xs" style={{ color }}>
        {text}
      </span>
    </div>
  );
};

export const RateLimitBadge = () => {
  const { data } = useQuery(apolloRateQueryOptions);
  const snapshot = data?.rate ?? null;

  if (!snapshot) {
    return (
      <div
        className="flex items-center gap-2 rounded-full px-3 py-1 text-[10px]"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          color: "var(--text-dim)",
        }}
      >
        apollo rate: idle
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-3 rounded-full px-3 py-1"
      style={{
        background: "var(--bg-elevated)",
        border: "1px solid var(--border)",
      }}
    >
      <WindowCell label="min" limit={snapshot.minute.limit} remaining={snapshot.minute.remaining} />
      <WindowCell label="hr" limit={snapshot.hourly.limit} remaining={snapshot.hourly.remaining} />
      <WindowCell label="day" limit={snapshot.daily.limit} remaining={snapshot.daily.remaining} />
    </div>
  );
};
