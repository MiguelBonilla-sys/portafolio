import type { Locale } from "@/i18n/routing";
import { embedUrl, type LinkedInVideo as Video } from "@/lib/linkedin-video";
import styles from "./LinkedInVideo.module.css";

const TEXT = {
  es: { open: "Abrir la publicación en LinkedIn", note: "El video se carga desde LinkedIn." },
  en: { open: "Open the post on LinkedIn", note: "The video loads from LinkedIn." },
} as const;

/** LinkedIn's own player. Lazy, so nothing is requested from LinkedIn until the reader scrolls near it. */
export default function LinkedInVideo({ video, locale }: { video: Video; locale: Locale }) {
  const t = TEXT[locale];
  return (
    <figure className={styles.box}>
      <iframe className={styles.player} src={embedUrl(video.urn)} title={video.title} loading="lazy" allow="fullscreen" allowFullScreen />
      <figcaption className={styles.caption}>
        <span>{t.note}</span>
        <a href={video.href} target="_blank" rel="noopener noreferrer">
          {t.open}
        </a>
      </figcaption>
    </figure>
  );
}
