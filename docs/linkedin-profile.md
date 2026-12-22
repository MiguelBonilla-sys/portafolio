# Perfil de LinkedIn (EN y ES)

> Actualizado: 2026-12-09 (titular de Ingeniero de Sistemas + Full Stack, Linux/Fedora, idiomas y disponibilidad). Revisión previa: 2026-11-23 (checklist de visibilidad en IA y configuración ampliada); 2026-10-26 (Bikans como sistema completo; proyectos por necesidad y solución; Sibartech como freelance; Coordenadas.co y Bikans enlazadas). Base: `PRODUCT.md`, `data/experience.*.json`, `data/projects.*.json` y `docs/audit/CONTENT_VERIFICATION.md`. Buenas prácticas contrastadas con las skills públicas `brianrwagner/ai-marketing-claude-code-skills` y `paramchoudhary/resumeskills`; límite del titular según el blog de talento de LinkedIn.
> Esta sesión no tiene acceso a LinkedIn: son textos listos para revisar y pegar a mano. No agregan cargos, cifras ni experiencia que no estén en esas fuentes.

Perfil principal en inglés (mercado remoto) y perfil secundario en español ("Add profile in another language").

Antes de pegar: cada cifra tiene que ser una que puedas defender en una entrevista. Las marcadas con † están pendientes de confirmar en `CONTENT_VERIFICATION.md`.

## Qué cambió frente a la versión anterior

| Antes | Ahora | Por qué |
|---|---|---|
| Titular "Full Stack Engineer · Python, React & AI Systems" | "Systems Engineer · Full Stack · Python, React & Linux (Fedora)" | Mismo titular que el portafolio, el CV y los datos estructurados; suma la carrera y la operación de servidores Fedora |
| Infraestructura descrita como "un servidor Linux" | Servidores Fedora propios con systemd, firewalld, SELinux y Cockpit | Es lo que administro en Coordenadas.co |
| Sin idiomas ni disponibilidad | Español nativo, inglés A2; remoto o presencial y viajes a clientes | Igual que el CV |
| Tesis descrita con LlamaStack y un número fijo de pruebas | Tesis en coautoría; arquitectura de cinco señales | El repositorio ya no usa LlamaStack y no registra ese número de pruebas |
| "My thesis" | "My co-authored thesis" | El README del proyecto nombra a dos autores |
| Proyecto "API Auth Gateway" con enlace a GitHub | Enlace a la página del proyecto | El repositorio tiene credenciales expuestas pendientes de limpiar |
| Proyecto "Sentinel RAG" | Retirado | No tiene código ni demo públicos |
| Top skill "AI Agents" | "Large Language Models (LLM)" | Lo que muestran los proyectos son integraciones con LLM y RAG |
| Lista de configuración sin foto, URL personalizada ni skills completas | Foto, URL, hasta 50 skills y contacto revisados en la configuración | Son los puntos que las skills públicas revisadas piden; cambios de bajo costo |
| Sin revisión de visibilidad en buscadores de IA | Checklist de 8 puntos con el estado actual del perfil | Una de las skills revisadas lo usa como auditoría final |

## En vivo en LinkedIn (2026-12-21)

Esto es lo que hoy muestra el perfil. Las variantes de abajo quedan como borradores.

- Titular: `Ingeniero de Sistemas (Systems Engineer) · Development Lead & Full Stack Developer | Python (Django, FastAPI), React/Next.js, PostgreSQL | Docker & Linux | LLM & RAG | Bogotá · Remote or on-site`
- About: abre con `Ingeniero de Sistemas y desarrollador full stack en Bogotá, con más de 2 años de experiencia.` y sigue en inglés.
- Educación, campo de estudio: `Ingeniería de Sistemas (Systems Engineering)`.
- Idiomas: Español (nativo) e Inglés (Elementary).
- Pendiente: la descripción de Development Lead espera la entrega de ARM/Hermes.

## Headline (máx. 220 caracteres)

El límite de 220 caracteres lo confirma el blog de talento de LinkedIn. No usar el corte de 60 caracteres en móvil que citan algunos artículos: no encontramos esa regla en una fuente oficial.

**Recomendado**
- EN: `Systems Engineer · Full Stack · Python, React & Linux (Fedora) | FastAPI, Django, Next.js, PostgreSQL | Fedora, Docker, Traefik | LLM integrations & RAG | Open to remote or on-site`
- ES: `Ingeniero de Sistemas · Full Stack · Python, React y Linux (Fedora) | FastAPI, Django, Next.js, PostgreSQL | Fedora, Docker, Traefik | Integraciones con LLM y RAG | Abierto a remoto o presencial`

