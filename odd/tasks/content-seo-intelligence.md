# content-seo-intelligence
Objetivo: que el repo haga por su cuenta lo que hace Distribb para mangel14.dev (Search Console, keywords, optimizaciones, visibilidad en IA), reutilizando `agent/`.
Rama: main, sin commits hasta autorización. Entrega: ask-on-risk. Tests: `pnpm test` (`node --test agent/test/*.test.ts test/*.test.ts`).

## Specs
S1. Leer el rendimiento de Search Console de `sc-domain:mangel14.dev` (consultas, páginas, impresiones, clics, CTR, posición) con la API oficial. La cuenta de servicio llega por variable de entorno. Sin credenciales en el repo ni en logs.
S2. Reporte que clasifique: striking distance (posiciones 5 a 20 con impresiones), CTR bajo en buena posición, pérdida de clics mes a mes, canibalización (dos páginas para la misma consulta).
S3. Salida en JSON y Markdown. Solo lectura: no cambia contenido ni publica nada.
S4. Tests con respuestas de la API simuladas. Ningún test llama a Google.
S5. La prueba en vivo queda bloqueada hasta que Miguel dé acceso a la cuenta de servicio. Se reporta como pendiente, nunca como verificada.
S6. Supuesto: sin dependencias nuevas si se puede. La firma JWT se hace con `node:crypto`.

## Tasks
T1 | S1-S4, S6 | route: delegated (Opus) | status: done (tests 15/15 nuevos, suite 246/246, tsc limpio) | S5: pending (prueba en vivo, falta acceso a la cuenta de servicio) | commit: - (sin commitear)
T2 | keywords (fuente: decisión pendiente de Miguel) | status: pending
T3 | optimizaciones como PR con diff de MDX, nunca publicación automática | status: pending
T4 | visibilidad en IA (script semanal con prompts de compradores) | status: pending
T5 | invertir el orden del motor: inglés primero, español por traducción (`agent/graph.ts`) | status: pending, requiere OK
T6 | backlinks: solo estrategia manual de `docs/BACKLINK_STRATEGY.md`, sin red automática | fuera de alcance

## Log
L1 (2026-12-15), verbatim: "quiero que tu investigues como funciona distribb que hagas un analisis para generar nosotros mismo lo mismo"
L2 (2026-12-15), verbatim: "si dale mejorar todo pasaselo a un opus"
L3 (2026-12-15), verbatim: "los hace en ingles y tu los pasas a español"
L4: el análisis de brecha está en Engram (topic `content/engine-vs-distribb`).
L5 (2026-12-15): T1 implementado en agent/search-console/, agent/test/search-console.test.ts y docs/seo/search-console.md. RED observado (módulo inexistente), GREEN 15/15, suite 246/246, tsc limpio. Verificado por el padre: archivos nuevos únicamente, sin cambios en archivos existentes, sin commits. Pendiente: S5 y decidir si se agrega script en package.json y calendario semanal.
