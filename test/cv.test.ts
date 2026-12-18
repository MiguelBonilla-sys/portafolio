// El CV en PDF dice lo mismo que la página /cv: se regenera con `pnpm cv` cuando cambian los datos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { extractText, getDocumentProxy } from "unpdf";
import projectsEs from "../data/projects.es.json" with { type: "json" };
import projectsEn from "../data/projects.en.json" with { type: "json" };
import experienceEs from "../data/experience.es.json" with { type: "json" };
import experienceEn from "../data/experience.en.json" with { type: "json" };
import messagesEs from "../messages/es.json" with { type: "json" };
import messagesEn from "../messages/en.json" with { type: "json" };

type Project = { links: { demo: string | null }; id: string; title: string; description: string; status: string; hidden?: boolean; context?: string; cv?: string[]; cvDate?: string };
type Job = { title: string; place: string; description: string; highlights?: string[]; cv?: string[]; gpa?: string; type: string };

const LOCALES = {
  es: { projects: projectsEs as Project[], experience: experienceEs as Job[], messages: messagesEs },
  en: { projects: projectsEn as Project[], experience: experienceEn as Job[], messages: messagesEn },
};

// Mismo arreglo que app/[locale]/cv/page.tsx, leído del archivo para no duplicarlo
const page = readFileSync(new URL("../app/[locale]/cv/page.tsx", import.meta.url), "utf8");
const CV_PROJECTS = JSON.parse(page.match(/const CV_PROJECTS = (\[[^\]]*\])/)![1]) as string[];

// The CV prints " | " and " - " where the site data uses " · " and " — "
const norm = (s: string) => s.replaceAll("·", "|").replaceAll("—", "-").replace(/\s+/g, " ").trim().toLowerCase();

async function pdfText(locale: string) {
  const file = readFileSync(new URL(`../public/cv/miguel-bonilla-cv-${locale}.pdf`, import.meta.url));
  const pdf = await getDocumentProxy(new Uint8Array(file));
  const { text, totalPages } = await extractText(pdf, { mergePages: true });
  return { text: norm(text), totalPages };
}