**Alternativa con evidencia**
- EN: `Systems Engineer · Full Stack · Python, React & Linux (Fedora) | Payroll SaaS in production · co-authored IDN phishing detector | Open to remote or on-site`
- ES: `Ingeniero de Sistemas · Full Stack · Python, React y Linux (Fedora) | SaaS de nómina en producción · detector de phishing IDN en coautoría | Abierto a remoto o presencial`

## About

### English

I'm a Systems Engineer and Full Stack Engineer. I build web applications end to end: APIs in FastAPI and Django, interfaces in React and Next.js, and LLM and RAG integrations where they solve a real problem. Then I run them on Linux.

I'm a Development Lead at Coordenadas.co, working remotely with clients in Colombia and the U.S. I joined Coordenadas.co as a Full Stack Developer in September 2025, and effective November 2026 I lead the technical development of web platforms, digital products and automation solutions. Before both, I was a freelance Junior Backend Engineer for Sibartech Technology SAS, working with Django, FastAPI and PostgreSQL in production.

Some of what I've built:
- Bikans, the payroll and tax withholding platform for the clients of the accounting firm Bikans Asesores, built at Coordenadas.co. Employee data is entered once instead of being typed into two tools. I built the whole system: Django backend, React frontend, two-factor authentication and admin panel.
- My co-authored thesis: an API that flags IDN homograph phishing by combining five signals (Unicode confusables, threat intelligence, an LLM with RAG, a URL classifier and a page probe), with integration and adversarial test suites.
- This portfolio and its content agent (LangGraph.js): it drafts from my notes, checks every number against its source and publishes nothing without my approval.

For the past year I have administered the self-hosted Fedora servers where our client projects run: containerized services behind Traefik with automatic HTTPS, managed with systemd, firewalld, SELinux and Cockpit. I care about the parts that keep software honest: authentication, tests and clear handoffs.

Languages: Spanish (native), English (A2). Based in Bogotá, open to remote or on-site roles and travel to customer sites. Portfolio, case studies and resume: mangel14.dev

### Español

Soy Ingeniero de Sistemas y Full Stack Engineer. Construyo aplicaciones web de punta a punta: APIs en FastAPI y Django, interfaces en React y Next.js, e integraciones con LLM y RAG cuando resuelven un problema real. Después las opero sobre Linux.

Soy Development Lead en Coordenadas.co y trabajo de forma remota con clientes de Colombia y EE. UU. Ingresé como Full Stack Developer en septiembre de 2025 y, a partir de noviembre de 2026, lidero el desarrollo técnico de plataformas web, productos digitales y soluciones de automatización. Antes de ambos, fui Junior Backend Engineer freelance para Sibartech Technology SAS, con Django, FastAPI y PostgreSQL en producción.

Algunas cosas que he construido:
- Bikans, la plataforma de nómina y retención en la fuente para los clientes de la firma contable Bikans Asesores, hecha en Coordenadas.co. Los datos de los empleados se cargan una vez en lugar de digitarse en dos herramientas. Hice el sistema completo: backend en Django, frontend en React, autenticación de dos factores y panel de administración.
- Mi tesis en coautoría: una API que detecta phishing por homógrafos IDN combinando cinco señales (confundibles Unicode, threat intelligence, un LLM con RAG, un clasificador de URL y un sondeo de la página), con pruebas de integración y una suite adversaria.
- Este portafolio y su agente de contenido (LangGraph.js): redacta a partir de mis notas, revisa cada cifra contra su fuente y no publica nada sin mi aprobación.

Desde hace un año administro los servidores Fedora propios donde corren los proyectos de clientes: servicios en contenedores detrás de Traefik con HTTPS automático, gestionados con systemd, firewalld, SELinux y Cockpit. Cuido lo que mantiene honesto al software: autenticación, pruebas y entregas claras.

Idiomas: español (nativo), inglés (A2). Vivo en Bogotá; abierto a roles remotos o presenciales y a viajar a las sedes de los clientes. Portafolio, casos de estudio y CV: mangel14.dev

## Featured

1. Portafolio: `https://mangel14.dev/en`
2. Caso de estudio del detector IDN: `https://mangel14.dev/en/projects/idn-phishing-detector`
3. CV en PDF: `https://mangel14.dev/cv/miguel-bonilla-cv-en.pdf`
4. El primer artículo publicado del blog, cuando exista (no destacar borradores)

## Experiencia

### Coordenadas.co · Bogotá (Remote)

#### Development Lead · Nov 2026 – Present

**EN**
- Leading the technical development of web platforms, digital products and automation solutions, bridging hands-on engineering with technical coordination and delivery.
- Maintain the self-hosted Fedora infrastructure used by all client projects.

