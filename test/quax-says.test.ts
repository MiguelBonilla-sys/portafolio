import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuaxSays } from "../lib/quax-says.ts";

test("the block body, trimmed and with its lines joined, is what Quax says", () => {
  assert.deepEqual(parseQuaxSays("\n  Engram se acuerda de todo.\n  Yo, de casi todo.  \n"), { line: "Engram se acuerda de todo. Yo, de casi todo." });
});

test("an empty block, a pending datum or a line too long for a bubble draws nothing", () => {
  for (const bad of ["", "   \n ", "[DATO?: frase de Quax]", "a".repeat(241)]) assert.equal(parseQuaxSays(bad), null, bad.slice(0, 30));
});
