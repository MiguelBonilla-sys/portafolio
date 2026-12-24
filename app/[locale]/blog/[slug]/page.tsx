import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import Prose from "@/components/blog/Prose";
import ArticleDetailsTool from "@/components/webmcp/ArticleDetailsTool";
import JsonLd from "@/components/seo/JsonLd";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import ContactButton from "@/components/ui/ContactButton";
import { ArrowIcon, ExternalIcon } from "@/components/ui/icons";
import { CATEGORY_PAGE_MIN_POSTS, CATEGORY_LABEL, ARTICLE_TYPE_LABEL } from "@/lib/taxonomy";
import { categoriesWithPages, getPost, getPosts, relatedPosts } from "@/lib/blog";
import { GITHUB_URL, LINKEDIN_URL, getProject } from "@/lib/content";
import { headingsOf } from "@/lib/headings";
import { blogPostingSchema, breadcrumbSchema, faqSchema } from "@/lib/jsonld";
import { SITE_URL, absoluteUrl, alternatesFor, socialFor } from "@/lib/site";
import { articleLanguages } from "@/lib/article-seo";
import styles from "./post.module.css";

type Params = { locale: Locale; slug: string };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => getPosts(locale).map((p) => ({ locale, slug: p.slug })));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/blog/[slug]">): Promise<Metadata> {
  const { locale, slug } = (await params) as Params;
  const post = getPost(locale, slug);
  if (!post) return {};
  const href = { pathname: "/blog/[slug]" as const, params: { slug } };
  const availableUrls = Object.fromEntries(
    routing.locales.filter((l) => getPost(l, slug) && !getPost(l, slug)?.draft).map((l) => [l, absoluteUrl(l, href)])
  );
  return {
    title: post.title,
    description: post.description,
    alternates: {
      ...alternatesFor(locale, href),
      languages: articleLanguages(Object.keys(availableUrls).length ? availableUrls : { [locale]: absoluteUrl(locale, href) }, routing.defaultLocale),
    },
    robots: post.draft ? { index: false, follow: false } : undefined,
    authors: [{ name: "Miguel Ángel Bonilla Torres", url: absoluteUrl(locale, "/") }],
    ...socialFor(locale, href, {
      type: "article",
      image: `${absoluteUrl(locale, href)}/opengraph-image`,
      imageAlt: `${post.title}: ${CATEGORY_LABEL[post.category][locale]}`,
      authors: [absoluteUrl(locale, "/")],
      section: CATEGORY_LABEL[post.category][locale],
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      tags: post.tags,
    }),
  };
}

