const MAX = 155;

/** Search engines cut meta descriptions near 155 characters, often mid-word. Cut at a word boundary ourselves. */
export function metaDescription(text: string, max = MAX): string {
  if (text.length <= max) return text;
  const room = text.slice(0, max - 1);
  const space = room.lastIndexOf(" ");
  const head = space > 0 ? room.slice(0, space) : room;
  return `${head.replace(/[\s,;:.\-–—]+$/, "")}…`;
}