for (const [locale, { projects, experience, messages }] of Object.entries(LOCALES)) {
  test(`CV en PDF (${locale}) coincide con los datos del sitio`, async () => {
    const { text, totalPages } = await pdfText(locale);
    // Hasta dos páginas: la experiencia con logros medibles y la formación completa no caben en una
    assert.ok(totalPages <= 2, `${totalPages} páginas`);
    assert.ok(text.includes(norm(messages.cv.role)), "titular");
    // English parsers (OpenResume) only read an ASCII name and a "City, ST" location; the Spanish CV keeps the accents
    if (locale === "en") {
      assert.ok(text.includes("miguel angel bonilla torres") && text.includes("bogota, dc, colombia"), "nombre y ubicación legibles por ATS");
      for (const school of ["university of san buenaventura", "sergio arboleda university", "national university of colombia"]) assert.ok(text.includes(school), school);
    } else assert.ok(text.includes("miguel ángel bonilla torres"), "nombre con tilde");
    const graded = experience.filter((j) => j.gpa);
    assert.equal(graded.length, 3, "promedio en las tres formaciones");
    for (const job of graded) assert.match(text, new RegExp(`${norm(messages.cv.gpa)}: ?${job.gpa!.replace(/[./]/g, "\\$&")}`), `promedio ${job.gpa}`);
    assert.ok(text.includes("miguelangelboto09@gmail.com") && text.includes("+57 315 002 4744"), "contacto vigente");
    assert.ok(text.includes(norm(messages.cv.summaryText)), "perfil");
    assert.ok(text.includes(norm(messages.cv.languagesText)), "idiomas");
    assert.ok(text.includes(norm(messages.cv.competencies)) && text.includes(norm(messages.cv.competenciesText)), "competencias");
    assert.ok(text.includes(norm(messages.cv.availabilityText)), "disponibilidad");
    for (const job of experience) {
      assert.ok(text.includes(norm(job.title)), `cargo: ${job.title}`);
      for (const part of job.place.split(" · ")) assert.ok(text.includes(norm(part)), `lugar: ${part}`);
      for (const line of job.cv ?? job.highlights ?? [job.description]) assert.ok(text.includes(norm(line)), `logro: ${line.slice(0, 60)}`);
    }
    for (const id of CV_PROJECTS) {
      const p = projects.find((x) => x.id === id);
      assert.ok(p && !p.hidden, `proyecto del CV inexistente u oculto: ${id}`);
      assert.ok(text.includes(norm(p.title)), `título: ${p.title}`);
      for (const line of p.cv ?? [p.description]) assert.ok(text.includes(norm(line)), `proyecto desactualizado: ${p.id}`);
      if (p.context) assert.ok(text.includes(norm(p.context.replace(` · ${p.cvDate}`, ""))), `contexto: ${p.id}`);
      assert.ok(p.cvDate && text.includes(norm(p.cvDate)), `fecha del proyecto: ${p.id}`);
      const demo = p.links.demo?.replace(/^https:\/\//, "").replace(/\/$/, "");
      if (demo) assert.ok(text.includes(norm(demo.split("/")[0])), `enlace de la demo: ${p.id}`);
    }
    for (const p of projects.filter((x) => x.status === "unverified" || x.hidden)) {
      assert.ok(!text.includes(norm(p.title)), `proyecto sin evidencia en el CV: ${p.id}`);
    }
    assert.doesNotMatch(text, /api_auth_hackaton/i, "enlace al repositorio con credenciales expuestas");
  });
}

async function pdfLines(locale: string) {
  const file = readFileSync(new URL(`../public/cv/miguel-bonilla-cv-${locale}.pdf`, import.meta.url));
  const pdf = await getDocumentProxy(new Uint8Array(file));
  const pages: string[][] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const lines: string[] = [];
    let line = "";
    for (const item of (await (await pdf.getPage(n)).getTextContent()).items as { str: string; hasEOL: boolean }[]) {
      line += item.str;
      if (item.hasEOL) {
        if (line.trim()) lines.push(norm(line));
        line = "";
      }
    }
    if (line.trim()) lines.push(norm(line));
    pages.push(lines);
  }
  return pages;
}

for (const [locale, { projects, experience }] of Object.entries(LOCALES)) {
  // Parsers like OpenResume read each printed line without a bullet glyph as its own description,
  // so every bullet must fit on one line
  test(`CV (${locale}): every bullet fits on one line`, async () => {
    const lines = new Set((await pdfLines(locale)).flat());
    const bullets = [
      ...experience.flatMap((j) => j.cv ?? j.highlights ?? [j.description]),
      ...projects.filter((p) => CV_PROJECTS.includes(p.id)).flatMap((p) => p.cv ?? [p.description]),
    ];
    const wrapped = bullets.filter((b) => !lines.has(norm(b)));
    assert.deepEqual(wrapped, [], "bullets that wrap onto a second line");
  });

  // pdf.js gives the last line of a page no line break, so OpenResume glues it to the first line of the
  // next page and loses the next item start. Page 1 must end on the last project's technologies line,
  // whose glue with its "Demo:" line is still no description.
  test(`CV (${locale}): the page break falls after the last project's technologies line`, async () => {
    const pages = await pdfLines(locale);
    assert.equal(pages.length, 2);
    const p = projects.find((x) => x.id === CV_PROJECTS.at(-1))!;
    assert.ok(pages[0].at(-1)!.includes(norm(p.context!.replace(` · ${p.cvDate}`, ""))), `page 1 ends on: "${pages[0].at(-1)}"`);
    assert.ok(pages[1][0].startsWith("demo:"), `page 2 starts with: "${pages[1][0]}"`);
  });
}
