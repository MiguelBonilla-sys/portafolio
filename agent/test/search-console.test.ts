// Search Console reader and weekly report (feature content-seo-intelligence, T1, S1-S6).
// Every Google response here is simulated: no test reaches the network (S4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";
import {
  DEFAULT_SITE_URL,
  READONLY_SCOPE,
  SEARCH_ANALYTICS_URL,
  TOKEN_URL,
  buildReport,
  classify,
  getAccessToken,
  loadConfig,
  parseServiceAccount,
  querySearchAnalytics,
  renderMarkdown,
  reportWindows,
  runReport,
  scrubSecrets,
  signJwt,
  type FetchLike,
  type SearchRow,
  type ServiceAccount,
} from "../search-console/index.ts";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const PEM = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const SA: ServiceAccount = {
  type: "service_account",
  client_email: "reader@demo-project.iam.gserviceaccount.com",
  private_key: PEM,
  private_key_id: "0123456789abcdef0123456789abcdef01234567",
  token_uri: TOKEN_URL,
};
const SA_JSON = JSON.stringify(SA);
const NOW = new Date("2026-12-15T12:00:00Z");
const PEM_BODY_LINE = PEM.split("\n")[1];

function b64urlJson(part: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
}

interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
}

/** Fake fetch: records each call and answers from a route table keyed by URL prefix. */
function fakeFetch(routes: Record<string, (call: Call) => { status: number; body: unknown }>): { fetch: FetchLike; calls: Call[] } {
  const calls: Call[] = [];
  const fetch: FetchLike = async (url, init) => {
    const call: Call = {
      url: String(url),
      method: init?.method ?? "GET",
      headers: Object.fromEntries(Object.entries((init?.headers ?? {}) as Record<string, string>)),
      body: typeof init?.body === "string" ? init.body : String(init?.body ?? ""),
    };
    calls.push(call);
    const key = Object.keys(routes).find((prefix) => call.url.startsWith(prefix));
    if (!key) throw new Error(`unexpected request to ${call.url}`);
    const { status, body } = routes[key](call);
    const text = typeof body === "string" ? body : JSON.stringify(body);
    return new Response(text, { status, headers: { "Content-Type": "application/json" } });
  };
  return { fetch, calls };
}

const tokenOk = () => ({ status: 200, body: { access_token: "ya29.fake-access-token-value", expires_in: 3599, token_type: "Bearer" } });

// ── S1: service-account auth, JWT signed with node:crypto (S6) ──

test("signJwt builds an RS256 assertion for the read-only Search Console scope, verifiable with the key", () => {
  const jwt = signJwt(SA, NOW);
  const [h, p, s] = jwt.split(".");
  assert.deepEqual(b64urlJson(h), { alg: "RS256", typ: "JWT", kid: SA.private_key_id });
  const claims = b64urlJson(p);
  const iat = Math.floor(NOW.getTime() / 1000);
  assert.deepEqual(claims, { iss: SA.client_email, scope: READONLY_SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 });
  assert.equal(READONLY_SCOPE, "https://www.googleapis.com/auth/webmasters.readonly");
  const ok = verify("RSA-SHA256", Buffer.from(`${h}.${p}`), createPublicKey(privateKey), Buffer.from(s, "base64url"));
  assert.equal(ok, true);
});

test("getAccessToken exchanges the signed assertion for a bearer token", async () => {
  const { fetch, calls } = fakeFetch({ [TOKEN_URL]: tokenOk });
  const token = await getAccessToken(SA, { fetch, now: () => NOW });
  assert.equal(token, "ya29.fake-access-token-value");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "POST");
  const form = new URLSearchParams(calls[0].body);
  assert.equal(form.get("grant_type"), "urn:ietf:params:oauth:grant-type:jwt-bearer");
  assert.equal(form.get("assertion")?.split(".").length, 3);
});

test("a rejected token exchange throws without the key, the assertion or any token in the message", async () => {
  const { fetch } = fakeFetch({
    [TOKEN_URL]: (call) => ({
      status: 400,
      // A hostile or chatty error body that echoes what it received.
      body: { error: "invalid_grant", error_description: `bad assertion ${new URLSearchParams(call.body).get("assertion")} key ${PEM} access_token ya29.leaked-token` },
    }),
  });
  await assert.rejects(getAccessToken(SA, { fetch, now: () => NOW }), (e: Error) => {
    assert.match(e.message, /400/);
    assert.match(e.message, /invalid_grant/);
    assert.doesNotMatch(e.message, /BEGIN PRIVATE KEY/);
    assert.ok(!e.message.includes(PEM_BODY_LINE), "private key body leaked");
    assert.doesNotMatch(e.message, /eyJ[\w-]+\.[\w-]+\./, "assertion leaked");
    assert.doesNotMatch(e.message, /ya29\.leaked/, "access token leaked");
    return true;
  });
});

