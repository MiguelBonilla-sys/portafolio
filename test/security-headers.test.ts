import { test } from "node:test";
import assert from "node:assert/strict";
import { securityHeaders } from "../lib/security-headers.ts";

const find = (headers: { key: string; value: string }[], key: string) => headers.find((h) => h.key === key)?.value;

test("every environment sends nosniff, a referrer policy and a same-origin frame policy", () => {
  for (const production of [true, false]) {
    const headers = securityHeaders(production);
    assert.equal(find(headers, "X-Content-Type-Options"), "nosniff");
    assert.equal(find(headers, "Referrer-Policy"), "strict-origin-when-cross-origin");
    assert.equal(find(headers, "X-Frame-Options"), "SAMEORIGIN");
  }
});

test("the CSP only ships in production, because Next's dev server needs eval", () => {
  assert.equal(find(securityHeaders(false), "Content-Security-Policy"), undefined);
  assert.ok(find(securityHeaders(true), "Content-Security-Policy"));
});

test("the production CSP keeps Google Analytics and the contact form working", () => {
  const csp = find(securityHeaders(true), "Content-Security-Policy") ?? "";
  const directive = (name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";
  assert.match(directive("script-src"), /https:\/\/www\.googletagmanager\.com/);
  assert.match(directive("script-src"), /'unsafe-inline'/, "Next hydration and the gtag bootstrap are inline scripts");
  assert.match(directive("connect-src"), /'self'/); // the contact form posts to /api/contact
  assert.doesNotMatch(directive("connect-src"), /web3forms/);
  assert.match(directive("connect-src"), /https:\/\/\*\.google-analytics\.com/);
  assert.match(directive("img-src"), /https:\/\/\*\.google-analytics\.com/);
});

test("the production CSP lets GA4 with Google Signals send its hits to Google's own hosts", () => {
  const csp = find(securityHeaders(true), "Content-Security-Policy") ?? "";
  const hosts = (name: string) => (csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "").split(" ");
  // A *.host wildcard does not match the bare host, and Signals adds google.com and the country domain
  for (const host of ["https://analytics.google.com", "https://www.google.com", "https://www.google.com.co"]) {
    assert.ok(hosts("connect-src").includes(host), `connect-src ${host}`);
  }
  for (const host of ["https://www.google.com", "https://www.google.com.co", "https://*.g.doubleclick.net"]) {
    assert.ok(hosts("img-src").includes(host), `img-src ${host}`);
  }
});

test("the production CSP lets Microsoft Clarity load its tag and send its data", () => {
  const csp = find(securityHeaders(true), "Content-Security-Policy") ?? "";
  const hosts = (name: string) => (csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "").split(" ");
  // The tag comes from www.clarity.ms and then a lettered *.clarity.ms host; uploads also reach c.bing.com
  for (const host of ["https://www.clarity.ms", "https://*.clarity.ms"]) assert.ok(hosts("script-src").includes(host), `script-src ${host}`);
  for (const name of ["connect-src", "img-src"]) {
    for (const host of ["https://www.clarity.ms", "https://*.clarity.ms", "https://c.bing.com"]) assert.ok(hosts(name).includes(host), `${name} ${host}`);
  }
});

test("preview deployments allow the Vercel toolbar, and production never does", () => {
  const prod = find(securityHeaders(true), "Content-Security-Policy") ?? "";
  const preview = find(securityHeaders(true, true), "Content-Security-Policy") ?? "";
  assert.doesNotMatch(prod, /vercel\.live|pusher/);
  const directive = (name: string) => preview.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";
  for (const name of ["script-src", "connect-src", "img-src", "frame-src", "style-src", "font-src"]) {
    assert.match(directive(name), /https:\/\/vercel\.live/, name);
  }
  assert.match(directive("connect-src"), /wss:\/\/ws-us3\.pusher\.com/);
  // the preview list only adds sources: everything production allows is still allowed
  assert.match(directive("script-src"), /https:\/\/www\.googletagmanager\.com/);
  assert.match(preview, /(^|; )object-src 'none'/);
  assert.doesNotMatch(preview, /unsafe-eval/);
});

test("the production CSP blocks plugins, framing by other sites and base-tag hijacking, and never allows eval", () => {
  const csp = find(securityHeaders(true), "Content-Security-Policy") ?? "";
  assert.match(csp, /(^|; )object-src 'none'/);
  assert.match(csp, /(^|; )frame-ancestors 'self'/);
  assert.match(csp, /(^|; )base-uri 'self'/);
  assert.match(csp, /(^|; )default-src 'self'/);
  assert.doesNotMatch(csp, /unsafe-eval/);
});

test("the CSP lets the LinkedIn and YouTube players load in a frame, and no other site", () => {
  const directive = (csp: string) => csp.split("; ").find((d) => d.startsWith("frame-src ")) ?? "";
  const prod = directive(find(securityHeaders(true), "Content-Security-Policy") ?? "");
  assert.equal(prod, "frame-src https://www.linkedin.com https://www.youtube-nocookie.com");
  // preview deployments add the Vercel toolbar on top of it
  const preview = directive(find(securityHeaders(true, true), "Content-Security-Policy") ?? "");
  assert.match(preview, /https:\/\/www\.linkedin\.com/);
  assert.match(preview, /https:\/\/vercel\.live/);
});
