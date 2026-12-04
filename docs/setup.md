# Puesta en marcha

Todo el código está listo. Solo hay que crear las cuentas, poner las variables de entorno en Vercel y abrir una URL de configuración. Tiempo estimado: 45 minutos.

Plantilla de variables: [`.env.example`](../.env.example).

## 1. El sitio (10 min)

**Dominio.** En Vercel → proyecto `portafolio` → Settings → Domains:
- `mangel14.dev` es el dominio de producción.
- `www.mangel14.dev` y `portafolio.mangel14.dev` pueden quedar asignados al proyecto o redirigir a `mangel14.dev`: si llegan al sitio, `next.config.ts` los redirige con 301. Lo mismo pasa con `portafolio-inky-rho.vercel.app`.

**Variables** en Settings → Environment Variables (Production y Preview):

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://mangel14.dev` (es el valor por defecto; ponla igual para dejarlo explícito) |
| `NEXT_PUBLIC_WEB3FORMS_KEY` | La clave de web3forms.com (formulario de contacto) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Opcional, Google Analytics 4 |

Despliega (merge a `main`). Con eso el portafolio, el blog, el CV y el SEO quedan funcionando aunque el agente no esté configurado.

Después del primer deploy:

1. `pnpm indexnow` avisa a Bing y a Yandex de todas las URLs del sitemap.
2. [Google Search Console](https://search.google.com/search-console) → Agregar propiedad → **Dominio** → `mangel14.dev`. Te da un registro TXT: agrégalo en Vercel → Domains → `mangel14.dev` → DNS Records (tipo TXT, nombre `@`). La propiedad de dominio cubre también los subdominios. Luego Sitemaps → `https://mangel14.dev/sitemap.xml`.
3. [Bing Webmaster Tools](https://www.bing.com/webmasters) → "Import from Google Search Console". Bing es el índice que usan ChatGPT Search y Copilot.
4. Revisa en [Rich Results Test](https://search.google.com/test/rich-results) `https://mangel14.dev/es` y un artículo del blog.

## 2. Secretos propios (2 min)

Genera tres valores y guárdalos en Vercel:

```bash
openssl rand -hex 24   # TELEGRAM_WEBHOOK_SECRET
openssl rand -hex 24   # CRON_SECRET
openssl rand -hex 24   # ADMIN_SECRET
openssl rand -hex 32   # TOKEN_ENCRYPTION_KEY (exactamente 64 caracteres)
```

## 3. Modelo de lenguaje: OpenCode Go (5 min)

1. Entra a la consola de OpenCode, activa Go y crea una API key.
2. Revisa en sus términos que se permite usar la key fuera de OpenCode y los límites del plan.
3. Variables: `LLM_BASE_URL=https://opencode.ai/zen/go/v1`, `LLM_API_KEY`, `LLM_MODEL` (un modelo de la lista de tu plan).
4. Recomendado: un proveedor de respaldo compatible con OpenAI en `LLM_FALLBACK_*`. Si el principal falla, el agente usa el respaldo solo.

## 4. Base de datos: Supabase o Neon (5 min)

1. Crea un proyecto gratuito.
2. Copia la cadena de conexión con pooling (en Supabase: "Transaction pooler", puerto 6543) y agrega `?sslmode=require` si no lo trae.
3. Variable: `DATABASE_URL`.

Las tablas (`content_log`, `agent_kv`, `telegram_updates`, `agent_ideas` y las del checkpointer de LangGraph) se crean solas en el paso 8.

## 5. Bot de Telegram (5 min)

1. Habla con [@BotFather](https://t.me/BotFather) → `/newbot` → copia el token → `TELEGRAM_BOT_TOKEN`.
2. Habla con [@userinfobot](https://t.me/userinfobot) → copia tu id → `TELEGRAM_CHAT_ID`.
3. Escríbele cualquier cosa a tu bot nuevo (Telegram no deja que un bot te escriba primero).

El bot solo responde a ese chat id: los mensajes de cualquier otra persona se ignoran.

## 6. GitHub (3 min)

1. GitHub → Settings → Developer settings → Fine-grained tokens → Generate.
2. Repository access: solo `MiguelBonilla-sys/portafolio`. Permissions: **Contents: Read and write**.
3. Variable: `GITHUB_TOKEN`. (`GITHUB_REPO` y `GITHUB_BRANCH` ya tienen valores por defecto.)

El agente publica cada artículo con un commit a `main`, y Vercel redespliega solo.

## 7. LinkedIn (10 min)

1. En [developer.linkedin.com](https://developer.linkedin.com/) crea una app (te pide asociarla a una página de empresa: puedes crear una página mínima con tu nombre).
2. En **Products** agrega **Share on LinkedIn** y **Sign In with LinkedIn using OpenID Connect**. Ambos se aprueban al instante.
3. En **Auth** → Authorized redirect URLs agrega: `https://mangel14.dev/api/linkedin/callback`.
4. Variables: `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`. `LINKEDIN_API_VERSION` trae `202608`; si LinkedIn lo rechaza por antiguo, súbelo a un mes de los últimos 12.

## 8. Activar (2 min)

Despliega con todas las variables y corre:

```
curl -H "Authorization: Bearer TU_ADMIN_SECRET" https://mangel14.dev/api/agent/setup
```

El secreto va en el header y no en la URL, para que no quede en los logs de Vercel ni en el historial. Ese endpoint crea las tablas, registra el webhook de Telegram, te manda un mensaje de prueba y te dice qué falta. Si alguna variable falta o es inválida, la respuesta lo indica por nombre.

Luego conecta LinkedIn con el enlace que devuelve ese mismo comando en el campo `linkedin`. Es un enlace firmado que vence en 24 horas y no contiene `ADMIN_SECRET`; si vence, vuelve a correr el comando.

El token de LinkedIn dura 60 días. El cron diario te avisa por Telegram 10 días antes con un enlace nuevo.

## 8.1 Puente de ideas (opcional)

`POST /api/agent/inbox` deja que un sistema externo te proponga ideas. Solo las pone en cola: no llama al modelo, no abre ningún borrador y no puede publicar. Cada idea te llega por Telegram con dos botones:

- **Desarrollar** abre el borrador con ese texto marcado como material externo (sus cifras no cuentan como tuyas). Si ya tienes un borrador activo o estás juntando material, no lo toca: la idea sigue pendiente y te avisa. La publicación pide la misma confirmación de siempre.
- **Descartar** la marca como descartada.

Con `AGENT_CHAT_OWNER=hermes` (§11) el aviso se sigue enviando, pero sus botones no responden y la idea queda pendiente.

Para activarlo, genera un token y guárdalo en Vercel como `AGENT_INBOX_TOKEN`. Ese mismo token abre `PUT /api/agent/drafts/{id}` (§11.2): con él se ponen ideas en cola y se crean o reescriben los borradores del propio agente, nunca se aprueba ni se publica.

```bash
openssl rand -hex 24   # AGENT_INBOX_TOKEN
```

La variable es opcional. Sin ella, los dos endpoints responden 404 y el resto del agente funciona igual. También responden 404, y dejan el error en el log, si el token tiene menos de 16 caracteres o es igual a `ADMIN_SECRET`: nunca reutilices ese secreto.

Para rotarlo, genera uno nuevo, cámbialo en Vercel y en cada sistema que llama, y redespliega. El anterior deja de valer con el deploy.

> **Rota el token antes de desplegar el endpoint de borradores.** Si la variable ya está en Vercel, el despliegue lo abre de inmediato con el valor actual, y ese valor pasa a permitir más de lo que permitía. Rótalo también siempre que haya salido de Vercel y del sistema que llama (por ejemplo, pegado en un chat).

```
curl -X POST https://mangel14.dev/api/agent/inbox \
  -H "Authorization: Bearer $AGENT_INBOX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Colas con Postgres","summary":"Por qué cambiar el broker.","source_url":"https://example.com/colas","topic":"backend"}'
```

| Respuesta | Significado |
| --- | --- |
| 202 `{"id":"…"}` | Idea en cola. Si la misma `source_url` ya estaba, devuelve ese id y no te avisa otra vez. |
| 400 | JSON o esquema inválido. `fields` lista los campos con problemas. |
| 401 | Falta el token o es incorrecto. |
| 404 | `AGENT_INBOX_TOKEN` sin configurar o mal configurado. |
| 413 | El cuerpo pasa de 16 KB. |
| 429 | Más de 20 ideas en la última hora. Este límite no descuenta de tus borradores. |

Límites: `title` 200 caracteres, `summary` 2000, `topic` 80 y `source_url` 2000, solo `https` y sin credenciales.

## 9. Usarlo

Escríbele al bot lo que construiste, con cifras y decisiones. Por ejemplo:

> En Bikans el segundo factor es obligatorio, pero una cuenta nueva todavía no tiene TOTP configurado. La contraseña no devuelve una sesión: devuelve un token de reto firmado que vence en 5 minutos, y con él la persona configura el TOTP antes de entrar. El reto no guarda estado en el servidor.

El bot te devuelve:
- el artículo en español e inglés (archivo adjunto)
- el post de LinkedIn
- la evaluación (especificidad, hechos, marcas de IA, pilar)
- los datos que faltan y lo que encontró el linter
- botones: ✅ Aprobar · ✏️ Editar · 🗓 Reprogramar · ❌ Rechazar

Al aprobar: commit del artículo → espera el deploy → post en LinkedIn → comentario con el enlace al blog → IndexNow → confirmación con las URLs.

Opciones al inicio del mensaje: `/es` (post en español) y `/carrusel` (además, un carrusel PDF). Comandos: `/estado`, `/cancelar`, `/ayuda`.

### Varios archivos para un solo artículo

Telegram manda cada archivo como un mensaje aparte. Para que imágenes, Markdown, PDF, notas y enlaces terminen en **un** borrador:

1. `/nuevo` (sin texto): el bot empieza a juntar.
2. Manda lo que quieras, en uno o varios mensajes. Cada uno se confirma («Llevo 3 archivos (1 imagen, 1 PDF, 1 documento) y 1 nota»). `/es` y `/carrusel` valen en cualquier momento.
3. `listo` (o `/listo`): arranca la investigación con todo junto.

- Un **álbum** cuenta como un solo borrador aunque no uses `/nuevo`; igual hay que escribir `listo` cuando terminen de llegar los archivos (Telegram no avisa cuándo termina un álbum).
- **Sumar material a una propuesta**: respóndele al mensaje de la propuesta con el archivo (o con un álbum y luego `listo`). El bot vuelve a revisar las fuentes y te manda una propuesta nueva. Después de redactado, el material nuevo ya no se suma.
- Límites por borrador: 10 archivos, 10 MB por archivo, 90.000 caracteres de texto en total. `/estado` muestra lo que llevas; `/cancelar` lo descarta; si pasan 6 horas sin `listo`, se descarta con aviso.
- Si algo del material es un mensaje reenviado, todo el texto del borrador se trata como externo (menos confianza en sus afirmaciones).

## 10. Tarjeta de contacto y Wallet (opcional)

La tarjeta ya funciona sin configurar nada:
- `https://mangel14.dev/es/tarjeta` (o `/en/card`): tu tarjeta con QR, para mostrarla o compartir el enlace.
- `https://mangel14.dev/contact.vcf`: el contacto con foto. El QR apunta aquí: quien lo escanee con la cámara lo guarda en un toque, en iPhone o Android.

El botón "Agregar a Google Wallet" aparece solo cuando sus variables están en Vercel y vuelves a desplegar. Apple Wallet no está soportado: firmar pases exige el Apple Developer Program (99 USD/año). En iPhone, el QR de la vCard cumple la misma función. El pase lleva el mismo QR, así que lo muestras desde el Wallet del celular sin abrir el navegador.

### Google Wallet (gratis)

1. [Google Pay & Wallet Console](https://pay.google.com/business/console) → Google Wallet API → crea la cuenta de emisor y copia el **Issuer ID**.
2. [Google Cloud Console](https://console.cloud.google.com): crea un proyecto, habilita **Google Wallet API**, crea una **cuenta de servicio** y descarga su llave JSON.
3. En Pay & Wallet Console → **Users**, invita el correo de la cuenta de servicio con rol Developer.
4. Variables:

   | Variable | Valor |
   |---|---|
   | `GOOGLE_WALLET_ISSUER_ID` | el Issuer ID |
   | `GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL` | `client_email` del JSON |
   | `GOOGLE_WALLET_PRIVATE_KEY` | `private_key` del JSON, tal cual (con los `\n`) |

5. Redespliega y abre `https://mangel14.dev/api/wallet/google` en Android.

Mientras la cuenta de emisor está en modo demo, solo pueden guardar el pase los correos que agregues como usuarios de prueba en la consola (el tuyo incluido). Para que cualquiera pueda guardarlo: Google Wallet API → **Request publishing access** (Google lo revisa en unos días).

Si cambias la foto o el símbolo: `pnpm wallet-assets` regenera las imágenes de `wallet/` y `public/wallet/`.

## Qué hace el cron diario (entre las 8:00 y las 9:00 a. m., hora de Bogotá)

- Publica lo programado cuya hora ya pasó. Como corre una vez al día (plan Hobby de Vercel), algo programado para las 6:30 p. m. sale a la mañana siguiente; al programar, el bot te dice el día exacto. Las horas se escriben en formato de 12 horas: `2026-11-03 6:30 pm` o `2026-11-03 8 am` (sin «am» o «pm», el bot pregunta).
- Reintenta los artículos cuyo deploy no respondió.
- Marca como expirado lo que lleva más de 48 h sin respuesta.
- Avisa si el token de LinkedIn vence en 10 días o menos.
- Los lunes te pide material; los domingos te manda el resumen semanal.

Con `AGENT_CHAT_OWNER=hermes` (§11) el cron sigue publicando lo programado, reintentando deploys, avisando del token de LinkedIn y mandando el resumen del domingo. Deja de marcar borradores como expirados y de pedir material los lunes.

## 11. Perfil Hermes `lux` (migración)

Opcional. Un perfil Hermes llamado `lux`, que corre en su propio host, redacta artículos y posts y los deja como borradores aquí. El repo conserva la publicación determinista y los endpoints para ese agente. El perfil, su chat y sus routines se configuran fuera de este repo.

> **Estado.** El endpoint de borradores usa `AGENT_INBOX_TOKEN` (§8.1). Antes de desplegarlo, rota ese token. Después falta darle a `lux` un chat propio en el host.

### 11.1 Cómo se conectan

```
Chat propio de lux (bot del fleet) ──► lux redacta ──► PUT /api/agent/drafts/{id}
                                                          │ comprobaciones deterministas
Bot del Content Engine ◄── /preview id ── borrador en revisión humana (Postgres)
        └── aprobar ──► GitHub / LinkedIn / IndexNow
```

- `lux` usa el bot de su fleet, no el del Content Engine. No se toca el webhook y `AGENT_CHAT_OWNER` queda sin definir.
- Revisas y publicas donde siempre: escribe `/preview` y los primeros 8 caracteres del `id` en el bot del Content Engine. Ese bot no avisa cuando llega un borrador; `/drafts` los lista.
- Los borradores del agente no expiran.
- Cada vez que el agente crea o reescribe un borrador, «publica» y `/publish` piden revisar primero la versión actual con `/preview`. La confirmación sale solo para la versión exacta que te mostró la última vista previa, también si un envío del agente falló a medias o sigue en curso.
- El cron de Vercel sigue igual, incluida la petición de material del lunes.

### 11.2 Borradores desde `lux`

`PUT /api/agent/drafts/{id}` crea el borrador `{id}` (un UUID que elige el agente) o lo reescribe. Usa el mismo hilo del grafo y la misma fila de `content_log` que un borrador hecho en Vercel, y lo deja en pausa en la revisión humana. No llama al modelo, no envía mensajes y no puede aprobar ni publicar. Se autentica con `Authorization: Bearer $AGENT_INBOX_TOKEN` (§8.1).

```json
{
  "category": "backend",
  "article_type": "case-study",
  "blog_es": { "title": "…", "description": "…", "summary": "…", "tags": ["FastAPI"], "faq": [], "body": "## …" },
  "blog_en": { "title": "…", "description": "…", "summary": "…", "tags": ["FastAPI"], "faq": [], "body": "## …" },
  "linkedin": "…",
  "linkedin_lang": "en",
  "linkedin_media": "none",
  "sources": [{ "id": "S1", "title": "README", "url": "https://example.com/repo", "text": "El token dura 30 minutos." }],
  "claims": [{ "text": "El token dura 30 minutos", "sources": ["S1"], "support": "doc" }]
}
```

- `category` y `article_type` usan los valores de `lib/taxonomy.ts`. `linkedin_lang` (`en` por defecto), `linkedin_media` (`none` por defecto o `card`), `url` y `slides` (3 a 10, activa el carrusel) son opcionales.
- `support` es `code`, `test`, `doc`, `citation` o `none`.
- Cada cifra del texto (salvo las de un solo dígito y las que van dentro de código) necesita una afirmación con `support` distinto de `none`, y todas las fuentes que cite deben contenerla en su `text`. Las demás salen como `[DATO?: n]` y bloquean el borrador.
- Las fuentes del agente son siempre externas. Su `url` debe ser `https` y sin credenciales. La comprobación es contra el `text` enviado, no contra la `url`: revisa las fuentes antes de publicar. En estos borradores, `/sources id` muestra la dirección completa de cada fuente con `url` (en varios mensajes si no cabe en uno). Solo las fuentes con `url` aparecen en el artículo.
- Se rechazan con 400, sin guardar nada: un campo que no está en el esquema (también dentro de `blog_es`, `blog_en`, `faq` o `slides`; el tipo de artículo va solo en `article_type`) y una afirmación que cite un `id` de fuente que no enviaste. Al publicar siguen valiendo los límites del artículo: se conservan como máximo 5 etiquetas y 70 caracteres de título, y una descripción de más de 170 caracteres se recorta.
- Solo se reescriben borradores creados por este endpoint que estén `awaiting_review` o `blocked`. Cada reescritura sube la versión y anula los botones de aprobación anteriores. Reemplaza también los cambios de texto que hayas pedido en el chat.

| Respuesta | Significado |
|---|---|
| 201 / 200 | Creado o reescrito: `id`, `status`, `version`, `content_hash`, `blockers`, `missing_facts` |
| 400 | `id`, JSON o esquema inválido. `fields` lista los campos; un campo desconocido se indica con el objeto que lo contiene (`blog_es`, `slides.2`) y uno en la raíz del cuerpo no aporta ninguna ruta a `fields`; una cita a una fuente no enviada se indica como `claims.0.sources` |
| 401 | Falta el token o es incorrecto |
| 404 | `AGENT_INBOX_TOKEN` sin configurar o mal configurado |
| 409 | `busy` (se está procesando) o `not_editable` (con su `status`) |
| 413 | Más de 512 KB |
| 429 | Más de 30 envíos en una hora |
| 500 | Error interno. El borrador puede haber quedado a medias: vuelve a enviarlo. Lo que se publique tiene que haber salido antes en una vista previa |

No hay un endpoint para consultar el estado: el `status` se conoce en la respuesta de cada envío.

**Routine semanal (en el host).** Que `lux` pregunte los lunes a las 8:00 a. m. de Bogotá (`0 13 * * 1` en UTC) qué construiste, arreglaste o aprendiste, redacte el artículo y el post con tus respuestas y envíe el borrador con la fuente de cada cifra. Vercel pide material ese mismo día: sin el relevo completo tendrás las dos preguntas.

### 11.3 Relevo completo del bot (alternativa)

Hace que el gateway de Hermes tome el bot del Content Engine y que Vercel deje de conversar. Úsalo solo si tu fleet permite compartir ese bot: si su regla es tener un bot propio, quédate con 11.1. Está apagado por defecto.

#### La frontera

| Conversacional (se apaga con la variable) | Se queda en Vercel |
|---|---|
| `POST /api/telegram`: mensajes, comandos y botones | `GET /api/cron/daily`: programados, reintentos de deploy, aviso del token, resumen semanal |
| Registro del webhook y mensaje de prueba en `/api/agent/setup` | Resto de `/api/agent/setup`: tablas, diagnóstico, enlace de LinkedIn |
| Petición de material del lunes y vencimiento a las 48 h | OAuth de LinkedIn, GitHub, IndexNow |

El grafo de LangGraph y `PostgresSaver` **no** se apagan: los pasos de publicación (`publishBlog`, `waitDeploy`, `publishLinkedIn`, `indexNow`) son nodos del mismo grafo. La variable apaga la entrada conversacional, así que en ese modo Vercel no llama al modelo. Las variables `LLM_*` siguen siendo obligatorias.

#### Variable

| Variable | Valor | Efecto |
|---|---|---|
| `AGENT_CHAT_OWNER` | sin definir o `vercel` | Comportamiento actual |
| `AGENT_CHAT_OWNER` | `hermes` | Vercel responde 200 al webhook sin procesarlo y no registra el webhook |

Cualquier otro valor se comporta como `vercel`, y `/api/agent/setup` responde 503 para no quitarle el chat a Hermes por un error de escritura.

El gateway de `lux` necesita el token del bot (`TELEGRAM_BOT_TOKEN`) y debe responder solo a tu chat id. Deja las variables de Telegram en Vercel: se usan para los avisos de publicación y para el rollback.

#### Cambiar el canal

1. Deja listo el perfil `lux` en el host.
2. Mueve el webhook. Si el gateway usa long polling, borra el webhook (Telegram no entrega `getUpdates` mientras exista uno). Si usa webhook propio, regístralo con `setWebhook` hacia su URL.

   ```bash
   curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/deleteWebhook"
   curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/getWebhookInfo"   # comprueba a dónde quedó
   ```

3. En Vercel agrega `AGENT_CHAT_OWNER=hermes` y redespliega.
4. Corre `/api/agent/setup` (§8): `telegramWebhook` debe decir `sin cambios`.

Lo que no funciona mientras Hermes atiende el chat:
- Los botones de los mensajes que envía Vercel (Reintentar, vista previa, Desarrollar y Descartar) no responden.
- Un post de LinkedIn que falle queda en pausa hasta volver a Vercel. Los deploys pendientes sí se reintentan con el cron.
- No se puede aprobar ni programar un borrador. Lo programado antes del cambio sí se publica.

#### Rollback

Sirve para deshacer el relevo y, mientras dure, es la única forma de publicar un borrador.

1. Detén el gateway de `lux` o quítale el canal de Telegram. Si sigue activo, puede volver a quitar el webhook.
2. En Vercel borra `AGENT_CHAT_OWNER` (o pon `vercel`) y redespliega.
3. Corre `/api/agent/setup` (§8): vuelve a registrar el webhook y descarta los mensajes pendientes.
4. El mismo día, antes del cron de las 8:00 a. m., escribe `/drafts` y `/preview id` en cada borrador que quieras conservar. Un borrador hecho en el chat de Vercel y sin actividad en 48 h expira en el siguiente cron; `/preview` reinicia el plazo. Los borradores del agente no expiran.
5. Aprueba desde la vista previa como siempre.

## Si algo falla

| Síntoma | Qué revisar |
|---|---|
| El bot no responde | Corre el `curl` a `/api/agent/setup` del paso 8: muestra variables faltantes y el estado del webhook |
| "LinkedIn necesita reconectarse" | Abre el enlace del mensaje y luego toca 🔁 Reintentar |
| "El deploy aún no responde" | Revisa el build en Vercel; el cron reintenta cada mañana |
| El carrusel no se publica | LinkedIn puede rechazar documentos en perfiles personales: el agente publica el post como texto y te avisa |
| Error del modelo | Revisa los límites de OpenCode Go o configura `LLM_FALLBACK_*` |

## Desarrollo local

```bash
cp .env.example .env.local   # completa lo que necesites
pnpm dev                  # muestra también los borradores del blog
pnpm test                     # linter anti-slop y grafo completo con un LLM simulado
pnpm cv                   # regenera public/cv/*.pdf (con el sitio corriendo; ver scripts/build-cv.mjs)
```

## Opcional: imágenes en Telegram

`LLM_VISION_MODEL` (mismo proveedor y llave que `LLM_*`) permite describir imágenes que envíes al bot. Sin esa variable, el bot recibe la imagen, avisa que no puede leerla y te pide describirla: nunca inventa su contenido.
