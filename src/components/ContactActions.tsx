import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { enrichContact } from "@/server/enrich";
import { enrollInSequence } from "@/server/enroll";
import { Sparkles, Loader2, CheckCircle, ListPlus, ChevronDown } from "lucide-react";

const SEQUENCE_KEYS = [
  { key: "cold_outreach", label: "Cold Outreach" },
  { key: "warm_outreach", label: "Warm Outreach" },
  { key: "academic", label: "Academic" },
  { key: "yale_alumni", label: "Yale Alumni" },
  { key: "policy_outreach", label: "Policy Outreach" },
];

export const ContactEnrichButton = ({ contactId }: { contactId: number }) => {
  const queryClient = useQueryClient();
  const [result, setResult] = useState<{ message: string; success: boolean } | null>(null);

  const mutation = useMutation({
    mutationFn: () => enrichContact({ data: contactId }),
    onSuccess: (res) => {
      if (res.success) {
        setResult({ message: res.email ? `Found: ${res.email}` : "Enriched", success: true });
        queryClient.invalidateQueries();
      } else {
        setResult({ message: res.error ?? "Failed", success: false });
      }
    },
  });

  if (result?.success) {
    return (
      <span
        className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold"
        style={{ background: "var(--success-soft)", color: "var(--success)" }}
      >
        <CheckCircle size={14} strokeWidth={2.5} />
        {result.message}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
        className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
        style={{
          background: mutation.isPending ? "var(--bg-elevated)" : "var(--warning-soft)",
          border: "1px solid var(--border)",
          color: mutation.isPending ? "var(--text-dim)" : "var(--warning)",
          cursor: mutation.isPending ? "not-allowed" : "pointer",
        }}
      >
        {mutation.isPending ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Sparkles size={14} strokeWidth={2.2} />
        )}
        Enrich Contact
      </button>
      {result && !result.success && (
        <span className="text-xs" style={{ color: "var(--danger)" }}>
          {result.message}
        </span>
      )}
    </div>
  );
};

export const ContactEnrollDropdown = ({ contactId }: { contactId: number }) => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ message: string; success: boolean } | null>(null);

  const mutation = useMutation({
    mutationFn: (sequenceKey: string) => enrollInSequence({ data: { contactId, sequenceKey } }),
    onSuccess: (res) => {
      if (res.success) {
        setResult({ message: "Enrolled", success: true });
        queryClient.invalidateQueries();
      } else {
        setResult({ message: res.error ?? "Failed", success: false });
      }
    },
  });

  if (result?.success) {
    return (
      <span
        className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold"
        style={{ background: "var(--success-soft)", color: "var(--success)" }}
      >
        <CheckCircle size={14} strokeWidth={2.5} />
        Enrolled
      </span>
    );
  }

  const handleEnroll = (seqKey: string) => {
    setOpen(false);
    mutation.mutate(seqKey);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        disabled={mutation.isPending}
        className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
        style={{
          background: mutation.isPending ? "var(--bg-elevated)" : "var(--accent-soft)",
          border: "1px solid var(--border)",
          color: mutation.isPending ? "var(--text-dim)" : "var(--accent)",
          cursor: mutation.isPending ? "not-allowed" : "pointer",
        }}
      >
        {mutation.isPending ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <ListPlus size={14} strokeWidth={2.2} />
        )}
        Enroll in Sequence
        <ChevronDown size={12} />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-1 z-50 rounded-md py-1 shadow-lg"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            minWidth: 180,
          }}
        >
          {SEQUENCE_KEYS.map((s) => (
            <button
              type="button"
              key={s.key}
              onClick={() => handleEnroll(s.key)}
              className="block w-full text-left px-3 py-2 text-xs transition-colors"
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-secondary)",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
      {result && !result.success && (
        <span className="mt-1 text-xs" style={{ color: "var(--danger)" }}>
          {result.message}
        </span>
      )}
    </div>
  );
};
