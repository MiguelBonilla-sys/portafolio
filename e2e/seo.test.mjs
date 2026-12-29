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

test("blog titles fit 30 to 60 characters, and the two blog titles differ by language", async () => {
  const titles = {};
  for (const path of ["/es/blog", "/en/blog"]) {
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
    "/es/proyectos/etl-parcial",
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

async function projectPaths(locale) {
  const base = locale === "es" ? "/es/proyectos" : "/en/projects";
  const found = new Set();
  for (const page of [base, `/${locale}`]) {
    const html = await (await fetch(BASE + page)).text();
    for (const m of html.matchAll(new RegExp(`href="(${base}/[a-z0-9-]+)"`, "g"))) found.add(m[1]);
  }
  assert.ok(found.size >= 6, `${base}: found ${found.size} project links`);
  return [...found];
}

test("every project page opens with its own H2, so no two projects share their first heading", async () => {
  for (const locale of ["es", "en"]) {
    const firstH2 = new Map();
    for (const path of await projectPaths(locale)) {
      const html = await (await fetch(BASE + path)).text();
      const h2 = decode((html.match(/<h2[^>]*>(.*?)<\/h2>/s)?.[1] ?? "").replace(/<[^>]+>/g, ""));
      const title = decode(html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]+>/g, "") ?? "");
      assert.ok(h2.includes(title), `${path}: first H2 "${h2}" should name "${title}"`);
      assert.ok(!firstH2.has(h2), `${path}: first H2 "${h2}" repeats ${firstH2.get(h2)}`);
      firstH2.set(h2, path);
    }
  }
});

test("every page has its own title of at most 60 characters, and the social titles match it", async () => {
  const seen = new Map();
  const paths = ["/es", "/en", ...(await projectPaths("es")), ...(await projectPaths("en"))];
  for (const path of paths) {
    const { html, title } = await head(path);
    assert.ok(title.length >= 30 && title.length <= 60, `${path}: "${title}" is ${title.length} characters`);
    assert.ok(!seen.has(title), `${path}: title "${title}" repeats ${seen.get(title)}`);
    seen.set(title, path);
    const og = decode(html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] ?? "");
    assert.ok(!seen.has(`og:${og}`) || og === "", `${path}: og:title "${og}" repeats ${seen.get(`og:${og}`)}`);
    seen.set(`og:${og}`, path);
  }
});

test("the blog index has a heading under the page title, with or without posts", async () => {
  for (const path of ["/es/blog", "/en/blog"]) {
    const { html } = await head(path);
    assert.match(html, /<h2[^>]*>[^<]+<\/h2>/, `${path}: H2`);
  }
});

test("the RSS feeds are served with the generic XML type that crawlers detect in the body", async () => {
  for (const path of ["/es/feed.xml", "/en/feed.xml"]) {
    const res = await fetch(BASE + path);
    assert.equal(res.status, 200, path);
    assert.equal(res.headers.get("content-type"), "application/xml; charset=utf-8", path);
    assert.match(await res.text(), /<rss version="2\.0"/, path);
  }
});

test("project pages keep one H2 per case-study section: the side panels and the closing blocks are not H2", async () => {
  const html = await (await fetch(`${BASE}${(await projectPaths("es"))[0]}`)).text();
  const h2 = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gs)].map((m) => decode(m[1].replace(/<[^>]+>/g, "")));
  for (const shared of ["Stack", "En esta página", "Otros proyectos", "¿Te interesa este tipo de trabajo?"]) {
    assert.ok(!h2.includes(shared), `"${shared}" should not be an H2`);
  }
  assert.ok(h2.length >= 1);
});

const h2Texts = (html) => [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/gs)].map((m) => decode(m[1].replace(/<[^>]+>/g, "")));

test("no H2 text repeats across the project pages of a language: the section names carry the project", async () => {
  for (const locale of ["es", "en"]) {
    const seen = new Map();
    for (const path of await projectPaths(locale)) {
      for (const h2 of h2Texts(await (await fetch(BASE + path)).text())) {
        assert.ok(!seen.has(h2), `${path}: H2 "${h2}" repeats ${seen.get(h2)}`);
        seen.set(h2, path);
      }
    }
  }
});

test("the Spanish and English homes share no H2 text", async () => {
  const es = h2Texts(await (await fetch(`${BASE}/es`)).text());
  const en = h2Texts(await (await fetch(`${BASE}/en`)).text());
  assert.deepEqual(es.filter((h2) => en.includes(h2)), []);
});

test("the bare root only switches language by 307, and nothing links to it", async () => {
  for (const [accept, target] of [["es-CO,es;q=0.9", "/es"], ["en-US,en;q=0.9", "/en"]]) {
    const res = await fetch(`${BASE}/`, { redirect: "manual", headers: { "accept-language": accept } });
    assert.equal(res.status, 307, accept);
    assert.equal(new URL(res.headers.get("location"), BASE).pathname, target, accept);
  }
  // Only the site's own host or a bare "/" counts: links to other domains (coordenadas.co, bikans.com) end in "/" too
  const bareRoot = /href="(?:https:\/\/mangel14\.dev\/?|\/)"/;
  for (const path of ["/es", "/en", "/es/blog", "/en/projects"]) {
    assert.doesNotMatch(await (await fetch(BASE + path)).text(), bareRoot, `${path} links to /`);
  }
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  assert.doesNotMatch(sitemap, /<loc>https?:\/\/[^<\/]+\/?<\/loc>/, "the sitemap lists /");
  assert.doesNotMatch(sitemap, bareRoot, "the sitemap hreflang points to /");
});

test("a project taken out of the portfolio answers 308 to the projects section of its home, not 404", async () => {
  for (const [path, to] of [["/es/proyectos/redes-sockets", "/es#proyectos"], ["/en/projects/flask-api", "/en#proyectos"]]) {
    const res = await fetch(BASE + path, { redirect: "manual" });
    assert.equal(res.status, 308, path);
    assert.equal(new URL(res.headers.get("location"), BASE).href, BASE + to, path);
  }
});

test("the home Person names the full name visibly and lists the unaccented spelling the profiles use", async () => {
  for (const path of ["/es", "/en"]) {
    const { html } = await head(path);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const nodes = blocks.flat().flatMap((b) => [b, b.mainEntity].filter(Boolean));
    const person = nodes.find((b) => b["@type"] === "Person");
    assert.equal(person?.name, "Miguel Ángel Bonilla Torres", path);
    assert.ok(person.alternateName.includes("Miguel Angel Bonilla Torres"), path);
    assert.ok(html.includes(">Miguel Ángel Bonilla Torres<"), `${path}: full name visible`);
  }
});

test("every project is reachable from other projects, and the CV leads to the hiring page", async () => {
  const main = async (path) => {
    const html = await (await fetch(BASE + path)).text();
    return html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  };
  for (const [locale, projects, hire] of [["es", "/es/proyectos/", "/es/contratar"], ["en", "/en/projects/", "/en/hire"]]) {
    const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
    const paths = [...new Set([...sitemap.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]).filter((p) => p.startsWith(projects)))];
    const pages = await Promise.all(paths.map(main));
    for (const path of paths) {
      const from = pages.filter((html, i) => paths[i] !== path && html.includes(`href="${path}"`)).length;
      assert.ok(from >= 2, `${path}: linked from ${from} other projects`);
    }
    assert.ok((await main(`/${locale}/cv`)).includes(`href="${hire}"`), `${locale}: CV → ${hire}`);
  }
});
