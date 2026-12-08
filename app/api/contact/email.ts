// The message as the owner reads it in the inbox, with a button that opens a reply draft in the visitor's language.
export interface ContactMail {
  name: string;
  email: string;
  message: string;
  page: string;
  locale: "es" | "en";
}

const DRAFT = {
  es: { subject: "Re: tu mensaje en mangel14.dev", hi: "Hola", thanks: "Gracias por escribirme.", bye: "Saludos,\nMiguel", yours: "Tu mensaje:" },
  en: { subject: "Re: your message on mangel14.dev", hi: "Hi", thanks: "Thanks for reaching out.", bye: "Best,\nMiguel", yours: "Your message:" },
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function contactEmail({ name, email, message, page, locale }: ContactMail) {
  const d = DRAFT[locale];
  const url = `https://mangel14.dev${page}`;
  // Mail apps cut very long mailto links, so the quote is short
  const quote = message.length > 500 ? `${message.slice(0, 500)}…` : message;
  const body = `${d.hi} ${name.split(" ")[0]},\n\n${d.thanks}\n\n\n\n${d.bye}\n\n---\n${d.yours}\n${quote}`;
  const address = `mailto:${encodeURIComponent(email).replace("%40", "@")}`;
  const mailto = `${address}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(body.toWellFormed())}`;
  const row = (label: string, value: string) =>
    `<p style="margin:0 0 4px;font:700 12px monospace;color:#5b6475;text-transform:uppercase">${label}</p><p style="margin:0 0 16px;font-size:16px">${value}</p>`;

  return {
    subject: `Contacto web: ${name}`,
    text: `Nombre: ${name}\nCorreo: ${email}\nPágina: ${url}\nIdioma: ${locale}\n\n${message}`,
    html: `<div style="max-width:600px;border:2px solid #0A0B10;font-family:system-ui,sans-serif;color:#0A0B10;background:#ffffff">
<div style="background:#0A0B10;color:#EDEFF5;padding:16px 20px;border-bottom:6px solid #2EE6FF;font-size:20px;font-weight:800">Nuevo mensaje desde mangel14.dev</div>
<div style="padding:20px">
${row("Nombre", esc(name))}
${row("Correo", `<a href="${address}">${esc(email)}</a>`)}
${row("Desde la página", `<a href="${url}">${url}</a>`)}
${row("Mensaje", `<span style="white-space:pre-wrap">${esc(message)}</span>`)}
<a href="${esc(mailto)}" style="display:inline-block;background:#3D7BFF;color:#ffffff;padding:12px 20px;font-weight:800;text-decoration:none">Responder</a>
</div></div>`,
  };
}
