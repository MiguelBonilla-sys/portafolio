"use client";

import { useEffect } from "react";

// Google Tag Manager carries the GA4 tag (G-DY947QS2LL) and any other tag configured there, so the site loads
// only the container: loading gtag.js as well would count every page view twice.
// gtm.js runs long tasks on the main thread. Loaded right after the load event they fell inside Lighthouse's
// TBT window (desktop 100 -> 91), so it loads on the first interaction, or after 8 s for someone who only reads;
// Vercel Web Analytics counts every visit.
const GTM_ID = "GTM-W65LKJNN";
const INTERACTIONS = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
const FALLBACK_MS = 8000;

export default function GoogleAnalytics() {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;
    // Switching language remounts the layout: do not load the container twice
    if ("dataLayer" in window) return;

    const load = () => {
      cleanup();
      const init = document.createElement("script");
      init.textContent = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
      `;
      const gtm = document.createElement("script");
      gtm.async = true;
      gtm.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
      document.head.append(init, gtm);
    };
    const timer = window.setTimeout(load, FALLBACK_MS);
    const cleanup = () => {
      window.clearTimeout(timer);
      INTERACTIONS.forEach((e) => window.removeEventListener(e, load));
    };
    INTERACTIONS.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    return cleanup;
  }, []);

  return null;
}
