// Drafts written outside this deploy (the Hermes "lux" profile). They enter the same LangGraph thread
// and content_log row as a piece drafted here, paused at the human review, after the same deterministic
// checks. No LLM call, no Telegram message, and nothing in this module can approve or publish.
import { z } from "zod";
import { ARTICLE_TYPES, CATEGORIES } from "../lib/taxonomy.ts";
import { assertTransition, contentHash, type EditorialStatus } from "./editorial.ts";
import { blockers, blogSchema, buildVisuals, checkFacts, sealDraft, slidesSchema, traceClaims, type compileGraph } from "./graph.ts";
import { injectionWarning, LIMITS, type SourceDoc } from "./inputs.ts";
import type { ContentStore } from "./lib/db.ts";
import { dateIn, slugify } from "./lib/text.ts";
import type { Research, State } from "./state.ts";

export const DRAFT_SOURCE_TYPE = "agent_draft";
/** Only a piece waiting for the author, with nothing published or scheduled, can be rewritten */
const EDITABLE: EditorialStatus[] = ["awaiting_review", "blocked"];
const LOCK_TTL = 5 * 60_000;

const line = (max: number) => z.string().trim().min(1).max(max);

// The graph schemas drop unknown keys, which suits model output. A caller is told instead
const articleSchema = z.strictObject({
  ...blogSchema.shape,
  faq: z.array(z.strictObject(blogSchema.shape.faq.unwrap().element.shape)).default([]),
});
const slideSchema = z.strictObject(slidesSchema.shape.slides.element.shape);

