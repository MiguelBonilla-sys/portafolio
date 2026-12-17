// Turns Search Console rows into the weekly report: what to push, what to rewrite, what is slipping,
// and where two pages compete. Pure functions: no network, no files, no content changes.
import type { SearchRow } from "./client.ts";

export interface Thresholds {
  /** Striking distance: average position range, inclusive. */
  strikingMinPosition: number;
  strikingMaxPosition: number;
  strikingMinImpressions: number;
  /** Low CTR: rows ranking above this position whose CTR is under ratio x the expected CTR. */
  lowCtrMaxPosition: number;
  lowCtrMinImpressions: number;
  lowCtrRatio: number;
  /** Click decay: pages with at least this many clicks before that lost at least this share. */
  decayMinPreviousClicks: number;
  decayMinDropPct: number;
  /** Cannibalization: each competing page needs at least this many impressions. */
  cannibalMinImpressions: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = {
  strikingMinPosition: 5,
  strikingMaxPosition: 20,
  strikingMinImpressions: 10,
  lowCtrMaxPosition: 5,
  lowCtrMinImpressions: 20,
  lowCtrRatio: 0.5,
  decayMinPreviousClicks: 10,
  decayMinDropPct: 0.3,
  cannibalMinImpressions: 10,
};

/** Rough organic CTR by rounded position (positions 1 to 4); a yardstick, not a promise. */
const EXPECTED_CTR: Record<number, number> = { 1: 0.25, 2: 0.13, 3: 0.09, 4: 0.06 };

export interface LowCtrFinding extends SearchRow {
  expectedCtr: number;
}

export interface DecayFinding {
  page: string;
  previousClicks: number;
  currentClicks: number;
  change: number;
  changePct: number;
}

export interface CannibalFinding {
  query: string;
  locale: string;
  impressions: number;
  pages: { page: string; clicks: number; impressions: number; position: number }[];
}

export interface Findings {
  strikingDistance: SearchRow[];
  lowCtr: LowCtrFinding[];
  clickDecay: DecayFinding[];
  cannibalization: CannibalFinding[];
}

const round = (n: number, digits = 3) => Math.round(n * 10 ** digits) / 10 ** digits;
const byImpressions = <T extends { impressions: number }>(a: T, b: T) => b.impressions - a.impressions;

/** First path segment when it is a locale (`/es/...`, `/en/...`), so alternates are not counted as rivals. */
function localeOf(page: string): string {
  let path = page;
  try {
    path = new URL(page).pathname;
  } catch {
    // not an absolute URL: use as is
  }
  return path.match(/^\/([a-z]{2})(?:\/|$)/)?.[1] ?? "";
}

export function classify(current: SearchRow[], previous: SearchRow[], t: Thresholds = DEFAULT_THRESHOLDS): Findings {
  const strikingDistance = current
    .filter((r) => r.position >= t.strikingMinPosition && r.position <= t.strikingMaxPosition && r.impressions >= t.strikingMinImpressions)
    .sort(byImpressions);

  const lowCtr = current
    .filter((r) => r.position >= 1 && r.position < t.lowCtrMaxPosition && r.impressions >= t.lowCtrMinImpressions)
    .map((r) => ({ ...r, expectedCtr: EXPECTED_CTR[Math.min(4, Math.max(1, Math.round(r.position)))] }))
    .filter((r) => r.ctr < r.expectedCtr * t.lowCtrRatio)
    .sort(byImpressions);

  const clicksByPage = (rows: SearchRow[]) => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.page, (m.get(r.page) ?? 0) + r.clicks);
    return m;
  };
  const now = clicksByPage(current);
  const clickDecay: DecayFinding[] = [];
  for (const [page, previousClicks] of clicksByPage(previous)) {
    if (previousClicks < t.decayMinPreviousClicks) continue;
    const currentClicks = now.get(page) ?? 0;
    const change = currentClicks - previousClicks;
    if (-change / previousClicks >= t.decayMinDropPct) {
      clickDecay.push({ page, previousClicks, currentClicks, change, changePct: round(change / previousClicks) });
    }
  }
  clickDecay.sort((a, b) => a.change - b.change);

  const groups = new Map<string, SearchRow[]>();
  for (const r of current) {
    if (r.impressions < t.cannibalMinImpressions) continue;
    const key = `${r.query}\u0000${localeOf(r.page)}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const cannibalization: CannibalFinding[] = [];
  for (const [key, rows] of groups) {
    const pages = new Map<string, CannibalFinding["pages"][number]>();
    for (const r of rows) {
      const p = pages.get(r.page);
      if (p) {
        p.clicks += r.clicks;
        p.impressions += r.impressions;
      } else {
        pages.set(r.page, { page: r.page, clicks: r.clicks, impressions: r.impressions, position: r.position });
      }
    }
    if (pages.size < 2) continue;
    const [query, locale] = key.split("\u0000");
    const list = [...pages.values()].sort(byImpressions);
    cannibalization.push({ query, locale, impressions: list.reduce((s, p) => s + p.impressions, 0), pages: list });
  }
  cannibalization.sort(byImpressions);

  return { strikingDistance, lowCtr, clickDecay, cannibalization };
}

export interface Window {
  startDate: string;
  endDate: string;
}

export interface Windows {
  current: Window;
  previous: Window;
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));

/** The last `days` days of settled data (Search Console lags `lagDays`), and the same span right before. */
export function reportWindows(now: Date = new Date(), days = 28, lagDays = 3): Windows {
  const end = addDays(now, -lagDays);
  const start = addDays(end, -(days - 1));
  const prevEnd = addDays(start, -1);
  const prevStart = addDays(prevEnd, -(days - 1));
  return {
    current: { startDate: isoDay(start), endDate: isoDay(end) },
    previous: { startDate: isoDay(prevStart), endDate: isoDay(prevEnd) },
  };
}

interface Totals {
  clicks: number;
  impressions: number;
  rows: number;
}

export interface Report {
  siteUrl: string;
  generatedAt: string;
  windows: Windows;
  totals: { current: Totals; previous: Totals };
  thresholds: Thresholds;
  findings: Findings;
}

const totalsOf = (rows: SearchRow[]): Totals => ({
  clicks: rows.reduce((s, r) => s + r.clicks, 0),
  impressions: rows.reduce((s, r) => s + r.impressions, 0),
  rows: rows.length,
});

export function buildReport(input: {
  siteUrl: string;
  windows: Windows;
  current: SearchRow[];
  previous: SearchRow[];
  generatedAt?: Date;
  thresholds?: Thresholds;
}): Report {
  const thresholds = input.thresholds ?? DEFAULT_THRESHOLDS;
  return {
    siteUrl: input.siteUrl,
    generatedAt: (input.generatedAt ?? new Date()).toISOString(),
    windows: input.windows,
    totals: { current: totalsOf(input.current), previous: totalsOf(input.previous) },
    thresholds,
    findings: classify(input.current, input.previous, thresholds),
  };
}

// ── Markdown ──

const cell = (v: string) => v.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const pos = (n: number) => n.toFixed(1);
function path(page: string): string {
  try {
    return new URL(page).pathname;
  } catch {
    return page;
  }
}

function table(headers: string[], rows: string[][], empty: string): string {
  if (rows.length === 0) return `_${empty}_\n`;
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  return [line(headers), line(headers.map(() => "---")), ...rows.map((r) => line(r.map(cell)))].join("\n") + "\n";
}

export function renderMarkdown(report: Report, limit = 25): string {
  const { findings: f, windows: w, totals, thresholds: t } = report;
  const out: string[] = [];
  out.push(`# Search Console report: ${report.siteUrl}`);
  out.push("");
  out.push(`Generated ${report.generatedAt}. Current window ${w.current.startDate} to ${w.current.endDate}, compared with ${w.previous.startDate} to ${w.previous.endDate}.`);
  out.push("");
  out.push(`Clicks ${totals.current.clicks} (before: ${totals.previous.clicks}). Impressions ${totals.current.impressions} (before: ${totals.previous.impressions}).`);
  out.push("");

  out.push(`## Striking distance`);
  out.push("");
  out.push(`Queries at positions ${t.strikingMinPosition} to ${t.strikingMaxPosition} with at least ${t.strikingMinImpressions} impressions: a better page or more internal links can move them up.`);
  out.push("");
  out.push(
    table(
      ["Query", "Page", "Position", "Impressions", "Clicks", "CTR"],
      f.strikingDistance.slice(0, limit).map((r) => [r.query, path(r.page), pos(r.position), String(r.impressions), String(r.clicks), pct(r.ctr)]),
      "None this period."
    )
  );

  out.push(`## Low CTR in a good position`);
  out.push("");
  out.push(`Rows above position ${t.lowCtrMaxPosition} with a CTR under ${t.lowCtrRatio * 100}% of the expected one: rewrite the title and description.`);
  out.push("");
  out.push(
    table(
      ["Query", "Page", "Position", "Impressions", "CTR", "Expected CTR"],
      f.lowCtr.slice(0, limit).map((r) => [r.query, path(r.page), pos(r.position), String(r.impressions), pct(r.ctr), pct(r.expectedCtr)]),
      "None this period."
    )
  );

  out.push(`## Click decay`);
  out.push("");
  out.push(`Pages with at least ${t.decayMinPreviousClicks} clicks in the previous window that lost ${t.decayMinDropPct * 100}% or more.`);
  out.push("");
  out.push(
    table(
      ["Page", "Before", "Now", "Change"],
      f.clickDecay.slice(0, limit).map((r) => [path(r.page), String(r.previousClicks), String(r.currentClicks), pct(r.changePct)]),
      "None this period."
    )
  );

  out.push(`## Cannibalization`);
  out.push("");
  out.push(`Queries where two or more pages of the same language compete (each with at least ${t.cannibalMinImpressions} impressions).`);
  out.push("");
  out.push(
    table(
      ["Query", "Locale", "Pages (impressions, position)"],
      f.cannibalization
        .slice(0, limit)
        .map((c) => [c.query, c.locale || "-", c.pages.map((p) => `${path(p.page)} (${p.impressions}, ${pos(p.position)})`).join("; ")]),
      "None this period."
    )
  );

  return out.join("\n");
}
