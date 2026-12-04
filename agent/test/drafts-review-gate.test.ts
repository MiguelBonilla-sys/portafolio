// Regression tests from independent verification: publish gate and input strictness of agent drafts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { handleDraft } from "../../app/api/agent/drafts/[id]/handler.ts";
import { createHandlers } from "../handlers.ts";
import { BODY_ES, setup } from "./helpers.ts";

const TOKEN = "drafts-token-0123456789abcdef";
const ID = "3f2b8c1a-9d4e-4f6a-8b2c-1a2b3c4d5e6f";
const ARTICLE = {
  title: "Control de acceso por propiedad en FastAPI",
  description: "Cómo un gateway FastAPI con JWT filtra los activos de cada usuario y qué límites tiene ese diseño en producción.",
  summary: "Un gateway en FastAPI valida el JWT, consulta la API de inventario y devuelve solo los activos del usuario. El token de acceso dura 30 minutos y el filtro corre en memoria sobre hasta 2.000 registros por consulta.",
  tags: ["FastAPI", "JWT"],
  faq: [] as { q: string; a: string }[],
  body: BODY_ES,
};
const DRAFT = {
  category: "backend",
  article_type: "case-study",
  blog_es: ARTICLE,
  blog_en: { ...ARTICLE, title: "Ownership-based access control in FastAPI" },
  linkedin: "El token de acceso dura 30 minutos.\n\n#FastAPI",
  sources: [{ id: "S1", title: "README del gateway", url: "https://example.com/gateway", text: "El token de acceso dura 30 minutos. El filtro pide hasta 2.000 registros." }],
  claims: [
    { text: "El token de acceso dura 30 minutos", sources: ["S1"], support: "doc" },
    { text: "El filtro pide hasta 2.000 registros", sources: ["S1"], support: "doc" },
  ],
};
const REWRITE = { ...DRAFT, linkedin: "Texto nuevo: el token de acceso dura 30 minutos.\n\n#FastAPI" };

function api() {
  const ctx = setup();
  const engine = async () => ({ env: { AGENT_TIMEZONE: "America/Bogota" }, store: ctx.store, graph: ctx.graph });
  const put = (body: unknown) =>
    handleDraft(new Request(`https://mangel14.dev/api/agent/drafts/${ID}`, { method: "PUT", headers: { authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(body) }), ID, { token: TOKEN, engine });
  const h = createHandlers({
    env: { TELEGRAM_CHAT_ID: "42", AGENT_TIMEZONE: "America/Bogota", SITE_URL: "https://mangel14.dev" },
    store: ctx.store,
    telegram: ctx.deps.telegram,
    graph: ctx.graph as never,
    linkedinAuthUrl: ctx.deps.linkedinAuthUrl,
  });
  let u = 1;
  const say = (text: string) => h.handleUpdate({ update_id: u++, message: { message_id: u, chat: { id: 42, type: "private" }, from: { id: 42 }, text } });
  const confirmations = () => ctx.messages.filter((m) => m.text.startsWith("Vas a publicar"));
  return { ...ctx, put, say, confirmations };
}

for (const step of ["store.upsert", "graph.invoke"] as const) {
  test(`a rewrite that fails at ${step} leaves no way to confirm the unseen version`, async (t) => {
    t.mock.method(console, "error", () => undefined);
    const a = api();
    await a.put(DRAFT);
    await a.say(`/preview ${ID.slice(0, 8)}`);
    const upsert = a.store.upsert;
    const invoke = a.graph.invoke;
    if (step === "store.upsert") {
      // Only the writes made by the draft endpoint fail
      a.store.upsert = async (id, fields) => {
        if (fields.source_type === "agent_draft") throw new Error("db down");
        return upsert(id, fields);
      };
    } else {
      a.graph.invoke = (async () => {
        throw new Error("checkpoint down");
      }) as typeof invoke;
    }
    assert.equal((await a.put(REWRITE)).status, 500);
    a.store.upsert = upsert;
    a.graph.invoke = invoke;

    await a.say("publica");
    assert.equal(a.confirmations().length, 0);
    assert.equal(a.posts.length + a.files.size, 0);
  });
}

test("a publish order sent while a rewrite is in flight confirms nothing", async () => {
  const a = api();
  await a.put(DRAFT);
  await a.say(`/preview ${ID.slice(0, 8)}`);
  const invoke = a.graph.invoke.bind(a.graph);
  let sent = false;
  a.graph.invoke = (async (input: never, config: never) => {
    const out = await invoke(input, config);
    if (input === null && !sent) {
      sent = true;
      await a.say("publica");
    }
    return out;
  }) as typeof a.graph.invoke;
  assert.equal((await a.put(REWRITE)).status, 200);
  assert.equal(sent, true);
  assert.equal(a.confirmations().length, 0);
});

test("the owner can read every source address before publishing", async () => {
  const a = api();
  await a.put(DRAFT);
  await a.say(`/preview ${ID.slice(0, 8)}`);
  await a.say(`/sources ${ID.slice(0, 8)}`);
  assert.ok(a.messages.some((m) => m.text.includes("https://example.com/gateway")));
});

test("values the endpoint would drop are rejected instead", async () => {
  const a = api();
  const slide = { title: "Lámina", body: "Token de 30 minutos." };
  const dropped: unknown[] = [
    { ...DRAFT, blog_es: { ...ARTICLE, slug: "mi-slug" } },
    { ...DRAFT, blog_en: { ...ARTICLE, articleType: "tutorial" } },
    { ...DRAFT, blog_es: { ...ARTICLE, faq: [{ q: "q", a: "a", extra: 1 }] } },
    { ...DRAFT, slides: [slide, slide, { ...slide, image: "x" }] },
    { ...DRAFT, claims: [...DRAFT.claims, { text: "Cubre el filtro", sources: ["S9"], support: "doc" }] },
  ];
  for (const body of dropped) assert.equal((await a.put(body)).status, 400, JSON.stringify(body).slice(-200));
  assert.equal(a.rows.size, 0);
});