test("parseServiceAccount rejects malformed JSON without echoing the secret it was given", () => {
  const broken = `{"type":"service_account","private_key":"${PEM_BODY_LINE}`;
  assert.throws(() => parseServiceAccount(broken), (e: Error) => {
    assert.match(e.message, /GSC_SERVICE_ACCOUNT_JSON/);
    assert.ok(!e.message.includes(PEM_BODY_LINE), "secret echoed in parse error");
    return true;
  });
  assert.throws(() => parseServiceAccount(JSON.stringify({ type: "service_account" })), (e: Error) => {
    assert.match(e.message, /GSC_SERVICE_ACCOUNT_JSON/);
    return true;
  });
  // base64 of the JSON is accepted too (env stores that strip newlines)
  assert.equal(parseServiceAccount(Buffer.from(SA_JSON).toString("base64")).client_email, SA.client_email);
  assert.equal(parseServiceAccount(SA_JSON).private_key, PEM);
});

test("scrubSecrets removes PEM blocks, JWTs, Google access tokens and the account's own key values", () => {
  const text = `pk=${PEM} jwt=eyJhbGciOi.eyJpc3MiOi.c2lnbmF0dXJl tok=ya29.a0AfH6SM-abc id=${SA.private_key_id} "access_token": "opaque-value"`;
  const out = scrubSecrets(text, SA);
  assert.ok(!out.includes(PEM_BODY_LINE));
  assert.doesNotMatch(out, /BEGIN PRIVATE KEY/);
  assert.doesNotMatch(out, /eyJhbGciOi\.eyJpc3MiOi/);
  assert.doesNotMatch(out, /ya29\.a0AfH6SM/);
  assert.ok(!out.includes(SA.private_key_id!));
  assert.doesNotMatch(out, /opaque-value/);
});

test("loadConfig reads GSC_SERVICE_ACCOUNT_JSON and defaults the property to sc-domain:mangel14.dev", () => {
  assert.equal(DEFAULT_SITE_URL, "sc-domain:mangel14.dev");
  const cfg = loadConfig({ GSC_SERVICE_ACCOUNT_JSON: SA_JSON });
  assert.equal(cfg.siteUrl, "sc-domain:mangel14.dev");
  assert.equal(cfg.serviceAccount.client_email, SA.client_email);
  assert.equal(loadConfig({ GSC_SERVICE_ACCOUNT_JSON: SA_JSON, GSC_SITE_URL: "https://mangel14.dev/" }).siteUrl, "https://mangel14.dev/");
  assert.throws(() => loadConfig({}), /GSC_SERVICE_ACCOUNT_JSON is not set/);
});

// ── S1: reading performance rows ──

test("querySearchAnalytics posts to the encoded property with the bearer token and pages through all rows", async () => {
  const pages = [
    { rows: [{ keys: ["q1", "https://mangel14.dev/es/blog/a"], clicks: 3, impressions: 40, ctr: 0.075, position: 4.2 }, { keys: ["q2", "https://mangel14.dev/es/blog/b"], clicks: 0, impressions: 10, ctr: 0, position: 12 }] },
    { rows: [{ keys: ["q3", "https://mangel14.dev/en/blog/a"], clicks: 1, impressions: 9, ctr: 0.11, position: 8 }] },
  ];
  let n = 0;
  const { fetch, calls } = fakeFetch({ [SEARCH_ANALYTICS_URL]: () => ({ status: 200, body: pages[n++] ?? {} }) });
  const rows = await querySearchAnalytics(
    { siteUrl: "sc-domain:mangel14.dev", startDate: "2026-11-15", endDate: "2026-12-12", accessToken: "ya29.t" },
    { fetch, rowLimit: 2 }
  );
  assert.deepEqual(rows, [
    { query: "q1", page: "https://mangel14.dev/es/blog/a", clicks: 3, impressions: 40, ctr: 0.075, position: 4.2 },
    { query: "q2", page: "https://mangel14.dev/es/blog/b", clicks: 0, impressions: 10, ctr: 0, position: 12 },
    { query: "q3", page: "https://mangel14.dev/en/blog/a", clicks: 1, impressions: 9, ctr: 0.11, position: 8 },
  ]);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, `${SEARCH_ANALYTICS_URL}/sc-domain%3Amangel14.dev/searchAnalytics/query`);
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].headers.Authorization, "Bearer ya29.t");
  assert.deepEqual(JSON.parse(calls[0].body), { startDate: "2026-11-15", endDate: "2026-12-12", dimensions: ["query", "page"], type: "web", rowLimit: 2, startRow: 0 });
  assert.equal(JSON.parse(calls[1].body).startRow, 2);
});

