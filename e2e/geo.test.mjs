// What search engines and AI assistants read for hire-intent queries ("ingeniero de sistemas full stack developer en Bogotá").
// Usage: pnpm build && pnpm start (another terminal) && pnpm test:e2e   (BASE_URL defaults to http://localhost:3000)
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

async function page(path) {
  const res = await fetch(BASE + path);
  const html = await res.text();
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat());
  return { status: res.status, html, blocks, title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "") };
}

const person = (blocks) => blocks.flatMap((b) => [b, b.mainEntity].filter(Boolean)).find((b) => b["@type"] === "Person");

test("the Person keeps its current job title and declares the Full Stack Developer occupation in Bogotá", async () => {
  for (const path of ["/es", "/en"]) {
    const p = person((await page(path)).blocks);
    assert.equal(p?.jobTitle, "Development Lead", path);
    const job = p.hasOccupation;
    assert.equal(job?.["@type"], "Occupation", path);
    assert.equal(job.name, "Full Stack Developer", path);
    assert.equal(job.occupationLocation?.name, "Bogotá", path);
  }
});

test("the resume is a ProfilePage whose main entity is the same Person, next to its breadcrumb", async () => {
  for (const path of ["/es/cv", "/en/cv"]) {
    const { blocks } = await page(path);
    const profile = blocks.find((b) => b["@type"] === "ProfilePage");
    assert.ok(profile, `${path}: ProfilePage`);
    assert.equal(profile.url, BASE.replace(/^http:\/\/localhost:\d+/, "https://mangel14.dev") + path, `${path}: url is the resume`);
    assert.equal(profile.mainEntity?.name, "Miguel Ángel Bonilla Torres", path);
    assert.equal(profile.mainEntity.hasOccupation?.name, "Full Stack Developer", path);
    assert.ok(blocks.some((b) => b["@type"] === "BreadcrumbList"), `${path}: breadcrumb kept`);
  }
});

test("titles name the role and city where they are true, with no language tags", async () => {
  assert.equal((await page("/es")).title, "Ingeniero de Sistemas Full Stack en Bogotá | Miguel Bonilla");
  assert.equal((await page("/en")).title, "Full Stack Systems Engineer in Bogotá | Miguel Bonilla");
  assert.equal((await page("/es/cv")).title, "Hoja de vida de Miguel Bonilla, Ingeniero de Sistemas");
  assert.equal((await page("/en/cv")).title, "Miguel Bonilla's resume: Systems Engineer, Full Stack");
  assert.equal((await page("/es/proyectos")).title, "Proyectos de software: Python, React y Rust | Miguel Bonilla");
  assert.equal((await page("/en/projects")).title, "Software projects: Python, React and Rust | Miguel Bonilla");
  for (const path of ["/es/proyectos/api-auth-hackaton", "/en/projects/api-auth-hackaton"]) {
    const { title } = await page(path);
    assert.doesNotMatch(title, /\((ES|EN)\)/, `${path}: "${title}"`);
    assert.match(title, /FastAPI/, path);
  }
});

test("the home says what Miguel offers, who it is for and where he is, in the server HTML", async () => {
  const cases = { "/es": [/Full Stack/, /empresas/i, /Bogotá/], "/en": [/Full Stack/, /compan(y|ies)/i, /Bogotá/] };
  for (const [path, patterns] of Object.entries(cases)) {
    const { html } = await page(path);
    const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
    const hero = html.match(/<main[\s\S]*?<\/section>/)?.[0] ?? "";
    for (const re of patterns) {
      assert.match(description, re, `${path} description: ${description}`);
      assert.match(hero, re, `${path} hero`);
    }
    assert.ok(description.length >= 70 && description.length <= 155, `${path}: description is ${description.length}`);
  }
});

test("the hire page answers profession, experience, city and work mode first, with a FAQ that matches its FAQPage", async () => {
  for (const [path, words] of Object.entries({
    "/es/contratar": ["Ingeniero de Sistemas", "más de 2 años", "Bogotá", "remoto o presencial"],
    "/en/hire": ["Systems Engineer", "2+ years", "Bogotá", "remote or on-site"],
  })) {
    const { status, html, blocks, title } = await page(path);
    assert.equal(status, 200, path);
    assert.ok(title.length >= 30 && title.length <= 60, `${path}: "${title}" is ${title.length}`);
    const firstParagraph = html.match(/<article[\s\S]*?<p>([\s\S]*?)<\/p>/)?.[1] ?? "";
    for (const w of words) assert.ok(firstParagraph.includes(w), `${path}: first paragraph names "${w}"`);
    const faq = blocks.find((b) => b["@type"] === "FAQPage");
    assert.ok(faq?.mainEntity.length >= 4, `${path}: FAQPage`);
    assert.ok(blocks.some((b) => b["@type"] === "Person"), `${path}: Person`);
    for (const q of faq.mainEntity) assert.ok(decode(html).includes(q.name), `${path}: visible question "${q.name}"`);
  }
  const sitemap = await (await fetch(BASE + "/sitemap.xml")).text();
  assert.match(sitemap, /\/es\/contratar</);
  assert.match(sitemap, /\/en\/hire</);
  assert.match(await (await fetch(BASE + "/llms.txt")).text(), /\/en\/hire/);
  assert.match((await page("/es")).html, /href="\/es\/contratar"/, "linked from the home");
});

test("the language switch of every post leads to its translation, or to the other blog when it has none, never to a 404", async () => {
  // Every published post, read from the sitemap: a fixed example stops being one the day it gets a translation
  const sitemap = await (await fetch(BASE + "/sitemap.xml")).text();
  const posts = new Set([...sitemap.matchAll(/<loc>[^<]*(\/(?:es|en)\/blog\/[a-z0-9-]+)<\/loc>/g)].map((m) => m[1]));
  assert.ok(posts.size > 0, "the sitemap lists posts");
  await Promise.all(
    [...posts].map(async (path) => {
      const [, locale, , slug] = path.split("/");
      const other = locale === "es" ? "en" : "es";
      const translation = `/${other}/blog/${slug}`;
      const { status, html } = await page(path);
      assert.equal(status, 200, path);
      const link = html.match(new RegExp(`<a[^>]*hrefLang="${other}"[^>]*>`))?.[0];
      assert.equal(link?.match(/href="([^"]+)"/)?.[1], posts.has(translation) ? translation : `/${other}/blog`, path);
    })
  );
  for (const blog of ["/es/blog", "/en/blog"]) assert.equal((await fetch(BASE + blog)).status, 200, blog);
});

test("the retired contact card pages redirect to the home, and the vCard the printed QR codes open still works", async () => {
  for (const [path, home] of [["/es/tarjeta", "/es"], ["/en/card", "/en"]]) {
    const res = await fetch(BASE + path, { redirect: "manual" });
    assert.equal(res.status, 308, path);
    assert.equal(new URL(res.headers.get("location"), BASE).pathname, home, path);
  }
  assert.equal((await fetch(BASE + "/api/wallet/google", { redirect: "manual" })).status, 404, "the Wallet pass is gone");
  const vcf = await fetch(BASE + "/contact.vcf");
  assert.equal(vcf.status, 200);
  assert.match(await vcf.text(), /^BEGIN:VCARD/);
  assert.doesNotMatch((await page("/es")).html, /\/es\/tarjeta/, "nothing links to the card");
});
