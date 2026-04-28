import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseMutationResult } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { saveLlmToken, testLlmToken } from "@/server/llm";
import type { LlmStatus } from "@/server/llm";
import { llmStatusQueryOptions } from "@/lib/query-options";

const humanizeError = (raw: string): string => {
  const trimmed = raw.trim();
  if (trimmed.startsWith("<") || /<!doctype/i.test(trimmed) || /<html/i.test(trimmed)) {
    return "Server returned an error page (likely a proxy timeout). If you just saved, the token was stored — click Retry validation.";
  }
  return trimmed;
};

type ValidateMutation = UseMutationResult<LlmStatus, Error, void, unknown>;

const ValidationFeedback = ({
  saved,
  validateMutation,
  onRetry,
}: {
  saved: boolean;
  validateMutation: ValidateMutation;
  onRetry: () => void;
}) => {
  if (!saved) {
    return null;
  }
  const isValidating = validateMutation.isPending;
  const isValid = validateMutation.data?.status === "valid";
  const isInvalid = validateMutation.data?.status === "invalid";
  const validationErrorDetail = validateMutation.data?.validationError ?? null;
  const hasError = validateMutation.error instanceof Error;

  return (
    <>
      {isValidating ? (
        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-muted)" }}>
          <Loader2 className="animate-spin" size={14} strokeWidth={2.4} />
          <span>Token saved. Validating…</span>
        </div>
      ) : null}

      {isValid ? (
        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--success)" }}>
          <CheckCircle2 size={14} strokeWidth={2.2} />
          <span>Token saved and validated.</span>
        </div>
      ) : null}

      {isInvalid ? (
        <div className="flex items-start gap-2 text-sm" style={{ color: "var(--danger)" }}>
          <AlertCircle className="mt-0.5 shrink-0" size={14} strokeWidth={2.2} />
          <div>
            <div>Saved, but validation failed. Re-check the token and try again.</div>
            {validationErrorDetail ? (
              <div
                className="mt-1 font-mono text-xs"
                style={{ color: "var(--text-muted)", wordBreak: "break-word" }}
              >
                {validationErrorDetail}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {!isValidating && (hasError || isInvalid) ? (
        <button
          className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition"
          onClick={onRetry}
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)",
          }}
          type="button"
        >
          Retry validation
        </button>
      ) : null}
    </>
  );
};

export const TokenPasteForm = () => {
  const [token, setToken] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const validateMutation = useMutation({
    mutationFn: () => testLlmToken(),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: llmStatusQueryOptions.queryKey });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (raw: string) => saveLlmToken({ data: { token: raw } }),
    onSuccess: () => {
      setToken("");
      void queryClient.invalidateQueries({ queryKey: llmStatusQueryOptions.queryKey });
      validateMutation.mutate();
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setClientError(null);
    const cleaned = token.replaceAll(/\s+/g, "");
    if (!cleaned) {
      setClientError("Paste a token to continue.");
      return;
    }
    if (!cleaned.startsWith("sk-ant-oat01-")) {
      setClientError("Token must start with sk-ant-oat01-.");
      return;
    }
    saveMutation.mutate(cleaned);
  };

  const saveError = saveMutation.error instanceof Error ? saveMutation.error.message : null;
  const validateError =
    validateMutation.error instanceof Error ? validateMutation.error.message : null;
  const rawError = clientError ?? saveError ?? validateError;
  const displayError = rawError ? humanizeError(rawError) : null;

  return (
    <form
      className="space-y-3 rounded-lg p-5"
      onSubmit={handleSubmit}
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div className="mb-3 flex items-center gap-2">
        <KeyRound size={16} strokeWidth={2.2} style={{ color: "var(--accent)" }} />
        <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>
          Paste Claude OAuth Token
        </h2>
      </div>

      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Run{" "}
        <code className="font-mono text-xs" style={{ color: "var(--accent)" }}>
          bun run setup:auth
        </code>{" "}
        locally to generate a token, then paste it below.
      </p>

      <label className="block">
        <span className="sr-only">Claude OAuth token</span>
        <input
          autoComplete="off"
          className="w-full rounded-md px-3 py-2 font-mono text-sm focus:outline-none"
          disabled={saveMutation.isPending}
          onChange={(e) => setToken(e.target.value)}
          placeholder="sk-ant-oat01-..."
          spellCheck={false}
          style={{
            background: "var(--bg-elevated)",
            border: `1px solid ${displayError ? "var(--danger)" : "var(--border)"}`,
            color: "var(--text-primary)",
          }}
          type="password"
          value={token}
        />
      </label>

      {displayError ? (
        <div className="flex items-start gap-2 text-sm" style={{ color: "var(--danger)" }}>
          <AlertCircle className="mt-0.5 shrink-0" size={14} strokeWidth={2.2} />
          <span>{displayError}</span>
        </div>
      ) : null}

      <ValidationFeedback
        onRetry={() => validateMutation.mutate()}
        saved={saveMutation.isSuccess}
        validateMutation={validateMutation}
      />

      <button
        className="inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 font-semibold text-sm transition disabled:opacity-60"
        disabled={saveMutation.isPending || !token.trim()}
        style={{ background: "var(--accent)", color: "#09090b" }}
        type="submit"
      >
        {saveMutation.isPending ? (
          <>
            <Loader2 className="animate-spin" size={14} strokeWidth={2.4} />
            Saving…
          </>
        ) : (
          "Save Token"
        )}
      </button>
    </form>
  );
};
