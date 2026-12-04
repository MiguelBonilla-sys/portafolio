import type { AgentEnv } from "../../../../../agent/config.ts";
import { bridgeToken } from "../../../../../agent/lib/auth.ts";

/**
 * The only place that decides which secret opens the drafts endpoint. By the owner's choice it is the
 * inbox's AGENT_INBOX_TOKEN, with the same refusals: unset, too short or equal to ADMIN_SECRET.
 */
export function draftsCredential(env: Pick<AgentEnv, "AGENT_INBOX_TOKEN" | "ADMIN_SECRET">): string | null {
  return bridgeToken(env);
}
