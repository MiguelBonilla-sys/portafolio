import type { Locale } from "@/i18n/routing";
import type { Project } from "@/types";
import type { Post } from "@/lib/blog";
import { getSkills, skillNames, GITHUB_URL, LINKEDIN_URL, X_URL, YOUTUBE_URL, DEVTO_URL } from "@/lib/content";
import { SITE_URL, absoluteUrl } from "@/lib/site";
import { COORDENADAS } from "@/lib/orgs";
import { CATEGORY_LABEL } from "@/lib/taxonomy";
import { chapterClips, isoDuration, playerUrl, watchUrl, type Video } from "@/lib/videos";
import { PROFILE_UPDATED, toDateTime } from "@/lib/dates";

const PERSON_ID = `${SITE_URL}/#person`;

const description: Record<Locale, string> = {
  es: "Ingeniero de Sistemas y Full Stack Engineer en Bogotá. Construye backends en Python, frontends en React, integraciones con LLM y automatizaciones con n8n, y opera servidores Linux (Fedora).",
  en: "Systems Engineer and Full Stack Engineer based in Bogotá. Builds Python backends, React frontends, LLM integrations and n8n automations, and runs Linux (Fedora) servers.",
};

export function personSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: "Miguel Ángel Bonilla Torres",
    // Variantes del nombre tal como aparecen en GitHub, LinkedIn y coordenadas.co, para unir la entidad
    alternateName: ["Miguel Bonilla", "Miguel Angel Bonilla Torres", "Miguel Bonilla Torres", "mangel14"],
    jobTitle: "Development Lead",
    // The role recruiters search for; the current title above stays as it is
    hasOccupation: {
      "@type": "Occupation",
      name: "Full Stack Developer",
      occupationLocation: { "@type": "City", name: "Bogotá" },
      skills: getSkills(locale).flatMap(skillNames).join(", "),
    },
    description: description[locale],
    url: absoluteUrl(locale, "/"),
    image: `${SITE_URL}/avatar.png`,
    sameAs: [GITHUB_URL, LINKEDIN_URL, X_URL, YOUTUBE_URL, DEVTO_URL],
    // Solo una referencia: los datos de la empresa los declara su propio sitio
    worksFor: { "@type": "Organization", name: COORDENADAS.name, url: COORDENADAS.url, sameAs: [COORDENADAS.linkedin] },
    alumniOf: [
      { "@type": "CollegeOrUniversity", name: "Universidad de San Buenaventura" },
      { "@type": "CollegeOrUniversity", name: "Universidad Sergio Arboleda" },
      { "@type": "CollegeOrUniversity", name: "Universidad Nacional de Colombia" },
    ],
    address: { "@type": "PostalAddress", addressLocality: "Bogotá", addressCountry: "CO" },
    knowsAbout: getSkills(locale).flatMap(skillNames),
  };
}

// Página de perfil (Google ProfilePage): la persona es la entidad principal del sitio
export function profilePageSchema(locale: Locale, path: "/" | "/cv" = "/") {
  const person: Partial<ReturnType<typeof personSchema>> = personSchema(locale);
  delete person["@context"];
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: absoluteUrl(locale, path),
    inLanguage: locale,
    dateModified: toDateTime(PROFILE_UPDATED),
    mainEntity: person,
  };
}

export function projectListSchema(locale: Locale, projects: Project[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: locale === "es" ? "Proyectos de Miguel Bonilla" : "Miguel Bonilla's projects",
    itemListElement: projects.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(locale, { pathname: "/proyectos/[id]", params: { id: p.id } }),
      name: p.title,
    })),
  };
}

export function websiteSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Miguel Bonilla",
    url: absoluteUrl(locale, "/"),
    inLanguage: locale,
    author: { "@id": PERSON_ID },
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

// SoftwareSourceCode solo cuando hay repositorio público; sin código, la página describe una obra (CreativeWork)
export function projectSchema(locale: Locale, project: Project) {
  const code = project.links.repo
    ? { "@type": "SoftwareSourceCode", codeRepository: project.links.repo, programmingLanguage: project.language }
    : { "@type": "CreativeWork" };
  return {
    "@context": "https://schema.org",
    ...code,
    name: project.title,
    description: project.description,
    url: absoluteUrl(locale, { pathname: "/proyectos/[id]", params: { id: project.id } }),
    sameAs: project.links.demo ?? undefined,
    keywords: project.tags.join(", "),
    inLanguage: locale,
    author: { "@id": PERSON_ID },
  };
}

export function blogPostingSchema(locale: Locale, post: Post) {
  const url = absoluteUrl(locale, { pathname: "/blog/[slug]", params: { slug: post.slug } });
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    abstract: post.summary,
    datePublished: toDateTime(post.date),
    dateModified: toDateTime(post.updated ?? post.date),
    inLanguage: locale,
    keywords: post.tags.join(", "),
    url,
    mainEntityOfPage: url,
    image: `${url}/opengraph-image`,
    articleSection: CATEGORY_LABEL[post.category][locale],
    wordCount: post.body.split(/\s+/).filter(Boolean).length,
    author: {
      "@id": PERSON_ID,
      "@type": "Person",
      name: "Miguel Ángel Bonilla Torres",
      url: absoluteUrl(locale, "/"),
      sameAs: [GITHUB_URL, LINKEDIN_URL, X_URL, YOUTUBE_URL, DEVTO_URL],
    },
    citation: post.sources.map((s) => s.url),
    // Proyectos del portafolio de los que trata el artículo
    about: post.projects.map((id) => ({ "@type": "CreativeWork", url: absoluteUrl(locale, { pathname: "/proyectos/[id]", params: { id } }) })),
  };
}

/** For the watch page only: Google shows a video from the page whose main purpose is that video. */
export function videoSchema(locale: Locale, video: Video) {
  const url = absoluteUrl(locale, { pathname: "/videos/[slug]", params: { slug: video.slug } });
  const { title, description } = video.text[locale];
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: title,
    description,
    thumbnailUrl: [`${SITE_URL}${video.thumbnail}`],
    uploadDate: video.published,
    duration: isoDuration(video.seconds),
    embedUrl: playerUrl(video),
    url,
    sameAs: watchUrl(video),
    inLanguage: video.language,
    author: { "@id": PERSON_ID, "@type": "Person", name: "Miguel Ángel Bonilla Torres", url: absoluteUrl(locale, "/") },
    // Key moments: ?t= starts the player there (components/video/VideoPlayer.tsx)
    hasPart: chapterClips(video, locale).map((c) => ({ "@type": "Clip", name: c.title, startOffset: c.start, endOffset: c.end, url: `${url}?t=${c.start}` })),
  };
}

export function faqSchema(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}
