// Consistencia entre canales (GEO): un buscador o un asistente de IA que lea el sitio, el CV, el perfil de
// LinkedIn, los datos estructurados o el prompt del agente debe encontrar los mismos hechos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import projects from "../data/projects.en.json" with { type: "json" };
import experience from "../data/experience.en.json" with { type: "json" };
import es from "../messages/es.json" with { type: "json" };
import en from "../messages/en.json" with { type: "json" };

const ROOT = new URL("..", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const POSITIONING = "Systems Engineer · Full Stack · Python, React & Linux (Fedora)";

/** Todo lo que se publica o alimenta lo que se publica */
const PUBLIC_SURFACES = [
  "messages/es.json",
  "messages/en.json",
  "data/projects.es.json",
  "data/projects.en.json",
  "data/experience.es.json",
  "data/experience.en.json",
  "lib/jsonld.ts",
  "app/llms.txt/route.ts",
  "app/[locale]/opengraph-image.tsx",
  "app/[locale]/cv/page.tsx",
  "lib/card.ts",
  "agent/prompts.ts",
  "docs/linkedin-profile.md",
  ...["es", "en"].flatMap((l) => readdirSync(join(ROOT, "content/blog", l)).map((f) => `content/blog/${l}/${f}`)),
];

test("el mismo posicionamiento en hero, metadata, CV, JSON-LD, imagen OG, llms.txt, LinkedIn y el prompt del agente", () => {
  assert.equal(en.hero.role, POSITIONING);
  assert.equal(en.cv.role, en.hero.role);
  assert.equal(es.cv.role, es.hero.role);
  // The home title is capped at 60 characters (search results cut it there): role and city first, the name last
  assert.match(en.meta.title, /^Full Stack Systems Engineer in Bogotá \| Miguel Bonilla$/);
  assert.match(es.meta.title, /^Ingeniero de Sistemas Full Stack en Bogotá \| Miguel Bonilla$/);
  assert.ok(en.meta.title.length <= 60 && es.meta.title.length <= 60);
  assert.match(read("lib/jsonld.ts"), /jobTitle: "Development Lead"/);
  assert.match(read("app/[locale]/opengraph-image.tsx"), /SYSTEMS ENGINEER · FULL STACK<\/div>\s*<div[^>]*>PYTHON · REACT · LINUX \(FEDORA\)/);
  assert.match(read("app/llms.txt/route.ts"), /Systems Engineer and Full Stack Engineer \(Python, React & Linux\/Fedora\)/);
  assert.ok(read("docs/linkedin-profile.md").includes(`\`${POSITIONING} |`), "titular recomendado de LinkedIn");
  assert.match(read("agent/prompts.ts"), /Ingeniero de Sistemas y Full Stack Engineer \(Python, React y Linux\/Fedora\)/);
});

test("ninguna superficie pública repite afirmaciones retiradas o contradichas por los repositorios", () => {
  const banned: [RegExp, string][] = [
    [/Full Stack AI Engineer/, "titular anterior"],
    [/\bAI Engineer\b/, "título que no corresponde a un cargo real"],
    [/359 (pruebas|automated tests|tests)/i, "cifra que el repositorio de la tesis no registra"],
    [/(agentes sobre|agents built on|built on) LlamaStack/i, "la tesis ya no usa LlamaStack para los agentes"],
    [/github\.com\/MiguelBonilla-sys\/API_AUTH_HACKATON/i, "repositorio con credenciales expuestas sin limpiar"],
  ];
  const hits = PUBLIC_SURFACES.flatMap((file) => banned.filter(([re]) => re.test(read(file))).map(([, why]) => `${file}: ${why}`));
  assert.deepEqual(hits, []);
});

test("la experiencia declarada es la misma en todas partes (años, cargos y empleadores)", () => {
  const years = new Set<string>();
  for (const file of PUBLIC_SURFACES) for (const m of read(file).matchAll(/(\d+)\+? (?:años|years)(?: de experiencia| of (?:professional )?experience| profesionales| professional| en producción| in production)/g)) years.add(m[1]);
  assert.deepEqual([...years], ["2"], `años de experiencia declarados: ${[...years].join(", ")}`);
  const linkedin = read("docs/linkedin-profile.md");
  for (const job of experience.filter((e) => e.type === "work")) {
    const company = job.place.split(" · ")[0];
    // Los cargos de una misma empresa van agrupados bajo un solo encabezado de empresa
    assert.ok(linkedin.includes(`### ${company}`), `LinkedIn: empresa ${company}`);
    assert.ok(linkedin.includes(`${job.title} · ${job.date.replace(" — ", " – ")}`), `LinkedIn: ${job.title} y sus fechas en ${company}`);
  }
});

test("Coordenadas publica el ascenso a Development Lead vigente y conserva el historial de Full Stack Developer", () => {
  const lead = experience.find((job) => job.title === "Development Lead");
  const frontend = experience.find((job) => job.title === "Full Stack Developer");
  assert.equal(lead?.date, "Nov 2026 — Present");
  assert.equal(lead?.place, "Coordenadas.co · Bogotá, Colombia (Remote)");
  assert.equal(frontend?.date, "Sep 2025 — Oct 2026");
  assert.equal(frontend?.place, "Coordenadas.co · Bogotá, Colombia (Remote)");
  assert.equal(experience[0]?.title, "Development Lead");
  const spanish = JSON.parse(read("data/experience.es.json")) as typeof experience;
  const sLead = spanish.find((job) => job.title === "Development Lead");
  const sFrontend = spanish.find((job) => job.title === "Full Stack Developer");
  assert.equal(sLead?.date, "Nov 2026 — Actualidad");
  assert.equal(sFrontend?.date, "Sep 2025 — Oct 2026");
  assert.equal(en.hero.factNowValue, "Development Lead · Coordenadas.co");
  assert.equal(es.hero.factNowValue, "Development Lead · Coordenadas.co");
  assert.match(read("app/llms.txt/route.ts"), /joined Coordenadas\.co \(https:\/\/coordenadas\.co\/, remote\) as a Full Stack Developer in September 2025 and became its Development Lead effective November 2026/);
  const record = JSON.parse(read("content/experience/development-lead-2026.json"));
  assert.equal(record.effectiveDate, "2026-11-01");
  assert.equal(record.status, "published");
  assert.equal(lead?.description, record.en.description);
  assert.equal(sLead?.description, record.es.description);
});

test("los proyectos sin código público no se presentan como trabajo verificable en LinkedIn ni en el CV", () => {
  const unverified = projects.filter((p) => p.status === "unverified");
  const linkedin = read("docs/linkedin-profile.md").split("## Proyectos")[1];
  const cv = read("app/[locale]/cv/page.tsx").match(/CV_PROJECTS = \[([^\]]+)\]/)![1];
  for (const p of unverified) {
    assert.ok(!linkedin.includes(p.title.split(":")[0]), `LinkedIn menciona ${p.id}`);
    assert.ok(!cv.includes(`"${p.id}"`), `el CV incluye ${p.id}`);
  }
});

