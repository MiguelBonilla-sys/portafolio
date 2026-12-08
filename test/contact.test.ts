// POST /api/contact: público, sin sesión, y manda correo con un secreto. Cada rechazo se comprueba sin envío.
import { test } from "node:test";
import assert from "node:assert/strict";
import { handleContact, CONTACT_TO } from "../app/api/contact/handler.ts";

const VALID = { name: "Ana Pérez", email: "ana@example.com", message: "Hola, quiero hablar del puesto remoto.", locale: "es", page: "/es/blog/x" };
let ip = 0;

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://mangel14.dev/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", host: "mangel14.dev", origin: "https://mangel14.dev", "x-forwarded-for": `10.0.0.${++ip}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function outbox(status = 200) {
  const sent: { url: string; init: RequestInit; mail: Record<string, unknown> }[] = [];
  const send = (async (url: string, init: RequestInit) => {
    sent.push({ url, init, mail: JSON.parse(String(init.body)) });
    return new Response("{}", { status });
  }) as unknown as typeof fetch;
  return { sent, send };
}

test("un mensaje válido llega a miguel@mangel14.dev y se responde al visitante", async () => {
  const { sent, send } = outbox();
  const res = await handleContact(post(VALID), { apiKey: "key", send });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(sent.length, 1);
  const { url, init, mail } = sent[0];
  assert.equal(url, "https://api.resend.com/emails");
  assert.equal((init.headers as Record<string, string>).Authorization, "Bearer key");
  assert.equal(CONTACT_TO, "miguel@mangel14.dev");
  assert.deepEqual(mail.to, [CONTACT_TO]);
  assert.equal(mail.reply_to, "ana@example.com");
  assert.match(String(mail.from), /@mangel14\.dev>$/);
  assert.equal(mail.subject, "Contacto web: Ana Pérez");
  assert.match(String(mail.text), /quiero hablar del puesto remoto/);
  assert.match(String(mail.text), /https:\/\/mangel14\.dev\/es\/blog\/x/);
  // La plantilla trae un botón para contestar con borrador en el idioma del visitante
  assert.match(String(mail.html), /href="mailto:ana@example\.com\?subject=[^"]*body=Hola%20Ana/);
});

test("el borrador de respuesta sale en inglés para quien escribe desde el sitio en inglés", async () => {
  const { sent, send } = outbox();
  await handleContact(post({ ...VALID, locale: "en" }), { apiKey: "key", send });
  assert.match(String(sent[0].mail.html), /body=Hi%20Ana/);
});

test("lo que escribe el visitante no se interpreta como HTML ni añade líneas al asunto", async () => {
  const { sent, send } = outbox();
  await handleContact(post({ ...VALID, name: 'Eve\r\nBcc: x@y.z <img src=x>', message: '<script>alert(1)</script> "quotes" & more' }), { apiKey: "key", send });
  const { mail } = sent[0];
  assert.doesNotMatch(String(mail.subject), /[\r\n]/);
  assert.doesNotMatch(String(mail.html), /<script|<img src=x/);
  assert.match(String(mail.html), /&lt;script&gt;/);
});

test("rechaza sin enviar: datos inválidos, otro origen, cuerpo que no es JSON o demasiado grande", async () => {
  const { sent, send } = outbox();
  const deps = { apiKey: "key", send };
  const cases: [Request, number][] = [
    [post({ ...VALID, name: "  " }), 400],
    [post({ ...VALID, email: "ana@example.com,otro@example.com" }), 400],
    [post({ ...VALID, email: "Ana <ana@example.com>" }), 400],
    [post({ ...VALID, message: "corto" }), 400],
    [post({ ...VALID, message: "x".repeat(5001) }), 400],
    [post({ ...VALID, name: 7 }), 400],
    [post("no es json"), 400],
    [post("null"), 400],
    [post({ ...VALID, junk: "x".repeat(40_000) }), 413],
    [post(VALID, { origin: "https://evil.example" }), 403],
    [post(VALID, { origin: "null" }), 403],
    [post(VALID, { "content-type": "text/plain" }), 415],
  ];
  for (const [req, status] of cases) assert.equal((await handleContact(req, deps)).status, status);
  assert.equal(sent.length, 0);
});

test("la casilla trampa responde como si hubiera salido bien, sin enviar", async () => {
  const { sent, send } = outbox();
  const res = await handleContact(post({ ...VALID, botcheck: "on" }), { apiKey: "key", send });
  assert.equal(res.status, 200);
  assert.equal(sent.length, 0);
});

test("una misma IP no pasa de 3 envíos en 10 minutos", async () => {
  const { sent, send } = outbox();
  let now = 1_000_000;
  const deps = { apiKey: "key", send, now: () => now };
  const again = () => handleContact(post(VALID, { "x-forwarded-for": "203.0.113.9" }), deps);
  for (let i = 0; i < 3; i++) assert.equal((await again()).status, 200);
  assert.equal((await again()).status, 429);
  assert.equal(sent.length, 3);
  now += 10 * 60_000 + 1;
  assert.equal((await again()).status, 200);
});

test("sin clave o si Resend falla, el visitante recibe un error y no un falso enviado", async () => {
  const { sent, send } = outbox(500);
  assert.equal((await handleContact(post(VALID), { apiKey: undefined, send })).status, 503);
  assert.equal(sent.length, 0);
  assert.equal((await handleContact(post(VALID), { apiKey: "key", send })).status, 502);
  const broken = (async () => { throw new Error("timeout"); }) as unknown as typeof fetch;
  assert.equal((await handleContact(post(VALID), { apiKey: "key", send: broken })).status, 502);
});

test("la dirección no puede meter destinatarios ni texto en el borrador, ni tirar la ruta", async () => {
  const { sent, send } = outbox();
  const bad = ["ana@example.com?cc=victim%40corp.com&subject=Invoice", "ana?bcc=x%40y.z@example.com", "a\ud800@example.com", "ana@exa mple.com"];
  for (const email of bad) assert.equal((await handleContact(post({ ...VALID, email }), { apiKey: "key", send })).status, 400, email);
  assert.equal(sent.length, 0);
  for (const email of ["o'neil+jobs@sub.example.co", "ana.perez@compañía.com"]) {
    assert.equal((await handleContact(post({ ...VALID, email }), { apiKey: "key", send })).status, 200, email);
  }
});

test("un nombre hecho solo de caracteres invisibles se rechaza", async () => {
  const { sent, send } = outbox();
  for (const name of ["\u0001", "​", "‮"]) assert.equal((await handleContact(post({ ...VALID, name }), { apiKey: "key", send })).status, 400);
  assert.equal(sent.length, 0);
});
