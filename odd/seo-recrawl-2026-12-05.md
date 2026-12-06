# Screaming Frog re-crawl of production, 2026-12-05 (after PR #9)

Source: SF 25.2, start 20:23, `https://mangel14.dev/`, text-only rendering, 107 of 107 URLs. Counts are from the SF Problems panel (screenshot `sf-h2dup.png` in the session scratchpad). URL lists were rebuilt with `crawl.py` against production (38 HTML pages, 78 same-host URLs) and match SF on every count it can reproduce (noindex 2, H2 multiple 18, H1 duplicate 14, 3xx 1).

Progress: 15 issues (before PR #8) -> 8 (after #8) -> 8 rows now, with smaller counts. Gone since the last crawl: long and duplicate titles, duplicate og/twitter titles, missing H2, wrong feed content type, canonicals, hreflang. Down: H2 duplicate 14 -> 2, thin content 8 -> 6.

## Issues now

| # | SF issue | URLs | Type / priority |
|---|---|---|---|
| 1 | Directives: Noindex | 2: `/es/tarjeta`, `/en/card` (`noindex, follow`) | Warning / High |
| 2 | Content: Low content pages | 6: `/es/blog`, `/en/blog` (about 71-73 words by my count), `/es/proyectos/sentinel-rag`, `/en/projects/sentinel-rag` (170-174), `/es/proyectos/taskflow`, `/en/projects/taskflow` (about 189 en) | Opportunity / Medium |
| 3 | H2: Multiple | 18 of 38 pages have more than one H2 (the 18 case-study pages and home/CV/privacy pages); SF's own text says this is not a problem | Warning / Low |
| 4 | H1: Duplicate | 14 = 7 es/en pairs with the same H1: home ("Miguel Bonilla"), `/blog`, CV ("Miguel Ángel Bonilla Torres"), API Auth Gateway, ETL Pipeline: Dow Jones Sentiment, GEO Streamlit, Pizzería de la Casa App | Opportunity / Low |
| 5 | Content: Difficult readability | 10 Spanish pages plus `/en/projects`; SF applies the English Flesch formula to Spanish text. Old crawl list: blog, privacy, project list, etl-parcial, seguimiento-bibliografico, flask-api, geo-streamlit, pizzeria-casa, sentinel-rag (scores 36-50) | Opportunity / Low |
| 6 | Links: pages with many external outlinks | 2: `/es`, `/en` with 20 external followed links each (github 5, coordenadas.co 4, linkedin 3, x.com 3, bikans.com 2, quadship.app 1, app.bikans.com 1, dashdect 1). Other pages have 9 or fewer, so the SF threshold looks like 10 | Warning / Low |
| 7 | H2: Duplicate | 2: `/es/proyectos`, `/en/projects`. SF only compares the first two H2 columns; the first H2 there is a project title that is identical in es and en (ETL Pipeline: Dow Jones Sentiment, then Pizzería de la Casa App and GEO Streamlit). The rest of the duplicates I computed (`Experience` on `/en` and `/en/cv`) are beyond the first two H2s, so SF does not list them | Opportunity / Low |
| 8 | Response codes: internal redirect (3xx) | 1: `/` -> 307 -> `/es` (locale detection) | Warning / Low |

## Constraints already decided (do not reopen without the user)

- TaskFlow and Sentinel RAG have no repository and no evidence (`docs/remediation/CONTENT_DECISIONS.md`): their text must not be invented. They need text from the user.
- The business card pages are `noindex` on purpose.
- Project names are proper names; es/en titles that are identical (API Auth Gateway, GEO Streamlit, Pizzería de la Casa App, ETL Pipeline: Dow Jones Sentiment) are the real names.
- No Co-Authored-By or AI attribution in commits or PRs; conventional commits in English; pnpm only; the user decides when to commit, push and merge.
- Section names on project pages already carry a visually hidden project suffix (PR #9); template blocks (Stack, table of contents, CTA, other projects) are h3 (PR #8).
- Search engines do not need SF's "zero issues": every item above is Low priority except the intentional noindex and the content that needs the author.

## Open question for the fix plan

Which of these are worth changing in code, which should be silenced in SF (Config > Spider > Preferences thresholds, custom issue filters, or excluding the card URLs), and which wait for author content.

# Determination (Opus, read-only plan) and what was done

None of the 8 issues needs a change to how the site works. Decisions:

| # | Issue | Decision | Reason |
|---|---|---|---|
| 1 | Noindex (card) | SILENCE in SF | Intentional; `e2e/security.test.mjs` already checks `noindex, follow` |
| 2 | Low content (blog x2, sentinel-rag x2, taskflow x2) | WAIT | Blog posts are drafts; the two projects need the owner's text. Do not lower SF's 200-word threshold |
| 3 | H2 multiple (18) | SILENCE (accepted baseline) | Correct structure; SF says it is not a problem |
| 4 | H1 duplicate (7 pairs) | SILENCE (accepted baseline) | Same proper name in both languages; hreflang links each pair |
| 5 | Readability | SILENCE | English Flesch applied to Spanish |
| 6 | High external outlinks (`/es`, `/en`) | SILENCE | 20 links to the owner's own work; SF threshold is 10 |
| 7 | H2 duplicate (project lists) | SILENCE (accepted baseline) | First card title is a proper name |
| 8 | `/` -> 307 -> `/es` | SILENCE + FIX + guard test | See below |

## Done in code (branch `fix/seo-root-redirect-guard`, uncommitted)

- `e2e/seo.test.mjs`: new test "the bare root only switches language by 307, and nothing links to it" (307 to `/es` or `/en` by `Accept-Language`; no `href` to `/` or `https://mangel14.dev` on `/es`, `/en`, `/es/blog`, `/en/projects`; no bare `<loc>` or hreflang to `/` in the sitemap). RED against production: `/es links to /`.
- Correction to the plan's premise: the home DID link to `/`. The demo button of the portfolio project pointed to `https://mangel14.dev`, so SF found `/` through that link, and changing the start URL alone would not have removed the 3xx. `data/projects.es.json` and `data/projects.en.json` (line 215) now point to `https://mangel14.dev/es` and `https://mangel14.dev/en`.
- `test/content.test.ts`: es/en links must still match, except that the site's own home is compared without its locale.
- Checks: lint ok, tsc ok, 197 unit tests, e2e seo 12/12, security 3/3, webmcp 2/2, smoke 9/9 on a local production build.
- Corrections to the plan: the blog has 1 post per language but both are `draft: true`, so production shows the empty state; x-default in the sitemap points to `/es/...`, not `/`.

## Owner steps in Screaming Frog 25.2 (before the next crawl)

1. #1: Config > Exclude, add `https://mangel14\.dev/(es/tarjeta|en/card)$`. Do not use "Respect Noindex": it would hide an accidental noindex on a real page.
2. #5: Config > Spider > Extraction > Page Details, untick "Readability" (this also drops Flesch for English pages).
3. #6: Config > Spider > Preferences > Links, set "High External Outlinks" to 30.
4. #8: start the crawl at `https://mangel14.dev/es` and tick Config > Spider > Crawl > "Crawl Outside of Start Folder"; check it still finds about 36 indexable pages.
5. #3, #4, #7 have no per-issue mute. Keep this crawl as the baseline and use Mode > Compare (needs Storage Mode = Database); only rows marked "Added" are new. Expected: H2 multiple about 18, H1 duplicate 14, H2 duplicate 2.
6. Save the settings with File > Configuration > Save As (outside the repo). Leave "Low Content Word Count" at 200.

## Questions for the owner (nothing is done until answered)

1. Sentinel RAG and TaskFlow: is there real work behind them (private or client repo you can describe without linking it)? If yes, 3 to 5 sentences each in es and en, which go verbatim into `longDescription` (size S; keep `status: unverified`, no links). If not, hide them with `"hidden": true` in both JSON files like LedgerCore (HIGH RISK: their 4 URLs return 404 and leave the sitemap; also remove `/es/proyectos/taskflow` from `e2e/seo.test.mjs` line 39 and update `docs/remediation/CONTENT_DECISIONS.md` section 1; check Search Console for impressions or backlinks first). No answer: change nothing.
2. Do you accept H2 multiple, H1 duplicate, H2 duplicate and the thin blog index as known rows, using Mode > Compare to catch new ones? If not, the only option is changing visible headings, which goes against the decided constraints.

## Update: TaskFlow and Sentinel RAG drafted (owner request, uncommitted)

The owner said both are functional demos still being finished and asked for a draft with the problem they solve and the architecture. Added `caseStudy` (need, solution, architecture summary and flow, limitations) to both projects in es and en. Not added on purpose: role, decisions, challenges, validation and results, because nothing supports them. The limitations state that they are demo projects, in development, with no public repository or hosted demo. The architecture flow is a draft derived from the already published stack (React, TypeScript, FastAPI, PostgreSQL, WebSockets, ChromaDB, Ollama); the owner must correct it to match what he finishes. Status stays `unverified`, links stay null. Pages now have 438-517 words and 5 H2 each (was 150-190 words). Checks: 197 unit tests, lint, tsc, e2e seo 12, security 3, webmcp 2, smoke 9 on a local build.
