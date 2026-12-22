import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import JsonLd from "@/components/seo/JsonLd";
import ProjectCard from "@/components/ui/ProjectCard";
import SectionHeader from "@/components/ui/SectionHeader";
import { ArrowIcon, GithubIcon } from "@/components/ui/icons";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getProjects, GITHUB_URL } from "@/lib/content";
import { breadcrumbSchema, projectListSchema } from "@/lib/jsonld";
import { absoluteUrl, alternatesFor, socialFor } from "@/lib/site";
import styles from "@/components/sections/ProjectsSection.module.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/proyectos">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "projects" });
  return {
    title: t("allMetaTitle"),
    description: t("allLede"),
    alternates: alternatesFor(locale, "/proyectos"),
    ...socialFor(locale, "/proyectos", { title: t("allMetaTitle"), description: t("allLede") }),
  };
}

/** Todos los proyectos publicados; la portada muestra solo los principales */
export default async function AllProjects({ params }: PageProps<"/[locale]/proyectos">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("projects");
  const projects = getProjects(locale);

  return (
    <section className={styles.section} aria-labelledby="proyectos-title">
      <JsonLd
        data={[
          projectListSchema(locale, projects),
          breadcrumbSchema([
            { name: "Miguel Bonilla", url: absoluteUrl(locale, "/") },
            { name: t("title"), url: absoluteUrl(locale, "/proyectos") },
          ]),
        ]}
      />
      <div className="shell">
        <SectionHeader as="h1" id="proyectos-title" title={t("title")} lede={t("allLede")} />
        <ul className={styles.list}>
          {projects.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} variant="compact" />
            </li>
          ))}
          <li>
            <a href={`${GITHUB_URL}?tab=repositories`} target="_blank" rel="noopener noreferrer" className={styles.archive}>
              <GithubIcon size={22} />
              <span>{t("archive")}</span>
              <ArrowIcon />
            </a>
          </li>
          <li>
            <Link href={{ pathname: "/", hash: "proyectos" }} className={styles.more}>
              <span>← {t("backHome")}</span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
