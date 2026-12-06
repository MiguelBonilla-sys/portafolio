// Titles, meta descriptions and structured data that a Screaming Frog crawl flagged. No browser needed.
// Usage: pnpm build && pnpm start (another terminal) && pnpm test:e2e   (BASE_URL defaults to http://localhost:3000)
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

async function head(path) {
  const html = await (await fetch(BASE + path)).text();
  return {
    html,
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
    description: decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ""),
  };
}

test("blog and card titles fit 30 to 60 characters, and the two blog titles differ by language", async () => {
  const titles = {};
  for (const path of ["/es/blog", "/en/blog", "/es/tarjeta", "/en/card"]) {
    titles[path] = (await head(path)).title;
    assert.ok(titles[path].length >= 30 && titles[path].length <= 60, `${path}: "${titles[path]}" is ${titles[path].length}`);
  }
  assert.notEqual(titles["/es/blog"], titles["/en/blog"]);
});

test("meta descriptions stay within 155 characters on the pages that used to overflow", async () => {
  const paths = [
    "/es",
    "/en",
    "/es/cv",
    "/en/cv",
    "/es/proyectos/quadship",
    "/en/projects/quadship",
    "/es/proyectos/bikans",
    "/en/projects/bikans",
    "/es/proyectos/idn-phishing-detector",
    "/es/proyectos/portafolio-content-engine",
    "/es/proyectos/taskflow",
    "/es/tarjeta",
    "/en/card",
  ];
  for (const path of paths) {
    const { description } = await head(path);
    assert.ok(description.length > 0 && description.length <= 155, `${path}: ${description.length} characters`);
  }
});

test("blog and resume pages declare a BreadcrumbList, like the rest of the site", async () => {
  for (const path of ["/es/blog", "/en/blog", "/es/cv", "/en/cv"]) {
    const { html } = await head(path);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const crumbs = blocks.find((b) => b["@type"] === "BreadcrumbList");
    assert.ok(crumbs, `${path}: BreadcrumbList`);
    assert.equal(crumbs.itemListElement.length, 2, path);
    assert.ok(crumbs.itemListElement.every((i) => /^https?:\/\//.test(i.item)), `${path}: absolute URLs`);
  }
});

test("the CV PDFs name themselves as canonical in an HTTP Link header, since a PDF has no <head>", async () => {
  for (const file of ["miguel-bonilla-cv-es.pdf", "miguel-bonilla-cv-en.pdf"]) {
    const res = await fetch(`${BASE}/cv/${file}`);
    assert.equal(res.status, 200, file);
    assert.equal(res.headers.get("content-type"), "application/pdf", file);
    // The host comes from NEXT_PUBLIC_SITE_URL at build time, so only the path and the absolute form are fixed
    assert.match(res.headers.get("link") ?? "", new RegExp(`^<https?://[^>]+/cv/${file.replace(".", "\\.")}>; rel="canonical"$`), file);
  }
});

test("every project page opens with its own H2, so no two projects share their first heading", async () => {
  for (const [base, list] of [["/es/proyectos", "/es/proyectos"], ["/en/projects", "/en/projects"]]) {
    const slugs = new Set((await (await fetch(BASE + `${list}`)).text()).match(new RegExp(`href="${base}/[a-z0-9-]+"`, "g")) ?? []);
    const home = await (await fetch(BASE + base.replace(/\/[^/]+$/, ""))).text();
    for (const m of home.matchAll(new RegExp(`href="(${base}/[a-z0-9-]+)"`, "g"))) slugs.add(`href="${m[1]}"`);
    const paths = [...slugs].map((s) => s.slice(6, -1));
    assert.ok(paths.length >= 8, `${base}: found ${paths.length} project links`);
    const firstH2 = new Map();
    for (const path of paths) {
      const html = await (await fetch(BASE + path)).text();
      const h2 = decode((html.match(/<h2[^>]*>(.*?)<\/h2>/s)?.[1] ?? "").replace(/<[^>]+>/g, ""));
      const title = decode(html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]+>/g, "") ?? "");
      assert.ok(h2.includes(title), `${path}: first H2 "${h2}" should name "${title}"`);
      assert.ok(!firstH2.has(h2), `${path}: first H2 "${h2}" repeats ${firstH2.get(h2)}`);
      firstH2.set(h2, path);
    }
  }
});
