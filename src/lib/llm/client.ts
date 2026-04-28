import { readFileSync } from "node:fs";
import path from "node:path";
import { query } from "@anthropic-ai/claude-agent-sdk";
import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { getAccessToken } from "@/lib/apollo/token";
import { getClaudeCredential, NoClaudeCredentialError } from "./credentials";

const AGENT_PROMPT_PATH = path.resolve(process.cwd(), "prompts", "agent.md");

let cachedPrompt: string | null = null;

const loadSystemPrompt = (): string => {
  if (cachedPrompt !== null) {
    return cachedPrompt;
  }
  cachedPrompt = readFileSync(AGENT_PROMPT_PATH, "utf-8");
  return cachedPrompt;
};

const buildSubprocessEnv = (claudeToken: string): NodeJS.ProcessEnv => {
  const env: NodeJS.ProcessEnv = { ...process.env, CLAUDE_CODE_OAUTH_TOKEN: claudeToken };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;
  delete env.ANTHROPIC_BASE_URL;
  delete env.CLAUDECODE;
  return env;
};

export interface RunAgentOptions {
  message: string;
  resumeSessionId?: string;
}

export const runAgent = ({
  message,
  resumeSessionId,
}: RunAgentOptions): AsyncIterable<SDKMessage> => {
  const cred = getClaudeCredential();
  if (!cred) {
    throw new NoClaudeCredentialError();
  }

  return (async function* agentIterator() {
    const apolloAccessToken = await getAccessToken();
    const stream = query({
      options: {
        allowDangerouslySkipPermissions: true,
        allowedTools: ["mcp__apollo__*", "WebFetch", "WebSearch"],
        effort: "medium",
        env: buildSubprocessEnv(cred.value),
        mcpServers: {
          apollo: {
            headers: { Authorization: `Bearer ${apolloAccessToken}` },
            type: "http",
            url: "https://mcp.apollo.io/mcp",
          },
        },
        model: "claude-sonnet-4-6",
        permissionMode: "bypassPermissions",
        ...(resumeSessionId ? { resume: resumeSessionId } : {}),
        settingSources: [],
        systemPrompt: {
          append: loadSystemPrompt(),
          preset: "claude_code",
          type: "preset",
        },
      },
      prompt: message,
    }) as AsyncIterable<SDKMessage>;

    for await (const msg of stream) {
      yield msg;
    }
  })();
};

const VALIDATION_TIMEOUT_MS = 45_000;

const consumeValidationStream = async (stream: AsyncIterable<SDKMessage>): Promise<void> => {
  for await (const msg of stream) {
    if (msg.type === "result") {
      if (msg.subtype === "success") {
        return;
      }
      throw new Error(`Claude validation failed: ${msg.subtype}`);
    }
    if (msg.type === "assistant" && msg.error) {
      throw new Error(`Claude validation failed: ${msg.error}`);
    }
  }
  throw new Error("Claude validation stream ended without a result message");
};

export const validateClaudeToken = async (): Promise<void> => {
  const cred = getClaudeCredential();
  if (!cred) {
    throw new NoClaudeCredentialError();
  }
  const abortController = new AbortController();
  const stream = query({
    options: {
      abortController,
      allowDangerouslySkipPermissions: true,
      allowedTools: [],
      effort: "low",
      env: buildSubprocessEnv(cred.value),
      model: "claude-sonnet-4-6",
      permissionMode: "bypassPermissions",
      settingSources: [],
      systemPrompt: "Reply with the single word: pong",
    },
    prompt: "ping",
  }) as AsyncIterable<SDKMessage>;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    setTimeout(() => {
      abortController.abort();
      reject(
        new Error(
          `Claude validation timed out after ${VALIDATION_TIMEOUT_MS / 1000}s. The agent subprocess may be unable to run in this environment.`,
        ),
      );
    }, VALIDATION_TIMEOUT_MS).unref();
  });

  await Promise.race([consumeValidationStream(stream), timeoutPromise]);
};

export const reloadSystemPromptCache = (): void => {
  cachedPrompt = null;
};
