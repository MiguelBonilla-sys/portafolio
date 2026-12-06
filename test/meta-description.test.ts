import { test } from "node:test";
import assert from "node:assert/strict";
import { metaDescription } from "../lib/meta-description.ts";

test("a description within the limit is returned untouched", () => {
  const text = "Short enough to keep as it is.";
  assert.equal(metaDescription(text), text);
  assert.equal(metaDescription("x".repeat(155)), "x".repeat(155));
});

test("a longer one is cut at a word boundary, never mid-word, and stays within the limit", () => {
  const text = "Los desarrolladores independientes y los equipos pequeños que operan su propio VPS necesitan publicar aplicaciones en sus servidores, con aislamiento entre proyectos y sin un despliegue que se salte las comprobaciones.";
  const out = metaDescription(text);
  assert.ok(out.length <= 155, `length ${out.length}`);
  assert.ok(out.endsWith("…"));
  const words = out.slice(0, -1).split(" ");
  assert.ok(text.split(" ").includes(words.at(-1) ?? ""), `"${words.at(-1)}" is a cut word`);
});

test("the cut drops trailing punctuation instead of leaving ', …'", () => {
  const text = `${"palabra ".repeat(19)}final, con una cola larga que no cabe en el límite de la descripción`;
  const out = metaDescription(text);
  assert.doesNotMatch(out, /[,;:.\-–—]…$/);
  assert.ok(out.length <= 155);
});

test("a long text with no spaces is hard-cut rather than emptied", () => {
  const out = metaDescription("x".repeat(300));
  assert.equal(out.length, 155);
  assert.ok(out.endsWith("…"));
});
