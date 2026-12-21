import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./lib/security-headers.ts";
import { PDF_CANONICAL } from "./lib/site-url.ts";

// Un solo dominio canónico: los demás hosts redirigen con 301 conservando la ruta.
// Las previews de Vercel tienen otros hosts y no se tocan.
const SECONDARY_HOSTS = ["www.mangel14.dev", "portafolio.mangel14.dev", "portafolio-inky-rho.vercel.app"];

// Proyectos ocultos (fuera de la selección del portafolio): su URL ya indexada va a la lista, no a un 404
const HIDDEN_PROJECTS = (
  JSON.parse(readFileSync(path.join(process.cwd(), "data/projects.es.json"), "utf8")) as { id: string; hidden?: boolean }[]
)
  .filter((p) => p.hidden)
  .map((p) => p.id);

const nextConfig: NextConfig = {
  // app/global-not-found.tsx: 404 para rutas fuera de [locale] (sin esto daban 500)
  // inlineCss: el CSS va en <style> dentro del HTML en vez de <link>, sin solicitudes que bloqueen el render
  experimental: { globalNotFound: true, inlineCss: true },
  async redirects() {
    return [
      ...SECONDARY_HOSTS.map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://mangel14.dev/:path*",
        permanent: true,
      })),
      ...HIDDEN_PROJECTS.flatMap((id) => [
        { source: `/es/proyectos/${id}`, destination: "/es#proyectos", permanent: true },
        { source: `/en/projects/${id}`, destination: "/en#proyectos", permanent: true },
      ]),
      // The contact card page was retired; its QR always opened /contact.vcf, which stays
      { source: "/es/tarjeta", destination: "/es", permanent: true },
      { source: "/en/card", destination: "/en", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders(process.env.NODE_ENV === "production", process.env.VERCEL_ENV === "preview") },
      { source: "/cv/:file(.+\\.pdf)", headers: [PDF_CANONICAL] },
    ];
  },
  images: {
    localPatterns: [
      {
        pathname: "/avatar.png",
        search: "?v=20260315",
      },
    ],
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);
