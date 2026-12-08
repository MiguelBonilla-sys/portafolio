// The moving diagrams of the refresh token post. Same usage and env as security.test.mjs.
// Skips until that post is published.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const URL_PATH = "/es/blog/rotacion-refresh-token-redis";

let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(() => browser?.close());

async function open(t, options) {
  if (!(await fetch(BASE + URL_PATH)).ok) return t.skip("post not published yet");
  const context = await browser.newContext(options);
  const page = await context.newPage();
  // Vercel analytics only exists on Vercel; locally it is a 404 that would show up as a console error
  await page.route("**/_vercel/**", (route) => route.fulfill({ contentType: "application/javascript", body: "" }));
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(BASE + URL_PATH, { waitUntil: "load" });
  const widget = page.locator("figure").filter({ has: page.locator("svg") }).first();
  await widget.scrollIntoViewIfNeeded();
  return { page, widget, errors, context };
}

test("the diagrams play on their own and stop on Pause, desktop and mobile", async (t) => {
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const opened = await open(t, { viewport });
    if (!opened) return;
    const { page, widget, errors, context } = opened;
    assert.equal(await page.locator("figure svg").count(), 2, "both diagrams are in the post");
    await widget.getByText("Paso 2 de 5").waitFor({ timeout: 6000 });
    await widget.getByRole("button", { name: "Pausar" }).click();
    const label = await widget.getByText(/Paso \d de 5/).textContent();
    await page.waitForTimeout(3000);
    assert.equal(await widget.getByText(/Paso \d de 5/).textContent(), label, "paused means still");
    await widget.getByRole("button", { name: "Reproducir" }).waitFor();
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= viewport.width, "no horizontal scroll");
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("with reduced motion nothing plays until asked for", async (t) => {
  const opened = await open(t, { reducedMotion: "reduce" });
  if (!opened) return;
  const { page, widget, context } = opened;
  await page.waitForTimeout(3000);
  await widget.getByText("Paso 1 de 5").waitFor();
  await widget.getByRole("button", { name: "Reproducir" }).click();
  await widget.getByText("Paso 2 de 5").waitFor({ timeout: 6000 });
  await context.close();
});
