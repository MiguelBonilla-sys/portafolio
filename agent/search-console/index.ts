// Weekly Search Console report for mangel14.dev: read-only, JSON plus Markdown.
import { getAccessToken, parseServiceAccount, type FetchLike, type ServiceAccount } from "./auth.ts";
import { querySearchAnalytics } from "./client.ts";
import { buildReport, renderMarkdown, reportWindows, type Report } from "./report.ts";

export * from "./auth.ts";
export * from "./client.ts";
export * from "./report.ts";

export const DEFAULT_SITE_URL = "sc-domain:mangel14.dev";

export interface Config {
  siteUrl: string;
  serviceAccount: ServiceAccount;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const raw = env.GSC_SERVICE_ACCOUNT_JSON;
  if (!raw?.trim()) throw new Error("GSC_SERVICE_ACCOUNT_JSON is not set: give it the service account's JSON key.");
  return { siteUrl: env.GSC_SITE_URL?.trim() || DEFAULT_SITE_URL, serviceAccount: parseServiceAccount(raw) };
}

export interface RunDeps {
  fetch?: FetchLike;
  now?: () => Date;
}

export interface RunResult {
  report: Report;
  json: string;
  markdown: string;
}

/** Reads the current and previous 28-day windows and builds the report. Never writes anything. */
export async function runReport(env: Record<string, string | undefined> = process.env, deps: RunDeps = {}): Promise<RunResult> {
  const { siteUrl, serviceAccount } = loadConfig(env);
  const now = deps.now?.() ?? new Date();
  const windows = reportWindows(now);
  const accessToken = await getAccessToken(serviceAccount, { fetch: deps.fetch, now: () => now });
  const [current, previous] = await Promise.all([
    querySearchAnalytics({ siteUrl, accessToken, ...windows.current }, { fetch: deps.fetch }),
    querySearchAnalytics({ siteUrl, accessToken, ...windows.previous }, { fetch: deps.fetch }),
  ]);
  const report = buildReport({ siteUrl, windows, current, previous, generatedAt: now });
  return { report, json: JSON.stringify(report, null, 2), markdown: renderMarkdown(report) };
}
