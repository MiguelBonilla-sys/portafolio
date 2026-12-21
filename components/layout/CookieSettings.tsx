"use client";

import { OPEN_EVENT } from "@/components/GoogleAnalytics";
import styles from "./Footer.module.css";

/** Reopens the cookie banner, so a visitor can change or withdraw their answer at any time. */
export default function CookieSettings({ label }: { label: string }) {
  return (
    <button type="button" className={styles.linkButton} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      {label}
    </button>
  );
}
