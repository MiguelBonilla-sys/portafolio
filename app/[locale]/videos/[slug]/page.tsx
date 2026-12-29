import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import JsonLd from "@/components/seo/JsonLd";
import { ExternalIcon } from "@/components/ui/icons";
import VideoPlayer from "@/components/video/VideoPlayer";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { getPost } from "@/lib/blog";
import { YOUTUBE_URL } from "@/lib/content";
import { breadcrumbSchema, videoSchema } from "@/lib/jsonld";
import { SITE_URL, absoluteUrl, alternatesFor, socialFor } from "@/lib/site";
import { chapterClips, clock, getVideo, playerUrl, videos, watchUrl } from "@/lib/videos";
import styles from "./video.module.css";

type Params = { locale: Locale; slug: string };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => videos.map((v) => ({ locale, slug: v.slug })));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/videos/[slug]">): Promise<Metadata> {
  const { locale, slug } = (await params) as Params;
  const video = getVideo(slug);
  if (!video) return {};
  const { metaTitle, title, description, thumbnailAlt } = video.text[locale];
  const href = { pathname: "/videos/[slug]" as const, params: { slug } };
  // The same image everywhere (page, structured data, sitemap, cards): Google asks for one stable thumbnail
  const image = `${SITE_URL}${video.thumbnail}`;
  return {
    title: metaTitle,
    description,
    alternates: alternatesFor(locale, href),
    ...socialFor(locale, href, { title, description, image, images: [{ url: image, width: 1280, height: 720, alt: thumbnailAlt }] }),
  };
}

export default async function VideoPage({ params }: PageProps<"/[locale]/videos/[slug]">) {
  const { locale, slug } = (await params) as Params;
  setRequestLocale(locale);
  const video = getVideo(slug);
  if (!video) notFound();

  const t = await getTranslations("videos");
  const text = video.text[locale];
  const related = video.related.flatMap((s) => getPost(locale, s) ?? []);
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "America/Bogota" });

  return (
    <article className={`shell ${styles.article}`}>
      <JsonLd
        data={[
          videoSchema(locale, video),
          breadcrumbSchema([
            { name: "Miguel Bonilla", url: absoluteUrl(locale, "/") },
            { name: text.title, url: absoluteUrl(locale, { pathname: "/videos/[slug]", params: { slug } }) },
          ]),
        ]}
      />
      <nav aria-label="Breadcrumb">
        <Link href={{ pathname: "/", hash: "videos" }} className={`data ${styles.back}`}>
          ← {t("back")}
        </Link>
      </nav>

      <header className={styles.header}>
        <h1 className={styles.title}>{text.title}</h1>
        <p className={styles.meta}>
          <time dateTime={video.published}>{dateFmt.format(new Date(video.published))}</time> · {clock(video.seconds)} · {t("language")}
        </p>
      </header>

      <VideoPlayer src={playerUrl(video)} title={text.title} />

      <p className={styles.lede}>{text.summary}</p>
      <div className={styles.links}>
        <a href={watchUrl(video)} target="_blank" rel="noopener" className="btn btn-primary">
          <ExternalIcon />
          {t("watch")}
          <span className="visually-hidden"> ({t("newTab")})</span>
        </a>
        <a href={YOUTUBE_URL} target="_blank" rel="noopener" className="btn btn-ghost">
          <ExternalIcon />
          {t("channel")}
          <span className="visually-hidden"> ({t("newTab")})</span>
        </a>
      </div>

      <section className={styles.transcript} aria-labelledby="transcripcion">
        <h2 id="transcripcion" className={styles.heading}>
          {t("details")}
        </h2>
        {video.language !== locale && <p className={styles.meta}>{t("translated")}</p>}
        {chapterClips(video, locale).map((chapter) => (
          <section key={chapter.start} className={styles.chapter}>
            <h3 className={styles.chapterTitle}>
              <a href={`?t=${chapter.start}#reproductor`}>
                <span className={styles.time}>{clock(chapter.start)}</span> {chapter.title}
              </a>
            </h3>
            <div className={styles.lines}>
              {chapter.lines.map((line) => (
                <p key={line.text}>
                  <strong>{line.who}:</strong> {line.text}
                </p>
              ))}
            </div>
          </section>
        ))}
      </section>

      {related.length > 0 && (
        <section className={styles.transcript} aria-labelledby="para-leer">
          <h2 id="para-leer" className={styles.heading}>
            {t("related")}
          </h2>
          {related.map((post) => (
            <div key={post.slug} className={styles.chapter}>
              <h3 className={styles.chapterTitle}>
                <Link href={{ pathname: "/blog/[slug]", params: { slug: post.slug } }}>{post.title}</Link>
              </h3>
              <p>{post.description}</p>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
