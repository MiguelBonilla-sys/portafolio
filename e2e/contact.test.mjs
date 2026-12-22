// The contact popup on a blog post. Same usage and env as security.test.mjs. Nothing is ever sent: /api/contact is intercepted.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(() => browser?.close());

test("the contact button of a post opens a popup that sends the visitor's email, desktop and mobile", async (t) => {
  const index = await (await fetch(`${BASE}/es/blog`)).text();
  const path = /href="(\/es\/blog\/(?!categoria)[a-z0-9-]+)"/.exec(index)?.[1];
  if (!path) return t.skip("no published post");

  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const page = await browser.newPage({ viewport });
    const sent = [];
    await page.route("**/api/contact", (route) => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({ contentType: "application/json", body: '{"ok":true}' });
    });
    // The tags still load on interaction; block them so test visits and leads never reach GA or Clarity
    await page.route(/googletagmanager\.com|google-analytics\.com|clarity\.ms/, (route) => route.abort());
    // A visitor who accepted cookies: only then does a delivered message reach GA
    await page.addInitScript(() => localStorage.setItem("cookie-consent", "granted"));
    await page.goto(BASE + path, { waitUntil: "load" });
    assert.equal(await page.locator("dialog form").count(), 0, "the form is not in the page until asked for");

    await page.locator('a[aria-haspopup="dialog"]:visible').first().click();
    const dialog = page.locator("dialog[open]");
    await dialog.waitFor();
    assert.equal(new URL(page.url()).pathname, path, "stays on the article");

    await dialog.locator('[name="name"]').fill("Test Person");
    await dialog.locator('[name="message"]').fill("A message long enough to send.");
    await dialog.locator('button[type="submit"]').click();
    assert.equal(await dialog.locator('[name="email"]').getAttribute("aria-invalid"), "true", "an email is required");
    assert.equal(sent.length, 0);

    // Closing and reopening keeps what was typed
    await page.keyboard.press("Escape");
    await page.locator('a[aria-haspopup="dialog"]:visible').first().click();
    assert.equal(await dialog.locator('[name="name"]').inputValue(), "Test Person");

    await dialog.locator('[name="email"]').fill("test@example.com");
    await dialog.locator('button[type="submit"]').click();
    await dialog.getByText("Mensaje enviado. Te respondo pronto.").waitFor();
    assert.deepEqual(sent, [{ name: "Test Person", email: "test@example.com", message: "A message long enough to send.", locale: "es", page: path, botcheck: null }]);
    const leads = await page.evaluate(() => (window.dataLayer ?? []).filter((e) => e[0] === "event" && e[1] === "generate_lead").map((e) => e[2]));
    assert.deepEqual(leads, [{ form_name: "contact" }], "a delivered message is a GA4 generate_lead");
    await page.close();
  }
});
