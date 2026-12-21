import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "always",
  // The HTML <link rel="alternate" hreflang> tags and the sitemap already say this. next-intl's extra
  // `Link` header repeated it and pointed x-default at "/", which answers 307.
  alternateLinks: false,
  pathnames: {
    "/": "/",
    "/blog": "/blog",
    "/blog/[slug]": "/blog/[slug]",
    "/blog/categoria/[category]": {
      es: "/blog/categoria/[category]",
      en: "/blog/category/[category]",
    },
    "/cv": "/cv",
    "/contratar": {
      es: "/contratar",
      en: "/hire",
    },
    "/privacidad": {
      es: "/privacidad",
      en: "/privacy",
    },
    "/tarjeta": {
      es: "/tarjeta",
      en: "/card",
    },
    "/proyectos": {
      es: "/proyectos",
      en: "/projects",
    },
    "/proyectos/[id]": {
      es: "/proyectos/[id]",
      en: "/projects/[id]",
    },
  },
});

export type Locale = (typeof routing.locales)[number];
