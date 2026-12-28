import { isValidElement, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import { blogMdxOptions } from "@/agent/lib/mdx";
import type { Locale } from "@/i18n/routing";
import { parseLinkedInVideo } from "@/lib/linkedin-video";
import { ORG_LINK_REL, ORGS } from "@/lib/orgs";
import { parseQuaxSays } from "@/lib/quax-says";
import LinkedInVideo from "./LinkedInVideo";
import QuaxSays from "./QuaxSays";
import { renderWidget } from "./widgets";
import styles from "./Prose.module.css";

function widgetId(children: ReactNode): string | null {
  const code = isValidElement(children) ? (children as ReactElement<{ className?: string; children?: ReactNode }>) : null;
  if (code?.props.className !== "language-widget") return null;
  return typeof code.props.children === "string" ? code.props.children.trim() : "";
}

/** Text of a ```<lang> code block, or null when the code block is any other kind */
function fenceText(children: ReactNode, lang: string): string | null {
  const code = isValidElement(children) ? (children as ReactElement<{ className?: string; children?: ReactNode }>) : null;
  if (code?.props.className !== `language-${lang}`) return null;
  return typeof code.props.children === "string" ? code.props.children : "";
}

const baseComponents = {
  // Alt y título siempre: el agente bloquea una imagen sin alt; el título, si falta, repite el alt.
  // Un GIF trae su .png hermano: es lo que ve quien pide reducir el movimiento.
  img: ({ alt = "", title, ...props }: ComponentProps<"img">) => {
    // eslint-disable-next-line @next/next/no-img-element
    const img = <img alt={alt} title={title || alt} loading="lazy" decoding="async" {...props} />;
    return typeof props.src === "string" && props.src.endsWith(".gif") ? (
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={props.src.replace(/\.gif$/, ".png")} />
        {img}
      </picture>
    ) : (
      img
    );
  },
  a: ({ href = "", ...props }: ComponentProps<"a">) =>
    // A link to one of my live demos is drawn as a button
    href.startsWith("https://claude.ai/artifact/") ? (
      <a href={href} target="_blank" rel="noopener" className={`btn btn-primary ${styles.cta}`} {...props} />
    ) : href.startsWith("http") ? (
      // A las empresas con las que trabajo se les deja ver de dónde viene la visita (sin noreferrer)
      <a href={href} target="_blank" rel={ORGS.some((o) => href.startsWith(o.url)) ? ORG_LINK_REL : "noopener noreferrer"} {...props} />
    ) : (
      <a href={href} {...props} />
    ),
  table: (props: ComponentProps<"table">) => (
    <div style={{ overflowX: "auto" }}>
      <table {...props} />
    </div>
  ),
};

export default function Prose({ source, locale }: { source: string; locale: Locale }) {
  // Un bloque ```widget con un id de la lista cerrada dibuja el explicador; cualquier otro id no dibuja nada
  const components = {
    ...baseComponents,
    pre: (props: ComponentProps<"pre">) => {
      const id = widgetId(props.children);
      if (id !== null) return renderWidget(id, locale);
      const quaxText = fenceText(props.children, "quax");
      if (quaxText !== null) {
        const says = parseQuaxSays(quaxText);
        return says ? <QuaxSays says={says} locale={locale} /> : null;
      }
      const videoText = fenceText(props.children, "linkedin-video");
      if (videoText === null) return <pre {...props} />;
      const video = parseLinkedInVideo(videoText);
      return video ? <LinkedInVideo video={video} locale={locale} /> : null;
    },
  };
  return (
    <div className={styles.prose}>
      <MDXRemote source={source} options={{ mdxOptions: blogMdxOptions }} components={components} />
    </div>
  );
}
