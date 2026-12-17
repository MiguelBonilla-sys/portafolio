// Google service-account auth for the Search Console API, signed with node:crypto (no googleapis dependency).
// The key only lives in memory: it is never printed, logged or written, and every error text goes through
// scrubSecrets before it leaves this module.
import { sign } from "node:crypto";
import { z } from "zod";
import { redact } from "../lib/redact.ts";

export const TOKEN_URL = "https://oauth2.googleapis.com/token";
export const READONLY_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface ServiceAccount {
  type?: string;
  client_email: string;
  private_key: string;
  private_key_id?: string;
  /** Present in Google's JSON; ignored: the assertion only ever goes to TOKEN_URL. */
  token_uri?: string;
}

const serviceAccountSchema = z.object({
  type: z.string().optional(),
  client_email: z.string().email(),
  private_key: z.string().includes("PRIVATE KEY"),
  private_key_id: z.string().optional(),
});

const SECRET_PATTERNS: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "<private-key>"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*/g, "<private-key>"],
  [/eyJ[\w-]+\.[\w-]+\.[\w-]*/g, "<jwt>"],
  [/\bya29\.[\w.-]+/g, "<access-token>"],
  [/"(access_token|id_token|refresh_token|assertion|private_key)"\s*:\s*"[^"]*"/g, '"$1":"<redacted>"'],
];

/** Removes keys, assertions and tokens from any text that may reach a log, a report or an error. */
export function scrubSecrets(text: string, account?: Partial<ServiceAccount>): string {
  let out = text;
  if (account?.private_key) {
    out = out.split(account.private_key).join("<private-key>");
    // Single lines of the key body, in case a server echoed a fragment without the PEM armour.
    for (const line of account.private_key.split(/\\n|\n/)) {
      if (line.length >= 20 && !line.startsWith("-----")) out = out.split(line).join("<private-key>");
    }
  }
  if (account?.private_key_id) out = out.split(account.private_key_id).join("<key-id>");
  for (const [re, to] of SECRET_PATTERNS) out = out.replace(re, to);
  return redact(out);
}

/** Parses GSC_SERVICE_ACCOUNT_JSON (raw JSON or base64 of it). Errors never echo the input. */
export function parseServiceAccount(raw: string): ServiceAccount {
  const text = raw.trim();
  let data: unknown;
  try {
    data = JSON.parse(text.startsWith("{") ? text : Buffer.from(text, "base64").toString("utf8"));
  } catch {
    throw new Error("GSC_SERVICE_ACCOUNT_JSON is not valid JSON (or base64 of JSON).");
  }
  const parsed = serviceAccountSchema.safeParse(data);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(root)"))].join(", ");
    throw new Error(`GSC_SERVICE_ACCOUNT_JSON is missing or has invalid fields: ${fields}.`);
  }
  return parsed.data;
}

/** RS256 JWT assertion for the read-only Search Console scope, valid one hour. */
export function signJwt(account: ServiceAccount, now: Date = new Date()): string {
  const iat = Math.floor(now.getTime() / 1000);
  const header = { alg: "RS256", typ: "JWT", ...(account.private_key_id ? { kid: account.private_key_id } : {}) };
  const claims = { iss: account.client_email, scope: READONLY_SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 };
  const encode = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const unsigned = `${encode(header)}.${encode(claims)}`;
  const signature = sign("RSA-SHA256", Buffer.from(unsigned), account.private_key).toString("base64url");
  return `${unsigned}.${signature}`;
}

export interface AuthDeps {
  fetch?: FetchLike;
  now?: () => Date;
  timeoutMs?: number;
}

/** Exchanges the signed assertion for a short-lived bearer token. */
export async function getAccessToken(account: ServiceAccount, deps: AuthDeps = {}): Promise<string> {
  const doFetch = deps.fetch ?? fetch;
  let assertion: string;
  try {
    assertion = signJwt(account, deps.now?.() ?? new Date());
  } catch (e) {
    throw new Error(`Could not sign the service-account assertion: ${scrubSecrets(String((e as Error)?.message ?? e), account)}`);
  }
  const body = new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }).toString();
  const res = await doFetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(deps.timeoutMs ?? 15_000),
  });
  const text = await res.text();
  if (!res.ok) {
    let reason = text;
    try {
      const err = JSON.parse(text) as { error?: string; error_description?: string };
      reason = [err.error, err.error_description].filter(Boolean).join(": ") || text;
    } catch {
      // not JSON: keep the raw text, scrubbed below
    }
    const clean = scrubSecrets(reason.split(assertion).join("<jwt>"), account).slice(0, 300);
    throw new Error(`Google token exchange failed (${res.status}): ${clean}`);
  }
  let token: unknown;
  try {
    token = (JSON.parse(text) as { access_token?: unknown }).access_token;
  } catch {
    token = undefined;
  }
  if (typeof token !== "string" || !token) throw new Error("Google token exchange returned no access token.");
  return token;
}