test("los artículos enlazan proyectos que existen, con categoría válida y fuentes https", () => {
  const ids = new Set(projects.map((p) => p.id));
  for (const l of ["es", "en"]) {
    for (const f of readdirSync(join(ROOT, "content/blog", l))) {
      const text = read(`content/blog/${l}/${f}`);
      const refs = text.match(/^projects: \[([^\]]*)\]/m)?.[1].match(/[\w-]+/g) ?? [];
      for (const id of refs) assert.ok(ids.has(id), `${f}: proyecto inexistente ${id}`);
      assert.match(text, /^category: "?(software|backend|frontend|security|ai|automation)"?$/m, `${f}: categoría`);
      for (const url of text.match(/url: "([^"]+)"/g) ?? []) assert.match(url, /url: "https:\/\//, `${f}: ${url}`);
    }
  }
});

test("Sibartech figura como freelance en todas las superficies que la nombran", () => {
  const offenders = PUBLIC_SURFACES.filter((file) => {
    const text = read(file);
    return /Sibartech/.test(text) && !/freelance/i.test(text);
  });
  assert.deepEqual(offenders, []);
  for (const job of experience.filter((e) => e.id === "sibartech")) assert.match(job.place, /Freelance/);
});

test("Coordenadas.co se referencia con su sitio y su página de LinkedIn, sin declarar su Organization", () => {
  const jsonld = read("lib/jsonld.ts");
  assert.match(jsonld, /worksFor: \{ "@type": "Organization", name: COORDENADAS\.name, url: COORDENADAS\.url, sameAs: \[COORDENADAS\.linkedin\] \}/);
  const orgs = read("lib/orgs.ts");
  assert.match(orgs, /url: "https:\/\/coordenadas\.co\/"/);
  assert.match(orgs, /linkedin: "https:\/\/www\.linkedin\.com\/company\/coordenadas-co\/"/);
  assert.match(orgs, /url: "https:\/\/bikans\.com\/"/);
  // Los enlaces a empresas conservan el origen de la visita (sin noreferrer) y son editoriales (sin nofollow)
  assert.match(orgs, /ORG_LINK_REL = "noopener"/);
  const bikans = projects.find((p) => p.id === "bikans")!;
  assert.match(bikans.context ?? "", /Coordenadas\.co for Bikans/);
});

test("the blog post author carries the same profile links as the home Person", () => {
  const jsonld = read("lib/jsonld.ts");
  const post = jsonld.slice(jsonld.indexOf("export function blogPostingSchema"));
  assert.match(post.slice(0, post.indexOf("citation:")), /sameAs: \[GITHUB_URL, LINKEDIN_URL, X_URL, YOUTUBE_URL, DEVTO_URL\]/);
  assert.equal(jsonld.split("sameAs: [GITHUB_URL, LINKEDIN_URL, X_URL, YOUTUBE_URL, DEVTO_URL]").length - 1, 2);
  assert.match(read("app/llms.txt/route.ts"), /YouTube: \$\{YOUTUBE_URL\}/);
  assert.match(read("app/llms.txt/route.ts"), /dev\.to: \$\{DEVTO_URL\}/);
});

// The project social cards only exist under the internal /proyectos/ route: /en/projects/<id>/opengraph-image is a 404.
test("hire page loads project images from the internal route", () => {
  assert.match(read("app/[locale]/contratar/page.tsx"), /src=\{`\/\$\{locale\}\/proyectos\/\$\{p\.id\}\/opengraph-image`\}/);
});

test("links between pages of the site go straight to the page in the article's language", () => {
  for (const locale of ["es", "en"]) {
    const dir = new URL(`../content/blog/${locale}/`, import.meta.url);
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".mdx"))) {
      const links = [...readFileSync(new URL(file, dir), "utf8").matchAll(/(?<!!)\[[^\]]*\]\((?:https:\/\/mangel14\.dev)?(\/[^)\s]*|(?<=dev))\)/g)].map((m) => m[1]);
      for (const link of links) {
        assert.match(link, new RegExp(`^/${locale}(?:[/#]|$)`), `${locale}/${file}: "${link}"`);
        assert.doesNotMatch(link, locale === "es" ? /^\/es\/(projects|hire|privacy)/ : /^\/en\/(proyectos|contratar|privacidad)/, `${locale}/${file}: "${link}"`);
      }
    }
  }
});
