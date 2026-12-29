// The videos section on the home page and the watch page of each video, as a crawler without JavaScript sees them.
// Usage: pnpm build && pnpm start (another terminal) && pnpm test:e2e   (BASE_URL defaults to http://localhost:3000)
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const SLUG = "quax-ledger-apex";
const YOUTUBE = "https://www.youtube.com/watch?v=iFdmdgg4hYI";
const PLAYER = "https://www.youtube-nocookie.com/embed/iFdmdgg4hYI";
const get = async (path) => {
  const res = await fetch(BASE + path);
  return { res, html: (await res.text()).replace(/&amp;/g, "&") };
};
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].flatMap((m) => JSON.parse(m[1]));

test("the home page lists the video, opens YouTube in another tab and links to its watch page", async () => {
  for (const locale of ["es", "en"]) {
    const { html } = await get(`/${locale}`);
    const section = html.slice(html.indexOf('id="videos"'), html.indexOf('id="contacto"'));
    const link = [...section.matchAll(/<a [^>]*>/g)].map((m) => m[0]).find((a) => a.includes(`href="${YOUTUBE}"`));
    assert.ok(link, `${locale}: link to YouTube`);
    assert.match(link, /target="_blank"/);
    assert.match(link, /rel="noopener/);
    assert.match(section, new RegExp(`href="/${locale}/videos/${SLUG}"`));
    assert.doesNotMatch(section, /<iframe/, "the player lives on the watch page only");
    assert.match(html, new RegExp(`href="/${locale}#videos"`), "the menu reaches the section");
  }
});

test("the watch page serves the player and the transcript in its HTML", async () => {
  for (const [locale, said] of [["es", "Se llama prototipo."], ["en", "It's called a prototype."]]) {
    const { res, html } = await get(`/${locale}/videos/${SLUG}`);
    assert.equal(res.status, 200);
    assert.match(html, new RegExp(`<iframe[^>]*src="${PLAYER}"`));
    assert.ok(html.replace(/&#x27;/g, "'").includes(said), `${locale}: transcript`);
    assert.equal(html.match(/<h1/g)?.length, 1);
    assert.match(html, new RegExp(`<link rel="canonical" href="[^"]*/${locale}/videos/${SLUG}"`));
    assert.match(html, /property="og:image" content="[^"]*\/videos\/quax-ledger-apex\.jpg"/);
    const csp = res.headers.get("content-security-policy");
    assert.match(csp ?? "", /frame-src [^;]*https:\/\/www\.youtube-nocookie\.com/);
  }
  assert.equal((await get("/es/videos/does-not-exist")).res.status, 404);
});

test("the watch page and the article about Apex link to each other", async () => {
  const article = "como-funciona-apex-hermes-fleet";
  for (const locale of ["es", "en"]) {
    assert.match((await get(`/${locale}/videos/${SLUG}`)).html, new RegExp(`href="/${locale}/blog/${article}"`));
    assert.match((await get(`/${locale}/blog/${article}`)).html, new RegExp(`href="/${locale}/videos/${SLUG}"`));
  }
});

test("the watch page declares a VideoObject with its key moments", async () => {
  for (const locale of ["es", "en"]) {
    const { html } = await get(`/${locale}/videos/${SLUG}`);
    const blocks = jsonLd(html);
    const video = blocks.find((b) => b["@type"] === "VideoObject");
    assert.ok(video, `${locale}: VideoObject`);
    assert.equal(video.embedUrl, PLAYER);
    assert.equal(video.duration, "PT1M40S");
    assert.equal(video.uploadDate, "2026-12-28T21:16:25-05:00");
    assert.equal(video.inLanguage, "es");
    const thumb = await fetch(BASE + new URL(video.thumbnailUrl[0]).pathname);
    assert.equal(thumb.status, 200);
    assert.match(thumb.headers.get("content-type"), /^image\//);
    assert.equal(video.hasPart.length, 6);
    for (const clip of video.hasPart) {
      assert.equal(clip["@type"], "Clip");
      assert.ok(clip.endOffset > clip.startOffset);
      assert.ok(clip.url.endsWith(`/${locale}/videos/${SLUG}?t=${clip.startOffset}`));
    }
    assert.ok(blocks.some((b) => b["@type"] === "BreadcrumbList"));
  }
});

test("the sitemap and llms.txt list the video", async () => {
  const { html: sitemap } = await get("/sitemap.xml");
  for (const locale of ["es", "en"]) {
    const entry = sitemap.split("<url>").find((u) => u.includes(`<loc>https://mangel14.dev/${locale}/videos/${SLUG}</loc>`) || u.includes(`/${locale}/videos/${SLUG}</loc>`));
    assert.ok(entry, locale);
    assert.ok(entry.includes(`<video:player_loc>${PLAYER}</video:player_loc>`));
    assert.match(entry, /<video:duration>100<\/video:duration>/);
    assert.match(entry, /<video:thumbnail_loc>https?:\/\/[^<]+\.jpg<\/video:thumbnail_loc>/);
  }
  assert.ok((await get("/llms.txt")).html.includes(YOUTUBE));
});