export default async function PostPage({ params }: PageProps<"/[locale]/blog/[slug]">) {
  const { locale, slug } = (await params) as Params;
  setRequestLocale(locale);
  const post = getPost(locale, slug);
  if (!post) notFound();

  const t = await getTranslations("blog");
  const tNav = await getTranslations("nav");
  const tHero = await getTranslations("hero");
  const { contact } = await getMessages();
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const otherLocale = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;
  const hasTranslation = Boolean(getPost(otherLocale, slug));
  const href = { pathname: "/blog/[slug]" as const, params: { slug } };
  const related = relatedPosts(locale, post);
  const projects = post.projects.map((id) => getProject(locale, id)).filter((p) => p !== undefined);
  const categoryPage = categoriesWithPages(locale, CATEGORY_PAGE_MIN_POSTS).includes(post.category);
  const categoryLabel = CATEGORY_LABEL[post.category][locale];
  const contents = headingsOf(post.body).filter((h) => h.level === 2);

  const schemas: object[] = [
    blogPostingSchema(locale, post),
    breadcrumbSchema([
      { name: "Miguel Bonilla", url: absoluteUrl(locale, "/") },
      { name: tNav("blog"), url: absoluteUrl(locale, "/blog") },
      { name: post.title, url: absoluteUrl(locale, href) },
    ]),
  ];
  if (post.faq.length > 0) schemas.push(faqSchema(post.faq));

  return (
    <article className={`shell ${styles.article}`}>
      <JsonLd data={schemas} />
      <ArticleDetailsTool
        locale={locale}
        siteUrl={SITE_URL}
        post={{
          slug: post.slug, title: post.title, summary: post.summary, tags: post.tags, category: post.category, draft: post.draft,
          date: post.date, updated: post.updated, readingMinutes: post.readingMinutes, faq: post.faq, sources: post.sources,
          projects: post.projects, hasTranslation,
        }}
      />
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <Link href="/blog" className="data">
          ← {t("back")}
        </Link>
      </nav>

      <header className={styles.header}>
        <div className={styles.meta}>
          {categoryPage ? (
            <Link href={{ pathname: "/blog/categoria/[category]", params: { category: post.category } }} className="chip">
              {categoryLabel}
            </Link>
          ) : (
            <span className="chip">{categoryLabel}</span>
          )}
          {post.articleType && <span className="data">{ARTICLE_TYPE_LABEL[post.articleType][locale]}</span>}
          {post.draft && <span className="chip chip-accent">draft</span>}
          <span className="data">
            {t("published")} <time dateTime={post.date}>{dateFmt.format(new Date(post.date))}</time>
          </span>
          {post.updated && (
            <span className="data">
              {t("updated")} <time dateTime={post.updated}>{dateFmt.format(new Date(post.updated))}</time>
            </span>
          )}
          <span className="data">{t("minutes", { count: post.readingMinutes })}</span>
        </div>
        <h1 className={styles.title}>{post.title}</h1>
        <p className={styles.summary}>{post.summary}</p>
        {post.devto && (
          <p className={styles.devto}>
            <a href={post.devto} target="_blank" rel="noopener" className="btn btn-ghost">
              {t("devto")}
              <ExternalIcon />
            </a>
          </p>
        )}
        <p className={`data ${styles.byline}`}>
          {t("author")}:{" "}
          <Link href={{ pathname: "/", hash: "sobreMi" }} rel="author">
            Miguel Ángel Bonilla Torres
          </Link>
        </p>
        <p className={`data ${styles.process}`}>{t("process")}</p>
      </header>

      <div className={styles.layout}>
        <aside className={styles.aside}>
          {contents.length >= 3 && (
            <nav className={styles.toc} aria-labelledby="toc-title">
              <p id="toc-title" className="data">
                {t("toc")}
              </p>
              <ol>
                {contents.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <section className={styles.author} aria-labelledby="author-title">
            <p id="author-title" className="data">
              {t("aboutAuthor")}
            </p>
            <p className={styles.authorName}>Miguel Ángel Bonilla Torres</p>
            <p className={styles.authorRole}>{tHero("role")}</p>
            <dl className={styles.facts}>
              <div>
                <dt>{tHero("factNow")}</dt>
                <dd>{tHero("factNowValue")}</dd>
              </div>
              <div>
                <dt>{tHero("factExp")}</dt>
                <dd>{tHero("factExpValue")}</dd>
              </div>
              <div>
                <dt>{tHero("factBase")}</dt>
                <dd>{tHero("factBaseValue")}</dd>
              </div>
              <div>
                <dt>{tHero("factSeek")}</dt>
                <dd>{tHero("factSeekValue")}</dd>
              </div>
            </dl>
            <div className={styles.authorLinks}>
              <ContactButton messages={contact} label={tHero("ctaContact")} />
              <a href={`/cv/miguel-bonilla-cv-${locale}.pdf`} className="btn btn-ghost" download>
                {tHero("ctaCv")}
              </a>
            </div>
            <p className={`data ${styles.authorSocial}`}>
              <a href={LINKEDIN_URL} target="_blank" rel="me noopener noreferrer">
                LinkedIn
              </a>
              <a href={GITHUB_URL} target="_blank" rel="me noopener noreferrer">
                GitHub
              </a>
            </p>
          </section>
        </aside>

        <div className={styles.main}>
        <Prose source={post.body} locale={locale} />

        {post.faq.length > 0 && (
          <section className={styles.block} aria-labelledby="faq-title">
            <h2 id="faq-title" className={styles.blockTitle}>
              {t("faq")}
            </h2>
            <dl className={styles.faq}>
              {post.faq.map((f) => (
                <div key={f.q}>
                  <dt>{f.q}</dt>
                  <dd>{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {post.sources.length > 0 && (
          <section className={styles.block} aria-labelledby="sources-title">
            <h2 id="sources-title" className={styles.blockTitle}>
              {t("sources")}
            </h2>
            <ol className={styles.sources}>
              {post.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        {projects.length > 0 && (
          <section className={styles.block} aria-labelledby="project-title">
            <h2 id="project-title" className={styles.blockTitle}>
              {t("relatedProject")}
            </h2>
            <ul className={styles.links}>
              {projects.map((p) => (
                <li key={p.id}>
                  <Link href={{ pathname: "/proyectos/[id]", params: { id: p.id } }} className={styles.linkRow}>
                    <span>
                      <span className={styles.linkTitle}>{p.title}</span>
                      <span className={styles.linkDesc}>{p.description}</span>
                    </span>
                    <ArrowIcon />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section className={styles.block} aria-labelledby="related-title">
            <h2 id="related-title" className={styles.blockTitle}>
              {t("related")}
            </h2>
            <ul className={styles.links}>
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={{ pathname: "/blog/[slug]", params: { slug: p.slug } }} className={styles.linkRow}>
                    <span>
                      <span className={styles.linkTitle}>{p.title}</span>
                      <span className={styles.linkDesc}>{p.description}</span>
                    </span>
                    <ArrowIcon />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.cta} aria-labelledby="post-cta">
          <h2 id="post-cta" className={styles.blockTitle}>
            {t("ctaTitle")}
          </h2>
          <p>{t("ctaBody")}</p>
          <div className={styles.ctaLinks}>
            <ContactButton messages={contact} label={t("ctaContact")} />
            <Link href={{ pathname: "/", hash: "proyectos" }} className="btn btn-ghost">
              {t("ctaProjects")}
            </Link>
          </div>
        </section>
        </div>
      </div>
    </article>
  );
}
