import matter from "gray-matter";
import { z } from "zod";
import { assertNoPendingData } from "../lib/blog.ts";
import type { GitHubClient } from "./lib/github.ts";
import { logError } from "./lib/redact.ts";
import { esc, type TelegramClient } from "./lib/telegram.ts";
import { dateIn } from "./lib/text.ts";

// Posts written by hand live in content/blog/<locale>/<slug>.mdx with `draft: true`. The daily cron publishes
// the ones whose date has come (content/blog-schedule.json) by flipping draft to false on the main branch,
// which Vercel deploys like any other push, and then sends the author a starting kit for LinkedIn.
// The LinkedIn text itself is written by the author, never generated or posted from here.

export const SCHEDULE_PATH = "content/blog-schedule.json";
const LOCALES = ["es", "en"] as const;
type Locale = (typeof LOCALES)[number];

const scheduleSchema = z.array(z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), publishAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }));

export interface PostInfo {
  locale: Locale;
  title: string;
  summary: string;
  tags: string[];
}

export interface ScheduledDeps {
  github: GitHubClient;
  telegram: TelegramClient;
  siteUrl: string;
  timezone: string;
}

/** Frontmatter edit only: the post goes live today, so draft turns false and the date becomes the publish date */
export function publishMdx(raw: string, publishAt: string): string {
  const end = raw.indexOf("\n---", 3);
  if (!raw.startsWith("---") || end < 0) return raw;
  const front = raw.slice(0, end);
  if (!/^draft:\s*true\s*$/m.test(front)) return raw;
  const next = front.replace(/^draft:\s*true\s*$/m, "draft: false").replace(/^date:\s*.*$/m, `date: "${publishAt}"`);
  return next + raw.slice(end);
}

/** Up to 3 hashtags from the post tags: ASCII letters and digits, no accents, no repeats */
export function hashtagsFrom(tags: string[]): string[] {
  const out: string[] = [];
  for (const tag of tags) {
    const word = tag
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .split(/[^A-Za-z0-9]+/)
      .filter(Boolean)
      .map((w) => (w === w.toUpperCase() ? w : w[0].toUpperCase() + w.slice(1)))
      .join("");
    if (word && !out.includes(`#${word}`)) out.push(`#${word}`);
    if (out.length === 3) break;
  }
  return out;
}

/**
 * What the author needs to write the LinkedIn post: where it goes, a starting point taken from the post,
 * the rules of docs/content-style-guide.md section 6, and the first comment. No draft text is generated.
 */
export function linkedinKit(posts: PostInfo[], slug: string, siteUrl: string, now: Date, timezone: string): string {
  const url = (l: Locale) => `${siteUrl.replace(/\/$/, "")}/${l}/blog/${slug}`;
  const base = posts.find((p) => p.locale === "en") ?? posts[0];
  const weekday = new Intl.DateTimeFormat("es", { timeZone: timezone, weekday: "long" }).format(now);
  const tags = hashtagsFrom(base.tags);
  return [
    `<b>Publicado en la página</b>: ${esc(base.title)}`,
    ...posts.map((p) => `${p.locale}: ${esc(url(p.locale))}`),
    "(Vercel tarda unos minutos en desplegarlo.)",
    "",
    "<b>Kit para tu LinkedIn</b> (el texto lo escribes tú)",
    `Cuándo: martes o jueves temprano; hoy es ${esc(weekday)}.`,
    "Idioma: inglés por defecto, 1 de cada 3 en español.",
    "",
    "1. Primera línea: un hecho tuyo del post, no una pregunta ni una promesa. Punto de partida (resumen del post):",
    `«${esc(base.summary)}»`,
    "2. Cuerpo: qué decidiste y por qué, 150 a 300 palabras, párrafos de 1 a 3 frases, sin viñetas con emojis.",
    "3. Cierre: una pregunta técnica concreta que solo alguien del área pueda responder, o nada.",
    `4. Hashtags (máx. 3, al final; salen de las etiquetas del post, cámbialos por los más específicos): ${esc(tags.join(" ") || "ninguno")}`,
    `5. Primer comentario (el enlace nunca va en el cuerpo): «Full write-up: ${esc(url(base.locale))}»`,
    "",
    "Antes de publicar: cada cifra es tuya o tiene fuente, sin marcas de plantilla, y lo dirías así en una conversación.",
  ].join("\n");
}

/** Publishes every scheduled post that is due and tells the author. Returns report lines for the cron response. */
export async function publishDuePosts(deps: ScheduledDeps, now: Date): Promise<string[]> {
  const rawSchedule = await deps.github.getFile(SCHEDULE_PATH);
  if (!rawSchedule) return [];
  let json: unknown;
  try {
    json = JSON.parse(rawSchedule);
  } catch {
    json = null;
  }
  const parsed = scheduleSchema.safeParse(json);
  if (!parsed.success) {
    await deps.telegram.sendMessage(`<code>${SCHEDULE_PATH}</code> no es válido (espero una lista de {slug, publishAt}). No publiqué nada.`);
    return ["calendario de posts inválido"];
  }
  const today = dateIn(deps.timezone, now);
  const report: string[] = [];
  for (const { slug, publishAt } of parsed.data.filter((e) => e.publishAt <= today)) {
    const changes: { path: string; content: string; info: PostInfo }[] = [];
    const live: PostInfo[] = [];
    let blocked = "";
    for (const locale of LOCALES) {
      const path = `content/blog/${locale}/${slug}.mdx`;
      const raw = await deps.github.getFile(path);
      if (!raw) continue;
      const { data } = matter(raw);
      const info: PostInfo = { locale, title: String(data.title ?? slug), summary: String(data.summary ?? ""), tags: Array.isArray(data.tags) ? data.tags.map(String) : [] };
      const content = publishMdx(raw, publishAt);
      if (content === raw) {
        live.push(info);
        continue;
      }
      try {
        assertNoPendingData(content, path);
      } catch {
        blocked = `${path} todavía tiene un marcador [DATO?]`;
        break;
      }
      changes.push({ path, content, info });
    }
    if (blocked) {
      await deps.telegram.sendMessage(`No publiqué «${esc(slug)}»: ${esc(blocked)}. Complétalo y mañana lo intento de nuevo.`);
      report.push(`post bloqueado: ${slug}`);
      continue;
    }
    if (changes.length === 0) continue; // already live (or no files): nothing to do, no repeated kit
    for (const c of changes) await deps.github.putFile(c.path, c.content, `feat(blog): publish ${slug} (${c.info.locale})`);
    const posts = [...live, ...changes.map((c) => c.info)].sort((a, b) => a.locale.localeCompare(b.locale));
    await deps.telegram.sendMessage(linkedinKit(posts, slug, deps.siteUrl, now, deps.timezone));
    report.push(`post publicado: ${slug}`);
  }
  return report;
}

/** Same as publishDuePosts, but a failure becomes a report line instead of stopping the rest of the daily cron */
export async function publishDuePostsSafely(deps: ScheduledDeps, now: Date): Promise<string[]> {
  try {
    return await publishDuePosts(deps, now);
  } catch (e) {
    logError("scheduled-posts", e);
    return ["error al publicar posts programados"];
  }
}
