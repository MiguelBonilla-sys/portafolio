# Portfolio visibility: curated projects, sharper copy, name search

Branch `feat/portfolio-visibility`. Delivery: one PR, work-unit commits. Runner: `pnpm test` (node:test), `pnpm lint`, `pnpm build`, e2e via CI.

## Specs

- S1 Curate the projects list to 6, in this order: Bikans, QuadShip, Content Engine, ETL, API Auth, IDN thesis ("Mi propuesta es dejar 6 proyectos en este orden: Bikans, QuadShip, Content Engine, ETL, API Auth y la tesis. Los otros 6 saldrían de la lista pero seguirían en GitHub."). The rest leave the site; their old URLs must not break (redirect to the projects list).
- S2 Rewrite the visible copy of the 6 projects "sobretodo ayudate con /humanizer-toolkit pero generando las creativo mira las skills que usamos en coordenadas para creacion de contenido". Facts stay as they are (no invented numbers).
- S3 "darle mejor visibilidad ademas toca mejorar la aparicion en busquedas" and "y mejorarlo hasta para mi nombre" (Google search for "miguel bonilla" does not show him). Assumption: target queries are "Miguel Bonilla" + role, and "Miguel Ángel Bonilla Torres"; no ranking outcome is promised.

## Tasks

- [x] T1 S1 curate + redirects + tests. Route: inline. Commit 1215db1.
- [x] T2 S2 project copy rewrite (es/en). Route: inline. Only ETL and QuadShip cards changed; the other four already met the rules (humanizer: clean text stays).
- [x] T3 S3 Person alternateName with the unaccented spellings + e2e check; full name was already visible in About. Off-site steps go to the owner.

## Log

- L1 (2026-12-10) "hagamos esa mejora y asi y sobretodo ayudate con /humanizer-toolkit pero generando las creativo mira las skills que usamos en coordenadas para creacion de contenido y sobretodo darle mejor visibilidad ademas toca mejorar la aparicion en busquedas"
- L2 (2026-12-10) "y mejorarlo hasta para mi nombre" + screenshot of Google AI Overview for "miguel bonilla" listing other people.
- L3 Evidence: `site:mangel14.dev` indexes thin pages (pizzeria-casa, flask-api, redes-sockets, seguimiento). Search for "Miguel Ángel Bonilla Torres" returns GitHub, LinkedIn, coordenadas.co/nosotros, YouTube, Instagram, but not mangel14.dev. The full name appears on the site only in JSON-LD and /cv.
- L4 Checks: pnpm test 226/226, lint clean, build ok, e2e/seo.test.mjs 14/14 on a local build. smoke e2e not run locally (Playwright browsers missing); CI runs it.