const sourceSchema = z.strictObject({
  id: z.string().regex(/^S\d{1,2}$/),
  title: line(200),
  url: z
    .url({ protocol: /^https$/, normalize: true })
    .max(LIMITS.ideaUrl)
    .refine((u) => !/^https:\/\/[^/?#]*@/i.test(u)) // it gets published: no credentials in it
    .optional(),
  /** The excerpt that holds the evidence: figures are checked against this text, not against the URL */
  text: line(LIMITS.sourceChars),
});

const claimSchema = z.strictObject({
  text: line(500),
  sources: z.array(z.string()).max(20),
  support: z.enum(["code", "test", "doc", "citation", "none"]),
});

export const draftSchema = z.strictObject({
  category: z.enum(CATEGORIES),
  article_type: z.enum(ARTICLE_TYPES),
  blog_es: articleSchema,
  blog_en: articleSchema,
  linkedin: line(3000),
  linkedin_lang: z.enum(["es", "en"]).default("en"),
  linkedin_media: z.enum(["none", "card"]).default("none"),
  slides: z.array(slideSchema).min(3).max(10).optional(),
  // No trust field: material sent by an agent is external, it cannot vouch for itself
  sources: z
    .array(sourceSchema)
    .min(1)
    .max(20)
    .refine((s) => new Set(s.map((x) => x.id)).size === s.length, "duplicated source id")
    .refine((s) => s.reduce((n, x) => n + x.text.length, 0) <= LIMITS.totalChars, "sources too long"),
  claims: z.array(claimSchema).max(60),
}).superRefine(({ sources, claims }, ctx) => {
  // traceClaims would silently drop a citation of a source that was not sent
  const sent = new Set(sources.map((s) => s.id));
  claims.forEach((claim, i) => {
    if (claim.sources.some((id) => !sent.has(id))) ctx.addIssue({ code: "custom", path: ["claims", i, "sources"], message: "unknown source id" });
  });
});

export type DraftInput = z.infer<typeof draftSchema>;

export interface DraftEngine {
  env: { AGENT_TIMEZONE: string };
  store: Pick<ContentStore, "tryLock" | "kvDelete" | "get" | "upsert" | "event">;
  graph: Pick<ReturnType<typeof compileGraph>, "getState" | "updateState" | "invoke">;
}

export type DraftResult =
  | { ok: false; reason: "busy" }
  | { ok: false; reason: "not_editable"; status: EditorialStatus }
  | {
      ok: true;
      created: boolean;
      id: string;
      status: EditorialStatus;
      version: number;
      content_hash: string;
      blockers: string[];
      missing_facts: string[];
    };

/** Creates the draft `id`, or rewrites it if this module created it and it is still waiting for review */
export async function saveDraft(engine: DraftEngine, id: string, input: DraftInput, now = new Date()): Promise<DraftResult> {
  const { store, graph } = engine;
  // The same lock every graph run from the chat takes, so an approval cannot interleave with a rewrite.
  // The writes below are not atomic: confirmPublish stays safe by requiring the hash a preview showed
  if (!(await store.tryLock(`lock:${id}`, LOCK_TTL))) return { ok: false, reason: "busy" };
  try {
    const config = { configurable: { thread_id: id }, recursionLimit: 80 };
    const row = await store.get(id);
    let previous: Partial<State> = {};
    if (row) {
      const snapshot = await graph.getState(config);
      previous = snapshot.values as Partial<State>;
      const editable =
        row.source_type === DRAFT_SOURCE_TYPE &&
        EDITABLE.includes(row.status) &&
        snapshot.next[0] === "humanReview" &&
        !previous.publishedChannels?.length;
      if (!editable) return { ok: false, reason: "not_editable", status: row.status };
    }

    const sources: SourceDoc[] = input.sources.map((s) => {
      const warning = injectionWarning(s.text);
      return { id: s.id, kind: s.url ? "url" : "text", title: s.title, origin: s.url ?? "agent", text: s.text, trust: "external", warnings: warning ? [warning] : [] };
    });
    const research: Research = {
      topic: input.blog_es.title,
      topics: [],
      category: input.category,
      articleType: input.article_type,
      angle: "",
      questions: [],
      privateMaterial: [],
      flow: null,
    };
    const blogEs = { ...input.blog_es, articleType: input.article_type };
    const draft = {
      claims: traceClaims(input.claims, sources),
      sources,
      // Figures the owner gave while editing this piece in the chat stay valid
      instructions: previous.instructions ?? [],
      blogEs,
      blogEn: { ...input.blog_en, articleType: input.article_type },
      linkedin: input.linkedin,
      slides: input.slides ?? [],
    };
    const checked = checkFacts(draft);
    const { visuals, notices } = buildVisuals({ research, blogEs: checked.blogEs, notices: [] });
    const sealed = sealDraft({ ...checked, visuals, version: previous.version ?? 0 });
    const blocking = blockers({ lint: checked.lint, missingFacts: checked.missingFacts, seo: sealed.seo });
    const status: EditorialStatus = blocking.length ? "blocked" : "awaiting_review";
    // A rewrite can change what gets published without changing the text (sources, image, language),
    // so the approval hash also covers the version: every rewrite voids the earlier buttons
    const hash = contentHash([sealed.contentHash, sealed.version]);

    // Written as if sendPreview had just run: the thread then stops at the human review interrupt
    await graph.updateState(
      config,
      {
        ...draft,
        ...checked,
        ...sealed,
        contentHash: hash,
        contentId: id,
        research,
        visuals,
        notices,
        status,
        format: input.slides ? "carousel" : "text",
        linkedinLang: input.linkedin_lang,
        linkedinMedia: input.linkedin_media,
        slug: previous.slug || slugify(sealed.blogEs!.title),
        date: previous.date || dateIn(engine.env.AGENT_TIMEZONE, now),
        forwarded: true,
        evalScores: null,
        review: null,
        approvedChannels: [],
        publishedChannels: [],
        steps: {},
      },
      "sendPreview"
    );
    await graph.invoke(null, config);

    await store.upsert(id, {
      source_type: DRAFT_SOURCE_TYPE,
      status,
      title: sealed.blogEs!.title,
      category: input.category,
      format: input.slides ? "carousel" : "text",
      version: sealed.version,
      content_hash: hash,
      // A reply to the earlier preview must not apply to this text
      preview_message_id: null,
    });
    const path: EditorialStatus[] = row ? [row.status, "revising", "validating", status] : ["received", "validating", status];
    if (!row) await store.event(id, { from: null, to: "received", detail: "draft sent by an agent" });
    for (let i = 1; i < path.length; i++) {
      assertTransition(path[i - 1], path[i]);
      await store.event(id, { from: path[i - 1], to: path[i], version: sealed.version });
    }

    return {
      ok: true,
      created: !row,
      id,
      status,
      version: sealed.version,
      content_hash: hash,
      blockers: blocking,
      missing_facts: checked.missingFacts,
    };
  } finally {
    await store.kvDelete(`lock:${id}`).catch(() => undefined);
  }
}
