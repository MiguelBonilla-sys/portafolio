import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import SectionHeader from "@/components/ui/SectionHeader";
import { ExternalIcon } from "@/components/ui/icons";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { YOUTUBE_URL } from "@/lib/content";
import { clock, videos, watchUrl } from "@/lib/videos";
import styles from "./VideosSection.module.css";

/** Each card opens YouTube in a new tab; the chapters and the transcript live on the video's own page */
export default async function VideosSection() {
  const t = await getTranslations("videos");
  const locale = (await getLocale()) as Locale;
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "America/Bogota" });

  return (
    <section id="videos" className={styles.section} aria-labelledby="videos-title">
      <div className="shell">
        <SectionHeader id="videos-title" title={t("title")} lede={t("lede")} />
        <ul className={styles.list}>
          {videos.map((video) => {
            const text = video.text[locale];
            return (
              <li key={video.slug} className={styles.card}>
                <div className={styles.thumb}>
                  <Image src={video.thumbnail} alt={text.thumbnailAlt} width={1280} height={720} sizes="(max-width: 900px) 100vw, 40rem" />
                  <svg className={styles.play} viewBox="0 0 64 64" aria-hidden="true">
                    <path d="M24 18v28l22-14z" fill="currentColor" />
                  </svg>
                  <span className={`chip ${styles.duration}`}>{clock(video.seconds)}</span>
                </div>
                <div className={styles.main}>
                  <p className={styles.meta}>
                    <time dateTime={video.published}>{dateFmt.format(new Date(video.published))}</time> · {t("language")}
                  </p>
                  <h3 className={styles.title}>
                    <a href={watchUrl(video)} target="_blank" rel="noopener" className={styles.stretch}>
                      {text.title}
                      <span className="visually-hidden"> (YouTube, {t("newTab")})</span>
                    </a>
                  </h3>
                  <p className={styles.desc}>{text.summary}</p>
                  <div className={styles.links}>
                    <span className={styles.watch} aria-hidden="true">
                      {t("watch")} <ExternalIcon />
                    </span>
                    <Link href={{ pathname: "/videos/[slug]", params: { slug: video.slug } }} className={styles.details}>
                      {t("details")}
                      <span className="visually-hidden">: {text.title}</span>
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <a href={YOUTUBE_URL} target="_blank" rel="noopener" className={styles.channel}>
          <span>
            {t("channel")}
            <span className="visually-hidden"> ({t("newTab")})</span>
          </span>
          <ExternalIcon size={22} />
        </a>
      </div>
    </section>
  );
}
