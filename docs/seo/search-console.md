# Search Console report

A read-only reader for Google Search Console and a weekly report for `sc-domain:mangel14.dev`. It reads the last 28 days of query and page performance (clicks, impressions, CTR, position), compares it with the 28 days before, and lists what to work on. It does not change content, publish anything or touch git.

Code: `agent/search-console/`. Tests: `agent/test/search-console.test.ts` (simulated Google responses only; no test reaches the network).

## What the report flags

| Section | Rule (defaults in `DEFAULT_THRESHOLDS`, `agent/search-console/report.ts`) | Typical action |
| --- | --- | --- |
| Striking distance | Query and page rows at average position 5 to 20 with at least 10 impressions | Improve the page, add internal links |
| Low CTR in a good position | Rows above position 5 with at least 20 impressions and a CTR under half of a rough expected CTR (25%, 13%, 9%, 6% for positions 1 to 4) | Rewrite the title and meta description |
| Click decay | Pages with at least 10 clicks in the previous window that lost 30% or more | Check rankings, freshness, competing pages |
| Cannibalization | One query where two or more pages of the same locale each have at least 10 impressions | Merge, redirect or differentiate the pages |

Pages in different locales (`/es/...` and `/en/...`) answering the same query are hreflang alternates, so they are not reported as cannibalization.

Windows: Search Console data settles with a delay of about 3 days, so the current window ends 3 days before the run date. A run on 2026-12-15 compares 2026-11-15 to 2026-12-12 with 2026-10-18 to 2026-11-14.

## Setup

1. In Google Cloud, create a service account in any project and enable the "Google Search Console API" for that project.
2. Create a JSON key for the service account. Keep the file out of the repository.
3. In Search Console, open the `mangel14.dev` domain property, go to Settings, Users and permissions, and add the service account's email (`...@...iam.gserviceaccount.com`) as a user with "Restricted" permission. Read access is all the report needs; it only requests the `webmasters.readonly` scope.

## Environment variables

| Variable | Required | Value |
| --- | --- | --- |
| `GSC_SERVICE_ACCOUNT_JSON` | yes | The full JSON key of the service account, either as raw JSON or base64 of it (useful for stores that mangle newlines) |
| `GSC_SITE_URL` | no | The Search Console property. Default `sc-domain:mangel14.dev` |

Never commit the key or paste it in a log, an issue or a chat. The code keeps it in memory, signs the token request with `node:crypto`, and removes the key, the signed assertion and access tokens from every error message.

## Running it

```sh
# Markdown report on stdout
GSC_SERVICE_ACCOUNT_JSON="$(cat /path/outside/the/repo/key.json)" node agent/search-console/cli.ts

# JSON report on stdout
node agent/search-console/cli.ts --json

# Also write search-console-<end date>.json and .md into a directory
node agent/search-console/cli.ts --out /tmp/gsc-reports
```

Run it once a week (by hand or from a scheduler that has the variable set). The exit code is 1 on any error, with a one-line message on stderr that never contains the key.

## Programmatic use

```ts
import { runReport } from "./agent/search-console/index.ts";

const { report, json, markdown } = await runReport(process.env);
```

`runReport` accepts `{ fetch, now }` for tests. `classify`, `buildReport` and `renderMarkdown` are pure functions over `SearchRow[]`.

## Status

The live run against the real property is pending until the service account has access to the property. Everything up to that point is covered by the simulated tests.
