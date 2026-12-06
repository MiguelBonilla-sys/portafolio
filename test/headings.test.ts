import { test } from "node:test";
import assert from "node:assert/strict";
import { serialize } from "next-mdx-remote/serialize";
import { blogMdxOptions } from "../agent/lib/mdx.ts";
import { assertNoPendingData } from "../lib/blog.ts";
import { headingsOf, slugifyHeading } from "../lib/headings.ts";

const BODY = [
  "## El problema",
  "",
  "```python",
  "## not a heading, a comment in code",
  "```",
  "",
  "## La solución: un `gateway` delante",
  "### Tokens de [acceso](https://example.com)",
  "## El problema",
  "## ¿Qué límites tiene?",
].join("\n");

test("headings get accent-free slugs, repeats are numbered and code fences are skipped", () => {
  assert.deepEqual(
    headingsOf(BODY).map((h) => [h.level, h.id]),
    [[2, "el-problema"], [2, "la-solucion-un-gateway-delante"], [3, "tokens-de-acceso"], [2, "el-problema-2"], [2, "que-limites-tiene"]]
  );
  assert.equal(slugifyHeading("???"), "section");
});

test("the rendered headings get the same ids the contents list links to", async () => {
  const { compiledSource } = await serialize(BODY, { mdxOptions: blogMdxOptions });
  const rendered = [...compiledSource.matchAll(/\bid:\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(rendered, headingsOf(BODY).map((h) => h.id));
});

test("a published post cannot carry a [DATO?] marker", () => {
  assert.throws(() => assertNoPendingData("Texto. [DATO?: cifra del hackatón]", "content/blog/es/x.mdx"), /\[DATO\?\]/);
  assert.doesNotThrow(() => assertNoPendingData("Texto sin pendientes.", "content/blog/es/x.mdx"));
});
