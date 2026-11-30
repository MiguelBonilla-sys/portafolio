import { getEnv } from "@/agent/config.ts";
import { getRuntime } from "@/agent/runtime.ts";
import { draftsCredential } from "./credential.ts";
import { handleDraft } from "./handler.ts";

export const runtime = "nodejs";
export const maxDuration = 60;

// /api is excluded from the middleware (proxy.ts), so the handler authenticates the request itself.
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let env;
  try {
    env = getEnv();
  } catch {
    return new Response("Content Engine sin configurar", { status: 503 });
  }
  return handleDraft(req, (await params).id, { token: draftsCredential(env), engine: getRuntime });
}
