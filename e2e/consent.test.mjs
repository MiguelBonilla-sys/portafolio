// Cookie consent: Google Tag Manager (and its cookies) load only after the visitor accepts.
// Usage: pnpm build && pnpm start (another terminal) && pnpm test:e2e
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(() => browser?.close());

/** A page whose GTM and Clarity requests are counted and stubbed, so no test hit reaches Google or Microsoft. */
async function open(path, context) {
  const page = await context.newPage();
  const gtm = [];
  await page.route("https://www.googletagmanager.com/**", (r) => {
    gtm.push(r.request().url());
    return r.fulfill({ contentType: "text/javascript", body: "" });
  });
  const clarity = [];
  await page.route("https://www.clarity.ms/**", (r) => {
    clarity.push(r.request().url());
    return r.fulfill({ contentType: "text/javascript", body: "" });
  });
  await page.goto(BASE + path, { waitUntil: "load" });
  return { page, gtm, clarity };
}

const interact = async (page) => {
  await page.mouse.move(40, 40);
  await page.dispatchEvent("body", "pointerdown");
  await page.waitForTimeout(400);
};

test("nothing from Google loads until the visitor answers, and declining keeps it that way", async () => {
  const context = await browser.newContext();
  const { page, gtm, clarity } = await open("/es", context);
  const banner = page.getByRole("region", { name: "Cookies" });
  await banner.waitFor();
  await interact(page);
  assert.equal(gtm.length, 0, "no GTM before an answer");
  await banner.getByRole("button", { name: "Rechazar" }).click();
  await interact(page);
  assert.equal(gtm.length, 0, "no GTM after declining");
  assert.equal(clarity.length, 0, "no Clarity after declining");
  assert.equal(await banner.count(), 0, "the banner closes");
  const again = await open("/es/blog", context);
  await interact(again.page);
  assert.equal(again.gtm.length, 0, "the choice is remembered");
  assert.equal(await again.page.getByRole("region", { name: "Cookies" }).count(), 0, "and not asked again");
  await context.close();
});

test("accepting loads Google Tag Manager and Clarity with consent granted, and the footer link reopens the choice", async () => {
  const context = await browser.newContext();
  const { page, gtm, clarity } = await open("/en", context);
  await page.getByRole("region", { name: "Cookies" }).getByRole("button", { name: "Accept" }).click();
  await page.waitForTimeout(400);
  assert.equal(gtm.length, 1, "GTM loads once");
  const consent = await page.evaluate(() => (window.dataLayer ?? []).map((e) => Array.from(e)).find((e) => e[0] === "consent"));
  assert.equal(consent?.[2]?.analytics_storage, "granted");
  assert.equal(clarity.length, 1, "Clarity loads once");
  const clarityConsent = await page.evaluate(() => (window.clarity?.q ?? []).map((a) => Array.from(a)).find((a) => a[0] === "consentv2"));
  assert.equal(clarityConsent?.[1]?.analytics_Storage, "granted", "Clarity is told consent was given");
  await page.getByRole("button", { name: "Cookies" }).click();
  assert.equal(await page.getByRole("region", { name: "Cookies" }).count(), 1, "the footer reopens the banner");
  await context.close();
});

test("the LinkedIn video loads only when the reader asks for it", async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const linkedin = [];
  page.on("request", (r) => /linkedin\.com\/embed/.test(r.url()) && linkedin.push(r.url()));
  await page.route(/linkedin\.com/, (r) => r.fulfill({ contentType: "text/html", body: "<p>stub</p>" }));
  await page.goto(BASE + "/es/blog/como-funciona-apex-hermes-fleet", { waitUntil: "load" });
  await page.mouse.wheel(0, 4000);
  await page.waitForTimeout(600);
  assert.equal(linkedin.length, 0, "no LinkedIn request before the click");
  await page.getByRole("button", { name: /Cargar el video/ }).click();
  await page.waitForTimeout(400);
  assert.equal(linkedin.length, 1, "the player loads after the click");
  await context.close();
});
