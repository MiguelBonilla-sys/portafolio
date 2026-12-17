// Read-only Search Console client: one endpoint, searchAnalytics.query, by query and page.
import { scrubSecrets, type FetchLike } from "./auth.ts";

export const SEARCH_ANALYTICS_URL = "https://www.googleapis.com/webmasters/v3/sites";
/** The API's maximum page size. */
const MAX_ROW_LIMIT = 25_000;

export interface SearchRow {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface QueryParams {
  siteUrl: string;
  startDate: string;
  endDate: string;
  accessToken: string;
}

export interface ClientDeps {
  fetch?: FetchLike;
  rowLimit?: number;
  timeoutMs?: number;
  /** Stops paging after this many rows (guards against a runaway loop). */
  maxRows?: number;
}

interface ApiRow {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
}

/** All query x page rows for the window, paging with startRow until a short page comes back. */
export async function querySearchAnalytics(params: QueryParams, deps: ClientDeps = {}): Promise<SearchRow[]> {
  const doFetch = deps.fetch ?? fetch;
  const rowLimit = Math.min(deps.rowLimit ?? MAX_ROW_LIMIT, MAX_ROW_LIMIT);
  const maxRows = deps.maxRows ?? 200_000;
  const url = `${SEARCH_ANALYTICS_URL}/${encodeURIComponent(params.siteUrl)}/searchAnalytics/query`;
  const rows: SearchRow[] = [];
  for (let startRow = 0; startRow < maxRows; startRow += rowLimit) {
    const res = await doFetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${params.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate: params.startDate, endDate: params.endDate, dimensions: ["query", "page"], type: "web", rowLimit, startRow }),
      signal: AbortSignal.timeout(deps.timeoutMs ?? 30_000),
    });
    const text = await res.text();
    if (!res.ok) {
      let reason = text;
      try {
        reason = (JSON.parse(text) as { error?: { message?: string } }).error?.message ?? text;
      } catch {
        // not JSON: keep the raw text, scrubbed below
      }
      const clean = scrubSecrets(reason.split(params.accessToken).join("<access-token>")).slice(0, 300);
      throw new Error(`Search Console API error (${res.status}): ${clean}`);
    }
    const page = ((JSON.parse(text) as { rows?: ApiRow[] }).rows ?? []).map(toRow);
    rows.push(...page);
    if (page.length < rowLimit) break;
  }
  return rows;
}

function toRow(r: ApiRow): SearchRow {
  const [query = "", page = ""] = r.keys ?? [];
  return { query, page, clicks: r.clicks ?? 0, impressions: r.impressions ?? 0, ctr: r.ctr ?? 0, position: r.position ?? 0 };
}
