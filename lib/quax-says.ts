// A ```quax block in a post is a short line said by Quax, Miguel's mascot, drawn as his face with a speech bubble.
// Same rule as ```linkedin-video: anything that does not look right draws nothing.

export interface QuaxSays {
  line: string;
}

const MAX = 240;

export function parseQuaxSays(text: string): QuaxSays | null {
  const line = text.split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
  if (!line || line.length > MAX || line.includes("[DATO?")) return null;
  return { line };
}
