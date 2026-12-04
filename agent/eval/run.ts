// Offline eval of the Content Engine's factual guards: no LLM, no network, no credentials.
// Question it answers: when a draft carries a number the material does not back, does the pipeline catch it,
// and does it leave the honest numbers alone? Labels in golden.json are human judgement, never the code's output.
import { readFileSync } from "node:fs";
import { knownNumbers, markUnknownNumbers, traceClaims } from "../graph.ts";
import type { SourceDoc } from "../inputs.ts";
import type { Claim, RawClaim } from "../state.ts";
import { normalizeNumber } from "../lib/text.ts";

interface GoldenSource {
  id: string;
  trust: "author" | "external";
  text: string;
}
export interface GoldenDraft {
  id: string;
  tags: string[];
  sources: GoldenSource[];
  claims: RawClaim[];
  instructions: string[];
  draft: string;
  unverified: string[];
}
export interface GoldenClaim {
  id: string;
  sources: GoldenSource[];
  claim: RawClaim;
  status: Claim["status"];
}
export interface Golden {
  drafts: GoldenDraft[];
  claims: GoldenClaim[];
}

export interface Metrics {
  guard: { precision: number; recall: number; tp: number; fp: number; fn: number };
  claims: { accuracy: number; falseSourced: number; overBlocked: number; total: number };
}
export interface Miss {
  id: string;
  kind: "missed" | "false-alarm" | "wrong-status";
  detail: string;
}

export const loadGolden = (): Golden => JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8"));

const docs = (s: GoldenSource[]): SourceDoc[] => s.map((x) => ({ ...x, kind: "note", title: x.id, origin: "eval", warnings: [] }));
const ratio = (n: number, d: number) => (d === 0 ? 1 : Math.round((n / d) * 1000) / 1000);

export function runEval(golden: Golden = loadGolden()): { metrics: Metrics; misses: Miss[] } {
  const misses: Miss[] = [];
  let tp = 0;
  let fp = 0;
  let fn = 0;
  for (const c of golden.drafts) {
    const sources = docs(c.sources);
    const claims = traceClaims(c.claims, sources);
    const known = knownNumbers({ claims, sources, instructions: c.instructions });
    const flagged = new Set(markUnknownNumbers(c.draft, known).unknown.map(normalizeNumber));
    const expected = new Set(c.unverified.map(normalizeNumber));
    for (const n of flagged) {
      if (expected.has(n)) tp++;
      else {
        fp++;
        misses.push({ id: c.id, kind: "false-alarm", detail: `flagged ${n}, which the material backs` });
      }
    }
    for (const n of expected)
      if (!flagged.has(n)) {
        fn++;
        misses.push({ id: c.id, kind: "missed", detail: `let ${n} through, which the material does not back` });
      }
  }

  let right = 0;
  let unsourced = 0;
  let falseSourced = 0;
  let supported = 0;
  let overBlocked = 0;
  for (const c of golden.claims) {
    const [got] = traceClaims([c.claim], docs(c.sources));
    if (got.status === c.status) right++;
    else misses.push({ id: c.id, kind: "wrong-status", detail: `expected ${c.status}, got ${got.status}` });
    if (c.status === "unsourced") {
      unsourced++;
      if (got.status !== "unsourced") falseSourced++;
    } else {
      supported++;
      if (got.status === "unsourced") overBlocked++;
    }
  }

  return {
    metrics: {
      guard: { precision: ratio(tp, tp + fp), recall: ratio(tp, tp + fn), tp, fp, fn },
      claims: { accuracy: ratio(right, golden.claims.length), falseSourced: ratio(falseSourced, unsourced), overBlocked: ratio(overBlocked, supported), total: golden.claims.length },
    },
    misses,
  };
}
