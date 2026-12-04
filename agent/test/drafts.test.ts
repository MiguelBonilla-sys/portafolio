import { test } from "node:test";
import assert from "node:assert/strict";
import { draftsCredential } from "../../app/api/agent/drafts/[id]/credential.ts";
import { handleDraft } from "../../app/api/agent/drafts/[id]/handler.ts";
import type { AgentEnv } from "../config.ts";
import { blogSchema } from "../graph.ts";
import { createHandlers } from "../handlers.ts";
import type { Claim } from "../state.ts";
import { BODY_ES, invalidTransitions, setup } from "./helpers.ts";

const TOKEN = "drafts-token-0123456789abcdef";
const ID = "3f2b8c1a-9d4e-4f6a-8b2c-1a2b3c4d5e6f";

const ARTICLE = {
  title: "Control de acceso por propiedad en FastAPI",
  description: "Cómo un gateway FastAPI con JWT filtra los activos de cada usuario y qué límites tiene ese diseño en producción.",
  summary: "Un gateway en FastAPI valida el JWT, consulta la API de inventario y devuelve solo los activos del usuario. El token de acceso dura 30 minutos y el filtro corre en memoria sobre hasta 2.000 registros por consulta.",
  tags: ["FastAPI", "JWT"],
  faq: [],
  body: BODY_ES,
};

const DRAFT = {
  category: "backend",
  article_type: "case-study",
  blog_es: ARTICLE,
  blog_en: { ...ARTICLE, title: "Ownership-based access control in FastAPI" },
  linkedin: "Mi gateway en FastAPI filtra 2.000 registros en memoria por dueño.\n\nEl token de acceso dura 30 minutos.\n\n#FastAPI",
  sources: [{ id: "S1", title: "README del gateway", url: "https://example.com/gateway", text: "El token de acceso dura 30 minutos. El filtro pide hasta 2.000 registros." }],
  claims: [
    { text: "El token de acceso dura 30 minutos", sources: ["S1"], support: "doc" },
    { text: "El filtro pide hasta 2.000 registros", sources: ["S1"], support: "doc" },
  ],
};

function api(token: string | null = TOKEN) {
  const ctx = setup();
  let opened = 0;
  const engine = async () => {
    opened++;
    return { env: { AGENT_TIMEZONE: "America/Bogota" }, store: ctx.store, graph: ctx.graph };
  };
  const put = (body: unknown, { id = ID, headers = { authorization: `Bearer ${TOKEN}` } as Record<string, string> } = {}) =>
    handleDraft(new Request(`https://mangel14.dev/api/agent/drafts/${id}`, { method: "PUT", headers, body: typeof body === "string" ? body : JSON.stringify(body) }), id, { token, engine });
  const save = async (body: unknown = DRAFT) => {
    const res = await put(body);
    return { code: res.status, ...((await res.json()) as { status: string; version: number; content_hash: string; blockers: string[]; missing_facts: string[]; error?: string }) };
  };
  const thread = () => ctx.graph.getState({ configurable: { thread_id: ID } });
  const owner = () => {
    const h = createHandlers({
      env: { TELEGRAM_CHAT_ID: "42", AGENT_TIMEZONE: "America/Bogota", SITE_URL: "https://mangel14.dev" },
      store: ctx.store,
      telegram: ctx.deps.telegram,
      graph: ctx.graph as never,
      linkedinAuthUrl: ctx.deps.linkedinAuthUrl,
    });
    let u = 1;
    const chat = { id: 42, type: "private" };
    return {
      h,
      say: (text: string) => h.handleUpdate({ update_id: u++, message: { message_id: u, chat, from: { id: 42 }, text } }),
      press: (data: string) => h.handleUpdate({ update_id: u++, callback_query: { id: `cb${u}`, from: { id: 42 }, data, message: { message_id: 1, chat } } }),
    };
  };
  return { ...ctx, put, save, thread, owner, opened: () => opened };
}

const ADMIN = "admin";
const bridge = (AGENT_INBOX_TOKEN?: string) => draftsCredential({ AGENT_INBOX_TOKEN, ADMIN_SECRET: ADMIN } as AgentEnv);