**ES**
- Liderazgo técnico en el desarrollo de plataformas web, productos digitales y soluciones de automatización, combinando la ingeniería de software con la coordinación técnica y la entrega de proyectos.
- Mantengo la infraestructura Fedora propia en la que corren todos los proyectos de clientes.

Skills: React · Django · PostgreSQL · n8n · Docker · Coolify · Traefik · Linux · Fedora · SELinux

#### Full Stack Developer · Sep 2025 – Oct 2026

**EN**
- Bikans: one payroll and tax withholding platform where employee data is entered once instead of being typed into two tools. I built the whole system with Django, React and PostgreSQL, with a mandatory second factor; it is in production.
- Content distribution for 6 real estate projects from a single reusable system that personalizes the data for each contact.
- Plugins and API integrations for U.S. clients in 3 industries.
- I deploy and maintain the projects on self-hosted Fedora servers with Docker, Coolify and Traefik: automatic HTTPS and no database ports exposed.
- Managed services with systemd, controlled network access with firewalld, worked with SELinux, and used Cockpit for server administration.

Skills: React · Django · PostgreSQL · n8n · Docker · Coolify · Traefik · Linux · Fedora · SELinux

**ES**
- Bikans: una sola plataforma de nómina y retención en la fuente donde los datos de los empleados se cargan una vez, en vez de digitarse en dos herramientas. Hice el sistema completo, en Django, React y PostgreSQL, con segundo factor obligatorio; está en producción.
- Distribución de contenido para 6 proyectos inmobiliarios desde un solo sistema reutilizable, que personaliza los datos para cada contacto.
- Plugins e integraciones de APIs para clientes de EE. UU. en 3 industrias.
- Despliego y mantengo los proyectos en servidores Fedora propios con Docker, Coolify y Traefik: HTTPS automático y bases de datos sin puertos expuestos.
- Administré servicios con systemd, controlé el acceso de red con firewalld, trabajé con SELinux y usé Cockpit para administrar los servidores.

### Sibartech Technology SAS · Junior Backend Engineer · Feb 2024 – Aug 2025 · Colombia

Tipo de empleo: **Freelance** (en LinkedIn, campo «Employment type»).

**EN**
- Developed and maintained production backend services in Python with Django and FastAPI, with PostgreSQL as the primary database.
- Wrote tests with pytest and containerized services with Docker.

Skills: Python · Django · FastAPI · PostgreSQL · pytest · Docker

**ES**
- Desarrollé y mantuve servicios backend en producción con Python, Django y FastAPI, sobre PostgreSQL.
- Escribí pruebas con pytest y contenedoricé servicios con Docker.

### Universidad de San Buenaventura · Systems Engineering · 2021 – 2026

**EN**: Degree completed. Software architecture, distributed systems and networking. Co-authored thesis with Juan Sebastián Fandiño Novoa: IDN homograph phishing detection API (FastAPI, PostgreSQL, Redis, ChromaDB).

**ES**: Título obtenido. Arquitectura de software, sistemas distribuidos y redes. Tesis en coautoría con Juan Sebastián Fandiño Novoa: API de detección de phishing por homógrafos IDN (FastAPI, PostgreSQL, Redis, ChromaDB).

### Licencias y certificaciones

- Ethical Hacking & Cyber Risk · Universidad Sergio Arboleda · 2025
- Mobile Application Development / Desarrollo de aplicaciones móviles · Universidad Nacional de Colombia · 2023–2024

## Idiomas (sección Languages)

- Spanish / Español: Native or bilingual proficiency
- English / Inglés: Elementary proficiency (A2)

## Proyectos (sección Projects)

Enlaza siempre la página del portafolio: ahí está el caso de estudio y desde ahí el repositorio cuando corresponde.

| Proyecto | Enlace |
|---|---|
| Bikans: Payroll & Tax SaaS | `https://mangel14.dev/en/projects/bikans` |
| IDN Homograph Phishing Detector (co-authored thesis) | `https://mangel14.dev/en/projects/idn-phishing-detector` |
| mangel14.dev & Content Engine | `https://mangel14.dev/en/projects/portafolio-content-engine` |
| API Auth Gateway (hackathon) | `https://mangel14.dev/en/projects/api-auth-hackaton` (sin enlace al repo hasta limpiarlo) |
| ETL Pipeline: Dow Jones Sentiment | `https://mangel14.dev/en/projects/etl-parcial` |

## Coordenadas.co y Bikans: cómo vincularlas en LinkedIn

Lo que más visibilidad les da a ellas y a ti no es un enlace en el texto, sino que LinkedIn reconozca la relación:

