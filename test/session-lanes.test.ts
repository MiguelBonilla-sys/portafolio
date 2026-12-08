import { test } from "node:test";
import assert from "node:assert/strict";
import { explainerOutline, isWidgetId } from "../lib/explainers/index.ts";
import { RACE, REUSE, refreshRaceSteps, tokenReuseSteps } from "../lib/explainers/session-lanes.ts";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const outcome = (s: ReturnType<typeof refreshRaceSteps>[number]) => [s.top.status, s.bottom.status, s.stored];

test("5 steps, short captions and the same movement in both languages", () => {
  for (const steps of [refreshRaceSteps, tokenReuseSteps]) {
    for (const on of [false, true]) {
      for (const locale of ["es", "en"] as const) {
        assert.equal(steps(locale, on).length, 5);
        for (const s of steps(locale, on)) assert.ok(words(s.caption) <= 12, `${locale}: "${s.caption}"`);
      }
      const shape = (l: "es" | "en") => steps(l, on).map((s) => [s.top, s.bottom, s.stored]);
      assert.deepEqual(shape("es"), shape("en"));
    }
  }
  assert.deepEqual(Object.keys(RACE.es.captions).sort(), Object.keys(RACE.en.captions).sort());
  assert.deepEqual(Object.keys(REUSE.es.captions).sort(), Object.keys(REUSE.en.captions).sort());
});

test("race: separate commands accept both requests; the script accepts one", () => {
  assert.deepEqual(outcome(refreshRaceSteps("en", false)[4]), ["200", "200", "C"]);
  assert.deepEqual(outcome(refreshRaceSteps("en", true)[4]), ["200", "401", "B"]);
});

test("reuse: today the attacker keeps the session; revoking closes it for both", () => {
  assert.deepEqual(outcome(tokenReuseSteps("en", false)[4]), ["401", "", "C"]);
  assert.deepEqual(outcome(tokenReuseSteps("en", true)[4]), ["401", "401", null]);
  assert.match(REUSE.es.note, /no está implementad/);
  assert.match(REUSE.en.note, /not implemented/);
});

test("both explainers are registered and have a text version", () => {
  for (const id of ["refresh-race", "token-reuse"] as const) {
    assert.equal(isWidgetId(id), true, id);
    for (const locale of ["es", "en"] as const) assert.equal(explainerOutline(id, locale).runs.length, 2);
  }
});
