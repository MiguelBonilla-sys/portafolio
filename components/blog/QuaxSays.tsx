import type { Locale } from "@/i18n/routing";
import type { QuaxSays as Says } from "@/lib/quax-says";
import styles from "./QuaxSays.module.css";

const TEXT = {
  es: { alt: "Quax, el pato robot mascota de Miguel" },
  en: { alt: "Quax, Miguel's robot duck mascot" },
} as const;

/** Quax leaning into a slanted dialogue box, game style, with his name tag and his line. */
export default function QuaxSays({ says, locale }: { says: Says; locale: Locale }) {
  return (
    <figure className={styles.scene}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.bust} src="/blog/quax/quax-bust.webp" alt={TEXT[locale].alt} width={400} height={400} loading="lazy" decoding="async" />
      <div className={styles.box}>
        <figcaption className={styles.name}>Quax</figcaption>
        <blockquote className={styles.line}>
          <p>{says.line}</p>
        </blockquote>
        <span className={styles.next} aria-hidden="true" />
      </div>
    </figure>
  );
}
