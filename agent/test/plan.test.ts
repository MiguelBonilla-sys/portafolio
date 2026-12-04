import { test } from "node:test";
import assert from "node:assert/strict";
import { planWeek } from "../plan.ts";
import { createHandlers } from "../handlers.ts";
import { setup } from "./helpers.ts";

const TZ = "America/Bogota";
// Monday 8:00 a. m. in Bogotá, the hour of the daily cron
const monday = (date: string) => new Date(`${date}T13:00:00Z`);

test("planWeek: 13 weeks from Monday 2026-12-07, nothing outside them", () => {
  assert.equal(planWeek(monday("2026-11-30"), TZ), null);
  assert.equal(planWeek(monday("2026-12-07"), TZ)?.n, 1);
  assert.equal(planWeek(new Date("2026-12-14T04:59:00Z"), TZ)?.n, 1, "Sunday night in Bogotá is still week 1");
  assert.equal(planWeek(monday("2026-12-14"), TZ)?.n, 2);
  assert.equal(planWeek(monday("2027-03-01"), TZ)?.n, 13);
  assert.equal(planWeek(monday("2027-03-08"), TZ), null);
});

test("planWeek: each block closes on its last week, and only there", () => {
  const closing = Array.from({ length: 13 }, (_, i) => i + 1).filter((n) => planWeek(monday(new Date(Date.UTC(2026, 11, 7 + (n - 1) * 7)).toISOString().slice(0, 10)), TZ)?.closes);
  assert.deepEqual(closing, [3, 6, 10, 13]);
});

function daily(now: Date) {
  const ctx = setup();
  const h = createHandlers({
    env: { TELEGRAM_CHAT_ID: "42", AGENT_TIMEZONE: TZ, SITE_URL: "https://mangel14.dev" },
    store: ctx.store,
    telegram: ctx.deps.telegram,
    graph: ctx.graph as never,
    linkedinAuthUrl: ctx.deps.linkedinAuthUrl,
  });
  return { ctx, run: () => h.runDaily(now) };
}

test("runDaily: on a plan Monday it names the week's focus instead of the generic question", async () => {
  const { ctx, run } = daily(monday("2026-12-07"));
  const report = await run();
  assert.ok(report.includes("plan semana 1"), report.join(" | "));
  const text = ctx.messages.map((m) => m.text).join("\n");
  assert.match(text, /semana 1 de 13/);
  assert.doesNotMatch(text, /¿Qué construiste/);
});

test("runDaily: the closing week asks for notes, promises a heads-up and leaves LinkedIn to the author", async () => {
  const { ctx, run } = daily(monday("2026-12-21"));
  await run();
  const text = ctx.messages.map((m) => m.text).join("\n");
  assert.match(text, /semana 3 de 13/);
  assert.match(text, /no se publica nada sin tu OK/i);
  assert.match(text, /publica el blog/);
});

test("runDaily: outside the plan the weekly question is the same as before", async () => {
  const { ctx, run } = daily(monday("2027-03-08"));
  const report = await run();
  assert.ok(report.includes("pedido de material"));
  assert.match(ctx.messages.map((m) => m.text).join("\n"), /¿Qué construiste/);
});
