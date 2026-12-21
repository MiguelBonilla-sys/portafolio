# GEO for hire-intent queries
Objective: make mangel14.dev findable and citable by search engines and AI assistants for long-tail hire queries (systems engineer, full stack developer, Bogotá). Branch `feat/geo-hire-intent`, delivery `ask-on-risk`, runner `pnpm test` + `pnpm test:e2e` against `next start`.

## Specs
- S1 (L1): "entonces empieza a mejorar todo porfa todo es todo porque debemos mejorar todas las paginas todo relacionados asi mejorarlo". Target query: "necesito una persona que sea ingeniero de sistemas y halla trabajado como full stack developer con dos años de experiencia, en bogota".
- S2: Structured data says what the pages say: Person keeps `jobTitle` "Development Lead" (current role) and adds the occupation "Full Stack Developer" in Bogotá; /cv publishes a ProfilePage with the Person. No invented facts.
- S3: Titles and descriptions of every sitemap page carry the role, stack or city where it is true and natural; fix "API Auth Gateway (ES)/(EN)" and the vague "Otros proyectos"; home title names Bogotá. CV PDF/ATS output must not change.
- S4: A hire-intent page (`/es/contratar`, `/en/hire`) that answers first: profession, years, city, stack, availability, what he is looking for, proof (projects) and contact, with a visible FAQ and FAQPage JSON-LD; linked from navigation/CV/home and listed in the sitemap and llms.txt. Only verified facts (messages, CONTENT_VERIFICATION).
- S5: Spanish version of the full-stack post (`/es/blog/desarrollador-full-stack`), localized from the English one, same facts.
- S6 (L3): "cual es mi oferta, para quien necesitan de mis servicios en la homepage, y donde estoy para que google entienda" / "el meta title y meta description toca tenerlos optimisados siempre". Home states offer, audience and location in visible HTML and in title/description; every page title <=60 and description 70-155, keyword first.

## Tasks
- [x] T1 S2 inline: Person.hasOccupation + ProfilePage on /cv, unit test. status: done
- [x] T2 S3 inline: titles/descriptions pass. status: done
- [x] T3 S4 inline: hire page, route, links, sitemap, llms.txt, tests. status: done
- [x] T5 S6 inline: home offer/audience/location + meta pass on all pages. status: done
- [x] T4 S5 inline: ES full-stack post. status: done
Route evidence: no Writer trigger (units depend on shared messages/routing; each under several minutes of independent work), so the parent writes inline.

## Log
- L1 2026-12-20 Miguel: "entonces empieza a mejorar todo porfa todo es todo porque debemos mejorar todas las paginas todo relacionados asi mejorarlo"
- L2 2026-12-20 Research: on-page text already matches; gaps are indexing (Google 10/52), Bing unknown, no Person on /cv, no hire page, ES full-stack post missing. GSC sitemap resubmitted and 9 indexing requests made.
- L3 2026-12-20 Miguel: "cual es mi oferta, para quien necesitan de mis servicios en la homepage, y donde estoy para que google entienda" + "el meta title y meta description toca tenerlos optimisados siempre". Also asked: "investiga tambien la mejor aplicacion del mundo para seo, que sea gratuita y asi tu lo puedas usar" (research running).
- L4 2026-12-20 Done on feat/geo-hire-intent: 455ab09 (CSP: GA4+Signals hits were blocked in production; Risk item 2, adds Google hosts only), 0b0996b (T1 T2 T3 T5), 754e659 (T4). RED observed against production for geo e2e and the CSP unit test. pnpm test 253/253, e2e 35 pass 1 skipped, tsc and lint clean. Not pushed. Backlinks: about 3 referring domains, all own or profiles. Free tools: Bing Webmaster Tools (AI Performance) + unlighthouse + GSC API; Ahrefs API needs a paid plan.
