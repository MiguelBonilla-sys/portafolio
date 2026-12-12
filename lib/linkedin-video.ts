// A ```linkedin-video block in a post names a video published on LinkedIn. The page shows the poster and loads
// LinkedIn's own player only when the reader asks for it. Anything that does not look right draws nothing, the same
// rule as an unknown ```widget id, so a typo or a pending datum never reaches the page as a broken embed.

export interface LinkedInVideo {
  /** LinkedIn's embed address is built from this and nothing else */
  urn: string;
  /** The public post, for readers who prefer to watch it there */
  href: string;
  /** Image on this site, shown before the reader presses play */
  poster: string;
  alt: string;
}

const URN = /^urn:li:(?:ugcPost|share|activity):\d{6,}$/;
const POST_URL = /^https:\/\/www\.linkedin\.com\/(?:posts|feed\/update)\/[^\s"'<>]+$/;
const POSTER = /^\/[A-Za-z0-9/_.-]+\.(?:jpe?g|png|webp)$/;

export function parseLinkedInVideo(text: string): LinkedInVideo | null {
  const fields = new Map<string, string>();
  for (const line of text.split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) fields.set(line.slice(0, at).trim(), line.slice(at + 1).trim());
  }
  const urn = fields.get("urn") ?? "";
  const href = fields.get("url") ?? "";
  const poster = fields.get("poster") ?? "";
  const alt = fields.get("alt") ?? "";
  if (!URN.test(urn) || !POST_URL.test(href) || !POSTER.test(poster) || poster.includes("..") || !alt) return null;
  return { urn, href, poster, alt };
}

export function embedUrl(urn: string): string {
  return `https://www.linkedin.com/embed/feed/update/${urn}`;
}
