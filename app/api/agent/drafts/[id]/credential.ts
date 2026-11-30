import type { AgentEnv } from "../../../../../agent/config.ts";

/**
 * The only place that decides which secret opens the drafts endpoint. The owner has not chosen it
 * yet, so there is no credential and the endpoint answers 404 to every request.
 */
export function draftsCredential(env: AgentEnv): string | null {
  void env;
  return null;
}