test("without a usable AGENT_INBOX_TOKEN the endpoint is closed to every secret", async (t) => {
  t.mock.method(console, "error", () => undefined);
  // Unset, too short, or the admin secret itself
  for (const [value, secret] of [[undefined, ADMIN], ["", ""], ["short", "short"], [ADMIN, ADMIN]] as const) {
    const a = api(bridge(value));
    assert.equal((await a.put(DRAFT, { headers: { authorization: `Bearer ${secret}` } })).status, 404, String(value));
    assert.equal(a.opened(), 0);
  }
  const reused = draftsCredential({ AGENT_INBOX_TOKEN: TOKEN, ADMIN_SECRET: TOKEN } as AgentEnv);
  assert.equal(reused, null, "a long token equal to ADMIN_SECRET is refused too");
});

test("the inbox token opens the endpoint, and no other secret does", async () => {
  const a = api(bridge(TOKEN));
  for (const secret of [ADMIN, "cron", `${TOKEN}x`]) {
    assert.equal((await a.put(DRAFT, { headers: { authorization: `Bearer ${secret}` } })).status, 401, secret);
  }
  assert.equal(a.opened(), 0);
  assert.equal((await a.put(DRAFT)).status, 201);
});

test("a missing or wrong token answers 401 without opening the database", async () => {
  const a = api();
  for (const headers of [{}, { authorization: "Bearer otro-token-0123456789abcdef" }, { authorization: TOKEN }] as Record<string, string>[]) {
    assert.equal((await a.put(DRAFT, { headers })).status, 401);
  }
  assert.equal(a.opened(), 0);
});

test("an invalid draft answers 400 or 413 and stores nothing", async () => {
  const a = api();
  const invalid: unknown[] = [
    "no es json",
    "null",
    { ...DRAFT, blog_en: undefined },
    { ...DRAFT, sources: [] },
    { ...DRAFT, sources: [DRAFT.sources[0], DRAFT.sources[0]] },
    { ...DRAFT, sources: [{ ...DRAFT.sources[0], url: "http://example.com/a" }] },
    { ...DRAFT, sources: [{ ...DRAFT.sources[0], url: "https://user:clave@example.com/a" }] },
    // An agent cannot vouch for its own material, nor choose the state of the piece
    { ...DRAFT, sources: [{ ...DRAFT.sources[0], trust: "author" }] },
    { ...DRAFT, status: "approved" },
    { ...DRAFT, linkedin: "con \u0000 nulo" },
  ];
  for (const body of invalid) assert.equal((await a.put(body)).status, 400, JSON.stringify(body)?.slice(0, 200));
  assert.equal((await a.put(DRAFT, { id: "no-es-uuid" })).status, 400);
  assert.equal((await a.put("x".repeat(600 * 1024))).status, 413);
  assert.equal(a.opened(), 0);
  assert.equal(a.rows.size, 0);
});

test("a new draft waits for human review without calling the LLM, Telegram or any channel", async () => {
  const a = api();
  const res = await a.save();
  assert.equal(res.code, 201);
  assert.deepEqual([res.status, res.version, res.blockers, res.missing_facts], ["awaiting_review", 1, [], []]);

  const row = a.rows.get(ID)!;
  assert.deepEqual([row.source_type, row.status, row.version, row.content_hash, row.title], ["agent_draft", "awaiting_review", 1, res.content_hash, ARTICLE.title]);
  const { values, next, tasks } = await a.thread();
  assert.deepEqual(next, ["humanReview"]);
  assert.equal(tasks[0].interrupts.length, 1, "paused at the interrupt");
  assert.equal(values.contentHash, res.content_hash);
  assert.deepEqual((values.claims as Claim[]).map((c) => [c.status, c.sources]), [["sourced", ["S1"]], ["sourced", ["S1"]]]);
  assert.equal(values.sources[0].trust, "external");
  assert.deepEqual(invalidTransitions(a.events), []);
  assert.deepEqual(a.events.map((e) => e.to), ["received", "validating", "awaiting_review"]);

  assert.equal(a.llm.prompts.length, 0);
  assert.equal(a.messages.length + a.documents.length + a.photos.length, 0);
  assert.equal(a.posts.length + a.files.size, 0);
  assert.equal(a.kv.has("active_content"), false, "does not take over the owner's active draft");
  assert.equal(a.kv.has(`lock:${ID}`), false);
});

