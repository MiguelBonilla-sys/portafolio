import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadGolden, runEval } from "../eval/run.ts";
import { numbersIn } from "../lib/text.ts";

const baseline = JSON.parse(readFileSync(new URL("../eval/baseline.json", import.meta.url), "utf8"));
const { metrics } = runEval();

// A label that is not in its own draft would silently inflate recall
test("golden labels point at numbers that are in the draft", () => {
  for (const d of loadGolden().drafts) {
    const present = new Set(numbersIn(d.draft));
    for (const n of numbersIn(d.unverified.join(" "))) assert.ok(present.has(n), `${d.id}: ${n} is not in the draft`);
  }
});

test("the number guard does not lose recall or precision against the baseline", () => {
  assert.ok(metrics.guard.recall >= baseline.guard.recall, `recall ${metrics.guard.recall} < ${baseline.guard.recall}`);
  assert.ok(metrics.guard.precision >= baseline.guard.precision, `precision ${metrics.guard.precision} < ${baseline.guard.precision}`);
});

test("claim tracing does not get less accurate or let more unsourced claims through", () => {
  assert.ok(metrics.claims.accuracy >= baseline.claims.accuracy, `accuracy ${metrics.claims.accuracy} < ${baseline.claims.accuracy}`);
  assert.ok(metrics.claims.falseSourced <= baseline.claims.falseSourced, `falseSourced ${metrics.claims.falseSourced} > ${baseline.claims.falseSourced}`);
  assert.ok(metrics.claims.overBlocked <= baseline.claims.overBlocked, `overBlocked ${metrics.claims.overBlocked} > ${baseline.claims.overBlocked}`);
});
