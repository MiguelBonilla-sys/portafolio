"use client";

import { useSyncExternalStore } from "react";
import styles from "./VideoPlayer.module.css";

const noChanges = () => () => {};

/**
 * YouTube's player, present in the server's HTML: Google does not index a video that only loads after a click.
 * ?t=21 starts it at that second, which is what the chapter links and the Clip structured data point to.
 */
export default function VideoPlayer({ src, title }: { src: string; title: string }) {
  const t = useSyncExternalStore(noChanges, () => new URLSearchParams(window.location.search).get("t"), () => null);
  const start = Number.parseInt(t ?? "", 10);
  return (
    <iframe
      id="reproductor"
      className={styles.player}
      src={start >= 0 ? `${src}?start=${start}&autoplay=1` : src}
      title={title}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