test("a figure without a source blocks the draft until an update backs it", async () => {
  const a = api();
  const unsourced = { ...DRAFT, blog_es: { ...ARTICLE, body: `${BODY_ES}\n\nRedujo la latencia un 45 %.` } };
  // Citing a source that does not hold the figure backs nothing
  const first = await a.save({ ...unsourced, claims: [...DRAFT.claims, { text: "Redujo la latencia un 45 %", sources: ["S1"], support: "test" }] });
  assert.deepEqual([first.code, first.status, first.missing_facts], [201, "blocked", ["[DATO?: 45]"]]);
  assert.equal(a.rows.get(ID)!.status, "blocked");

  const second = await a.save({
    ...unsourced,
    sources: [...DRAFT.sources, { id: "S2", title: "Medición", text: "La latencia bajó 45 % en la prueba." }],
    claims: [...DRAFT.claims, { text: "Redujo la latencia un 45 %", sources: ["S2"], support: "test" }],
  });
  assert.deepEqual([second.code, second.status, second.version, second.missing_facts], [200, "awaiting_review", 2, []]);
  assert.notEqual(second.content_hash, first.content_hash);
  const { values, next } = await a.thread();
  assert.deepEqual([next, values.version, values.missingFacts], [["humanReview"], 2, []]);
  assert.deepEqual(invalidTransitions(a.events), []);
});

test("the owner reviews and publishes the draft with the existing approval, and it is then frozen", async () => {
  const a = api();
  const saved = await a.save();
  const owner = a.owner();
  await owner.say(`/preview ${ID.slice(0, 8)}`);
  assert.equal(a.posts.length + a.files.size, 0, "a preview publishes nothing");
  const publish = a.buttonData().find((d) => d.startsWith("p:"));
  assert.equal(publish, `p:${ID}:${saved.content_hash}`);
  await owner.press(publish!);

  assert.equal(a.rows.get(ID)!.status, "published");
  assert.equal(a.posts.length, 1);
  assert.equal([...a.files.keys()].filter((f) => f.endsWith(".mdx")).length, 2);
  assert.match([...a.files.values()].join("\n"), /https:\/\/example\.com\/gateway/, "the source reaches the article");
  const after = await a.save();
  assert.deepEqual([after.code, after.error, after.status], [409, "not_editable", "published"]);
});

test("a rewrite invalidates the approval button of the previous version", async () => {
  const a = api();
  await a.save();
  const owner = a.owner();
  await owner.say(`/preview ${ID.slice(0, 8)}`);
  const stale = a.buttonData().find((d) => d.startsWith("p:"))!;
  // Same text, but now the post carries an image and cites another address: not what the author saw
  await a.save({ ...DRAFT, linkedin_media: "card", sources: [{ ...DRAFT.sources[0], url: "https://example.com/otra" }] });
  await owner.press(stale);
  assert.equal(a.posts.length + a.files.size, 0);
  assert.match(a.last().text, /versión anterior/);
});

test("a typed publish order never confirms a version the owner has not been shown", async () => {
  const a = api();
  const owner = a.owner();
  const confirmations = () => a.messages.filter((m) => m.text.startsWith("Vas a publicar"));
  await a.save();
  // Made active without a preview
  await owner.say(`/status ${ID.slice(0, 8)}`);
  await owner.say("publica");
  assert.equal(confirmations().length, 0);
  assert.match(a.last().text, /\/preview/);

  await owner.say(`/preview ${ID.slice(0, 8)}`);
  await a.save({ ...DRAFT, linkedin: "El token de acceso dura 30 minutos.\n\n#FastAPI" });
  for (const order of ["publica", "/publish"]) await owner.say(order);
  assert.equal(confirmations().length, 0);
  assert.equal(a.posts.length + a.files.size, 0);

  await owner.say(`/preview ${ID.slice(0, 8)}`);
  await owner.say("publica");
  assert.equal(confirmations().length, 1);
  await owner.press(confirmations()[0].buttons![0][0].callback_data);
  assert.equal(a.posts[0].text.startsWith("El token de acceso"), true);
});

test("an agent cannot rewrite a piece it did not create, one that is scheduled or one being worked on", async () => {
  const a = api();
  await a.save();
  for (const change of [{ source_type: "telegram_note" }, { status: "scheduled" as const }, { status: "approved" as const }]) {
    const original = { ...a.rows.get(ID)! };
    a.rows.set(ID, { ...original, ...change });
    assert.equal((await a.put(DRAFT)).status, 409, JSON.stringify(change));
    a.rows.set(ID, original);
  }
  await a.store.tryLock(`lock:${ID}`, 1000);
  assert.deepEqual(await (await a.put(DRAFT)).json(), { error: "busy" });
  assert.equal(a.kv.has(`lock:${ID}`), true, "someone else's lock is left alone");
  assert.equal((await a.thread()).values.version, 1);
});

