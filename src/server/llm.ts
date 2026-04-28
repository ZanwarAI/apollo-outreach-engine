import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { validateClaudeToken } from "@/lib/llm/client";
import {
  deleteClaudeCredential,
  getClaudeCredential,
  markValidationResult,
  maskToken,
  setClaudeCredential,
} from "@/lib/llm/credentials";

const tokenSchema = z.object({
  token: z
    .string()
    .transform((raw) => raw.replaceAll(/\s+/g, ""))
    .pipe(
      z
        .string()
        .min(1, "Token is required")
        .startsWith("sk-ant-oat01-", "Token must start with sk-ant-oat01-"),
    ),
});

export interface LlmStatus {
  lastValidatedAt: string | null;
  maskedToken: string | null;
  status: "valid" | "invalid" | "unvalidated" | "not_configured";
  validationError?: string | null;
}

const statusFromCred = (validationError: string | null): LlmStatus => {
  const cred = getClaudeCredential();
  if (!cred) {
    return { lastValidatedAt: null, maskedToken: null, status: "not_configured", validationError };
  }
  return {
    lastValidatedAt: cred.last_validated_at,
    maskedToken: maskToken(cred.value),
    status: cred.validation_status,
    validationError,
  };
};

const runValidation = async (): Promise<string | null> => {
  try {
    await validateClaudeToken();
    markValidationResult(true);
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[llm.validation] probe failed:", message);
    markValidationResult(false);
    return message;
  }
};

export const fetchLlmStatus = createServerFn({ method: "GET" }).handler(
  (): LlmStatus => statusFromCred(null),
);

export const saveLlmToken = createServerFn({ method: "POST" })
  .inputValidator(tokenSchema)
  .handler(({ data }): LlmStatus => {
    setClaudeCredential(data.token);
    return statusFromCred(null);
  });

export const rotateLlmToken = createServerFn({ method: "POST" }).handler((): LlmStatus => {
  deleteClaudeCredential();
  return { lastValidatedAt: null, maskedToken: null, status: "not_configured" };
});

export const testLlmToken = createServerFn({ method: "POST" }).handler(
  async (): Promise<LlmStatus> => {
    const validationError = await runValidation();
    return statusFromCred(validationError);
  },
);
