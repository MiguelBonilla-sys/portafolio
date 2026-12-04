import { test } from "node:test";
import assert from "node:assert/strict";
import { handleTelegram } from "../../app/api/telegram/handler.ts";
import { chatOwner, chatOwnerProblem, registerWebhook } from "../chat.ts";
import { createHandlers } from "../handlers.ts";
import type { ContentRow } from "../lib/db.ts";
import { setup } from "./helpers.ts";

const SECRET = "webhook-secret-0123456789";
/** Values that must leave the engine exactly as it behaved before the flag existed */
const KEEPS_VERCEL = [undefined, "", "vercel", "Vercel", "hermess", "off", "false"];

test("only an explicit hermes hands the chat over", () => {
  for (const AGENT_CHAT_OWNER of KEEPS_VERCEL) assert.equal(chatOwner({ AGENT_CHAT_OWNER }), "vercel", String(AGENT_CHAT_OWNER));
  for (const AGENT_CHAT_OWNER of ["hermes", " Hermes ", "HERMES"]) assert.equal(chatOwner({ AGENT_CHAT_OWNER }), "hermes", AGENT_CHAT_OWNER);
  assert.equal(chatOwnerProblem({}), null);
  assert.equal(chatOwnerProblem({ AGENT_CHAT_OWNER: "hermes" }), null);
  assert.match(chatOwnerProblem({ AGENT_CHAT_OWNER: "hermess" })!, /AGENT_CHAT_OWNER/);
});

function webhook(AGENT_CHAT_OWNER?: string) {
  const accepted: number[] = [];
  const post = (body: string, secret = SECRET) =>
    handleTelegram(new Request("https://mangel14.dev/api/telegram", { method: "POST", headers: { "x-telegram-bot-api-secret-token": secret }, body }), {
      env: { TELEGRAM_WEBHOOK_SECRET: SECRET, AGENT_CHAT_OWNER },
      accept: (u) => void accepted.push(u.update_id),
    });
  return { post, accepted };
}

test("by default the webhook authenticates, validates and processes the update", async () => {
  const w = webhook();
  assert.equal((await w.post('{"update_id":1}', "otro-secreto-0123456789")).status, 401);
  assert.equal((await w.post("no es json")).status, 400);
  assert.equal((await w.post("{}")).status, 400);
  assert.equal((await w.post(JSON.stringify({ update_id: 2, x: "a".repeat(300 * 1024) }))).status, 413);
  assert.deepEqual(w.accepted, []);
  assert.equal((await w.post('{"update_id":7}')).status, 200);
  assert.deepEqual(w.accepted, [7]);
});

test("with Hermes on the chat the webhook acknowledges and processes nothing", async () => {
  const w = webhook("hermes");
  assert.equal((await w.post('{"update_id":1}', "otro-secreto-0123456789")).status, 401);
  assert.equal((await w.post('{"update_id":7}')).status, 200);
  assert.deepEqual(w.accepted, []);
});

test("setup registers the webhook only while this deploy owns the chat", async () => {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const fakeFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    return new Response("{}");
  }) as typeof fetch;
  const env = { SITE_URL: "https://mangel14.dev", TELEGRAM_BOT_TOKEN: "bot", TELEGRAM_WEBHOOK_SECRET: SECRET };

  assert.match(await registerWebhook({ ...env, AGENT_CHAT_OWNER: "hermes" }, fakeFetch), /Hermes/);
  assert.equal(calls.length, 0);

  assert.equal(await registerWebhook(env, fakeFetch), "https://mangel14.dev/api/telegram");
  assert.deepEqual(calls, [
    {
      url: "https://api.telegram.org/botbot/setWebhook",
      body: { url: "https://mangel14.dev/api/telegram", secret_token: SECRET, allowed_updates: ["message", "callback_query"], drop_pending_updates: true },
    },
  ]);
});

/** One cron run on a day with a due piece, a stale one and no LinkedIn token */
async function cron(day: string, AGENT_CHAT_OWNER?: string) {
  const ctx = setup();
  const row = (content_id: string, status: ContentRow["status"]) =>
    ({ content_id, status, title: null, content_hash: null }) as unknown as ContentRow;
  ctx.store.dueScheduled = async () => [row("due", "scheduled")];
  ctx.store.staleAwaiting = async () => [row("stale", "awaiting_review")];
  const resumed: string[] = [];
  const h = createHandlers({
    env: { TELEGRAM_CHAT_ID: "42", AGENT_TIMEZONE: "America/Bogota", SITE_URL: "https://mangel14.dev", AGENT_CHAT_OWNER },
    store: ctx.store,
    telegram: ctx.deps.telegram,
    graph: {
      async invoke(_input, config) {
        resumed.push((config as { configurable: { thread_id: string } }).configurable.thread_id);
      },
      async getState() {
        return { values: {}, next: [] };
      },
    },
    linkedinAuthUrl: ctx.deps.linkedinAuthUrl,
  });
  const report = await h.runDaily(new Date(`${day}T13:00:00Z`));
  return { report, resumed, texts: ctx.messages.map((m) => m.text).join("\n") };
}

const MONDAY = "2026-11-02";
const SUNDAY = "2026-11-08";

test("by default the cron publishes, expires stale drafts and asks for material", async () => {
  const run = await cron(MONDAY);
  assert.deepEqual(run.resumed, ["due", "stale"]);
  assert.deepEqual(run.report, ["programado: due", "expirado: stale", "aviso de token (-1 días)", "pedido de material"]);
});

test("with Hermes on the chat the cron keeps publishing and notices but drops the conversation", async () => {
  const monday = await cron(MONDAY, "hermes");
  assert.deepEqual(monday.resumed, ["due"]);
  assert.deepEqual(monday.report, ["programado: due", "aviso de token (-1 días)"]);
  assert.doesNotMatch(monday.texts, /Qué construiste/);

  const sunday = await cron(SUNDAY, "hermes");
  assert.deepEqual(sunday.report, ["programado: due", "aviso de token (-1 días)", "reporte semanal"]);
});