test("a Search Console API error surfaces status and reason, never the bearer token", async () => {
  const { fetch } = fakeFetch({
    [SEARCH_ANALYTICS_URL]: () => ({ status: 403, body: { error: { code: 403, message: "User does not have sufficient permission for site 'sc-domain:mangel14.dev'. Bearer ya29.echoed-token" } } }),
  });
  await assert.rejects(
    querySearchAnalytics({ siteUrl: "sc-domain:mangel14.dev", startDate: "2026-11-15", endDate: "2026-12-12", accessToken: "ya29.echoed-token" }, { fetch }),
    (e: Error) => {
      assert.match(e.message, /403/);
      assert.match(e.message, /sufficient permission/);
      assert.doesNotMatch(e.message, /ya29\.echoed-token/);
      return true;
    }
  );
});

// ── S2: classification ──

const P = (path: string) => `https://mangel14.dev${path}`;
const row = (query: string, path: string, clicks: number, impressions: number, position: number): SearchRow => ({
  query,
  page: P(path),
  clicks,
  impressions,
  ctr: impressions ? clicks / impressions : 0,
  position,
});

const CURRENT: SearchRow[] = [
  // striking distance: positions 5 to 20 with impressions
  row("fastapi jwt gateway", "/es/blog/gateway", 2, 120, 8.4),
  row("etl kpis python", "/es/blog/etl", 1, 60, 5),
  row("etl kpis python dashboard", "/es/blog/etl", 0, 30, 20),
  row("too deep", "/es/blog/etl", 0, 200, 21), // outside the range
  row("barely seen", "/es/blog/etl", 0, 2, 9), // too few impressions
  // low CTR in a good position
  row("miguel bonilla", "/es", 1, 300, 1.6), // 0.3% at position ~2
  row("mangel14", "/en", 40, 200, 1.1), // healthy CTR, not flagged
  // cannibalization: two pages of the same locale for one query
  row("langgraph telegram bot", "/es/blog/agente", 3, 80, 6),
  row("langgraph telegram bot", "/es/proyectos/agente", 1, 50, 9),
  // locale alternates are hreflang pairs, not cannibalization
  row("quadship", "/es/proyectos/quadship", 2, 40, 3.8),
  row("quadship", "/en/projects/quadship", 2, 40, 3.9),
  // decaying page, current window
  row("portfolio backend", "/es/blog/decay", 4, 100, 7),
];

const PREVIOUS: SearchRow[] = [
  row("portfolio backend", "/es/blog/decay", 20, 150, 4),
  row("fastapi jwt gateway", "/es/blog/gateway", 2, 100, 9),
  row("tiny", "/es/blog/tiny", 2, 10, 5), // drop from 2 clicks is noise
  row("mangel14", "/en", 38, 190, 1.1),
];

test("classify flags striking-distance queries at positions 5 to 20 that have impressions", () => {
  const r = classify(CURRENT, PREVIOUS);
  const found = r.strikingDistance.map((x) => x.query);
  assert.deepEqual(found.sort(), ["etl kpis python", "etl kpis python dashboard", "fastapi jwt gateway", "langgraph telegram bot", "langgraph telegram bot", "portfolio backend"].sort());
  assert.ok(!found.includes("too deep"));
  assert.ok(!found.includes("barely seen"));
  // most impressions first
  assert.equal(r.strikingDistance[0].query, "fastapi jwt gateway");
});

test("classify flags low CTR in a good position and leaves healthy CTR alone", () => {
  const r = classify(CURRENT, PREVIOUS);
  assert.deepEqual(r.lowCtr.map((x) => x.query), ["miguel bonilla"]);
  assert.ok(r.lowCtr[0].expectedCtr > r.lowCtr[0].ctr);
});

