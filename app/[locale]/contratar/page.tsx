import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Sigil from "@/components/brand/Sigil";
import JsonLd from "@/components/seo/JsonLd";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { EMAIL } from "@/lib/content";
import { breadcrumbSchema, faqSchema } from "@/lib/jsonld";
import { absoluteUrl, alternatesFor, socialFor } from "@/lib/site";
import styles from "./hire.module.css";

// Answers what a recruiter (or an assistant searching for one) asks first. Every fact here is also on the CV:
// change them together.
type Text = {
  title: string;
  metaTitle: string;
  description: string;
  crumb: string;
  intro: string;
  glanceTitle: string;
  glance: [label: string, value: string][];
  doTitle: string;
  services: [area: string, text: string][];
  proofTitle: string;
  proof: { id: string; name: string; text: string }[];
  cv: { lead: string; page: string; pdf: string };
  faqTitle: string;
  faq: { q: string; a: string }[];
  closing: string;
  bogota: string;
};

const TEXT: Record<Locale, Text> = {
  es: {
    title: "Contratar a un Ingeniero de Sistemas full stack en Bogotá",
    metaTitle: "Contratar desarrollador full stack, Bogotá",
    description: "Ingeniero de Sistemas full stack en Bogotá, más de 2 años con Python, Django, FastAPI y React. Disponible para empleo remoto o presencial.",
    crumb: "Contratar",
    intro:
      "Soy Miguel Ángel Bonilla Torres, Ingeniero de Sistemas y desarrollador full stack con más de 2 años de experiencia profesional, en Bogotá, Colombia (UTC−5). Busco empleo remoto o presencial como Full Stack Engineer, y también tomo proyectos de automatización e integración con IA.",
    glanceTitle: "En resumen",
    glance: [
      ["Profesión", "Ingeniero de Sistemas, Universidad de San Buenaventura (Bogotá)."],
      ["Experiencia", "Development Lead en Coordenadas.co, donde entré como Full Stack Developer en septiembre de 2025. Antes, Junior Backend Engineer freelance para Sibartech Technology SAS (febrero de 2024 a agosto de 2025)."],
      ["Ubicación", "Bogotá, Colombia, UTC−5."],
      ["Modalidad", "Remoto o presencial, con viajes a sedes de clientes. Autorizado para trabajar en Colombia, sin patrocinio de visa."],
      ["Stack", "Python (Django, FastAPI), React y Next.js, PostgreSQL, Docker, Linux (Fedora), integraciones con LLM y RAG, n8n."],
      ["Idiomas", "Español nativo, inglés A2."],
    ],
    doTitle: "Qué hago para un equipo",
    services: [
      ["Backend", "APIs y backends en Python con Django o FastAPI sobre PostgreSQL."],
      ["Frontend", "Interfaces en React y Next.js."],
      ["IA", "Integraciones con LLM y RAG, y automatizaciones con n8n."],
      ["Operación", "Despliegue y operación en servidores Linux con Docker y Traefik."],
    ],
    proofTitle: "Trabajo que lo respalda",
    proof: [
      { id: "bikans", name: "Bikans", text: "SaaS de nómina y retención en la fuente en producción, con 2FA TOTP y 105 pruebas en el backend." },
      { id: "idn-phishing-detector", name: "Detector de phishing por homógrafos IDN", text: "Coautor de la API de una tesis, con 92,6 % de cobertura de pruebas." },
    ],
    cv: { lead: "Todo el detalle está en la", page: "hoja de vida completa", pdf: "descarga en PDF" },
    faqTitle: "Preguntas frecuentes",
    faq: [
      { q: "¿Qué tipo de trabajo buscas?", a: "Empleo remoto o presencial como Full Stack Engineer, con foco en backend en Python, React e integraciones con IA. También tomo proyectos de automatización." },
      { q: "¿Cuántos años de experiencia tienes?", a: "Más de 2 años de experiencia profesional: desde febrero de 2024 como backend freelance y desde septiembre de 2025 en Coordenadas.co, hoy como Development Lead." },
      { q: "¿Dónde estás y en qué horario trabajas?", a: "En Bogotá, Colombia, en UTC−5. Trabajo de forma remota con clientes de Colombia y EE. UU. y puedo viajar a sus sedes." },
      { q: "¿Con qué tecnologías trabajas?", a: "Python con Django y FastAPI, React y Next.js, PostgreSQL, Docker y Linux (Fedora), además de integraciones con LLM, RAG y n8n." },
      { q: "¿Cómo te contacto?", a: `Por el formulario de contacto del portafolio o por correo a ${EMAIL}.` },
    ],
    closing: "Si tu equipo necesita un desarrollador full stack, escríbeme.",
    bogota: "Bogotá · UTC−5",
  },
  en: {
    title: "Hire a full stack Systems Engineer in Bogotá",
    metaTitle: "Hire a full stack developer in Bogotá",
    description: "Full stack Systems Engineer in Bogotá with 2+ years in Python, Django, FastAPI and React. Available for remote or on-site roles in Colombia.",
    crumb: "Hire",
    intro:
      "I'm Miguel Ángel Bonilla Torres, a Systems Engineer and full stack developer with 2+ years of professional experience, based in Bogotá, Colombia (UTC−5). I'm looking for remote or on-site work as a Full Stack Engineer, and I also take automation and AI integration projects.",
    glanceTitle: "At a glance",
    glance: [
      ["Profession", "Systems Engineer, Universidad de San Buenaventura (Bogotá)."],
      ["Experience", "Development Lead at Coordenadas.co, where I joined as a Full Stack Developer in September 2025. Before that, freelance Junior Backend Engineer for Sibartech Technology SAS (February 2024 to August 2025)."],
      ["Location", "Bogotá, Colombia, UTC−5."],
      ["Work mode", "Remote or on-site, with travel to client sites. Authorized to work in Colombia, no visa sponsorship."],
      ["Stack", "Python (Django, FastAPI), React and Next.js, PostgreSQL, Docker, Linux (Fedora), LLM and RAG integrations, n8n."],
      ["Languages", "Spanish (native), English (A2)."],
    ],
    doTitle: "What I do for a team",
    services: [
      ["Backend", "Python APIs and backends with Django or FastAPI on PostgreSQL."],
      ["Frontend", "Interfaces in React and Next.js."],
      ["AI", "LLM and RAG integrations, and n8n automations."],
      ["Operations", "Deployment and operations on Linux servers with Docker and Traefik."],
    ],
    proofTitle: "Work that backs it up",
    proof: [
      { id: "bikans", name: "Bikans", text: "Payroll and tax withholding SaaS in production, with TOTP 2FA and 105 backend tests." },
      { id: "idn-phishing-detector", name: "IDN homograph phishing detector", text: "Co-author of a thesis API with 92.6% test coverage." },
    ],
    cv: { lead: "Every detail is in the", page: "full resume", pdf: "PDF download" },
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "What kind of work are you looking for?", a: "Remote or on-site work as a Full Stack Engineer, focused on Python backends, React and AI integrations. I also take automation projects." },
      { q: "How many years of experience do you have?", a: "2+ years of professional experience: freelance backend work since February 2024 and Coordenadas.co since September 2025, now as Development Lead." },
      { q: "Where are you and what hours do you work?", a: "In Bogotá, Colombia, on UTC−5. I work remotely with clients in Colombia and the U.S. and can travel to their sites." },
      { q: "Which technologies do you work with?", a: "Python with Django and FastAPI, React and Next.js, PostgreSQL, Docker and Linux (Fedora), plus LLM, RAG and n8n integrations." },
      { q: "How do I contact you?", a: `Through the contact form on the portfolio or by email at ${EMAIL}.` },
    ],
    closing: "If your team needs a full stack developer, write to me.",
    bogota: "Bogotá · UTC−5",
  },
};

