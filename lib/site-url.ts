// No imports on purpose: next.config.ts loads this before the "@/" alias exists.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mangel14.dev").replace(/\/$/, "");

/** A PDF has no <head>, so its canonical goes in an HTTP Link header (Google reads it there). `:file` is filled in by Next. */
export const PDF_CANONICAL = { key: "Link", value: `<${SITE_URL}/cv/:file>; rel="canonical"` };
