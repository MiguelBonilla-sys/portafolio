"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/routing";
import { embedUrl, type LinkedInVideo as Video } from "@/lib/linkedin-video";
import styles from "./LinkedInVideo.module.css";

const TEXT = {
  es: { play: "Ver el video", open: "Abrir la publicación en LinkedIn", note: "Al reproducirlo, el video se carga desde LinkedIn." },
  en: { play: "Watch the video", open: "Open the post on LinkedIn", note: "Playing it loads the video from LinkedIn." },
} as const;

/** Poster first, LinkedIn's player only after a click: no third-party request until the reader asks for it. */
export default function LinkedInVideo({ video, locale }: { video: Video; locale: Locale }) {
  const [playing, setPlaying] = useState(false);
  const t = TEXT[locale];
  return (
    <figure className={styles.box}>
      {playing ? (
        <iframe className={styles.player} src={embedUrl(video.urn)} title={video.alt} allow="fullscreen" allowFullScreen />
      ) : (
        <button type="button" className={styles.poster} onClick={() => setPlaying(true)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.image} src={video.poster} alt={video.alt} title={video.alt} loading="lazy" decoding="async" />
          <span className={styles.play}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M8 5v14l11-7z" fill="currentColor" />
            </svg>
            {t.play}
          </span>
        </button>
      )}
      <figcaption className={styles.caption}>
        <span>{t.note}</span>
        <a href={video.href} target="_blank" rel="noopener noreferrer">
          {t.open}
        </a>
      </figcaption>
    </figure>
  );
}