export async function generateMetadata({ params }: PageProps<"/[locale]/contratar">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const { metaTitle: title, description } = TEXT[locale];
  return { title, description, alternates: alternatesFor(locale, "/contratar"), ...socialFor(locale, "/contratar", { title, description }) };
}

export default async function HirePage({ params }: PageProps<"/[locale]/contratar">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const text = TEXT[locale];
  const hero = await getTranslations("hero");
  const about = await getTranslations("about");
  const pdf = `/cv/miguel-bonilla-cv-${locale}.pdf`;

  const actions = (
    <div className={styles.actions}>
      <Link href={{ pathname: "/", hash: "contacto" }} className="btn btn-primary">
        {hero("ctaContact")}
      </Link>
      <a href={pdf} className="btn btn-ghost" download>
        {hero("ctaCv")}
      </a>
    </div>
  );

  return (
    <article className={`shell ${styles.wrap}`}>
      {/* The FAQ below is rendered from the same list as its FAQPage, so the two cannot drift apart */}
      <JsonLd
        data={[
          faqSchema(text.faq),
          breadcrumbSchema([
            { name: "Miguel Bonilla", url: absoluteUrl(locale, "/") },
            { name: text.crumb, url: absoluteUrl(locale, "/contratar") },
          ]),
        ]}
      />

      <header className={styles.hero}>
        <div>
          <span className={styles.status}>
            <span className={styles.dot} aria-hidden="true" />
            {hero("availableTag")}
          </span>
          <h1 className={styles.title}>{text.title}</h1>
          {/* Kept as the first plain <p> of the article: it is the sentence search engines quote */}
          <div className={styles.lede}>
            <p>{text.intro}</p>
          </div>
          {actions}
        </div>
        <figure className={styles.frame}>
          <div className={styles.portrait}>
            <Image src="/avatar.png?v=20260315" alt={about("portraitAlt")} width={379} height={659} sizes="(max-width: 900px) 70vw, 360px" priority className={styles.img} />
          </div>
          <figcaption className={styles.caption}>
            <span>Miguel Ángel Bonilla Torres</span>
            <span className={styles.accent}>{text.bogota}</span>
          </figcaption>
        </figure>
      </header>

      <section className={styles.block} aria-labelledby="glance">
        <h2 id="glance" className={styles.h2}>{text.glanceTitle}</h2>
        <dl className={styles.sheet}>
          {text.glance.map(([label, value]) => (
            <div key={label} className={styles.row}>
              <dt className={styles.label}>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.block} aria-labelledby="services">
        <h2 id="services" className={styles.h2}>{text.doTitle}</h2>
        <ul className={styles.services}>
          {text.services.map(([area, value]) => (
            <li key={area} className={styles.service}>
              <span className={styles.area}>{area}</span>
              <span className={styles.serviceText}>{value}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="proof">
        <h2 id="proof" className={styles.h2}>{text.proofTitle}</h2>
        <ul className={styles.proof}>
          {text.proof.map((p) => (
            <li key={p.id}>
              <Link href={{ pathname: "/proyectos/[id]", params: { id: p.id } }} className={styles.case}>
                {/* The project's own social card: real artwork, already sized 1200×630 */}
                <Image src={`/${locale}/${locale === "es" ? "proyectos" : "projects"}/${p.id}/opengraph-image`} alt="" width={1200} height={630} sizes="(max-width: 700px) 100vw, 420px" unoptimized className={styles.caseImg} />
                <span className={styles.caseBody}>
                  <span className={styles.caseName}>{p.name}</span>
                  <span className={styles.caseText}>{p.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className={styles.cvLine}>
          {text.cv.lead} <Link href="/cv">{text.cv.page}</Link> · <a href={pdf}>{text.cv.pdf}</a>
        </p>
      </section>

      <section className={styles.block} aria-labelledby="faq">
        <h2 id="faq" className={styles.h2}>{text.faqTitle}</h2>
        <dl className={styles.faq}>
          {text.faq.map((f) => (
            <div key={f.q} className={styles.qa}>
              <dt className={styles.q}>{f.q}</dt>
              <dd className={styles.a}>{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <aside className={styles.closing}>
        <Sigil className={styles.sigil} />
        <div>
          <p className={styles.closingText}>{text.closing}</p>
          {actions}
        </div>
      </aside>
    </article>
  );
}