test("classify flags month-over-month click decay per page, ignoring tiny baselines", () => {
  const r = classify(CURRENT, PREVIOUS);
  assert.deepEqual(r.clickDecay, [{ page: P("/es/blog/decay"), previousClicks: 20, currentClicks: 4, change: -16, changePct: -0.8 }]);
});

test("classify flags cannibalization within one locale, not across locale alternates", () => {
  const r = classify(CURRENT, PREVIOUS);
  assert.equal(r.cannibalization.length, 1);
  const c = r.cannibalization[0];
  assert.equal(c.query, "langgraph telegram bot");
  assert.deepEqual(c.pages.map((p) => p.page), [P("/es/blog/agente"), P("/es/proyectos/agente")]);
});

// ── S3: JSON and Markdown, read-only ──

test("reportWindows compares the last 28 days of settled data with the 28 days before", () => {
  assert.deepEqual(reportWindows(NOW), {
    current: { startDate: "2026-11-15", endDate: "2026-12-12" },
    previous: { startDate: "2026-10-18", endDate: "2026-11-14" },
  });
});

test("buildReport is plain JSON and renderMarkdown carries every section", () => {
  const report = buildReport({ siteUrl: DEFAULT_SITE_URL, windows: reportWindows(NOW), current: CURRENT, previous: PREVIOUS, generatedAt: NOW });
  assert.deepEqual(JSON.parse(JSON.stringify(report)), report);
  assert.equal(report.siteUrl, "sc-domain:mangel14.dev");
  assert.equal(report.generatedAt, "2026-12-15T12:00:00.000Z");
  assert.deepEqual(report.totals.current, { clicks: 56, impressions: 1222, rows: CURRENT.length });
  const md = renderMarkdown(report);
  for (const heading of ["# Search Console report", "## Striking distance", "## Low CTR in a good position", "## Click decay", "## Cannibalization"]) {
    assert.ok(md.includes(heading), heading);
  }
  assert.match(md, /sc-domain:mangel14\.dev/);
  assert.match(md, /2026-11-15 to 2026-12-12/);
  assert.match(md, /fastapi jwt gateway/);
  assert.match(md, /\/es\/blog\/decay/);
  // a pipe inside a query must not break the Markdown table
  const piped = renderMarkdown(buildReport({ siteUrl: DEFAULT_SITE_URL, windows: reportWindows(NOW), current: [row("a | b", "/es/blog/x", 0, 50, 7)], previous: [], generatedAt: NOW }));
  assert.match(piped, /a \\\| b/);
});

test("runReport reads both windows through Google's read endpoints only and returns JSON plus Markdown", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error("global fetch must not be used in tests");
  }) as typeof fetch;
  try {
    const { fetch, calls } = fakeFetch({
      [TOKEN_URL]: tokenOk,
      [SEARCH_ANALYTICS_URL]: (call) => {
        const { startDate } = JSON.parse(call.body);
        const rows = (startDate === "2026-11-15" ? CURRENT : PREVIOUS).map((r) => ({ keys: [r.query, r.page], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }));
        return { status: 200, body: { rows } };
      },
    });
    const out = await runReport({ GSC_SERVICE_ACCOUNT_JSON: SA_JSON }, { fetch, now: () => NOW });
    assert.equal(out.report.siteUrl, "sc-domain:mangel14.dev");
    assert.equal(out.report.findings.clickDecay.length, 1);
    assert.ok(out.markdown.startsWith("# Search Console report"));
    assert.deepEqual(JSON.parse(out.json), out.report);
    // one token exchange, one query per window; nothing else, and only POSTs to read endpoints
    assert.equal(calls.length, 3);
    assert.equal(calls.filter((c) => c.url === TOKEN_URL).length, 1);
    assert.equal(calls.filter((c) => c.url.endsWith("/searchAnalytics/query")).length, 2);
    for (const c of calls) assert.equal(c.method, "POST");
    // the key never travels in a request header or body to the data API
    for (const c of calls.filter((x) => x.url !== TOKEN_URL)) {
      assert.ok(!c.body.includes(PEM_BODY_LINE));
      assert.ok(!JSON.stringify(c.headers).includes(PEM_BODY_LINE));
    }
  } finally {
    globalThis.fetch = realFetch;
  }
});
