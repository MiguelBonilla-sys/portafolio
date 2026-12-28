# gentle-ai blog post

Objective: a technical blog post (ES + EN) on how Miguel works with gentle-ai, Engram and Guardian Angel, companion to the "Mundo Gentle" Quax short. Branch: feat/gentle-ai-blog (local commits only on request). Delivery: ask-on-risk. Tests: `pnpm test` (node --test).

## Specs

- S1: Miguel: "ahora preparemos el blog, que ahi se hable mas tecnico siempre con diagramas". Post in content/blog/es and content/blog/en, technical, with diagrams.
- S2: "puedes poner la cara de quax diciendo algo sem-humoristico". A Quax face with a short semi-humorous line, rendered in the post. Quax lines are character content: Miguel approves them.
- S3: "con referencias de la pagina de gentle-ai, github y linkdlen del chico que lo hizo". Cite gentlemanprogramming.com/gentle-ai/, the GitHub repos and Alan Buscaglia's LinkedIn (linkedin.com/in/alanbuscaglia/).
- S4: "para eso siempre usa /humanizer-toolkit". Prose passes humanizer-toolkit.
- S5: GGA: "en el de bikans pero menciona sola la pagina de app.bikans.co y uso claude code"; "solo se menciona como se usa ahi pero sin decir claramente que hay ahi, porque es una app con codigo privado"; "osea lo que ti diras es como es como se uso". Describe how GGA is used on app.bikans.co with Claude, in general terms, no repo, code, rule list or app internals.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S2 | inline | done | ```quax block as a game dialogue box (Image #57), transparent bust quax-bust.webp; RED→GREEN test/quax-says.test.ts |
| T2 | S1 | inline | done | 5 animated SVGs, one per kind (flow, 2 sequence, comparison, code), plain-language labels; generator kept in scratchpad |
| T3 | S1-S5 | inline | done | ES + EN MDX, draft: true; claims checked against gga/gentle-ai binaries; EN scan clean |
| T4 | all | inline | pending | pnpm test 252/252, tsc+eslint clean, headless render checked; Quax lines approved (L4); waits on the LinkedIn video URN/URL (```linkedin-video slot with [DATO?]) and Miguel's OK to publish |

## Log

- L1 (2026-12-20) Miguel: "ahora preparemos el blog, que ahi se hable mas tecnico siempre con diagramas, puedes poner la cara de quax diciendo algo sem-humoristico, con referencias de la pagina de gentle-ai, github y linkdlen del chico que lo hizo"
- 2026-12-20: research from primary sources saved in Engram topic blog/gentle-ai-post/research (versions gentle-ai 5.3.1, engram 3.8.0, gga v2.10.1). SDD is retired in gentle-ai v4 (ODD now); "harness layer" is not public wording.
- 2026-12-20: GGA was not active in any local repo. On Miguel's go ("si activalo en AppBikkans con claude", "escribelo tu"), wrote AppBikkans/AGENTS.md (uncommitted) and ran `gga install`; dry run with nothing staged OK. First real review will be Miguel's next commit there.

- L2 (2026-12-20) Miguel: "pero sin fondo jaja", "como algo asi[Image #57]", "pero diagramas tecnicas pueden ser pero entendibles", "y pueden estar animadas otros mas", "y no repitas diagramas".
- L3 (2026-12-20) Miguel reported the runtime error "Too big: expected string to have <=170 characters → at description"; descriptions shortened to 141/146 chars. Prose forced a 1200/630 aspect on every img; SVG diagrams now opt out.
- L4 (2026-12-20) Miguel: "apruebo las frases de Quax". Also asked "ahora solo falta el espacio donde va estar el video": linkedin-video block added with [DATO?] urn/url until the video is posted.
- L5 (2026-12-20) Miguel: "si, agendalo para el 28 tanto aca como mi calendario". Added to content/blog-schedule.json (2026-12-28) and a Google Calendar event 2026-12-28 09:00 Bogotá. The scheduler reads main on GitHub and refuses to publish while [DATO?] remains.
- L6 (2026-12-22) app.bikans.co has no DNS record; both posts now link https://app.bikans.com (S5 quote kept verbatim). Miguel: "sí, cámbialo a .com y súbelo".
- L7 (2026-12-28) Miguel: "sí, pásalo al 5 y el artículo al 6". The v3 render of the video ends on 2026-12-29, so the video moves to LinkedIn on 2027-01-05 09:00 Bogotá and the article to 2027-01-06 in content/blog-schedule.json. Google Calendar: the old event moved to 2027-01-05 and a new one was added on 2027-01-06. The [DATO?] urn/url must be filled on main before 2027-01-06 08:00.
