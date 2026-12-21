import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CaseStudy from "@/components/project/CaseStudy";
import ProjectDetailsTool from "@/components/webmcp/ProjectDetailsTool";
import JsonLd from "@/components/seo/JsonLd";
import { ArrowIcon, ExternalIcon, GithubIcon } from "@/components/ui/icons";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { getFeaturedProjects, getProject, getProjects } from "@/lib/content";
import { breadcrumbSchema, projectSchema } from "@/lib/jsonld";
import { metaDescription } from "@/lib/meta-description";
import OrgText from "@/components/ui/OrgText";
import { SITE_URL, absoluteUrl, alternatesFor, socialFor } from "@/lib/site";
import styles from "./project.module.css";

type Params = { locale: Locale; id: string };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => getProjects(locale).map((p) => ({ locale, id: p.id })));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/proyectos/[id]">): Promise<Metadata> {
  const { locale, id } = (await params) as Params;
  const project = getProject(locale, id);
  if (!project) return {};
  const href = { pathname: "/proyectos/[id]" as const, params: { id } };
  // The page shows the full description; only the meta tags are cut to what search results display
  const description = metaDescription(project.description);
  // Some projects keep the same name in both languages; their main stack keeps titles, og:title and twitter:title unique
  const otherLocale = routing.locales.find((l) => l !== locale);
  const sameName = otherLocale !== undefined && getProject(otherLocale, id)?.title === project.title;
  const title = sameName ? (await getTranslations({ locale, namespace: "projects" }))("titleWithStack", { title: project.title, stack: project.tags.slice(0, 2).join(locale === "es" ? " y " : " and ") }) : project.title;
  return {
    title,
    description,
    alternates: alternatesFor(locale, href),
    // openGraph reemplaza el objeto del layout: hay que repetir imagen, url y tipo
    ...socialFor(locale, href, {
      title,
      description,
      // La imagen vive bajo la ruta interna (/proyectos/): el prefijo localizado /projects/ solo cubre la página
      image: `${SITE_URL}/${locale}/proyectos/${id}/opengraph-image`,
      imageAlt: `${project.title}: Miguel Bonilla`,
    }),
  };
}

export default async function ProjectPage({ params }: PageProps<"/[locale]/proyectos/[id]">) {
  const { locale, id } = (await params) as Params;
  setRequestLocale(locale);
  const project = getProject(locale, id);
  if (!project) notFound();

  const t = await getTranslations("projects");
  const href = { pathname: "/proyectos/[id]" as const, params: { id } };
  // Al final se sugieren los destacados; desde uno de ellos, los otros tres
  const others = getFeaturedProjects(locale).filter((p) => p.id !== id).slice(0, 3);

  return (
    <article className={`shell ${styles.article}`}>
      <ProjectDetailsTool locale={locale} project={project} siteUrl={SITE_URL} />
      <JsonLd
        data={[
          projectSchema(locale, project),
          breadcrumbSchema([
            { name: "Miguel Bonilla", url: absoluteUrl(locale, "/") },
            project.featured
              ? { name: t("title"), url: `${absoluteUrl(locale, "/")}#proyectos` }
              : { name: t("otherTitle"), url: absoluteUrl(locale, "/proyectos") },
            { name: project.title, url: absoluteUrl(locale, href) },
          ]),
        ]}
      />
      <nav aria-label="Breadcrumb">
        {project.featured ? (
          <Link href={{ pathname: "/", hash: "proyectos" }} className={`data ${styles.back}`}>
            ← {t("back")}
          </Link>
        ) : (
          <Link href="/proyectos" className={`data ${styles.back}`}>
            ← {t("otherTitle")}
          </Link>
        )}
      </nav>

      <header className={styles.header}>
        <div className={styles.meta}>
          <span className={project.status === "unverified" ? "chip chip-muted" : "chip chip-accent"}>
            {t(`status.${project.status}`)}
          </span>
          <span className="chip">{project.language}</span>
          {project.context && (
            <span className="data">
              <OrgText text={project.context} />
            </span>
          )}
        </div>
        <h1 className={styles.title}>{project.title}</h1>
        <p className={styles.lede}>{project.description}</p>
        {project.solves && (
          <p className={styles.solves}>
            <strong>{t("solves")}:</strong> {project.solves}
          </p>
        )}
        {project.status === "unverified" && <p className={styles.note}>{t("unverifiedNote")}</p>}
        {project.links.repoWithheld && <p className={styles.note}>{t("repoWithheld")}</p>}
        {(project.links.repo || project.links.demo) && (
          <div className={styles.links}>
            {project.links.repo && (
              <a href={project.links.repo} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <GithubIcon />
                {t("viewRepo")}
              </a>
            )}
            {project.links.demo && (
              <a href={project.links.demo} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                <ExternalIcon />
                {t("viewDemo")}
              </a>
            )}
          </div>
        )}
      </header>

      <CaseStudy project={project} />

      <section className={styles.cta} aria-labelledby="proyecto-cta">
        <h3 id="proyecto-cta" className={styles.ctaTitle}>
          {t("ctaTitle")}
        </h3>
        <p className={styles.ctaBody}>{t("ctaBody")}</p>
        <div className={styles.links}>
          <Link href={{ pathname: "/", hash: "contacto" }} className="btn btn-primary">
            {t("ctaContact")}
          </Link>
          <Link href="/cv" className="btn btn-ghost">
            {t("ctaCv")}
          </Link>
        </div>
      </section>

      {others.length > 0 && (
        <section className={styles.others} aria-labelledby="otros-proyectos">
          <h3 id="otros-proyectos" className={styles.othersTitle}>
            {t("otherProjects")}
          </h3>
          <ul className={styles.othersList}>
            {others.map((p) => (
              <li key={p.id}>
                <Link href={{ pathname: "/proyectos/[id]", params: { id: p.id } }} className={styles.other}>
                  <span>{p.title}</span>
                  <ArrowIcon />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
