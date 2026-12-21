import type { Locale } from "@/i18n/routing";
import { embedUrl, type LinkedInVideo as Video } from "@/lib/linkedin-video";
import LinkedInPlayer from "./LinkedInPlayer";
import styles from "./LinkedInVideo.module.css";

const TEXT = {
  es: { open: "Abrir la publicación en LinkedIn", note: "Al cargarlo, LinkedIn puede usar cookies.", load: "Cargar el video de LinkedIn" },
  en: { open: "Open the post on LinkedIn", note: "Once loaded, LinkedIn may set cookies.", load: "Load the LinkedIn video" },
} as const;

/** LinkedIn's own player, behind a click: nothing is requested from LinkedIn until the reader asks for it. */
export default function LinkedInVideo({ video, locale }: { video: Video; locale: Locale }) {
  const t = TEXT[locale];
  return (
    <figure className={styles.box}>
      <LinkedInPlayer src={embedUrl(video.urn)} title={video.title} load={t.load} />
      <figcaption className={styles.caption}>
        <span>{t.note}</span>
        <a href={video.href} target="_blank" rel="noopener noreferrer">
          {t.open}
        </a>
      </figcaption>
    </figure>
  );
}
