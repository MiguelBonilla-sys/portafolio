import { z } from "zod";
import { draftSchema, saveDraft, type DraftEngine } from "../../../../../agent/drafts.ts";
import { hasBearer } from "../../../../../agent/lib/auth.ts";
import type { ContentStore } from "../../../../../agent/lib/db.ts";
import { logError } from "../../../../../agent/lib/redact.ts";

// Two articles plus up to LIMITS.totalChars of evidence, with room for JSON escaping
const MAX_BODY = 512 * 1024;
const RATE_KEY = "agent_drafts";
const DRAFTS_PER_HOUR = 30;

export interface DraftsDeps {
  /** From credential.ts. Null closes the endpoint. */
  token: string | null;
  /** Lazy, so a refused request never opens the database */
  engine: () => Promise<DraftEngine & { store: Pick<ContentStore, "rateHit"> }>;
}

/** Postgres text and jsonb reject NUL */
function rejectNul(_key: string, value: unknown) {
  if (typeof value === "string" && value.includes("\0")) throw new Error("NUL");
  return value;
}

export async function handleDraft(req: Request, id: string, { token, engine }: DraftsDeps): Promise<Response> {
  if (!token) return new Response("Not found", { status: 404 });
  if (!hasBearer(req, token)) return new Response("Unauthorized", { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return new Response("Payload too large", { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return new Response("Payload too large", { status: 413 });
  const contentId = z.uuid().safeParse(id.toLowerCase());
  if (!contentId.success) return Response.json({ error: "invalid_id" }, { status: 400 });

  let body: unknown;
  try {
    body = JSON.parse(raw, rejectNul);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const parsed = draftSchema.safeParse(body);
  // Field paths only: the response never echoes what the caller sent
  if (!parsed.success) return Response.json({ error: "invalid_draft", fields: [...new Set(parsed.error.issues.map((i) => i.path.join(".")).filter(Boolean))] }, { status: 400 });

  try {
    const rt = await engine();
    if (!(await rt.store.rateHit(RATE_KEY, 3600_000, DRAFTS_PER_HOUR))) return new Response("Too many requests", { status: 429 });
    const result = await saveDraft(rt, contentId.data, parsed.data);
    if (!result.ok) {
      return Response.json(result.reason === "busy" ? { error: "busy" } : { error: "not_editable", status: result.status }, { status: 409 });
    }
    const { ok, created, ...draft } = result;
    void ok;
    return Response.json(draft, { status: created ? 201 : 200 });
  } catch (e) {
    logError("agent-drafts", e);
    return new Response("Internal error", { status: 500 });
  }
}
