"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import { linkEvent } from "@/lib/analytics";
import styles from "./CookieConsent.module.css";

// Google Tag Manager carries the GA4 tag (G-DY947QS2LL) and any other tag configured there, so the site loads
// only the container: loading gtag.js as well would count every page view twice.
// It loads only after the visitor accepts cookies (basic consent mode): without an answer, nothing from Google
// runs and no Google cookie is set. Vercel Web Analytics is cookieless and counts every visit regardless.
// gtm.js runs long tasks on the main thread. Loaded right after the load event they fell inside Lighthouse's
// TBT window (desktop 100 -> 91), so for a returning visitor who already accepted it loads on the first
// interaction, or after 8 s for someone who only reads.
const GTM_ID = "GTM-W65LKJNN";
// Microsoft Clarity (heatmaps and session recordings) loads under the same consent as GTM
const CLARITY_ID = "zwatvtqsp9";
const INTERACTIONS = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
const FALLBACK_MS = 8000;
const KEY = "cookie-consent";
/** The footer's "Cookies" button dispatches this to ask again. */
export const OPEN_EVENT = "cookie-consent:open";
const CHANGE_EVENT = "cookie-consent:change";

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

type Choice = "granted" | "denied";
type Text = { text: string; accept: string; decline: string; privacy: string; label: string };

const consent = (value: Choice) => ({
  analytics_storage: value,
  // Google Signals (enabled in GA4) needs the ad signals too; the banner and the privacy policy say so
  ad_storage: value,
  ad_user_data: value,
  ad_personalization: value,
});

function loadGtm() {
  // Switching language remounts the layout: do not load the container twice
  if ("dataLayer" in window) return;
  const init = document.createElement("script");
  init.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag('consent', 'default', ${JSON.stringify(consent("granted"))});
    gtag('js', new Date());
  `;
  const gtm = document.createElement("script");
  gtm.async = true;
  gtm.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  // Clarity's own bootstrap: queues calls until clarity.ms/tag loads, and is told consent was given
  const clarity = document.createElement("script");
  clarity.textContent = `
    (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(CLARITY_ID)});
    window.clarity('consentv2', { ad_Storage: 'granted', analytics_Storage: 'granted' });
  `;
  document.head.append(init, gtm, clarity);
}

/** Withdrawing consent: stop the tag and remove the cookies it already set. */
function revoke() {
  window.gtag?.("consent", "update", consent("denied"));
  window.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
  const domain = location.hostname.replace(/^www\./, "");
  for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
    if (!/^(_ga|_clck|_clsk)/.test(name)) continue;
    for (const d of ["", `; domain=.${domain}`]) document.cookie = `${name}=; Max-Age=0; path=/${d}`;
  }
}

export default function GoogleAnalytics({ text }: { text: Text }) {
  // "server" while rendering on the server (localStorage is browser-only): no banner in the HTML
  const stored = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => "server");
  const [reopened, setReopened] = useState(false);
  const justAccepted = useRef(false);
  // undefined on the server, null when the visitor has not answered (or asked to answer again)
  const choice: Choice | null | undefined =
    stored === "server" ? undefined : reopened ? null : stored === "granted" || stored === "denied" ? stored : null;

  useEffect(() => {
    const reopen = () => setReopened(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  // Both globals exist only once the visitor accepted, so nothing is recorded without consent
  useEffect(() => {
    const track = (e: MouseEvent) => {
      const href = (e.target as Element).closest("a")?.getAttribute("href");
      const name = href && linkEvent(href);
      if (!name) return;
      window.clarity?.("event", name);
      // GA4 enhanced measurement already records file downloads and outbound clicks, but not mailto
      if (name === "email_click") window.gtag?.("event", name);
    };
    document.addEventListener("click", track);
    return () => document.removeEventListener("click", track);
  }, []);

  useEffect(() => {
    if (choice !== "granted" || process.env.NODE_ENV === "development") return;
    if (justAccepted.current) return loadGtm();
    const load = () => {
      cleanup();
      loadGtm();
    };
    const timer = window.setTimeout(load, FALLBACK_MS);
    const cleanup = () => {
      window.clearTimeout(timer);
      INTERACTIONS.forEach((e) => window.removeEventListener(e, load));
    };
    INTERACTIONS.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    return cleanup;
  }, [choice]);

  const answer = (value: Choice) => {
    localStorage.setItem(KEY, value);
    justAccepted.current = value === "granted";
    if (value === "granted") window.gtag?.("consent", "update", consent("granted"));
    else revoke();
    setReopened(false);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  if (choice !== null) return null;
  return (
    <section className={styles.banner} aria-label={text.label}>
      <p className={styles.text}>
        {text.text}{" "}
        <Link href="/privacidad" className={styles.link}>
          {text.privacy}
        </Link>
      </p>
      <div className={styles.actions}>
        <button type="button" className="btn btn-primary" onClick={() => answer("granted")}>
          {text.accept}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => answer("denied")}>
          {text.decline}
        </button>
      </div>
    </section>
  );
}
