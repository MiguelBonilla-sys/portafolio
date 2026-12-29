import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, PHONE, getExperience, getProjects, getSkills } from "@/lib/content";
import { breadcrumbSchema, profilePageSchema } from "@/lib/jsonld";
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
// ATS checkers flag "·" as a non-standard symbol; the CV prints plain separators instead
const plain = (text: string) => text.replaceAll(" · ", " | ").replaceAll(" — ", " - ");
const CV_EXTRA_SKILLS = ["Java", "ChromaDB", "Docker Compose", "CI/CD", "AWS (EC2, S3, RDS)", "TOTP 2FA", "OWASP Top 10"];

export async function generateMetadata({ params }: PageProps<"/[locale]/cv">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "cv" });
  const title = t("metaTitle");
  const description = metaDescription(t("summaryText"));
  return {
    // The name is already in it, so the layout's "| Miguel Bonilla" suffix is skipped
    title: { absolute: title },
    description,
    alternates: alternatesFor(locale, "/cv"),
    ...socialFor(locale, "/cv", { title, description }),
  };
}

export default async function CvPage({ params }: PageProps<"/[locale]/cv">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("cv");
  const tFooter = await getTranslations("footer");
  const otherLocale = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  const experience = getExperience(locale);
  const jobs = experience.filter((e) => e.type === "work");
  // Degree first, then courses, each with its date and what it covered
  // Courses get their own section: parsers fill "Degree" only for real degrees and leave it empty for a course
  const education = experience.filter((e) => e.type === "education");
  const courses = experience.filter((e) => e.type === "course");
  const projects = CV_PROJECTS.map((id) => getProjects(locale).find((p) => p.id === id)).filter((p) => p !== undefined);
  const site = SITE_URL.replace(/^https?:\/\//, "");
  // English ATS parsers (OpenResume) read only an ASCII name and a "City, ST" location on a line with no email or URL
  const cvName = locale === "en" ? "Miguel Angel Bonilla Torres" : "Miguel Ángel Bonilla Torres";
  const cvLocation = locale === "en" ? "Bogota, DC, Colombia" : "Bogotá, Colombia";

  return (
    <div className={`shell ${styles.wrap}`}>
      <JsonLd data={profilePageSchema(locale, "/cv")} />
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
        <Link href="/contratar" className="btn btn-ghost">
          {tFooter("hire")}
        </Link>
      </div>

      <article className={`${styles.sheet} ${styles.page}`}>
        <header className={styles.head}>
          <h1 className={styles.name}>{cvName}</h1>
          <p className={styles.role}>{plain(t("role"))}</p>
          <p className={styles.contact}>
            <span>{PHONE}</span> | <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
          <p className={styles.contact}>
            <a href={SITE_URL}>{site}</a> | <a href={LINKEDIN_URL}>linkedin.com/in/miguel-bonilla-sys</a> |{" "}
            <a href={GITHUB_URL}>github.com/MiguelBonilla-sys</a>
          </p>
          <p className={styles.contact}>
            {cvLocation} | {t("availability")}: {plain(t("availabilityText"))}
          </p>
        </header>

        <section className={styles.block}>
          <h2>{t("summary")}</h2>
          <p>{t("summaryText")}</p>
        </section>

        <section className={styles.block}>
          <h2>{t("experience")}</h2>
          {jobs.map((job) => (
            <div key={job.id} className={styles.item}>
              <div className={styles.itemHead}>
                {/* Job title first, then company and location: the order ATS guides and recruiters expect */}
                <h3>{job.title}</h3>
                <span>{plain(job.date)}</span>
              </div>
              <p className={styles.sub}>
                <OrgText text={plain(job.place)} />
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
                {/* The period goes where jobs show their dates, so parsers read it as the project date */}
                {p.cvDate && <span>{plain(p.cvDate)}</span>}
              </div>
              {/* Technologies and context sit apart: as one long text item a parser takes the line for a description */}
              <p className={`${styles.sub} ${styles.subRow} ${styles.meta}`}>
                <span>
                  {t("technologies")}:<span className={styles.gpa}>{p.tags.join(", ")}</span>
                </span>
                {p.context && (
                  <span className={styles.context}>
                    <OrgText text={plain(p.context.replace(` · ${p.cvDate}`, ""))} />
                  </span>
                )}
              </p>
              {p.links.demo && !p.context?.includes(new URL(p.links.demo).host) && (
                <p className={styles.sub}>
                  Demo: <a href={p.links.demo}>{p.links.demo.replace("https://", "")}</a>
                </p>
              )}
              <ul>
                {(p.cv ?? [p.description]).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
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
          <h2>{t("competencies")}</h2>
          <p>{t("competenciesText")}</p>
        </section>

        {[
          { heading: t("education"), items: education },
          { heading: t("courses"), items: courses },
        ].map(({ heading, items }) => (
          <section key={heading} className={styles.block}>
            <h2>{heading}</h2>
            {items.map((e) => (
              <div key={e.id} className={styles.item}>
              <div className={styles.itemHead}>
                <h3>{e.title}</h3>
                <span>{plain(e.date)}</span>
              </div>
              <p className={`${styles.sub} ${styles.subRow}`}>
                <span>{plain(e.place)}</span>
                {/* Apart from the school and with the grade in its own span: parsers read the GPA only from a text item without letters */}
                {e.gpa && (
                  <span>
                    {t("gpa")}:<span className={styles.gpa}>{e.gpa}</span>
                  </span>
                )}
              </p>
              <ul>
                {(e.cv ?? e.highlights ?? [e.description]).map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            ))}
          </section>
        ))}

      </article>
    </div>
  );
}
