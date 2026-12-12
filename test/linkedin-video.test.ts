import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLinkedInVideo } from "../lib/linkedin-video.ts";

const GOOD = [
  "urn: urn:li:ugcPost:7140000000000000000",
  "url: https://www.linkedin.com/posts/miguel-bonilla_quax-activity-7140000000000000000-abcd",
  "title: Quax video on LinkedIn",
].join("\n");

test("a complete block gives the embed URN, the post link and the frame title", () => {
  assert.deepEqual(parseLinkedInVideo(GOOD), {
    urn: "urn:li:ugcPost:7140000000000000000",
    href: "https://www.linkedin.com/posts/miguel-bonilla_quax-activity-7140000000000000000-abcd",
    title: "Quax video on LinkedIn",
  });
});

test("share and activity URNs are accepted too", () => {
  for (const kind of ["share", "activity"]) assert.ok(parseLinkedInVideo(GOOD.replace("ugcPost", kind)), kind);
});

test("a block with a pending datum, a foreign host or no title draws nothing", () => {
  const bad = [
    GOOD.replace(/urn: .*/, "urn: [DATO?: URN del post de LinkedIn]"),
    GOOD.replace("urn:li:ugcPost:7140000000000000000", "urn:li:ugcPost:7140000000000000000/../../x"),
    GOOD.replace("https://www.linkedin.com/posts/", "https://evil.example/posts/"),
    GOOD.replace(/title: .*/, "title: "),
    GOOD.replace(/title: .*/, ""),
  ];
  for (const b of bad) assert.equal(parseLinkedInVideo(b), null, b);
});

test("the embed address is built from the URN only, never from free text", () => {
  const parsed = parseLinkedInVideo(GOOD);
  assert.ok(parsed);
  assert.match(parsed.urn, /^urn:li:(ugcPost|share|activity):\d+$/);
});
