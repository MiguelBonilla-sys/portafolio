// The videos the site shows: what Google's video structured data and the sitemap need from each one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chapterClips, clock, isoDuration, videos, watchUrl } from "../lib/videos.ts";

const LOCALES = ["es", "en"] as const;

test("every video has an id, a local thumbnail and a publication date with time zone", () => {
  assert.ok(videos.length > 0);
  for (const v of videos) {
    assert.match(v.youtubeId, /^[\w-]{11}$/);
    assert.match(v.slug, /^[a-z0-9-]+$/);
    assert.match(v.published, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    assert.ok(existsSync(new URL(`../public${v.thumbnail}`, import.meta.url)), v.thumbnail);
  }
  assert.equal(new Set(videos.map((v) => v.slug)).size, videos.length, "slugs are unique");
});

test("both languages carry the same chapters, in order, at least 10 seconds long and starting at 0", () => {
  for (const v of videos) {
    for (const locale of LOCALES) {
      const { chapters } = v.text[locale];
      assert.equal(chapters.length, v.chapterStarts.length, `${v.slug} ${locale}`);
      assert.ok(chapters.every((c) => c.title && c.lines.length > 0));
    }
    assert.deepEqual(
      v.text.es.chapters.map((c) => c.lines.map((l) => l.who)),
      v.text.en.chapters.map((c) => c.lines.map((l) => l.who)),
      "the translation keeps every line and its speaker"
    );
    const clips = chapterClips(v, "es");
    assert.equal(clips[0].start, 0);
    assert.equal(clips.at(-1)!.end, v.seconds);
    for (const c of clips) assert.ok(c.end - c.start >= 10, `${v.slug} ${c.title}`);
  }
});

test("titles and descriptions fit search results and are safe for the sitemap, which Next does not escape", () => {
  for (const v of videos) {
    for (const locale of LOCALES) {
      const t = v.text[locale];
      const title = `${t.metaTitle} | Miguel Bonilla`;
      assert.ok(title.length >= 30 && title.length <= 60, `${title}: ${title.length}`);
      assert.ok(t.description.length >= 70 && t.description.length <= 155, `${locale}: ${t.description.length}`);
      assert.doesNotMatch(t.title + t.description, /[&<>]/);
    }
    assert.notEqual(v.text.es.description, v.text.en.description);
  }
});

test("every related article exists in both languages", () => {
  for (const v of videos) {
    assert.ok(v.related.length > 0, `${v.slug}: a watch page without articles is a dead end`);
    for (const slug of v.related) for (const locale of LOCALES) assert.ok(existsSync(new URL(`../content/blog/${locale}/${slug}.mdx`, import.meta.url)), `${locale}/${slug}`);
  }
});

test("durations and links are written the way YouTube and schema.org expect", () => {
  assert.equal(isoDuration(100), "PT1M40S");
  assert.equal(isoDuration(3725), "PT1H2M5S");
  assert.equal(isoDuration(60), "PT1M");
  assert.equal(clock(100), "1:40");
  assert.equal(clock(3725), "1:02:05");
  assert.equal(watchUrl({ youtubeId: "iFdmdgg4hYI" }), "https://www.youtube.com/watch?v=iFdmdgg4hYI");
});