test("the endpoint has its own hourly limit", async () => {
  const a = api();
  for (let i = 0; i < 30; i++) assert.ok((await a.put(DRAFT)).status < 300, `request ${i}`);
  assert.equal((await a.put(DRAFT)).status, 429);
});

test("the cron never expires an agent draft the bot has not shown to the author", async () => {
  const a = api();
  await a.save();
  a.store.staleAwaiting = async () => [a.rows.get(ID)!];
  const report = await a.owner().h.runDaily(new Date("2026-11-04T13:00:00Z"));
  assert.equal(report.some((r) => r.startsWith("expirado")), false);
  assert.equal(a.rows.get(ID)!.status, "awaiting_review");
});

for (const step of ["store.upsert", "graph.invoke"] as const) {
  test(`after a rewrite fails at ${step}, a new preview lets the owner schedule exactly what it showed`, async (t) => {
    t.mock.method(console, "error", () => undefined);
    const a = api();
    await a.save();
    const owner = a.owner();
    const preview = () => owner.say(`/preview ${ID.slice(0, 8)}`);
    await preview();
    const { upsert } = a.store;
    const { invoke } = a.graph;
    if (step === "store.upsert") {
      a.store.upsert = async (id, fields) => {
        if (fields.source_type === "agent_draft") throw new Error("db down");
        return upsert(id, fields);
      };
    } else {
      a.graph.invoke = (async () => {
        throw new Error("checkpoint down");
      }) as typeof invoke;
    }
    const linkedin = "El token de acceso dura 30 minutos.\n\n#FastAPI";
    assert.equal((await a.put({ ...DRAFT, linkedin })).status, 500);
    a.store.upsert = upsert;
    a.graph.invoke = invoke;

    await preview();
    await owner.press(a.buttonData().filter((d) => d.startsWith("s:")).at(-1)!);
    await owner.say("2099-01-05 8:00 am");
    assert.equal(a.rows.get(ID)!.status, "scheduled");
    a.store.dueScheduled = async () => [a.rows.get(ID)!];
    await owner.h.runDaily(new Date("2099-01-05T13:00:00Z"));
    assert.deepEqual([a.rows.get(ID)!.status, a.posts.map((p) => p.text)], ["published", [linkedin]]);
  });
}

test("/sources shows every address of an agent draft in full, in as many messages as needed", async () => {
  const a = api();
  const urls = Array.from({ length: 20 }, (_, i) => `https://example.com/${i}?${"a=1&".repeat(450)}end=${i}`);
  const sources = urls.map((url, i) => ({ ...DRAFT.sources[0], id: `S${i + 1}`, url }));
  assert.equal((await a.save({ ...DRAFT, sources })).code, 201);
  await a.owner().say(`/sources ${ID.slice(0, 8)}`);

  assert.ok(a.messages.every((m) => m.text.length <= 3900), "nothing left for Telegram to clip");
  const shown = a.messages.map((m) => m.text).join("").replaceAll("\n", "").replaceAll("&amp;", "&");
  for (const url of urls) assert.ok(shown.includes(url), url.slice(0, 30));
});

test("other pieces keep /sources without addresses and publish orders without a recorded preview", async () => {
  const a = api();
  await a.save();
  a.rows.set(ID, { ...a.rows.get(ID)!, source_type: "telegram_note" });
  const owner = a.owner();
  await owner.say(`/sources ${ID.slice(0, 8)}`);
  assert.equal(a.messages.length, 1);
  assert.match(a.last().text, /S1 · README del gateway \(url, externa\)\n\nAfirmaciones/);
  await owner.say("publica");
  assert.match(a.last().text, /^Vas a publicar/);
});

test("a refused value is named by its path, and the schema the model writes against stays lenient", async () => {
  const a = api();
  const cases: [unknown, string][] = [
    [{ ...DRAFT, blog_es: { ...ARTICLE, slug: "mi-slug" } }, "blog_es"],
    [{ ...DRAFT, claims: [DRAFT.claims[0], { ...DRAFT.claims[1], sources: ["S1", "S9"] }] }, "claims.1.sources"],
  ];
  for (const [body, field] of cases) {
    const res = await a.put(body);
    assert.deepEqual([res.status, await res.json()], [400, { error: "invalid_draft", fields: [field] }]);
  }
  assert.equal(a.opened(), 0);
  assert.deepEqual(blogSchema.parse({ ...ARTICLE, slug: "mi-slug" }), ARTICLE);
});
