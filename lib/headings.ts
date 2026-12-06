// Heading ids for blog posts. The MDX pipeline (agent/lib/mdx.ts) and the table of contents on the post
// page both derive ids from here, so a contents link always lands on the heading it names.

export type PostHeading = { level: 2 | 3; text: string; id: string };

/** Lowercase, accent-free, [a-z0-9-] only: safe to use as an element id and in a URL fragment */
export function slugifyHeading(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "section";
}

/** Repeated headings get -2, -3, ... in document order */
export function uniqueHeadingId(slug: string, seen: Map<string, number>): string {
  const n = (seen.get(slug) ?? 0) + 1;
  seen.set(slug, n);
  return n === 1 ? slug : `${slug}-${n}`;
}

/** Visible text of a Markdown heading: inline code, emphasis, links and escapes reduced to their words */
function plainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]/g, "")
    .replace(/\\(.)/g, "$1")
    .trim();
}

/** Level 2 and 3 headings of a post body, outside code fences, with the same ids the rendered page gets */
export function headingsOf(markdown: string): PostHeading[] {
  const seen = new Map<string, number>();
  const out: PostHeading[] = [];
  let fence: string | null = null;
  for (const line of markdown.split("\n")) {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (mark) {
      if (!fence) fence = mark[0];
      else if (mark[0] === fence) fence = null;
      continue;
    }
    if (fence) continue;
    const m = line.match(/^ {0,3}(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const text = plainText(m[2]);
    out.push({ level: m[1].length as 2 | 3, text, id: uniqueHeadingId(slugifyHeading(text), seen) });
  }
  return out;
}
