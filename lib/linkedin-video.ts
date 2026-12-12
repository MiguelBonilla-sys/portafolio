// A ```linkedin-video block in a post names a video published on LinkedIn; the page embeds LinkedIn's own player.
// Anything that does not look right draws nothing, the same rule as an unknown ```widget id, so a typo or a
// pending datum never reaches the page as a broken embed.

export interface LinkedInVideo {
  /** LinkedIn's embed address is built from this and nothing else */
  urn: string;
  /** The public post, for readers who prefer to watch it there */
  href: string;
  /** What the frame is, for screen readers */
  title: string;
}

const URN = /^urn:li:(?:ugcPost|share|activity):\d{6,}$/;
const POST_URL = /^https:\/\/www\.linkedin\.com\/(?:posts|feed\/update)\/[^\s"'<>]+$/;

export function parseLinkedInVideo(text: string): LinkedInVideo | null {
  const fields = new Map<string, string>();
  for (const line of text.split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) fields.set(line.slice(0, at).trim(), line.slice(at + 1).trim());
  }
  const urn = fields.get("urn") ?? "";
  const href = fields.get("url") ?? "";
  const title = fields.get("title") ?? "";
  if (!URN.test(urn) || !POST_URL.test(href) || !title) return null;
  return { urn, href, title };
}

export function embedUrl(urn: string): string {
  return `https://www.linkedin.com/embed/feed/update/${urn}`;
}
