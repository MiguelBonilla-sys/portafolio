import assert from "node:assert/strict";
import test from "node:test";
import { linkEvent } from "../lib/analytics.ts";

test("names the clicks worth counting and ignores the rest", () => {
  assert.equal(linkEvent("/cv/miguel-bonilla-cv-es.pdf"), "cv_download");
  assert.equal(linkEvent("mailto:someone@example.com"), "email_click");
  assert.equal(linkEvent("https://www.linkedin.com/in/miguel-bonilla-sys"), "linkedin_click");
  assert.equal(linkEvent("/es/cv"), null);
  assert.equal(linkEvent("https://github.com/MiguelBonilla-sys"), null);
});
