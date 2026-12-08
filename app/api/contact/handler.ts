import { logError } from "../../../agent/lib/redact.ts";
import { contactErrors } from "../../../lib/contact.ts";
import { contactEmail } from "./email.ts";

export const CONTACT_TO = "miguel@mangel14.dev";
const FROM = "Formulario mangel14.dev <formulario@mangel14.dev>";
// A 5000 character message, JSON-escaped, plus the other fields
const MAX_BODY = 32 * 1024;
// ponytail: counted in memory, so the real ceiling is this times the live instances and a cold start resets it.
// Add a Vercel WAF rate limit on /api/contact if it gets abused.
const PER_WINDOW = 3;
const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

export interface ContactDeps {
  apiKey: string | undefined;
  send?: typeof fetch;
  now?: () => number;
}

const reply = (status: number) => Response.json({ ok: status === 200 }, { status });
const str = (v: unknown) => (typeof v === "string" ? v : "");

function sameOrigin(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  return URL.canParse(origin) && new URL(origin).host === req.headers.get("host");
}

function limited(ip: string, now: number) {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_WINDOW) return true;
  // Full: forget the oldest address only, so a flood of new ones does not unblock everybody
  if (hits.size >= 1000 && !hits.has(ip)) hits.delete(hits.keys().next().value as string);
  hits.set(ip, [...recent, now]);
  return false;
}

/** Sends one visitor message to the owner. The only recipient is fixed: nothing here can mail anyone else. */
export async function handleContact(req: Request, { apiKey, send = fetch, now = Date.now }: ContactDeps): Promise<Response> {
  if (!sameOrigin(req)) return reply(403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return reply(413);
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  if (!data || typeof data !== "object") return reply(400);
  // Honeypot: a bot that ticks it gets the same answer as a person, and nothing is sent
  if (data.botcheck) return reply(200);

  // Control and invisible characters out first, so a name made only of them counts as empty
  const name = str(data.name).replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim();
  const values = { name, email: str(data.email).trim(), message: str(data.message) };
  if (Object.keys(contactErrors(values)).length) return reply(400);
  // x-forwarded-for is set by Vercel, which overwrites whatever the client sent
  if (limited(req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown", now())) return reply(429);
  if (!apiKey) {
    logError("contact", new Error("RESEND_API_KEY is not set"));
    return reply(503);
  }

  const page = str(data.page);
  const mail = contactEmail({
    name: values.name,
    email: values.email,
    message: values.message.trim(),
    page: /^\/(?!\/)[\w/-]{0,200}$/.test(page) ? page : "/",
    locale: data.locale === "en" ? "en" : "es",
  });
  try {
    const res = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [CONTACT_TO], reply_to: values.email, ...mail }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  } catch (error) {
    logError("contact", error);
    return reply(502);
  }
  return reply(200);
}
