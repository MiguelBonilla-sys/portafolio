// Security headers and hreflang on the built site. Usage: pnpm build && pnpm start (another terminal) && pnpm test:e2e
// Optional env: BASE_URL (default http://localhost:3000), CHROME_PATH (another Chromium).
// To also exercise the Google Analytics path, build with NEXT_PUBLIC_GA_MEASUREMENT_ID set (any value).
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const ROUTES = ["/es", "/en/cv", "/es/blog", "/es/proyectos/bikans", "/en/card"];

let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
});
after(() => browser?.close());

test("HTML pages send the four security headers and no hreflang Link header", async () => {
  for (const path of ROUTES) {
    const res = await fetch(BASE + path);
    assert.equal(res.status, 200, path);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin", path);
    assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN", path);
    assert.match(res.headers.get("content-security-policy") ?? "", /default-src 'self'/, path);
    // next-intl's own Link header repeated the HTML hreflang and pointed x-default at "/" (a 307)
    assert.doesNotMatch(res.headers.get("link") ?? "", /hreflang/, `${path}: Link header`);
  }
});

test("the card pages are noindex and declare no hreflang alternates", async () => {
  for (const path of ["/es/tarjeta", "/en/card"]) {
    const html = await (await fetch(BASE + path)).text();
    assert.match(html, /<meta name="robots" content="noindex, follow"/, path);
    // React writes the attribute as hrefLang (ignore case). Only <link> tags count: the navbar's language switch is an <a hrefLang>.
    assert.doesNotMatch(html, /<link[^>]*hreflang=/i, `${path}: hreflang <link>`);
  }
});

test("the CSP blocks nothing the site needs: pages, Google Analytics and the contact form", async () => {
  for (const path of ROUTES) {
    const page = await browser.newPage();
    const problems = [];
    // Google would answer a fake measurement id with noise; only the browser's CSP decision matters here
    await page.route("https://www.googletagmanager.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: "window.__gtagLoaded = true;" }));
    await page.route("https://api.web3forms.com/**", (r) => r.fulfill({ contentType: "application/json", body: "{}" }));
    page.on("console", (m) => /Content Security Policy/i.test(m.text()) && problems.push(m.text().slice(0, 200)));
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", (e) => {
        (window.__csp ??= []).push(`${e.violatedDirective} ${e.blockedURI}`);
      });
    });
    await page.goto(BASE + path, { waitUntil: "load" });
    // gtag loads on the first interaction; the form posts to web3forms
    await page.mouse.move(50, 50);
    await page.dispatchEvent("body", "pointerdown");
    await page.evaluate(() => fetch("https://api.web3forms.com/submit", { method: "POST", body: "{}" }).catch(() => {}));
    await page.waitForTimeout(500);
    problems.push(...(await page.evaluate(() => window.__csp ?? [])));
    assert.deepEqual(problems, [], `${path}: CSP violations`);
    await page.close();
  }
});
