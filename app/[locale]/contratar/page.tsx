import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import Prose from "@/components/blog/Prose";
import JsonLd from "@/components/seo/JsonLd";
import type { Locale } from "@/i18n/routing";
import { EMAIL } from "@/lib/content";
import { breadcrumbSchema, faqSchema } from "@/lib/jsonld";
import { absoluteUrl, alternatesFor, socialFor } from "@/lib/site";
import styles from "../privacidad/privacy.module.css";

// Answers what a recruiter (or an assistant searching for one) asks first. Every fact here is also on the CV:
// change them together.
type Text = { title: string; metaTitle: string; description: string; crumb: string; body: string; faq: { q: string; a: string }[] };

const TEXT: Record<Locale, Text> = {
  es: {
    title: "Contratar a un Ingeniero de Sistemas full stack en Bogotá",
    metaTitle: "Contratar desarrollador full stack, Bogotá",
    description: "Ingeniero de Sistemas full stack en Bogotá, más de 2 años con Python, Django, FastAPI y React. Disponible para empleo remoto o presencial.",
    crumb: "Contratar",
    body: `
Soy Miguel Ángel Bonilla Torres, Ingeniero de Sistemas y desarrollador full stack con más de 2 años de experiencia profesional, en Bogotá, Colombia (UTC−5). Busco empleo remoto o presencial como Full Stack Engineer, y también tomo proyectos de automatización e integración con IA.

## En resumen

- **Profesión:** Ingeniero de Sistemas, Universidad de San Buenaventura (Bogotá).
- **Experiencia:** Development Lead en Coordenadas.co, donde entré como Full Stack Developer en septiembre de 2025. Antes, Junior Backend Engineer freelance para Sibartech Technology SAS (febrero de 2024 a agosto de 2025).
- **Ubicación:** Bogotá, Colombia, UTC−5.
- **Modalidad:** remoto o presencial, con viajes a sedes de clientes. Autorizado para trabajar en Colombia, sin patrocinio de visa.
- **Stack:** Python (Django, FastAPI), React y Next.js, PostgreSQL, Docker, Linux (Fedora), integraciones con LLM y RAG, n8n.
- **Idiomas:** español nativo, inglés A2.

## Qué hago para un equipo

- APIs y backends en Python con Django o FastAPI sobre PostgreSQL.
- Interfaces en React y Next.js.
- Integraciones con LLM y RAG, y automatizaciones con n8n.
- Despliegue y operación en servidores Linux con Docker y Traefik.

## Trabajo que lo respalda

- [Bikans](/es/proyectos/bikans): SaaS de nómina y retención en la fuente en producción, con 2FA TOTP y 105 pruebas en el backend.
- [Detector de phishing por homógrafos IDN](/es/proyectos/idn-phishing-detector): coautor de la API de una tesis, con 92,6 % de cobertura de pruebas.
- [Hoja de vida completa](/es/cv) y [descarga en PDF](/cv/miguel-bonilla-cv-es.pdf).
`,
    faq: [
      { q: "¿Qué tipo de trabajo buscas?", a: "Empleo remoto o presencial como Full Stack Engineer, con foco en backend en Python, React e integraciones con IA. También tomo proyectos de automatización." },
      { q: "¿Cuántos años de experiencia tienes?", a: "Más de 2 años de experiencia profesional: desde febrero de 2024 como backend freelance y desde septiembre de 2025 en Coordenadas.co, hoy como Development Lead." },
      { q: "¿Dónde estás y en qué horario trabajas?", a: "En Bogotá, Colombia, en UTC−5. Trabajo de forma remota con clientes de Colombia y EE. UU. y puedo viajar a sus sedes." },
      { q: "¿Con qué tecnologías trabajas?", a: "Python con Django y FastAPI, React y Next.js, PostgreSQL, Docker y Linux (Fedora), además de integraciones con LLM, RAG y n8n." },
      { q: "¿Cómo te contacto?", a: `Por el formulario de contacto del portafolio o por correo a ${EMAIL}.` },
    ],
  },
  en: {
    title: "Hire a full stack Systems Engineer in Bogotá",
    metaTitle: "Hire a full stack developer in Bogotá",
    description: "Full stack Systems Engineer in Bogotá with 2+ years in Python, Django, FastAPI and React. Available for remote or on-site roles in Colombia.",
    crumb: "Hire",
    body: `
I'm Miguel Ángel Bonilla Torres, a Systems Engineer and full stack developer with 2+ years of professional experience, based in Bogotá, Colombia (UTC−5). I'm looking for remote or on-site work as a Full Stack Engineer, and I also take automation and AI integration projects.

## At a glance

- **Profession:** Systems Engineer, Universidad de San Buenaventura (Bogotá).
- **Experience:** Development Lead at Coordenadas.co, where I joined as a Full Stack Developer in September 2025. Before that, freelance Junior Backend Engineer for Sibartech Technology SAS (February 2024 to August 2025).
- **Location:** Bogotá, Colombia, UTC−5.
- **Work mode:** remote or on-site, with travel to client sites. Authorized to work in Colombia, no visa sponsorship.
- **Stack:** Python (Django, FastAPI), React and Next.js, PostgreSQL, Docker, Linux (Fedora), LLM and RAG integrations, n8n.
- **Languages:** Spanish (native), English (A2).

## What I do for a team

- Python APIs and backends with Django or FastAPI on PostgreSQL.
- Interfaces in React and Next.js.
- LLM and RAG integrations, and n8n automations.
- Deployment and operations on Linux servers with Docker and Traefik.

## Work that backs it up

- [Bikans](/en/projects/bikans): payroll and tax withholding SaaS in production, with TOTP 2FA and 105 backend tests.
- [IDN homograph phishing detector](/en/projects/idn-phishing-detector): co-author of a thesis API with 92.6% test coverage.
- [Full resume](/en/cv) and [PDF download](/cv/miguel-bonilla-cv-en.pdf).
`,
    faq: [
      { q: "What kind of work are you looking for?", a: "Remote or on-site work as a Full Stack Engineer, focused on Python backends, React and AI integrations. I also take automation projects." },
      { q: "How many years of experience do you have?", a: "2+ years of professional experience: freelance backend work since February 2024 and Coordenadas.co since September 2025, now as Development Lead." },
      { q: "Where are you and what hours do you work?", a: "In Bogotá, Colombia, on UTC−5. I work remotely with clients in Colombia and the U.S. and can travel to their sites." },
      { q: "Which technologies do you work with?", a: "Python with Django and FastAPI, React and Next.js, PostgreSQL, Docker and Linux (Fedora), plus LLM, RAG and n8n integrations." },
      { q: "How do I contact you?", a: `Through the contact form on the portfolio or by email at ${EMAIL}.` },
    ],
  },
};

const faqHeading: Record<Locale, string> = { es: "Preguntas frecuentes", en: "Frequently asked questions" };

export async function generateMetadata({ params }: PageProps<"/[locale]/contratar">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const { metaTitle: title, description } = TEXT[locale];
  return { title, description, alternates: alternatesFor(locale, "/contratar"), ...socialFor(locale, "/contratar", { title, description }) };
}

export default async function HirePage({ params }: PageProps<"/[locale]/contratar">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const text = TEXT[locale];
  // The FAQ is rendered from the same list as its FAQPage, so the two cannot drift apart
  const faqMarkdown = `\n## ${faqHeading[locale]}\n\n${text.faq.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}\n`;
  return (
    <article className={`shell ${styles.wrap}`}>
      <JsonLd
        data={[
          faqSchema(text.faq),
          breadcrumbSchema([
            { name: "Miguel Bonilla", url: absoluteUrl(locale, "/") },
            { name: text.crumb, url: absoluteUrl(locale, "/contratar") },
          ]),
        ]}
      />
      <h1 className={styles.title}>{text.title}</h1>
      <Prose source={text.body + faqMarkdown} locale={locale} />
    </article>
  );
}
