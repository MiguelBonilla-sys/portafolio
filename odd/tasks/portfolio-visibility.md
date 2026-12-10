# Portfolio visibility: curated projects, sharper copy, name search

Branch `feat/portfolio-visibility`. Delivery: one PR, work-unit commits. Runner: `pnpm test` (node:test), `pnpm lint`, `pnpm build`, e2e via CI.

## Specs

- S1 Curate the projects list to 6, in this order: Bikans, QuadShip, Content Engine, ETL, API Auth, IDN thesis ("Mi propuesta es dejar 6 proyectos en este orden: Bikans, QuadShip, Content Engine, ETL, API Auth y la tesis. Los otros 6 saldrían de la lista pero seguirían en GitHub."). The rest leave the site; their old URLs must not break (redirect to the projects list).
- S2 Rewrite the visible copy of the 6 projects "sobretodo ayudate con /humanizer-toolkit pero generando las creativo mira las skills que usamos en coordenadas para creacion de contenido". Facts stay as they are (no invented numbers).
- S3 "darle mejor visibilidad ademas toca mejorar la aparicion en busquedas" and "y mejorarlo hasta para mi nombre" (Google search for "miguel bonilla" does not show him). Assumption: target queries are "Miguel Bonilla" + role, and "Miguel Ángel Bonilla Torres"; no ranking outcome is promised.

## Tasks

- T1 S1 curate + redirects + tests. Route: inline.
- T2 S2 project copy rewrite (es/en). Route: inline, after the Coordenadas skills map.
- T3 S3 entity/name SEO on site (visible full name, Person @id graph, meta) + off-site checklist for the owner. Route: inline.

## Log

- L1 (2026-12-10) "hagamos esa mejora y asi y sobretodo ayudate con /humanizer-toolkit pero generando las creativo mira las skills que usamos en coordenadas para creacion de contenido y sobretodo darle mejor visibilidad ademas toca mejorar la aparicion en busquedas"
- L2 (2026-12-10) "y mejorarlo hasta para mi nombre" + screenshot of Google AI Overview for "miguel bonilla" listing other people.
- L3 Evidence: `site:mangel14.dev` indexes thin pages (pizzeria-casa, flask-api, redes-sockets, seguimiento). Search for "Miguel Ángel Bonilla Torres" returns GitHub, LinkedIn, coordenadas.co/nosotros, YouTube, Instagram, but not mangel14.dev. The full name appears on the site only in JSON-LD and /cv.