- **Experiencia → Coordenadas.co:** al escribir la empresa, elígela de la lista desplegable (página `linkedin.com/company/coordenadas-co`), no la escribas a mano. Así aparece su logo, tu cargo enlaza a su página y figuras entre las personas que trabajan allí. Los dos cargos (Development Lead y Full Stack Developer) van bajo esa misma entrada: LinkedIn los agrupa solos cuando la empresa es la misma, así que no crees dos entradas separadas.
- **Sibartech:** si tiene página en LinkedIn, elígela igual; si no, queda como texto. Tipo de empleo: Freelance.
- **Proyecto Bikans (sección Projects):** asócialo a la experiencia de Coordenadas.co y, en la descripción, nombra a Bikans Asesores. Enlace del proyecto: la página del portafolio.
- **Posts:** el Content Engine menciona a la empresa (`@Coordenadas.co`, `@Bikans Asesores`) solo cuando el post dice que el trabajo o el aprendizaje fue allí, y una sola vez. La mención avisa a la página y la enlaza; mencionarla en cada post por cortesía resta, no suma.
- **Sitio web de la empresa:** el portafolio enlaza `https://coordenadas.co/` y `https://bikans.com/` sin `nofollow` (es un enlace editorial, no pagado) y sin `noreferrer`, para que ellas vean en su analítica las visitas que llegan desde tu sitio.

## Top 5 skills (fijadas)

1. Python
2. FastAPI
3. React
4. PostgreSQL
5. Large Language Models (LLM)

Las cinco tienen un proyecto o un trabajo que las respalda en el portafolio. Entre las 50 skills, agrega también Linux, Fedora, systemd, SELinux, firewalld, Bash y Docker: respaldan el titular de Ingeniero de Sistemas.

## Publicaciones

El blog es la fuente; LinkedIn adapta una idea, no copia el artículo. El Content Engine prepara el post y alterna estructuras:

- problema técnico → decisión → evidencia → implicación práctica;
- decisión y alternativa descartada → trade-off con un hecho → pregunta técnica concreta;
- resultado o cifra del material → cómo se llegó → limitación pendiente;
- error que no funcionó → causa y arreglo → qué puede revisar el lector en su sistema.

Reglas: sin "emocionado de compartir", "esto lo cambia todo", listas de "5 claves", hooks engañosos ni emojis decorativos; 0 a 3 hashtags específicos; el enlace al artículo en el primer comentario. El objetivo es la conversación con ingenieros y reclutadores técnicos, no las impresiones.

## Configuración del perfil

- [ ] Perfil en inglés como principal y en español como secundario.
- [ ] Open to Work visible **solo para recruiters**: "Full Stack Engineer", "Systems Engineer", "Backend Engineer", "Software Engineer"; modalidad remota y presencial (Bogotá).
- [ ] Banner 1584×396 con el símbolo del sitio, el titular y la URL (puede partir de `public/brand/symbol-dark.svg`).
- [ ] Foto profesional: rostro visible, fondo neutro, sin selfie.
- [ ] URL personalizada `linkedin.com/in/<nombre>`, sin números aleatorios.
- [ ] Skills: hasta 50, ordenadas por relevancia para el rol objetivo; pedir endorsements para las 5 fijadas.
- [ ] Contacto: portafolio `mangel14.dev`. GitHub solo cuando los repos públicos estén limpios (ver la nota de API Auth Gateway).
- [ ] 2 o 3 recomendaciones de compañeros de Coordenadas o Sibartech.
- [ ] 2 o 3 comentarios técnicos por semana en publicaciones del área.

## Checklist de visibilidad en IA

Adaptado del checklist de ocho puntos de la skill `brianrwagner/ai-marketing-claude-code-skills`. Es para revisar el perfil, no para pegar.

| Punto | Estado | Qué hacer |
|---|---|---|
| 1. Entidad clara: nombre, rol y nicho | Pasa | El titular y la primera línea del About dicen rol y nicho. |
| 2. Especificidad de nicho | Pasa | "LLM integrations & RAG" en el titular; el caso de nómina en la alternativa. |
| 3. Menciones de terceros | Pendiente | Las recomendaciones son hoy la única mención externa. Pedir 2 o 3. |
| 4. Consistencia de vocabulario | Pasa | El titular (Systems Engineer · Full Stack) es el mismo del portafolio y el CV; el cargo actual, Development Lead, va en la experiencia. |
| 5. Respuesta directa | Pasa | La primera línea del About responde qué construye. |
| 6. Señales de actualidad | Depende de actividad | Mantener 2 o 3 comentarios por semana y el calendario de posts. |
| 7. URL personalizada | Verificar | Confirmar en el perfil que la URL es `linkedin.com/in/<nombre>`. |
| 8. Huella en otras plataformas | Pasa parcial | Portafolio, casos y CV enlazados. GitHub pendiente (ver Contacto). |
