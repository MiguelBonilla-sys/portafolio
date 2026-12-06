import { test } from "node:test";
import assert from "node:assert/strict";
import { createHandlers } from "../handlers.ts";
import { SCHEDULE_PATH, hashtagsFrom, publishDuePosts, publishMdx } from "../scheduled-posts.ts";
import { setup } from "./helpers.ts";

const TZ = "America/Bogota";
// Tuesday 8:00 a. m. in Bogotá, the hour of the daily cron
const tuesday = new Date("2026-12-08T13:00:00Z");

const post = (locale: "es" | "en", extra = "") => `---
title: "Ownership access control in a FastAPI gateway"
description: "How a FastAPI gateway with JWT decides which assets each user sees, and what limits that design has."
summary: "A gateway validates the token and returns only the assets owned by the user."
date: "2026-10-20"
slug: "gateway-demo"
locale: "${locale}"
category: "backend"
tags: ["FastAPI", "JWT", "Autorización", "Python"]
draft: true
---

## Body

Text.${extra}
`;

async function seed(schedule: unknown, files: Record<string, string>) {
  const ctx = setup();
  const gh = ctx.deps.github;
  await gh.putFile(SCHEDULE_PATH, typeof schedule === "string" ? schedule : JSON.stringify(schedule), "seed");
  for (const [path, content] of Object.entries(files)) await gh.putFile(path, content, "seed");
  const deps = { github: gh, telegram: ctx.deps.telegram, siteUrl: "https://mangel14.dev", timezone: TZ };
  return { ctx, gh, deps };
}

const both = () => ({ "content/blog/es/gateway-demo.mdx": post("es"), "content/blog/en/gateway-demo.mdx": post("en") });

test("publishMdx flips only the draft flag and the date, and leaves a live post untouched", () => {
  const out = publishMdx(post("es"), "2026-12-08");
  assert.match(out, /^draft: false$/m);
  assert.match(out, /^date: "2026-12-08"$/m);
  assert.equal(out.replace(/draft: false/, "draft: true").replace('date: "2026-12-08"', 'date: "2026-10-20"'), post("es"));
  assert.equal(publishMdx(out, "2026-12-09"), out);
});

test("hashtagsFrom keeps at most 3, without accents or repeats", () => {
  assert.deepEqual(hashtagsFrom(["FastAPI", "API Gateway", "Autorización", "Python", "fastapi"]), ["#FastAPI", "#APIGateway", "#Autorizacion"]);
  assert.deepEqual(hashtagsFrom([]), []);
});

test("a due post goes live in both languages and the author gets the LinkedIn kit, not a draft", async () => {
  const { ctx, gh, deps } = await seed([{ slug: "gateway-demo", publishAt: "2026-12-08" }], both());
  const report = await publishDuePosts(deps, tuesday);
  assert.deepEqual(report, ["post publicado: gateway-demo"]);
  for (const l of ["es", "en"]) assert.match((await gh.getFile(`content/blog/${l}/gateway-demo.mdx`))!, /^draft: false$/m);
  const text = ctx.messages.map((m) => m.text).join("\n");
  assert.match(text, /https:\/\/mangel14\.dev\/en\/blog\/gateway-demo/);
  assert.match(text, /#FastAPI #JWT #Autorizacion/);
  assert.match(text, /Full write-up: https:\/\/mangel14\.dev\/en\/blog\/gateway-demo/);
  assert.match(text, /martes/);
  assert.match(text, /el texto lo escribes tú/);
});

test("running again changes nothing and sends no second kit", async () => {
  const { ctx, deps } = await seed([{ slug: "gateway-demo", publishAt: "2026-12-08" }], both());
  await publishDuePosts(deps, tuesday);
  const sent = ctx.messages.length;
  assert.deepEqual(await publishDuePosts(deps, new Date("2026-12-09T13:00:00Z")), []);
  assert.equal(ctx.messages.length, sent);
});

test("a post scheduled for a later day stays a draft", async () => {
  const { ctx, gh, deps } = await seed([{ slug: "gateway-demo", publishAt: "2026-12-10" }], both());
  assert.deepEqual(await publishDuePosts(deps, tuesday), []);
  assert.match((await gh.getFile("content/blog/es/gateway-demo.mdx"))!, /^draft: true$/m);
  assert.equal(ctx.messages.length, 0);
});

test("a post that still has a [DATO?] marker is not published, in any language, and the author is told", async () => {
  const { ctx, gh, deps } = await seed([{ slug: "gateway-demo", publishAt: "2026-12-08" }], {
    "content/blog/es/gateway-demo.mdx": post("es"),
    "content/blog/en/gateway-demo.mdx": post("en", " [DATO?: result of the hackathon]"),
  });
  assert.deepEqual(await publishDuePosts(deps, tuesday), ["post bloqueado: gateway-demo"]);
  for (const l of ["es", "en"]) assert.match((await gh.getFile(`content/blog/${l}/gateway-demo.mdx`))!, /^draft: true$/m);
  assert.match(ctx.messages.map((m) => m.text).join("\n"), /No publiqué «gateway-demo»/);
});

test("an invalid schedule file publishes nothing and says so", async () => {
  const { ctx, deps } = await seed("not json", both());
  assert.deepEqual(await publishDuePosts(deps, tuesday), ["calendario de posts inválido"]);
  assert.match(ctx.messages.map((m) => m.text).join("\n"), /no es válido/);
});

test("with no schedule file the daily cron behaves as before", async () => {
  const ctx = setup();
  const deps = { github: ctx.deps.github, telegram: ctx.deps.telegram, siteUrl: "https://mangel14.dev", timezone: TZ };
  assert.deepEqual(await publishDuePosts(deps, tuesday), []);
});

test("runDaily publishes the due post and reports it", async () => {
  const { ctx, gh } = await seed([{ slug: "gateway-demo", publishAt: "2026-12-08" }], both());
  const h = createHandlers({
    env: { TELEGRAM_CHAT_ID: "42", AGENT_TIMEZONE: TZ, SITE_URL: "https://mangel14.dev" },
    store: ctx.store,
    telegram: ctx.deps.telegram,
    graph: ctx.graph as never,
    linkedinAuthUrl: ctx.deps.linkedinAuthUrl,
    github: gh,
  });
  const report = await h.runDaily(tuesday);
  assert.ok(report.includes("post publicado: gateway-demo"), report.join(" | "));
});
