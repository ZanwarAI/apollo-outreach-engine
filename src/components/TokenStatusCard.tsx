import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldQuestion,
} from "lucide-react";
import { llmStatusQueryOptions } from "@/lib/query-options";
import { rotateLlmToken, testLlmToken } from "@/server/llm";
import type { LlmStatus } from "@/server/llm";

interface Props {
  status: LlmStatus;
}

const formatLastValidated = (iso: string | null): string => {
  if (!iso) {
    return "never";
  }
  const date = new Date(`${iso}Z`);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
};

const statusVisual = (status: LlmStatus["status"]) => {
  if (status === "valid") {
    return {
      bg: "var(--success-soft)",
      color: "var(--success)",
      icon: <CheckCircle size={11} strokeWidth={2.5} />,
      label: "Connected",
    };
  }
  if (status === "invalid") {
    return {
      bg: "var(--danger-soft)",
      color: "var(--danger)",
      icon: <ShieldAlert size={11} strokeWidth={2.5} />,
      label: "Token invalid",
    };
  }
  if (status === "unvalidated") {
    return {
      bg: "var(--warning-soft, rgba(234, 179, 8, 0.12))",
      color: "var(--warning, #eab308)",
      icon: <ShieldQuestion size={11} strokeWidth={2.5} />,
      label: "Unvalidated",
    };
  }
  return {
    bg: "var(--bg-elevated)",
    color: "var(--text-muted)",
    icon: <AlertCircle size={11} strokeWidth={2.5} />,
    label: "Not configured",
  };
};

export const TokenStatusCard = ({ status }: Props) => {
  const queryClient = useQueryClient();
  const [confirmingRotate, setConfirmingRotate] = useState(false);

  const testMutation = useMutation({
    mutationFn: () => testLlmToken(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: llmStatusQueryOptions.queryKey });
    },
  });

  const rotateMutation = useMutation({
    mutationFn: () => rotateLlmToken(),
    onSuccess: () => {
      setConfirmingRotate(false);
      void queryClient.invalidateQueries({ queryKey: llmStatusQueryOptions.queryKey });
    },
  });

  const visual = statusVisual(status.status);
  const isConfigured = status.status !== "not_configured";
  const isPending = testMutation.isPending || rotateMutation.isPending;

  return (
    <div
      className="rounded-lg p-5"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div className="mb-4 flex items-center gap-2">
        <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>
          Claude Token Status
        </h2>
        <span
          className="ml-auto flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[11px]"
          style={{ background: visual.bg, color: visual.color }}
        >
          {visual.icon}
          {visual.label}
        </span>
      </div>

      {isConfigured ? (
        <>
          <div
            className="mb-3 rounded-md px-3 py-2 font-mono text-sm"
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              color: "var(--text-secondary)",
            }}
          >
            {status.maskedToken}
          </div>

          <div
            className="mb-4 flex items-center gap-2 text-sm"
            style={{ color: "var(--text-muted)" }}
          >
            <Clock size={13} strokeWidth={2} />
            <span>Last validated: {formatLastValidated(status.lastValidatedAt)}</span>
          </div>

          {confirmingRotate ? (
            <div
              className="rounded-md p-3"
              style={{
                background: "var(--danger-soft)",
                border: "1px solid var(--danger)40",
              }}
            >
              <p className="mb-3 text-sm" style={{ color: "var(--danger)" }}>
                Wipe the current token? You&apos;ll need to paste a fresh one to reconnect.
              </p>
              <div className="flex gap-2">
                <button
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold text-sm disabled:opacity-60"
                  disabled={isPending}
                  onClick={() => rotateMutation.mutate()}
                  style={{ background: "var(--danger)", color: "#09090b" }}
                  type="button"
                >
                  {rotateMutation.isPending ? (
                    <Loader2 className="animate-spin" size={13} strokeWidth={2.4} />
                  ) : null}
                  Wipe token
                </button>
                <button
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium text-sm"
                  disabled={isPending}
                  onClick={() => setConfirmingRotate(false)}
                  style={{
                    background: "transparent",
                    border: "1px solid var(--border)",
                    color: "var(--text-primary)",
                  }}
                  type="button"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium text-sm disabled:opacity-60"
                disabled={isPending}
                onClick={() => testMutation.mutate()}
                style={{
                  background: "transparent",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
                type="button"
              >
                {testMutation.isPending ? (
                  <Loader2 className="animate-spin" size={13} strokeWidth={2.4} />
                ) : (
                  <RefreshCw size={13} strokeWidth={2.2} />
                )}
                Test
              </button>
              <button
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium text-sm disabled:opacity-60"
                disabled={isPending}
                onClick={() => setConfirmingRotate(true)}
                style={{
                  background: "transparent",
                  border: "1px solid var(--danger)40",
                  color: "var(--danger)",
                }}
                type="button"
              >
                Rotate Token
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No Claude token configured yet. Paste one below to enable LLM-powered search structuring.
        </p>
      )}
    </div>
  );
};
