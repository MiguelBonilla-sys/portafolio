import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, PHONE, getExperience, getProjects, getSkills } from "@/lib/content";
import { breadcrumbSchema } from "@/lib/jsonld";
import { metaDescription } from "@/lib/meta-description";
import JsonLd from "@/components/seo/JsonLd";
import OrgText from "@/components/ui/OrgText";
import { SITE_URL, absoluteUrl, alternatesFor, socialFor } from "@/lib/site";
import styles from "./cv.module.css";

// Proyectos y orden que lleva el CV (los demás quedan en el portafolio). Solo proyectos con código,
// demo o documento verificable: taskflow, ledgercore y sentinel-rag salieron hasta tener repositorio
// (ver docs/audit/CONTENT_VERIFICATION.md).
// Una página: Bikans ya está en la experiencia, así que no se repite como proyecto
const CV_PROJECTS = ["quadship", "portafolio-content-engine", "idn-phishing-detector"];
// Secundarias que las vacantes piden por nombre; las principales van todas
const CV_EXTRA_SKILLS = ["Java", "ChromaDB", "Docker Compose", "CI/CD", "AWS (EC2, S3, RDS)", "TOTP 2FA", "OWASP Top 10"];

export async function generateMetadata({ params }: PageProps<"/[locale]/cv">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "cv" });
  const title = `${t("title")}: Miguel Ángel Bonilla Torres`;
  const description = metaDescription(t("summaryText"));
  return {
    title,
    description,
    alternates: alternatesFor(locale, "/cv"),
    ...socialFor(locale, "/cv", { title, description }),
  };
}

export default async function CvPage({ params }: PageProps<"/[locale]/cv">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("cv");
  const otherLocale = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  const experience = getExperience(locale);
  const jobs = experience.filter((e) => e.type === "work");
  const education = experience.filter((e) => e.type === "education");
  const courses = experience.filter((e) => e.type === "course");
  const projects = CV_PROJECTS.map((id) => getProjects(locale).find((p) => p.id === id)).filter((p) => p !== undefined);
  const site = SITE_URL.replace(/^https?:\/\//, "");

  return (
    <div className={`shell ${styles.wrap}`}>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Miguel Bonilla", url: absoluteUrl(locale, "/") },
          { name: t("title"), url: absoluteUrl(locale, "/cv") },
        ])}
      />
      <div className={styles.toolbar}>
        <a href={`/cv/miguel-bonilla-cv-${locale}.pdf`} className="btn btn-primary" download>
          {t("download")}
        </a>
        <Link href="/cv" locale={otherLocale} hrefLang={otherLocale} className="btn btn-ghost">
          {t("otherLang")}
        </Link>
      </div>

      <article className={styles.sheet}>
        <header className={styles.head}>
          <h1 className={styles.name}>Miguel Ángel Bonilla Torres</h1>
          <p className={styles.role}>{t("role")}</p>
          <p className={styles.contact}>
            <span>{PHONE}</span> · <a href={`mailto:${EMAIL}`}>{EMAIL}</a> · <span>Bogotá, Colombia</span>
          </p>
          <p className={styles.contact}>
            <a href={SITE_URL}>{site}</a> · <a href={LINKEDIN_URL}>linkedin.com/in/miguel-bonilla-sys</a> ·{" "}
            <a href={GITHUB_URL}>github.com/MiguelBonilla-sys</a>
          </p>
          <p className={styles.contact}>
            {t("availability")}: {t("availabilityText")}
          </p>
        </header>

        <section className={styles.block}>
          <h2>{t("summary")}</h2>
          <p>{t("summaryText")}</p>
        </section>

        <section className={styles.block}>
          <h2>{t("skills")}</h2>
          <dl className={styles.skills}>
            {getSkills(locale).map((c) => (
              <div key={c.id}>
                <dt>{c.label}:</dt> <dd>{[...c.core, ...c.items.filter((i) => CV_EXTRA_SKILLS.includes(i))].join(", ")}</dd>
              </div>
            ))}
            <div>
              <dt>{t("languages")}:</dt> <dd>{t("languagesText")}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.block}>
          <h2>{t("experience")}</h2>
          {jobs.map((job) => (
            <div key={job.id} className={styles.item}>
              <div className={styles.itemHead}>
                <h3>
                  <OrgText text={job.place.split(" · ")[0]} />
                </h3>
                <span>{job.date}</span>
              </div>
              <p className={styles.sub}>
                {job.title} · {job.place.split(" · ").slice(1).join(" · ")}
              </p>
              <ul>
                {(job.cv ?? job.highlights ?? [job.description]).map((h) => (
                  <li key={h}>
                    <OrgText text={h} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className={styles.block}>
          <h2>{t("projects")}</h2>
          {projects.map((p) => (
            <div key={p.id} className={styles.item}>
              <div className={styles.itemHead}>
                <h3>{p.title}</h3>
                {p.context && (
                  <span>
                    <OrgText text={p.context} />
                  </span>
                )}
              </div>
              <p className={styles.sub}>
                {t("technologies")}: {p.tags.join(", ")}
                {p.links.demo && !p.context?.includes(new URL(p.links.demo).host) && (
                  <>
                    {" · Demo: "}
                    <a href={p.links.demo}>{p.links.demo.replace("https://", "")}</a>
                  </>
                )}
              </p>
              <ul>
                {(p.cv ?? [p.description]).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className={styles.block}>
          <h2>{t("education")}</h2>
          {education.map((e) => (
            <div key={e.id} className={styles.item}>
              <div className={styles.itemHead}>
                <h3>{e.place.split(" · ")[0]}</h3>
                <span>{e.date}</span>
              </div>
              <p className={styles.sub}>
                {e.title} · {e.place.split(" · ").slice(1).join(" · ")}
              </p>
              <ul>
                {(e.cv ?? e.highlights ?? [e.description]).map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
          <p>{courses.map((c) => `${c.title} · ${c.place}, ${c.date}`).join(" | ")}</p>
        </section>

      </article>
    </div>
  );
}
