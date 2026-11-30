// Who answers the Telegram chat. By default this deploy does (webhook + LangGraph conversation).
// With AGENT_CHAT_OWNER=hermes the "lux" Hermes profile owns the channel and Vercel keeps only the
// deterministic work: scheduled publishing, deploy retries and outbound notices.
import type { AgentEnv } from "./config.ts";
import { redact } from "./lib/redact.ts";

export type ChatOwner = "vercel" | "hermes";

const raw = (env: Pick<AgentEnv, "AGENT_CHAT_OWNER">) => env.AGENT_CHAT_OWNER?.trim().toLowerCase() ?? "";

/** Only an explicit "hermes" hands the chat over; anything else keeps the current behaviour */
export function chatOwner(env: Pick<AgentEnv, "AGENT_CHAT_OWNER">): ChatOwner {
  return raw(env) === "hermes" ? "hermes" : "vercel";
}

/** A typo must not make /api/agent/setup take the chat back from Hermes */
export function chatOwnerProblem(env: Pick<AgentEnv, "AGENT_CHAT_OWNER">): string | null {
  return ["", "vercel", "hermes"].includes(raw(env)) ? null : "AGENT_CHAT_OWNER: usa vercel o hermes (o bórrala)";
}

/** Points the bot's webhook at this deploy, unless Hermes owns the chat. Returns the line shown by setup. */
export async function registerWebhook(
  env: Pick<AgentEnv, "AGENT_CHAT_OWNER" | "SITE_URL" | "TELEGRAM_BOT_TOKEN" | "TELEGRAM_WEBHOOK_SECRET">,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  if (chatOwner(env) === "hermes") return "sin cambios: el chat lo atiende Hermes (AGENT_CHAT_OWNER=hermes)";
  const url = `${env.SITE_URL}/api/telegram`;
  const res = await fetchImpl(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url,
      secret_token: env.TELEGRAM_WEBHOOK_SECRET,
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: true,
    }),
  });
  return res.ok ? url : `error ${res.status}: ${redact((await res.text()).slice(0, 300))}`;
}
