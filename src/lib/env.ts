import { z } from "zod";

// Render injects RENDER_EXTERNAL_URL automatically on every service, so we
// can derive the OAuth redirect URI without a manual dashboard env var.
// Falls back to localhost for local dev.
const defaultRedirectUri = process.env.RENDER_EXTERNAL_URL
  ? `${process.env.RENDER_EXTERNAL_URL}/api/auth/apollo/callback`
  : "http://localhost:3000/api/auth/apollo/callback";

const EnvSchema = z.object({
  APOLLO_API_KEY: z.string().min(1, "APOLLO_API_KEY is required"),
  APOLLO_DISABLED: z
    .string()
    .optional()
    .transform((v) => v === "true" || v === "1"),
  APOLLO_OAUTH_REDIRECT_URI: z.string().url().default(defaultRedirectUri),
  APP_PASSWORD: z.string().optional(),
  SYNC_INTERVAL_MS: z.coerce.number().int().positive().default(60_000),
});

export const env = EnvSchema.parse(process.env);
