"use client";

import { useState } from "react";
import styles from "./LinkedInVideo.module.css";

/** LinkedIn's player sets third-party cookies, so it loads only when the reader asks for it. */
export default function LinkedInPlayer({ src, title, load }: { src: string; title: string; load: string }) {
  const [on, setOn] = useState(false);
  if (on) return <iframe className={styles.player} src={src} title={title} allow="fullscreen" allowFullScreen />;
  return (
    <button type="button" className={`${styles.player} ${styles.facade}`} onClick={() => setOn(true)}>
      <span className={styles.play} aria-hidden="true">
        ▶
      </span>
      <span>{load}</span>
    </button>
  );
}
